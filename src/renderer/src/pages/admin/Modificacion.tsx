import EtiquetaConAyuda from '../../components/EtiquetaConAyuda'
import CampoConAyuda from '../../components/CampoConAyuda'
import BotonConAyuda from '../../components/BotonConAyuda'
import { useCallback, useEffect, useState } from 'react'
import TicketsRecientes from '../../components/TicketsRecientes'
import {
  Button,
  Alert,
  Card,
  Descriptions,
  Divider,
  Form,
  Input,
  message,
  Modal,
  Radio,
  Space,
  Table,
  Tag
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import {
  EditOutlined,
  FileTextOutlined,
  PrinterOutlined,
  UnorderedListOutlined,
  UserOutlined
} from '@ant-design/icons'
import CampoCedula from '../../components/CampoCedula'
import CampoPersonaEquipo, { type PersonaEquipo } from '../../components/CampoPersonaEquipo'
import SelectorTecnico from '../../components/SelectorTecnico'
import {
  ESTADOS,
  nombrePrioridad,
  type Categoria,
  type Persona,
  type TicketConsulta,
  type GradoPrioridad,
  type NivelPrioridad,
  type PrioridadTicket
} from '../../../../shared/tipos'
import SelectorPrioridad, { EtiquetaPrioridad } from '../../components/PrioridadTicket'
import { colorEstado, fechaHora, limpiarError, numeroTicket } from '../../utils/formato'
import { useSesion } from '../../utils/sesion'
import LineaEquipo from '../../components/LineaEquipo'
import TituloWidget from '../../components/TituloWidget'
import VistaOrdenes from '../../components/VistaOrdenes'
import { firmasListas, useFirmasOrden } from '../../utils/firmas'
import SelectorReparto, { TituloGrupo } from '../../components/SelectorReparto'
import { filtrarReparto, gruposReparto, useRepartoVista } from '../../utils/repartoVista'
import BotonVolver from '../../components/BotonVolver'
import BotonDarDeBaja from '../../components/BotonDarDeBaja'

// Sigue el orden de la hoja "Orden de trabajo" de TIC DIRACE.
// - La orden se busca por cedula: salen los tickets de esa persona, solo con
//   N.º, fecha y estado, y se elige uno con el icono del lapiz.
// - Mismo estilo que Consulta: recuadros "Solicitante" y
//   "Resultados", columna "Opciones" con iconos y la tabla centrada.
// - En la orden (migracion 014): se corrige el "Trabajo realizado" (la solucion) de los
//   SOLUCIONADOS, y se reactivan los ARCHIVADOS y los SOLUCIONADOS con el mismo numero y un motivo.
// - De los SOLUCIONADOS tambien se corrige la categoria (migracion 038).

function Modificacion(): React.JSX.Element {
  const [modal, contextoModal] = Modal.useModal()
  const [aviso, contextoAviso] = message.useMessage()
  const sesion = useSesion()
  const [error, setError] = useState('')

  // Busqueda por cedula
  const [persona, setPersona] = useState<Persona | null>(null)
  const [busqueda, setBusqueda] = useState<{ cedula: string; tickets: TicketConsulta[] } | null>(
    null
  )

  // Orden abierta, con su historial (solo para las fechas de inicio y culminacion)
  const [orden, setOrden] = useState<TicketConsulta | null>(null)
  const [hojaHtml, setHojaHtml] = useState<string | null>(null)
  // Al cancelar, la hoja se vuelve a dibujar con lo guardado
  const [vueltaHoja, setVueltaHoja] = useState(0)
  // Lo escrito sobre la hoja y guardado en la base (079): repuestos, estado final, tipo de equipo...
  const [hojaGuardada, setHojaGuardada] = useState<Record<string, string>>({})
  // Firmas y lo que la base no tiene (oficina, serie, repuestos...): se llenan sobre la hoja solo
  // para imprimir desde aqui (2026-11-25), igual que en Consulta
  // Empiezan con las guardadas en Firmas de la orden (2026-11-27)
  const [firmas, setFirmas] = useFirmasOrden()
  const [camposTecnico, setCamposTecnico] = useState<string[]>([])
  const [imprimiendo, setImprimiendo] = useState(false)
  // Ventana "Equipo en TICs" (abiertos), sobre la hoja
  const [viendoEquipo, setViendoEquipo] = useState(false)
  const [trabajo, setTrabajo] = useState('')
  // Categoria de la orden y las vigentes para elegir (038)
  const [categoriaId, setCategoriaId] = useState<number | undefined>()
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [guardando, setGuardando] = useState(false)
  // Ventana Reactivar
  const [reactivando, setReactivando] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [tecnicoId, setTecnicoId] = useState<number | undefined>()
  // Quien trae de nuevo el equipo, con su cedula (025). null mientras falte algo.
  const [entregado, setEntregado] = useState<PersonaEquipo | null>(null)
  const [modelo, setModelo] = useState('')
  const [enviando, setEnviando] = useState(false)
  // Si dejo o no el equipo en TICs (039): lo elegido, quien lo deja y el modelo
  const [dejoEquipo, setDejoEquipo] = useState(false)
  const [dejaEquipo, setDejaEquipo] = useState<PersonaEquipo | null>(null)
  const [modeloEquipo, setModeloEquipo] = useState('')
  const [recibe, setRecibe] = useState<{ permitido: boolean; dias: number } | null>(null)
  // Prioridad corregida (067); null mientras no se cambie
  const [prioridadNueva, setPrioridadNueva] = useState<PrioridadTicket | null>(null)
  // Prioridad de cada grado, para saber la que corresponde al solicitante; vacia sin la 067
  const [prioridadesGrado, setPrioridadesGrado] = useState<GradoPrioridad[]>([])
  useEffect(() => {
    window.api
      .prioridadesDeGrados()
      .then(setPrioridadesGrado)
      .catch(() => setPrioridadesGrado([]))
  }, [])

  // CampoCedula avisa con la persona encontrada, o null si la cedula cambia o no consta
  const alPersona = useCallback((p: Persona | null) => setPersona(p), [])
  const cedula = persona?.cedula ?? null

  // Tickets de la persona. Se repite cuando cualquier PC registra o cambia un ticket.
  useEffect(() => {
    if (!cedula) return
    let vigente = true
    const cargarLista = (): void => {
      window.api
        .ticketsDePersona(cedula)
        .then((tickets) => {
          if (!vigente) return
          setBusqueda({ cedula, tickets })
          setError('')
        })
        .catch((err) => vigente && setError(`No se pudo buscar: ${limpiarError(err)}`))
    }
    cargarLista()
    const dejarDeEscuchar = window.api.alCambiarTickets(cargarLista)
    return () => {
      vigente = false
      dejarDeEscuchar()
    }
  }, [cedula])

  // Si hoy se reciben equipos: en los ultimos dias del ano no (031), igual que en Altas
  useEffect(() => {
    window.api
      .recibeEquipos()
      .then(setRecibe)
      .catch(() => setRecibe(null))
  }, [])

  // Las categorias vigentes, para corregir la de un solucionado
  useEffect(() => {
    window.api
      .listarCategorias()
      .then(setCategorias)
      .catch(() => setCategorias([]))
  }, [])

  const ticketsPersona = cedula && busqueda?.cedula === cedula ? busqueda.tickets : []
  // Por reparto (2026-11-30): "todos" los agrupa; se puede elegir uno
  const vista = useRepartoVista()
  const tickets = filtrarReparto(ticketsPersona, vista.valor)
  const cargando = cedula !== null && busqueda?.cedula !== cedula && !error

  // Trae la orden de la base (y su historial)
  const cargar = useCallback(
    async (id: number): Promise<void> => {
      const encontrada = await window.api.obtenerOrden(id)
      setOrden(encontrada)
      setTrabajo(encontrada?.solucion ?? '')
      setCategoriaId(encontrada?.categoriaId ?? undefined)
      setDejoEquipo(!!encontrada?.equipoRecibidoEn)
      setPrioridadNueva(null)
      setDejaEquipo(null)
      setModeloEquipo('')
      // La hoja de trabajo tal como se imprime, solo para verla (2026-11-25); se vuelve a pedir
      // despues de guardar, asi muestra lo corregido
      setHojaHtml(null)
      setFirmas((f) => ({ ...f, porTicket: {} }))
      setHojaGuardada({})
      if (encontrada) {
        // Lo guardado de la hoja: se pone en sus campos y la hoja se vuelve a dibujar con ello
        window.api
          .hojaOrden([id])
          .then((guardada) => {
            setHojaGuardada(guardada)
            setFirmas((f) => ({ ...f, porTicket: { ...guardada } }))
            setVueltaHoja((v) => v + 1)
          })
          .catch(() => undefined)
        window.api
          .vistaOrdenes([id], true, true)
          .then(setHojaHtml)
          .catch(() => setHojaHtml(null))
      }
    },
    [setFirmas]
  )

  function abrirOrden(id: number): void {
    cargar(id).catch((err) => setError(`No se pudo abrir la orden: ${limpiarError(err)}`))
  }

  // Si otra PC cambia la orden abierta, se vuelve a traer
  useEffect(() => {
    if (!orden) return
    const id = orden.id
    return window.api.alCambiarTickets(() => {
      cargar(id).catch(() => {})
    })
  }, [orden, cargar])

  // Vuelve a la busqueda: sigue la misma persona con su lista
  function volver(): void {
    setOrden(null)
  }

  const columnas: ColumnsType<TicketConsulta> = [
    {
      title: 'N.º',
      dataIndex: 'id',
      width: 110,
      align: 'center',
      render: (_: number, t) => <b>{numeroTicket(t)}</b>
    },
    {
      title: 'Fecha',
      dataIndex: 'creadoEn',
      width: 150,
      align: 'center',
      render: (f: string) => fechaHora(f)
    },
    // La lista solo muestra N.º, fecha y estado: lo demas se ve al entrar a la
    // orden con el lapiz
    {
      title: 'Estado',
      dataIndex: 'estado',
      align: 'center',
      // Debajo, donde esta el equipo (para no confundir "sin equipo" con "ya se lo llevo")
      render: (estado: string, t: TicketConsulta) => (
        <>
          <Tag color={colorEstado(estado)}>{estado}</Tag>
          <LineaEquipo ticket={t} />
        </>
      )
    },
    {
      title: 'Acciones',
      key: 'opciones',
      width: 100,
      align: 'center',
      render: (_: unknown, t: TicketConsulta) => (
        <BotonConAyuda
          ayuda="Abre la orden para corregir sus datos. Los cambios se aplican con Guardar cambios."
          className="boton-opcion opcion-editar"
          type="text"
          icon={<EditOutlined />}
          aria-label={`Modificar la orden ${numeroTicket(t)}`}
          onClick={() => abrirOrden(t.id)}
        />
      )
    }
  ]

  // La orden de trabajo abierta, con lo que se puede corregir y reactivar
  const nombrePrioridadTicket = (p: PrioridadTicket): string =>
    p.casoPrioritario ? 'Crítica (caso prioritario)' : nombrePrioridad(p.nivel)

  function vistaOrden(o: TicketConsulta): React.JSX.Element {
    const n = numeroTicket(o)
    const solucionado = o.estadoId === ESTADOS.SOLUCIONADO
    // Abierto: todavia no se soluciona; se le puede poner la categoria (038)
    const abierto = (
      [ESTADOS.PENDIENTE, ESTADOS.EN_PROCESO, ESTADOS.EN_ESPERA] as number[]
    ).includes(o.estadoId)
    const sePuedeReactivar = solucionado || o.estadoId === ESTADOS.ARCHIVADO
    // Si dejo o no el equipo en TICs se corrige solo en PENDIENTE o EN PROCESO (039)
    const corrigeEquipo = ([ESTADOS.PENDIENTE, ESTADOS.EN_PROCESO] as number[]).includes(o.estadoId)
    const teniaEquipo = !!o.equipoRecibidoEn
    const equipoCambio = dejoEquipo !== teniaEquipo
    // Quien deja el equipo y el modelo son opcionales (2026-12-09)
    const equipoCompleto = true
    // El equipo ya salio de TICs (devuelto o entregado): para reactivar, la persona lo trae de nuevo
    const equipoAfuera = !!o.equipoRecibidoEn && !!o.equipoDevueltoEn
    const sinTecnico = o.tecnicoId === null
    const trabajoCambio = trabajo.trim() !== (o.solucion ?? '').trim()
    const categoriaCambio = categoriaId !== (o.categoriaId ?? undefined)
    // Prioridad (067): la guardada, la que se ve y si cambio. La del grado sale del grado con que
    // empieza el nombre del solicitante ("CRNL PEREZ JUAN")
    const prioridadGuardada: PrioridadTicket = {
      nivel: (o.prioridad || 1) as NivelPrioridad,
      casoPrioritario: o.casoPrioritario
    }
    const prioridadVista = prioridadNueva ?? prioridadGuardada
    const prioridadCambio =
      prioridadVista.nivel !== prioridadGuardada.nivel ||
      prioridadVista.casoPrioritario !== prioridadGuardada.casoPrioritario
    const gradoSolicitante = o.solicitante.split(' ')[0] ?? ''
    const nivelGrado = (prioridadesGrado.find((g) => g.nombre === gradoSolicitante)?.prioridad ??
      1) as NivelPrioridad
    // Lo escrito sobre la hoja de esta orden ("x-<campo>-<id>"), sin vacios, para comparar
    const deLaHoja = (m: Record<string, string> | undefined): string =>
      JSON.stringify(
        Object.entries(m ?? {})
          .filter(([k, v]) => k.startsWith('x-') && k.endsWith(`-${o.id}`) && String(v).trim())
          .map(([k, v]) => [k, String(v).trim()])
          .sort(([a], [b]) => (a < b ? -1 : 1))
      )
    const hojaCambio = deLaHoja(firmas.porTicket) !== deLaHoja(hojaGuardada)
    const hayCambio = trabajoCambio || categoriaCambio || hojaCambio
    // Abierto: lo que cambio entre categoria, trabajo y equipo, y si esta listo para guardar
    const cambioDeOrden =
      categoriaCambio || trabajoCambio || (corrigeEquipo && equipoCambio) || prioridadCambio
    const hayCambioAbierto = cambioDeOrden || hojaCambio
    const cambioAbiertoCompleto =
      (!categoriaCambio || categorias.some((c) => c.id === categoriaId)) &&
      (!equipoCambio || equipoCompleto)
    const nombreCategoria = (id: number | undefined): string =>
      categorias.find((c) => c.id === id)?.nombre ?? o.categoria ?? '-'

    function guardarTrabajo(): void {
      modal.confirm({
        title: `¿Guardar los cambios de la orden N.º ${n}?`,
        width: 560,
        content: (
          <>
            {categoriaCambio && (
              <p>
                <b>Categoría:</b> de {nombreCategoria(o.categoriaId ?? undefined)} a{' '}
                {nombreCategoria(categoriaId)}
              </p>
            )}
            {trabajoCambio && (
              <>
                <p>
                  <b>Trabajo realizado antes:</b> {o.solucion}
                </p>
                <p>
                  <b>Trabajo realizado después:</b> {trabajo.trim()}
                </p>
              </>
            )}
            {hojaCambio && (
              <p>
                <b>Datos escritos en la hoja:</b> se guardan y salen al volver a abrir o imprimir la
                orden.
              </p>
            )}
          </>
        ),
        okText: 'Sí, guardar',
        cancelText: 'Revisar',
        onOk: async () => {
          setGuardando(true)
          try {
            if (trabajoCambio || categoriaCambio) {
              await window.api.corregirTrabajo(o.id, trabajo, categoriaId as number)
            }
            if (hojaCambio) await window.api.guardarHoja(o.id, firmas.porTicket ?? {})
            aviso.success(
              trabajoCambio && categoriaCambio
                ? 'Trabajo realizado y categoría corregidos'
                : categoriaCambio
                  ? 'Categoría corregida'
                  : trabajoCambio
                    ? 'Trabajo realizado corregido'
                    : 'Datos de la hoja guardados'
            )
          } catch (err) {
            aviso.error(limpiarError(err))
          } finally {
            setGuardando(false)
            await cargar(o.id).catch(() => {})
          }
        }
      })
    }

    // Abierto: un solo "Guardar cambios" para la categoria, el trabajo realizado y el equipo en TICs
    //. Se guarda todo junto: si una parte falla, no se guarda ninguna.
    function guardarAbierto(): void {
      modal.confirm({
        title: `¿Guardar los cambios de la orden N.º ${n}?`,
        width: 580,
        content: (
          <>
            {categoriaCambio && (
              <p>
                <b>Categoría:</b> de{' '}
                {o.categoriaId ? nombreCategoria(o.categoriaId) : 'sin categoría todavía'} a{' '}
                {nombreCategoria(categoriaId)}
              </p>
            )}
            {trabajoCambio && (
              <>
                <p>
                  <b>Trabajo realizado antes:</b> {o.solucion || 'sin anotar'}
                </p>
                <p>
                  <b>Trabajo realizado ahora:</b> {trabajo.trim() || 'sin anotar (se borra)'}
                </p>
              </>
            )}
            {prioridadCambio && (
              <p>
                <b>Prioridad:</b> de {nombrePrioridadTicket(prioridadGuardada)} a{' '}
                {nombrePrioridadTicket(prioridadVista)}
              </p>
            )}
            {equipoCambio && (
              <p>
                <b>Equipo en TICs:</b> de {teniaEquipo ? 'Sí' : 'No'} a {dejoEquipo ? 'Sí' : 'No'}.{' '}
                {dejoEquipo
                  ? `Lo deja ${dejaEquipo?.nombre} (C.I. ${dejaEquipo?.cedula}), modelo ${modeloEquipo.trim()}. El plazo de ${recibe?.dias ?? 7} días para solucionarlo empieza ahora.`
                  : 'Se borran quién dejó el equipo, su cédula y el modelo.'}
              </p>
            )}
            {hojaCambio && (
              <p>
                <b>Datos escritos en la hoja:</b> se guardan y salen al volver a abrir o imprimir la
                orden.
              </p>
            )}
          </>
        ),
        okText: 'Sí, guardar',
        cancelText: 'Revisar',
        onOk: async () => {
          setGuardando(true)
          try {
            if (hojaCambio) await window.api.guardarHoja(o.id, firmas.porTicket ?? {})
            if (cambioDeOrden)
              await window.api.guardarAbierto(o.id, {
                categoriaId: categoriaCambio ? (categoriaId ?? null) : null,
                trabajo: trabajoCambio ? trabajo.trim() : null,
                equipo: !equipoCambio
                  ? null
                  : dejoEquipo
                    ? {
                        dejo: true,
                        datos: {
                          entregadoPor: dejaEquipo?.nombre ?? '',
                          entregadoCedula: dejaEquipo?.cedula ?? '',
                          modelo: modeloEquipo.trim()
                        }
                      }
                    : { dejo: false },
                prioridad: prioridadCambio ? prioridadVista : null
              })
            aviso.success('Cambios guardados')
          } catch (err) {
            aviso.error(limpiarError(err))
          } finally {
            setGuardando(false)
            await cargar(o.id).catch(() => {})
          }
        }
      })
    }

    function abrirReactivar(): void {
      setMotivo('')
      // Si el ticket no tiene tecnico, se propone el que entro a la app (se puede cambiar)
      setTecnicoId(sesion?.rol === 'tecnico' ? sesion.id : undefined)
      // Casi siempre lo trae el mismo solicitante (lo propone CampoPersonaEquipo) y es el mismo equipo
      setEntregado(null)
      setModelo(o.equipoModelo ?? '')
      setReactivando(true)
    }

    async function reactivar(): Promise<void> {
      setEnviando(true)
      try {
        await window.api.reactivarTicket(o.id, {
          motivo,
          tecnicoId: sinTecnico ? (tecnicoId ?? null) : null,
          entregadoPor: equipoAfuera ? (entregado?.nombre ?? null) : null,
          entregadoCedula: equipoAfuera ? (entregado?.cedula ?? null) : null,
          modelo: equipoAfuera ? modelo : null
        })
        aviso.success(`Orden N.º ${n} reactivada: ahora está SIENDO ATENDIDO en Atención`)
        setReactivando(false)
      } catch (err) {
        aviso.error(limpiarError(err))
      } finally {
        setEnviando(false)
        await cargar(o.id).catch(() => {})
      }
    }

    // Lo que se corrigio y no se guardo no sale en el PDF: primero "Guardar cambios"
    const sinGuardar = solucionado ? hayCambio : abierto ? hayCambioAbierto : false
    const listasFirmas = firmasListas(firmas, camposTecnico)
    async function imprimirOrden(): Promise<void> {
      setImprimiendo(true)
      try {
        const ruta = await window.api.ordenesPdf([o.id], firmas)
        if (!ruta) return
        aviso.success({
          content: (
            <>
              Orden de trabajo guardada.{' '}
              <Button type="link" size="small" onClick={() => window.api.abrirArchivo(ruta)}>
                Abrir
              </Button>
            </>
          ),
          duration: 10
        })
      } catch (err) {
        aviso.error(`No se pudo imprimir: ${limpiarError(err)}`)
      } finally {
        setImprimiendo(false)
      }
    }

    return (
      <>
        <Card
          title={
            <TituloWidget
              icono={<FileTextOutlined />}
              ayuda="Corrija la categoría y el trabajo realizado en la sección 5 de la hoja. Los demás espacios celestes son para imprimir. Los cambios guardados quedan en el historial con lo anterior y lo nuevo."
            >{`Orden de trabajo N.º ${n}`}</TituloWidget>
          }
          extra={
            <Space wrap>
              {/* Dar de baja (2026-12-09): solo el administrador y solo si esta abierto; despues se
                  vuelve a leer la orden para verla ANULADA */}
              <BotonDarDeBaja
                ticket={o}
                alTerminar={async () => setOrden(await window.api.obtenerOrden(o.id))}
              />
              <BotonConAyuda
                ayuda={
                  sinGuardar
                    ? 'Guarde los cambios antes de imprimir.'
                    : !listasFirmas
                      ? 'Corrija la C.I. en rojo de las firmas: no es válida.'
                      : !hojaHtml
                        ? 'Espere a que se cargue la hoja de la orden.'
                        : 'Guarda la orden de trabajo en PDF con los datos de la hoja, para imprimirla o revisarla.'
                }
                icon={<PrinterOutlined />}
                loading={imprimiendo}
                disabled={sinGuardar || !listasFirmas || !hojaHtml}
                onClick={() => void imprimirOrden()}
              >
                Imprimir orden
              </BotonConAyuda>

              <BotonVolver texto="Buscar otra orden" onClick={volver} />
            </Space>
          }
          style={{ maxWidth: 900, margin: '0 auto' }}
        >
          {/* La orden se corrige sobre la misma hoja que se imprime (2026-11-25):
              en la seccion 5 la categoria y el trabajo realizado. Arriba, el estado, el equipo en
              TICs (abiertos) y un solo "Guardar cambios". */}
          {/* Arriba y fijo al bajar por la hoja (2026-11-26), con los botones azules */}
          <div
            className="acciones-fijas"
            style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}
          >
            <Space wrap>
              <Tag color={colorEstado(o.estado)}>{o.estado}</Tag>
              {/* Prioridad (067): se corrige en los abiertos; en los demas solo se ve */}
              {prioridadesGrado.length > 0 && !abierto && (
                <EtiquetaPrioridad nivel={o.prioridad} caso={o.casoPrioritario} />
              )}
            </Space>
            {prioridadesGrado.length > 0 && abierto && (
              <div className="prioridad-en-barra">
                <SelectorPrioridad
                  valor={prioridadVista}
                  nivelGrado={nivelGrado}
                  grado={gradoSolicitante}
                  onChange={setPrioridadNueva}
                />
              </div>
            )}
            {(solucionado || abierto) && (
              <Space wrap>
                {abierto && corrigeEquipo && (
                  <BotonConAyuda
                    ayuda="Abre los datos de recepción del equipo. Los cambios se aplican al pulsar Guardar cambios en la orden."
                    onClick={() => setViendoEquipo(true)}
                  >
                    Equipo en TICs: {dejoEquipo ? 'Sí' : 'No'}
                  </BotonConAyuda>
                )}
                <Button
                  disabled={solucionado ? !hayCambio : !hayCambioAbierto}
                  onClick={() => {
                    setCategoriaId(o.categoriaId ?? undefined)
                    setTrabajo(o.solucion ?? '')
                    setDejoEquipo(teniaEquipo)
                    setPrioridadNueva(null)
                    setFirmas((f) => ({ ...f, porTicket: { ...hojaGuardada } }))
                    setVueltaHoja((v) => v + 1)
                  }}
                >
                  Cancelar
                </Button>
                <BotonConAyuda
                  ayuda={
                    'Guarda las correcciones y conserva lo anterior y lo nuevo en el historial. Si cambia el trabajo de un ticket abierto, ese texto se usará al completar la solución en Atención técnica.'
                  }
                  type="primary"
                  loading={guardando}
                  disabled={
                    solucionado
                      ? !hayCambio ||
                        !trabajo.trim() ||
                        !categorias.some((c) => c.id === categoriaId)
                      : !hayCambioAbierto || !cambioAbiertoCompleto
                  }
                  onClick={solucionado ? guardarTrabajo : guardarAbierto}
                >
                  Guardar cambios
                </BotonConAyuda>
              </Space>
            )}
          </div>
          <div className="vista-hoja-trabajo vista-hoja-abierta">
            {hojaHtml ? (
              <VistaOrdenes
                key={vueltaHoja}
                html={hojaHtml}
                firmas={firmas}
                onCambio={setFirmas}
                onCampos={setCamposTecnico}
                onCampo={(campo, valor) => {
                  if (campo === 'categoria') setCategoriaId(Number(valor) || undefined)
                  if (campo === 'trabajo') setTrabajo(valor)
                }}
              />
            ) : (
              <div style={{ padding: 40, textAlign: 'center' }}>Preparando la hoja...</div>
            )}
          </div>

          <Modal
            title="Equipo en TICs"
            open={viendoEquipo}
            okText="Aceptar"
            cancelText="Cancelar"
            okButtonProps={{ disabled: !equipoCompleto }}
            onOk={() => setViendoEquipo(false)}
            onCancel={() => {
              setDejoEquipo(teniaEquipo)
              setViendoEquipo(false)
            }}
          >
            <Form layout="vertical">
              <Form.Item
                label="¿Dejó el equipo en TICs?"
                validateStatus={recibe && !recibe.permitido && !teniaEquipo ? 'warning' : undefined}
                help={
                  recibe && !recibe.permitido && !teniaEquipo
                    ? `En los últimos ${recibe.dias} días del año no se reciben equipos.`
                    : undefined
                }
              >
                <Radio.Group
                  value={dejoEquipo}
                  onChange={(e) => setDejoEquipo(e.target.value)}
                  options={[
                    {
                      value: true,
                      label: 'Sí, lo dejó',
                      disabled: !teniaEquipo && recibe?.permitido === false
                    },
                    { value: false, label: 'No lo dejó' }
                  ]}
                />
              </Form.Item>
              {dejoEquipo && !teniaEquipo && (
                <>
                  <CampoConAyuda
                    ayuda="Escriba la cédula de quien deja el equipo en TICs, aunque sea distinto del solicitante."
                    label="Quién deja el equipo"
                  >
                    <CampoPersonaEquipo
                      solicitante={{ cedula: o.cedula, nombre: o.solicitante }}
                      onChange={setDejaEquipo}
                    />
                  </CampoConAyuda>
                  <Form.Item label="Modelo del equipo">
                    <Input
                      value={modeloEquipo}
                      onChange={(e) => setModeloEquipo(e.target.value)}
                      maxLength={120}
                      placeholder="Opcional"
                    />
                  </Form.Item>
                </>
              )}
            </Form>
          </Modal>

          {sePuedeReactivar && (
            <>
              <Divider titlePlacement="start">Reactivar</Divider>

              <BotonConAyuda
                ayuda={
                  solucionado
                    ? 'Si el problema volvió a aparecer, el ticket vuelve a SIENDO ATENDIDO con el mismo número.'
                    : 'El ticket archivado vuelve a SIENDO ATENDIDO con el mismo número.'
                }
                onClick={abrirReactivar}
              >
                Reactivar orden
              </BotonConAyuda>
            </>
          )}
        </Card>

        <Modal
          open={reactivando}
          title={
            <EtiquetaConAyuda
              ayuda={
                o.equipoRecibidoEn
                  ? 'El equipo queda en TICs y el plazo de 7 días empieza de nuevo desde ahora.'
                  : 'No se dejó equipo en TICs: el ticket no tiene plazo de devolución del equipo.'
              }
            >{`Reactivar la orden N.º ${n}`}</EtiquetaConAyuda>
          }
          okText="Reactivar"
          cancelText="Volver"
          okButtonProps={{
            disabled:
              !motivo.trim() ||
              (sinTecnico && !tecnicoId) ||
              (equipoAfuera && (entregado === null || !modelo.trim())),
            loading: enviando
          }}
          onCancel={() => setReactivando(false)}
          onOk={reactivar}
          destroyOnHidden
        >
          <Form layout="vertical">
            <Form.Item label="¿Por qué se reactiva?" required>
              <Input.TextArea
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                autoSize={{ minRows: 2 }}
                placeholder={
                  solucionado ? 'Ej.: la impresora volvió a fallar' : 'Ej.: llegó el repuesto'
                }
              />
            </Form.Item>
            {sinTecnico && (
              <Form.Item label="Técnico que lo atiende" required>
                <SelectorTecnico
                  value={tecnicoId}
                  onChange={setTecnicoId}
                  alError={(m) => aviso.error(limpiarError(m))}
                />
              </Form.Item>
            )}
            {/* El equipo ya salio de TICs: la persona lo trae de nuevo, como en Altas */}
            {equipoAfuera && (
              <>
                <CampoConAyuda
                  ayuda="Identifique a quien entrega físicamente el equipo a TICs. Si no es el solicitante, escriba la cédula de esa persona."
                  label="¿Quién trae el equipo?"
                  required
                >
                  <CampoPersonaEquipo
                    inicial={{ cedula: o.cedula, nombre: '' }}
                    solicitante={{ cedula: o.cedula, nombre: o.solicitante }}
                    onChange={setEntregado}
                  />
                </CampoConAyuda>
                <Form.Item label="Modelo del equipo" required>
                  <Input
                    value={modelo}
                    onChange={(e) => setModelo(e.target.value)}
                    maxLength={120}
                  />
                </Form.Item>
              </>
            )}
          </Form>
        </Modal>
      </>
    )
  }

  // Paso 1: buscar por cedula la orden que se quiere modificar.
  // Mientras se ve la orden, la busqueda solo se oculta: al volver sigue la misma cedula.
  return (
    <>
      {contextoModal}
      {contextoAviso}
      {orden && vistaOrden(orden)}
      <Card
        title={
          <TituloWidget icono={<EditOutlined />}>Modificación de órdenes de trabajo</TituloWidget>
        }
        style={{ display: orden ? 'none' : undefined }}
      >
        {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

        {/* Por cedula: los tickets de esa persona, para elegir cual modificar */}
        <Card
          type="inner"
          size="small"
          title={<TituloWidget icono={<UserOutlined />}>Solicitante</TituloWidget>}
          className="recuadro"
        >
          <Form layout="vertical" style={{ maxWidth: 480 }}>
            <Form.Item
              label="Buscar solicitante (cédula o apellidos)"
              style={{ marginBottom: persona ? 16 : 0 }}
            >
              <CampoCedula onPersona={alPersona} />
            </Form.Item>
          </Form>
          {persona && (
            <Descriptions bordered size="small" column={{ xs: 1, sm: 2 }}>
              <Descriptions.Item label="Usuario" span={2}>
                {persona.grado} {persona.nombres}
              </Descriptions.Item>
              <Descriptions.Item label="Reparto">{persona.reparto}</Descriptions.Item>
              <Descriptions.Item label="Tickets">{tickets.length}</Descriptions.Item>
            </Descriptions>
          )}
        </Card>

        {/* Mientras no se busca a nadie: los ultimos tickets, para modificar uno sin la cedula
            (2026-11-17) */}
        {!persona && <TicketsRecientes accion="modificar" alElegir={(t) => abrirOrden(t.id)} />}

        {persona && (
          <Card
            type="inner"
            size="small"
            title={
              <TituloWidget
                icono={<UnorderedListOutlined />}
              >{`Resultados (${tickets.length})`}</TituloWidget>
            }
            className="recuadro"
          >
            <SelectorReparto
              valor={vista.valor}
              cambiar={vista.cambiar}
              siglas={ticketsPersona.map((t) => t.sigla)}
            />
            {gruposReparto(tickets, vista.valor, vista.propio).map((g) => (
              <div key={g.sigla ?? 'uno'} style={{ marginBottom: g.sigla ? 20 : 0 }}>
                <TituloGrupo sigla={g.sigla} cantidad={g.filas.length} />
                <Table
                  rowKey="id"
                  size="middle"
                  loading={cargando}
                  dataSource={g.filas}
                  columns={columnas}
                  pagination={{ pageSize: 15, hideOnSinglePage: true }}
                  tableLayout="fixed"

                  locale={{ emptyText: 'Esta persona no tiene tickets.' }}
                />
              </div>
            ))}
          </Card>
        )}
      </Card>
    </>
  )
}

export default Modificacion
