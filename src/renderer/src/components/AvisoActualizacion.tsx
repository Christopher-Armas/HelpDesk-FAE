import { useEffect, useState } from 'react'
import { Alert, Button, Modal, Progress, Typography } from 'antd'
import { CloudDownloadOutlined } from '@ant-design/icons'
import { limpiarError } from '../utils/formato'
import type { ActualizacionDisponible, ProgresoActualizacion } from '../../../shared/versiones'

// Aviso de versión nueva (2026-11-19, migración 047): al abrir el HelpDesk y cada 30 minutos se
// pregunta si hay una versión más nueva publicada. La persona elige "Actualizar ahora" o "Más
// tarde" (así nadie pierde un ticket a medias); si TICs la marcó obligatoria, solo "Actualizar
// ahora". Al actualizar: se baja, se revisa que llegó entera y firmada, y el HelpDesk se cierra y
// se vuelve a abrir solo con la versión nueva.

const CADA = 30 * 60 * 1000
const ETAPA: Record<ProgresoActualizacion['etapa'], string> = {
  bajando: 'Bajando la actualización',
  revisando: 'Revisando que llegó entera y firmada',
  instalando:
    'Instalando: si Windows pide permiso, pulse "Sí". El HelpDesk se cerrará y se volverá a abrir solo',
  subiendo: 'Subiendo'
}

function AvisoActualizacion(): React.JSX.Element | null {
  const [nueva, setNueva] = useState<ActualizacionDisponible | null>(null)
  // "Más tarde": no se vuelve a preguntar por esa versión hasta abrir el HelpDesk otra vez
  const [postergada, setPostergada] = useState<string | null>(null)
  const [progreso, setProgreso] = useState<ProgresoActualizacion | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const mirar = (): void => {
      window.api
        .buscarActualizacion()
        .then(setNueva)
        .catch(() => {})
    }
    mirar()
    const reloj = setInterval(mirar, CADA)
    const quitar = window.api.alProgresoActualizacion(setProgreso)
    return () => {
      clearInterval(reloj)
      quitar()
    }
  }, [])

  if (!nueva || postergada === nueva.version) return null
  const trabajando = progreso !== null && !error

  async function actualizar(): Promise<void> {
    setError('')
    setProgreso({ etapa: 'bajando', porcentaje: 0 })
    try {
      await window.api.instalarActualizacion()
    } catch (err) {
      setError(limpiarError(err))
      setProgreso(null)
    }
  }

  return (
    <Modal
      open
      centered
      closable={false}
      maskClosable={false}
      keyboard={false}
      width={520}
      title={
        <span style={{ fontSize: 18 }}>
          <CloudDownloadOutlined style={{ marginRight: 8 }} />
          Hay una versión nueva del HelpDesk
        </span>
      }
      footer={
        trabajando
          ? null
          : [
              !nueva.obligatoria && (
                <Button key="luego" size="large" onClick={() => setPostergada(nueva.version)}>
                  Más tarde
                </Button>
              ),
              <Button key="ya" type="primary" size="large" onClick={actualizar}>
                Actualizar ahora
              </Button>
            ]
      }
    >
      <div style={{ fontSize: 15 }}>
        <p>
          Versión <b>{nueva.version}</b> (esta PC tiene la {nueva.actual}). Pesa {nueva.megas} MB y
          tarda unos minutos.
        </p>
        {nueva.notas && (
          <Typography.Paragraph
            style={{
              whiteSpace: 'pre-wrap',
              background: 'var(--ant-color-fill-tertiary)',
              padding: 12,
              borderRadius: 8
            }}
          >
            {nueva.notas}
          </Typography.Paragraph>
        )}
        {nueva.obligatoria && !trabajando && (
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 12 }}
            title="TICs la marcó como obligatoria: arregla algo importante."
          />
        )}
        {!trabajando && <p>Antes de actualizar, termine o guarde lo que esté registrando.</p>}
        {trabajando && progreso && (
          <>
            <p>{ETAPA[progreso.etapa]}...</p>
            <Progress percent={progreso.porcentaje} status="active" />
          </>
        )}
        {error && <Alert type="error" showIcon title={error} />}
      </div>
    </Modal>
  )
}

export default AvisoActualizacion
