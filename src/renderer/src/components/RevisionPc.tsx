import { useState } from 'react'
import { Button, Alert, Card, Spin, Typography } from 'antd'
import {
  CheckCircleFilled,
  CloseCircleFilled,
  ExclamationCircleFilled,
  ReloadOutlined,
  SafetyOutlined
} from '@ant-design/icons'
import TituloWidget from './TituloWidget'
import type { EstadoRevision, PuntoRevision, Revision } from '../../../shared/revisionRespaldo'

// Revision de esta PC (Backup y restauracion, 2026-11-18): antes de usar los botones, dice en
// palabras simples que falta en esta PC y como se arregla. Primero lo que impide usarlos (rojo),
// despues lo que conviene arreglar (amarillo); lo que esta bien se ve con "Ver todo lo revisado".

const ICONO: Record<EstadoRevision, React.JSX.Element> = {
  ok: <CheckCircleFilled style={{ color: '#52c41a' }} />,
  aviso: <ExclamationCircleFilled style={{ color: '#faad14' }} />,
  error: <CloseCircleFilled style={{ color: '#ff4d4f' }} />
}

function Punto({ p }: { p: PuntoRevision }): React.JSX.Element {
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
      </div>
    </div>
  )
}

interface Props {
  revision: Revision | null
  revisando: boolean
  error: string
  onRevisar: () => void
}

function RevisionPc({ revision, revisando, error, onRevisar }: Props): React.JSX.Element {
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
                <Punto key={p.clave} p={p} />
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
