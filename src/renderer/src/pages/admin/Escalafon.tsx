import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  App,
  Button,
  Card,
  Checkbox,
  Descriptions,
  Modal,
  Space,
  Statistic,
  Table,
  Tag,
  Typography
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type {
  AccionEscalafon,
  CambioEscalafon,
  CargaEscalafon,
  CargaPreparada,
  ErrorEscalafon,
  RecordatorioEscalafon,
  VistaPreviaEscalafon
} from '../../../../shared/tipos'
import { fechaHora, limpiarError, soloFecha } from '../../utils/formato'

// "Actualizar la base", opción "Actualizar escalafón" (solo administrador, migración 021).
// El escalafón lo maneja Desarrollo de Software; aquí se carga el Excel que entreguen (unas 2 veces al
// año) en 3 pasos:
// 1. Elegir el Excel: se lee, se revisa cada fila y se carga en una tabla de paso. No cambia nada.
// 2. Revisar el resumen: nuevos, actualizados, reactivados, no vigentes, eliminados y filas con error.
// 3. Aplicar: todo o nada. Queda registrado quién lo hizo, cuándo y qué cambió.
// Quien ya no consta y tiene tickets queda NO vigente (no puede generar tickets); quien no consta y
// no tiene nada se elimina.

const COLOR_ACCION: Record<AccionEscalafon, string> = {
  NUEVO: 'green',
  ACTUALIZADO: 'blue',
  REACTIVADO: 'cyan',
  'NO VIGENTE': 'orange',
  ELIMINADO: 'red'
}

const columnasCambios: ColumnsType<CambioEscalafon> = [
  {
    title: 'Qué pasa',
    dataIndex: 'accion',
    width: 130,
    render: (accion: AccionEscalafon) => <Tag color={COLOR_ACCION[accion]}>{accion}</Tag>,
    filters: Object.keys(COLOR_ACCION).map((a) => ({ text: a, value: a })),
    onFilter: (valor, fila) => fila.accion === valor
  },
  { title: 'Cédula', dataIndex: 'cedula', width: 120 },
  { title: 'Nombres', dataIndex: 'nombres' },
  { title: 'Detalle', dataIndex: 'detalle', render: (d: string | null) => d || '-' }
]

const columnasErrores: ColumnsType<ErrorEscalafon> = [
  { title: 'Fila', dataIndex: 'fila', width: 80 },
  { title: 'Cédula', dataIndex: 'cedula', width: 130, render: (c: string) => c || '-' },
  { title: 'Motivo', dataIndex: 'motivo' }
]

// Los números del resumen, en el mismo orden antes y después de aplicar
function Resumen({ r }: { r: VistaPreviaEscalafon }): React.JSX.Element {
  return (
    <Space size="large" wrap>
      <Statistic title="Nuevos" value={r.nuevos} />
      <Statistic title="Actualizados" value={r.actualizados} />
      <Statistic title="Reactivados" value={r.reactivados} />
      <Statistic title="Sin cambios" value={r.sinCambios} />
      <Statistic title="Pasan a no vigentes" value={r.noVigentes} />
      <Statistic title="Se eliminan" value={r.eliminados} />
    </Space>
  )
}

