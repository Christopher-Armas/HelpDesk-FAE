import BotonConAyuda from '../../../components/BotonConAyuda'
// Reporte personalizado: la pantalla empieza por lo que se
// quiere sacar. Tres pasos en la misma hoja: 1 estados, 2 periodo (con categoria y tecnico
// opcionales), 3 descargar. Dice en vivo cuantos tickets lleva el archivo.
// Se probo con tarjetas de colores y con un
// formulario de etiquetas a la izquierda; no gustaron. De las referencias que mostro solo se tomo,
// sin cambiar la base: el boton "Limpiar" y la lista visible debajo, separada, con su titulo.
// Titulos simples (no en pregunta) y "Otro mes" para elegir un mes de la lista.
import { useState } from 'react'
import { Button, Card, Checkbox, DatePicker, Divider, Select, Space, Table, Typography } from 'antd'
import { FileExcelOutlined, FilePdfOutlined, FileTextOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import {
  ESTADOS_LISTA,
  TODOS,
  aplicar,
  lineaArchivo,
  opciones,
  queLleva,
  type Filtro,
  type PropsVista
} from './comun'
import RangoFechas from './RangoFechas'
import PastelesReporte from './PastelesReporte'
import TituloWidget from '../../../components/TituloWidget'

const paso: React.CSSProperties = {
  flex: '1 1 260px',
  padding: 16,
  borderRadius: 8,
  // Variables: en modo oscuro las cambia oscuro.css; en claro quedan estos colores
  border: '1px solid var(--borde-recuadro-claro, #e6edf6)',
  background: 'var(--fondo-recuadro-claro, #fafcff)'
}

// De donde salieron las fechas: un atajo, "Otro mes" o el calendario. Solo se marca ese.
type Origen = 'atajo' | 'mes' | 'calendario'

function VistaPasos(p: PropsVista): React.JSX.Element {
  const [estados, setEstados] = useState<number[]>([])
  const [categoria, setCategoria] = useState<string>()
  const [tecnico, setTecnico] = useState<string>()
  const [origen, setOrigen] = useState<Origen>('atajo')
  const filtro: Filtro = { estados, categoria, tecnico }
  const lista = aplicar(p.todos, filtro)
  // "Todas las fechas": el ultimo atajo, desde antes del primer ticket hasta hoy
  const ultimo = p.periodos[p.periodos.length - 1]
  const todasLasFechas =
    ultimo.label === 'Todas las fechas' && p.fechas[0].isSame(ultimo.value[0], 'day')
  const periodoTexto = todasLasFechas
    ? 'de todas las fechas'
    : `del ${p.fechas[0].format('DD/MM/YYYY')} al ${p.fechas[1].format('DD/MM/YYYY')}`

  // Limpiar: todos los estados, este mes, sin categoria ni tecnico. Activo solo si se cambio algo.
  const hayFiltros =
    estados.length > 0 ||
    !!categoria ||
    !!tecnico ||
    !p.fechas[0].isSame(p.periodos[0].value[0], 'day') ||
    !p.fechas[1].isSame(p.periodos[0].value[1], 'day')
  function limpiar(): void {
    setEstados([])
    setCategoria(undefined)
    setTecnico(undefined)
    setOrigen('atajo')
    p.setFechas(p.periodos[0].value)
  }

  return (
    <Card
      title={<TituloWidget icono={<FileTextOutlined />}>{p.titulo}</TituloWidget>}
      extra={
        <Button onClick={limpiar} disabled={!hayFiltros}>
          Limpiar filtros
        </Button>
      }
    >
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <div style={paso}>
          <Typography.Title level={5}>1. Estados</Typography.Title>

          <Checkbox
            checked={estados.length === 0}
            onChange={() => setEstados([])}
            style={{ marginBottom: 8, fontWeight: 600 }}
          >
            Todos ({aplicar(p.todos, { estados: [], categoria, tecnico }).length})
          </Checkbox>

          <Checkbox.Group
            value={estados}
            onChange={(v) => setEstados(v as number[])}
            style={{ display: 'grid', gap: 6 }}
            options={ESTADOS_LISTA.map((e) => ({
              value: e.id,
              label: `${e.nombre} (${aplicar(p.todos, { estados: [e.id], categoria, tecnico }).length})`
            }))}
          />
        </div>
        <div style={paso}>
          <Typography.Title level={5}>2. Periodo</Typography.Title>
          <Space wrap size={6} style={{ marginBottom: 10 }}>
            {p.periodos.map((per) => {
              const igual =
                origen === 'atajo' &&
                p.fechas[0].isSame(per.value[0], 'day') &&
                p.fechas[1].isSame(per.value[1], 'day')
              return (
                <Button
                  key={per.label}
                  type={igual ? 'primary' : 'default'}
                  shape="round"
                  onClick={() => {
                    setOrigen('atajo')
                    p.setFechas(per.value)
                  }}
                >
                  {per.label}
                </Button>
              )
            })}
          </Space>
          <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            <DatePicker
              picker="month"
              placeholder="Otro mes"
              value={origen === 'mes' ? p.fechas[0] : null}
              onChange={(mes) => {
                if (!mes) return
                setOrigen('mes')
                p.setFechas([mes.startOf('month'), mes.endOf('month')])
              }}
              disabledDate={(mes) => mes.isAfter(dayjs(), 'month')}
              format="MMMM YYYY"
              allowClear={false}
              style={{ width: 160 }}
            />

            <RangoFechas
              value={p.fechas}
              onChange={(fechas) => {
                setOrigen('calendario')
                p.setFechas(fechas)
              }}
              activo={origen === 'calendario'}
              style={{ flex: 1, minWidth: 0 }}
            />
          </div>
          <Typography.Text type="secondary">Filtros opcionales</Typography.Text>
          <Space direction="vertical" style={{ width: '100%', marginTop: 6 }}>
            <Select
              value={categoria ?? TODOS}
              onChange={(v) => setCategoria(v === TODOS ? undefined : v)}
              options={opciones(
                p.todos.map((t) => t.categoria),
                'Sin categoría todavía',
                'Categoría: todas'
              )}
              style={{ width: '100%' }}
            />

            <Select
              value={tecnico ?? TODOS}
              onChange={(v) => setTecnico(v === TODOS ? undefined : v)}
              options={opciones(
                p.todos.map((t) => t.tecnico),
                'Sin técnico asignado',
                'Técnico: todos'
              )}
              showSearch
              style={{ width: '100%' }}
            />
          </Space>
        </div>
        <div style={paso}>
          <Typography.Title level={5}>3. Descargar</Typography.Title>
          <p style={{ margin: '0 0 12px' }}>
            Se van a exportar <b>{lista.length} tickets</b>: {queLleva(filtro)}, {periodoTexto}.
          </p>
          <Space direction="vertical" style={{ width: '100%' }}>
            <BotonConAyuda
              ayuda={
                'Guarda en Excel los tickets del período y los filtros elegidos. El archivo puede abrirse para revisar o trabajar con la lista.'
              }
              block
              size="large"
              icon={<FileExcelOutlined />}
              disabled={lista.length === 0 || p.guardando !== null}
              loading={p.guardando === 'excel'}
              onClick={() => p.exportar('excel', lista, lineaArchivo(p, filtro))}
            >
              Exportar Excel
            </BotonConAyuda>
            <BotonConAyuda
              ayuda={
                'Guarda un documento PDF con los tickets del período y los filtros elegidos, para revisarlo o imprimirlo.'
              }
              block
              size="large"
              type="primary"
              icon={<FilePdfOutlined />}
              disabled={lista.length === 0 || p.guardando !== null}
              loading={p.guardando === 'pdf'}
              onClick={() => p.exportar('pdf', lista, lineaArchivo(p, filtro))}
            >
              Exportar PDF
            </BotonConAyuda>
          </Space>
        </div>
      </div>

      {/* Pasteles con los porcentajes de los tickets del reporte */}
      <Divider titlePlacement="start">Porcentajes</Divider>
      <PastelesReporte tickets={lista} />

      {/* De las referencias: la lista visible debajo, separada y con su titulo */}
      <Divider titlePlacement="start">Tickets del reporte ({lista.length})</Divider>
      <Table
        rowKey="id"
        size="middle"
        loading={p.cargando}
        dataSource={lista}
        columns={p.columnas}
        pagination={{ pageSize: 15, hideOnSinglePage: true }}
        tableLayout="fixed"
        scroll={{ x: 1180 }}
        locale={{ emptyText: 'No hay tickets con lo que eligió.' }}
      />
    </Card>
  )
}

export default VistaPasos
