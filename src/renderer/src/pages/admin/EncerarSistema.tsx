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
        title: 'Base de pruebas reiniciada',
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
      message.success('Borrado bloqueado: modo producción activado')
    } catch (err) {
      message.error(limpiarError(err))
    }
  }

  async function desbloquear(): Promise<void> {
    setTrabajando(true)
    try {
      setEstado(await window.api.desbloquearEncerado(clave))
      setClave('')
      message.success('Desbloqueado: se puede volver a reiniciar la base de pruebas')
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setTrabajando(false)
    }
  }

  const listo = palabra === 'BORRAR' && estado !== null && !estado.bloqueado && estado.enServidor

  return (
    <Card
      title={
        <TituloWidget
          icono={<ClearOutlined />}
          ayuda={
            <>
              Borra los tickets, los técnicos y los informes técnicos de prueba, y la numeración
              vuelve a <b>001</b>. Se conservan el escalafón, los equipos, los administradores, las
              cuentas de usuarios, las imágenes, las firmas de la orden y la configuración.
            </>
          }
        >
          Reiniciar base de pruebas (borrar todo)
        </TituloWidget>
      }
    >
      <Typography.Paragraph>
        Deja el sistema en cero <b>antes del uso real</b>. Antes de borrar se saca un respaldo; si
        no sale, no se borra nada.
      </Typography.Paragraph>
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 12 }} />}

      {estado?.bloqueado ? (
        <Space direction="vertical" size={16} style={{ width: '100%', maxWidth: 560 }}>
          <Alert
            type="info"
            showIcon
            icon={<LockOutlined />}
            title="El sistema ya está en uso real: el borrado está bloqueado."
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
                title="Reiniciar la base de pruebas solo se puede en la PC servidor (la que saca los respaldos)."
              />
            )}
            <div>
              <Typography.Text>
                Para confirmar, escriba <b>BORRAR</b>:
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
              title="¿Reiniciar la base de pruebas ahora?"
              description="Se saca el respaldo y se borra todo lo de la lista."
              okText="Sí, borrar todo"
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
                {trabajando ? 'Sacando el respaldo y reiniciando...' : 'Reiniciar base de pruebas'}
              </Button>
            </Popconfirm>

            <Card size="small" title="¿Ya empezó el uso real?">
              <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>
                Cuando se registre el primer ticket de verdad, bloquee esta opción para que nadie
                pueda borrar los tickets reales. Después se desbloquea solo con la clave del
                administrador maestro.
              </Typography.Paragraph>
              <Popconfirm
                title="¿Bloquear el borrado para siempre?"
                description="Desde el programa ya no se podrá volver a reiniciar la base de pruebas."
                okText="Bloquear"
                cancelText="Volver"
                onConfirm={() => void bloquear()}
              >
                <Button icon={<LockOutlined />}>Bloquear borrado (modo producción)</Button>
              </Popconfirm>
            </Card>
          </Space>
        )
      )}
    </Card>
  )
}

export default EncerarSistema
