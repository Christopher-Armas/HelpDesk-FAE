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
import { EditOutlined, PlusOutlined, SaveOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import CampoCedula from '../../components/CampoCedula'
import CampoPersonaEquipo, { type PersonaEquipo } from '../../components/CampoPersonaEquipo'
import { telefonoValido } from '../../../../shared/telefono'
import { correoValido, normalizarCorreo } from '../../../../shared/correo'
import type {
  ItemEscalafon,
  Persona,
  Seccion,
  Subseccion,
  TicketRegistrado
} from '../../../../shared/tipos'
import { limpiarError, numeroTicket } from '../../utils/formato'
import SelectorAbreviado from '../../components/SelectorAbreviado'
import { useSesion } from '../../utils/sesion'

// Altas en dos pasos:
// 1. Solicitante: cédula y datos bloqueados del escalafón. Con "Modificar datos" se pueden corregir
//    el grado, el reparto, la directoría, la sección y el teléfono (si ascendió o cambió de reparto)
//    y "Actualizar datos" los guarda en el escalafón (migraciones 009 y 015). Los nombres no se cambian. "Generar ticket" pregunta si
//    está seguro y reserva el número (migración 003). Desde aquí ya no hay marcha atrás.
// 2. Problema: se ve el número desde el principio, se describe el problema y se registra
//    con una confirmación final. No hay Volver ni Cancelar: el ticket ya está generado.
// La pantalla no se cierra al cambiar de opción del menú (App.tsx): el ticket a medias se conserva.
interface Props {
  // Avisa el número del ticket generado y sin registrar (null cuando no hay ninguno a medias)
  alCambiarEnCurso: (numero: number | null) => void
}

function NuevoTicket({ alCambiarEnCurso }: Props): React.JSX.Element {
  // Solo el administrador agrega directorías, secciones o subsecciones nuevas
  const esAdmin = useSesion()?.rol === 'admin'
  const [modal, contextoModal] = Modal.useModal()
  const [mensaje, contextoMensaje] = message.useMessage()
  const [paso, setPaso] = useState(0)
  const [persona, setPersona] = useState<Persona | null>(null)
  const [telefono, setTelefono] = useState('')
  // Correo institucional (027): opcional; para los avisos y para mandarle la hoja de trabajo
  const [correo, setCorreo] = useState('')
  // Grado y reparto: empiezan con los del escalafón y se corrigen con "Modificar datos"
  const [gradoId, setGradoId] = useState<number | null>(null)
  const [repartoId, setRepartoId] = useState<number | null>(null)
  // Directoría y sección (migración 015): también se corrigen con "Modificar datos"
  const [directoriaId, setDirectoriaId] = useState<number | null>(null)
  const [seccionId, setSeccionId] = useState<number | null>(null)
  // Subsección (migración 020): de la sección elegida. Es opcional: el campo aparece solo si la
  // persona ya tiene una o si se pulsa "Agregar subsección"
  const [subseccionId, setSubseccionId] = useState<number | null>(null)
  const [conSubseccion, setConSubseccion] = useState(false)
  const verSubseccion = subseccionId !== null || conSubseccion
  const [editando, setEditando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [grados, setGrados] = useState<ItemEscalafon[]>([])
  const [repartos, setRepartos] = useState<ItemEscalafon[]>([])
  const [directorias, setDirectorias] = useState<ItemEscalafon[]>([])
  const [secciones, setSecciones] = useState<Seccion[]>([])
  const [subsecciones, setSubsecciones] = useState<Subseccion[]>([])
  const [numero, setNumero] = useState<number | null>(null)
  const [generando, setGenerando] = useState(false)
  const [descripcion, setDescripcion] = useState('')
  // La persona deja el equipo en TICs: empieza el plazo de 7 días (migración 006)
  const [equipoEnTics, setEquipoEnTics] = useState(false)
  // Si deja el equipo: quién lo deja con su cédula (empieza con el solicitante, 010 y 025) y el
  // modelo. null mientras falte la cédula o el nombre.
  const [entregado, setEntregado] = useState<PersonaEquipo | null>(null)
  const [modelo, setModelo] = useState('')
  // Código del sticker del equipo (migración 022). Opcional: a veces el problema es de red o cableado.
  const [codigoEquipo, setCodigoEquipo] = useState('')
  const [error, setError] = useState('')
  const [registrado, setRegistrado] = useState<TicketRegistrado | null>(null)
  // Cambiar la clave vuelve a montar CampoCedula vacío
  const [formulario, setFormulario] = useState(0)

  // useCallback evita que CampoCedula vuelva a buscar en cada render
  const alCambiarPersona = useCallback((p: Persona | null) => {
    setPersona(p)
    setTelefono(p?.telefono ?? '')
    setCorreo(p?.correo ?? '')
    setGradoId(p?.gradoId ?? null)
    setRepartoId(p?.repartoId ?? null)
    setDirectoriaId(p?.directoriaId ?? null)
    setSeccionId(p?.seccionId ?? null)
    setSubseccionId(p?.subseccionId ?? null)
    setConSubseccion(false)
    setEditando(false)
    setError('')
  }, [])

  useEffect(() => {
    Promise.all([
      window.api.listarGrados(),
      window.api.listarRepartos(),
      window.api.listarDirectorias(),
      window.api.listarSecciones(),
      window.api.listarSubsecciones()
    ])
      .then(([g, r, d, s, ss]) => {
        setGrados(g)
        setRepartos(r)
        setDirectorias(d)
        setSecciones(s)
        setSubsecciones(ss)
      })
      .catch((err) => setError(`No se pudieron cargar las listas: ${limpiarError(err)}`))
  }, [])

  // Agregar una directoría o sección nueva desde la lista, y volver a traer las listas
  async function agregarDirectoria(nombre: string): Promise<number> {
    const id = await window.api.agregarDirectoria(nombre)
    setDirectorias(await window.api.listarDirectorias())
    return id
  }
  async function agregarSeccion(nombre: string): Promise<number> {
    const id = await window.api.agregarSeccion(directoriaId as number, nombre)
    setSecciones(await window.api.listarSecciones())
    return id
  }
  async function agregarSubseccion(nombre: string): Promise<number> {
    const id = await window.api.agregarSubseccion(seccionId as number, nombre)
    setSubsecciones(await window.api.listarSubsecciones())
    return id
  }

  const telefonoCorrecto = telefonoValido(telefono)
  // Vacío vale: el correo es opcional
  const correoCorrecto = !correo.trim() || correoValido(correo)
  const datosEquipoCompletos = entregado !== null && !!modelo.trim()

  const nombreDe = (lista: ItemEscalafon[], id: number | null, otro: string): string =>
    lista.find((i) => i.id === id)?.nombre ?? otro
  const grado = persona ? nombreDe(grados, gradoId, persona.grado) : ''
  const reparto = persona ? nombreDe(repartos, repartoId, persona.reparto) : ''
  const directoria = persona ? nombreDe(directorias, directoriaId, persona.directoria ?? '') : ''
  const seccion = persona ? nombreDe(secciones, seccionId, persona.seccion ?? '') : ''
  const subseccion = persona ? nombreDe(subsecciones, subseccionId, persona.subseccion ?? '') : ''
  // La lista de secciones muestra solo las de la directoría elegida, y la de subsecciones solo
  // las de la sección elegida
  const seccionesDeDirectoria = secciones.filter((s) => s.directoriaId === directoriaId)
  const subseccionesDeSeccion = subsecciones.filter((s) => s.seccionId === seccionId)

  // Lo que cambiará en el escalafón al presionar "Actualizar datos", en palabras:
  // "de MANTO a DIRACE"
  const deA = (antes: string | null, despues: string): string =>
    `de ${antes || 'ninguna'} a ${despues || 'ninguna'}`
  const cambios: { dato: string; texto: string }[] = []
  if (persona) {
    if (gradoId !== persona.gradoId)
      cambios.push({ dato: 'Grado', texto: deA(persona.grado, grado) })
    if (repartoId !== persona.repartoId)
      cambios.push({ dato: 'Reparto', texto: deA(persona.reparto, reparto) })
    if (directoriaId !== persona.directoriaId)
      cambios.push({ dato: 'Directoría', texto: deA(persona.directoria, directoria) })
    if (seccionId !== persona.seccionId)
      cambios.push({
        dato: 'Sección',
        // Mismo nombre en otra directoría (TICS de MANTO y TICS de DIRACE): se aclara
        texto:
          seccion && seccion === persona.seccion
            ? `${seccion}, ahora de la directoría ${directoria}`
            : deA(persona.seccion, seccion)
      })
    if (subseccionId !== persona.subseccionId)
      cambios.push({
        dato: 'Subsección',
        texto:
          subseccion && subseccion === persona.subseccion
            ? `${subseccion}, ahora de la sección ${seccion}`
            : deA(persona.subseccion, subseccion)
      })
    if (telefono !== (persona.telefono ?? ''))
      cambios.push({ dato: 'Teléfono', texto: deA(persona.telefono, telefono) })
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
                <b>{c.dato}:</b> {c.texto}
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
          await window.api.actualizarPersona(persona.cedula, {
            gradoId,
            repartoId,
            telefono,
            directoriaId,
            seccionId,
            subseccionId
          })
          // Desde ahora estos son los datos del escalafón
          setPersona({
            ...persona,
            gradoId,
            grado,
            repartoId,
            reparto,
            telefono,
            directoriaId,
            directoria: directoria || null,
            seccionId,
            seccion: seccion || null,
            subseccionId,
            subseccion: subseccion || null
          })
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
    setEntregado(null)
    setModelo('')
    setCodigoEquipo('')
    setRegistrado(null)
    setFormulario((n) => n + 1)
    alCambiarEnCurso(null)
  }

  // Del paso 1 al 2: primero pregunta, porque al generar ya no hay marcha atrás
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
            <b>Directoría y sección:</b> {directoria || '-'}, {seccion || '-'}
            {subseccion && `, subsección ${subseccion}`}
          </p>
          <p>
            <b>Teléfono:</b> {telefono}
          </p>
          <p>
            <b>Correo:</b> {normalizarCorreo(correo) || 'Sin correo (no recibirá avisos)'}
          </p>
          <p>
            <b>Descripción:</b> {descripcion.trim()}
          </p>
          <p>
            <b>Código del equipo:</b> {codigoEquipo.trim().toUpperCase() || 'Sin código'}
          </p>
          <p>
            <b>Equipo en TICs:</b> {equipoEnTics ? 'Sí (empieza el plazo de 7 días)' : 'No'}
          </p>
          {equipoEnTics && (
            <>
              <p>
                <b>Deja el equipo:</b> {entregado?.nombre} (cédula {entregado?.cedula})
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
          // Primero el correo, para que el aviso de "ticket registrado" ya salga con él
          if (normalizarCorreo(correo) !== (persona.correo ?? '')) {
            await window.api.guardarCorreo(persona.cedula, correo)
          }
          setRegistrado(
            await window.api.registrarTicket(
              numero,
              persona.cedula,
              telefono,
              descripcion,
              equipoEnTics && entregado
                ? { entregadoPor: entregado.nombre, entregadoCedula: entregado.cedula, modelo }
                : null,
              codigoEquipo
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
                disabled={!persona || !telefonoCorrecto || !correoCorrecto || editando}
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
              <CampoCedula key={formulario} onPersona={alCambiarPersona} soloVigentes />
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

            {/* Directoría, sección (015) y subsección (020): abreviadas, en MAYÚSCULAS y sin
                números. Si no existen, se agregan desde la lista. Cada una es de la anterior. */}
            {persona && (
              <Space.Compact block style={{ marginBottom: 24, gap: 16 }}>
                <Form.Item label="Directoría" style={{ flex: 1, marginBottom: 0 }}>
                  <SelectorAbreviado
                    puedeAgregar={esAdmin}
                    value={directoriaId}
                    opciones={directorias}
                    onChange={(id) => {
                      if (id !== directoriaId) {
                        setSeccionId(null)
                        setSubseccionId(null)
                      }
                      setDirectoriaId(id)
                    }}
                    onAgregar={agregarDirectoria}
                    que="directoría"
                    disabled={!editando}
                    alError={(m) => mensaje.error(limpiarError(m))}
                  />
                </Form.Item>
                <Form.Item label="Sección" style={{ flex: 1, marginBottom: 0 }}>
                  <SelectorAbreviado
                    puedeAgregar={esAdmin}
                    value={seccionId}
                    opciones={seccionesDeDirectoria}
                    onChange={(id) => {
                      if (id !== seccionId) setSubseccionId(null)
                      setSeccionId(id)
                    }}
                    onAgregar={agregarSeccion}
                    que="sección"
                    disabled={!editando || directoriaId === null}
                    alError={(m) => mensaje.error(limpiarError(m))}
                  />
                </Form.Item>
              </Space.Compact>
            )}

            {/* Subsección (020), opcional: solo se muestra si la persona ya tiene una o si se
                pulsa "Agregar subsección" */}
            {persona &&
              (verSubseccion ? (
                <Form.Item
                  label="Subsección"
                  extra={
                    editando && persona.subseccionId === null ? (
                      <Button
                        type="link"
                        size="small"
                        style={{ padding: 0 }}
                        onClick={() => {
                          setSubseccionId(null)
                          setConSubseccion(false)
                        }}
                      >
                        Quitar subsección
                      </Button>
                    ) : undefined
                  }
                >
                  <SelectorAbreviado
                    puedeAgregar={esAdmin}
                    value={subseccionId}
                    opciones={subseccionesDeSeccion}
                    onChange={setSubseccionId}
                    onAgregar={agregarSubseccion}
                    que="subsección"
                    disabled={!editando || seccionId === null}
                    alError={(m) => mensaje.error(limpiarError(m))}
                  />
                </Form.Item>
              ) : (
                editando &&
                seccionId !== null && (
                  <Form.Item>
                    <Button
                      type="dashed"
                      icon={<PlusOutlined />}
                      onClick={() => setConSubseccion(true)}
                    >
                      Agregar subsección
                    </Button>
                  </Form.Item>
                )
              ))}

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

            {/* Correo: opcional y siempre editable; se guarda al registrar el ticket */}
            {persona && (
              <Form.Item
                label="Correo institucional"
                validateStatus={correoCorrecto ? undefined : 'error'}
                help={
                  correoCorrecto
                    ? persona.correo
                      ? undefined
                      : 'Opcional: para avisarle de su ticket y mandarle la hoja de trabajo'
                    : 'Escríbalo como nombre@dominio, por ejemplo juan.perez@fae.mil.ec'
                }
              >
                <Input
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value.replace(/\s/g, ''))}
                  maxLength={150}
                  inputMode="email"
                  placeholder="Ej.: juan.perez@fae.mil.ec"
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
            <Descriptions.Item label="Directoría">{directoria || '-'}</Descriptions.Item>
            <Descriptions.Item label="Sección">{seccion || '-'}</Descriptions.Item>
            {/* Opcional: solo si la tiene */}
            {subseccion && <Descriptions.Item label="Subsección">{subseccion}</Descriptions.Item>}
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

            {/* El lector de código de barras escribe aquí como un teclado */}
            <Form.Item
              label="Código del equipo"
              extra="El código del sticker pegado al CPU. Puede escanearlo. Déjelo vacío si el problema no es de un equipo (red, cableado) o escriba S/N si no tiene sticker."
            >
              <Input
                value={codigoEquipo}
                onChange={(e) => setCodigoEquipo(e.target.value.toUpperCase())}
                maxLength={30}
                allowClear
                autoComplete="off"
                placeholder="Ej.: FAE-CPU-0123"
                style={{ fontFamily: 'Consolas, "Courier New", monospace' }}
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
                  if (!e.target.checked) setEntregado(null)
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
                  extra="Casi siempre es el mismo solicitante. Si lo trae otra persona, escriba su cédula."
                >
                  {/* Empieza con la cédula del solicitante: casi siempre lo deja él mismo */}
                  <CampoPersonaEquipo
                    key={persona.cedula}
                    inicial={{ cedula: persona.cedula, nombre: '' }}
                    solicitante={{ cedula: persona.cedula, nombre: `${grado} ${persona.nombres}` }}
                    onChange={setEntregado}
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
