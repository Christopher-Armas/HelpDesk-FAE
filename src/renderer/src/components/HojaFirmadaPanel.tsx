import { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Divider, Dropdown, Modal, Space, Tag, Typography, message } from 'antd'
import { FilePdfOutlined, MailOutlined, UploadOutlined } from '@ant-design/icons'
import {
  ESTADOS,
  type CorreoPreparado,
  type HojaFirmada,
  type Notificacion,
  type TicketConsulta
} from '../../../shared/tipos'
import { fechaHora, limpiarError } from '../utils/formato'

interface Props {
  ticket: TicketConsulta
}

type Tipo = HojaFirmada['tipo']

const MOTIVOS: Record<Notificacion['motivo'], string> = {
  REGISTRADO: 'Ticket registrado',
  RETIRAR_EQUIPO: 'Retirar el equipo',
  SOLUCIONADO: 'Ticket solucionado'
}
const ESTADO_AVISO: Record<Notificacion['estado'], { texto: string; color: string }> = {
  PENDIENTE: { texto: 'Por enviar', color: 'gold' },
  SIN_CORREO: { texto: 'Sin correo', color: 'default' },
  ENVIADO: { texto: 'Enviado', color: 'green' },
  ERROR: { texto: 'No se pudo enviar', color: 'red' },
  OMITIDO: { texto: 'No se envió', color: 'default' }
}
const OPCIONES_ADJUNTAR = [
  { key: 'ELECTRONICA', label: 'Firmada con FirmaEC (PDF)' },
  { key: 'MANUSCRITA', label: 'Firmada a mano (escaneada: PDF, JPG o PNG)' }
]

