import BotonConAyuda from '../../components/BotonConAyuda'
import BotonCopiaClientes from '../../components/BotonCopiaClientes'
import { useCallback, useContext, useEffect, useRef, useState } from 'react'
import { Alert, App, Card, Form, Input, Modal, Space, Table, Tag, Typography } from 'antd'
import { CopyOutlined, DesktopOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import {
  compararVersiones,
  versionMasNueva,
  type PanelConexiones,
  type PcConectada
} from '../../../../shared/conexiones'
import type { EstadoServidorAutomatico } from '../../../../shared/inicioAutomatico'
import TituloWidget from '../../components/TituloWidget'
import BotonRecargar from '../../components/BotonRecargar'
import { GrupoTarjetas } from '../../components/TarjetasInicio'
import { ContextoSesion } from '../../utils/sesion'
import { limpiarError } from '../../utils/formato'
import dibujoConectada from '../../assets/menu/pc-conectada.svg'
import dibujoSinContacto from '../../assets/menu/pc-sin-contacto.svg'
import dibujoBloqueada from '../../assets/menu/pc-bloqueada.svg'
import dibujoPorActualizar from '../../assets/menu/pc-por-actualizar.svg'
import './Conexiones.css'

type Grupo = 'conectadas' | 'sinContacto' | 'bloqueadas' | 'porActualizar'
const ROLES: Record<string, string> = {
  admin: 'Administrador',
  tecnico: 'Técnico',
  usuario: 'Solicitante'
}

function Conexiones(): React.JSX.Element {
  const [panel, setPanel] = useState<PanelConexiones | null>(null)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const [filtro, setFiltro] = useState('')
  const [automatico, setAutomatico] = useState<EstadoServidorAutomatico | null>(null)
  const [activando, setActivando] = useState(false)
  const [grupo, setGrupo] = useState<Grupo | null>(null)
  // PC que se va a bloquear, con el motivo
  const [bloqueando, setBloqueando] = useState<PcConectada | null>(null)
  const [motivo, setMotivo] = useState('')
  const [guardando, setGuardando] = useState(false)
  const { message: mensaje, modal } = App.useApp()
  const maestro = useContext(ContextoSesion)?.maestro === true
  const vigente = useRef(false)
  const ocupado = useRef(false)
  const cargar = useCallback(async (): Promise<void> => {
    if (ocupado.current) return
    ocupado.current = true
    setCargando(true)
    try {
      const datos = await window.api.panelConexiones()
      const inicio = await window.api.estadoServidorAutomatico()
      if (vigente.current) {
        setPanel(datos)
        setAutomatico(inicio)
        setError('')
      }
    } catch (err) {
      if (vigente.current) setError(limpiarError(err))
    } finally {
      ocupado.current = false
      if (vigente.current) setCargando(false)
    }
  }, [])
  useEffect(() => {
    vigente.current = true
    void Promise.resolve().then(() => {
      if (vigente.current) void cargar()
    })
    const reloj = setInterval(() => {
      if (!document.hidden) void cargar()
    }, 30000)
    return () => {
      vigente.current = false
      clearInterval(reloj)
    }
  }, [cargar])
  const pcs = panel?.pcs ?? []
  const texto = filtro.trim().toLocaleLowerCase('es')
  const nueva = versionMasNueva(pcs)
  const grupos: Record<Grupo, (p: PcConectada) => boolean> = {
    conectadas: (p) => !p.bloqueo && p.conectada,
    sinContacto: (p) => !p.bloqueo && !p.conectada,
    bloqueadas: (p) => p.bloqueo !== null,
    porActualizar: (p) => compararVersiones(p.version, nueva) < 0
  }
  const tarjeta = (
    clave: Grupo,
    imagen: string,
    nombre: string,
    detalle: string
  ): React.ComponentProps<typeof GrupoTarjetas>['tarjetas'][number] => ({
    clave,
    imagen,
    nombre,
    detalle,
    cifra: pcs.filter(grupos[clave]).length,
    elegida: grupo === clave,
    ir: () => setGrupo(grupo === clave ? null : clave)
  })
  const lista = pcs.filter(
    (p) =>
      (!grupo || grupos[grupo](p)) &&
      [p.nombre, p.ip, p.usuario, p.version].join(' ').toLocaleLowerCase('es').includes(texto)
  )
  const estaPc = pcs.find((p) => p.id === panel?.estaPc)
  // Por que no se puede controlar esa PC, o vacio si se puede. La base lo vuelve a revisar.
  const impedimento = (p: PcConectada): string => {
    if (!maestro) return 'Solo el administrador maestro puede controlar las PCs.'
    if (error) return 'No hay respuesta del servidor.'
    if (p.esServidor) return 'Es el servidor: no se puede bloquear ni cerrar su sesión desde aquí.'
    if (p.id === panel?.estaPc || p.nombre.toUpperCase() === estaPc?.nombre.toUpperCase())
      return 'Es la PC que está usando.'
    return ''
  }
  async function bloquear(): Promise<void> {
    if (!bloqueando) return
    setGuardando(true)
    try {
      await window.api.bloquearPc(bloqueando.id, motivo.trim())
      mensaje.success(`${bloqueando.nombre} quedó bloqueada`)
      setBloqueando(null)
    } catch (err) {
      mensaje.error(limpiarError(err))
    } finally {
      setGuardando(false)
      await cargar()
    }
  }
  function confirmar(
    titulo: string,
    texto: string,
    boton: string,
    hacer: () => Promise<void>
  ): void {
    modal.confirm({
      title: titulo,
      content: texto,
      okText: boton,
      cancelText: 'Volver',
      onOk: async () => {
        try {
          await hacer()
        } catch (err) {
          mensaje.error(limpiarError(err))
        }
        await cargar()
      }
    })
  }
  const permitir = (p: PcConectada): void =>
    confirmar(
      `¿Permitir otra vez ${p.nombre}?`,
      'Se podrá volver a entrar a HelpDesk desde esa PC.',
      'Permitir',
      async () => {
        await window.api.permitirPc(p.id)
        mensaje.success(`${p.nombre} puede volver a entrar`)
      }
    )
  const eliminar = (p: PcConectada): void =>
    confirmar(
      `¿Eliminar ${p.nombre} de la lista?`,
      'Úselo con las PCs que ya no se usan. No impide entrar: si esa PC vuelve a abrir HelpDesk, aparece otra vez. Para impedirlo, bloquéela.',
      'Eliminar',
      async () => {
        await window.api.eliminarPc(p.id)
        mensaje.success(`${p.nombre} ya no está en la lista`)
      }
    )
  const cerrarSesion = (p: PcConectada): void =>
    confirmar(
      `¿Cerrar la sesión de ${p.usuario}?`,
      `Se cerrará en ${p.nombre} en un minuto como máximo. Lo que no haya guardado se pierde. Podrá volver a entrar con su cuenta.`,
      'Cerrar sesión',
      async () => {
        await window.api.cerrarSesionPc(p.id)
        mensaje.success('La sesión se cerrará en un minuto como máximo')
      }
    )
  const fecha = (valor: string): string => dayjs(valor).format('DD/MM/YYYY HH:mm:ss')
  async function copiar(): Promise<void> {
    try {
      await window.api.copiarDiagnosticoConexiones()
      mensaje.success('Diagnóstico copiado. Puede pegarlo para solicitar soporte.')
    } catch (err) {
      mensaje.error(limpiarError(err))
    }
  }
  async function activar(): Promise<void> {
    setActivando(true)
    try {
      const r = automatico?.activo
        ? await window.api.desactivarServidorAutomatico()
        : await window.api.activarServidorAutomatico()
      setAutomatico(r)
      mensaje.success(
        r.activo
          ? 'Conexión automática activada para las PCs nuevas.'
          : 'Conexión automática desactivada.'
      )
    } catch (err) {
      mensaje.error(limpiarError(err))
    } finally {
      setActivando(false)
    }
  }
  return (
    <Card
      title={
        <TituloWidget
          icono={<DesktopOutlined />}
          ayuda="Instalaciones que abrieron HelpDesk en los últimos 30 días. Informan su presencia cada minuto; tras tres minutos sin señal aparecen Sin contacto. Este panel se actualiza cada 30 segundos. La revisión de archivos y los respaldos se realizan desde la PC servidor."
        >
          Conexiones en red
        </TituloWidget>
      }
      extra={
        <Space wrap>
          <BotonConAyuda
            ayuda={
              'Copia los datos de conexión para que pueda pegarlos y entregarlos a TICs si hay un problema de acceso.'
            }
            icon={<CopyOutlined />}
            disabled={!panel || !!error}
            onClick={copiar}
          >
            Copiar reporte técnico
          </BotonConAyuda>
          <BotonRecargar cargando={cargando} onClick={() => void cargar()} />
        </Space>
      }
    >
      <Space orientation="vertical" size={20} style={{ width: '100%' }}>
        {error && (
          <Alert
            type="error"
            showIcon
            title="No se pudo consultar el servidor"
            description={`${error}${panel ? ' La lista conserva la última lectura y puede estar desactualizada.' : ''}`}
          />
        )}
        {panel && (
          <div className="conexiones-recuadro">
            <div>
              <span className="conexiones-nombre">Servidor</span>
              {panel.esServidor
                ? `Esta PC${panel.direccionesServidor.length ? ` (${panel.direccionesServidor.join(', ')})` : ''}`
                : panel.servidor}{' '}
              <Tag color={error ? 'red' : 'green'}>{error ? 'Sin respuesta' : 'Disponible'}</Tag>
            </div>
            <div>
              <span className="conexiones-nombre">Última lectura</span>
              {fecha(panel.consultadoEn)}
              <Typography.Text type="secondary"> · PostgreSQL {panel.postgres}</Typography.Text>
            </div>
            <div className="conexiones-automatica">
              <span className="conexiones-nombre">
                Conexión automática de PCs nuevas{' '}
                <Tag color={automatico?.activo ? 'green' : 'default'}>
                  {automatico?.activo ? 'Activada' : 'Desactivada'}
                </Tag>
              </span>
              <Typography.Text type="secondary">
                {automatico?.mensaje ?? 'Consultando el estado…'}
              </Typography.Text>
              <div className="conexiones-boton">
                <BotonConAyuda
                  ayuda={
                    automatico?.activo
                      ? 'Detiene el ingreso automático de nuevas computadoras a través de este equipo principal.'
                      : 'Permite que otras computadoras encuentren este equipo principal e ingresen con su cuenta. Revise los requisitos antes de activarlo.'
                  }
                  loading={activando}
                  onClick={() => void activar()}
                >
                  {automatico?.activo ? 'Desactivar' : 'Activar en el equipo principal'}
                </BotonConAyuda>
                {automatico?.activo && <BotonCopiaClientes />}
              </div>
            </div>
          </div>
        )}
        {panel && !panel.habilitado && (
          <Typography.Paragraph type="secondary" style={{ marginBottom: 12 }}>
            {'El registro de PCs todavía no está habilitado en el servidor'}
            <br />
            {
              'TICs debe completar la actualización de la base para habilitar este panel. Las demás funciones siguen disponibles.'
            }
          </Typography.Paragraph>
        )}
        {panel?.habilitado && (
          <>
            <GrupoTarjetas
              titulo="PCs registradas"
              ayuda="Pulse un cuadro para ver solo esas PCs; púlselo otra vez para verlas todas."
              tarjetas={[
                tarjeta('conectadas', dibujoConectada, 'Conectadas', 'Con HelpDesk abierto'),
                tarjeta(
                  'sinContacto',
                  dibujoSinContacto,
                  'Sin contacto',
                  'Sin señal hace más de 3 minutos'
                ),
                ...(panel.control
                  ? [tarjeta('bloqueadas', dibujoBloqueada, 'Bloqueadas', 'No pueden entrar')]
                  : []),
                tarjeta(
                  'porActualizar',
                  dibujoPorActualizar,
                  'Por actualizar',
                  nueva ? `Anteriores a la ${nueva}` : 'Con versión anterior'
                )
              ]}
            />
            {!panel.control && (
              <Typography.Text type="secondary">
                Para bloquear PCs y cerrar sesiones falta actualizar la base (072).
              </Typography.Text>
            )}
            <Input.Search
              aria-label="Buscar PC conectada"
              placeholder="Buscar por PC, IP, usuario o versión"
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
              allowClear
              style={{ maxWidth: 440 }}
            />

            <Table<PcConectada>
              rowKey="id"
              dataSource={lista}
              loading={cargando}
              size="small"
              scroll={{ x: panel.control ? 1060 : 850 }}
              pagination={{ pageSize: 15, showSizeChanger: false }}
              locale={{ emptyText: 'No hay PCs que coincidan con la búsqueda' }}
              columns={[
                {
                  title: 'PC',
                  dataIndex: 'nombre',
                  render: (v: string, p) =>
                    p.esServidor || p.id === panel.estaPc ? (
                      <Space size={6} wrap>
                        {v}
                        <Tag color="blue">
                          {p.esServidor || panel.esServidor ? 'Servidor' : 'Esta PC'}
                        </Tag>
                      </Space>
                    ) : (
                      v
                    )
                },
                { title: 'IP', dataIndex: 'ip' },
                {
                  title: 'Usuario',
                  dataIndex: 'usuario',
                  render: (v: string, p) =>
                    v ? (
                      <>
                        {v}
                        <Typography.Text type="secondary" className="conexiones-detalle">
                          {ROLES[p.rol]}
                        </Typography.Text>
                      </>
                    ) : (
                      <Typography.Text type="secondary">Sin sesión iniciada</Typography.Text>
                    )
                },
                { title: 'Versión', dataIndex: 'version' },
                {
                  title: 'Estado',
                  render: (_, p) =>
                    p.bloqueo ? (
                      <>
                        <Tag color="red">Bloqueada</Tag>
                        <Typography.Text type="secondary" className="conexiones-detalle">
                          {p.bloqueo.motivo}
                          <br />
                          {p.bloqueo.por}, {dayjs(p.bloqueo.en).format('DD/MM/YYYY HH:mm')}
                        </Typography.Text>
                      </>
                    ) : (
                      <Tag color={error ? 'default' : p.conectada ? 'green' : 'orange'}>
                        {error ? 'Sin confirmar' : p.conectada ? 'Conectada' : 'Sin contacto'}
                      </Tag>
                    )
                },
                { title: 'Último contacto', dataIndex: 'ultimoContacto', render: fecha },
                ...(panel.control
                  ? [
                      {
                        title: 'Control',
                        fixed: 'right' as const,
                        width: 220,
                        render: (_: unknown, p: PcConectada) => {
                          const no = impedimento(p)
                          if (p.bloqueo)
                            return (
                              <BotonConAyuda
                                size="small"
                                ayuda={
                                  maestro
                                    ? 'Quita el bloqueo: se podrá volver a entrar desde esa PC.'
                                    : no
                                }
                                disabled={!maestro || !!error}
                                onClick={() => permitir(p)}
                              >
                                Permitir
                              </BotonConAyuda>
                            )
                          const sinCierre =
                            no ||
                            (!p.usuario
                              ? 'No tiene una sesión iniciada.'
                              : !p.conectada
                                ? 'No hay contacto con esa PC.'
                                : !p.admiteControl
                                  ? 'Tiene una versión anterior de HelpDesk: actualícela para cerrar su sesión desde aquí.'
                                  : '')
                          return (
                            <Space size={8}>
                              {panel.eliminar && !p.conectada ? (
                                <BotonConAyuda
                                  size="small"
                                  ayuda={
                                    maestro
                                      ? 'Quita de la lista una PC que ya no se usa. Si vuelve a abrir HelpDesk, aparece otra vez.'
                                      : no
                                  }
                                  disabled={!maestro || !!error}
                                  onClick={() => eliminar(p)}
                                >
                                  Eliminar
                                </BotonConAyuda>
                              ) : (
                                <BotonConAyuda
                                  size="small"
                                  ayuda={
                                    sinCierre ||
                                    'Saca a la persona que está usando HelpDesk en esa PC. Puede volver a entrar.'
                                  }
                                  disabled={!!sinCierre || p.cerrando}
                                  onClick={() => cerrarSesion(p)}
                                >
                                  {p.cerrando ? 'Cerrando…' : 'Cerrar sesión'}
                                </BotonConAyuda>
                              )}
                              <BotonConAyuda
                                size="small"
                                danger
                                ayuda={
                                  no ||
                                  'Nadie podrá entrar a HelpDesk desde esa PC hasta permitirla.'
                                }
                                disabled={!!no}
                                onClick={() => {
                                  setMotivo('')
                                  setBloqueando(p)
                                }}
                              >
                                Bloquear
                              </BotonConAyuda>
                            </Space>
                          )
                        }
                      }
                    ]
                  : [])
              ]}
            />
          </>
        )}
      </Space>
      {/* Bloquear (072): pide el motivo, que queda en el registro */}
      <Modal
        open={bloqueando !== null}
        title={`¿Bloquear ${bloqueando?.nombre ?? ''}?`}
        okText="Bloquear PC"
        cancelText="Volver"
        okButtonProps={{ danger: true, disabled: !motivo.trim(), loading: guardando }}
        onCancel={() => setBloqueando(null)}
        onOk={bloquear}
      >
        <Typography.Paragraph>
          Nadie podrá entrar a HelpDesk desde esa PC hasta que la vuelva a permitir.{' '}
          {bloqueando?.usuario &&
            (bloqueando.admiteControl
              ? `La sesión de ${bloqueando.usuario} se cerrará en un minuto como máximo y lo que no haya guardado se pierde.`
              : `Tiene una versión anterior: la sesión de ${bloqueando.usuario} sigue abierta hasta que cierre HelpDesk.`)}{' '}
          La persona todavía puede entrar desde otra PC: para impedirlo, desactive su cuenta.
        </Typography.Paragraph>
        <Form layout="vertical">
          <Form.Item label="Motivo" required>
            <Input.TextArea
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              maxLength={300}
              autoSize={{ minRows: 2 }}
              placeholder="Ej.: PC que no es de la institución, equipo extraviado"
            />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  )
}
export default Conexiones
