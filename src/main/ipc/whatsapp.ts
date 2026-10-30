import { shell } from 'electron'
import { direccionWhatsApp, numeroWhatsApp } from '../../shared/whatsapp'
import { manejar } from '../ipcSeguro'

// "Avisar por WhatsApp": abre WhatsApp (la aplicación o WhatsApp Web) con el número y el mensaje.
// La dirección la arma este proceso: la pantalla solo manda el teléfono y el texto, así no puede
// abrir otra página. El técnico revisa el mensaje y pulsa enviar en WhatsApp.
export function registrarIpcWhatsApp(): void {
  manejar('whatsapp:abrir', async (_evento, telefono: unknown, texto: unknown): Promise<void> => {
    const numero = numeroWhatsApp(String(telefono ?? ''))
    if (!numero) throw new Error('El teléfono no es un celular: no se puede usar WhatsApp.')
    const mensaje = String(texto ?? '').trim()
    if (!mensaje) throw new Error('Falta el mensaje.')
    if (mensaje.length > 1000) throw new Error('El mensaje es demasiado largo.')
    await shell.openExternal(direccionWhatsApp(numero, mensaje))
  })
}
