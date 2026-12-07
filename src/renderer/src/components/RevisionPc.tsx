import { useState } from 'react'
import { Alert, App as AntApp, Button, Card, Spin, Typography } from 'antd'
import {
  CheckCircleFilled,
  CloseCircleFilled,
  ExclamationCircleFilled,
  ReloadOutlined,
  SafetyOutlined
} from '@ant-design/icons'
import TituloWidget from './TituloWidget'
import { limpiarError } from '../utils/formato'
import type { EstadoRevision, PuntoRevision, Revision } from '../../../shared/revisionRespaldo'

// Revision de esta PC (Backup y restauracion, 2026-11-18): antes de usar los botones, dice en
// palabras simples que falta en esta PC y como se arregla. Primero lo que impide usarlos (rojo),
// despues lo que conviene arreglar (amarillo); lo que esta bien se ve con "Ver todo lo revisado".

const ICONO: Record<EstadoRevision, React.JSX.Element> = {
  ok: <CheckCircleFilled style={{ color: '#52c41a' }} />,
  aviso: <ExclamationCircleFilled style={{ color: '#faad14' }} />,
  error: <CloseCircleFilled style={{ color: '#ff4d4f' }} />
}

// Boton para programar el respaldo automatico sin comandos
function BotonProgramar({ alTerminar }: { alTerminar: () => void }): React.JSX.Element {
  const { modal } = AntApp.useApp()
  const [programando, setProgramando] = useState(false)

  async function programar(): Promise<void> {
    setProgramando(true)
    try {
      await window.api.programarRespaldo()
      modal.success({
        title: 'Respaldo automático programado',
        content:
          'Se sacará solo todos los días. Deje esta PC encendida y con la sesión de Windows iniciada; puede estar bloqueada.'
      })
      alTerminar()
    } catch (err) {
      modal.error({ title: 'No se programó', content: limpiarError(err) })
    } finally {
      setProgramando(false)
    }
  }

  return (
    <Button style={{ marginTop: 8 }} loading={programando} onClick={programar}>
      Programar ahora
    </Button>
  )
}

function Punto({
  p,
  alProgramar
}: {
  p: PuntoRevision
  alProgramar?: () => void
}): React.JSX.Element {
  return (
    <div style={{ display: 'flex', gap: 10, padding: '8px 0', fontSize: 15 }}>
      <span style={{ fontSize: 18, lineHeight: '22px' }}>{ICONO[p.estado]}</span>
      <div>
        <Typography.Text strong style={{ fontSize: 15 }}>
          {p.titulo}
        </Typography.Text>
        {p.detalle && (
          <div>
            <Typography.Text type="secondary">{p.detalle}</Typography.Text>
          </div>
        )}
        {p.arreglo && <div style={{ marginTop: 2 }}>{p.arreglo}</div>}
        {p.sePuedeProgramar && alProgramar && <BotonProgramar alTerminar={alProgramar} />}
      </div>
    </div>
  )
}

interface Props {
  enServidor: boolean
  revision: Revision | null
  revisando: boolean
  error: string
  onRevisar: () => void
}

function RevisionPc({
  enServidor,
  revision,
  revisando,
  error,
  onRevisar
}: Props): React.JSX.Element {
  const [verTodo, setVerTodo] = useState(false)
  const errores = revision?.puntos.filter((p) => p.estado === 'error') ?? []
  const avisos = revision?.puntos.filter((p) => p.estado === 'aviso') ?? []

  return (
    <Card
      title={<TituloWidget icono={<SafetyOutlined />}>Revisión de esta PC</TituloWidget>}
      extra={
        <Button icon={<ReloadOutlined />} onClick={onRevisar} loading={revisando}>
          Volver a revisar
        </Button>
      }
    >
      {revisando && !revision && (
        <div style={{ padding: 16, fontSize: 15 }}>
          <Spin style={{ marginRight: 12 }} />
          Revisando que esta PC tenga todo lo necesario (unos segundos)...
        </div>
      )}
      {error && <Alert type="error" showIcon title={error} />}
      {revision && (
        <>
          {errores.length === 0 && avisos.length === 0 && (
            <Alert
              type="success"
              showIcon
              title="Todo listo: esta PC tiene lo necesario para el backup y la restauración."
            />
          )}
          {errores.length > 0 && (
            <Alert
              type="error"
              showIcon
              style={{ marginBottom: 12 }}
              title="Falta algo para que funcione. Arréglelo así:"
              description={errores.map((p) => (
                <Punto key={p.clave} p={p} />
              ))}
            />
          )}
          {avisos.length > 0 && (
            <Alert
              type="warning"
              showIcon
              title={
                errores.length ? 'Además, conviene revisar:' : 'Funciona, pero conviene revisar:'
              }
              description={avisos.map((p) => (
                <Punto key={p.clave} p={p} alProgramar={enServidor ? onRevisar : undefined} />
              ))}
            />
          )}
          <Button
            type="link"
            style={{ paddingLeft: 0, marginTop: 8 }}
            onClick={() => setVerTodo(!verTodo)}
          >
            {verTodo ? 'Ocultar lo revisado' : `Ver todo lo revisado (${revision.puntos.length})`}
          </Button>
          {verTodo && revision.puntos.map((p) => <Punto key={p.clave} p={p} />)}
        </>
      )}
    </Card>
  )
}

export default RevisionPc
