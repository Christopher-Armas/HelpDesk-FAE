import { useCallback, useEffect, useState } from 'react'
import { Alert, App, Button, Input, Modal, Table, Tag, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { CargaAnterior, RevisionDeshacer } from '../../../../../shared/pases'
import { fechaHora, limpiarError } from '../../../utils/formato'

// Las cargas ya aplicadas, con "Deshacer" (074): quita los equipos que esa carga agrego y devuelve
// los datos de los que cambio. Antes de hacerlo muestra cuantos son y cuales no se tocan.
function CargasAnteriores(): React.JSX.Element | null {
  const { message } = App.useApp()
  const [cargas, setCargas] = useState<CargaAnterior[] | null>(null)
  const [elegida, setElegida] = useState<CargaAnterior | null>(null)
  const [revision, setRevision] = useState<RevisionDeshacer | null>(null)
  const [motivo, setMotivo] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const traer = useCallback(
    (): Promise<void> =>
      window.api
        .cargasAnteriores()
        .then(setCargas)
        .catch((err) => setError(limpiarError(err))),
    []
  )
  useEffect(() => {
    void traer()
  }, [traer])

  async function abrir(c: CargaAnterior): Promise<void> {
    setError('')
    setMotivo('')
    try {
      setRevision(await window.api.revisarDeshacerCarga(c.id))
      setElegida(c)
    } catch (err) {
      setError(limpiarError(err))
    }
  }

  async function deshacer(): Promise<void> {
    if (!elegida || !motivo.trim()) return
    setGuardando(true)
    setError('')
    try {
      const r = await window.api.deshacerCarga(elegida.id, motivo)
      message.success(
        `Carga deshecha. Quitados: ${r.quitados}. Con sus datos anteriores: ${r.devueltos}. Sin tocar: ${r.conservados}.`,
        8
      )
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setGuardando(false)
      setElegida(null)
      void traer()
    }
  }

  const columnas: ColumnsType<CargaAnterior> = [
    { title: 'Fecha', dataIndex: 'aplicadaEn', width: 140, render: (f: string) => fechaHora(f) },
    { title: 'Reparto', dataIndex: 'reparto', width: 130 },
    { title: 'Archivo', dataIndex: 'archivo' },
    { title: 'Nuevos', dataIndex: 'nuevos', width: 80 },
    { title: 'Actualizados', dataIndex: 'actualizados', width: 110 },
    { title: 'Por', dataIndex: 'administrador', width: 120 },
    {
      title: 'Opciones',
      key: 'opciones',
      width: 190,
      render: (_, c) =>
        c.deshechaEn ? (
          <>
            <Tag>Deshecha</Tag>
            <div>
              {c.deshechaPor}: {c.deshechaMotivo}
            </div>
          </>
        ) : c.sePuede ? (
          <Button size="small" danger onClick={() => void abrir(c)}>
            Deshacer esta carga
          </Button>
        ) : (
          <Typography.Text type="secondary">Anterior a esta opción</Typography.Text>
        )
    }
  ]

  const nada = !!revision && revision.quitar + revision.devolver === 0
  if (!error && !cargas?.length) return null
  return (
    <div style={{ marginTop: 24 }}>
      <Typography.Title level={5}>Cargas anteriores</Typography.Title>
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 12 }} />}
      <Table<CargaAnterior>
        rowKey="id"
        size="small"
        columns={columnas}
        dataSource={cargas ?? []}
        scroll={{ x: 900 }}
        pagination={{ pageSize: 5, hideOnSinglePage: true }}
      />
      <Modal
        open={!!elegida}
        title={`Deshacer la carga de ${elegida?.reparto ?? ''}`}
        okText="Deshacer esta carga"
        cancelText="Volver"
        maskClosable={false}
        okButtonProps={{ danger: true, disabled: nada || !motivo.trim(), loading: guardando }}
        onOk={deshacer}
        onCancel={() => setElegida(null)}
      >
        <Typography.Paragraph>Archivo: {elegida?.archivo}</Typography.Paragraph>
        {revision && (
          <ul>
            <li>Equipos que agregó y se quitan: {revision.quitar}</li>
            <li>Equipos que cambió y vuelven a sus datos anteriores: {revision.devolver}</li>
            <li>Equipos que no se tocan: {revision.conservar.length}</li>
          </ul>
        )}
        {!!revision?.conservar.length && (
          <div style={{ maxHeight: 160, overflow: 'auto', marginBottom: 16 }}>
            {revision.conservar.map((c, i) => (
              <div key={i}>
                {c.equipo}: {c.motivo}
              </div>
            ))}
          </div>
        )}
        {nada ? (
          <Typography.Paragraph>No queda nada que deshacer en esta carga.</Typography.Paragraph>
        ) : (
          <Input.TextArea
            aria-label="Motivo para deshacer la carga"
            placeholder="Motivo"
            rows={2}
            maxLength={300}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          />
        )}
      </Modal>
    </div>
  )
}

export default CargasAnteriores
