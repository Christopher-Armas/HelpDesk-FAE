import { useEffect, useState } from 'react'
import { Alert, App as AntApp, Button, Card, Popconfirm, Steps, Table, Typography } from 'antd'
import { HistoryOutlined, SafetyCertificateOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import 'dayjs/locale/es'
import TituloWidget from '../../components/TituloWidget'
import { limpiarError } from '../../utils/formato'

// Restaurar sistema (Actualizar la base, solo administrador; pedido de Christopher, 2026-11-18):
// para quien se queda con el sistema y no es técnico. Explica en 3 pasos qué va a pasar, muestra los
// respaldos que hay y abre el asistente con ventanas (asistente_restaurar.ps1), que restaura aparte,
// muestra qué trae, pide confirmar y guarda los datos actuales sin borrarlos.
// Solo funciona en la PC servidor; en las demás lo dice.

type Respaldo = { nombre: string; fecha: string; megas: number }

const fechaEnPalabras = (iso: string): string => {
  const t = dayjs(iso).locale('es').format('dddd DD/MM/YYYY, HH:mm')
  return t.charAt(0).toUpperCase() + t.slice(1)
}

interface Props {
  // Mientras la Revisión de esta PC corre, y lo que le falta a la PC para esta parte (si falta algo)
  revisando?: boolean
  bloqueo?: string
}

function RestaurarSistema({ revisando, bloqueo }: Props): React.JSX.Element {
  const { message } = AntApp.useApp()
  const [disponible, setDisponible] = useState<boolean | null>(null)
  const [respaldos, setRespaldos] = useState<Respaldo[] | null>(null)
  const [abriendo, setAbriendo] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    window.api
      .puedeRestaurar()
      .then((si) => {
        setDisponible(si)
        if (si) return window.api.respaldosDisponibles().then(setRespaldos)
        return undefined
      })
      .catch((err) => setError(limpiarError(err)))
  }, [])

  async function abrir(): Promise<void> {
    setAbriendo(true)
    setError('')
    try {
      await window.api.abrirRestauracion('menu')
      message.success({
        content: (
          <span style={{ fontSize: 16 }}>
            Se abrió el asistente de restauración. Siga sus ventanas.
          </span>
        ),
        duration: 10
      })
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setAbriendo(false)
    }
  }

  return (
    <Card
      title={<TituloWidget icono={<SafetyCertificateOutlined />}>Restaurar sistema</TituloWidget>}
    >
      <Typography.Paragraph>
        Use esta opción solo si el sistema falla o los datos quedaron mal. Recupera el HelpDesk tal
        como estaba en un respaldo (se sacan solos todos los días a las 10:00 y a las 13:30).
      </Typography.Paragraph>
      {/* El botón arriba, a la vista (pedido de Christopher, 2026-11-18) */}
      {disponible && (
        <div style={{ marginBottom: 20 }}>
          {/* Más grande (pedido de Christopher, 2026-11-18) */}
          <Popconfirm
            title={<span style={{ fontSize: 17 }}>¿Abrir el asistente de restauración?</span>}
            description={
              <div style={{ fontSize: 15, maxWidth: 420, margin: '6px 0' }}>
                Todavía no se cambia nada: el asistente muestra lo que trae el respaldo y pide
                confirmar.
              </div>
            }
            okText="Abrir"
            cancelText="Cancelar"
            okButtonProps={{ size: 'large' }}
            cancelButtonProps={{ size: 'large' }}
            disabled={Boolean(bloqueo) || revisando}
            onConfirm={abrir}
          >
            <Button
              type="primary"
              size="large"
              icon={<SafetyCertificateOutlined />}
              loading={abriendo}
              disabled={Boolean(bloqueo) || revisando}
            >
              {abriendo ? 'Abriendo la ventana...' : 'Abrir el asistente de restauración'}
            </Button>
          </Popconfirm>
        </div>
      )}
      {bloqueo && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 16, fontSize: 15 }}
          title="Por ahora no se puede usar en esta PC"
          description={bloqueo}
        />
      )}
      <Steps
        orientation="vertical"
        size="small"
        current={-1}
        style={{ marginBottom: 16 }}
        items={[
          {
            title: 'Elegir el respaldo',
            description: 'Lo normal es el más reciente, que viene marcado.'
          },
          {
            title: 'Revisar lo que trae',
            description:
              'Cuántos tickets, equipos y personas tiene. Hasta aquí no se cambia nada: se puede cancelar.'
          },
          {
            title: 'Confirmar',
            description:
              'El HelpDesk se cierra un momento en todas las PCs y vuelve con los datos del respaldo. Los datos actuales NO se borran: quedan guardados aparte.'
          }
        ]}
      />
      <Alert
        type="warning"
        showIcon
        style={{ marginBottom: 16 }}
        title="Lo registrado después del respaldo no estará"
        description="Esos tickets se vuelven a registrar con las órdenes de trabajo impresas."
      />
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

      {disponible === false && (
        <Alert
          type="info"
          showIcon
          title="Esta opción solo funciona en la PC servidor del HelpDesk"
          description="Vaya a la PC servidor (donde está la base de datos) y ábrala desde ahí."
        />
      )}

      {disponible && (
        <>
          <Card
            type="inner"
            size="small"
            className="recuadro"
            title={<TituloWidget icono={<HistoryOutlined />}>Respaldos más recientes</TituloWidget>}
            style={{ marginBottom: 16 }}
          >
            <Table<Respaldo>
              rowKey="nombre"
              size="small"
              loading={respaldos === null && !error}
              dataSource={respaldos ?? []}
              pagination={false}
              locale={{ emptyText: 'No hay respaldos en esta PC.' }}
              columns={[
                {
                  title: 'Fecha',
                  dataIndex: 'fecha',
                  render: (f: string, _r, i) => (
                    <>
                      {fechaEnPalabras(f)}
                      {i === 0 && (
                        <Typography.Text type="success" style={{ marginLeft: 8 }}>
                          (el más reciente)
                        </Typography.Text>
                      )}
                    </>
                  )
                },
                {
                  title: 'Tamaño',
                  dataIndex: 'megas',
                  width: 110,
                  render: (m: number) => `${m} MB`
                }
              ]}
            />
          </Card>
        </>
      )}
    </Card>
  )
}

export default RestaurarSistema
