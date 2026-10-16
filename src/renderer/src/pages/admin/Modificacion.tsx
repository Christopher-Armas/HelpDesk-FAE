import { useState } from 'react'
import { Button, Card, Descriptions, Divider, Form, Input, Space, Table, Tag } from 'antd'
import { ArrowLeftOutlined, SearchOutlined } from '@ant-design/icons'

// Solo la pantalla, con órdenes de trabajo de ejemplo (datos inventados).
// Sigue el orden de la hoja "Orden de trabajo" de TIC DIRACE.
// Se corrige solo el trabajo realizado por el técnico.
// Pendiente (semana 4): traer los tickets de la base y guardar la corrección por IPC.

interface TicketEjemplo {
  numero: string
  fecha: string
  hora: string
  cedula: string
  usuario: string
  direccion: string
  telefono: string
  estado: string
  requerimiento: string
  tecnico: string
  fechaInicio: string
  fechaCulminacion: string
  trabajoRealizado: string
}

const EJEMPLOS: TicketEjemplo[] = [
  {
    numero: '001',
    fecha: '16/10/2026',
    hora: '09:15',
    cedula: '1712345675',
    usuario: 'SGOS. PÉREZ LÓPEZ JUAN (ejemplo)',
    direccion: 'DIRECCIÓN DE EJEMPLO',
    telefono: '0991234567',
    estado: 'PENDIENTE',
    requerimiento: 'La impresora del segundo piso no imprime desde esta mañana.',
    tecnico: '',
    fechaInicio: '',
    fechaCulminacion: '',
    trabajoRealizado: ''
  },
  {
    numero: '002',
    fecha: '16/10/2026',
    hora: '09:40',
    cedula: '0912345675',
    usuario: 'CBOP. TORRES MENA ANA (ejemplo)',
    direccion: 'DIRECCIÓN DE EJEMPLO',
    telefono: '0987654321',
    estado: 'EN PROCESO',
    requerimiento: 'No hay internet en la oficina de personal.',
    tecnico: 'TÉCNICO DE EJEMPLO 1',
    fechaInicio: '16/10/2026 10:00',
    fechaCulminacion: '',
    trabajoRealizado: 'Se reinició el switch del piso.'
  },
  {
    numero: '003',
    fecha: '16/10/2026',
    hora: '10:05',
    cedula: '1712345675',
    usuario: 'SGOS. PÉREZ LÓPEZ JUAN (ejemplo)',
    direccion: 'DIRECCIÓN DE EJEMPLO',
    telefono: '0991234567',
    estado: 'EN ESPERA',
    requerimiento: 'La laptop no enciende.',
    tecnico: 'TÉCNICO DE EJEMPLO 2',
    fechaInicio: '16/10/2026 10:20',
    fechaCulminacion: '',
    trabajoRealizado: 'Se revisó la laptop: la batería está bien, el cargador está dañado.'
  },
  {
    numero: '004',
    fecha: '16/10/2026',
    hora: '10:30',
    cedula: '0100000009',
    usuario: 'TNTE. RAMOS VEGA LUIS (ejemplo)',
    direccion: 'DIRECCIÓN DE EJEMPLO',
    telefono: '022345678',
    estado: 'SOLUCIONADO',
    requerimiento: 'No puede entrar a su correo institucional.',
    tecnico: 'TÉCNICO DE EJEMPLO 1',
    fechaInicio: '16/10/2026 10:35',
    fechaCulminacion: '16/10/2026 10:50',
    trabajoRealizado: 'Se restableció la clave del correo y se probó el acceso.'
  }
]

// Color de la etiqueta de cada estado
const COLOR_ESTADO: Record<string, string> = {
  PENDIENTE: 'gold',
  'EN PROCESO': 'blue',
  'EN ESPERA': 'orange',
  ARCHIVADO: 'default',
  SOLUCIONADO: 'green',
  ANULADO: 'red'
}

// Lo que aún no tiene dato se muestra con un guion
const oGuion = (texto: string): string => texto || '-'

