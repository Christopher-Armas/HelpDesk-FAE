import CampoConAyuda from '../../components/CampoConAyuda'
import BotonConAyuda from '../../components/BotonConAyuda'
import { useEffect, useRef, useState } from 'react'
import {
  Button,
  Alert,
  App,
  Card,
  Form,
  Input,
  Layout,
  Menu,
  Result,
  Space,
  Typography
} from 'antd'
import {
  BotonesModificarDatos,
  DatosSolicitanteHoja,
  DescripcionProblema,
  EncabezadoHoja,
  FichaEquipo,
  OpcionesProblema,
  PasosRegistro,
  UbicacionPersona
} from '../../components/RegistroTicket'
import { confirmarGenerar, ubicacionFaltante, type Ubicacion } from '../../utils/registroTicket'
import TituloWidget from '../../components/TituloWidget'
import InicioSolicitante from './InicioSolicitante'
import {
  PlusCircleOutlined,
  HomeOutlined,
  DesktopOutlined,
  PrinterOutlined,
  SwapOutlined,
  ToolOutlined,
  ExportOutlined
} from '@ant-design/icons'
import OpcionesTarjeta from '../../components/OpcionesTarjeta'
import HojaPapel from '../../components/HojaPapel'
import type {
  Equipo,
  LogosOrden,
  ItemEscalafon,
  Persona,
  Seccion,
  Sesion,
  Subseccion,
  TicketRegistrado
} from '../../../../shared/tipos'
import CambiarClave from '../../components/CambiarClave'
import AvisoConexion from '../../components/AvisoConexion'
import { limpiarError, numeroTicket } from '../../utils/formato'
import { telefonoValido } from '../../../../shared/telefono'
import MarcaMenu from '../../components/MarcaMenu'
import './NuevoTicket.css'
import MenuPerfil from '../../components/MenuPerfil'

interface Props {
  sesion: Sesion
  alSalir: () => void
  alCambiarSesion: (sesion: Sesion) => void
}

