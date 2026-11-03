// Reporte por mes y por trimestre (elegida por Christopher, 2026-11-02): arriba los
// estados como botones con su cantidad, cada uno con el color de su estado, sutil (el elegido, relleno
// de su tono); debajo el periodo y "Más filtros" (categoría y técnico), que se abre ahí mismo.
// Exportar dice lo que lleva el archivo.
import { useState } from 'react'
import { Button, Card, DatePicker, Dropdown, Segmented, Select, Space, Table } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import {
  ESTADOS_LISTA,
  aplicar,
  lineaArchivo,
  opciones,
  queLleva,
  type Filtro,
  type PropsVista
} from './comun'
import { rangoTrimestre } from '../../../utils/fechas'

const OSCURO = '#051b38'

// Colores de cada estado en sus botones, los mismos de las etiquetas de la app (colorEstado):
// fondo claro, borde y letra (pedido de Christopher, 2026-11-02)
const TONOS: Record<string, { fondo: string; borde: string; letra: string }> = {
  TODOS: { fondo: '#f0f5ff', borde: '#adc6ff', letra: OSCURO },
  PENDIENTE: { fondo: '#fffbe6', borde: '#ffe58f', letra: '#ad6800' },
  'EN PROCESO': { fondo: '#e6f4ff', borde: '#91caff', letra: '#0958d9' },
  'EN ESPERA': { fondo: '#fff7e6', borde: '#ffd591', letra: '#d46b08' },
  ARCHIVADO: { fondo: '#fafafa', borde: '#d9d9d9', letra: 'rgba(0,0,0,0.75)' },
  SOLUCIONADO: { fondo: '#f6ffed', borde: '#b7eb8f', letra: '#389e0d' },
  ANULADO: { fondo: '#fff1f0', borde: '#ffa39e', letra: '#cf1322' },
  'NO SOLUCIONADO': { fondo: '#fff2e8', borde: '#ffbb96', letra: '#d4380d' }
}

// El reporte por mes solo deja elegir meses enteros; el trimestral, solo trimestres enteros.
// Sin rangos sueltos: si no, la opción del menú pierde su sentido (pedido de Christopher, 2026-11-02)
function VistaEstados({
  unidad,
  ...p
}: PropsVista & { unidad: 'mes' | 'trimestre' }): React.JSX.Element {
  const [estado, setEstado] = useState<number | null>(null)
  const [mas, setMas] = useState(false)
  const [otro, setOtro] = useState(false)
  const [categoria, setCategoria] = useState<string>()
  const [tecnico, setTecnico] = useState<string>()

  const filtro: Filtro = { estados: estado === null ? [] : [estado], categoria, tecnico }
  const lista = aplicar(p.todos, filtro)
  const conteo = (id: number | null): number =>
    aplicar(p.todos, { estados: id === null ? [] : [id], categoria, tecnico }).length
  const nombreEstado =
    estado === null ? 'tickets' : ESTADOS_LISTA.find((e) => e.id === estado)?.nombre
  // Atajos de la unidad: Este mes y Mes anterior, o Este trimestre y Trimestre anterior
  // (Reportes.tsx los pasa en este orden: Este mes, Mes anterior, Este trimestre, Trimestre anterior)
  const atajos = unidad === 'mes' ? p.periodos.slice(0, 2) : p.periodos.slice(2, 4)
  const OTRO = unidad === 'mes' ? 'Otro mes' : 'Otro trimestre'
  const periodoActual =
    atajos.find(
      (per) => p.fechas[0].isSame(per.value[0], 'day') && p.fechas[1].isSame(per.value[1], 'day')
    )?.label ?? OTRO

  return (
    <Card title={p.titulo}>
      {/* Estados: un toque y listo, sin colores */}
      <Space wrap size={8} style={{ marginBottom: 14 }}>
        {[{ id: null as number | null, nombre: 'TODOS' }, ...ESTADOS_LISTA].map((e) => {
          const elegido = estado === e.id
          const tono = TONOS[e.nombre]
          return (
            <Button
              key={e.nombre}
              shape="round"
              size="middle"
              onClick={() => setEstado(e.id)}
              // Sutil: fondo blanco, borde suave y letra del color del estado; el elegido se rellena
              // con su tono claro y va en negrita
              style={{
                background: elegido ? tono.fondo : '#fff',
                borderColor: tono.borde,
                borderWidth: 1,
                color: tono.letra,
                fontWeight: elegido ? 600 : 400,
                fontSize: 13,
                boxShadow: 'none'
              }}
            >
              {e.nombre}
              <span style={{ marginLeft: 6, opacity: 0.75 }}>{conteo(e.id)}</span>
            </Button>
          )
        })}
      </Space>

      {/* Filtros del B: periodo con botones cortos y "Mas filtros" ahi mismo */}
      <Space wrap style={{ marginBottom: 10 }}>
        <Segmented
          value={otro ? OTRO : periodoActual}
          options={[...atajos.map((per) => per.label), OTRO]}
          onChange={(v) => {
            if (v === OTRO) {
              setOtro(true)
              return
            }
            setOtro(false)
            const per = p.periodos.find((x) => x.label === v)
            if (per) p.setFechas(per.value)
          }}
        />
        {(otro || periodoActual === OTRO) && (
          <DatePicker
            picker={unidad === 'mes' ? 'month' : 'quarter'}
            value={p.fechas[0]}
            format={unidad === 'mes' ? 'MMMM YYYY' : '[T]Q YYYY'}
            allowClear={false}
            onChange={(v) =>
              v &&
              p.setFechas(
                unidad === 'mes' ? [v.startOf('month'), v.endOf('month')] : rangoTrimestre(v)
              )
            }
          />
        )}
        <Button type="link" onClick={() => setMas(!mas)} style={{ color: OSCURO }}>
          {mas ? 'Menos filtros' : 'Más filtros'}
          {!mas && (categoria || tecnico) ? ' (activos)' : ''}
        </Button>
      </Space>
      {mas && (
        <Space wrap style={{ marginBottom: 10 }}>
          <Select
            value={categoria}
            onChange={setCategoria}
            options={opciones(p.todos.map((t) => t.categoria))}
            placeholder="Categoría: todas"
            allowClear
            style={{ width: 200 }}
          />
          <Select
            value={tecnico}
            onChange={setTecnico}
            options={opciones(p.todos.map((t) => t.tecnico))}
            placeholder="Técnico: todos"
            allowClear
            showSearch
            style={{ width: 240 }}
          />
        </Space>
      )}

      {/* Lo que se ve, en una frase, y el unico boton azul: Exportar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          padding: '12px 0',
          borderTop: '1px solid #f0f0f0',
          marginBottom: 8
        }}
      >
        <span>
          <b>{lista.length}</b> {lista.length === 1 ? 'ticket' : 'tickets'} · {queLleva(filtro)} ·
          del {p.fechas[0].format('DD/MM/YYYY')} al {p.fechas[1].format('DD/MM/YYYY')}
        </span>
        <Dropdown
          menu={{
            items: [
              { key: 'excel', label: 'Excel' },
              { key: 'pdf', label: 'PDF' }
            ],
            onClick: ({ key }) => p.exportar(key as 'excel' | 'pdf', lista, lineaArchivo(p, filtro))
          }}
          disabled={lista.length === 0 || p.guardando !== null}
        >
          <Button type="primary" icon={<DownloadOutlined />} loading={p.guardando !== null}>
            Exportar {lista.length} {nombreEstado}
          </Button>
        </Dropdown>
      </div>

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
    </Card>
  )
}

export default VistaEstados
