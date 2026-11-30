import { useEffect, useState } from 'react'
import { Alert, App as AntApp, Button, Card, Input, Popconfirm, Space, Typography } from 'antd'
import { DeleteOutlined, EditOutlined, IdcardOutlined, SaveOutlined } from '@ant-design/icons'
import TituloWidget from '../../components/TituloWidget'
import { limpiarError } from '../../utils/formato'
import { revisarCedula } from '../../utils/cedula'
import { FIRMAS_VACIAS } from '../../utils/firmas'
import type { FirmasOrden as Firmas } from '../../../../shared/tipos'

// Firmas de la orden de trabajo (059 y 060): el grado y nombre y la C.I. del supervisor y del jefe
// de departamento salen impresos bajo su linea de firma en todas las ordenes. Cambian cada varios
// meses: se escriben una vez aqui. En la hoja se pueden cambiar solo para una impresion (lo de
// Rosa, 2026-11-25). "Quitar" deja el recuadro para firmar a mano.

type Quien = 'supervisor' | 'jefe'
const TITULO: Record<Quien, string> = {
  supervisor: 'Firma del supervisor',
  jefe: 'Firma del jefe de departamento'
}

function FirmasOrden(): React.JSX.Element {
  const { message } = AntApp.useApp()
  const [guardadas, setGuardadas] = useState<Firmas | null>(null)
  const [texto, setTexto] = useState<Firmas>(FIRMAS_VACIAS)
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

  async function guardar(quien: Quien, nombre: string, cedula: string): Promise<void> {
    setGuardando(quien)
    try {
      const f = await window.api.guardarFirmaOrden(quien, nombre, cedula)
      setGuardadas(f)
      setTexto((t) => ({ ...t, [quien]: f[quien], [`${quien}Ci`]: f[`${quien}Ci`] }))
      message.success(f[quien] ? 'Guardado: saldrá en las órdenes de trabajo' : 'Quitado')
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setGuardando(null)
    }
  }

  const tarjeta = (quien: Quien): React.JSX.Element => {
    const ci: 'supervisorCi' | 'jefeCi' = `${quien}Ci`
    const actual = guardadas?.[quien] ?? ''
    const actualCi = guardadas?.[ci] ?? ''
    const nombre = texto[quien].trim().toUpperCase()
    const cedula = texto[ci].trim()
    const revision = cedula ? revisarCedula(cedula) : null
    const motivoCedula = revision && !revision.valida ? revision.motivo : ''
    const cedulaMal = Boolean(motivoCedula)
    const cambiado = nombre !== actual || cedula !== actualCi
    const listo = cambiado && Boolean(nombre) && !cedulaMal
    return (
      <Card size="small" title={TITULO[quien]} key={quien}>
        <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>
          {actual ? (
            <>
              En las órdenes sale: <b>{actual}</b>
              {actualCi && <> · C.I.: {actualCi}</>}
            </>
          ) : (
            'Sin nombre: en las órdenes queda la línea para firmar y escribir a mano.'
          )}
        </Typography.Paragraph>
        <Space direction="vertical" size={8} style={{ width: '100%' }}>
          <Input
            prefix={<EditOutlined />}
            placeholder="Grado y nombre. Ej.: TCRN. PÉREZ LÓPEZ JUAN"
            value={texto[quien]}
            maxLength={150}
            onChange={(e) => setTexto((t) => ({ ...t, [quien]: e.target.value }))}
            onPressEnter={() => listo && guardar(quien, nombre, cedula)}
          />
          <Input
            prefix={<IdcardOutlined />}
            placeholder="Cédula (10 números)"
            value={texto[ci]}
            maxLength={10}
            inputMode="numeric"
            status={cedulaMal ? 'error' : undefined}
            onChange={(e) =>
              setTexto((t) => ({ ...t, [ci]: e.target.value.replace(/\D/g, '').slice(0, 10) }))
            }
            onPressEnter={() => listo && guardar(quien, nombre, cedula)}
            style={{ maxWidth: 260 }}
          />
          {cedulaMal && (
            <Typography.Text type="danger" style={{ fontSize: 12 }}>
              {motivoCedula}
            </Typography.Text>
          )}
          <div className="pie-formulario">
            <Popconfirm
              title={`¿Quitar el nombre y la cédula de la ${TITULO[quien].toLowerCase()}?`}
              okText="Quitar"
              cancelText="Volver"
              onConfirm={() => guardar(quien, '', '')}
              disabled={!actual}
            >
              <Button danger icon={<DeleteOutlined />} disabled={!actual}>
                Quitar
              </Button>
            </Popconfirm>
            <Button
              type="primary"
              icon={<SaveOutlined />}
              disabled={!listo}
              loading={guardando === quien}
              onClick={() => guardar(quien, nombre, cedula)}
            >
              Guardar
            </Button>
          </div>
        </Space>
      </Card>
    )
  }

  return (
    <Card
      title={<TituloWidget icono={<EditOutlined />}>Firmas de la orden de trabajo</TituloWidget>}
    >
      <Typography.Paragraph>
        El nombre y la cédula que se escriben aquí salen impresos bajo la línea de firma en todas
        las órdenes de trabajo. Cuando cambie el supervisor o el jefe, se escribe el nuevo y se
        guarda. Al imprimir una orden, se pueden cambiar sobre la hoja solo para esa vez.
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
