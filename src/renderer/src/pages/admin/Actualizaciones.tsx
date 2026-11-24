import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  App as AntApp,
  Button,
  Card,
  Checkbox,
  Descriptions,
  Input,
  Popconfirm,
  Progress,
  Space,
  Table,
  Tag,
  Typography
} from 'antd'
import {
  CheckCircleFilled,
  CloudUploadOutlined,
  FileOutlined,
  KeyOutlined
} from '@ant-design/icons'
import dayjs from 'dayjs'
import TituloWidget from '../../components/TituloWidget'
import { limpiarError } from '../../utils/formato'
import type {
  EstadoActualizaciones,
  ProgresoActualizacion,
  VersionPublicada
} from '../../../../shared/versiones'

// Actualizaciones del programa (Actualizar la base, solo administrador; migracion 047): publicar
// una version nueva para que todas las PCs se actualicen por la base de datos.
// - Una sola vez por PC: guardar la clave de firma de TICs (el .pem y su frase). Queda cifrada para
//   este usuario de Windows.
// - Despues, publicar es elegir el instalador, escribir que trae y pulsar Publicar: basta la sesion
//   de administrador, sin frase.

type Instalador = { ruta: string; version: string; megas: number }

function Actualizaciones(): React.JSX.Element {
  const { message } = AntApp.useApp()
  const [estado, setEstado] = useState<EstadoActualizaciones | null>(null)
  const [instalador, setInstalador] = useState<Instalador | null>(null)
  const [pem, setPem] = useState<string | null>(null)
  const [frase, setFrase] = useState('')
  const [guardando, setGuardando] = useState(false)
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
  const aviso = (texto: string): void => {
    message.success({ content: <span style={{ fontSize: 16 }}>{texto}</span>, duration: 8 })
  }

  async function intentar(f: () => Promise<void>): Promise<void> {
    setError('')
    try {
      await f()
    } catch (err) {
      setError(limpiarError(err))
    }
  }

  const elegirInstalador = (): Promise<void> =>
    intentar(async () => {
      const r = await window.api.elegirInstalador()
      if (r) setInstalador(r)
    })

  const elegirPem = (): Promise<void> =>
    intentar(async () => {
      const r = await window.api.elegirClaveFirma()
      if (r) setPem(r)
    })

  async function guardarClave(): Promise<void> {
    setGuardando(true)
    await intentar(async () => {
      await window.api.guardarClaveFirma(frase)
      setPem(null)
      aviso('Clave guardada en esta PC. Desde ahora se publica sin frase.')
      pedir()
    })
    setFrase('')
    setGuardando(false)
  }

  const olvidarClave = (): Promise<void> =>
    intentar(async () => {
      await window.api.olvidarClaveFirma()
      aviso('Se quitó la clave de firma de esta PC.')
      pedir()
    })

  async function publicar(): Promise<void> {
    if (!instalador) return
    setProgreso({ etapa: 'revisando', porcentaje: 0 })
    await intentar(async () => {
      await window.api.publicarVersion({ obligatoria, notas })
      aviso(`Versión ${instalador.version} publicada. Las PCs la verán al abrir el HelpDesk.`)
      setInstalador(null)
      setNotas('')
      setObligatoria(false)
      pedir()
    })
    setProgreso(null)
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
          <Descriptions.Item label="Clave de firma en esta PC">
            {estado.claveGuardada ? (
              <Tag color="green">Guardada</Tag>
            ) : (
              <Tag color="orange">Sin guardar</Tag>
            )}
          </Descriptions.Item>
        </Descriptions>
      )}
      {estado && !estado.claveFirma && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          title="Este programa no trae la clave pública de TICs"
          description='Se crea una sola vez con "npm run clave-firma" y después se arma el instalador. Sin ella no se puede publicar y ninguna PC instala versiones.'
        />
      )}
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

      {estado?.claveFirma && !estado.claveGuardada && (
        <Card
          type="inner"
          size="small"
          className="recuadro"
          title={
            <span>
              <KeyOutlined /> Guardar la clave de firma en esta PC (una sola vez)
            </span>
          }
          style={{ marginBottom: 16 }}
        >
          <Typography.Paragraph>
            Elija el archivo de la clave de TICs (clave_privada_firma.pem) y escriba su frase. Queda
            cifrada para este usuario de Windows: copiada a otra PC no sirve. Después, para publicar
            basta haber entrado como administrador.
          </Typography.Paragraph>
          <Space wrap align="start">
            <Button icon={<FileOutlined />} onClick={elegirPem} disabled={guardando}>
              {pem ?? 'Elegir la clave (.pem)'}
            </Button>
            <Input.Password
              style={{ width: 260 }}
              placeholder="Frase de la clave"
              value={frase}
              onChange={(e) => setFrase(e.target.value)}
              onPressEnter={() => pem && frase && guardarClave()}
              disabled={guardando}
            />
            <Button
              type="primary"
              onClick={guardarClave}
              loading={guardando}
              disabled={!pem || !frase}
            >
              Guardar la clave
            </Button>
          </Space>
        </Card>
      )}

      {estado?.claveGuardada && (
        <Card
          type="inner"
          size="small"
          className="recuadro"
          title="Publicar una versión nueva"
          style={{ marginBottom: 16 }}
        >
          <div style={{ maxWidth: 560 }}>
            <Button icon={<FileOutlined />} onClick={elegirInstalador} disabled={subiendo}>
              Elegir el instalador (helpdesk-ti-X.Y.Z-setup.exe)
            </Button>
            {instalador && (
              <div style={{ marginTop: 6 }}>
                <CheckCircleFilled style={{ color: '#52c41a' }} /> Versión{' '}
                <b>{instalador.version}</b>, {instalador.megas} MB
              </div>
            )}
            <Input.TextArea
              style={{ marginTop: 12 }}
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
                disabled={!instalador}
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
                format={(p) => `${progreso.etapa === 'subiendo' ? 'Subiendo' : 'Revisando'} ${p}%`}
              />
            )}
          </div>
          <div style={{ marginTop: 16 }}>
            <Popconfirm
              title="¿Quitar la clave de firma de esta PC?"
              description="Para volver a publicar habrá que guardarla otra vez con su frase."
              okText="Quitar"
              cancelText="Cancelar"
              onConfirm={olvidarClave}
            >
              <Button type="link" danger style={{ paddingLeft: 0 }} disabled={subiendo}>
                Quitar la clave de esta PC (si cambia el administrador o la PC)
              </Button>
            </Popconfirm>
          </div>
        </Card>
      )}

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
        ejemplo, de 1.0.8 a 1.0.9) y corra &quot;npm run build:win&quot;. El instalador queda en la
        carpeta dist. También se puede instalar en una PC abriendo ese .exe: si tiene una versión
        anterior, ofrece &quot;Actualizar&quot;.
      </Typography.Paragraph>
    </Card>
  )
}

export default Actualizaciones
