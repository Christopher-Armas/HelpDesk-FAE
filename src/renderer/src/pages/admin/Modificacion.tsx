import { useState } from 'react'
import {
  Button,
  Descriptions,
  Divider,
  Drawer,
  Form,
  Input,
  Space,
  Table,
  Tag,
  Typography
} from 'antd'
import { colorEstado } from '../../utils/formato'

// Solo la pantalla, con órdenes de trabajo de ejemplo (datos inventados).
// Sigue el orden de la hoja "Orden de trabajo" de TIC DIRACE.
// Se corrige solo el trabajo realizado por el técnico.
// Mismo estilo que Atención de incidencias: título, lista y la orden se abre en un panel a la derecha.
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

  return (
    <>
      <Typography.Title level={3}>Modificación de órdenes de trabajo</Typography.Title>

      {/* Buscador por cédula */}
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
          <Button type="primary" onClick={() => setFiltro(cedula)}>
            Buscar
          </Button>
        </Space.Compact>
        {filtro && <Button onClick={verTodos}>Ver todos</Button>}
      </Space>

      <Table<TicketEjemplo>
        rowKey="numero"
        size="middle"
        dataSource={tickets}
        pagination={{ pageSize: 15, hideOnSinglePage: true }}
        locale={{ emptyText: 'No hay órdenes de trabajo con esa cédula.' }}
        onRow={(t) => ({ onClick: () => setSeleccionado(t), style: { cursor: 'pointer' } })}
        columns={[
          { title: 'N.º', dataIndex: 'numero', width: 70, render: (n: string) => <b>{n}</b> },
          {
            title: 'Fecha',
            width: 160,
            render: (_, t) => `${t.fecha} ${t.hora}`
          },
          { title: 'Cédula', dataIndex: 'cedula', width: 120 },
          { title: 'Usuario', dataIndex: 'usuario' },
          { title: 'Problema', dataIndex: 'requerimiento', ellipsis: true },
          {
            title: 'Estado',
            dataIndex: 'estado',
            width: 130,
            render: (estado: string) => <Tag color={colorEstado(estado)}>{estado}</Tag>
          }
        ]}
      />

      {/* La orden de trabajo se abre en un panel a la derecha, como en Atención */}
      {seleccionado && (
        <Drawer
          open
          size="large"
          onClose={() => setSeleccionado(null)}
          title={
            <Space>
              <span>Orden de trabajo N.º {seleccionado.numero} - Año 2026</span>
              <Tag color={colorEstado(seleccionado.estado)}>{seleccionado.estado}</Tag>
            </Space>
          }
          extra={<Button type="primary">Guardar cambios</Button>}
        >
          {/* key: al elegir otra orden, el formulario se llena de nuevo */}
          <Form layout="vertical" key={seleccionado.numero}>
            <Descriptions
              title="Identificación del usuario solicitante"
              bordered
              size="small"
              column={1}
            >
              <Descriptions.Item label="Usuario">{seleccionado.usuario}</Descriptions.Item>
              <Descriptions.Item label="Dirección / Dpto.">
                {seleccionado.direccion}
              </Descriptions.Item>
              <Descriptions.Item label="Teléfono">{seleccionado.telefono}</Descriptions.Item>
              <Descriptions.Item label="Fecha y hora">
                {seleccionado.fecha} {seleccionado.hora}
              </Descriptions.Item>
              <Descriptions.Item label="Requerimiento / Reporte de falla">
                {seleccionado.requerimiento}
              </Descriptions.Item>
            </Descriptions>

            <Descriptions
              title="Mantenimiento TIC DIRACE"
              bordered
              size="small"
              column={1}
              style={{ marginTop: 24 }}
            >
              <Descriptions.Item label="Técnico designado">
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
          </Form>
        </Drawer>
      )}
    </>
  )
}

export default Modificacion
