import { useEffect, useState } from 'react'
import {
  Alert,
  App,
  Button,
  Card,
  Descriptions,
  Form,
  Result,
  Select,
  Space,
  Statistic,
  Table,
  Tabs,
  Tag,
  Typography
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useNavigate } from 'react-router'
import type {
  CambioInventario,
  CargaInventarioPreparada,
  ErrorInventario,
  ItemEscalafon,
  VistaPreviaInventario
} from '../../../../../shared/tipos'
import { limpiarError } from '../../../utils/formato'

// Cargar inventario (Control de equipos, migración 033): se elige el reparto, después el Excel o
// CSV del inventario (la hoja "Equipos Informáticos" de la plantilla de activos, o lo que exporte
// OCS Inventory). Primero se ve el resumen; no se cambia nada hasta pulsar "Aplicar".
// Los responsables se buscan en el escalafón por su nombre: los que no se encuentran (o coinciden
// con varias personas) quedan en "Equipos sin responsable" para asignarlos a mano.

const COLOR_ACCION: Record<CambioInventario['accion'], string> = {
  NUEVO: 'green',
  ACTUALIZADO: 'blue',
  'SIN CAMBIOS': 'default'
}

function Cifras({ v, errores }: { v: VistaPreviaInventario; errores: number }): React.JSX.Element {
  return (
    <Space wrap size="large" style={{ marginBottom: 16 }}>
      <Statistic title="Equipos en el archivo" value={v.filasValidas} />
      <Statistic title="Nuevos" value={v.nuevos} />
      <Statistic title="Cambian" value={v.actualizados} />
      <Statistic title="Sin cambios" value={v.sinCambios} />
      <Statistic title="Sin responsable" value={v.sinResponsable} />
      <Statistic title="Del reparto que no vienen" value={v.noAparecen} />
      <Statistic title="Filas con error" value={errores} />
    </Space>
  )
}

