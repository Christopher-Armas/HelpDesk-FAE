import { Card, Col, Empty, Row } from 'antd'
import { PieChartOutlined } from '@ant-design/icons'
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import type { TicketConsulta } from '../../../../../shared/tipos'

// Pasteles con el porcentaje de los tickets por categoría, por estado y por técnico (pedido de Rosa,
// 2026-11-09). Salen en Reporte personalizado y en el Informe del mes y del trimestre, con los
// mismos tickets que se ven en la pantalla.
// - Cada porción lleva su porcentaje escrito y la leyenda dice qué es, para no depender solo del
//   color. Al pasar el mouse se ve cuántos tickets son.
// - El color va con lo que representa (la categoría, el estado, el técnico), no con su tamaño: así
//   no cambia al filtrar. Los colores se revisaron para que se distingan también con daltonismo.
// - "Sin categoría todavía" y "Sin técnico asignado" van en gris, al final.

// Colores en orden fijo (paleta revisada para daltonismo)
const COLORES = [
  '#2a78d6',
  '#eb6834',
  '#1baf7a',
  '#eda100',
  '#e87ba4',
  '#008300',
  '#6250d6',
  '#e34948'
]
const GRIS = '#9a9a96'

// Las categorías vigentes primero, en el orden de la lista (038)
const ORDEN_CATEGORIAS = ['Red', 'Soporte y Mantenimiento', 'Electrónica', 'Módems']

// Cada estado con su color, en el orden de la vida del ticket
const COLOR_ESTADO: [string, string][] = [
  ['ESPERANDO ATENCIÓN', '#eda100'],
  ['SIENDO ATENDIDO', '#2a78d6'],
  ['EN ESPERA', '#eb6834'],
  ['ARCHIVADO', '#6250d6'],
  ['SOLUCIONADO', '#008300'],
  ['NO SOLUCIONADO', '#1baf7a'],
  ['ANULADO', '#e34948']
]

interface Porcion {
  nombre: string
  valor: number
  color: string
}

// Cuenta los tickets por grupo y les pone color según el orden fijo de los nombres
function contar(
  lista: TicketConsulta[],
  grupo: (t: TicketConsulta) => string | null,
  orden: string[],
  sinGrupo: string
): Porcion[] {
  const cuenta = new Map<string, number>()
  for (const t of lista) {
    const nombre = grupo(t) ?? sinGrupo
    cuenta.set(nombre, (cuenta.get(nombre) ?? 0) + 1)
  }
  // Primero los del orden fijo, después los demás por nombre, y al final "Sin ..."
  const otros = [...cuenta.keys()]
    .filter((n) => n !== sinGrupo && !orden.includes(n))
    .sort((a, b) => a.localeCompare(b, 'es'))
  const todos = [...orden, ...otros]
  const porciones = todos
    .filter((n) => cuenta.has(n))
    .map((nombre) => ({
      nombre,
      valor: cuenta.get(nombre) as number,
      color: COLORES[todos.indexOf(nombre)] ?? GRIS
    }))
  return cuenta.has(sinGrupo)
    ? [...porciones, { nombre: sinGrupo, valor: cuenta.get(sinGrupo) as number, color: GRIS }]
    : porciones
}

function porEstado(lista: TicketConsulta[]): Porcion[] {
  return COLOR_ESTADO.map(([nombre, color]) => ({
    nombre,
    color,
    valor: lista.filter((t) => t.estado === nombre).length
  })).filter((p) => p.valor > 0)
}

const porcentaje = (valor: number, total: number): string =>
  `${Math.round((valor / total) * 1000) / 10}%`

function Pastel({
  titulo,
  porciones
}: {
  titulo: string
  porciones: Porcion[]
}): React.JSX.Element {
  const total = porciones.reduce((suma, p) => suma + p.valor, 0)
  return (
    <Card
      size="small"
      className="widget"
      title={
        <span className="widget-titulo">
          <span className="widget-icono">
            <PieChartOutlined />
          </span>
          {titulo}
        </span>
      }
    >
      {total === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Sin tickets" />
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <PieChart>
            <Pie
              data={porciones}
              dataKey="valor"
              nameKey="nombre"
              outerRadius={90}
              startAngle={90}
              endAngle={-270}
              // Una línea blanca separa las porciones
              stroke="#ffffff"
              strokeWidth={2}
              labelLine={false}
              // El porcentaje dentro de la porción; en las muy chicas se ve en la leyenda y al pasar el mouse
              label={({ value, cx, cy, midAngle, innerRadius, outerRadius }) => {
                if ((value as number) / total < 0.06) return null
                const radio =
                  (innerRadius as number) +
                  ((outerRadius as number) - (innerRadius as number)) * 0.6
                const angulo = (-(midAngle as number) * Math.PI) / 180
                return (
                  <text
                    x={(cx as number) + radio * Math.cos(angulo)}
                    y={(cy as number) + radio * Math.sin(angulo)}
                    fill="#ffffff"
                    fontSize={13}
                    fontWeight={600}
                    textAnchor="middle"
                    dominantBaseline="central"
                  >
                    {porcentaje(value as number, total)}
                  </text>
                )
              }}
              isAnimationActive={false}
            >
              {porciones.map((p) => (
                <Cell key={p.nombre} fill={p.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(valor, nombre) => [
                `${valor} ${valor === 1 ? 'ticket' : 'tickets'} (${porcentaje(valor as number, total)})`,
                nombre
              ]}
            />
            <Legend
              // En el mismo orden que las porciones (si no, la ordena por nombre)
              itemSorter={null}
              formatter={(nombre, entrada) => {
                const valor = (entrada.payload as unknown as Porcion | undefined)?.valor ?? 0
                return (
                  <span style={{ color: 'rgba(0,0,0,0.88)' }}>
                    {nombre}: {porcentaje(valor, total)}
                  </span>
                )
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      )}
    </Card>
  )
}

function PastelesReporte({ tickets }: { tickets: TicketConsulta[] }): React.JSX.Element {
  const pasteles = [
    {
      titulo: 'Tickets por categoría',
      porciones: contar(tickets, (t) => t.categoria, ORDEN_CATEGORIAS, 'Sin categoría todavía')
    },
    { titulo: 'Tickets por estado', porciones: porEstado(tickets) },
    {
      titulo: 'Tickets por técnico',
      porciones: contar(tickets, (t) => t.tecnico, [], 'Sin técnico asignado')
    }
  ]
  return (
    <Row gutter={[16, 16]}>
      {pasteles.map((p) => (
        <Col key={p.titulo} xs={24} lg={8}>
          <Pastel titulo={p.titulo} porciones={p.porciones} />
        </Col>
      ))}
    </Row>
  )
}

export default PastelesReporte
