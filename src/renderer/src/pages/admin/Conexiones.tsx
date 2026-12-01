import BotonConAyuda from '../../components/BotonConAyuda'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, Card, Descriptions, Input, message, Space, Table, Tag, Typography } from 'antd'
import { CopyOutlined, DesktopOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import type { PanelConexiones, PcConectada } from '../../../../shared/conexiones'
import type { EstadoServidorAutomatico } from '../../../../shared/inicioAutomatico'
import TituloWidget from '../../components/TituloWidget'
import BotonRecargar from '../../components/BotonRecargar'
import { limpiarError } from '../../utils/formato'

function Conexiones(): React.JSX.Element {
  const [panel, setPanel] = useState<PanelConexiones | null>(null)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const [filtro, setFiltro] = useState('')
  const [automatico, setAutomatico] = useState<EstadoServidorAutomatico | null>(null)
  const [activando, setActivando] = useState(false)
  const [mensaje, contexto] = message.useMessage()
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
  const lista = pcs.filter((p) =>
    [p.nombre, p.ip, p.usuario, p.version].join(' ').toLocaleLowerCase('es').includes(texto)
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
      {contexto}
      <Space orientation="vertical" size={20} style={{ width: '100%' }}>
        <Alert
          type={automatico?.activo ? 'success' : 'info'}
          showIcon
          title="Conexión automática de las PCs"
          description={automatico?.mensaje ?? 'Consultando el estado…'}
          action={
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
          }
        />
        {error && (
          <Alert
            type="error"
            showIcon
            title="No se pudo consultar el servidor"
            description={`${error}${panel ? ' La lista conserva la última lectura y puede estar desactualizada.' : ''}`}
          />
        )}
        {panel && (
          <Descriptions bordered size="small" column={{ xs: 1, md: 2 }}>
            <Descriptions.Item label="Servidor">
              {panel.esServidor ? (
                <>
                  Esta PC es el servidor
                  {panel.direccionesServidor.length > 0 &&
                    ` (${panel.direccionesServidor.join(', ')})`}{' '}
                </>
              ) : (
                <>{panel.servidor} </>
              )}
              <Tag color={error ? 'red' : 'green'}>{error ? 'Sin respuesta' : 'Disponible'}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Base de datos">PostgreSQL {panel.postgres}</Descriptions.Item>
            <Descriptions.Item label="PCs con contacto reciente">
              {error ? 'Sin confirmar' : pcs.filter((p) => p.conectada).length}
            </Descriptions.Item>
            <Descriptions.Item label="Última lectura">
              {fecha(panel.consultadoEn)}
            </Descriptions.Item>
          </Descriptions>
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
              scroll={{ x: 950 }}
              pagination={{ pageSize: 15, showSizeChanger: false }}
              locale={{ emptyText: 'No hay PCs que coincidan con la búsqueda' }}
              columns={[
                {
                  title: 'PC',
                  dataIndex: 'nombre',
                  render: (v: string, p) =>
                    p.id === panel?.estaPc ? (
                      <Space size={6} wrap>
                        {v}
                        <Tag color="blue">{panel.esServidor ? 'Servidor' : 'Esta PC'}</Tag>
                      </Space>
                    ) : (
                      v
                    )
                },
                { title: 'IP', dataIndex: 'ip' },
                {
                  title: 'Usuario',
                  dataIndex: 'usuario',
                  render: (v: string) => v || 'Sin sesión iniciada'
                },
                {
                  title: 'Rol',
                  dataIndex: 'rol',
                  render: (v: string) =>
                    v === 'admin' ? 'Administrador' : v === 'tecnico' ? 'Técnico' : '-'
                },
                { title: 'Versión', dataIndex: 'version' },
                {
                  title: 'Estado',
                  render: (_, p) => (
                    <Tag color={error ? 'default' : p.conectada ? 'green' : 'orange'}>
                      {error ? 'Sin confirmar' : p.conectada ? 'Conectada' : 'Sin contacto'}
                    </Tag>
                  )
                },
                { title: 'Último contacto', dataIndex: 'ultimoContacto', render: fecha }
              ]}
            />
          </>
        )}
      </Space>
    </Card>
  )
}
export default Conexiones
