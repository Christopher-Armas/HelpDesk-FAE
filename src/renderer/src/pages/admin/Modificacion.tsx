import { Alert, Button, Card, Descriptions, Divider, Form, Input, Select, Space, Tag } from 'antd'
import { SearchOutlined } from '@ant-design/icons'

// Solo la pantalla, con un ticket de ejemplo (datos inventados).
// Pendiente (semana 4): buscar el ticket en la base y guardar la corrección por IPC.
// Se corrige lo mal escrito; el estado no se cambia aquí y la base anota el cambio en el historial.

const EJEMPLO = {
  numero: '001',
  estado: 'PENDIENTE',
  fecha: '16/10/2026 09:15',
  solicitante: 'PÉREZ LÓPEZ JUAN (ejemplo)',
  grado: 'SARGENTO SEGUNDO',
  reparto: 'REPARTO DE EJEMPLO',
  telefono: '0991234567',
  categoria: 'Impresora',
  descripcion: 'La impresora del segundo piso no imprime desde esta mañana.',
  equipoTipo: 'Impresora',
  equipoMarcaModelo: 'HP LaserJet M404',
  equipoSerie: 'ABC123456'
}

// Mismas categorías que trae la base (tabla categorias)
const CATEGORIAS = ['Hardware', 'Software', 'Red/Internet', 'Impresora', 'Correo', 'Otro']

function Modificacion(): React.JSX.Element {
  return (
    <Card title="Modificación de ticket" style={{ maxWidth: 720, margin: '0 auto' }}>
      <Form layout="vertical">
        <Form.Item label="Número de ticket">
          <Space.Compact style={{ width: '100%', maxWidth: 320 }}>
            <Input defaultValue={EJEMPLO.numero} placeholder="Ej.: 001" inputMode="numeric" />
            <Button type="primary" icon={<SearchOutlined />}>
              Buscar
            </Button>
          </Space.Compact>
        </Form.Item>

        <Alert
          type="info"
          showIcon
          title="Datos de ejemplo"
          description="La búsqueda y el guardado se conectan a la base en la semana 4."
          style={{ marginBottom: 16 }}
        />

        {/* Datos del ticket que no se corrigen aquí */}
        <Descriptions bordered size="small" column={{ xs: 1, sm: 2 }}>
          <Descriptions.Item label="Ticket">N.º {EJEMPLO.numero}</Descriptions.Item>
          <Descriptions.Item label="Estado">
            <Tag color="gold">{EJEMPLO.estado}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Registrado">{EJEMPLO.fecha}</Descriptions.Item>
          <Descriptions.Item label="Grado">{EJEMPLO.grado}</Descriptions.Item>
          <Descriptions.Item label="Solicitante" span={2}>
            {EJEMPLO.solicitante}
          </Descriptions.Item>
          <Descriptions.Item label="Reparto" span={2}>
            {EJEMPLO.reparto}
          </Descriptions.Item>
        </Descriptions>

        <Divider titlePlacement="start">Datos que se pueden corregir</Divider>

        <Form.Item label="Teléfono de contacto" required>
          <Input defaultValue={EJEMPLO.telefono} maxLength={10} inputMode="numeric" />
        </Form.Item>
        <Form.Item label="Categoría" required>
          <Select
            defaultValue={EJEMPLO.categoria}
            options={CATEGORIAS.map((c) => ({ value: c, label: c }))}
          />
        </Form.Item>
        <Form.Item label="Descripción del problema" required>
          <Input.TextArea defaultValue={EJEMPLO.descripcion} autoSize={{ minRows: 3 }} />
        </Form.Item>

        <Divider titlePlacement="start">Equipo (opcional)</Divider>

        <Space wrap size="middle" style={{ width: '100%' }} align="start">
          <Form.Item label="Tipo" style={{ minWidth: 180 }}>
            <Input defaultValue={EJEMPLO.equipoTipo} placeholder="Ej.: Laptop" />
          </Form.Item>
          <Form.Item label="Marca y modelo" style={{ minWidth: 220 }}>
            <Input defaultValue={EJEMPLO.equipoMarcaModelo} placeholder="Ej.: Dell Latitude 5420" />
          </Form.Item>
          <Form.Item label="Serie o código de inventario" style={{ minWidth: 220 }}>
            <Input defaultValue={EJEMPLO.equipoSerie} />
          </Form.Item>
        </Space>

        <Alert
          type="warning"
          showIcon
          title="El estado del ticket no se cambia aquí"
          description="Para tomarlo, ponerlo en espera o solucionarlo, use Incidencias. Para darlo de baja, use Bajas. Cada corrección queda registrada en el historial del ticket."
          style={{ marginBottom: 16 }}
        />

        <Space>
          <Button type="primary">Guardar cambios</Button>
          <Button>Cancelar</Button>
        </Space>
      </Form>
    </Card>
  )
}

export default Modificacion
