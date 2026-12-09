import EtiquetaConAyuda from './EtiquetaConAyuda'
import CampoConAyuda from './CampoConAyuda'
import BotonConAyuda from './BotonConAyuda'
import { useEffect, useState } from 'react'
import { Button, Card, Descriptions, Divider, Form, Input, Modal, Space, Tag } from 'antd'
import type { MessageInstance } from 'antd/es/message/interface'
import { FileTextOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import {
  ESTADOS,
  type Categoria,
  type EventoHistorial,
  type TicketAtencion
} from '../../../shared/tipos'
import {
  colorEstado,
  fechaHora as fecha,
  limpiarError,
  numeroTicket,
  semaforo
} from '../utils/formato'
import {
  colorDePlazo,
  cuandoEnPalabras,
  diaDePlazo,
  diasHasta,
  equipoPorDevolver
} from '../../../shared/etapas'
import SelectorTecnico from './SelectorTecnico'
import CampoPersonaEquipo, { type PersonaEquipo } from './CampoPersonaEquipo'
import { useSesion } from '../utils/sesion'
import TituloWidget from './TituloWidget'
import BotonVolver from './BotonVolver'
import OpcionesTarjeta from './OpcionesTarjeta'
import { ayudaCategoria, iconoCategoria } from './iconoCategoria'
import { borrarBorrador, guardarBorrador, leerBorrador } from '../utils/borradorAtencion'
import { equipoPorAsignar, equipoPorRegistrar } from '../../../shared/equipoPorRegistrar'
import { categoriaSugerida } from '../../../shared/servicioAfectado'
import BotonDarDeBaja from './BotonDarDeBaja'

// Las que siguen en una ventana aparte; tomar y solucionar se hacen en la hoja
type Accion = 'espera' | 'devolver' | 'reabrir' | 'retomar'

interface Props {
  ticket: TicketAtencion
  diasEspera: number
  // Dias EN ESPERA esperando el repuesto antes de archivar (029)
  diasRepuesto?: number
  // Dias para atender un PENDIENTE o EN PROCESO sin equipo en TICs (029)
  diasAtencion?: number
  // "Volver a la lista"
  alCerrar: () => void
  // Vuelve a cargar la bandeja despues de cada accion
  alCambiar: () => Promise<void>
  // Mensajes de exito o error (vienen de la pantalla, para que se vean aunque se vuelva a la lista)
  aviso: MessageInstance
  // Solo lectura (auditoria 2026-11-02, A2): la orden la cerro otra PC mientras se editaba.
  // Se muestra la hoja para copiar lo que quedo escrito, pero sin acciones ni cambios de tecnico.
  soloLectura?: boolean
  // Abierto desde "Equipos por devolver": la unica accion es "Equipo devuelto" (2026-11-02)
  soloDevolver?: boolean
}

// Orden de trabajo del ticket, con el mismo estilo que Modificacion:
// reemplaza a la lista, con "Volver a la lista", los bloques de la hoja, las acciones y el historial.
function PanelTicket({
  ticket,
  diasEspera,
  diasRepuesto = 30,
  diasAtencion = 7,
  alCerrar,
  alCambiar,
  aviso,
  soloLectura = false,
  soloDevolver = false
}: Props): React.JSX.Element {
  const [modal, contextoModal] = Modal.useModal()
  const [historial, setHistorial] = useState<{ id: number; eventos: EventoHistorial[] } | null>(
    null
  )
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [accion, setAccion] = useState<Accion | null>(null)
  const [enviando, setEnviando] = useState(false)
  // Lo que el tecnico llena en la hoja. Empieza con lo que ya tiene el ticket; la pantalla abre el
  // panel con key = N.º, asi que al cambiar de ticket todo empieza de nuevo.
  // Quien entro a la app: si es un tecnico y el ticket no tiene tecnico, se propone el (se puede cambiar)
  const sesion = useSesion()
  const tecnicoPropuesto = ticket.tecnicoId ?? (sesion?.rol === 'tecnico' ? sesion.id : undefined)
  // Lo que quedo sin solucionar la ultima vez (utils/borradorAtencion.ts); el tecnico ya guardado
  // en el ticket manda sobre el del borrador
  const [borrador] = useState(() => leerBorrador(ticket.id))
  const [tecnicoId, setTecnicoId] = useState<number | undefined>(
    ticket.tecnicoId ?? borrador.tecnicoId ?? tecnicoPropuesto
  )
  const [categoriaId, setCategoriaId] = useState<number | undefined>(borrador.categoriaId)
  // Falla y solucion en un solo campo (2026-11-26): se escribe una vez y se guarda en las dos
  // columnas, que la base exige al solucionar. Empieza con lo anotado en Modificacion, si lo hay.
  const [solucion, setSolucion] = useState(borrador.solucion ?? ticket.solucion ?? '')
  // Quien se lleva el equipo al solucionar, con su cedula (migraciones 013 y 025):
  // casi siempre el mismo solicitante. null mientras falte la cedula o el nombre.
  const [retirado, setRetirado] = useState<PersonaEquipo | null>(null)
  // Quien se lleva el equipo SOLO en el modal "Equipo devuelto", aparte del de la hoja:
  // antes compartian esta misma variable y una devolucion podia confirmarse con la
  // persona que quedo de la hoja (auditoria 2026-11-02, A1). Se limpia al abrir el modal.
  const [devuelto, setDevuelto] = useState<PersonaEquipo | null>(null)
  const solicitante: PersonaEquipo = { cedula: ticket.cedula, nombre: ticket.solicitante }
  // Motivo de las ventanas que quedan: espera, devolucion
  const [motivo, setMotivo] = useState('')
  // "Llego el repuesto" con el equipo ya devuelto (029): quien lo trae de nuevo y el modelo
  const [trae, setTrae] = useState<PersonaEquipo | null>(null)
  const [modeloNuevo, setModeloNuevo] = useState('')

  // Lista fija de categorias (los tecnicos los carga SelectorTecnico). Sin borrador, se propone la
  // que corresponde a lo que eligio la persona (servicioAfectado.ts); el tecnico la puede cambiar.
  useEffect(() => {
    window.api
      .listarCategorias()
      .then((lista) => {
        setCategorias(lista)
        // Una categoria del borrador que ya no esta vigente (069) no se puede usar al solucionar
        const sugerida = lista.find((c) => c.nombre === categoriaSugerida(ticket))
        setCategoriaId((actual) =>
          actual !== undefined && lista.some((c) => c.id === actual) ? actual : sugerida?.id
        )
      })
      .catch(() => setCategorias([]))
    // Solo al abrir el ticket: el panel se monta de nuevo con cada ticket (key = N.º)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Historial del ticket abierto; se vuelve a pedir cada vez que el ticket cambia
  useEffect(() => {
    let vigente = true
    window.api
      .historialTicket(ticket.id)
      .then((eventos) => vigente && setHistorial({ id: ticket.id, eventos }))
      .catch(() => vigente && setHistorial({ id: ticket.id, eventos: [] }))
    return () => {
      vigente = false
    }
  }, [ticket])

  // Ventanas que quedan (espera, devolver, reabrir): no borran lo que se lleno en la hoja
  function abrir(nueva: Accion): void {
    setMotivo('')
    // La devolucion pide de nuevo quien retira, sin heredarlo de la hoja (A1)
    if (nueva === 'devolver') setDevuelto(null)
    if (nueva === 'retomar') {
      setTrae(null)
      setModeloNuevo(ticket.equipoModelo ?? '')
    }
    // Reabrir un archivado sin tecnico pide elegirlo
    if (nueva === 'reabrir') setTecnicoId(tecnicoPropuesto)
    setAccion(nueva)
  }

  // Si cerrarOrden es true, al lograr la accion (solucionar, devolver equipo) la orden vuelve a la
  // lista de una vez: el ticket ya no esta en la bandeja y no hay que reabrir la hoja
  async function ejecutar(
    trabajo: () => Promise<void>,
    exito: string,
    cerrarOrden = false
  ): Promise<void> {
    setEnviando(true)
    try {
      await trabajo()
      aviso.success(exito)
      setAccion(null)
      if (cerrarOrden) alCerrar()
    } catch (err) {
      aviso.error(limpiarError(err))
    } finally {
      setEnviando(false)
      await alCambiar()
    }
  }

  function confirmar(
    titulo: string,
    texto: string,
    trabajo: () => Promise<void>,
    exito: string,
    cerrarOrden = false
  ): void {
    modal.confirm({
      title: titulo,
      content: texto,
      okText: 'Sí',
      cancelText: 'No',
      onOk: () => ejecutar(trabajo, exito, cerrarOrden)
    })
  }

  const n = numeroTicket(ticket)
  const pendiente = ticket.estadoId === ESTADOS.PENDIENTE
  // Plazo del equipo en TICs (migracion 005): corre desde que se recibio, en proceso o en espera
  // El equipo se recibe solo en Altas (migraciones 010 y 011): aqui no hay "Recibir equipo"
  const plazo = semaforo(ticket, diasEspera)
  // EN ESPERA (029): 30 dias desde que entro en espera; si no llega el repuesto, se archiva
  const espera =
    ticket.estadoId === ESTADOS.EN_ESPERA && ticket.enEsperaDesde
      ? diaDePlazo(ticket.enEsperaDesde, diasRepuesto)
      : null
  // Sin equipo, PENDIENTE o EN PROCESO (029): dias para atenderlo desde que se registro
  const atencion =
    !ticket.equipoRecibidoEn &&
    (ticket.estadoId === ESTADOS.PENDIENTE || ticket.estadoId === ESTADOS.EN_PROCESO)
      ? diaDePlazo(ticket.creadoEn, diasAtencion)
      : null
  // El equipo sigue en TICs (se puede devolver estando EN ESPERA) y si ya toca devolverlo
  const equipoEnTics = !!ticket.equipoRecibidoEn && !ticket.equipoDevueltoEn
  // Fin del plazo del equipo en TICs, para decirlo en palabras ("en 4 días")
  const finEquipo = new Date(
    new Date(ticket.equipoRecibidoEn ?? ticket.creadoEn).getTime() + diasEspera * 86400000
  )
  const toca = equipoPorDevolver(ticket, diasEspera)
  // Con el equipo en TICs, al solucionar se pide quien se lo lleva (migracion 013)
  const sinEquipo = !ticket.equipoRecibidoEn
  const sinTecnico = ticket.tecnicoId === null
  const eventos = historial?.id === ticket.id ? historial.eventos : []
  // Fecha de inicio: cuando el tecnico lo tomo por primera vez (sale del historial)
  const inicio = eventos.find((e) => e.estado === 'SIENDO ATENDIDO')?.fecha

  // PENDIENTE o EN PROCESO: el tecnico llena la hoja directamente (sin ventanas aparte)
  const abierto = pendiente || ticket.estadoId === ESTADOS.EN_PROCESO
  // Guarda el borrador mientras el ticket siga abierto; cerrado, ya no hace falta
  useEffect(() => {
    if (abierto) guardarBorrador(ticket.id, { tecnicoId, categoriaId, solucion })
    else borrarBorrador(ticket.id)
  }, [abierto, ticket.id, tecnicoId, categoriaId, solucion])

  const faltaParaSolucionar =
    !tecnicoId || !categoriaId || !solucion.trim() || (!sinEquipo && retirado === null)

  // Solucionar es final: se pregunta antes, con lo que se lleno en la hoja
  function solucionar(): void {
    confirmar(
      `¿Solucionar el ticket N.º ${n}?`,
      sinEquipo
        ? 'El ticket queda SOLUCIONADO y ya no se puede cambiar.'
        : `El ticket queda SOLUCIONADO y el equipo se entrega a ${retirado?.nombre} (cédula ${retirado?.cedula}). Ya no se puede cambiar.`,
      async () => {
        await window.api.solucionarTicket(ticket.id, {
          // El de la hoja: el elegido al tomar o el que se cambio despues (la base lo acepta)
          tecnicoId: tecnicoId as number,
          categoriaId: categoriaId as number,
          falla: solucion,
          solucion,
          retiradoPor: sinEquipo ? null : (retirado?.nombre ?? null),
          retiradoCedula: sinEquipo ? null : (retirado?.cedula ?? null)
        })
        borrarBorrador(ticket.id)
      },
      sinEquipo ? `Ticket N.º ${n} solucionado` : `Ticket N.º ${n} solucionado y equipo entregado`,
      true
    )
  }

  // Botones segun el estado (los pasos permitidos de la migracion 001)
  const botones: Record<number, React.JSX.Element> = {
    [ESTADOS.PENDIENTE]: (
      <>
        <BotonConAyuda
          ayuda={'Asigna el ticket al técnico elegido y registra el inicio de la atención.'}
          type="primary"
          disabled={!tecnicoId}
          loading={enviando}
          onClick={() =>
            ejecutar(
              () => window.api.tomarTicket(ticket.id, tecnicoId as number),
              `Ticket N.º ${n} en proceso`
            )
          }
        >
          Empezar a atender
        </BotonConAyuda>
        <BotonConAyuda
          ayuda={
            faltaParaSolucionar
              ? 'Complete en la hoja el técnico, la categoría, la solución y, si corresponde, quién retira el equipo.'
              : 'Pide confirmar la solución escrita en la hoja. Al confirmar, cierra el ticket y registra la entrega del equipo si corresponde.'
          }
          disabled={faltaParaSolucionar}
          loading={enviando}
          onClick={solucionar}
        >
          Ya quedó solucionado
        </BotonConAyuda>
      </>
    ),
    [ESTADOS.EN_PROCESO]: (
      <>
        <BotonConAyuda
          ayuda={
            faltaParaSolucionar
              ? 'Complete en la hoja el técnico, la categoría, la solución y, si corresponde, quién retira el equipo.'
              : 'Pide confirmar la solución escrita en la hoja. Al confirmar, el ticket queda solucionado y ya no podrá modificarlo desde Atención.'
          }
          type="primary"
          disabled={faltaParaSolucionar}
          loading={enviando}
          onClick={solucionar}
        >
          Solucionar
        </BotonConAyuda>
        <BotonConAyuda
          ayuda={'Permite indicar el repuesto que falta y dejar el ticket esperando su llegada.'}
          onClick={() => abrir('espera')}
        >
          Poner en espera
        </BotonConAyuda>
      </>
    ),
    [ESTADOS.EN_ESPERA]: (
      <>
        {!soloDevolver && (
          <Button
            type="primary"
            onClick={() =>
              // Si el equipo ya se devolvio, la persona lo trae de nuevo: se pide quien y el modelo
              ticket.equipoDevueltoEn
                ? abrir('retomar')
                : confirmar(
                    `¿Llegó el repuesto del ticket N.º ${n}?`,
                    equipoEnTics
                      ? 'El ticket vuelve a SIENDO ATENDIDO con el mismo técnico. Los días del equipo en TICs siguen contando desde que se recibió.'
                      : 'El ticket vuelve a SIENDO ATENDIDO con el mismo técnico.',
                    () => window.api.retomarTicket(ticket.id),
                    `Ticket N.º ${n} en proceso otra vez`
                  )
            }
          >
            Llegó el repuesto
          </Button>
        )}
        {equipoEnTics && (
          <BotonConAyuda
            ayuda={
              'Permite registrar quién recibió el equipo al devolverlo. Use esta opción cuando la entrega ya se haya realizado.'
            }
            type={toca ? 'primary' : 'default'}
            danger={toca}
            onClick={() => abrir('devolver')}
          >
            Equipo devuelto
          </BotonConAyuda>
        )}
      </>
    ),
    [ESTADOS.ARCHIVADO]: (
      <>
        <BotonConAyuda
          ayuda={
            'Permite registrar quién recibió el equipo al devolverlo. Use esta opción cuando la entrega ya se haya realizado.'
          }
          type="primary"
          onClick={() => abrir('devolver')}
        >
          Equipo devuelto
        </BotonConAyuda>
        {!soloDevolver && <Button onClick={() => abrir('reabrir')}>Reabrir</Button>}
      </>
    ),
    // Cerrado por fin de ano con el equipo todavia en TICs (migracion 031): solo falta devolverlo.
    // No se reabre: el ano ya se cerro y la persona genera un ticket nuevo.
    [ESTADOS.NO_SOLUCIONADO]: (
      <BotonConAyuda
        ayuda={
          'Permite registrar quién recibió el equipo al devolverlo. Use esta opción cuando la entrega ya se haya realizado.'
        }
        type="primary"
        onClick={() => abrir('devolver')}
      >
        Equipo devuelto
      </BotonConAyuda>
    )
  }

  return (
    <>
      {contextoModal}
      {/* Cabecera (2026-11-30, especificacion UX): volver arriba a la izquierda, con el nombre de
          la lista de donde se vino, y las acciones del estado arriba a la derecha, sin franja aparte.
          Queda fija al bajar. */}
      <div className="cabecera-orden" style={{ maxWidth: 760, margin: '0 auto 12px' }}>
        <BotonVolver
          texto={soloDevolver ? 'Equipos por devolver' : 'Atención técnica'}
          onClick={alCerrar}
        />
        {!soloLectura && (
          <Space wrap>
            {botones[ticket.estadoId]}
            {/* Dar de baja (2026-12-09): solo el administrador y solo si esta abierto */}
            {!soloDevolver && (
              <BotonDarDeBaja
                ticket={ticket}
                alTerminar={async () => {
                  await alCambiar()
                  alCerrar()
                }}
              />
            )}
          </Space>
        )}
      </div>
      <Card
        title={
          <TituloWidget icono={<FileTextOutlined />}>{`Orden de trabajo N.º ${n}`}</TituloWidget>
        }
        style={{ maxWidth: 760, margin: '0 auto' }}
      >
        <Descriptions
          title="Identificación del usuario solicitante"
          bordered
          size="small"
          column={{ xs: 1, sm: 2 }}
          extra={<Tag color={colorEstado(ticket.estado)}>{ticket.estado}</Tag>}
        >
          <Descriptions.Item label="Usuario" span={2}>
            {ticket.solicitante}
          </Descriptions.Item>
          <Descriptions.Item label="Cédula" span={2}>
            {ticket.cedula}
          </Descriptions.Item>
          <Descriptions.Item label="Reparto">{ticket.reparto}</Descriptions.Item>
          <Descriptions.Item label="Teléfono">{ticket.telefono}</Descriptions.Item>
          <Descriptions.Item label="Fecha">
            {dayjs(ticket.creadoEn).format('DD/MM/YYYY')}
          </Descriptions.Item>
          <Descriptions.Item label="Hora">
            {dayjs(ticket.creadoEn).format('HH:mm')}
          </Descriptions.Item>
          {equipoPorRegistrar(ticket.descripcion) && (
            <Descriptions.Item label="Equipo por registrar" span={2}>
              {equipoPorRegistrar(ticket.descripcion)}: no está en el inventario. Regístrelo en
              Equipos con el custodio y anote su código en este ticket.
            </Descriptions.Item>
          )}
          {equipoPorAsignar(ticket.descripcion) && (
            <Descriptions.Item label="Equipo por asignar" span={2}>
              {equipoPorAsignar(ticket.descripcion)}: está en el inventario a nombre de otra
              persona. Páselo al solicitante con Asignar equipo existente si corresponde.
            </Descriptions.Item>
          )}
          <Descriptions.Item label="Requerimiento / Reporte de falla" span={2}>
            {ticket.descripcion}
          </Descriptions.Item>
        </Descriptions>

        <Descriptions
          title="Mantenimiento TIC DIRACE"
          bordered
          size="small"
          column={{ xs: 1, sm: 2 }}
          style={{ marginTop: 24 }}
        >
          <Descriptions.Item label="Técnico designado" span={2}>
            {/* Se escribe ahi mismo: se elige o se escribe el nombre; si no existe,
                se agrega. PENDIENTE: con el se toma o se soluciona. EN PROCESO: si lo atiende otro,
                se cambia y se guarda al solucionar. Cerrado o archivado: solo se lee. */}
            {abierto && !soloLectura ? (
              <SelectorTecnico
                value={tecnicoId}
                onChange={setTecnicoId}
                alError={(m) => aviso.error(limpiarError(m))}
                style={{ width: '100%' }}
              />
            ) : (
              (ticket.tecnico ?? '-')
            )}
          </Descriptions.Item>
          <Descriptions.Item label="Fecha de inicio" span={2}>
            {inicio ? fecha(inicio) : '-'}
          </Descriptions.Item>
          {ticket.motivoEspera && ticket.estadoId === ESTADOS.EN_ESPERA && (
            <Descriptions.Item label="En espera por" span={2}>
              {ticket.motivoEspera}
            </Descriptions.Item>
          )}
          {atencion && (
            <Descriptions.Item label="Plazo para atenderlo" span={2}>
              {atencion.vencido ? (
                <Tag color="red">
                  {pendiente ? 'Atrasado sin atender' : 'Atrasado sin solucionar'}
                </Tag>
              ) : (
                <Tag color={colorDePlazo(atencion)}>
                  Día {atencion.actual} de {atencion.total}
                </Tag>
              )}
              {atencion.vencido
                ? `pasaron más de ${atencion.total} días desde que se registró`
                : `hasta el ${dayjs(atencion.fin).format('DD/MM/YYYY')}; si hace falta un repuesto, póngalo en espera`}
            </Descriptions.Item>
          )}
          {espera && (
            <Descriptions.Item label="Plazo en espera" span={2}>
              <Tag color={colorDePlazo(espera)}>
                Día {espera.actual} de {espera.total}
              </Tag>
              si el repuesto no llega, se archiva solo {cuandoEnPalabras(espera.fin)} (
              {dayjs(espera.fin).format('DD/MM/YYYY')})
            </Descriptions.Item>
          )}
          {plazo && (
            <Descriptions.Item label="Plazo del equipo en TICs" span={2}>
              <Tag color={toca ? 'red' : plazo.color}>
                Día {plazo.dias} de {diasEspera}
              </Tag>
              {ticket.estadoId === ESTADOS.EN_ESPERA
                ? toca
                  ? 'ya hay que devolver el equipo; el ticket sigue esperando el repuesto'
                  : `se devuelve el equipo ${cuandoEnPalabras(finEquipo)}, aunque el ticket siga esperando`
                : diasHasta(finEquipo) >= 0
                  ? `si no se soluciona, se archiva solo ${cuandoEnPalabras(finEquipo)} y el equipo se devuelve`
                  : 'si no se soluciona, se archiva solo y el equipo se devuelve'}
            </Descriptions.Item>
          )}
          {ticket.estadoId === ESTADOS.EN_ESPERA && ticket.equipoDevueltoEn && (
            <Descriptions.Item label="Equipo devuelto" span={2}>
              {fecha(ticket.equipoDevueltoEn)}: cuando llegue el repuesto, la persona lo trae de
              nuevo
            </Descriptions.Item>
          )}
          {/* Codigo del sticker (migracion 022), aunque el equipo no se quede en TICs */}
          {ticket.equipoCodigo && (
            <Descriptions.Item label="Código del equipo" span={2}>
              {ticket.equipoCodigo}
            </Descriptions.Item>
          )}
          {ticket.equipoRecibidoEn ? (
            <>
              <Descriptions.Item label="Equipo en TICs desde" span={2}>
                {fecha(ticket.equipoRecibidoEn)}
              </Descriptions.Item>
              {ticket.equipoModelo && (
                <Descriptions.Item label="Modelo del equipo" span={2}>
                  {ticket.equipoModelo}
                </Descriptions.Item>
              )}
              {ticket.equipoEntregadoPor && (
                <Descriptions.Item label="Dejó el equipo" span={2}>
                  {ticket.equipoEntregadoPor}
                </Descriptions.Item>
              )}
            </>
          ) : (
            <Descriptions.Item label="Equipo" span={2}>
              No se dejó el equipo en TICs
            </Descriptions.Item>
          )}
          {ticket.archivadoEn && (
            <Descriptions.Item label="Archivado" span={2}>
              {fecha(ticket.archivadoEn)}
            </Descriptions.Item>
          )}
        </Descriptions>

        {/* Lo que llena el tecnico, directo en la hoja: sin ventanas aparte */}
        {abierto && (
          <>
            <Divider titlePlacement="start">Trabajo del técnico</Divider>
            <Form layout="vertical">
              <Form.Item label="Categoría" required>
                {/* Con tarjetas, como "¿Cuál es su problema?" en Altas y en el portal */}
                <OpcionesTarjeta
                  etiqueta="Categoría del problema"
                  valor={categoriaId}
                  onChange={setCategoriaId}
                  opciones={categorias.map((c) => ({
                    valor: c.id,
                    titulo: c.nombre,
                    icono: iconoCategoria(c.nombre),
                    ayuda: ayudaCategoria(c.alcance)
                  }))}
                />
              </Form.Item>
              <Form.Item label="Falla y solución" required>
                <Input.TextArea
                  value={solucion}
                  onChange={(e) => setSolucion(e.target.value)}
                  autoSize={{ minRows: 3 }}
                  placeholder="Ej.: cable de poder dañado, se cambió"
                />
              </Form.Item>
              {/* Con el equipo en TICs, al solucionar se entrega: se anota quien se lo lleva */}
              {!sinEquipo && (
                <CampoConAyuda
                  ayuda="Identifique a la persona que retira el equipo. Si es otra persona, cambie la cédula del solicitante por la de quien lo recibe."
                  label="¿Quién se lleva el equipo?"
                  required
                >
                  <CampoPersonaEquipo
                    inicial={{ cedula: ticket.cedula, nombre: '' }}
                    solicitante={solicitante}
                    onChange={setRetirado}
                  />
                </CampoConAyuda>
              )}
            </Form>
          </>
        )}

        {/* El historial no se muestra en Atencion: la base lo
            sigue guardando y de el sale la "Fecha de inicio". Se vera en Consulta. */}
      </Card>

      {/* Poner en espera: que falta. Sigue en proceso: el plazo no se reinicia ni se detiene */}
      <Modal
        open={accion === 'espera'}
        title={
          <EtiquetaConAyuda
            ayuda={`Tiene ${diasRepuesto} días para que llegue el repuesto; si no llega, se archiva solo.${ticket.equipoRecibidoEn ? ` El equipo se devuelve al cumplir ${diasEspera} días en TICs, aunque el ticket siga en espera.` : ''}`}
          >{`Poner en espera el ticket N.º ${n}`}</EtiquetaConAyuda>
        }
        okText="Poner en espera"
        cancelText="Volver"
        okButtonProps={{ disabled: !motivo.trim(), loading: enviando }}
        onCancel={() => setAccion(null)}
        onOk={() =>
          ejecutar(() => window.api.ponerEnEspera(ticket.id, motivo), `Ticket N.º ${n} en espera`)
        }
      >
        <Form layout="vertical">
          <Form.Item label="¿Qué falta?" required>
            <Input.TextArea
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              autoSize={{ minRows: 2 }}
              placeholder="Ej.: falta disco duro de 500 GB"
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* Reabrir: el equipo sigue en TICs y el plazo empieza de nuevo (migracion 011).
          Si se archivo sin que nadie lo tomara, hay que elegir el tecnico */}
      <Modal
        open={accion === 'reabrir'}
        title={
          <EtiquetaConAyuda
            ayuda={`Llegó el repuesto: el ticket vuelve a SIENDO ATENDIDO con el mismo número. El equipo sigue en TICs, así que el plazo de ${diasEspera} días empieza de nuevo desde ahora.`}
          >{`Reabrir el ticket N.º ${n}`}</EtiquetaConAyuda>
        }
        okText="Reabrir"
        cancelText="Volver"
        okButtonProps={{ disabled: sinTecnico && !tecnicoId, loading: enviando }}
        onCancel={() => setAccion(null)}
        onOk={() =>
          ejecutar(
            () => window.api.reabrirTicket(ticket.id, sinTecnico ? (tecnicoId as number) : null),
            `Ticket N.º ${n} reabierto`
          )
        }
      >
        <Form layout="vertical">
          {sinTecnico ? (
            <Form.Item label="Técnico que lo atiende" required>
              <SelectorTecnico
                value={tecnicoId}
                onChange={setTecnicoId}
                alError={(m) => aviso.error(limpiarError(m))}
              />
            </Form.Item>
          ) : (
            <p>
              Lo sigue atendiendo <b>{ticket.tecnico}</b>.
            </p>
          )}
        </Form>
      </Modal>

      {/* Equipo devuelto: el motivo es obligatorio (migracion 008) y queda en el historial */}
      <Modal
        open={accion === 'devolver'}
        title={
          <EtiquetaConAyuda
            ayuda={
              ticket.estadoId === ESTADOS.EN_ESPERA
                ? 'Se quita el aviso de la campana. El ticket sigue EN ESPERA: cuando llegue el repuesto, la persona trae el equipo de nuevo.'
                : 'Se quita el aviso de la campana. El ticket sigue ARCHIVADO y se puede reabrir si llega el repuesto.'
            }
          >{`Devolver el equipo del ticket N.º ${n}`}</EtiquetaConAyuda>
        }
        okText="Equipo devuelto"
        cancelText="Volver"
        okButtonProps={{ disabled: !motivo.trim() || devuelto === null, loading: enviando }}
        onCancel={() => setAccion(null)}
        destroyOnHidden
        onOk={() =>
          devuelto &&
          ejecutar(
            () =>
              window.api.equipoDevuelto(ticket.id, {
                motivo,
                retiradoPor: devuelto.nombre,
                retiradoCedula: devuelto.cedula
              }),
            'Equipo devuelto',
            true
          )
        }
      >
        <Form layout="vertical">
          <CampoConAyuda
            ayuda="Identifique a la persona que retira el equipo. Si es otra persona, cambie la cédula del solicitante por la de quien lo recibe."
            label="¿Quién se lleva el equipo?"
            required
          >
            <CampoPersonaEquipo
              inicial={{ cedula: ticket.cedula, nombre: '' }}
              solicitante={solicitante}
              onChange={setDevuelto}
            />
          </CampoConAyuda>
          <Form.Item label="¿Por qué se devuelve el equipo?" required>
            <Input.TextArea
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              autoSize={{ minRows: 2 }}
              placeholder="Ej.: no tiene solución, la placa madre está dañada"
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* Llego el repuesto con el equipo ya devuelto (029): la persona lo trae de nuevo */}
      <Modal
        open={accion === 'retomar'}
        title={
          <EtiquetaConAyuda
            ayuda={`El equipo se había devuelto mientras esperaba el repuesto. El ticket vuelve a SIENDO ATENDIDO y los ${diasEspera} días del equipo en TICs empiezan de nuevo desde ahora.`}
          >{`Llegó el repuesto del ticket N.º ${n}`}</EtiquetaConAyuda>
        }
        okText="Recibir el equipo y continuar"
        cancelText="Volver"
        okButtonProps={{ disabled: trae === null || !modeloNuevo.trim(), loading: enviando }}
        onCancel={() => setAccion(null)}
        destroyOnHidden
        onOk={() =>
          trae &&
          ejecutar(
            () =>
              window.api.retomarTicket(ticket.id, {
                entregadoPor: trae.nombre,
                entregadoCedula: trae.cedula,
                modelo: modeloNuevo
              }),
            `Ticket N.º ${n} en proceso otra vez`
          )
        }
      >
        <Form layout="vertical">
          <CampoConAyuda
            ayuda="Identifique a quien entrega físicamente el equipo a TICs. Si no es el solicitante, escriba la cédula de esa persona."
            label="¿Quién trae el equipo?"
            required
          >
            <CampoPersonaEquipo
              inicial={{ cedula: ticket.cedula, nombre: '' }}
              solicitante={solicitante}
              onChange={setTrae}
            />
          </CampoConAyuda>
          <Form.Item label="Modelo del equipo" required>
            <Input value={modeloNuevo} onChange={(e) => setModeloNuevo(e.target.value)} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}

export default PanelTicket
