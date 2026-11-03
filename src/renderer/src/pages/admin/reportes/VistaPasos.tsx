// Reportes personalizados (elegida por Christopher, 2026-11-02): la pantalla empieza por lo que se
// quiere sacar. Tres pasos en la misma hoja: 1 qué estados (y si hace falta categoría y técnico),
// 2 qué periodo, 3 descargar. Dice en vivo cuántos tickets lleva el archivo; la lista queda abajo,
// plegada, por si se quiere revisar antes.
import { useState } from 'react'
import { Button, Card, Checkbox, Collapse, Select, Space, Table, Typography } from 'antd'
import { FileExcelOutlined, FilePdfOutlined } from '@ant-design/icons'
import {
  ESTADOS_LISTA,
  aplicar,
  lineaArchivo,
  opciones,
  queLleva,
  type Filtro,
  type PropsVista
} from './comun'
import RangoFechas from './RangoFechas'

const paso: React.CSSProperties = {
  flex: '1 1 260px',
  padding: 16,
  borderRadius: 14,
  border: '1px solid #e6edf6',
  background: '#fafcff'
}

function VistaPasos(p: PropsVista): React.JSX.Element {
  const [estados, setEstados] = useState<number[]>([])
  const [categoria, setCategoria] = useState<string>()
  const [tecnico, setTecnico] = useState<string>()
  const filtro: Filtro = { estados, categoria, tecnico }
  const lista = aplicar(p.todos, filtro)
  // "Todas las fechas": el último atajo, desde antes del primer ticket hasta hoy
  const ultimo = p.periodos[p.periodos.length - 1]
  const todasLasFechas =
    ultimo.label === 'Todas las fechas' && p.fechas[0].isSame(ultimo.value[0], 'day')

  return (
    <Card title={p.titulo}>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 16 }}>
        <div style={paso}>
          <Typography.Title level={5}>1. ¿Qué estados?</Typography.Title>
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
          <Typography.Title level={5}>2. ¿De qué periodo?</Typography.Title>
          <Space wrap size={6} style={{ marginBottom: 10 }}>
            {p.periodos.map((per) => {
              const igual =
                p.fechas[0].isSame(per.value[0], 'day') && p.fechas[1].isSame(per.value[1], 'day')
              return (
                <Button
                  key={per.label}
                  type={igual ? 'primary' : 'default'}
                  shape="round"
                  onClick={() => p.setFechas(per.value)}
                >
                  {per.label}
                </Button>
              )
            })}
          </Space>
          <RangoFechas
            value={p.fechas}
            onChange={p.setFechas}
            style={{ width: '100%', marginBottom: 14 }}
          />
          {/* Lo que tenía Reportes personalizados antes: categoría y técnico, opcionales */}
          <Typography.Text type="secondary">
            Si hace falta, solo una categoría o un técnico:
          </Typography.Text>
          <Space direction="vertical" style={{ width: '100%', marginTop: 6 }}>
            <Select
              value={categoria}
              onChange={setCategoria}
              options={opciones(p.todos.map((t) => t.categoria))}
              placeholder="Categoría: todas"
              allowClear
              style={{ width: '100%' }}
            />
            <Select
              value={tecnico}
              onChange={setTecnico}
              options={opciones(p.todos.map((t) => t.tecnico))}
              placeholder="Técnico: todos"
              allowClear
              showSearch
              style={{ width: '100%' }}
            />
          </Space>
        </div>
        <div style={paso}>
          <Typography.Title level={5}>3. Descargar</Typography.Title>
          <p style={{ margin: '0 0 12px' }}>
            Se van a exportar <b>{lista.length} tickets</b>: {queLleva(filtro)},{' '}
            {todasLasFechas
              ? 'de todas las fechas'
              : `del ${p.fechas[0].format('DD/MM/YYYY')} al ${p.fechas[1].format('DD/MM/YYYY')}`}
            .
          </p>
          <Space direction="vertical" style={{ width: '100%' }}>
            <Button
              block
              size="large"
              icon={<FileExcelOutlined />}
              disabled={lista.length === 0 || p.guardando !== null}
              loading={p.guardando === 'excel'}
              onClick={() => p.exportar('excel', lista, lineaArchivo(p, filtro))}
            >
              Descargar Excel
            </Button>
            <Button
              block
              size="large"
              type="primary"
              icon={<FilePdfOutlined />}
              disabled={lista.length === 0 || p.guardando !== null}
              loading={p.guardando === 'pdf'}
              onClick={() => p.exportar('pdf', lista, lineaArchivo(p, filtro))}
            >
              Descargar PDF
            </Button>
          </Space>
        </div>
      </div>
      <Collapse
        items={[
          {
            key: 'lista',
            label: `Ver los ${lista.length} tickets antes de descargar`,
            children: (
              <Table
                rowKey="id"
                size="middle"
                loading={p.cargando}
                dataSource={lista}
                columns={p.columnas}
                pagination={{ pageSize: 15, hideOnSinglePage: true }}
                tableLayout="fixed"
                scroll={{ x: 1180 }}
              />
            )
          }
        ]}
      />
    </Card>
  )
}

export default VistaPasos