export default function PortalUsuario({
  sesion,
  alSalir,
  alCambiarSesion
}: Props): React.JSX.Element {
  const { modal, message } = App.useApp()
  const [persona, setPersona] = useState<Persona | null>(null)
  const [equipos, setEquipos] = useState<Equipo[]>([])
  const [logos, setLogos] = useState<LogosOrden | null>(null)
  const [telefono, setTelefono] = useState('')
  const [descripcion, setDescripcion] = useState('')
  // Lo elegido en "¿Cuál es su problema?", como en Altas (2026-12-02): "p<id>" para uno de sus equipos o
  // "ninguno:red|impresora|otro" para un servicio sin equipo
  const [eleccion, setEleccion] = useState('')
  const equipoId = eleccion.startsWith('p') ? Number(eleccion.slice(1)) : null
  // "nuevo": un equipo que no aparece en su lista; lo describe y TICs lo registra
  const [equipoNuevo, setEquipoNuevo] = useState('')
  // "Registrar equipo nuevo" y "Asignar equipo existente" (2026-12-03, las mismas tarjetas que en
  // Altas): la persona solo describe el equipo; TICs cambia el inventario al atender
  const esAsignar = eleccion === 'asignar'
  const esNuevo = eleccion === 'nuevo' || esAsignar
  // ¿Deja el equipo en TICs? (2026-12-03, pedido de Christopher: igual que en Altas, para los 3
  // roles). Solo si el problema es un equipo; null mientras no responda.
  const [dejaEquipo, setDejaEquipo] = useState<boolean | null>(null)
  const esEquipo = eleccion.startsWith('p') || esNuevo
  const faltaDeja = esEquipo && dejaEquipo === null
  const falta = !eleccion || (esNuevo && !equipoNuevo.trim()) || faltaDeja
  const elegido = equipos.find((e) => e.id === equipoId) ?? null
  // Actualizar sus datos en el paso 1, como "Modificar datos" de Altas (2026-12-02)
  const [editando, setEditando] = useState(false)
  const [guardandoDatos, setGuardandoDatos] = useState(false)
  const [correo, setCorreo] = useState('')
  const [opcionesCorreo, setOpcionesCorreo] = useState<string[]>([])
  const [directoriaId, setDirectoriaId] = useState<number | null>(null)
  const [seccionId, setSeccionId] = useState<number | null>(null)
  const [subseccionId, setSubseccionId] = useState<number | null>(null)
  const [catalogos, setCatalogos] = useState<{
    directorias: ItemEscalafon[]
    secciones: Seccion[]
    subsecciones: Subseccion[]
  } | null>(null)
  const correoCorrecto = !correo || /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(correo)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(true)
  const [intento, setIntento] = useState(0)
  const [guardando, setGuardando] = useState(false)
  const [imprimiendo, setImprimiendo] = useState(false)
  const [cambiando, setCambiando] = useState(false)
  const [registrado, setRegistrado] = useState<TicketRegistrado | null>(null)
  // Inicio o el formulario de la orden (2026-12-02): el mismo menu y el mismo Inicio que TICs
  const [vista, setVista] = useState<'inicio' | 'verificar' | 'orden'>('inicio')
  const clave = useRef(crypto.randomUUID())
  const ocupado = useRef(false)

  useEffect(() => {
    if (sesion.claveTemporal) return
    let vigente = true
    Promise.all([
      window.api.datosSolicitud(),
      window.api.logosOrden(),
      window.api.catalogosSolicitante().catch(() => null)
    ])
      .then(([datos, imagenes, listas]) => {
        if (!vigente) return
        if (listas) setCatalogos(listas)
        setPersona(datos.persona)
        setEquipos(datos.equipos)
        setTelefono(datos.persona?.telefono ?? '')
        setCorreo(datos.persona?.correo ?? '')
        // Sin correo: el mas probable con el formato de la FAE; se guarda al generar el ticket
        if (datos.persona && !datos.persona.correo)
          void window.api
            .opcionesCorreoSolicitante()
            .then((opciones) => {
              if (!vigente) return
              setOpcionesCorreo(opciones)
              if (opciones[0]) setCorreo((actual) => actual || opciones[0])
            })
            .catch(() => {})
        if (datos.equipos.length === 1) setEleccion(`p${datos.equipos[0].id}`)
        setLogos(imagenes)
        setError('')
      })
      .catch((err) => {
        if (vigente) setError(limpiarError(err))
      })
      .finally(() => {
        if (vigente) setCargando(false)
      })
    return () => {
      vigente = false
    }
  }, [sesion.claveTemporal, intento])

  async function salir(): Promise<void> {
    try {
      await window.api.cerrarSesion()
      alSalir()
    } catch (err) {
      message.error(limpiarError(err))
    }
  }
  function pedirSalida(): void {
    if (guardando || imprimiendo) return
    if (descripcion.trim() && !registrado) {
      modal.confirm({
        title: 'Orden sin enviar',
        content: 'Se perderá lo escrito si cierra la sesión.',
        okText: 'Cerrar sesión',
        cancelText: 'Seguir escribiendo',
        onOk: salir
      })
    } else void salir()
  }
  // Antes de elegir registrar o asignar se pregunta si esta seguro (2026-12-03, pedido de
  // Christopher)
  function confirmarEquipo(v: 'nuevo' | 'asignar'): void {
    modal.confirm({
      title:
        v === 'nuevo' ? '¿Desea registrar un equipo nuevo?' : '¿Desea asignar un equipo existente?',
      content:
        v === 'nuevo'
          ? 'Describa el equipo que no está en el inventario. TICs lo registrará a su nombre al atender el ticket.'
          : 'Describa el equipo (código del sticker y a nombre de quién está). TICs lo pasará a su nombre al atender el ticket.',
      okText: v === 'nuevo' ? 'Sí, registrar equipo' : 'Sí, asignar equipo',
      cancelText: 'No, volver',
      onOk: () => setEleccion(v)
    })
  }
  async function registrar(): Promise<void> {
    if (ocupado.current) return
    ocupado.current = true
    setGuardando(true)
    setError('')
    try {
      setRegistrado(
        await window.api.registrarSolicitud({
          clave: clave.current,
          telefono,
          descripcion,
          equipoId,
          equipoNuevo: esNuevo ? equipoNuevo.trim() : undefined,
          equipoAccion: esNuevo ? (esAsignar ? 'asignar' : 'registrar') : undefined,
          servicio: eleccion.startsWith('ninguno:') ? eleccion.slice(8) : undefined,
          dejaEquipo: esEquipo && dejaEquipo === true
        })
      )
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      ocupado.current = false
      setGuardando(false)
    }
  }
  // Antes de generar, la persona revisa sus datos (2026-12-02, pedido de Christopher)
  function confirmar(): void {
    const afectado = esNuevo
      ? `${esAsignar ? 'Equipo por asignar' : 'Equipo por registrar'}: ${equipoNuevo.trim()}`
      : elegido
        ? [elegido.codigoTic, [elegido.marca, elegido.modelo].filter(Boolean).join(' ')]
            .filter(Boolean)
            .join(' · ')
        : eleccion === 'ninguno:red'
          ? 'Red o internet'
          : eleccion === 'ninguno:impresora'
            ? 'Impresora compartida'
            : 'Otro servicio'
    const ubicacion = [persona?.reparto, persona?.directoria, persona?.seccion]
      .filter(Boolean)
      .join(' · ')
    modal.confirm({
      title: 'Revise sus datos antes de generar la orden',
      width: 560,
      content: (
        <div>
          <p>
            <b>Nombre:</b>{' '}
            {[persona?.grado, persona?.nombres ?? sesion.nombre].filter(Boolean).join(' ')}
          </p>
          <p>
            <b>Cédula:</b> {persona?.cedula ?? '-'}
          </p>
          <p>
            <b>Ubicación:</b> {ubicacion || '-'}
          </p>
          <p>
            <b>Teléfono de contacto:</b> {telefono}
          </p>
          <p>
            <b>Equipo o servicio:</b> {afectado}
          </p>
          {esEquipo && (
            <p>
              <b>Deja el equipo en TICs:</b>{' '}
              {dejaEquipo ? 'Sí (empieza el plazo de 7 días)' : 'No, se lo lleva'}
            </p>
          )}
          <p>
            <b>Falla reportada:</b> {descripcion.trim()}
          </p>
          <p style={{ marginBottom: 0 }}>
            {
              'Si algo no es correcto, pulse "Corregir". Su orden llegará a TICs para asignar un técnico.'
            }
          </p>
        </div>
      ),
      okText: 'Generar orden de trabajo',
      cancelText: 'Corregir',
      onOk: registrar
    })
  }
  // Antes de abrir la hoja, la persona verifica sus datos en una pantalla propia (2026-12-02,
  // pedido de Christopher)
  function irAOrden(): void {
    if (vista === 'orden') return
    setVista(persona ? 'verificar' : 'orden')
  }

  function empezarEdicion(): void {
    if (!persona) return
    setDirectoriaId(persona.directoriaId)
    setSeccionId(persona.seccionId)
    setSubseccionId(persona.subseccionId)
    setEditando(true)
  }

  function cancelarEdicion(): void {
    setTelefono(persona?.telefono ?? '')
    setCorreo(persona?.correo || opcionesCorreo[0] || '')
    setEditando(false)
  }

  // Paso 1 -> 2: la misma confirmacion de Altas (utils/registroTicket.tsx)
  function preguntarGenerar(): void {
    if (!persona) return
    confirmarGenerar(modal, {
      faltantes,
      detalle: (
        <>
          Se generará el ticket de <b>{persona.reparto}</b> a nombre de{' '}
          <b>
            {persona.grado} {persona.nombres}
          </b>
          .
        </>
      ),
      alGenerar: generarTicket,
      alCompletar: empezarEdicion
    })
  }

  // Si no tenia correo y quedo uno (el sugerido o el que escribio), se guarda
  async function generarTicket(): Promise<void> {
    if (persona && !persona.correo && correo && correoCorrecto) {
      setGuardandoDatos(true)
      try {
        const nueva = await window.api.actualizarDatosSolicitante({
          telefono,
          correo,
          directoriaId: persona.directoriaId,
          seccionId: persona.seccionId,
          subseccionId: persona.subseccionId
        })
        if (nueva) setPersona(nueva)
      } catch (err) {
        message.error(limpiarError(err))
        return
      } finally {
        setGuardandoDatos(false)
      }
    }
    setVista('orden')
  }

  async function actualizarDatos(): Promise<void> {
    setGuardandoDatos(true)
    try {
      const nueva = await window.api.actualizarDatosSolicitante({
        telefono,
        correo,
        directoriaId,
        seccionId,
        subseccionId
      })
      if (nueva) setPersona(nueva)
      setEditando(false)
      message.success('Sus datos se actualizaron.')
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setGuardandoDatos(false)
    }
  }

  // Agrega una directoria, seccion o subseccion nueva y recarga las listas (como en Altas)
  async function agregarUbicacion(
    tipo: 'directoria' | 'seccion' | 'subseccion',
    padreId: number | null,
    nombre: string
  ): Promise<number> {
    const id = await window.api.agregarUbicacionSolicitante(tipo, padreId, nombre)
    setCatalogos(await window.api.catalogosSolicitante())
    return id
  }

  // Lo que se ve y se edita de la ubicacion; lo que falta se avisa al generar
  const ubicacion: Ubicacion = editando
    ? { directoriaId, seccionId, subseccionId }
    : {
        directoriaId: persona?.directoriaId ?? null,
        seccionId: persona?.seccionId ?? null,
        subseccionId: persona?.subseccionId ?? null
      }
  const faltantes = persona ? ubicacionFaltante(ubicacion, catalogos?.secciones ?? []) : []

  // Los mismos pasos que Altas
  const pasos = <PasosRegistro paso={vista === 'orden' ? 1 : 0} />

  async function imprimir(): Promise<void> {
    if (!registrado || imprimiendo) return
    setImprimiendo(true)
    try {
      const ruta = await window.api.imprimirSolicitud(registrado.id)
      if (ruta)
        message.success({
          content: (
            <>
              Orden guardada en PDF.{' '}
              <Button
                type="link"
                size="small"
                onClick={() => void window.api.abrirOrdenSolicitante(ruta)}
              >
                Abrir
              </Button>
            </>
          ),
          duration: 10
        })
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setImprimiendo(false)
    }
  }

  return (
    <Layout className="armazon">
      <Layout.Sider theme="dark" width={254} className="menu-lateral">
        <MarcaMenu />
        {/* Como el de TICs: quien entro va en el menu de perfil de arriba */}
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[vista === 'inicio' ? 'inicio' : 'orden']}
          items={[
            { key: 'inicio', label: 'Inicio', icon: <HomeOutlined /> },
            { key: 'orden', label: 'Generar orden de trabajo', icon: <PlusCircleOutlined /> }
          ]}
          onClick={({ key }) => (key === 'orden' ? irAOrden() : setVista('inicio'))}
        />
      </Layout.Sider>
      <Layout className="zona-pantalla">
        <Layout.Header className="cabecera" style={{ justifyContent: 'space-between' }}>
          <Typography.Title level={4} style={{ margin: 0 }}>
            Mesa de ayuda
            {(vista === 'verificar' || vista === 'orden') && (
              <>
                <span className="cabecera-separador" aria-hidden="true">
                  {' '}
                  /{' '}
                </span>
                Nuevo ticket
              </>
            )}
          </Typography.Title>
          {/* El mismo menu de perfil que administradores y tecnicos */}
          <MenuPerfil
            nombre={sesion.nombre}
            rol="Usuario solicitante"
            alCambiarClave={() => setCambiando(true)}
            alSalir={pedirSalida}
            ocupado={guardando || imprimiendo}
          />
        </Layout.Header>
        <AvisoConexion />
        <CambiarClave
          abierta={cambiando || sesion.claveTemporal === true}
          obligatoria={sesion.claveTemporal}
          conCodigo={false}
          alSalir={() => void salir()}
          alCerrar={() => setCambiando(false)}
          alCambiar={() => alCambiarSesion({ ...sesion, claveTemporal: false })}
        />
        <div className="area-contenido">
          <Layout.Content className="contenido">
            {error && (
              <Alert
                type="error"
                showIcon
                title={error}
                style={{ marginBottom: 16 }}
                action={
                  !persona && !sesion.claveTemporal ? (
                    <Button
                      onClick={() => {
                        setCargando(true)
                        setIntento((n) => n + 1)
                      }}
                    >
                      Reintentar
                    </Button>
                  ) : undefined
                }
              />
            )}
            {sesion.claveTemporal ? (
              <Typography.Paragraph type="secondary" style={{ marginBottom: 12 }}>
                {'Cambie la clave temporal que le entregó TICs para empezar a generar órdenes.'}
              </Typography.Paragraph>
            ) : vista === 'verificar' && persona ? (
              // Paso 1 como en Altas (2026-12-02, pedido de Christopher): la misma tarjeta
              // "Nuevo ticket" con los pasos; aqui la persona es siempre quien entro
              <Card
                title={<TituloWidget icono={<PlusCircleOutlined />}>Nuevo ticket</TituloWidget>}
                className="registro-ticket-tarjeta"
              >
                {pasos}
                <Form layout="vertical">
                  <Form.Item label="Cédula">
                    <Input value={persona.cedula} disabled />
                  </Form.Item>
                  <Form.Item label="Nombres">
                    <Input value={persona.nombres} disabled />
                  </Form.Item>
                  <Form.Item label="Grado">
                    <Input value={persona.grado} disabled />
                  </Form.Item>
                  <Form.Item label="Reparto">
                    <Input value={persona.reparto} disabled />
                  </Form.Item>
                  <UbicacionPersona
                    editando={editando}
                    valor={ubicacion}
                    onChange={(u) => {
                      setDirectoriaId(u.directoriaId)
                      setSeccionId(u.seccionId)
                      setSubseccionId(u.subseccionId)
                    }}
                    directorias={catalogos?.directorias ?? []}
                    secciones={catalogos?.secciones ?? []}
                    subsecciones={catalogos?.subsecciones ?? []}
                    onAgregar={agregarUbicacion}
                    alError={(m) => message.error(limpiarError(m))}
                  />
                  <CampoConAyuda
                    ayuda="Número para contactarle: celular de 10 dígitos o teléfono fijo de 9 dígitos. Si ya consta, se cambia con Modificar datos."
                    label="Teléfono de contacto"
                    required
                    validateStatus={telefono && !telefonoValido(telefono) ? 'error' : undefined}
                    help={
                      telefono && !telefonoValido(telefono)
                        ? 'Celular de 10 dígitos (09…) o fijo de 9 dígitos (02…)'
                        : undefined
                    }
                  >
                    <Input
                      value={telefono}
                      onChange={(e) => setTelefono(e.target.value.replace(/\D/g, ''))}
                      maxLength={10}
                      inputMode="numeric"
                      placeholder="Ej.: 0991234567"
                      autoComplete="tel"
                      disabled={!!persona.telefono && !editando}
                    />
                  </CampoConAyuda>
                  <Form.Item
                    label="Correo"
                    validateStatus={correoCorrecto ? undefined : 'error'}
                    help={correoCorrecto ? undefined : 'Escríbalo como nombre@fae.mil.ec'}
                  >
                    <Input
                      value={correo}
                      onChange={(e) => setCorreo(e.target.value.trim().toLowerCase())}
                      maxLength={150}
                      inputMode="email"
                      placeholder="nombre@fae.mil.ec"
                      disabled={!editando}
                    />
                  </Form.Item>
                  <Form.Item label="Equipos asignados">
                    <Typography.Text strong type={equipos.length === 0 ? 'secondary' : undefined}>
                      <DesktopOutlined />{' '}
                      {equipos.length === 0
                        ? 'No tiene equipos asignados'
                        : `${equipos.length} ${equipos.length === 1 ? 'equipo asignado' : 'equipos asignados'}`}
                    </Typography.Text>
                  </Form.Item>
                  <BotonesModificarDatos
                    editando={editando}
                    guardando={guardandoDatos}
                    puedeGuardar={telefonoValido(telefono) && correoCorrecto}
                    ayudaModificar="Permite corregir su directoría, sección, teléfono o correo. Después pulse Actualizar datos para guardarlos."
                    ayudaGuardar="Guarda sus datos corregidos. Todavía no registra el ticket."
                    alModificar={empezarEdicion}
                    alGuardar={() => void actualizarDatos()}
                    alCancelar={cancelarEdicion}
                  />
                  <Typography.Paragraph type="secondary">
                    {'Verifique sus datos; si algo no es correcto, comuníquese con TICs.'}
                  </Typography.Paragraph>
                </Form>
                <div className="acciones-fijas acciones-pie">
                  <Button
                    onClick={() => {
                      cancelarEdicion()
                      setVista('inicio')
                    }}
                  >
                    Cancelar
                  </Button>
                  <BotonConAyuda
                    ayuda={
                      faltantes.length > 0
                        ? 'Falta su directoría o sección: puede completarlas con Modificar datos o generar el ticket sin ellas.'
                        : 'Revise que sus datos sean correctos y pase a la hoja donde describe el problema.'
                    }
                    type="primary"
                    loading={guardandoDatos && !editando}
                    disabled={!telefonoValido(telefono) || !correoCorrecto || editando}
                    onClick={preguntarGenerar}
                  >
                    Generar ticket
                  </BotonConAyuda>
                </div>
              </Card>
            ) : vista === 'inicio' ? (
              <InicioSolicitante nombre={sesion.nombre} equipos={equipos} alNuevaOrden={irAOrden} />
            ) : registrado ? (
              <Result
                status="success"
                title={`Orden N.º ${numeroTicket(registrado)} registrada`}
                subTitle="Su solicitud está esperando atención de TICs."
                extra={
                  <Space>
                    <BotonConAyuda
                      ayuda={
                        'Guarda una copia de la orden que acaba de enviar, para abrirla o imprimirla.'
                      }
                      icon={<PrinterOutlined />}
                      loading={imprimiendo}
                      onClick={imprimir}
                    >
                      Guardar orden en PDF
                    </BotonConAyuda>
                    <Button
                      disabled={imprimiendo}
                      onClick={() => {
                        setRegistrado(null)
                        setDescripcion('')
                        setError('')
                        clave.current = crypto.randomUUID()
                      }}
                    >
                      Generar otra orden
                    </Button>
                    <Button
                      disabled={imprimiendo}
                      onClick={() => {
                        setRegistrado(null)
                        setDescripcion('')
                        setError('')
                        clave.current = crypto.randomUUID()
                        setVista('inicio')
                      }}
                    >
                      Ir al inicio
                    </Button>
                  </Space>
                }
              />
            ) : cargando ? (
              <p role="status">Cargando sus datos...</p>
            ) : (
              persona && (
                <div className="registro-ticket-documento">
                  <div className="registro-ticket-pasos">{pasos}</div>
                  <HojaPapel aria-label="Hoja de registro del ticket">
                    <EncabezadoHoja logos={logos} numero={null} />
                    <DatosSolicitanteHoja
                      nombre={`${persona.grado} ${persona.nombres}`}
                      cedula={persona.cedula}
                      reparto={persona.reparto}
                      directoria={persona.directoria ?? ''}
                      seccion={persona.seccion ?? ''}
                      subseccion={persona.subseccion ?? ''}
                      telefono={telefono}
                    />
                    <Form
                      layout="vertical"
                      className="registro-ticket-formulario"
                      disabled={guardando}
                    >
                      <h3>2. EQUIPO O SERVICIO AFECTADO</h3>
                      <div className="registro-ticket-cuadro">
                        <CampoConAyuda
                          ayuda="Elija uno de sus equipos asignados o indique que se trata de un servicio, como red o internet."
                          label="¿Cuál es su problema?"
                          required
                        >
                          <OpcionesProblema
                            equipos={equipos}
                            valor={eleccion}
                            onChange={(v) => {
                              if (v === 'nuevo' || v === 'asignar') confirmarEquipo(v)
                              else setEleccion(v)
                            }}
                            extra={[
                              {
                                valor: 'nuevo',
                                titulo: 'Registrar equipo nuevo',
                                detalle: 'No está en el inventario: descríbalo y TICs lo registra',
                                icono: <PlusCircleOutlined />
                              },
                              {
                                valor: 'asignar',
                                titulo: 'Asignar equipo existente',
                                detalle: 'Está a nombre de otra persona: TICs lo pasa al suyo',
                                icono: <SwapOutlined />
                              }
                            ]}
                          />
                          {esNuevo && (
                            <Input
                              style={{ marginTop: 12 }}
                              maxLength={200}
                              value={equipoNuevo}
                              onChange={(e) => setEquipoNuevo(e.target.value)}
                              placeholder={
                                esAsignar
                                  ? 'Código del sticker y a nombre de quién está. Ej.: TIC-0452, a nombre del SGOS. PÉREZ'
                                  : 'Tipo, marca, modelo y código del sticker si lo tiene. Ej.: Laptop Dell Latitude, TIC-0452'
                              }
                              aria-label="Describa el equipo"
                            />
                          )}
                          {elegido && <FichaEquipo equipo={elegido} />}
                        </CampoConAyuda>
                        {esEquipo && (
                          <CampoConAyuda
                            ayuda="Marque Sí solo si va a entregar físicamente el equipo en TICs. Desde la recepción corren 7 días para solucionarlo."
                            label="¿Deja el equipo en TICs?"
                            required
                          >
                            <div className="pregunta-equipo">
                              <OpcionesTarjeta
                                etiqueta="¿Deja el equipo en TICs?"
                                columnas={2}
                                valor={dejaEquipo ?? undefined}
                                onChange={setDejaEquipo}
                                opciones={[
                                  {
                                    valor: true,
                                    titulo: 'Sí, dejo el equipo',
                                    detalle: 'Queda en TICs para revisarlo',
                                    icono: <ToolOutlined />
                                  },
                                  {
                                    valor: false,
                                    titulo: 'No, me lo llevo',
                                    detalle: 'Se atiende sin dejar el equipo',
                                    icono: <ExportOutlined />
                                  }
                                ]}
                              />
                            </div>
                          </CampoConAyuda>
                        )}
                      </div>
                      <DescripcionProblema valor={descripcion} onChange={setDescripcion} />
                    </Form>
                  </HojaPapel>
                  {/* Abajo a la derecha y fija al pie, como en Altas */}
                  <div className="acciones-fijas acciones-pie">
                    <Button disabled={guardando} onClick={() => setVista('verificar')}>
                      Atrás
                    </Button>
                    <BotonConAyuda
                      ayuda={
                        faltaDeja
                          ? 'Indique si deja el equipo en TICs o se lo lleva.'
                          : falta
                            ? 'Elija su equipo o el servicio afectado (si su equipo no aparece, descríbalo).'
                            : !descripcion.trim()
                              ? 'Describa el problema para poder registrar el ticket.'
                              : 'Envía el ticket a TICs para su atención. Si necesita dejar el equipo, TICs registrará su recepción.'
                      }
                      type="primary"
                      loading={guardando}
                      disabled={!telefonoValido(telefono) || falta || !descripcion.trim()}
                      onClick={confirmar}
                    >
                      Registrar ticket
                    </BotonConAyuda>
                  </div>
                </div>
              )
            )}
          </Layout.Content>
        </div>
      </Layout>
    </Layout>
  )
}