// Al pie de la orden de trabajo (migraciones 027 y 028, 2026-11-02):
// - Con el ticket cerrado, la hoja de trabajo firmada. Tres caminos, sin depender de una cuenta de
//   correo para la app:
//   1. "Preparar correo": el técnico la envía desde su propio correo institucional; el usuario la
//      firma con FirmaEC y la devuelve respondiendo el correo.
//   2. "Adjuntar hoja firmada, con FirmaEC": el PDF que devolvió el usuario.
//   3. "Adjuntar hoja firmada, a mano": quien no tiene correo o FirmaEC la firma en papel al
//      retirar el equipo y se escanea.
// - Los avisos por correo del ticket y su estado.
function HojaFirmadaPanel({ ticket }: Props): React.JSX.Element {
  const [aviso, contextoAviso] = message.useMessage()
  const [hoja, setHoja] = useState<HojaFirmada | null | undefined>(undefined)
  const [avisos, setAvisos] = useState<Notificacion[]>([])
  const [subiendo, setSubiendo] = useState(false)
  const [preparando, setPreparando] = useState(false)
  const [correo, setCorreo] = useState<CorreoPreparado | null>(null)
  const cerrado =
    ticket.estadoId === ESTADOS.SOLUCIONADO ||
    ticket.estadoId === ESTADOS.NO_SOLUCIONADO ||
    (ticket.estadoId === ESTADOS.ARCHIVADO && !!ticket.equipoDevueltoEn)

  const cargar = useCallback(async (): Promise<void> => {
    try {
      const [h, a] = await Promise.all([
        window.api.hojaFirmada(ticket.id),
        window.api.notificacionesTicket(ticket.id)
      ])
      setHoja(h)
      setAvisos(a)
    } catch {
      setHoja(null)
    }
  }, [ticket.id])

  useEffect(() => {
    Promise.resolve().then(cargar)
  }, [cargar])

  async function adjuntar(tipo: Tipo): Promise<void> {
    setSubiendo(true)
    try {
      const nueva = await window.api.adjuntarHojaFirmada(ticket.id, tipo)
      if (nueva) {
        setHoja(nueva)
        aviso.success('Hoja firmada guardada en el ticket.')
      }
    } catch (err) {
      aviso.error(limpiarError(err))
    } finally {
      setSubiendo(false)
    }
  }

  async function preparar(): Promise<void> {
    setPreparando(true)
    try {
      setCorreo(await window.api.prepararCorreo(ticket.id))
    } catch (err) {
      aviso.error(limpiarError(err))
    } finally {
      setPreparando(false)
    }
  }

  async function yaEnviado(): Promise<void> {
    try {
      await window.api.marcarCorreoEnviado(ticket.id)
      setCorreo(null)
      aviso.success('Aviso marcado como enviado.')
      cargar()
    } catch (err) {
      aviso.error(limpiarError(err))
    }
  }

  const botonAdjuntar = (texto: string, primario = false): React.JSX.Element => (
    <Dropdown
      menu={{ items: OPCIONES_ADJUNTAR, onClick: ({ key }) => adjuntar(key as Tipo) }}
      disabled={subiendo}
    >
      <Button type={primario ? 'primary' : 'default'} icon={<UploadOutlined />} loading={subiendo}>
        {texto}
      </Button>
    </Dropdown>
  )

  return (
    <>
      {contextoAviso}
      {cerrado && (
        <>
          <Divider titlePlacement="start">Hoja de trabajo firmada</Divider>
          {hoja ? (
            <Space wrap>
              <Tag color="green">
                {hoja.tipo === 'MANUSCRITA' ? 'Firmada a mano (escaneada)' : 'Firmada con FirmaEC'}
              </Tag>
              <Typography.Text>
                {hoja.tipo === 'ELECTRONICA' &&
                  `${hoja.firmas === 1 ? '1 firma' : `${hoja.firmas} firmas`} · `}
                adjuntada el {fechaHora(hoja.subidoEn)} por {hoja.subidoPor}
              </Typography.Text>
              <Button
                icon={<FilePdfOutlined />}
                onClick={() => window.api.abrirHojaFirmada(ticket.id)}
              >
                Abrir
              </Button>
              {botonAdjuntar('Reemplazar')}
            </Space>
          ) : hoja === null ? (
            <Alert
              type="warning"
              showIcon
              title="Falta la hoja de trabajo firmada por el usuario."
              description={
                <>
                  Con correo: use &quot;Preparar correo&quot; y envíela desde su correo; el usuario
                  la devuelve firmada con FirmaEC. Sin correo o sin FirmaEC: que la firme a mano al
                  retirar el equipo y adjúntela escaneada.
                  <div style={{ marginTop: 10 }}>
                    <Space wrap>
                      <Button icon={<MailOutlined />} loading={preparando} onClick={preparar}>
                        Preparar correo
                      </Button>
                      {botonAdjuntar('Adjuntar hoja firmada', true)}
                    </Space>
                  </div>
                </>
              }
            />
          ) : null}
        </>
      )}
      {avisos.length > 0 && (
        <>
          <Divider titlePlacement="start">Avisos por correo</Divider>
          <Space direction="vertical" size={4}>
            {avisos.map((a, i) => (
              <Space key={i} wrap size={6}>
                <Tag color={ESTADO_AVISO[a.estado].color}>{ESTADO_AVISO[a.estado].texto}</Tag>
                <span>
                  {MOTIVOS[a.motivo]} · {fechaHora(a.creadoEn)}
                  {a.para ? ` · para ${a.para}` : ' · la persona no tiene correo registrado'}
                  {a.enviadoPor && a.enviadoEn
                    ? ` · enviado por ${a.enviadoPor} el ${fechaHora(a.enviadoEn)}`
                    : ''}
                </span>
              </Space>
            ))}
          </Space>
        </>
      )}

      {/* "Preparar correo": todo listo para enviarlo desde el correo del técnico */}
      <Modal
        title="Correo listo para enviar desde su correo institucional"
        open={correo !== null}
        onCancel={() => setCorreo(null)}
        width={640}
        footer={
          <Space>
            <Button onClick={() => window.api.abrirProgramaCorreo(ticket.id)}>
              Abrir mi programa de correo
            </Button>
            <Button type="primary" onClick={yaEnviado}>
              Ya lo envié
            </Button>
          </Space>
        }
      >
        {correo && (
          <>
            <p>
              La hoja de trabajo quedó guardada y se abrió su carpeta. Copie estos datos en su
              correo (o use &quot;Abrir mi programa de correo&quot;), <b>adjunte el PDF</b> y
              envíelo. Luego pulse &quot;Ya lo envié&quot;.
            </p>
            <Typography.Paragraph>
              <b>Para:</b> <Typography.Text copyable>{correo.para}</Typography.Text>
            </Typography.Paragraph>
            <Typography.Paragraph>
              <b>Asunto:</b> <Typography.Text copyable>{correo.asunto}</Typography.Text>
            </Typography.Paragraph>
            <Typography.Paragraph>
              <b>Texto:</b>{' '}
              <Typography.Text copyable={{ text: correo.cuerpo }}>
                (copiar el texto)
              </Typography.Text>
            </Typography.Paragraph>
            <pre
              style={{
                whiteSpace: 'pre-wrap',
                background: '#f6f8fa',
                padding: 10,
                borderRadius: 8,
                fontSize: 12,
                maxHeight: 200,
                overflow: 'auto'
              }}
            >
              {correo.cuerpo}
            </pre>
            <Typography.Paragraph>
              <b>Adjunto:</b> <Typography.Text copyable>{correo.ruta}</Typography.Text>
            </Typography.Paragraph>
          </>
        )}
      </Modal>
    </>
  )
}

export default HojaFirmadaPanel
