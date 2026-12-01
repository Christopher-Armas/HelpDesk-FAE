import EtiquetaConAyuda from '../../../../components/EtiquetaConAyuda'
import { useState } from 'react'
import { Alert, Descriptions, Input, Modal, Typography } from 'antd'
import type { CustodioNuevo, Equipo, TipoMovimiento } from '../../../../../../shared/tipos'
import { nombreDeEquipo } from '../../../../../../shared/inventario'
import { limpiarError } from '../../../../utils/formato'
import SelectorCustodio from './SelectorCustodio'

// Un movimiento del equipo (panel de equipos, 041). Cada uno queda anotado con el custodio de antes
// y el de despues, quien lo hizo y desde que PC; con eso se imprime el acta de entrega-recepcion.
// El panel la vuelve a crear para cada movimiento (key), asi empieza limpia.
const TEXTOS: Record<
  Exclude<TipoMovimiento, 'INGRESO'>,
  { titulo: string; boton: string; motivo: string; motivoObligatorio: boolean; ayuda: string }
> = {
  'CAMBIO DE CUSTODIO': {
    titulo: 'Cambiar de custodio',
    boton: 'Cambiar custodio',
    motivo: 'Motivo del cambio',
    motivoObligatorio: true,
    ayuda: 'El equipo pasa a cargo de otra persona o de un lugar.'
  },
  'A BODEGA': {
    titulo: 'Enviar a la bodega',
    boton: 'Enviar a la bodega',
    motivo: 'Motivo (opcional)',
    motivoObligatorio: false,
    ayuda: 'El equipo vuelve a TICs y queda disponible para entregarlo a otra persona.'
  },
  'A REPARACIÓN': {
    titulo: 'Enviar a reparación',
    boton: 'Enviar a reparación',
    motivo: 'Qué tiene (opcional)',
    motivoObligatorio: false,
    ayuda: 'El equipo sigue a nombre de su custodio mientras lo reparan.'
  },
  REPARADO: {
    titulo: 'Marcar como reparado',
    boton: 'Marcar como reparado',
    motivo: 'Qué se hizo (opcional)',
    motivoObligatorio: false,
    ayuda: 'El equipo sale de reparación y sigue con el mismo custodio.'
  },
  BAJA: {
    titulo: 'Dar de baja',
    boton: 'Dar de baja',
    motivo: 'Motivo de la baja',
    motivoObligatorio: true,
    ayuda:
      'El equipo queda en el historial pero ya no se puede asignar ni mover. Esto no se puede deshacer desde el panel.'
  }
}

function MovimientoEquipo({
  equipo,
  tipo,
  alCerrar,
  alMover,
  cedulaInicial
}: {
  // Cedula con la que empieza el nuevo custodio (desde Altas, la persona del ticket)
  cedulaInicial?: string
  equipo: Equipo | null
  tipo: Exclude<TipoMovimiento, 'INGRESO'> | null
  alCerrar: () => void
  // Con el numero del movimiento (el del acta)
  alMover: (movimiento: number) => void
}): React.JSX.Element {
  const [custodio, setCustodio] = useState<CustodioNuevo | null>(null)
  const [motivo, setMotivo] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  const t = tipo ? TEXTOS[tipo] : null
  const listo =
    !!t &&
    (!t.motivoObligatorio || !!motivo.trim()) &&
    (tipo !== 'CAMBIO DE CUSTODIO' || custodio !== null)

  async function mover(): Promise<void> {
    if (!equipo || !tipo) return
    setEnviando(true)
    setError('')
    try {
      alMover(await window.api.moverEquipo(equipo.id, tipo, custodio, motivo))
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal
      open={!!equipo && !!tipo}
      title={<EtiquetaConAyuda ayuda={t?.ayuda}>{t?.titulo}</EtiquetaConAyuda>}
      okText={t?.boton}
      cancelText="Cancelar"
      onOk={mover}
      onCancel={alCerrar}
      okButtonProps={{ disabled: !listo, loading: enviando, danger: tipo === 'BAJA' }}
      width={tipo === 'CAMBIO DE CUSTODIO' ? 760 : 520}
      destroyOnHidden
      maskClosable={false}
    >
      {equipo && t && (
        <>
          {tipo === 'BAJA' && <Typography.Paragraph type="warning">{t.ayuda}</Typography.Paragraph>}
          <Descriptions size="small" bordered column={1} style={{ marginBottom: 16 }}>
            <Descriptions.Item label="Equipo">{nombreDeEquipo(equipo)}</Descriptions.Item>
            <Descriptions.Item label="Custodio actual">
              {equipo.custodio ?? 'Sin custodio'}
            </Descriptions.Item>
          </Descriptions>
          {tipo === 'CAMBIO DE CUSTODIO' && (
            <div style={{ marginBottom: 16 }}>
              <Typography.Text strong>Nuevo custodio</Typography.Text>
              <div style={{ marginTop: 8 }}>
                <SelectorCustodio onCambio={setCustodio} inicial={cedulaInicial} />
              </div>
            </div>
          )}
          <Typography.Text strong>{t.motivo}</Typography.Text>

          <Input.TextArea
            rows={2}
            maxLength={500}
            showCount
            style={{ marginTop: 8 }}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          />

          {error && <Alert type="error" showIcon title={error} style={{ marginTop: 16 }} />}
        </>
      )}
    </Modal>
  )
}

export default MovimientoEquipo