function Modificacion(): React.JSX.Element {
  const [cedula, setCedula] = useState('')
  // Cédula con la que se filtró la lista ('' = todos)
  const [filtro, setFiltro] = useState('')
  const [seleccionado, setSeleccionado] = useState<TicketEjemplo | null>(null)

  const tickets = filtro ? EJEMPLOS.filter((t) => t.cedula === filtro) : EJEMPLOS

  function verTodos(): void {
    setCedula('')
    setFiltro('')
  }

  // Paso 2: la orden de trabajo elegida, con lo del técnico para corregir
  if (seleccionado) {
    return (
      <Card
        title={`Orden de trabajo N.º ${seleccionado.numero} - Año 2026`}
        extra={
          <Button icon={<ArrowLeftOutlined />} onClick={() => setSeleccionado(null)}>
            Volver a la lista
          </Button>
        }
        style={{ maxWidth: 760, margin: '0 auto' }}
      >
        {/* key: al elegir otra orden, el formulario se llena de nuevo */}
        <Form layout="vertical" key={seleccionado.numero}>
          <Descriptions
            title="Identificación del usuario solicitante"
            bordered
            size="small"
            column={{ xs: 1, sm: 2 }}
            extra={<Tag color={COLOR_ESTADO[seleccionado.estado]}>{seleccionado.estado}</Tag>}
          >
            <Descriptions.Item label="Usuario" span={2}>
              {seleccionado.usuario}
            </Descriptions.Item>
            <Descriptions.Item label="Dirección / Dpto.">
              {seleccionado.direccion}
            </Descriptions.Item>
            <Descriptions.Item label="Teléfono">{seleccionado.telefono}</Descriptions.Item>
            <Descriptions.Item label="Fecha">{seleccionado.fecha}</Descriptions.Item>
            <Descriptions.Item label="Hora">{seleccionado.hora}</Descriptions.Item>
            <Descriptions.Item label="Requerimiento / Reporte de falla" span={2}>
              {seleccionado.requerimiento}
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
              {oGuion(seleccionado.tecnico)}
            </Descriptions.Item>
            <Descriptions.Item label="Fecha de inicio">
              {oGuion(seleccionado.fechaInicio)}
            </Descriptions.Item>
            <Descriptions.Item label="Fecha de culminación">
              {oGuion(seleccionado.fechaCulminacion)}
            </Descriptions.Item>
          </Descriptions>

          <Divider titlePlacement="start">Lo que se puede corregir</Divider>

          <Form.Item label="Trabajo realizado" required>
            <Input.TextArea
              defaultValue={seleccionado.trabajoRealizado}
              autoSize={{ minRows: 3 }}
              placeholder="Ej.: se cambió el tóner y se imprimió una página de prueba"
            />
          </Form.Item>

          <Space>
            <Button type="primary">Guardar cambios</Button>
            <Button onClick={() => setSeleccionado(null)}>Cancelar</Button>
          </Space>
        </Form>
      </Card>
    )
  }

  // Paso 1: lista de órdenes de trabajo con el buscador por cédula
  return (
    <Card title="Modificación de órdenes de trabajo">
      <Space wrap style={{ marginBottom: 16 }}>
        <Space.Compact>
          <Input
            value={cedula}
            onChange={(e) => setCedula(e.target.value.replace(/\D/g, ''))}
            onPressEnter={() => setFiltro(cedula)}
            placeholder="Cédula del solicitante"
            maxLength={10}
            inputMode="numeric"
            style={{ width: 220 }}
          />
          <Button type="primary" icon={<SearchOutlined />} onClick={() => setFiltro(cedula)}>
            Buscar
          </Button>
        </Space.Compact>
        {filtro && <Button onClick={verTodos}>Ver todos</Button>}
      </Space>

      <Table<TicketEjemplo>
        rowKey="numero"
        dataSource={tickets}
        pagination={false}
        size="middle"
        scroll={{ x: 'max-content' }}
        locale={{ emptyText: 'No hay órdenes de trabajo con esa cédula.' }}
        columns={[
          { title: 'N.º', dataIndex: 'numero' },
          { title: 'Fecha', dataIndex: 'fecha' },
          { title: 'Cédula', dataIndex: 'cedula' },
          { title: 'Usuario', dataIndex: 'usuario' },
          {
            title: 'Estado',
            dataIndex: 'estado',
            render: (estado: string) => <Tag color={COLOR_ESTADO[estado]}>{estado}</Tag>
          },
          {
            title: '',
            key: 'accion',
            render: (_, ticket) => (
              <Button type="link" onClick={() => setSeleccionado(ticket)}>
                Modificar
              </Button>
            )
          }
        ]}
      />
    </Card>
  )
}

export default Modificacion