function Escalafon(): React.JSX.Element {
  const { message, modal } = App.useApp()
  const [cargas, setCargas] = useState<CargaEscalafon[]>([])
  const [aviso, setAviso] = useState<RecordatorioEscalafon | null>(null)
  const [preparada, setPreparada] = useState<CargaPreparada | null>(null)
  const [cambios, setCambios] = useState<CambioEscalafon[]>([])
  const [confirmoCompleto, setConfirmoCompleto] = useState(false)
  const [ocupado, setOcupado] = useState<'leyendo' | 'aplicando' | null>(null)
  const [error, setError] = useState('')
  // Detalle de una carga anterior
  const [detalle, setDetalle] = useState<{
    carga: CargaEscalafon
    filas: CambioEscalafon[]
  } | null>(null)

  const cargarHistorial = useCallback(async (): Promise<void> => {
    try {
      const [lista, recordatorio] = await Promise.all([
        window.api.cargasEscalafon(),
        window.api.recordatorioEscalafon()
      ])
      setCargas(lista)
      setAviso(recordatorio)
    } catch (err) {
      setError(`No se pudo cargar el historial: ${limpiarError(err)}`)
    }
  }, [])

  useEffect(() => {
    // La primera carga va en una promesa: React no quiere cambios de estado directos en el efecto
    Promise.resolve().then(cargarHistorial)
  }, [cargarHistorial])

  async function elegir(): Promise<void> {
    setError('')
    setOcupado('leyendo')
    try {
      const resultado = await window.api.elegirExcelEscalafon()
      if (!resultado) return
      setCambios(await window.api.cambiosEscalafon(resultado.vistaPrevia.carga))
      setConfirmoCompleto(false)
      setPreparada(resultado)
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setOcupado(null)
    }
  }

  async function descartar(): Promise<void> {
    if (!preparada) return
    try {
      await window.api.descartarEscalafon(preparada.vistaPrevia.carga)
    } catch {
      // Si no se pudo descartar, la próxima carga la reemplaza igual
    }
    setPreparada(null)
    setCambios([])
  }

  function aplicar(): void {
    if (!preparada) return
    const r = preparada.vistaPrevia
    modal.confirm({
      title: '¿Aplicar el escalafón nuevo?',
      width: 560,
      content: (
        <>
          <p>
            Archivo: <b>{preparada.archivo}</b>
          </p>
          <ul style={{ paddingLeft: 20 }}>
            <li>{r.nuevos} personas nuevas</li>
            <li>{r.actualizados} con datos actualizados</li>
            <li>{r.reactivados} reactivadas</li>
            <li>{r.noVigentes} pasan a no vigentes (ya no podrán generar tickets)</li>
            <li>
              <b>{r.eliminados} se eliminan</b> (no constan y no tienen tickets)
            </li>
          </ul>
          <p>Se aplica todo de una vez. Queda registrado con su usuario.</p>
        </>
      ),
      okText: 'Sí, aplicar',
      cancelText: 'Revisar',
      onOk: async () => {
        setOcupado('aplicando')
        try {
          const hecho = await window.api.aplicarEscalafon(r.carga, confirmoCompleto)
          setPreparada(null)
          setCambios([])
          message.success(
            `Escalafón actualizado: ${hecho.nuevos} nuevos, ${hecho.actualizados} actualizados, ${hecho.noVigentes} no vigentes y ${hecho.eliminados} eliminados`
          )
          await cargarHistorial()
        } catch (err) {
          setError(`No se aplicó nada: ${limpiarError(err)}`)
        } finally {
          setOcupado(null)
        }
      }
    })
  }

  async function verDetalle(carga: CargaEscalafon): Promise<void> {
    try {
      setDetalle({ carga, filas: await window.api.detalleCargaEscalafon(carga.id) })
    } catch (err) {
      setError(`No se pudo traer el detalle: ${limpiarError(err)}`)
    }
  }

  const columnasHistorial: ColumnsType<CargaEscalafon> = [
    { title: 'Fecha', dataIndex: 'aplicadaEn', width: 150, render: (f: string) => fechaHora(f) },
    { title: 'Archivo', dataIndex: 'archivo' },
    { title: 'Administrador', dataIndex: 'administrador', width: 130 },
    { title: 'Personas', dataIndex: 'filasValidas', width: 90 },
    { title: 'Nuevos', dataIndex: 'nuevos', width: 80 },
    { title: 'Actualizados', dataIndex: 'actualizados', width: 110 },
    { title: 'No vigentes', dataIndex: 'noVigentes', width: 100 },
    { title: 'Eliminados', dataIndex: 'eliminados', width: 100 },
    {
      title: '',
      width: 110,
      // La carga inicial no tiene detalle: es el escalafón con el que se empezó
      render: (_v, fila) =>
        fila.administrador === 'inicial' ? null : (
          <Button size="small" onClick={() => verDetalle(fila)}>
            Ver detalle
          </Button>
        )
    }
  ]

  const r = preparada?.vistaPrevia
  const puedeAplicar = !!r && (!r.pocos || confirmoCompleto) && ocupado === null

  return (
    <Card title="Actualizar escalafón">
      {aviso?.toca && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          title={
            aviso.ultima
              ? `Ya toca actualizar el escalafón: la última actualización fue el ${soloFecha(aviso.ultima)} (hace más de ${aviso.meses} meses).`
              : 'Todavía no se ha cargado ningún escalafón.'
          }
        />
      )}

      {!preparada && (
        <>
          <Typography.Paragraph>
            Elija el Excel del escalafón que entregó Desarrollo de Software. Primero verá un resumen
            de los cambios; <b>no se cambia nada hasta que presione &quot;Aplicar&quot;</b>.
          </Typography.Paragraph>
          <Typography.Paragraph type="secondary">
            Quien ya no consta y tiene tickets queda <b>no vigente</b>: se conservan sus tickets,
            pero ya no puede generar nuevos. Quien ya no consta y no tiene tickets se elimina. Si
            alguien vuelve a aparecer en otro Excel, se reactiva solo.
          </Typography.Paragraph>
          <Button type="primary" loading={ocupado === 'leyendo'} onClick={elegir}>
            Elegir el Excel…
          </Button>
        </>
      )}

      {preparada && r && (
        <>
          <Descriptions bordered size="small" column={1} style={{ marginBottom: 16 }}>
            <Descriptions.Item label="Archivo">{preparada.archivo}</Descriptions.Item>
            <Descriptions.Item label="Personas válidas en el Excel">
              {r.filasValidas}
            </Descriptions.Item>
            <Descriptions.Item label="Vigentes ahora en la base">
              {r.vigentesActuales}
            </Descriptions.Item>
            <Descriptions.Item label="Filas con error (no se cargan)">
              {preparada.totalErrores}
            </Descriptions.Item>
            {r.gradosNuevos.length > 0 && (
              <Descriptions.Item label="Grados nuevos">
                {r.gradosNuevos.join(', ')}
              </Descriptions.Item>
            )}
            {r.repartosNuevos.length > 0 && (
              <Descriptions.Item label="Repartos nuevos">
                {r.repartosNuevos.join(', ')}
              </Descriptions.Item>
            )}
          </Descriptions>

          <Resumen r={r} />

          {r.pocos && (
            <Alert
              type="error"
              showIcon
              style={{ marginTop: 16 }}
              title={`El Excel trae ${r.filasValidas} personas y ahora hay ${r.vigentesActuales} vigentes. ¿Es el archivo completo?`}
              description={
                <Checkbox
                  checked={confirmoCompleto}
                  onChange={(e) => setConfirmoCompleto(e.target.checked)}
                >
                  Sí, revisé que el archivo está completo y quiero aplicarlo
                </Checkbox>
              }
            />
          )}

          <Space style={{ margin: '16px 0' }}>
            <Button
              type="primary"
              disabled={!puedeAplicar}
              loading={ocupado === 'aplicando'}
              onClick={aplicar}
            >
              Aplicar
            </Button>
            <Button disabled={ocupado !== null} onClick={descartar}>
              Cancelar
            </Button>
          </Space>

          <Typography.Title level={5}>Quiénes cambian ({cambios.length})</Typography.Title>
          <Table
            rowKey="cedula"
            size="small"
            columns={columnasCambios}
            dataSource={cambios}
            pagination={{ pageSize: 10, showSizeChanger: false }}
          />

          {preparada.totalErrores > 0 && (
            <>
              <Typography.Title level={5}>
                Filas con error ({preparada.totalErrores}
                {preparada.totalErrores > preparada.errores.length &&
                  `, se muestran las primeras ${preparada.errores.length}`}
                )
              </Typography.Title>
              <Table
                rowKey="fila"
                size="small"
                columns={columnasErrores}
                dataSource={preparada.errores}
                pagination={{ pageSize: 10, showSizeChanger: false }}
              />
            </>
          )}
        </>
      )}

      {error && <Alert type="error" showIcon style={{ marginTop: 16 }} title={error} />}

      <Typography.Title level={5} style={{ marginTop: 32 }}>
        Actualizaciones anteriores
      </Typography.Title>
      <Table
        rowKey="id"
        size="small"
        columns={columnasHistorial}
        dataSource={cargas}
        pagination={false}
      />

      <Modal
        open={detalle !== null}
        title={
          detalle && `Detalle del ${fechaHora(detalle.carga.aplicadaEn)} (${detalle.carga.archivo})`
        }
        width={900}
        footer={null}
        onCancel={() => setDetalle(null)}
      >
        <Table
          rowKey="cedula"
          size="small"
          columns={columnasCambios}
          dataSource={detalle?.filas ?? []}
          pagination={{ pageSize: 10, showSizeChanger: false }}
        />
      </Modal>
    </Card>
  )
}

export default Escalafon
