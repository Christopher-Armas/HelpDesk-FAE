import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Checkbox,
  Button,
  Card,
  Descriptions,
  Form,
  Input,
  message,
  Modal,
  Result,
  Select,
  Space,
  Steps,
  Tag
} from 'antd'
import { EditOutlined, SaveOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import CampoCedula from '../../components/CampoCedula'
import { telefonoValido } from '../../../../shared/telefono'
import type { ItemEscalafon, Persona, TicketRegistrado } from '../../../../shared/tipos'
import { limpiarError, numeroTicket } from '../../utils/formato'

// Altas en dos pasos:
// 1. Solicitante: cédula y datos bloqueados del escalafón. Con "Modificar datos" se pueden corregir
//    el grado, el reparto y el teléfono (si ascendió o cambió de reparto) y "Actualizar datos" los
//    guarda en el escalafón (migración 009). Los nombres no se cambian. "Generar ticket" pregunta si
//    está seguro y reserva el número (migración 003). Desde aquí ya no hay marcha atrás.
// 2. Problema: se ve el número desde el principio, se describe el problema y se registra
//    con una confirmación final. No hay Volver ni Cancelar: el ticket ya está generado.
// La pantalla no se cierra al cambiar de opción del menú (App.tsx): el ticket a medias se conserva.
interface Props {
  // Avisa el número del ticket generado y sin registrar (null cuando no hay ninguno a medias)
  alCambiarEnCurso: (numero: number | null) => void
}

function NuevoTicket({ alCambiarEnCurso }: Props): React.JSX.Element {
  const [modal, contextoModal] = Modal.useModal()
  const [mensaje, contextoMensaje] = message.useMessage()
  const [paso, setPaso] = useState(0)
  const [persona, setPersona] = useState<Persona | null>(null)
  const [telefono, setTelefono] = useState('')
  // Grado y reparto: empiezan con los del escalafón y se corrigen con "Modificar datos"
  const [gradoId, setGradoId] = useState<number | null>(null)
  const [repartoId, setRepartoId] = useState<number | null>(null)
  const [editando, setEditando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [grados, setGrados] = useState<ItemEscalafon[]>([])
  const [repartos, setRepartos] = useState<ItemEscalafon[]>([])
  const [numero, setNumero] = useState<number | null>(null)
  const [generando, setGenerando] = useState(false)
  const [descripcion, setDescripcion] = useState('')
  // La persona deja el equipo en TICs: empieza el plazo de 7 días (migración 006)
  const [equipoEnTics, setEquipoEnTics] = useState(false)
  // Si deja el equipo: quién lo deja (empieza con el solicitante) y el modelo (migración 010)
  const [entregadoPor, setEntregadoPor] = useState('')
  const [modelo, setModelo] = useState('')
  const [error, setError] = useState('')
  const [registrado, setRegistrado] = useState<TicketRegistrado | null>(null)
  // Cambiar la clave vuelve a montar CampoCedula vacío
  const [formulario, setFormulario] = useState(0)

  // useCallback evita que CampoCedula vuelva a buscar en cada render
  const alCambiarPersona = useCallback((p: Persona | null) => {
    setPersona(p)
    setTelefono(p?.telefono ?? '')
    setGradoId(p?.gradoId ?? null)
    setRepartoId(p?.repartoId ?? null)
    setEditando(false)
    setError('')
  }, [])

  useEffect(() => {
    Promise.all([window.api.listarGrados(), window.api.listarRepartos()])
      .then(([g, r]) => {
        setGrados(g)
        setRepartos(r)
      })
      .catch((err) => setError(`No se pudieron cargar los grados y repartos: ${limpiarError(err)}`))
  }, [])

  const telefonoCorrecto = telefonoValido(telefono)
  const datosEquipoCompletos = !!entregadoPor.trim() && !!modelo.trim()

  const nombreDe = (lista: ItemEscalafon[], id: number | null, otro: string): string =>
    lista.find((i) => i.id === id)?.nombre ?? otro
  const grado = persona ? nombreDe(grados, gradoId, persona.grado) : ''
  const reparto = persona ? nombreDe(repartos, repartoId, persona.reparto) : ''

  // Lo que cambiará en el escalafón al presionar "Actualizar datos"
  const cambios: { dato: string; antes: string; despues: string }[] = []
  if (persona) {
    if (gradoId !== persona.gradoId)
      cambios.push({ dato: 'Grado', antes: persona.grado, despues: grado })
    if (repartoId !== persona.repartoId)
      cambios.push({ dato: 'Reparto', antes: persona.reparto, despues: reparto })
    if (telefono !== (persona.telefono ?? ''))
      cambios.push({ dato: 'Teléfono', antes: persona.telefono ?? '-', despues: telefono })
  }

  // Deja todo como estaba en el escalafón
  function cancelarEdicion(): void {
    alCambiarPersona(persona)
  }

  function actualizarDatos(): void {
    if (!persona || gradoId === null || repartoId === null) return
    if (cambios.length === 0) {
      setEditando(false)
      return
    }
    modal.confirm({
      title: '¿Actualizar los datos en el escalafón?',
      width: 520,
      content: (
        <>
          <p>
            <b>{persona.nombres}</b>
          </p>
          <ul style={{ paddingLeft: 20 }}>
            {cambios.map((c) => (
              <li key={c.dato}>
                <b>{c.dato}:</b> {c.antes} → {c.despues}
              </li>
            ))}
          </ul>
        </>
      ),
      okText: 'Sí, actualizar',
      cancelText: 'Revisar',
      onOk: async () => {
        setGuardando(true)
        try {
          await window.api.actualizarPersona(persona.cedula, gradoId, repartoId, telefono)
          // Desde ahora estos son los datos del escalafón
          setPersona({ ...persona, gradoId, grado, repartoId, reparto, telefono })
          setEditando(false)
          setError('')
          mensaje.success('Datos actualizados en el escalafón')
        } catch (err) {
          setError(`No se pudieron actualizar los datos: ${limpiarError(err)}`)
        } finally {
          setGuardando(false)
        }
      }
    })
  }

  function limpiar(): void {
    alCambiarPersona(null)
    setPaso(0)
    setNumero(null)
    setDescripcion('')
    setEquipoEnTics(false)
    setEntregadoPor('')
    setModelo('')
    setRegistrado(null)
    setFormulario((n) => n + 1)
    alCambiarEnCurso(null)
  }

  // Paso 1 → 2: primero pregunta, porque al generar ya no hay marcha atrás
  function generar(): void {
    if (!persona) return
    setError('')
    modal.confirm({
      title: 'Generar ticket',
      content: (
        <>
          <p>
            Se asignará el número del ticket para{' '}
            <b>
              {grado} {persona.nombres}
            </b>
            .
          </p>
          <p>
            <b>¿Está seguro de generar el ticket?</b>
          </p>
        </>
      ),
      okText: 'Sí, generar',
      cancelText: 'Revisar los datos',
      onOk: async () => {
        setGenerando(true)
        try {
          const reservado = await window.api.reservarNumeroTicket()
          setNumero(reservado)
          setPaso(1)
          alCambiarEnCurso(reservado)
        } catch (err) {
          setError(`No se pudo generar el número del ticket: ${limpiarError(err)}`)
        } finally {
          setGenerando(false)
        }
      }
    })
  }

  // Segunda confirmación: resumen del ticket antes de guardarlo
  function confirmar(): void {
    if (!persona || numero === null) return
    modal.confirm({
      title: `¿Registrar el ticket N.º ${numeroTicket(numero)}?`,
      content: (
        <>
          <p>
            <b>Solicitante:</b> {grado} {persona.nombres}
          </p>
          <p>
            <b>Cédula:</b> {persona.cedula}
          </p>
          <p>
            <b>Reparto:</b> {reparto}
          </p>
          <p>
            <b>Teléfono:</b> {telefono}
          </p>
          <p>
            <b>Descripción:</b> {descripcion.trim()}
          </p>
          <p>
            <b>Equipo en TICs:</b> {equipoEnTics ? 'Sí (empieza el plazo de 7 días)' : 'No'}
          </p>
          {equipoEnTics && (
            <>
              <p>
                <b>Deja el equipo:</b> {entregadoPor.trim().toUpperCase()}
              </p>
              <p>
                <b>Modelo del equipo:</b> {modelo.trim()}
              </p>
            </>
          )}
        </>
      ),
      okText: 'Sí, registrar',
      cancelText: 'Volver',
      onOk: async () => {
        try {
          setRegistrado(
            await window.api.registrarTicket(
              numero,
              persona.cedula,
              telefono,
              descripcion,
              equipoEnTics ? { entregadoPor, modelo } : null
            )
          )
          alCambiarEnCurso(null)
        } catch (err) {
          setError(`No se pudo registrar el ticket: ${limpiarError(err)}`)
        }
      }
    })
  }

  if (registrado) {
    return (
      <Result
        status="success"
        title={`Ticket N.º ${numeroTicket(registrado.id)} registrado`}
        subTitle={`Fecha y hora: ${dayjs(registrado.creadoEn).format('DD/MM/YYYY HH:mm')} · Estado: PENDIENTE`}
        extra={
          <Button type="primary" onClick={limpiar}>
            Registrar otro ticket
          </Button>
        }
      />
    )
  }

  const pasos = (
    <Steps
      current={paso}
      size="small"
      style={{ marginBottom: 24 }}
      items={[{ title: 'Solicitante' }, { title: 'Problema' }]}
    />
  )

  return (
    <>
      {contextoModal}
      {contextoMensaje}

      {/* Paso 1: aquí todavía se puede cancelar, porque no se ha generado nada */}
      {paso === 0 && (
        <Card
          title="Nuevo ticket"
          style={{ maxWidth: 640, margin: '0 auto' }}
          extra={
            <Space>
              <Button
                type="primary"
                disabled={!persona || !telefonoCorrecto || editando}
                loading={generando}
                onClick={generar}
              >
                Generar ticket
              </Button>
              <Button onClick={limpiar}>Cancelar</Button>
            </Space>
          }
        >
          {pasos}
          <Form layout="vertical">
            <Form.Item label="Cédula del solicitante" required>
              <CampoCedula key={formulario} onPersona={alCambiarPersona} />
            </Form.Item>
            {/* Datos del escalafón: se llenan solos y quedan bloqueados. "Modificar datos" desbloquea
                el grado, el reparto y el teléfono; los nombres no se cambian */}
            <Form.Item label="Nombres">
              <Input value={persona?.nombres ?? ''} readOnly disabled={!persona} />
            </Form.Item>
            <Form.Item label="Grado">
              <Select
                value={gradoId}
                onChange={setGradoId}
                options={grados.map((g) => ({ value: g.id, label: g.nombre }))}
                showSearch
                optionFilterProp="label"
                disabled={!editando}
              />
            </Form.Item>
            <Form.Item label="Reparto">
              <Select
                value={repartoId}
                onChange={setRepartoId}
                options={repartos.map((r) => ({ value: r.id, label: r.nombre }))}
                showSearch
                optionFilterProp="label"
                disabled={!editando}
              />
            </Form.Item>

            {/* Teléfono: obligatorio si el escalafón no lo tiene; si lo tiene, se cambia con Modificar */}
            {persona && (
              <Form.Item
                label={persona.telefono ? 'Teléfono' : 'Teléfono de contacto'}
                required
                validateStatus={telefono && !telefonoCorrecto ? 'error' : undefined}
                help={
                  telefono && !telefonoCorrecto
                    ? 'Celular de 10 dígitos (09…) o fijo de 9 dígitos (02…)'
                    : persona.telefono
                      ? undefined
                      : 'No consta en el escalafón: es obligatorio registrarlo'
                }
              >
                <Input
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value.replace(/\D/g, ''))}
                  maxLength={10}
                  inputMode="numeric"
                  placeholder="Ej.: 0991234567"
                  disabled={!!persona.telefono && !editando}
                />
              </Form.Item>
            )}

            {persona && (
              <Form.Item>
                {editando ? (
                  <Space>
                    <Button
                      type="primary"
                      icon={<SaveOutlined />}
                      loading={guardando}
                      disabled={!telefonoCorrecto}
                      onClick={actualizarDatos}
                    >
                      Actualizar datos
                    </Button>
                    <Button onClick={cancelarEdicion}>Cancelar</Button>
                  </Space>
                ) : (
                  <Button icon={<EditOutlined />} onClick={() => setEditando(true)}>
                    Modificar datos
                  </Button>
                )}
              </Form.Item>
            )}

            {error && <Alert type="error" showIcon title={error} />}
          </Form>
        </Card>
      )}

      {/* Paso 2: el número del ticket se ve desde el principio. Ya no hay marcha atrás. */}
      {paso === 1 && persona && numero !== null && (
        <Card
          title={
            <Space>
              <span style={{ fontSize: 20 }}>Ticket N.º {numeroTicket(numero)}</span>
              <Tag color="blue">PENDIENTE</Tag>
            </Space>
          }
          style={{ maxWidth: 640, margin: '0 auto' }}
          extra={
            <Button
              type="primary"
              disabled={!descripcion.trim() || (equipoEnTics && !datosEquipoCompletos)}
              onClick={confirmar}
            >
              Registrar ticket
            </Button>
          }
        >
          {pasos}
          <Descriptions size="small" bordered column={1} style={{ marginBottom: 24 }}>
            <Descriptions.Item label="Solicitante">
              {grado} {persona.nombres}
            </Descriptions.Item>
            <Descriptions.Item label="Cédula">{persona.cedula}</Descriptions.Item>
            <Descriptions.Item label="Reparto">{reparto}</Descriptions.Item>
            <Descriptions.Item label="Teléfono">{telefono}</Descriptions.Item>
          </Descriptions>

          <Form layout="vertical">
            <Form.Item label="Descripción del problema" required>
              <Input.TextArea
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                autoSize={{ minRows: 4 }}
                autoFocus
                placeholder="Ej.: la impresora no imprime desde esta mañana"
              />
            </Form.Item>

            {/* Si deja el equipo, el plazo empieza aquí: el técnico no tiene que marcar nada */}
            <Form.Item
              extra={
                equipoEnTics
                  ? 'Desde ahora corren 7 días para solucionarlo. Si no, el sistema avisa que hay que devolver el equipo.'
                  : undefined
              }
            >
              <Checkbox
                checked={equipoEnTics}
                onChange={(e) => {
                  setEquipoEnTics(e.target.checked)
                  // Casi siempre lo deja el mismo solicitante: se propone su nombre
                  if (e.target.checked && !entregadoPor.trim()) {
                    setEntregadoPor(`${grado} ${persona.nombres}`)
                  }
                }}
              >
                La persona deja el equipo en TICs
              </Checkbox>
            </Form.Item>

            {/* Datos del equipo: se despliegan aquí mismo al marcar la casilla, sin ventana aparte */}
            {equipoEnTics && (
              <div
                style={{
                  border: '1px solid #f0f0f0',
                  borderRadius: 8,
                  padding: '16px 16px 0',
                  marginBottom: 24,
                  background: '#fafafa'
                }}
              >
                <Form.Item
                  label="¿Quién deja el equipo?"
                  required
                  extra="Si lo trae otra persona, escriba su grado y nombre."
                >
                  <Input
                    value={entregadoPor}
                    onChange={(e) => setEntregadoPor(e.target.value)}
                    maxLength={150}
                    placeholder="Ej.: SGOS PÉREZ LÓPEZ JUAN CARLOS"
                  />
                </Form.Item>
                <Form.Item label="Modelo del equipo" required>
                  <Input
                    value={modelo}
                    onChange={(e) => setModelo(e.target.value)}
                    maxLength={120}
                    placeholder="Ej.: HP ProDesk 400 G6"
                  />
                </Form.Item>
              </div>
            )}

            {error && <Alert type="error" showIcon title={error} />}
          </Form>
        </Card>
      )}
    </>
  )
}

export default NuevoTicket
