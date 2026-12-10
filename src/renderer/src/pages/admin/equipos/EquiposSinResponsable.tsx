import BotonConAyuda from '../../../components/BotonConAyuda'
import { useCallback, useEffect, useState } from 'react'
import { ArrowRightOutlined, UserAddOutlined, UserDeleteOutlined } from '@ant-design/icons'
import {
  Button,
  Alert,
  App,
  Card,
  Descriptions,
  Input,
  Select,
  Space,
  Table,
  Tag,
  Typography
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { Equipo, Persona } from '../../../../../shared/tipos'
import { nombreDeEquipo } from '../../../../../shared/inventario'
import CampoCedula from '../../../components/CampoCedula'
import { limpiarError } from '../../../utils/formato'
import TituloWidget from '../../../components/TituloWidget'
import PanelLateral from '../../../components/PanelLateral'

// Equipos sin responsable (Control de equipos, migracion 033): los que al cargar el inventario no
// se encontraron en el escalafon o coincidian con varias personas. Cada asignacion queda en el
// historial del equipo.
// Desde el 2026-11-30 (especificacion UX): la tabla queda limpia, con un solo [Asignar] por fila. El
// boton abre un panel a la derecha con el equipo y el buscador de personas; mientras esta abierto,
// la fila se marca en azul para no perder el hilo. [Siguiente sin asignar] pasa al proximo equipo.

// Donde esta el equipo (2026-12-10): la directoria y la seccion que tiene guardadas siguen aunque
// quede sin responsable (por ejemplo al actualizar el escalafon), y ayudan a saber a quien asignarlo.
// Despues, la ubicacion y el area escritas del inventario anterior.
const lugarDe = (e: Equipo): string =>
  [e.directoria, e.seccion, e.ubicacion, e.area].filter(Boolean).join(' / ')

function EquiposSinResponsable(): React.JSX.Element {
  const { message } = App.useApp()
  const [equipos, setEquipos] = useState<Equipo[]>([])
  const [cargando, setCargando] = useState(true)
  const [filtro, setFiltro] = useState('')
  const [error, setError] = useState('')
  // Equipo abierto en el panel (su fila se marca) y persona elegida para el
  const [activo, setActivo] = useState<Equipo | null>(null)
  const [persona, setPersona] = useState<Persona | null>(null)
  const [guardando, setGuardando] = useState(false)
  // Cuantos se asignaron desde que se abrio la pantalla
  const [asignados, setAsignados] = useState(0)

  // Sin poner "cargando" aqui: al volver a cargar despues de asignar, la lista se queda a la vista
  const cargar = useCallback(() => {
    window.api
      .equiposSinResponsable()
      .then((lista) => {
        setEquipos(lista)
        setError('')
      })
      .catch((err) => setError(limpiarError(err)))
      .finally(() => setCargando(false))
  }, [])

  useEffect(cargar, [cargar])

  // Los de un reparto o los de todos (null), como en las demas pantallas de equipos (2026-12-10)
  const [repartoId, setRepartoId] = useState<number | null>(null)
  const repartos = [...new Map(equipos.map((e) => [e.repartoId, e.reparto])).entries()]
    .map(([id, nombre]) => ({ value: id, label: nombre }))
    .sort((a, b) => a.label.localeCompare(b.label))

  const texto = filtro.trim().toUpperCase()
  const visibles = equipos.filter(
    (e) =>
      (repartoId === null || e.repartoId === repartoId) &&
      (!texto ||
        [e.codigo, e.codigoTic, e.serial, e.nombre, e.responsableTexto, e.reparto, lugarDe(e)].some(
          (v) => v?.toUpperCase().includes(texto)
        ))
  )

  function abrir(e: Equipo | null): void {
    setActivo(e)
    setPersona(null)
  }

  // El siguiente de la lista visible despues del abierto (o el primero, si era el ultimo)
  function siguienteDe(actual: Equipo, lista: Equipo[]): Equipo | null {
    const resto = lista.filter((e) => e.id !== actual.id)
    if (resto.length === 0) return null
    const i = lista.findIndex((e) => e.id === actual.id)
    return lista.slice(i + 1).find((e) => e.id !== actual.id) ?? resto[0]
  }

  async function asignar(): Promise<void> {
    if (!activo || !persona) return
    setGuardando(true)
    try {
      await window.api.asignarResponsable(activo.id, persona.cedula)
      message.success(`${nombreDeEquipo(activo)} asignado a ${persona.grado} ${persona.nombres}`)
      setAsignados((n) => n + 1)
      const siguiente = siguienteDe(activo, visibles)
      setEquipos((lista) => lista.filter((e) => e.id !== activo.id))
      abrir(siguiente)
      cargar()
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setGuardando(false)
    }
  }

  const columnas: ColumnsType<Equipo> = [
    {
      title: 'Equipo',
      key: 'equipo',
      width: 170,
      render: (_: unknown, e) => <b>{nombreDeEquipo(e)}</b>
    },
    {
      title: 'Marca y modelo',
      key: 'modelo',
      render: (_: unknown, e) => [e.marca, e.modelo].filter(Boolean).join(' ') || '-'
    },
    { title: 'Reparto', dataIndex: 'reparto', width: 120 },
    {
      title: 'Ubicación',
      key: 'ubicacion',
      render: (_: unknown, e) => lugarDe(e) || '-'
    },
    {
      title: 'Custodio en inventario anterior',
      dataIndex: 'responsableTexto',
      render: (t: string | null) => t ?? '-'
    },
    {
      title: 'Acciones',
      key: 'asignar',
      width: 120,
      align: 'center',
      render: (_: unknown, e) => (
        <Button size="small" icon={<UserAddOutlined />} onClick={() => abrir(e)}>
          Asignar
        </Button>
      )
    }
  ]

  const siguiente = activo ? siguienteDe(activo, visibles) : null

  return (
    <Card
      title={
        <TituloWidget
          icono={<UserDeleteOutlined />}
          ayuda="Equipos cuyo responsable no se encontró en el escalafón al cargar el inventario (no consta o coincide con varias personas). Pulse Asignar y busque a la persona por cédula o apellidos."
        >
          Equipos sin responsable
        </TituloWidget>
      }
      extra={
        <Space wrap>
          <Select<number>
            aria-label="Reparto de los equipos"
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="Todos los repartos"
            style={{ width: 200 }}
            value={repartoId ?? undefined}
            options={repartos}
            onChange={(id) => setRepartoId(id ?? null)}
          />
          <Input.Search
            allowClear
            placeholder="Filtrar por código, serie, nombre…"
            style={{ width: 280 }}
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
          />
        </Space>
      }
    >
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
      <Table<Equipo>
        rowKey="id"
        size="small"
        loading={cargando}
        dataSource={visibles}
        columns={columnas}
        rowClassName={(e) => (e.id === activo?.id ? 'fila-activa' : '')}
        pagination={{ pageSize: 20, showSizeChanger: false }}
        locale={{ emptyText: 'Todos los equipos tienen responsable.' }}
      />

      <PanelLateral
        abierto={activo !== null}
        alCerrar={() => abrir(null)}
        sinFondo
        titulo={activo ? `Asignar responsable · ${nombreDeEquipo(activo)}` : ''}
        extra={
          <Space size={6}>
            <Tag color="blue">Pendientes ({equipos.length})</Tag>
            <Tag color="green">Asignados ahora ({asignados})</Tag>
          </Space>
        }
        pie={
          <div className="pie-formulario" style={{ marginTop: 0 }}>
            <BotonConAyuda
              ayuda={
                'Muestra el siguiente equipo sin guardar cambios en el actual. El actual seguirá pendiente.'
              }
              disabled={!siguiente || guardando}
              onClick={() => abrir(siguiente)}
              style={{ marginRight: 'auto' }}
            >
              Siguiente sin asignar <ArrowRightOutlined />
            </BotonConAyuda>
            <Button onClick={() => abrir(null)}>Cerrar</Button>
            <BotonConAyuda
              ayuda={
                'Guarda a la persona elegida como responsable de este equipo y continúa con el siguiente pendiente.'
              }
              type="primary"
              disabled={!persona}
              loading={guardando}
              onClick={asignar}
            >
              Asignar responsable
            </BotonConAyuda>
          </div>
        }
      >
        {activo && (
          <>
            <Descriptions size="small" column={1} bordered style={{ marginBottom: 16 }}>
              <Descriptions.Item label="Marca y modelo">
                {[activo.marca, activo.modelo].filter(Boolean).join(' ') || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="Serie">{activo.serial || '-'}</Descriptions.Item>
              <Descriptions.Item label="Reparto">{activo.reparto || '-'}</Descriptions.Item>
              <Descriptions.Item label="Ubicación">{lugarDe(activo) || '-'}</Descriptions.Item>
              <Descriptions.Item label="Custodio en inventario anterior">
                {activo.responsableTexto || '-'}
              </Descriptions.Item>
            </Descriptions>
            <Typography.Text strong style={{ display: 'block', marginBottom: 6 }}>
              Nuevo responsable (cédula o apellidos)
            </Typography.Text>
            {/* Se reinicia al cambiar de equipo */}
            <CampoCedula key={activo.id} onPersona={setPersona} />
          </>
        )}
      </PanelLateral>
    </Card>
  )
}

export default EquiposSinResponsable
