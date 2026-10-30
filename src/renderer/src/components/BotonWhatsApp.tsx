import { App, Button, Dropdown, Tooltip } from 'antd'
import { DownOutlined, WhatsAppOutlined } from '@ant-design/icons'
import { mensajesWhatsApp, numeroWhatsApp, type TicketWhatsApp } from '../../../shared/whatsapp'
import { limpiarError } from '../utils/formato'

interface Props {
  ticket: TicketWhatsApp & { telefono: string }
}

// "Avisar por WhatsApp" (pedido del ingeniero, 2026-10-30): se elige el mensaje según el estado
// del ticket y se abre WhatsApp con el número y el texto ya escritos; el técnico pulsa enviar.
// Solo para celulares: con un teléfono fijo el botón queda desactivado y dice por qué.
function BotonWhatsApp({ ticket }: Props): React.JSX.Element {
  const { message } = App.useApp()
  const celular = numeroWhatsApp(ticket.telefono) !== null
  const mensajes = mensajesWhatsApp(ticket)

  async function abrir(clave: string): Promise<void> {
    const elegido = mensajes.find((m) => m.clave === clave)
    if (!elegido) return
    try {
      await window.api.abrirWhatsApp(ticket.telefono, elegido.texto)
    } catch (err) {
      message.error(`No se pudo abrir WhatsApp: ${limpiarError(err)}`)
    }
  }

  const boton = (
    <Button
      icon={<WhatsAppOutlined style={{ color: celular ? '#25d366' : undefined }} />}
      disabled={!celular}
    >
      Avisar por WhatsApp <DownOutlined style={{ fontSize: 10 }} />
    </Button>
  )

  if (!celular) {
    return (
      <Tooltip title="El teléfono de esta persona no es un celular. Corríjalo en Altas con Modificar datos.">
        {boton}
      </Tooltip>
    )
  }
  return (
    <Dropdown
      trigger={['click']}
      menu={{
        items: mensajes.map((m) => ({ key: m.clave, label: m.titulo })),
        onClick: ({ key }) => abrir(key)
      }}
    >
      {boton}
    </Dropdown>
  )
}

export default BotonWhatsApp