function CargarInventario(): React.JSX.Element {
  const { modal, message } = App.useApp()
  const navegar = useNavigate()
  const [repartos, setRepartos] = useState<ItemEscalafon[]>([])
  const [repartoId, setRepartoId] = useState<number | undefined>()
  const [preparada, setPreparada] = useState<CargaInventarioPreparada | null>(null)
  const [aplicada, setAplicada] = useState<VistaPreviaInventario | null>(null)
  const [ocupado, setOcupado] = useState<'leyendo' | 'aplicando' | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    window.api
      .listarRepartos()
      .then(setRepartos)
      .catch((err) => setError(`No se pudo cargar la lista de repartos: ${limpiarError(err)}`))
  }, [])

  async function elegir(): Promise<void> {
    if (!repartoId) return
    setOcupado('leyendo')
    setError('')
    setAplicada(null)
    try {
      const resultado = await window.api.elegirInventario(repartoId)
      if (resultado) setPreparada(resultado)
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setOcupado(null)
    }
  }

  async function descartar(): Promise<void> {
    if (!preparada) return
    await window.api.descartarInventario(preparada.vistaPrevia.carga).catch(() => {})
    setPreparada(null)
  }

  function aplicar(): void {
    if (!preparada) return
    const v = preparada.vistaPrevia
    modal.confirm({
      title: `¿Aplicar el inventario a ${preparada.reparto}?`,
      content: `Se agregan ${v.nuevos} equipos nuevos y se actualizan ${v.actualizados}. Los ${v.noAparecen} equipos del reparto que no vienen en el archivo no se tocan.`,
      okText: 'Sí, aplicar',
      cancelText: 'Volver',
      onOk: async () => {
        setOcupado('aplicando')
        try {
          setAplicada(await window.api.aplicarInventario(v.carga))
          setPreparada(null)
          message.success('Inventario aplicado')
        } catch (err) {
          setError(limpiarError(err))
        } finally {
          setOcupado(null)
        }
      }
    })
  }

  const columnasCambios: ColumnsType<CambioInventario> = [
    { title: 'ID EQUIPO', dataIndex: 'codigo', width: 170 },
    {
      title: 'Qué pasa',
      dataIndex: 'accion',
      width: 130,
      filters: (['NUEVO', 'ACTUALIZADO', 'SIN CAMBIOS'] as const).map((a) => ({
        text: a,
        value: a
      })),
      onFilter: (valor, c) => c.accion === valor,
      render: (a: CambioInventario['accion']) => <Tag color={COLOR_ACCION[a]}>{a}</Tag>
    },
    {
      title: 'Responsable',
      key: 'responsable',
      filters: [
        { text: 'Encontrado en el escalafón', value: 'si' },
        { text: 'Sin responsable', value: 'no' }
      ],
      onFilter: (valor, c) => (valor === 'si') === (c.responsableCedula !== null),
      render: (_: unknown, c) => (
        <>
          {c.responsableTexto ?? '-'}{' '}
          {c.responsableCedula ? (
            <Tag color="green">C.I. {c.responsableCedula}</Tag>
          ) : (
            <Tag color="gold">Sin responsable</Tag>
          )}
        </>
      )
    },
    { title: 'Detalle', dataIndex: 'detalle', render: (d: string | null) => d ?? '-' }
  ]

  const columnasErrores: ColumnsType<ErrorInventario> = [
    { title: 'Fila', dataIndex: 'fila', width: 80 },
    { title: 'ID EQUIPO', dataIndex: 'codigo', width: 170, render: (c: string) => c || '-' },
    { title: 'Motivo', dataIndex: 'motivo' }
  ]

  return (
    <Card
      title="Cargar inventario"
      extra={
        preparada && (
          <Space>
            <Button onClick={descartar} disabled={ocupado !== null}>
              Descartar
            </Button>
            <Button type="primary" onClick={aplicar} loading={ocupado === 'aplicando'}>
              Aplicar
            </Button>
          </Space>
        )
      }
    >
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

      {aplicada && (
        <Result
          status="success"
          title="Inventario aplicado"
          subTitle={`${aplicada.nuevos} equipos nuevos y ${aplicada.actualizados} actualizados. ${aplicada.sinResponsable} quedaron sin responsable.`}
          extra={
            aplicada.sinResponsable > 0 && (
              <Button type="primary" onClick={() => navegar('/equipos-sin-responsable')}>
                Asignar responsables
              </Button>
            )
          }
        />
      )}

      {!preparada && !aplicada && (
        <>
          <Typography.Paragraph>
            Elija el reparto de los equipos y después el Excel (.xlsx) o CSV del inventario. Primero
            verá un resumen; <b>no se cambia nada hasta que presione &quot;Aplicar&quot;</b>.
          </Typography.Paragraph>
          <Typography.Paragraph type="secondary">
            Debe tener una fila de títulos con ID EQUIPO y al menos SERIAL, MARCA o MODELO (y, si
            hay, MAC, IP, SISTEMA OPERATIVO, PROCESADOR, MEMORIA, UBICACIÓN, ÁREA ASIGNADA,
            RESPONSABLE). Con la plantilla de activos de información toma sola la hoja de equipos.
          </Typography.Paragraph>
          <Form layout="vertical" style={{ maxWidth: 420 }}>
            <Form.Item label="Reparto de los equipos" required>
              <Select
                showSearch
                value={repartoId}
                onChange={setRepartoId}
                optionFilterProp="label"
                placeholder="Elija el reparto"
                options={repartos.map((r) => ({ value: r.id, label: r.nombre }))}
              />
            </Form.Item>
          </Form>
          <Button
            type="primary"
            disabled={!repartoId}
            loading={ocupado === 'leyendo'}
            onClick={elegir}
          >
            Elegir el Excel o CSV…
          </Button>
        </>
      )}

      {preparada && (
        <>
          <Descriptions size="small" column={2} style={{ marginBottom: 16 }}>
            <Descriptions.Item label="Archivo">{preparada.archivo}</Descriptions.Item>
            <Descriptions.Item label="Reparto">{preparada.reparto}</Descriptions.Item>
          </Descriptions>
          <Cifras v={preparada.vistaPrevia} errores={preparada.totalErrores} />
          {preparada.vistaPrevia.sinResponsable > 0 && (
            <Alert
              type="info"
              showIcon
              style={{ marginBottom: 16 }}
              title={`${preparada.vistaPrevia.sinResponsable} equipos no tienen un responsable que se encuentre en el escalafón (no está o coincide con varias personas). Después de aplicar, asígnelos en "Equipos sin responsable".`}
            />
          )}
          <Tabs
            items={[
              {
                key: 'cambios',
                label: `Equipos (${preparada.cambios.length})`,
                children: (
                  <Table<CambioInventario>
                    rowKey="codigo"
                    size="small"
                    dataSource={preparada.cambios}
                    columns={columnasCambios}
                    pagination={{ pageSize: 50, showSizeChanger: false }}
                  />
                )
              },
              {
                key: 'errores',
                label: `Filas con error (${preparada.totalErrores})`,
                children: (
                  <Table<ErrorInventario>
                    rowKey={(e) => `${e.fila}`}
                    size="small"
                    dataSource={preparada.errores}
                    columns={columnasErrores}
                    pagination={{ pageSize: 50, showSizeChanger: false }}
                    locale={{ emptyText: 'Ninguna: todas las filas están bien.' }}
                  />
                )
              }
            ]}
          />
        </>
      )}
    </Card>
  )
}

export default CargarInventario
