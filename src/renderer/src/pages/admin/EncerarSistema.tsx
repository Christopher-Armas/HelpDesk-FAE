import { useCallback, useEffect, useState } from 'react'
import { Alert, App as AntApp, Button, Card, Input, Popconfirm, Space, Typography } from 'antd'
import { ClearOutlined, LockOutlined, UnlockOutlined } from '@ant-design/icons'
import TituloWidget from '../../components/TituloWidget'
import { limpiarError } from '../../utils/formato'
import type { EstadoEncerado } from '../../../../shared/tipos'

// Encerar el sistema (061, solo el administrador maestro): borra los tickets, tecnicos e informes
// de prueba antes del uso real y la numeracion vuelve a 001. Saca un respaldo antes y pide escribir
// ENCERAR. Cuando empieza el uso real se bloquea; el maestro lo desbloquea con su clave (062).

function EncerarSistema(): React.JSX.Element {
  const { message, modal } = AntApp.useApp()
  const [estado, setEstado] = useState<EstadoEncerado | null>(null)
  const [palabra, setPalabra] = useState('')
  const [trabajando, setTrabajando] = useState(false)
  const [error, setError] = useState('')
  // Clave del maestro para desbloquear (062)
  const [clave, setClave] = useState('')

  const cargar = useCallback(() => {
    window.api
      .estadoEncerado()
      .then((e) => {
        setError('')
        setEstado(e)
      })
      .catch((err) => setError(limpiarError(err)))
  }, [])
  useEffect(cargar, [cargar])

  async function encerar(): Promise<void> {
    setTrabajando(true)
    try {
      const respaldo = await window.api.encerarSistema(palabra)
      setPalabra('')
      modal.success({
        title: 'Sistema encerado',
        content: (
          <>
            Se borraron los tickets, los técnicos y los informes técnicos. El próximo ticket será el
            001.
            <br />
            Respaldo de antes: <b>{respaldo}</b>
          </>
        )
      })
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setTrabajando(false)
      cargar()
    }
  }

  async function bloquear(): Promise<void> {
    try {
      setEstado(await window.api.bloquearEncerado())
      message.success('Bloqueado: ya no se puede encerar desde el programa')
    } catch (err) {
      message.error(limpiarError(err))
    }
  }

  async function desbloquear(): Promise<void> {
    setTrabajando(true)
    try {
      setEstado(await window.api.desbloquearEncerado(clave))
      setClave('')
      message.success('Desbloqueado: se puede volver a encerar')
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setTrabajando(false)
    }
  }

  const listo = palabra === 'ENCERAR' && estado !== null && !estado.bloqueado && estado.enServidor

  return (
    <Card title={<TituloWidget icono={<ClearOutlined />}>Encerar el sistema</TituloWidget>}>
      <Typography.Paragraph>
        Deja el sistema en cero <b>antes del uso real</b>: borra los tickets, los técnicos y los
        informes técnicos de prueba, y la numeración vuelve a <b>001</b>. Se conservan el escalafón,
        los equipos, los administradores, las cuentas de usuarios, las imágenes, las firmas de la
        orden y la configuración. Antes de borrar se saca un respaldo; si no sale, no se borra nada.
      </Typography.Paragraph>
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 12 }} />}

      {estado?.bloqueado ? (
        <Space direction="vertical" size={16} style={{ width: '100%', maxWidth: 560 }}>
          <Alert
            type="info"
            showIcon
            icon={<LockOutlined />}
            title="El sistema ya está en uso real: encerar está bloqueado."
            description="Para volver a habilitarlo, escriba su clave de administrador maestro."
          />
          <Space.Compact style={{ maxWidth: 380 }}>
            <Input.Password
              placeholder="Su clave"
              value={clave}
              maxLength={72}
              onChange={(e) => setClave(e.target.value)}
              onPressEnter={() => clave && void desbloquear()}
              autoComplete="current-password"
            />
            <Button
              icon={<UnlockOutlined />}
              disabled={!clave}
              loading={trabajando}
              onClick={() => void desbloquear()}
            >
              Desbloquear
            </Button>
          </Space.Compact>
        </Space>
      ) : (
        estado && (
          <Space direction="vertical" size={16} style={{ width: '100%', maxWidth: 560 }}>
            <Alert
              type="warning"
              showIcon
              title={`Se van a borrar ${estado.tickets} tickets, ${estado.tecnicos} técnicos y ${estado.informes} informes técnicos.`}
              description="No se puede deshacer desde el programa: solo restaurando el respaldo."
            />
            {!estado.enServidor && (
              <Alert
                type="error"
                showIcon
                title="Encerar solo se puede en la PC servidor (la que saca los respaldos)."
              />
            )}
            <div>
              <Typography.Text>
                Para confirmar, escriba <b>ENCERAR</b>:
              </Typography.Text>
              <Input
                value={palabra}
                onChange={(e) => setPalabra(e.target.value.toUpperCase())}
                maxLength={7}
                style={{ maxWidth: 220, display: 'block', marginTop: 6 }}
                disabled={!estado.enServidor}
              />
            </div>
            <Popconfirm
              title="¿Encerar el sistema ahora?"
              description="Se saca el respaldo y se borra todo lo de la lista."
              okText="Sí, encerar"
              cancelText="Volver"
              okButtonProps={{ danger: true }}
              onConfirm={() => void encerar()}
              disabled={!listo}
            >
              <Button
                danger
                type="primary"
                icon={<ClearOutlined />}
                disabled={!listo}
                loading={trabajando}
              >
                {trabajando ? 'Sacando el respaldo y encerando...' : 'Encerar el sistema'}
              </Button>
            </Popconfirm>

            <Card size="small" title="¿Ya empezó el uso real?">
              <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>
                Cuando se registre el primer ticket de verdad, bloquee esta opción para que nadie
                pueda borrar los tickets reales. Después se desbloquea solo con la clave del
                administrador maestro.
              </Typography.Paragraph>
              <Popconfirm
                title="¿Bloquear encerar para siempre?"
                description="Desde el programa ya no se podrá volver a encerar."
                okText="Bloquear"
                cancelText="Volver"
                onConfirm={() => void bloquear()}
              >
                <Button icon={<LockOutlined />}>Ya empezó el uso real: bloquear</Button>
              </Popconfirm>
            </Card>
          </Space>
        )
      )}
    </Card>
  )
}

export default EncerarSistema
