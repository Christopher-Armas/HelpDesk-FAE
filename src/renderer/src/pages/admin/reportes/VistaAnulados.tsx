import AyudaControl from '../../../components/AyudaControl'
import BotonConAyuda from '../../../components/BotonConAyuda'
// Tickets anulados (Consulta de incidencias), 2026-11-02: es solo un reporte. Lista los tickets
// ANULADOS del periodo con su motivo, con filtros y exportar a Excel o PDF. No anula, no reactiva
// ni cambia nada: anular se hace en Bajas.
import { useState } from 'react'
import { Card, Dropdown, Input, Segmented, Select, Space, Table } from 'antd'
import { DownloadOutlined, StopOutlined } from '@ant-design/icons'
import { ESTADOS } from '../../../../../shared/tipos'
import { TODOS, aplicar, lineaArchivo, opciones, type Filtro, type PropsVista } from './comun'
import RangoFechas from './RangoFechas'
import TituloWidget from '../../../components/TituloWidget'

const OSCURO = '#051b38'
const OTRO = 'Otro periodo'

function VistaAnulados(p: PropsVista): React.JSX.Element {
  const [mas, setMas] = useState(false)
  const [otro, setOtro] = useState(false)
  const [categoria, setCategoria] = useState<string>()
  const [tecnico, setTecnico] = useState<string>()
  // Busca una palabra en el motivo de la anulacion ("duplicado", "error"...)
  const [motivo, setMotivo] = useState('')

  const filtro: Filtro = { estados: [ESTADOS.ANULADO], categoria, tecnico }
  const anulados = aplicar(p.todos, { estados: [ESTADOS.ANULADO] })
  const buscado = motivo.trim().toLowerCase()
  const lista = aplicar(p.todos, filtro).filter(
    (t) => !buscado || (t.motivoAnulacion ?? '').toLowerCase().includes(buscado)
  )
  const periodoActual =
    p.periodos.find(
      (per) => p.fechas[0].isSame(per.value[0], 'day') && p.fechas[1].isSame(per.value[1], 'day')
    )?.label ?? OTRO
  const todasLasFechas = periodoActual === 'Todas las fechas'
  const linea = [lineaArchivo(p, filtro), buscado && `Motivo contiene: ${motivo.trim()}`]
    .filter(Boolean)
    .join(' · ')

  return (
    <Card
      title={
        <TituloWidget
          icono={<StopOutlined />}
          ayuda="Los tickets que se anularon en Bajas, con su motivo. Aquí solo se consultan y se exportan: no se cambia ningún ticket."
        >
          {p.titulo}
        </TituloWidget>
      }
    >
      <Space wrap style={{ marginBottom: 10 }}>
        <Segmented
          value={otro ? OTRO : periodoActual}
          options={[...p.periodos.map((per) => per.label), OTRO]}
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
          <RangoFechas value={p.fechas} onChange={p.setFechas} />
        )}
        <BotonConAyuda
          ayuda="Muestra u oculta filtros adicionales. Los filtros elegidos siguen aplicándose mientras estén activos."
          type="link"
          onClick={() => setMas(!mas)}
          style={{ color: OSCURO }}
        >
          {mas ? 'Menos filtros' : 'Más filtros'}
          {!mas && (categoria || tecnico || buscado) ? ' (activos)' : ''}
        </BotonConAyuda>
      </Space>
      {mas && (
        <Space wrap style={{ marginBottom: 10 }}>
          <Input
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Buscar en el motivo"
            allowClear
            style={{ width: 220 }}
          />

          <Select
            value={categoria ?? TODOS}
            onChange={(v) => setCategoria(v === TODOS ? undefined : v)}
            options={opciones(
              anulados.map((t) => t.categoria),
              'Sin categoría',
              'Categoría: todas'
            )}
            style={{ width: 200 }}
          />

          <Select
            value={tecnico ?? TODOS}
            onChange={(v) => setTecnico(v === TODOS ? undefined : v)}
            options={opciones(
              anulados.map((t) => t.tecnico),
              'Sin técnico asignado',
              'Técnico: todos'
            )}
            showSearch
            style={{ width: 240 }}
          />
        </Space>
      )}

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
          <b>{lista.length}</b> {lista.length === 1 ? 'ticket anulado' : 'tickets anulados'} ·{' '}
          {todasLasFechas
            ? 'de todas las fechas'
            : `del ${p.fechas[0].format('DD/MM/YYYY')} al ${p.fechas[1].format('DD/MM/YYYY')}`}
        </span>
        <Dropdown
          menu={{
            items: [
              {
                key: 'excel',
                label: (
                  <AyudaControl ayuda="Guarda la lista filtrada de tickets anulados y sus motivos en un archivo de Excel.">
                    <span>Excel</span>
                  </AyudaControl>
                )
              },
              {
                key: 'pdf',
                label: (
                  <AyudaControl ayuda="Guarda la lista filtrada de tickets anulados y sus motivos en un documento PDF para imprimir.">
                    <span>PDF</span>
                  </AyudaControl>
                )
              }
            ],
            onClick: ({ key }) => p.exportar(key as 'excel' | 'pdf', lista, linea)
          }}
          disabled={lista.length === 0 || p.guardando !== null}
        >
          <BotonConAyuda
            ayuda={
              'Abre las opciones Excel y PDF para guardar la lista de tickets anulados y sus motivos, según los filtros elegidos.'
            }
            type="primary"
            icon={<DownloadOutlined />}
            loading={p.guardando !== null}
          >
            Exportar ({lista.length} anulados)
          </BotonConAyuda>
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
        locale={{ emptyText: 'No hay tickets anulados en ese periodo.' }}
      />
    </Card>
  )
}

export default VistaAnulados
