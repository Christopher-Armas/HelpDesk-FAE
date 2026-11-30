import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Alert,
  App,
  Button,
  Card,
  Descriptions,
  Input,
  Select,
  Space,
  Table,
  Tabs,
  Typography
} from 'antd'
import { AimOutlined, ArrowLeftOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router'
import TituloWidget from '../../../../components/TituloWidget'
import type { Equipo } from '../../../../../../shared/tipos'
import type { PanelRastreo, PropuestaUbicacion } from '../../../../../../shared/rastreoEquipos'
import { limpiarError } from '../../../../utils/formato'
import { useSesion } from '../../../../utils/sesion'

const normalizar = (v: string): string =>
  v
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
const lugar = (reparto: string, directoria: string | null, seccion: string | null): string =>
  [reparto, directoria || 'Directoría sin asignar', seccion || 'Sección sin asignar'].join(' / ')

// Pantalla propia desde el 2026-11-30 (antes era una ventana del Panel). "Ficha y movimientos"
// vuelve al Panel con la ficha de ese equipo abierta.
export default function RastreoEquipos(): React.JSX.Element {
  const navegar = useNavigate()
  const alCerrar = (): void => {
    navegar('/panel-equipos')
  }
  const alVer = (e: Equipo): void => {
    navegar('/panel-equipos', { state: { buscar: e.codigoTic, abrirId: e.id } })
  }
  const { modal, message } = App.useApp()
  const esAdmin = useSesion()?.rol === 'admin'
  const [datos, setDatos] = useState<PanelRastreo | null>(null)
  const [cargando, setCargando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [texto, setTexto] = useState('')
  const [reparto, setReparto] = useState<number>()
  const [directoria, setDirectoria] = useState<number>()
  const [seccion, setSeccion] = useState<number>()
  const [seleccionadas, setSeleccionadas] = useState<React.Key[]>([])
  const [anteriorId, setAnteriorId] = useState<number>()
  const [nuevoId, setNuevoId] = useState<number>()
  const [motivo, setMotivo] = useState('')
  const [confirmados, setConfirmados] = useState<number[]>([])
  const cargar = useCallback(async (): Promise<void> => {
    setCargando(true)
    setSeleccionadas([])
    try {
      setDatos(await window.api.consultarRastreo())
      setError('')
    } catch (err) {
      setError(limpiarError(err))
      setDatos(null)
    } finally {
      setCargando(false)
    }
  }, [])
  useEffect(() => {
    void Promise.resolve().then(cargar)
  }, [cargar])
  const porCedula = useMemo(() => new Map(datos?.personas.map((p) => [p.cedula, p]) ?? []), [datos])
  const equipos = datos?.equipos ?? []
  const filtrar = (e: Equipo): boolean => {
    const p = e.responsableCedula ? porCedula.get(e.responsableCedula) : undefined
    return (
      (reparto === undefined || e.repartoId === reparto) &&
      (directoria === undefined || (e.directoriaId ?? 0) === directoria) &&
      (seccion === undefined || (e.seccionId ?? 0) === seccion) &&
      normalizar(
        [
          e.codigoTic,
          e.codigo,
          e.serial,
          e.custodio,
          e.responsableCedula,
          e.usuario,
          e.ip,
          e.mac,
          e.reparto,
          e.directoria,
          e.seccion,
          p?.reparto,
          p?.directoria,
          p?.seccion
        ]
          .filter(Boolean)
          .join(' ')
      ).includes(normalizar(texto))
    )
  }
  const visibles = equipos.filter(filtrar)
  const propuestas = (datos?.propuestas ?? []).filter((p) => p.equipos.some(filtrar))
  const opciones = (
    campo: 'reparto' | 'directoria' | 'seccion'
  ): { value: number; label: string }[] => {
    const lista = equipos
      .filter((e) => campo === 'reparto' || reparto === undefined || e.repartoId === reparto)
      .filter(
        (e) =>
          campo !== 'seccion' || directoria === undefined || (e.directoriaId ?? 0) === directoria
      )
    return [
      ...new Map(lista.map((e) => [e[`${campo}Id`] ?? 0, e[campo] || 'Sin asignar'])).entries()
    ]
      .sort((a, b) => a[1].localeCompare(b[1], 'es'))
      .map(([value, label]) => ({ value, label }))
  }
  async function completar(): Promise<void> {
    if (!datos) return
    const elegidas = datos.propuestas.filter(
      (p) => p.aplicable && seleccionadas.includes(p.persona.cedula)
    )
    modal.confirm({
      title: `Completar ubicación de ${elegidas.length} personas`,
      content:
        'Confirme que las ubicaciones del inventario fueron verificadas por TICs. Se completarán únicamente los datos vacíos del personal; no se cambiarán reparto ni datos ya asignados. Quedará registrado en su historial.',
      okText: 'Confirmar y completar',
      cancelText: 'Volver',
      onOk: async () => {
        setGuardando(true)
        try {
          const n = await window.api.completarUbicaciones(
            elegidas.map((p) => ({
              cedula: p.persona.cedula,
              repartoId: p.persona.repartoId,
              directoriaId: p.directoriaId!,
              seccionId: p.seccionId,
              equipos: p.equipos.map((e) => ({ id: e.id, version: datos.versiones[e.id] }))
            }))
          )
          message.success(`Ubicación completada para ${n} personas.`)
          await cargar()
        } catch (err) {
          setError(limpiarError(err))
          throw err
        } finally {
          setGuardando(false)
        }
      }
    })
  }
  const anterior = equipos.find((e) => e.id === anteriorId)
  const nuevo = equipos.find((e) => e.id === nuevoId)
  function reemplazar(): void {
    if (!datos || !anterior?.responsableCedula || !nuevo) return
    const cedula = anterior.responsableCedula
    modal.confirm({
      title: 'Confirmar reemplazo de equipo',
      content: `${anterior.codigoTic} se desvinculará de ${anterior.custodio} y quedará en BODEGA TICS. ${nuevo.codigoTic} se entregará a esa persona en ${lugar(anterior.reparto, anterior.directoria, anterior.seccion)}. Confirme que la entrega se realiza allí.`,
      okText: 'Registrar reemplazo',
      cancelText: 'Volver',
      onOk: async () => {
        setGuardando(true)
        try {
          const movimientos = await window.api.reemplazarEquipo({
            anteriorId: anterior.id,
            nuevoId: nuevo.id,
            anteriorVersion: datos.versiones[anterior.id],
            nuevoVersion: datos.versiones[nuevo.id],
            cedula,
            motivo
          })
          setConfirmados(movimientos)
          setAnteriorId(undefined)
          setNuevoId(undefined)
          setMotivo('')
          message.success(
            'Reemplazo registrado: equipo anterior en bodega y nuevo equipo asignado.'
          )
          await cargar()
        } catch (err) {
          setError(limpiarError(err))
          throw err
        } finally {
          setGuardando(false)
        }
      }
    })
  }
  const etiqueta = (e: Equipo): string =>
    `${e.codigoTic} · ${e.tipo || 'Equipo'} ${e.marca || ''} · ${e.custodio || 'Sin custodio'}`
  return (
    <Card
      title={<TituloWidget icono={<AimOutlined />}>Rastreo de equipos y personal</TituloWidget>}
      extra={
        <Button icon={<ArrowLeftOutlined />} disabled={guardando} onClick={alCerrar}>
          Volver al Panel de equipos
        </Button>
      }
    >
      <Typography.Paragraph type="secondary">
        Ubicaciones registradas en el inventario y el escalafón. TICs debe confirmar cada traslado
        físico.
      </Typography.Paragraph>
      <Space wrap style={{ marginBottom: 16 }}>
        <Button loading={cargando} disabled={guardando} onClick={cargar}>
          Actualizar rastreo
        </Button>
        <Typography.Text>
          {equipos.length} equipos · {datos?.personas.length ?? 0} personas vinculadas
        </Typography.Text>
      </Space>
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 12 }} />}
      {datos && !datos.permiteCambios && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 12 }}
          title="Consulta disponible. TICs debe habilitar en el servidor las funciones para completar ubicaciones y registrar reemplazos."
        />
      )}
      <Tabs
        items={[
          {
            key: 'rastreo',
            label: 'Localizar y revisar',
            children: (
              <>
                <Space wrap style={{ marginBottom: 16 }}>
                  <Input
                    aria-label="Buscar equipo o persona"
                    allowClear
                    value={texto}
                    style={{ width: 280 }}
                    placeholder="Código, cédula, persona, IP o ubicación"
                    onChange={(e) => {
                      setTexto(e.target.value)
                      setSeleccionadas([])
                    }}
                  />
                  <Select
                    aria-label="Reparto del equipo"
                    allowClear
                    showSearch
                    optionFilterProp="label"
                    style={{ width: 190 }}
                    placeholder="Todos los repartos"
                    value={reparto}
                    options={opciones('reparto')}
                    onChange={(v) => {
                      setReparto(v)
                      setDirectoria(undefined)
                      setSeccion(undefined)
                      setSeleccionadas([])
                    }}
                  />
                  <Select
                    aria-label="Directoría del equipo"
                    allowClear
                    showSearch
                    optionFilterProp="label"
                    style={{ width: 190 }}
                    placeholder="Todas las directorías"
                    value={directoria}
                    options={opciones('directoria')}
                    onChange={(v) => {
                      setDirectoria(v)
                      setSeccion(undefined)
                      setSeleccionadas([])
                    }}
                  />
                  <Select
                    aria-label="Sección del equipo"
                    allowClear
                    showSearch
                    optionFilterProp="label"
                    style={{ width: 190 }}
                    placeholder="Todas las secciones"
                    value={seccion}
                    options={opciones('seccion')}
                    onChange={(v) => {
                      setSeccion(v)
                      setSeleccionadas([])
                    }}
                  />
                </Space>
                <Table<Equipo>
                  rowKey="id"
                  loading={cargando}
                  dataSource={visibles}
                  size="small"
                  scroll={{ x: 1050 }}
                  pagination={{
                    pageSize: 12,
                    showSizeChanger: false,
                    showTotal: (n) => `${n} equipos`
                  }}
                  columns={[
                    {
                      title: 'Equipo',
                      width: 160,
                      render: (_, e) => (
                        <>
                          <b>{e.codigoTic}</b>
                          <div>{[e.tipo, e.marca].filter(Boolean).join(' ')}</div>
                        </>
                      )
                    },
                    {
                      title: 'Responsable y vínculo',
                      width: 230,
                      render: (_, e) => (
                        <>
                          {e.custodio || 'Sin custodio'}
                          <div>
                            {e.responsableCedula ||
                              (e.ubicacionId
                                ? 'Custodia de un lugar'
                                : 'Sin vínculo con el escalafón')}
                          </div>
                        </>
                      )
                    },
                    {
                      title: 'Ubicación del equipo',
                      width: 240,
                      render: (_, e) =>
                        e.ubicacionId
                          ? `${e.custodio} · ${e.reparto}`
                          : lugar(e.reparto, e.directoria, e.seccion)
                    },
                    {
                      title: 'Ubicación del personal',
                      width: 240,
                      render: (_, e) => {
                        const p = e.responsableCedula
                          ? porCedula.get(e.responsableCedula)
                          : undefined
                        return p ? (
                          <>
                            {lugar(p.reparto, p.directoria, p.seccion)}
                            {!p.vigente && <div>Personal no vigente</div>}
                          </>
                        ) : (
                          'Sin persona vinculada'
                        )
                      }
                    },
                    { title: 'Situación', dataIndex: 'situacion', width: 135 },
                    {
                      title: 'Opciones',
                      width: 130,
                      render: (_, e) => (
                        <Button onClick={() => alVer(e)}>Ficha y movimientos</Button>
                      )
                    }
                  ]}
                />
                <Typography.Title level={5}>
                  Completar ubicación del personal desde sus equipos
                </Typography.Title>
                <Typography.Paragraph type="secondary">
                  Solo se proponen datos vacíos cuando todos los equipos activos coinciden en
                  reparto, directoría y sección. Las diferencias se revisan manualmente. Los filtros
                  anteriores también se aplican a esta lista.
                </Typography.Paragraph>
                <Space wrap style={{ marginBottom: 12 }}>
                  <Typography.Text>
                    {propuestas.filter((p) => p.aplicable).length} propuestas revisables ·{' '}
                    {seleccionadas.length} seleccionadas
                  </Typography.Text>
                  {esAdmin && (
                    <Button
                      loading={guardando}
                      disabled={!datos?.permiteCambios || !seleccionadas.length || cargando}
                      onClick={completar}
                    >
                      Completar seleccionadas
                    </Button>
                  )}
                </Space>
                <Table<PropuestaUbicacion>
                  rowKey={(p) => p.persona.cedula}
                  size="small"
                  dataSource={propuestas}
                  loading={cargando}
                  pagination={{ pageSize: 10, showSizeChanger: false }}
                  scroll={{ x: 850 }}
                  rowSelection={
                    esAdmin
                      ? {
                          selectedRowKeys: seleccionadas,
                          onChange: setSeleccionadas,
                          getCheckboxProps: (p) => ({
                            disabled:
                              !p.aplicable || !datos?.permiteCambios || guardando || cargando
                          })
                        }
                      : undefined
                  }
                  columns={[
                    {
                      title: 'Persona',
                      render: (_, p) => (
                        <>
                          {p.persona.nombre}
                          <div>{p.persona.cedula}</div>
                        </>
                      )
                    },
                    {
                      title: 'Equipos vinculados',
                      render: (_, p) => p.equipos.map((e) => e.codigoTic).join(', ')
                    },
                    {
                      title: 'Datos propuestos',
                      render: (_, p) =>
                        p.directoria
                          ? [p.directoria, p.seccion || 'Sección sin dato'].join(' / ')
                          : 'Revisión manual'
                    },
                    { title: 'Revisión', dataIndex: 'detalle' }
                  ]}
                />
              </>
            )
          },
          {
            key: 'reemplazo',
            label: 'Cambiar PC de una persona',
            children: (
              <>
                <Alert
                  type="info"
                  showIcon
                  title="El equipo retirado irá a BODEGA TICS; el reemplazo quedará vinculado a la misma persona. Ambos movimientos se guardan juntos o no se guarda ninguno."
                  description="Si el reemplazo pertenece todavía a otra persona, registre primero su devolución desde Ficha y movimientos. Una persona puede tener varios equipos; aquí elige exactamente cuál retirar."
                />
                <Typography.Paragraph style={{ marginTop: 16 }}>
                  1. Equipo que se retira de la persona
                </Typography.Paragraph>
                <Select
                  aria-label="Equipo anterior"
                  showSearch
                  optionFilterProp="label"
                  style={{ width: '100%' }}
                  value={anteriorId}
                  onChange={(v) => {
                    setAnteriorId(v)
                    setNuevoId(undefined)
                  }}
                  options={equipos
                    .filter(
                      (e) =>
                        e.estado === 'ACTIVO' &&
                        !e.enReparacion &&
                        e.responsableCedula &&
                        porCedula.get(e.responsableCedula)?.vigente
                    )
                    .map((e) => ({ value: e.id, label: etiqueta(e) }))}
                />
                <Typography.Paragraph style={{ marginTop: 16 }}>
                  2. Equipo disponible que se entrega
                </Typography.Paragraph>
                <Select
                  aria-label="Equipo de reemplazo"
                  showSearch
                  optionFilterProp="label"
                  style={{ width: '100%' }}
                  value={nuevoId}
                  onChange={setNuevoId}
                  notFoundContent="No hay equipos disponibles. Registre una devolución a bodega."
                  options={equipos
                    .filter(
                      (e) =>
                        e.id !== anteriorId &&
                        e.estado === 'ACTIVO' &&
                        !e.enReparacion &&
                        ['EN BODEGA', 'SIN CUSTODIO'].includes(e.situacion)
                    )
                    .map((e) => ({ value: e.id, label: etiqueta(e) }))}
                />
                {anterior && (
                  <Descriptions bordered column={1} size="small" style={{ marginTop: 16 }}>
                    <Descriptions.Item label="Persona que recibe">
                      {anterior.custodio} · {anterior.responsableCedula}
                    </Descriptions.Item>
                    <Descriptions.Item label="Ubicación de la entrega">
                      {lugar(anterior.reparto, anterior.directoria, anterior.seccion)}
                    </Descriptions.Item>
                    <Descriptions.Item label="Destino del equipo anterior">
                      BODEGA TICS, disponible para otra asignación
                    </Descriptions.Item>
                  </Descriptions>
                )}
                <Typography.Paragraph style={{ marginTop: 16 }}>
                  3. Motivo del cambio
                </Typography.Paragraph>
                <Input.TextArea
                  aria-label="Motivo del reemplazo"
                  rows={3}
                  value={motivo}
                  maxLength={500}
                  showCount
                  onChange={(e) => setMotivo(e.target.value)}
                />
                <Button
                  style={{ marginTop: 20 }}
                  loading={guardando}
                  disabled={
                    !datos?.permiteCambios || !anterior || !nuevo || !motivo.trim() || cargando
                  }
                  onClick={reemplazar}
                >
                  Revisar y registrar reemplazo
                </Button>
                {confirmados.length > 0 && (
                  <Space wrap style={{ marginTop: 16 }}>
                    {confirmados.map((id) => (
                      <Button
                        key={id}
                        onClick={async () => {
                          try {
                            const ruta = await window.api.imprimirActa(id)
                            if (ruta) message.success('Acta guardada.')
                          } catch (err) {
                            message.error(limpiarError(err))
                          }
                        }}
                      >
                        Acta del movimiento {id}
                      </Button>
                    ))}
                  </Space>
                )}
              </>
            )
          }
        ]}
      />
    </Card>
  )
}
