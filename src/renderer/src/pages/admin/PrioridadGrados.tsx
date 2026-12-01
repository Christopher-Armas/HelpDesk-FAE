import { useCallback, useEffect, useState } from 'react'
import { Alert, App as AntApp, Card, Radio, Table, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { FlagOutlined } from '@ant-design/icons'
import TituloWidget from '../../components/TituloWidget'
import BotonRecargar from '../../components/BotonRecargar'
import { limpiarError } from '../../utils/formato'
import {
  NIVELES_PRIORIDAD,
  nombrePrioridad,
  type GradoPrioridad,
  type NivelPrioridad
} from '../../../../shared/tipos'
import '../../components/PrioridadTicket.css'

// Prioridad por grado (migracion 067, 2026-11-30, pedido de Christopher): al registrar un ticket,
// la prioridad sale sola del grado del solicitante. Aqui el administrador elige la de cada grado.
// El cambio vale para los tickets que se registren desde ahora; los anteriores conservan la suya.
function PrioridadGrados(): React.JSX.Element {
  const { message } = AntApp.useApp()
  const [grados, setGrados] = useState<GradoPrioridad[] | null>(null)
  const [error, setError] = useState('')
  // Grado que se esta guardando
  const [guardando, setGuardando] = useState<number | null>(null)

  const cargar = useCallback(() => {
    window.api
      .prioridadesDeGrados()
      .then((lista) => {
        setGrados(lista)
        setError('')
      })
      .catch((err) => setError(limpiarError(err)))
  }, [])

  useEffect(() => {
    void Promise.resolve().then(cargar)
  }, [cargar])

  async function cambiar(g: GradoPrioridad, nivel: NivelPrioridad): Promise<void> {
    setGuardando(g.id)
    try {
      await window.api.cambiarPrioridadGrado(g.id, nivel)
      setGrados((lista) => lista?.map((x) => (x.id === g.id ? { ...x, prioridad: nivel } : x)) ?? null)
      message.success(`${g.nombre}: prioridad ${nombrePrioridad(nivel)}`)
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setGuardando(null)
    }
  }

  const columnas: ColumnsType<GradoPrioridad> = [
    { title: 'Grado', dataIndex: 'nombre', width: 120, render: (n: string) => <b>{n}</b> },
    {
      title: 'Personas',
      dataIndex: 'personas',
      width: 110,
      align: 'right',
      render: (n: number) => <span style={{ fontVariantNumeric: 'tabular-nums' }}>{n}</span>
    },
    {
      title: 'Prioridad de sus tickets',
      key: 'prioridad',
      render: (_: unknown, g) => (
        <Radio.Group
          size="small"
          optionType="button"
          buttonStyle="solid"
          value={g.prioridad}
          disabled={guardando !== null}
          onChange={(e) => void cambiar(g, e.target.value as NivelPrioridad)}
          options={NIVELES_PRIORIDAD.map((n) => ({ value: n.nivel, label: n.nombre }))}
          className={`prioridad-niveles nivel-${g.prioridad}`}
        />
      )
    }
  ]

  const sinBase = grados !== null && grados.length === 0 && !error

  return (
    <Card
      title={
        <TituloWidget
          icono={<FlagOutlined />}
          ayuda="Elija la prioridad que tendrán los tickets de cada grado. Se aplica a los tickets que se registren desde ahora; los anteriores conservan la suya. En Altas y en Modificación se puede cambiar la de un ticket."
        >
          Prioridad por grado
        </TituloWidget>
      }
      extra={<BotonRecargar onClick={cargar} cargando={grados === null && !error} />}
      style={{ maxWidth: 760, margin: '0 auto' }}
    >
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
      {sinBase ? (
        <Typography.Paragraph type="secondary">
          La base de datos todavía no tiene las prioridades. Pida que se aplique la actualización
          067 en el servidor.
        </Typography.Paragraph>
      ) : (
        <>
          <Typography.Paragraph type="secondary" style={{ marginBottom: 12 }}>
            El cambio se guarda al elegir. Vale para los tickets nuevos.
          </Typography.Paragraph>
          <Table<GradoPrioridad>
            rowKey="id"
            size="small"
            loading={grados === null && !error}
            dataSource={grados ?? []}
            columns={columnas}
            pagination={false}
          />
        </>
      )}
    </Card>
  )
}

export default PrioridadGrados
