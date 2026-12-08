import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  DatePicker,
  Descriptions,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Typography
} from 'antd'
import dayjs, { type Dayjs } from 'dayjs'
import { entregasDe, type EleccionEquipo, type Pase } from '../../../../shared/pases'
import type { Equipo, ItemEscalafon, Persona } from '../../../../shared/tipos'
import CampoCedula from '../../components/CampoCedula'
import { limpiarError } from '../../utils/formato'
import EquiposDelPase from './EquiposDelPase'

type Elegido = Record<number, EleccionEquipo | undefined>

// Registrar el pase: la persona, a donde va y que pasa con cada equipo suyo. La persona sigue en su
// reparto hasta que el pase se completa; los equipos se pueden entregar ya.
export function NuevoPase({
  repartos,
  alCerrar,
  alGuardar
}: {
  repartos: ItemEscalafon[]
  alCerrar: () => void
  // Con los numeros de las actas
  alGuardar: (movimientos: number[]) => void
}): React.JSX.Element {
  const [persona, setPersona] = useState<Persona | null>(null)
  const [equipos, setEquipos] = useState<{ cedula: string; lista: Equipo[] } | null>(null)
  const [elegido, setElegido] = useState<Elegido>({})
  const [destino, setDestino] = useState<number>()
  const [fecha, setFecha] = useState<Dayjs | null>(dayjs())
  const [documento, setDocumento] = useState('')
  const [observacion, setObservacion] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const alElegir = useCallback((p: Persona | null): void => {
    setPersona(p)
    setElegido({})
    setDestino(undefined)
    setError('')
  }, [])
  const cambiar = useCallback(
    (id: number, e: EleccionEquipo): void => setElegido((a) => ({ ...a, [id]: e })),
    []
  )

  const cedula = persona?.cedula
  useEffect(() => {
    if (!cedula) return
    let vigente = true
    window.api
      .equiposDePersona(cedula)
      .then((lista) => {
        if (vigente) setEquipos({ cedula, lista: lista.filter((e) => e.estado === 'ACTIVO') })
      })
      .catch((err) => {
        if (vigente) setError(limpiarError(err))
      })
    return () => {
      vigente = false
    }
  }, [cedula])

  const suyos = equipos && equipos.cedula === cedula ? equipos.lista : null
  const entregas = suyos ? entregasDe(suyos, elegido) : null
  const listo = !!persona && !!destino && !!fecha && !!entregas

  async function guardar(): Promise<void> {
    if (!persona || !destino || !fecha || !entregas) return
    setGuardando(true)
    setError('')
    try {
      alGuardar(
        await window.api.registrarPase({
          cedula: persona.cedula,
          destinoId: destino,
          fecha: fecha.format('YYYY-MM-DD'),
          documento,
          observacion,
          equipos: entregas
        })
      )
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal
      open
      title="Registrar pase"
      width={760}
      okText="Registrar pase"
      cancelText="Cancelar"
      maskClosable={false}
      okButtonProps={{ disabled: !listo, loading: guardando }}
      onOk={guardar}
      onCancel={alCerrar}
    >
      <Form layout="vertical">
        <Form.Item label="Persona que sale con el pase" required>
          <CampoCedula onPersona={alElegir} soloVigentes />
        </Form.Item>
        {persona && (
          <>
            <Descriptions size="small" bordered column={1} style={{ marginBottom: 16 }}>
              <Descriptions.Item label="Persona">
                {persona.grado} {persona.nombres}
              </Descriptions.Item>
              <Descriptions.Item label="Reparto actual">{persona.reparto}</Descriptions.Item>
            </Descriptions>
            <Space wrap size={16} align="start">
              <Form.Item label="Reparto de destino" required>
                <Select
                  showSearch
                  aria-label="Reparto de destino"
                  style={{ width: 260 }}
                  optionFilterProp="label"
                  placeholder="Elija el reparto"
                  value={destino}
                  onChange={setDestino}
                  options={repartos
                    .filter((r) => r.id !== persona.repartoId)
                    .map((r) => ({ value: r.id, label: r.nombre }))}
                />
              </Form.Item>
              <Form.Item label="Fecha del pase" required>
                <DatePicker
                  aria-label="Fecha del pase"
                  format="DD/MM/YYYY"
                  value={fecha}
                  onChange={(f: Dayjs | null) => setFecha(f)}
                />
              </Form.Item>
              <Form.Item label="Documento (opcional)">
                <Input
                  aria-label="Documento"
                  maxLength={100}
                  style={{ width: 220 }}
                  value={documento}
                  onChange={(e) => setDocumento(e.target.value)}
                />
              </Form.Item>
            </Space>
            <Form.Item label="Sus equipos">
              {suyos === null ? (
                <Typography.Text type="secondary">Buscando sus equipos…</Typography.Text>
              ) : suyos.length === 0 ? (
                <Typography.Text type="secondary">No tiene equipos a su nombre.</Typography.Text>
              ) : (
                <EquiposDelPase equipos={suyos} elegido={elegido} cambiar={cambiar} />
              )}
            </Form.Item>
            <Form.Item label="Observación (opcional)" style={{ marginBottom: 0 }}>
              <Input.TextArea
                aria-label="Observación"
                rows={2}
                maxLength={500}
                value={observacion}
                onChange={(e) => setObservacion(e.target.value)}
              />
            </Form.Item>
          </>
        )}
      </Form>
      {error && <Alert type="error" showIcon title={error} style={{ marginTop: 16 }} />}
    </Modal>
  )
}

// Los equipos que quedaron a nombre de la persona cuando se registro el pase
export function EntregarEquipos({
  pase,
  alCerrar,
  alGuardar
}: {
  pase: Pase
  alCerrar: () => void
  alGuardar: (movimientos: number[]) => void
}): React.JSX.Element {
  const [elegido, setElegido] = useState<Elegido>({})
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const cambiar = useCallback(
    (id: number, e: EleccionEquipo): void => setElegido((a) => ({ ...a, [id]: e })),
    []
  )
  const entregas = entregasDe(pase.pendientes, elegido)

  async function guardar(): Promise<void> {
    if (!entregas?.length) return
    setGuardando(true)
    setError('')
    try {
      alGuardar(await window.api.entregarEquiposPase(pase.cedula, pase.id, entregas))
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal
      open
      title={`Equipos de ${pase.persona}`}
      width={760}
      okText="Guardar"
      cancelText="Cancelar"
      maskClosable={false}
      okButtonProps={{ disabled: !entregas?.length, loading: guardando }}
      onOk={guardar}
      onCancel={alCerrar}
    >
      <EquiposDelPase equipos={pase.pendientes} elegido={elegido} cambiar={cambiar} />
      {error && <Alert type="error" showIcon title={error} style={{ marginTop: 16 }} />}
    </Modal>
  )
}
