import BotonConAyuda from '../../components/BotonConAyuda'
import { useCallback, useEffect, useState } from 'react'
import { Alert, App as AntApp, Card, Descriptions, Input, Space, Typography } from 'antd'
import { ClearOutlined } from '@ant-design/icons'
import TituloWidget from '../../components/TituloWidget'
import { limpiarError } from '../../utils/formato'
import type { EstadoEncerado } from '../../../../shared/tipos'

// Encerar el sistema (061, solo el administrador maestro): borra los tickets, los tecnicos y los
// informes tecnicos, y la numeracion vuelve a 001. Desde el 2026-11-30 se usa cuando la oficina lo
// vea necesario, desde cualquier PC, y se confirma con la clave del maestro. En la PC servidor se
// saca un respaldo antes; en una PC cliente no se puede, y se avisa en rojo.

function EncerarSistema(): React.JSX.Element {
  const { message, modal } = AntApp.useApp()
  const [estado, setEstado] = useState<EstadoEncerado | null>(null)
  const [clave, setClave] = useState('')
  // Motivo o memorando que autoriza el borrado: obligatorio, de al menos 10 letras
  const [motivo, setMotivo] = useState('')
  const [trabajando, setTrabajando] = useState(false)
  const [error, setError] = useState('')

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
      const { respaldo } = await window.api.encerarSistema(clave, motivo.trim())
      modal.success({
        title: 'Sistema encerado',
        content: (
          <>
            Se borraron los tickets, los técnicos y los informes técnicos. El próximo ticket será el
            001.
            <br />
            {respaldo ? (
              <>
                Respaldo de antes: <b>{respaldo}</b>
              </>
            ) : (
              'Se hizo desde una PC cliente: no se sacó respaldo antes.'
            )}
          </>
        )
      })
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setClave('')
      setMotivo('')
      setTrabajando(false)
      cargar()
    }
  }

  const listo = clave.length > 0 && motivo.trim().length >= 10 && estado !== null

  return (
    <Card
      title={
        <TituloWidget
          icono={<ClearOutlined />}
          ayuda={
            <>
              Borra los tickets, los técnicos y los informes técnicos, y la numeración vuelve a{' '}
              <b>001</b>. Se conservan el escalafón, los equipos, los administradores, las cuentas
              de usuarios, las imágenes, las firmas de la orden y la configuración.
            </>
          }
        >
          Encerar el sistema (borrar todo)
        </TituloWidget>
      }
    >
      <Typography.Paragraph>
        Deja el sistema en cero cuando la oficina lo vea necesario. Solo el administrador maestro,
        con su clave.
      </Typography.Paragraph>
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 12 }} />}

      {estado && (
        <Space direction="vertical" size={16} style={{ width: '100%', maxWidth: 560 }}>
          <Alert
            type="warning"
            showIcon
            title={`Se van a borrar ${estado.tickets} tickets, ${estado.tecnicos} técnicos y ${estado.informes} informes técnicos.`}
            description="No se puede deshacer desde el programa: solo restaurando un respaldo."
          />
          {estado.enServidor ? (
            <Typography.Paragraph type="secondary" style={{ marginBottom: 12 }}>
              {
                'Esta es la PC servidor: antes de borrar se saca un respaldo. Si no sale, no se borra nada.'
              }
            </Typography.Paragraph>
          ) : (
            <Alert
              type="error"
              showIcon
              title="Desde esta PC no se puede sacar un respaldo antes de borrar."
              description="Si se encera por error, solo se podrá volver al respaldo automático de la noche anterior: se pierde lo registrado hoy. Para tener un respaldo de este momento, encere desde la PC servidor."
            />
          )}
          {/* Quien va a borrar: queda en el registro de actividad junto con el motivo */}
          <Descriptions
            size="small"
            bordered
            column={1}
            title="Responsable del borrado"
            items={[
              { key: 'nombre', label: 'Nombre', children: estado.responsable.nombre },
              {
                key: 'usuario',
                label: 'Credencial (usuario)',
                children: estado.responsable.usuario ?? '-'
              },
              { key: 'rol', label: 'Rol', children: 'Administrador maestro' },
              {
                key: 'pc',
                label: 'PC e IP',
                children: `${estado.responsable.pc} · ${estado.responsable.ip ?? 'sin red'}`
              }
            ]}
          />
          <div>
            <Typography.Text>
              <b>Motivo o memorando que autoriza el borrado</b> (obligatorio):
            </Typography.Text>

            <Input.TextArea
              value={motivo}
              maxLength={250}
              autoSize={{ minRows: 2, maxRows: 4 }}
              placeholder="Ej.: Memorando N.º FA-DTIC-2026-0123 del 30/11/2026"
              onChange={(e) => setMotivo(e.target.value)}
              style={{ marginTop: 6 }}
            />

            {motivo.length > 0 && motivo.trim().length < 10 && (
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                Escriba al menos 10 letras.
              </Typography.Text>
            )}
          </div>
          <div>
            <Typography.Text>
              Para confirmar, escriba <b>su clave</b> de administrador maestro:
            </Typography.Text>

            <Input.Password
              value={clave}
              maxLength={72}
              autoComplete="current-password"
              onChange={(e) => setClave(e.target.value)}
              style={{ maxWidth: 300, display: 'flex', marginTop: 6 }}
            />
          </div>
          {/* Confirmacion en ventana (2026-12-03): el Popconfirm sobre BotonConAyuda se dibujaba
          fuera de la pantalla y el boton parecia no hacer nada */}
          <BotonConAyuda
            ayuda="Borra los datos indicados en esta pantalla para iniciar un nuevo período. Requiere clave y confirmación; revise la lista y el respaldo antes de continuar."
            danger
            type="primary"
            icon={<ClearOutlined />}
            disabled={!listo}
            loading={trabajando}
            onClick={() =>
              modal.confirm({
                title: '¿Encerar el sistema ahora?',
                content: estado.enServidor
                  ? 'Se saca el respaldo y se borra todo lo de la lista. No se puede deshacer desde el programa.'
                  : 'Se borra todo lo de la lista sin respaldo nuevo. No se puede deshacer desde el programa.',
                okText: 'Sí, borrar todo',
                cancelText: 'Volver',
                okButtonProps: { danger: true },
                autoFocusButton: 'cancel',
                onOk: () => encerar()
              })
            }
          >
            {trabajando
              ? estado.enServidor
                ? 'Sacando el respaldo y encerando...'
                : 'Encerando...'
              : 'Encerar el sistema'}
          </BotonConAyuda>
        </Space>
      )}
    </Card>
  )
}

export default EncerarSistema
