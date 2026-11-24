import { useCallback, useEffect, useRef, useState } from 'react'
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
  EyeInvisibleOutlined,
  EyeOutlined,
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
// - El administrador puede cambiar la frase del archivo .pem (o hacer una copia nueva si se olvido)
//   con su clave de administrador.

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
  // Cambiar la frase de la clave: clave del administrador, frase nueva dos veces y donde guardar
  const [cambiando, setCambiando] = useState(false)
  const [fraseNueva, setFraseNueva] = useState('')
  const [fraseRepetida, setFraseRepetida] = useState('')
  const [destino, setDestino] = useState<string | null>(null)
  const [guardandoFrase, setGuardandoFrase] = useState(false)
  // Cambiar la clave de firma (rotacion): frase de la clave nueva dos veces y donde guardarla
  const [rotando, setRotando] = useState(false)
  const [fraseClave, setFraseClave] = useState('')
  const [fraseClaveRepetida, setFraseClaveRepetida] = useState('')
  const [cambiandoClave, setCambiandoClave] = useState(false)
  // La frase guardada, a la vista: se oculta sola a los 30 segundos
  const [fraseVista, setFraseVista] = useState<string | null>(null)
  const reloj = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (reloj.current) clearTimeout(reloj.current)
    },
    []
  )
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

  const elegirDestino = (): Promise<void> =>
    intentar(async () => {
      const r = await window.api.elegirDestinoClaveFirma()
      if (r) setDestino(r)
    })

  const fraseValida = fraseNueva.length >= 12 && fraseNueva === fraseRepetida
  async function cambiarFrase(): Promise<void> {
    setGuardandoFrase(true)
    await intentar(async () => {
      await window.api.cambiarFraseFirma(fraseNueva)
      aviso(
        `Listo: ${destino} tiene la frase nueva. Guárdelo en la USB y borre la copia con la frase vieja.`
      )
      setCambiando(false)
      setDestino(null)
      setFraseNueva('')
      setFraseRepetida('')
    })
    setGuardandoFrase(false)
    pedir()
  }

  const fraseClaveValida = fraseClave.length >= 12 && fraseClave === fraseClaveRepetida
  async function cambiarClave(): Promise<void> {
    setCambiandoClave(true)
    await intentar(async () => {
      const huella = await window.api.cambiarClaveFirma(fraseClave)
      aviso(
        `Clave de firma cambiada (huella ${huella}). Guarde ${destino} en la USB y anote la frase nueva.`
      )
      setRotando(false)
      setDestino(null)
      setFraseClave('')
      setFraseClaveRepetida('')
      pedir()
    })
    setCambiandoClave(false)
  }

  function ocultarFrase(): void {
    if (reloj.current) clearTimeout(reloj.current)
    setFraseVista(null)
  }
  const verFrase = (): Promise<void> =>
    intentar(async () => {
      setFraseVista(await window.api.verFraseFirma())
      if (reloj.current) clearTimeout(reloj.current)
      reloj.current = setTimeout(() => setFraseVista(null), 30000)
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
          <Descriptions.Item label="Clave de firma vigente">
            <Typography.Text code>{estado.huellaClave}</Typography.Text>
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
          {estado.fraseGuardada && (
            <div style={{ marginTop: 16 }}>
              <Typography.Text strong>Frase de la clave: </Typography.Text>
              {fraseVista ? (
                <>
                  <Typography.Text code copyable style={{ fontSize: 15 }}>
                    {fraseVista}
                  </Typography.Text>
                  <Button type="link" icon={<EyeInvisibleOutlined />} onClick={ocultarFrase}>
                    Ocultar
                  </Button>
                </>
              ) : (
                <>
                  <Typography.Text>••••••••••••</Typography.Text>
                  <Button type="link" icon={<EyeOutlined />} onClick={verFrase}>
                    Ver
                  </Button>
                </>
              )}
              <div>
                <Typography.Text type="secondary">
                  Se oculta sola a los 30 segundos y cada vez que se ve queda anotado. Cierre la
                  sesión al dejar la PC.
                </Typography.Text>
              </div>
            </div>
          )}
          <div style={{ marginTop: 16 }}>
            {!cambiando ? (
              <Button
                type="link"
                icon={<KeyOutlined />}
                style={{ paddingLeft: 0 }}
                onClick={() => {
                  setRotando(false)
                  setCambiando(true)
                }}
                disabled={subiendo}
              >
                Cambiar la frase de la clave (o crear una copia nueva si se olvidó)
              </Button>
            ) : (
              <Card size="small" style={{ maxWidth: 560, marginBottom: 12 }}>
                <Typography.Paragraph>
                  Se crea un archivo nuevo de la clave (.pem) protegido con la frase nueva. La clave
                  es la misma: las versiones ya publicadas y la clave guardada en esta PC siguen
                  sirviendo. Guarde el archivo nuevo en la USB y borre la copia con la frase vieja.
                </Typography.Paragraph>
                <Space orientation="vertical" style={{ width: '100%' }}>
                  <Input.Password
                    placeholder="Frase nueva (12 caracteres o más)"
                    value={fraseNueva}
                    onChange={(e) => setFraseNueva(e.target.value)}
                    disabled={guardandoFrase}
                  />
                  <Input.Password
                    placeholder="Escriba otra vez la frase nueva"
                    value={fraseRepetida}
                    onChange={(e) => setFraseRepetida(e.target.value)}
                    disabled={guardandoFrase}
                    status={fraseRepetida && fraseRepetida !== fraseNueva ? 'error' : undefined}
                  />
                  {fraseRepetida && fraseRepetida !== fraseNueva && (
                    <Typography.Text type="danger">Las frases no coinciden.</Typography.Text>
                  )}
                  <Button icon={<FileOutlined />} onClick={elegirDestino} disabled={guardandoFrase}>
                    {destino ?? 'Elegir dónde guardar el archivo nuevo (por ejemplo, la USB)'}
                  </Button>
                  <Space>
                    <Button
                      type="primary"
                      onClick={cambiarFrase}
                      loading={guardandoFrase}
                      disabled={!fraseValida || !destino}
                    >
                      Cambiar la frase
                    </Button>
                    <Button onClick={() => setCambiando(false)} disabled={guardandoFrase}>
                      Cancelar
                    </Button>
                  </Space>
                </Space>
              </Card>
            )}
          </div>
          <div style={{ marginTop: 8 }}>
            {!rotando ? (
              <Button
                type="link"
                icon={<KeyOutlined />}
                style={{ paddingLeft: 0 }}
                onClick={() => {
                  setCambiando(false)
                  setRotando(true)
                }}
                disabled={subiendo}
              >
                Cambiar la clave de firma (si se perdió el archivo o alguien pudo verla)
              </Button>
            ) : (
              <Card size="small" style={{ maxWidth: 560, marginBottom: 12 }}>
                <Typography.Paragraph>
                  Se crea una clave nueva y la actual firma el cambio: todas las PCs la aceptan
                  solas, sin reinstalar. Desde ese momento la clave anterior ya no sirve para
                  publicar versiones. La nueva queda guardada en esta PC con su frase, y en un
                  archivo .pem donde usted elija (la USB).
                </Typography.Paragraph>
                <Space orientation="vertical" style={{ width: '100%' }}>
                  <Input.Password
                    placeholder="Frase de la clave nueva (12 caracteres o más)"
                    value={fraseClave}
                    onChange={(e) => setFraseClave(e.target.value)}
                    disabled={cambiandoClave}
                  />
                  <Input.Password
                    placeholder="Escriba otra vez la frase"
                    value={fraseClaveRepetida}
                    onChange={(e) => setFraseClaveRepetida(e.target.value)}
                    disabled={cambiandoClave}
                    status={
                      fraseClaveRepetida && fraseClaveRepetida !== fraseClave ? 'error' : undefined
                    }
                  />
                  {fraseClaveRepetida && fraseClaveRepetida !== fraseClave && (
                    <Typography.Text type="danger">Las frases no coinciden.</Typography.Text>
                  )}
                  <Button icon={<FileOutlined />} onClick={elegirDestino} disabled={cambiandoClave}>
                    {destino ?? 'Elegir dónde guardar la clave nueva (por ejemplo, la USB)'}
                  </Button>
                  <Space>
                    <Popconfirm
                      title="¿Cambiar la clave de firma?"
                      description="La clave anterior dejará de servir para publicar versiones."
                      okText="Cambiar"
                      cancelText="Cancelar"
                      onConfirm={cambiarClave}
                      disabled={!fraseClaveValida || !destino}
                    >
                      <Button
                        type="primary"
                        danger
                        loading={cambiandoClave}
                        disabled={!fraseClaveValida || !destino}
                      >
                        Cambiar la clave
                      </Button>
                    </Popconfirm>
                    <Button onClick={() => setRotando(false)} disabled={cambiandoClave}>
                      Cancelar
                    </Button>
                  </Space>
                </Space>
              </Card>
            )}
          </div>
          <div style={{ marginTop: 8 }}>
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
