import { App, Input } from 'antd'
import { StopOutlined } from '@ant-design/icons'
import { ESTADOS } from '../../../shared/tipos'
import { limpiarError, numeroTicket } from '../utils/formato'
import { useSesion } from '../utils/sesion'
import BotonConAyuda from './BotonConAyuda'

// Dar de baja un ticket (pasa a ANULADO) desde Modificacion y Atencion tecnica (2026-12-09), con las
// mismas reglas que la pantalla Bajas: solo el administrador, solo ESPERANDO ATENCION o SIENDO
// ATENDIDO, con motivo y confirmacion. No se borra: queda con su motivo y no se puede deshacer.
export default function BotonDarDeBaja({
  ticket,
  alTerminar
}: {
  ticket: { id: number; estadoId: number; anio: number; numero: number; sigla: string }
  // Despues de darlo de baja: volver a leer la orden o cerrar el ticket
  alTerminar: () => void | Promise<void>
}): React.JSX.Element | null {
  const { modal, message } = App.useApp()
  const esAdmin = useSesion()?.rol === 'admin'
  const sePuede = ticket.estadoId === ESTADOS.PENDIENTE || ticket.estadoId === ESTADOS.EN_PROCESO
  if (!esAdmin || !sePuede) return null

  function confirmar(): void {
    let motivo = ''
    const n = numeroTicket(ticket)
    modal.confirm({
      title: `¿Dar de baja el ticket N.º ${n}?`,
      content: (
        <>
          <p>
            Quedará como ANULADO, por ejemplo si se registró por error o está duplicado. No se borra
            y no se puede deshacer.
          </p>
          <Input.TextArea
            maxLength={300}
            autoSize={{ minRows: 2 }}
            placeholder="Motivo de la baja (obligatorio)"
            aria-label="Motivo de la baja"
            onChange={(e) => {
              motivo = e.target.value
            }}
          />
        </>
      ),
      okText: 'Sí, dar de baja',
      okButtonProps: { danger: true },
      cancelText: 'Volver',
      onOk: async () => {
        if (!motivo.trim()) {
          message.error('Escriba el motivo de la baja.')
          return Promise.reject(new Error('Falta el motivo'))
        }
        try {
          await window.api.anularTicket(ticket.id, motivo.trim())
          message.success(`El ticket N.º ${n} se dio de baja.`)
          await alTerminar()
        } catch (err) {
          message.error(limpiarError(err))
          return Promise.reject(err)
        }
        return undefined
      }
    })
  }

  return (
    <BotonConAyuda
      ayuda="Anula el ticket si se registró por error o está duplicado. Pide el motivo; no se borra y no se puede deshacer."
      danger
      icon={<StopOutlined />}
      onClick={confirmar}
    >
      Dar de baja
    </BotonConAyuda>
  )
}
