import AyudaControl from '../../components/AyudaControl'
import BotonConAyuda from '../../components/BotonConAyuda'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Button,
  Alert,
  App,
  Col,
  Input,
  Modal,
  Progress,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Typography
} from 'antd'
import type {
  CandidatoSolicitante,
  FiltroHabilitacion,
  ItemEscalafon,
  Persona,
  ResultadoHabilitacion,
  VistaHabilitacion
} from '../../../../shared/tipos'
import CampoCedula from '../../components/CampoCedula'
import { limpiarError } from '../../utils/formato'
import dibujoActivar from '../../assets/menu/activar-cuentas.svg'
import '../Inicio.css'
import './CuentasSolicitantes.css'

interface Props {
  alCambiar: () => Promise<void>
}

export default function HabilitarSolicitantes({ alCambiar }: Props): React.JSX.Element {
  const { modal } = App.useApp()
  const [abierta, setAbierta] = useState(false)
  const [tipo, setTipo] = useState<FiltroHabilitacion['tipo']>('reparto')
  const [repartos, setRepartos] = useState<ItemEscalafon[]>([])
  const [repartoId, setRepartoId] = useState<number | undefined>()
  const [directorías, setDirectorías] = useState<ItemEscalafon[]>([])
  const [directoriaId, setDirectoriaId] = useState<number | undefined>()
  const [vista, setVista] = useState<VistaHabilitacion | null>(null)
  const [seleccion, setSeleccion] = useState<React.Key[]>([])
  const [busqueda, setBusqueda] = useState('')
  const [cargando, setCargando] = useState(false)
  const [procesando, setProcesando] = useState(false)
  const [error, setError] = useState('')
  const [procesadas, setProcesadas] = useState(0)
  const [total, setTotal] = useState(0)
  const [resultado, setResultado] = useState<ResultadoHabilitacion | null>(null)
  const [detenido, setDetenido] = useState(false)
  const [solicitoDetener, setSolicitoDetener] = useState(false)
  const detener = useRef(false)
  const vivo = useRef(true)
  const ocupado = useRef(false)
  const consulta = useRef(0)
  useEffect(() => {
    vivo.current = true
    return () => {
      vivo.current = false
      detener.current = true
    }
  }, [])
  const limpiarVista = useCallback((): void => {
    consulta.current++
    setCargando(false)
    setVista(null)
    setSeleccion([])
    setResultado(null)
    setError('')
    setBusqueda('')
  }, [])
  // Especificacion UX (2026-11-30): la lista se carga sola al elegir el reparto, la directoria o
  // la persona; ya no hay boton "Consultar personas" (salvo "Todo el personal", que es grande)
  const consultar = useCallback(async (filtro: FiltroHabilitacion): Promise<void> => {
    const numero = ++consulta.current
    setCargando(true)
    setVista(null)
    setSeleccion([])
    setResultado(null)
    setError('')
    try {
      const datos = await window.api.prepararHabilitacionSolicitantes(filtro)
      if (!vivo.current || consulta.current !== numero) return
      setVista(datos)
      setSeleccion(datos.personas.filter((p) => !p.tieneCuenta).map((p) => p.cedula))
    } catch (err) {
      if (vivo.current && consulta.current === numero) setError(limpiarError(err))
    } finally {
      if (vivo.current && consulta.current === numero) setCargando(false)
    }
  }, [])
  const alElegirPersona = useCallback(
    (p: Persona | null): void => {
      if (!ocupado.current) {
        limpiarVista()
        if (p) void consultar({ tipo: 'individual', cedula: p.cedula })
      }
    },
    [limpiarVista, consultar]
  )
  async function abrir(): Promise<void> {
    limpiarVista()
    setRepartoId(undefined)
    setDirectoriaId(undefined)
    setAbierta(true)
    setCargando(true)
    try {
      const [directoríasDisponibles, repartosDisponibles] = await Promise.all([
        window.api.listarDirectorias(),
        window.api.listarRepartos()
      ])
      if (vivo.current) {
        setDirectorías(directoríasDisponibles)
        setRepartos(repartosDisponibles)
      }
    } catch (err) {
      if (vivo.current) setError(limpiarError(err))
    } finally {
      if (vivo.current) setCargando(false)
    }
  }
  function cerrar(): void {
    if (!ocupado.current) {
      consulta.current++
      setAbierta(false)
      limpiarVista()
    }
  }
  async function habilitar(): Promise<void> {
    if (!vista || ocupado.current || !seleccion.length) return
    ocupado.current = true
    detener.current = false
    setProcesando(true)
    setDetenido(false)
    setSolicitoDetener(false)
    setError('')
    setResultado(null)
    setProcesadas(0)
    const ids = seleccion.map(String)
    setTotal(ids.length)
    const suma: ResultadoHabilitacion = { creadas: 0, existentes: 0, noVigentes: 0 }
    let completadas = 0
    try {
      for (let inicio = 0; inicio < ids.length && !detener.current; inicio += 25) {
        const lote = ids.slice(inicio, inicio + 25)
        const r = await window.api.habilitarLoteSolicitantes(vista.id, lote)
        suma.creadas += r.creadas
        suma.existentes += r.existentes
        suma.noVigentes += r.noVigentes
        completadas += lote.length
        if (vivo.current) {
          setProcesadas(completadas)
          setSeleccion((anteriores) => anteriores.filter((c) => !lote.includes(String(c))))
        }
      }
      if (vivo.current) setDetenido(detener.current && completadas < ids.length)
    } catch (err) {
      if (vivo.current)
        setError(
          `El proceso se detuvo. ${limpiarError(err)} Consulte la lista antes de volver a intentarlo.`
        )
    } finally {
      ocupado.current = false
      if (vivo.current) {
        setProcesando(false)
        setResultado(suma)
        void alCambiar()
      }
    }
  }
  function confirmar(): void {
    const cantidad = seleccion.length
    modal.confirm({
      title: `Habilitar ${cantidad} ${cantidad === 1 ? 'usuario' : 'usuarios'}`,
      content:
        'Se crearán cuentas para las personas seleccionadas. La clave inicial será la cédula y deberán cambiarla al ingresar. Las cuentas existentes conservarán su clave y su estado.',
      okText: 'Habilitar seleccionados',
      cancelText: 'Revisar lista',
      onOk: () => {
        void habilitar()
      }
    })
  }
  const existentes = vista?.personas.filter((p) => p.tieneCuenta).length ?? 0
  const personas = (vista?.personas ?? []).filter((p) =>
    `${p.nombre} ${p.cedula} ${p.reparto} ${p.directoria ?? ''}`
      .toLocaleLowerCase('es')
      .includes(busqueda.trim().toLocaleLowerCase('es'))
  )
  return (
    <>
      <button
        type="button"
        className="inicio-tarjeta inicio-tarjeta-dibujo cuentas-activar"
        onClick={abrir}
      >
        <img src={dibujoActivar} alt="" draggable={false} />
        <span className="inicio-tarjeta-nombre">Activar cuentas de personal</span>
        <span className="inicio-tarjeta-detalle">Elegir quiénes podrán entrar a pedir tickets</span>
      </button>
      <Modal
        open={abierta}
        title="Activar cuentas de personal"
        width="min(720px, 95vw)"
        style={{ top: 24 }}
        styles={{
          body: {
            maxHeight: procesando || resultado ? 'calc(100vh - 330px)' : 'calc(100vh - 190px)',
            overflowY: 'auto'
          }
        }}
        destroyOnHidden
        closable={!procesando}
        keyboard={!procesando}
        mask={{ closable: !procesando }}
        onCancel={cerrar}
        footer={
          <div>
            {procesando && (
              <div role="status" aria-live="polite" style={{ textAlign: 'left', marginBottom: 12 }}>
                <Typography.Text strong>
                  {solicitoDetener ? 'Finalizando el lote actual...' : 'Habilitando usuarios...'}
                </Typography.Text>
                <Progress percent={total ? Math.round((procesadas / total) * 100) : 0} />
                <Typography.Text>
                  {procesadas} de {total} personas procesadas.
                </Typography.Text>
                <div></div>
              </div>
            )}
            {resultado && (
              <Alert
                type={error || detenido ? 'warning' : 'success'}
                showIcon
                style={{ marginBottom: 12, textAlign: 'left' }}
                title={
                  detenido
                    ? 'Proceso detenido'
                    : error
                      ? 'Proceso incompleto'
                      : 'Habilitación terminada'
                }
                description={`${resultado.creadas} cuentas nuevas, ${resultado.existentes} cuentas existentes conservadas y ${resultado.noVigentes} personas omitidas por no estar vigentes. Consulte de nuevo para revisar la lista actual.`}
              />
            )}
            <div className="pie-formulario" style={{ marginTop: 0 }}>
              <Button disabled={procesando} onClick={cerrar}>
                Cerrar
              </Button>
              {procesando ? (
                <BotonConAyuda
                  ayuda="Termina el grupo que se está procesando y detiene los siguientes. Las cuentas ya creadas se conservan."
                  disabled={solicitoDetener}
                  onClick={() => {
                    detener.current = true
                    setSolicitoDetener(true)
                  }}
                >
                  {solicitoDetener ? 'Deteniendo...' : 'Detener después del lote actual'}
                </BotonConAyuda>
              ) : (
                <BotonConAyuda
                  ayuda="Revisa y confirma la creación de cuentas para las personas marcadas; no cambia las cuentas que ya existen."
                  type="primary"
                  disabled={cargando || !seleccion.length || !!resultado}
                  onClick={confirmar}
                >
                  Activar ({seleccion.length})
                </BotonConAyuda>
              )}
            </div>
          </div>
        }
      >
        {/* El mismo recuadro de campos que los filtros de Cuentas del personal */}
        <div className="cuentas-filtros">
          <Row gutter={[16, 12]}>
            <Col xs={24} md={12}>
              <label htmlFor="activar-tipo" className="cuentas-filtro">
                Activar por
              </label>

              <Select
                id="activar-tipo"
                style={{ width: '100%', marginTop: 4 }}
                disabled={procesando || cargando}
                value={tipo}
                onChange={(valor) => {
                  setTipo(valor)
                  setRepartoId(undefined)
                  setDirectoriaId(undefined)
                  limpiarVista()
                }}
                options={[
                  { value: 'reparto', label: 'Por reparto' },
                  { value: 'directoria', label: 'Por directoría' },
                  { value: 'individual', label: 'Una persona' },
                  { value: 'todos', label: 'Todo el personal vigente' }
                ]}
              />
            </Col>
            <Col xs={24} md={tipo === 'reparto' || tipo === 'directoria' ? 12 : 24}>
              {tipo === 'reparto' && (
                <>
                  <label htmlFor="activar-reparto" className="cuentas-filtro">
                    Reparto
                  </label>
                  <AyudaControl ayuda="Elija el reparto del escalafón. Para Comando General use COMG. Después revise las personas seleccionadas.">
                    <Select
                      id="activar-reparto"
                      style={{ width: '100%', marginTop: 4 }}
                      disabled={procesando || cargando}
                      showSearch
                      optionFilterProp="label"
                      placeholder="Elija el reparto o unidad"
                      value={repartoId}
                      onChange={(id) => {
                        setRepartoId(id)
                        limpiarVista()
                        void consultar({ tipo: 'reparto', repartoId: id })
                      }}
                      options={repartos.map((r) => ({
                        value: r.id,
                        label: r.nombre === 'COMG' ? 'COMG - Comando General' : r.nombre
                      }))}
                    />
                  </AyudaControl>
                </>
              )}
              {tipo === 'directoria' && (
                <>
                  <label htmlFor="activar-directoria" className="cuentas-filtro">
                    Directoría
                  </label>
                  <Select
                    id="activar-directoria"
                    style={{ width: '100%', marginTop: 4 }}
                    disabled={procesando || cargando}
                    showSearch
                    optionFilterProp="label"
                    placeholder="Elija la directoría"
                    value={directoriaId}
                    onChange={(id) => {
                      setDirectoriaId(id)
                      limpiarVista()
                      void consultar({ tipo: 'directoria', directoriaId: id === 0 ? null : id })
                    }}
                    options={[
                      ...directorías.map((d) => ({ value: d.id, label: d.nombre })),
                      { value: 0, label: 'Sin directoría asignada' }
                    ]}
                  />
                </>
              )}
              {tipo === 'individual' && (
                <fieldset
                  disabled={procesando || cargando}
                  style={{ border: 0, padding: 0, margin: 0 }}
                >
                  <CampoCedula soloVigentes onPersona={alElegirPersona} />
                </fieldset>
              )}
              {tipo === 'todos' && (
                <Space direction="vertical" size={8}>
                  <Typography.Text>
                    Incluye todas las personas vigentes, tengan o no una directoría asignada. Es una
                    lista grande: se carga al pedirla.
                  </Typography.Text>
                  <Button
                    loading={cargando}
                    disabled={procesando}
                    onClick={() => void consultar({ tipo: 'todos' })}
                  >
                    Ver todo el personal vigente
                  </Button>
                </Space>
              )}
            </Col>
            {vista && vista.personas.length > 1 && (
              <Col xs={24}>
                <label htmlFor="activar-busqueda" className="cuentas-filtro">
                  Nombre o cédula
                </label>
                <Input
                  id="activar-busqueda"
                  allowClear
                  placeholder="Buscar en la lista por nombre, cédula, reparto o directoría"
                  value={busqueda}
                  disabled={procesando}
                  onChange={(e) => setBusqueda(e.target.value)}
                  style={{ marginTop: 4 }}
                />
              </Col>
            )}
          </Row>
          {vista && (
            <Typography.Text type="secondary" style={{ display: 'block', marginTop: 12 }}>
              {vista.personas.length} personas encontradas. {seleccion.length} seleccionadas.{' '}
              {existentes} con cuenta existente (se conservarán).
            </Typography.Text>
          )}
        </div>
        {cargando && vista === null && tipo !== 'todos' && (
          <Typography.Text type="secondary" style={{ display: 'block', marginTop: 12 }}>
            Cargando la lista…
          </Typography.Text>
        )}
        {error && <Alert style={{ marginTop: 12 }} type="error" showIcon title={error} />}
        {vista && (
          <>
            {tipo === 'directoria' && vista.personas.length === 0 && (
              <Typography.Paragraph type="secondary" style={{ marginTop: 12 }}>
                {'No hay personas asignadas a esta directoría en el escalafón.'}
                <br />
                {
                  'Puede buscarlas por reparto o de forma individual. Por ejemplo, Comando General corresponde al reparto COMG.'
                }
              </Typography.Paragraph>
            )}
            <Table<CandidatoSolicitante>
              style={{ marginTop: 16 }}
              rowKey="cedula"
              size="small"
              dataSource={personas}
              pagination={{ pageSize: 15, showSizeChanger: false }}
              scroll={{ y: 340, x: 640 }}
              rowSelection={{
                selectedRowKeys: seleccion,
                preserveSelectedRowKeys: true,
                onChange: (claves) => setSeleccion(claves),
                getCheckboxProps: (p) => ({ disabled: p.tieneCuenta || procesando || !!resultado })
              }}
              columns={[
                { title: 'Cédula', dataIndex: 'cedula', width: 110 },
                { title: 'Nombre', dataIndex: 'nombre', ellipsis: true },
                { title: 'Reparto', dataIndex: 'reparto', width: 90 },
                {
                  title: 'Directoría',
                  dataIndex: 'directoria',
                  render: (d) => d ?? 'Sin asignar',
                  width: 120,
                  ellipsis: true
                },
                {
                  title: 'Cuenta',
                  width: 130,
                  render: (_, p) => (
                    <Tag>
                      {p.tieneCuenta ? (p.activo ? 'Ya tiene cuenta' : 'Desactivada') : 'Nueva'}
                    </Tag>
                  )
                }
              ]}
            />
          </>
        )}
      </Modal>
    </>
  )
}
