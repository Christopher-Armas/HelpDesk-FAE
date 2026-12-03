import { memo, useMemo } from 'react'
import { Card, Col, Empty, Row } from 'antd'
import { PieChartOutlined } from '@ant-design/icons'
import GraficoPastel from '../../../components/GraficoPastel'
import type { TicketConsulta } from '../../../../../shared/tipos'

// Pasteles con el porcentaje de los tickets por categoria, por estado y por tecnico.
// Salen en Reporte personalizado y en el Informe del mes y del trimestre, con los
// mismos tickets que se ven en la pantalla.
// - Cada porcion lleva su porcentaje escrito y la leyenda dice que es, para no depender solo del
//   color. Al pasar el mouse se ve cuantos tickets son.
// - El color va con lo que representa (la categoria, el estado, el tecnico), no con su tamano: asi
//   no cambia al filtrar. Los colores se revisaron para que se distingan tambien con daltonismo.
// - "Sin categoria todavia" y "Sin tecnico asignado" van en violeta, al final.

// Colores en orden fijo (paleta revisada para daltonismo)
const COLORES = [
  '#2e95e8',
  '#f9bc28',
  '#fa4d2b',
  '#37a99b',
  '#9274c5',
  '#e88942',
  '#5aafce',
  '#d66c88'
]
const COLOR_SIN_GRUPO = '#9b6de3'

// Las categorias vigentes primero, en el orden de la lista (069); las antiguas van despues
const ORDEN_CATEGORIAS = [
  'Equipos de Cómputo',
  'Impresoras y Escáneres',
  'Red y Conectividad',
  'Software y Sistemas',
  'Otros'
]

// Cada estado con su color, en el orden de la vida del ticket
const COLOR_ESTADO: [string, string][] = [
  ['ESPERANDO ATENCIÓN', '#f9bc28'],
  ['SIENDO ATENDIDO', '#2e95e8'],
  ['EN ESPERA', '#e88942'],
  ['ARCHIVADO', '#9274c5'],
  ['SOLUCIONADO', '#37a99b'],
  ['NO SOLUCIONADO', '#fa4d2b'],
  ['ANULADO', '#d66c88']
]

interface Porcion {
  nombre: string
  valor: number
  color: string
}

// Cuenta los tickets por grupo y les pone color segun el orden fijo de los nombres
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
  // Primero los del orden fijo, despues los demas por nombre, y al final "Sin ..."
  const otros = [...cuenta.keys()]
    .filter((n) => n !== sinGrupo && !orden.includes(n))
    .sort((a, b) => a.localeCompare(b, 'es'))
  const todos = [...orden, ...otros]
  const porciones = todos
    .filter((n) => cuenta.has(n))
    .map((nombre) => ({
      nombre,
      valor: cuenta.get(nombre) as number,
      color: COLORES[todos.indexOf(nombre)] ?? COLOR_SIN_GRUPO
    }))
  return cuenta.has(sinGrupo)
    ? [
        ...porciones,
        { nombre: sinGrupo, valor: cuenta.get(sinGrupo) as number, color: COLOR_SIN_GRUPO }
      ]
    : porciones
}

function porEstado(lista: TicketConsulta[]): Porcion[] {
  return COLOR_ESTADO.map(([nombre, color]) => ({
    nombre,
    color,
    valor: lista.filter((t) => t.estado === nombre).length
  })).filter((p) => p.valor > 0)
}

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
      className="widget pastel-relieve"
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
        <GraficoPastel titulo={titulo} porciones={porciones} />
      )}
    </Card>
  )
}

function PastelesReporte({ tickets }: { tickets: TicketConsulta[] }): React.JSX.Element {
  const pasteles = useMemo(
    () => [
      {
        titulo: 'Tickets por categoría',
        porciones: contar(tickets, (t) => t.categoria, ORDEN_CATEGORIAS, 'Sin categoría todavía')
      },
      { titulo: 'Tickets por estado', porciones: porEstado(tickets) },
      {
        titulo: 'Tickets por técnico',
        porciones: contar(tickets, (t) => t.tecnico, [], 'Sin técnico asignado')
      }
    ],
    [tickets]
  )
  // Sin tickets: un solo aviso en vez de tres pasteles vacios iguales
  if (tickets.length === 0) {
    return (
      <Card className="widget" size="small">
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="Sin tickets para los porcentajes: cambie las fechas o los filtros."
        />
      </Card>
    )
  }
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

export default memo(PastelesReporte)
