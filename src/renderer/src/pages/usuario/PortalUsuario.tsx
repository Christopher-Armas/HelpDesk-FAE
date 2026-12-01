import CampoConAyuda from '../../components/CampoConAyuda'
import BotonConAyuda from '../../components/BotonConAyuda'
import { useEffect, useRef, useState } from 'react'
import { Button, Alert, App, Form, Input, Layout, Result, Select, Space, Typography } from 'antd'
import { FileTextOutlined, PrinterOutlined } from '@ant-design/icons'
import HojaPapel from '../../components/HojaPapel'
import type {
  Equipo,
  LogosOrden,
  Persona,
  Sesion,
  TicketRegistrado
} from '../../../../shared/tipos'
import CambiarClave from '../../components/CambiarClave'
import AvisoConexion from '../../components/AvisoConexion'
import { limpiarError, numeroTicket } from '../../utils/formato'
import { telefonoValido } from '../../../../shared/telefono'
import { ubicacionDeEquipo } from '../../../../shared/inventario'
import ImagenBase from '../../components/ImagenBase'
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
  const [equipoId, setEquipoId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(true)
  const [intento, setIntento] = useState(0)
  const [guardando, setGuardando] = useState(false)
  const [imprimiendo, setImprimiendo] = useState(false)
  const [cambiando, setCambiando] = useState(false)
  const [registrado, setRegistrado] = useState<TicketRegistrado | null>(null)
  const clave = useRef(crypto.randomUUID())
  const ocupado = useRef(false)

  useEffect(() => {
    if (sesion.claveTemporal) return
    let vigente = true
    Promise.all([window.api.datosSolicitud(), window.api.logosOrden()])
      .then(([datos, imagenes]) => {
        if (!vigente) return
        setPersona(datos.persona)
        setEquipos(datos.equipos)
        setTelefono(datos.persona?.telefono ?? '')
        if (datos.equipos.length === 1) setEquipoId(datos.equipos[0].id)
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
          equipoId
        })
      )
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      ocupado.current = false
      setGuardando(false)
    }
  }
  function confirmar(): void {
    modal.confirm({
      title: 'Enviar orden de trabajo',
      content: 'La solicitud llegará a TICs para asignar un técnico y atender el problema.',
      okText: 'Enviar orden',
      cancelText: 'Revisar',
      onOk: registrar
    })
  }
  async function imprimir(): Promise<void> {
    if (!registrado || imprimiendo) return
    setImprimiendo(true)
    try {
      const ruta = await window.api.imprimirSolicitud(registrado.id)
      if (ruta) message.success(`Orden guardada en ${ruta}`)
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setImprimiendo(false)
    }
  }

  return (
    <Layout className="armazon">
      <Layout.Sider theme="dark" width={230} className="menu-lateral">
        <div className="marca">
          HelpDesk TI
          <ImagenBase clave="icono_app" alt="Sello de la FAE" />
          <div className="sesion-menu">
            <span className="sesion-rol">Usuario</span>
            <span className="sesion-nombre">{sesion.nombre}</span>
          </div>
        </div>
        <div style={{ padding: 20, color: 'white' }}>
          <FileTextOutlined /> Generar orden de trabajo
        </div>
      </Layout.Sider>
      <Layout className="zona-pantalla">
        <Layout.Header className="cabecera" style={{ justifyContent: 'space-between' }}>
          <Typography.Title level={4} style={{ margin: 0 }}>
            Mesa de ayuda - FAE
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
                  </Space>
                }
              />
            ) : cargando ? (
              <p role="status">Cargando sus datos...</p>
            ) : (
              persona && (
                <HojaPapel>
                  {logos?.marcaAgua && (
                    <img className="registro-ticket-marca" src={logos.marcaAgua} alt="" />
                  )}
                  <header className="registro-ticket-encabezado">
                    {logos?.logo && <img src={logos.logo} alt="Fuerza Aérea Ecuatoriana" />}
                    <h1>FUERZA AÉREA ECUATORIANA</h1>
                    <p>DIRECCIÓN DE LA ADMINISTRACIÓN CENTRAL FAE</p>
                    <p>DEPARTAMENTO TIC - SOPORTE DIRACE</p>
                    <h2>ORDEN DE TRABAJO - SOLICITUD DE SOPORTE TÉCNICO</h2>
                  </header>
                  <div className="registro-ticket-numero">
                    <strong>N.º DE ORDEN: se asignará al enviar</strong>
                    <span>ESTADO: NUEVA SOLICITUD</span>
                  </div>

                  <h3>1. DATOS DEL USUARIO SOLICITANTE</h3>
                  <dl className="registro-ticket-datos">
                    {[
                      ['Nombre completo', `${persona.grado} ${persona.nombres}`],
                      ['Cédula', persona.cedula],
                      ['Reparto', persona.reparto],
                      ['Directoría', persona.directoria ?? '-'],
                      ['Sección', persona.seccion ?? '-']
                    ].map(([etiqueta, valor]) => (
                      <div key={etiqueta}>
                        <dt>{etiqueta}:</dt>
                        <dd>{valor}</dd>
                      </div>
                    ))}
                  </dl>
                  <Form
                    layout="vertical"
                    className="registro-ticket-formulario"
                    disabled={guardando}
                  >
                    <div className="registro-ticket-cuadro">
                      <Form.Item label="Teléfono de contacto" required>
                        <Input
                          value={telefono}
                          maxLength={15}
                          onChange={(e) => setTelefono(e.target.value)}
                          autoComplete="tel"
                        />
                      </Form.Item>
                    </div>
                    <h3>2. EQUIPO O SERVICIO AFECTADO</h3>
                    <div className="registro-ticket-cuadro">
                      <CampoConAyuda
                        ayuda="Elija uno de sus equipos asignados o indique que se trata de un servicio, como red o internet."
                        label="¿Cuál es su problema?"
                      >
                        <Select
                          value={equipoId}
                          onChange={setEquipoId}
                          options={[
                            {
                              value: null,
                              label: 'Red, internet, impresora compartida u otro servicio'
                            },
                            ...equipos.map((e) => ({
                              value: e.id,
                              label: [
                                `${e.codigoTic} - ${[e.marca, e.modelo].filter(Boolean).join(' ')}`,
                                ubicacionDeEquipo(e)
                              ]
                                .filter(Boolean)
                                .join(' · ')
                            }))
                          ]}
                        />
                      </CampoConAyuda>
                    </div>
                    <h3>3. DESCRIPCIÓN DEL PROBLEMA</h3>
                    <div className="registro-ticket-cuadro">
                      <CampoConAyuda
                        ayuda="Describa qué ocurre, desde cuándo y qué mensaje aparece. No escriba contraseñas en la descripción."
                        label="Falla reportada"
                        required
                      >
                        <Input.TextArea
                          rows={5}
                          maxLength={4000}
                          showCount
                          value={descripcion}
                          onChange={(e) => setDescripcion(e.target.value)}
                          placeholder="Describa qué ocurre y dónde necesita atención."
                        />
                      </CampoConAyuda>
                    </div>

                    <BotonConAyuda
                      ayuda={
                        !telefonoValido(telefono)
                          ? 'Escriba un teléfono de contacto válido para enviar la solicitud.'
                          : !descripcion.trim()
                            ? 'Describa el problema antes de enviar la solicitud.'
                            : 'Envía a TICs el problema y los datos de este formulario para su atención. Si necesita dejar el equipo, TICs registrará su recepción física.'
                      }
                      icon={<FileTextOutlined />}
                      loading={guardando}
                      disabled={!telefonoValido(telefono) || !descripcion.trim()}
                      onClick={confirmar}
                    >
                      Enviar orden de trabajo
                    </BotonConAyuda>
                  </Form>
                </HojaPapel>
              )
            )}
          </Layout.Content>
        </div>
      </Layout>
    </Layout>
  )
}
