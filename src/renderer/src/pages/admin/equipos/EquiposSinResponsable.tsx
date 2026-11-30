import { useCallback, useEffect, useState } from 'react'
import { UserDeleteOutlined } from '@ant-design/icons'
import { Alert, App, Button, Card, Input, Space, Table, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { Equipo } from '../../../../../shared/tipos'
import { nombreDeEquipo } from '../../../../../shared/inventario'
import { BuscarPorNombre } from '../../../components/CampoCedula'
import { limpiarError } from '../../../utils/formato'
import TituloWidget from '../../../components/TituloWidget'

// Equipos sin responsable (Control de equipos, migracion 033): los que al cargar el inventario no
// se encontraron en el escalafon o coincidian con varias personas. Se asigna la cedula a mano, o se
// busca a la persona por su nombre. Cada asignacion queda en el historial del equipo.

function Asignar({
  equipo,
  alAsignar
}: {
  equipo: Equipo
  alAsignar: () => void
}): React.JSX.Element {
  const { message } = App.useApp()
  const [cedula, setCedula] = useState('')
  const [guardando, setGuardando] = useState(false)

  async function guardar(): Promise<void> {
    setGuardando(true)
    try {
      await window.api.asignarResponsable(equipo.id, cedula.trim())
      message.success(`Responsable asignado a ${nombreDeEquipo(equipo)}`)
      alAsignar()
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Space direction="vertical" size={4} style={{ width: '100%' }}>
      <Space.Compact style={{ width: '100%', maxWidth: 300 }}>
        <Input
          placeholder="Cédula del responsable"
          maxLength={10}
          value={cedula}
          onChange={(e) => setCedula(e.target.value.replace(/\D/g, ''))}
          onPressEnter={() => cedula.length === 10 && guardar()}
        />
        <Button
          type="primary"
          disabled={cedula.length !== 10}
          loading={guardando}
          onClick={guardar}
        >
          Asignar
        </Button>
      </Space.Compact>
      <BuscarPorNombre alElegir={setCedula} />
    </Space>
  )
}

function EquiposSinResponsable(): React.JSX.Element {
  const [equipos, setEquipos] = useState<Equipo[]>([])
  const [cargando, setCargando] = useState(true)
  const [filtro, setFiltro] = useState('')
  const [error, setError] = useState('')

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

  const texto = filtro.trim().toUpperCase()
  const visibles = texto
    ? equipos.filter((e) =>
        [e.codigo, e.serial, e.nombre, e.responsableTexto, e.reparto, e.ubicacion, e.area].some(
          (v) => v?.toUpperCase().includes(texto)
        )
      )
    : equipos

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
      render: (_: unknown, e) => [e.ubicacion, e.area].filter(Boolean).join(' / ') || '-'
    },
    {
      title: 'Custodio en inventario anterior',
      dataIndex: 'responsableTexto',
      render: (t: string | null) => t ?? '-'
    },
    {
      title: 'Asignar responsable',
      key: 'asignar',
      width: 320,
      render: (_: unknown, e) => <Asignar equipo={e} alAsignar={cargar} />
    }
  ]

  return (
    <Card
      title={<TituloWidget icono={<UserDeleteOutlined />}>Equipos sin responsable</TituloWidget>}
      extra={
        <Input.Search
          allowClear
          placeholder="Filtrar por código, serie, nombre, reparto…"
          style={{ width: 300 }}
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
        />
      }
    >
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
      <Typography.Paragraph type="secondary">
        Equipos cuyo responsable no se encontró en el escalafón al cargar el inventario (no consta o
        coincide con varias personas). Escriba la cédula o búsquela por nombre.
      </Typography.Paragraph>
      <Table<Equipo>
        rowKey="id"
        size="small"
        loading={cargando}
        dataSource={visibles}
        columns={columnas}
        pagination={{ pageSize: 20, showSizeChanger: false }}
        locale={{ emptyText: 'Todos los equipos tienen responsable.' }}
      />
    </Card>
  )
}

export default EquiposSinResponsable
