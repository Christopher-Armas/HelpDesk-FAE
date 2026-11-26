import { useEffect, useState } from 'react'
import { Alert, App as AntApp, Button, Card, Input, Popconfirm, Space, Typography } from 'antd'
import { DeleteOutlined, EditOutlined, SaveOutlined } from '@ant-design/icons'
import TituloWidget from '../../components/TituloWidget'
import { limpiarError } from '../../utils/formato'
import type { FirmasOrden as Firmas } from '../../../../shared/tipos'

// Firmas de la orden de trabajo (059): el grado y nombre del supervisor y del jefe de departamento
// salen impresos bajo su linea de firma en todas las ordenes. Cambian cada varios meses: se
// escriben una vez aqui. "Quitar" deja el recuadro para escribir a mano.

type Quien = 'supervisor' | 'jefe'
const TITULO: Record<Quien, string> = {
  supervisor: 'Firma del supervisor',
  jefe: 'Firma del jefe de departamento'
}

function FirmasOrden(): React.JSX.Element {
  const { message } = AntApp.useApp()
  const [guardadas, setGuardadas] = useState<Firmas | null>(null)
  const [texto, setTexto] = useState<Firmas>({ supervisor: '', jefe: '' })
  const [guardando, setGuardando] = useState<Quien | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    window.api
      .firmasOrden()
      .then((f) => {
        setGuardadas(f)
        setTexto(f)
      })
      .catch((err) => setError(limpiarError(err)))
  }, [])

  async function guardar(quien: Quien, nombre: string): Promise<void> {
    setGuardando(quien)
    try {
      const f = await window.api.guardarFirmaOrden(quien, nombre)
      setGuardadas(f)
      setTexto((t) => ({ ...t, [quien]: f[quien] }))
      message.success(f[quien] ? 'Guardado: saldrá en las órdenes de trabajo' : 'Quitado')
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setGuardando(null)
    }
  }

  const tarjeta = (quien: Quien): React.JSX.Element => {
    const actual = guardadas?.[quien] ?? ''
    const cambiado = texto[quien].trim().toUpperCase() !== actual
    return (
      <Card size="small" title={TITULO[quien]} key={quien}>
        <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>
          {actual ? (
            <>
              En las órdenes sale: <b>{actual}</b>
            </>
          ) : (
            'Sin nombre: en las órdenes queda la línea para firmar y escribir a mano.'
          )}
        </Typography.Paragraph>
        <Space.Compact style={{ width: '100%' }}>
          <Input
            prefix={<EditOutlined />}
            placeholder="Grado y nombre. Ej.: TCRN. PÉREZ LÓPEZ JUAN"
            value={texto[quien]}
            maxLength={150}
            onChange={(e) => setTexto((t) => ({ ...t, [quien]: e.target.value }))}
            onPressEnter={() => cambiado && texto[quien].trim() && guardar(quien, texto[quien])}
          />
          <Button
            type="primary"
            icon={<SaveOutlined />}
            disabled={!cambiado || !texto[quien].trim()}
            loading={guardando === quien}
            onClick={() => guardar(quien, texto[quien])}
          >
            Guardar
          </Button>
          <Popconfirm
            title={`¿Quitar el nombre de la ${TITULO[quien].toLowerCase()}?`}
            okText="Quitar"
            cancelText="Volver"
            onConfirm={() => guardar(quien, '')}
            disabled={!actual}
          >
            <Button danger icon={<DeleteOutlined />} disabled={!actual}>
              Quitar
            </Button>
          </Popconfirm>
        </Space.Compact>
      </Card>
    )
  }

  return (
    <Card
      title={<TituloWidget icono={<EditOutlined />}>Firmas de la orden de trabajo</TituloWidget>}
    >
      <Typography.Paragraph>
        El nombre que se escribe aquí sale impreso bajo la línea de firma en todas las órdenes de
        trabajo. Cuando cambie el supervisor o el jefe, se escribe el nuevo y se guarda.
      </Typography.Paragraph>
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 12 }} />}
      <Space direction="vertical" size={16} style={{ width: '100%', maxWidth: 640 }}>
        {tarjeta('supervisor')}
        {tarjeta('jefe')}
      </Space>
    </Card>
  )
}

export default FirmasOrden
