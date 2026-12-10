import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Alert, Card, Select } from 'antd'
import { PieChartOutlined } from '@ant-design/icons'
import type { ItemEscalafon } from '../../../../../../shared/tipos'
import type { FiltroComponente, PaginaParque } from '../../../../../../shared/parqueInformatico'
import TituloWidget from '../../../../components/TituloWidget'
import { limpiarError } from '../../../../utils/formato'
import ResumenParque from './ResumenParque'
import DetalleComponente from './DetalleComponente'

// Parque informatico (2026-12-10): los componentes de los equipos en uso, en su propia pantalla
// (antes estaba arriba de Control de equipos). Se puede ver de todos los repartos o de uno.
function ParqueInformatico(): React.JSX.Element {
  const navegar = useNavigate()
  const [repartos, setRepartos] = useState<ItemEscalafon[]>([])
  const [repartoId, setRepartoId] = useState<number | null>(null)
  const [parque, setParque] = useState<PaginaParque | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [detalle, setDetalle] = useState<FiltroComponente | null>(null)

  useEffect(() => {
    let vigente = true
    window.api
      .listarRepartos()
      .then((l) => vigente && setRepartos(l))
      .catch(() => undefined)
    return () => {
      vigente = false
    }
  }, [])

  useEffect(() => {
    let vigente = true
    void Promise.resolve().then(() => {
      if (!vigente) return
      setCargando(true)
      setError('')
      return window.api
        .paginaParque({ texto: '', situacion: null, repartoId, componente: null, pagina: 1 })
        .then((p) => vigente && setParque(p))
        .catch((err) => vigente && setError(limpiarError(err)))
        .finally(() => vigente && setCargando(false))
    })
    return () => {
      vigente = false
    }
  }, [repartoId])

  return (
    <Card
      title={<TituloWidget icono={<PieChartOutlined />}>Parque informático</TituloWidget>}
      extra={
        <Select<number>
          aria-label="Reparto de los equipos"
          allowClear
          showSearch
          optionFilterProp="label"
          placeholder="Todos los repartos"
          style={{ width: 240 }}
          value={repartoId ?? undefined}
          options={repartos.map((r) => ({ value: r.id, label: r.nombre }))}
          onChange={(id) => setRepartoId(id ?? null)}
        />
      }
    >
      {error && <Alert type="error" showIcon style={{ marginBottom: 16 }} title={error} />}
      <ResumenParque
        grupos={parque?.grupos ?? []}
        total={parque?.totalConsulta ?? 0}
        cargando={cargando}
        seleccionado={detalle}
        alFiltrar={setDetalle}
      />
      {detalle && (
        <DetalleComponente
          filtro={detalle}
          texto=""
          situacion={null}
          repartoId={repartoId}
          alCerrar={() => setDetalle(null)}
          // La ficha del equipo se abre en Control de equipos
          alVer={(e) => void navegar('/panel-equipos', { state: { abrirId: e.id } })}
        />
      )}
    </Card>
  )
}

export default ParqueInformatico
