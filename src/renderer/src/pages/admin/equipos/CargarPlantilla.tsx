import { useState } from 'react'
import {
  Alert,
  App as AntApp,
  Button,
  Card,
  Col,
  Popconfirm,
  Result,
  Row,
  Space,
  Steps,
  Table,
  Tag,
  Typography
} from 'antd'
import {
  CloudUploadOutlined,
  DownloadOutlined,
  FileExcelOutlined,
  WarningOutlined,
  DatabaseOutlined
} from '@ant-design/icons'
import { useNavigate } from 'react-router'
import type { VistaPreviaPlantilla } from '../../../../../shared/tipos'
import TituloWidget from '../../../components/TituloWidget'
import CifraWidget from '../../../components/CifraWidget'
import { limpiarError } from '../../../utils/formato'

// Cargar plantilla (panel de equipos, paso 3, 2026-11-16): reemplaza a "Cargar inventario", que
// trataba de entender cualquier Excel. Ahora el HelpDesk entrega su propia plantilla y solo acepta
// esa: 1) descargarla, 2) llenarla (cada reparto), 3) cargarla. Si una fila tiene un error, se dice
// cuál y qué corregir, y no se carga nada hasta que todas estén bien. Solo el administrador.

type Muestra = VistaPreviaPlantilla['muestra'][number]

