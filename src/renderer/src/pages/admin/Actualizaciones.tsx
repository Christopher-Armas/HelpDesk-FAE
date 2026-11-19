import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  App as AntApp,
  Button,
  Card,
  Checkbox,
  Descriptions,
  Input,
  Progress,
  Steps,
  Table,
  Tag,
  Typography
} from 'antd'
import { CloudUploadOutlined, FileOutlined, KeyOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import TituloWidget from '../../components/TituloWidget'
import { limpiarError } from '../../utils/formato'
import type {
  EstadoActualizaciones,
  ProgresoActualizacion,
  VersionPublicada
} from '../../../../shared/versiones'

// Actualizaciones del programa (Actualizar la base, solo administrador; 2026-11-19, migración 047):
// publicar una versión nueva para que todas las PCs se actualicen por la base de datos. Se elige el
// instalador que armó TICs (helpdesk-ti-X.Y.Z-setup.exe), la clave de firma y su frase; se sube en
// partes y cada PC avisa "Hay una versión nueva".

type Instalador = { ruta: string; version: string; megas: number }

function Actualizaciones(): React.JSX.Element {
  const { message } = AntApp.useApp()
  const [estado, setEstado] = useState<EstadoActualizaciones | null>(null)
  const [instalador, setInstalador] = useState<Instalador | null>(null)
  const [clave, setClave] = useState<string | null>(null)
  const [frase, setFrase] = useState('')
  const [obligatoria, setObligatoria] = useState(false)
  const [notas, setNotas] = useState('')
  const [progreso, setProgreso] = useState<ProgresoActualizacion | null>(null)
  const [error, setError] = useState('')

  const pedir = useCallback(() => {
    window.api
      .estadoActualizaciones()
      .then(setEstado)
      .catch((err) => setError(limpiarError(err)))
  }, [])
  useEffect(pedir, [pedir])
  useEffect(() => window.api.alProgresoActualizacion(setProgreso), [])

  const subiendo = progreso !== null
  const listo = Boolean(instalador && clave && frase && estado?.claveFirma)

  async function elegirInstalador(): Promise<void> {
    setError('')
    try {
      const r = await window.api.elegirInstalador()
      if (r) setInstalador(r)
    } catch (err) {
      setError(limpiarError(err))
    }
  }

  async function elegirClave(): Promise<void> {
    setError('')
    try {
      const r = await window.api.elegirClaveFirma()
      if (r) setClave(r)
    } catch (err) {
      setError(limpiarError(err))
    }
  }

  async function publicar(): Promise<void> {
    if (!instalador || !clave) return
    setError('')
    setProgreso({ etapa: 'revisando', porcentaje: 0 })
    try {
      await window.api.publicarVersion({
        instalador: instalador.ruta,
        clave,
        frase,
        obligatoria,
        notas
      })
      message.success({
        content: (
          <span style={{ fontSize: 16 }}>
            Versión {instalador.version} publicada. Las PCs la verán al abrir el HelpDesk.
          </span>
        ),
        duration: 10
      })
      setInstalador(null)
      setFrase('')
      setNotas('')
      setObligatoria(false)
      pedir()
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setProgreso(null)
      setFrase('')
    }
  }

  return (
    <Card
      title={
        <TituloWidget icono={<CloudUploadOutlined />}>Actualizaciones del programa</TituloWidget>
      }
    >
      <Typography.Paragraph style={{ fontSize: 15 }}>
        Publique aquí una versión nueva del HelpDesk: todas las PCs la bajan por la base de datos y
        preguntan &quot;Actualizar ahora&quot; o &quot;Más tarde&quot;. Solo se instala si viene
        firmada con la clave de TICs.
      </Typography.Paragraph>

      {estado && (
        <Descriptions size="small" column={1} bordered style={{ marginBottom: 16, maxWidth: 560 }}>
          <Descriptions.Item label="Versión de esta PC">
            {estado.actual}
            {!estado.instalado && <Tag style={{ marginLeft: 8 }}>desarrollo</Tag>}
          </Descriptions.Item>
          <Descriptions.Item label="Clave de firma de TICs">
            {estado.claveFirma ? (
              <Tag color="green">Lista</Tag>
            ) : (
              <Tag color="red">Todavía no se creó</Tag>
            )}
          </Descriptions.Item>
        </Descriptions>
      )}
      {estado && !estado.claveFirma && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          title="Primero hay que crear la clave de firma de TICs"
          description='Se hace una sola vez en la PC de TICs con "npm run clave-firma" y después se arma el instalador. Sin ella no se puede publicar y ninguna PC instala versiones.'
        />
      )}
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

      <Card
        type="inner"
        size="small"
        className="recuadro"
        title="Publicar una versión nueva"
        style={{ marginBottom: 16 }}
      >
        <Steps
          orientation="vertical"
          size="small"
          current={-1}
          items={[
            {
              title: 'Elegir el instalador',
              description: (
                <div>
                  <Button icon={<FileOutlined />} onClick={elegirInstalador} disabled={subiendo}>
                    Elegir helpdesk-ti-X.Y.Z-setup.exe
                  </Button>
                  {instalador && (
                    <div style={{ marginTop: 6 }}>
                      Versión <b>{instalador.version}</b>, {instalador.megas} MB
                    </div>
                  )}
                </div>
              )
            },
            {
              title: 'Firmar con la clave de TICs',
              description: (
                <div style={{ maxWidth: 420 }}>
                  <Button icon={<KeyOutlined />} onClick={elegirClave} disabled={subiendo}>
                    Elegir la clave (.pem)
                  </Button>
                  {clave && <div style={{ marginTop: 6 }}>{clave}</div>}
                  <Input.Password
                    style={{ marginTop: 8 }}
                    placeholder="Frase de la clave"
                    value={frase}
                    onChange={(e) => setFrase(e.target.value)}
                    disabled={subiendo}
                  />
                </div>
              )
            },
            {
              title: 'Qué trae y publicar',
              description: (
                <div style={{ maxWidth: 520 }}>
                  <Input.TextArea
                    rows={3}
                    maxLength={2000}
                    placeholder="Qué cambia (lo verán las PCs al actualizar)"
                    value={notas}
                    onChange={(e) => setNotas(e.target.value)}
                    disabled={subiendo}
                  />
                  <Checkbox
                    style={{ marginTop: 8 }}
                    checked={obligatoria}
                    onChange={(e) => setObligatoria(e.target.checked)}
                    disabled={subiendo}
                  >
                    Obligatoria (arregla algo grave: no se puede dejar para más tarde)
                  </Checkbox>
                  <div style={{ marginTop: 12 }}>
                    <Button
                      type="primary"
                      size="large"
                      icon={<CloudUploadOutlined />}
                      disabled={!listo}
                      loading={subiendo}
                      onClick={publicar}
                    >
                      Publicar la versión
                    </Button>
                  </div>
                  {progreso && (
                    <Progress
                      style={{ marginTop: 12 }}
                      percent={progreso.porcentaje}
                      status="active"
                      format={(p) =>
                        `${progreso.etapa === 'subiendo' ? 'Subiendo' : 'Revisando'} ${p}%`
                      }
                    />
                  )}
                </div>
              )
            }
          ]}
        />
      </Card>

      <Table<VersionPublicada>
        rowKey="version"
        size="small"
        loading={estado === null && !error}
        dataSource={estado?.publicadas ?? []}
        pagination={false}
        locale={{ emptyText: 'Todavía no se publicó ninguna versión.' }}
        title={() => <b>Versiones publicadas (se guardan las 2 últimas)</b>}
        columns={[
          {
            title: 'Versión',
            dataIndex: 'version',
            render: (v: string, r) => (
              <>
                {v} {r.obligatoria && <Tag color="orange">obligatoria</Tag>}
              </>
            )
          },
          {
            title: 'Publicada',
            dataIndex: 'subidaEn',
            render: (f: string, r) => `${dayjs(f).format('DD/MM/YYYY HH:mm')} por ${r.subidaPor}`
          },
          { title: 'Tamaño', dataIndex: 'megas', render: (m: number) => `${m} MB` },
          { title: 'Qué trae', dataIndex: 'notas', ellipsis: true }
        ]}
      />

      <Typography.Paragraph type="secondary" style={{ marginTop: 16 }}>
        Para armar una versión nueva: suba el número de &quot;version&quot; en package.json (por
        ejemplo, de 1.0.0 a 1.0.1) y corra &quot;npm run build:win&quot;. El instalador queda en la
        carpeta dist.
      </Typography.Paragraph>
    </Card>
  )
}

export default Actualizaciones
