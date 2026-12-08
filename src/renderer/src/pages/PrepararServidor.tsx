import { useEffect, useState } from 'react'
import { Alert, Button, Card, Checkbox, Space, Spin, Steps, Typography } from 'antd'
import BotonCopiaClientes from '../components/BotonCopiaClientes'
import ConfiguracionInicial from './ConfiguracionInicial'
import { limpiarError } from '../utils/formato'
import type { EstadoConfiguracion } from '../../../shared/configuracionInicial'
import {
  PASOS,
  type AvancePreparacion,
  type ClavesServidor,
  type EstadoPreparacion
} from '../../../shared/prepararServidor'

// Se llega al elegir "Servidor" en una PC sin configurar. Si la PC no tiene PostgreSQL, la prepara
// completa con un boton. Si ya lo tiene, no se toca: se pide la clave de su base, como antes
// (ConfiguracionInicial).

interface Props {
  estado: EstadoConfiguracion
  alVolver: () => void
}

function PrepararServidor({ estado, alVolver }: Props): React.JSX.Element {
  const [preparacion, setPreparacion] = useState<EstadoPreparacion | null>(null)
  const [conClave, setConClave] = useState(false)
  const [trabajando, setTrabajando] = useState(false)
  const [avance, setAvance] = useState<AvancePreparacion | null>(null)
  const [claves, setClaves] = useState<ClavesServidor | null>(null)
  const [anotadas, setAnotadas] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    window.api
      .estadoPreparacion()
      .then(setPreparacion)
      .catch(() => setConClave(true))
  }, [])

  useEffect(() => {
    if (!trabajando) return undefined
    const reloj = setInterval(() => {
      window.api
        .avancePreparacion()
        .then(setAvance)
        .catch(() => {})
    }, 700)
    return () => clearInterval(reloj)
  }, [trabajando])

  async function elegir(): Promise<void> {
    setError('')
    try {
      setPreparacion(await window.api.elegirInstaladorPostgres())
    } catch (err) {
      setError(limpiarError(err))
    }
  }

  async function preparar(): Promise<void> {
    setError('')
    setAvance(null)
    setTrabajando(true)
    try {
      setClaves(await window.api.prepararServidor())
    } catch (err) {
      setError(limpiarError(err))
      setAvance(await window.api.avancePreparacion().catch(() => null))
      setPreparacion(await window.api.estadoPreparacion().catch(() => preparacion))
    } finally {
      setTrabajando(false)
    }
  }

  if (conClave || (preparacion && !preparacion.disponible && !error && !claves && !trabajando)) {
    return (
      <ConfiguracionInicial
        estado={estado}
        alVolver={() => (preparacion?.disponible ? setConClave(false) : alVolver())}
      />
    )
  }
  if (!preparacion) {
    return (
      <div className="pantalla-inicio">
        <Spin size="large" />
      </div>
    )
  }

  if (claves) {
    return (
      <div className="pantalla-inicio">
        <Card style={{ width: '100%', maxWidth: 640 }}>
          <Typography.Title level={3} style={{ marginTop: 0 }}>
            El servidor está listo
          </Typography.Title>
          <Typography.Paragraph>
            Anote estas dos claves en la Hoja de claves y guárdela bajo llave. No se vuelven a
            mostrar.
          </Typography.Paragraph>
          <Typography.Paragraph>
            Clave de postgres
            <br />
            <Typography.Text strong copyable style={{ fontSize: 18, fontFamily: 'Consolas' }}>
              {claves.postgres}
            </Typography.Text>
          </Typography.Paragraph>
          <Typography.Paragraph>
            Clave de conexión
            <br />
            <Typography.Text strong copyable style={{ fontSize: 18, fontFamily: 'Consolas' }}>
              {claves.conexion}
            </Typography.Text>
          </Typography.Paragraph>
          <Typography.Title level={5}>Lo que sigue</Typography.Title>
          <ol style={{ paddingLeft: 20 }}>
            <li>
              Ingrese como administrador con el usuario <b>general</b> y la clave <b>GENERAL</b>.
              Cámbiela en ese momento.
            </li>
            <li>
              En Administración, Backup y restauración, ponga la frase de los respaldos. El respaldo
              de todos los días queda programado.
            </li>
            <li>Cargue el escalafón y habilite las cuentas.</li>
            <li>Instale las demás PCs con la copia de este botón:</li>
          </ol>
          <BotonCopiaClientes />
          <div style={{ margin: '20px 0 16px' }}>
            <Checkbox checked={anotadas} onChange={(e) => setAnotadas(e.target.checked)}>
              Ya anoté las dos claves
            </Checkbox>
          </div>
          <Button
            type="primary"
            size="large"
            disabled={!anotadas}
            onClick={() => void window.api.abrirTrasPreparar()}
          >
            Abrir HelpDesk
          </Button>
        </Card>
      </div>
    )
  }

  const actual = PASOS.findIndex((p) => p.clave === avance?.paso)
  return (
    <div className="pantalla-inicio">
      <Card style={{ width: '100%', maxWidth: 640 }}>
        <Typography.Title level={3} style={{ marginTop: 0 }}>
          Preparar esta PC como servidor
        </Typography.Title>
        <Typography.Paragraph style={{ fontSize: 15 }}>
          {preparacion.aMedias
            ? 'La preparación quedó a medias. Al continuar, sigue donde quedó.'
            : 'Se instala y configura todo lo necesario en esta PC. Windows pedirá permiso de administrador.'}
        </Typography.Paragraph>

        {trabajando || avance ? (
          <Steps
            orientation="vertical"
            size="small"
            current={Math.max(actual, 0)}
            status={error ? 'error' : 'process'}
            items={PASOS.map((p) => ({ title: p.texto }))}
            style={{ marginBottom: 16 }}
          />
        ) : (
          <Typography.Paragraph>
            Instalador de PostgreSQL:{' '}
            {preparacion.instalador ? (
              <b>{preparacion.instalador}</b>
            ) : (
              'no se encontró. Está en la carpeta SERVIDOR de la memoria de instalación.'
            )}
          </Typography.Paragraph>
        )}

        {trabajando && (
          <Typography.Paragraph type="secondary">
            No apague la PC ni cierre el HelpDesk.
          </Typography.Paragraph>
        )}
        {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

        <Space wrap>
          <Button disabled={trabajando} onClick={alVolver}>
            Volver
          </Button>
          <Button disabled={trabajando} onClick={elegir}>
            Elegir instalador de PostgreSQL
          </Button>
          <Button
            type="primary"
            size="large"
            loading={trabajando}
            disabled={!preparacion.disponible || (!preparacion.instalador && !preparacion.aMedias)}
            onClick={preparar}
          >
            {preparacion.aMedias ? 'Continuar' : 'Preparar esta PC'}
          </Button>
        </Space>
      </Card>
    </div>
  )
}

export default PrepararServidor