function CargarPlantilla(): React.JSX.Element {
  const { message } = AntApp.useApp()
  const navegar = useNavigate()
  const [vista, setVista] = useState<VistaPreviaPlantilla | null>(null)
  const [cargados, setCargados] = useState<number | null>(null)
  const [ocupado, setOcupado] = useState<'descargar' | 'revisar' | 'cargar' | null>(null)
  const [error, setError] = useState('')

  async function descargar(): Promise<void> {
    setOcupado('descargar')
    setError('')
    try {
      const ruta = await window.api.descargarPlantillaEquipos()
      if (ruta) message.success(`Plantilla guardada en ${ruta}`)
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setOcupado(null)
    }
  }

  async function revisar(): Promise<void> {
    setOcupado('revisar')
    setError('')
    setCargados(null)
    try {
      const v = await window.api.revisarPlantillaEquipos()
      if (v) setVista(v)
    } catch (err) {
      setVista(null)
      setError(limpiarError(err))
    } finally {
      setOcupado(null)
    }
  }

  async function cargar(): Promise<void> {
    setOcupado('cargar')
    setError('')
    try {
      setCargados(await window.api.cargarPlantillaEquipos())
      setVista(null)
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setOcupado(null)
    }
  }

  const paso = cargados !== null ? 3 : vista ? 2 : 0
  const conErrores = !!vista && vista.totalErrores > 0

  const columnasMuestra = [
    { title: 'Fila', dataIndex: 'fila', width: 60 },
    { title: 'Código del bien', dataIndex: 'codigo', width: 140, render: (t: string) => t || '-' },
    { title: 'Serie', dataIndex: 'serial', width: 140, render: (t: string) => t || '-' },
    { title: 'Dispositivo', dataIndex: 'nombre', render: (t: string) => t || '-' },
    { title: 'Tipo', dataIndex: 'tipo', width: 110, render: (t: string) => t || '-' },
    { title: 'Reparto', dataIndex: 'reparto', width: 110 },
    { title: 'Custodio', dataIndex: 'custodio' }
  ]

  return (
    <Card
      title={<TituloWidget icono={<FileExcelOutlined />}>Cargar plantilla de equipos</TituloWidget>}
    >
      <Steps
        current={paso}
        style={{ marginBottom: 24 }}
        items={[
          { title: 'Descargar la plantilla' },
          { title: 'Llenarla en Excel' },
          { title: 'Revisar' },
          { title: 'Cargar' }
        ]}
      />
      <Card type="inner" size="small" className="recuadro" title="Cómo funciona">
        <Typography.Paragraph>
          El HelpDesk solo acepta <b>su propia plantilla</b>: columnas fijas, listas desplegables
          para tipo, propiedad, reparto, directoría y lugar, y una hoja con instrucciones. Cada
          reparto la llena con sus equipos y aquí se carga. Si una fila tiene un error, se dice cuál
          y qué corregir, y <b>no se carga nada</b> hasta que todas estén bien.
        </Typography.Paragraph>
        <Space wrap>
          <Button icon={<DownloadOutlined />} loading={ocupado === 'descargar'} onClick={descargar}>
            Descargar plantilla vacía
          </Button>
          <Button
            type="primary"
            icon={<CloudUploadOutlined />}
            loading={ocupado === 'revisar'}
            onClick={revisar}
          >
            Elegir la plantilla llenada
          </Button>
        </Space>
        {error && <Alert type="error" showIcon title={error} style={{ marginTop: 16 }} />}
      </Card>

      {cargados !== null && (
        <Result
          status="success"
          title={`Se ingresaron ${cargados} equipos.`}
          subTitle="Cada uno quedó con su movimiento de ingreso, que dice con qué archivo se cargó."
          extra={
            <Button type="primary" onClick={() => navegar('/panel-equipos')}>
              Ver en el Panel de equipos
            </Button>
          }
        />
      )}

      {vista && conErrores && (
        <Card
          type="inner"
          size="small"
          className="recuadro"
          title={
            <TituloWidget icono={<WarningOutlined />}>
              {`${vista.totalErrores} filas con errores en ${vista.archivo}`}
            </TituloWidget>
          }
        >
          <Alert
            type="error"
            showIcon
            style={{ marginBottom: 12 }}
            title="No se cargó nada. Corrija estas filas en el Excel, guárdelo y vuelva a elegirlo."
            description={
              vista.totalErrores > vista.errores.length
                ? `Se muestran las primeras ${vista.errores.length}.`
                : undefined
            }
          />
          <Table
            rowKey="fila"
            size="small"
            dataSource={vista.errores}
            pagination={{ pageSize: 50, showSizeChanger: false }}
            columns={[
              { title: 'Fila', dataIndex: 'fila', width: 70 },
              { title: 'Qué corregir', dataIndex: 'motivo' }
            ]}
          />
        </Card>
      )}

      {vista && !conErrores && (
        <Card
          type="inner"
          size="small"
          className="recuadro"
          title={
            <TituloWidget
              icono={<DatabaseOutlined />}
            >{`Listo para cargar: ${vista.archivo}`}</TituloWidget>
          }
          extra={
            <Popconfirm
              title={`¿Cargar ${vista.total} equipos?`}
              description="Se ingresan todos juntos; si uno falla, no se carga ninguno."
              okText="Cargar"
              cancelText="Cancelar"
              onConfirm={cargar}
            >
              <Button type="primary" loading={ocupado === 'cargar'}>
                {`Cargar ${vista.total} equipos`}
              </Button>
            </Popconfirm>
          }
        >
          <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
            <Col xs={12} md={6}>
              <CifraWidget
                titulo="Equipos para cargar"
                valor={vista.total}
                icono={<DatabaseOutlined />}
              />
            </Col>
            <Col xs={24} md={18}>
              <Typography.Text type="secondary">Por reparto: </Typography.Text>
              {vista.porReparto.map((r) => (
                <Tag key={r.reparto} style={{ marginBottom: 4 }}>
                  {r.reparto}: {r.equipos}
                </Tag>
              ))}
            </Col>
          </Row>
          <Table<Muestra>
            rowKey="fila"
            size="small"
            dataSource={vista.muestra}
            columns={columnasMuestra}
            pagination={{ pageSize: 20, showSizeChanger: false }}
            footer={
              vista.total > vista.muestra.length
                ? () => `Se muestran las primeras ${vista.muestra.length} filas.`
                : undefined
            }
          />
        </Card>
      )}
    </Card>
  )
}

export default CargarPlantilla
