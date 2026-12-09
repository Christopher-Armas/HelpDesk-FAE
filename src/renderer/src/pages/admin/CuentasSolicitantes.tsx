import BotonConAyuda from '../../components/BotonConAyuda'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button, Alert, App, Col, Input, Row, Select, Space, Table, Tag, Typography } from 'antd'
import type { UsuarioSolicitante } from '../../../../shared/tipos'
import { limpiarError } from '../../utils/formato'
import HabilitarSolicitantes from './HabilitarSolicitantes'
import BotonRecargar from '../../components/BotonRecargar'
import { GrupoTarjetas } from '../../components/TarjetasInicio'
import dibujoTemporal from '../../assets/menu/cuenta-temporal.svg'
import dibujoBloqueada from '../../assets/menu/cuenta-bloqueada.svg'
import dibujoDesactivada from '../../assets/menu/cuenta-desactivada.svg'
import dibujoNoVigente from '../../assets/menu/cuenta-no-vigente.svg'
import dibujoHabilitada from '../../assets/menu/cuenta-habilitada.svg'
import './CuentasSolicitantes.css'

type Estado = 'todos' | 'activos' | 'desactivados' | 'temporal' | 'bloqueados' | 'noVigentes'
const normalizar = (texto: string): string =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .trim()
const nombreReparto = (nombre: string): string =>
  nombre === 'COMG' ? 'COMG - Comando General' : nombre

export default function CuentasSolicitantes(): React.JSX.Element {
  const { modal, message } = App.useApp()
  const [lista, setLista] = useState<UsuarioSolicitante[]>([])
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const [ocupado, setOcupado] = useState<number | null>(null)
  const [reparto, setReparto] = useState<number>()
  const [directoria, setDirectoria] = useState<number>()
  const [busqueda, setBusqueda] = useState('')
  const [estado, setEstado] = useState<Estado>('todos')
  const [pagina, setPagina] = useState(1)
  const cargar = useCallback(async (): Promise<void> => {
    setCargando(true)
    try {
      setLista(await window.api.listarSolicitantes())
      setError('')
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setCargando(false)
    }
  }, [])
  useEffect(() => {
    void Promise.resolve().then(cargar)
  }, [cargar])
  const repartos = useMemo(() => {
    const grupos = new Map<number, { nombre: string; cantidad: number }>()
    for (const u of lista) {
      const grupo = grupos.get(u.repartoId)
      grupos.set(u.repartoId, { nombre: u.reparto, cantidad: (grupo?.cantidad ?? 0) + 1 })
    }
    return [...grupos]
      .sort((a, b) => a[1].nombre.localeCompare(b[1].nombre, 'es'))
      .map(([value, g]) => ({ value, label: `${nombreReparto(g.nombre)} (${g.cantidad})` }))
  }, [lista])
  const directorias = useMemo(() => {
    const grupos = new Map<number, { nombre: string; cantidad: number }>()
    for (const u of lista) {
      if (reparto !== undefined && u.repartoId !== reparto) continue
      const id = u.directoriaId ?? 0
      const grupo = grupos.get(id)
      grupos.set(id, {
        nombre: u.directoria ?? 'Sin directoría asignada',
        cantidad: (grupo?.cantidad ?? 0) + 1
      })
    }
    return [...grupos]
      .sort((a, b) => a[1].nombre.localeCompare(b[1].nombre, 'es'))
      .map(([value, g]) => ({ value, label: `${g.nombre} (${g.cantidad})` }))
  }, [lista, reparto])
  const grupo = useMemo(() => {
    const texto = normalizar(busqueda)
    return lista.filter(
      (u) =>
        (reparto === undefined || u.repartoId === reparto) &&
        (directoria === undefined || (u.directoriaId ?? 0) === directoria) &&
        (!texto || normalizar(`${u.nombre} ${u.cedula}`).includes(texto))
    )
  }, [lista, reparto, directoria, busqueda])
  const resumen = useMemo(
    () => ({
      activos: grupo.filter((u) => u.activo && u.vigente && !u.bloqueado).length,
      desactivados: grupo.filter((u) => !u.activo).length,
      temporal: grupo.filter((u) => u.claveTemporal).length,
      bloqueados: grupo.filter((u) => u.bloqueado).length,
      noVigentes: grupo.filter((u) => !u.vigente).length
    }),
    [grupo]
  )
  const filtrados = useMemo(
    () =>
      grupo.filter((u) => {
        switch (estado) {
          case 'activos':
            return u.activo && u.vigente && !u.bloqueado
          case 'desactivados':
            return !u.activo
          case 'temporal':
            return u.claveTemporal
          case 'bloqueados':
            return u.bloqueado
          case 'noVigentes':
            return !u.vigente
          default:
            return true
        }
      }),
    [grupo, estado]
  )
  function mostrarClave(clave: string): void {
    modal.info({
      title: 'Clave temporal del usuario',
      content: (
        <>
          <Typography.Paragraph>
            Entréguela a la persona. Deberá cambiarla antes de generar órdenes.
          </Typography.Paragraph>
          <Typography.Title level={3} copyable>
            {clave}
          </Typography.Title>
          <Typography.Text>
            Se muestra una sola vez. Si la pierde, restablezca el acceso.
          </Typography.Text>
        </>
      ),
      okText: 'Ya la anoté'
    })
  }
  // Quitar de la lista (077): no se borra; si se habilita otra vez a la persona, vuelve
  function quitar(u: UsuarioSolicitante): void {
    modal.confirm({
      title: '¿Quitar esta cuenta de la lista?',
      content: `La cuenta de ${u.nombre} queda desactivada y deja de aparecer aquí. No se borra: sus órdenes se conservan y, si vuelve a necesitar acceso, se le habilita de nuevo.`,
      okText: 'Sí, quitar de la lista',
      okButtonProps: { danger: true },
      cancelText: 'Volver',
      onOk: async () => {
        setOcupado(u.id)
        try {
          await window.api.quitarSolicitante(u.id)
          message.success('Cuenta quitada de la lista.')
          await cargar()
        } catch (err) {
          message.error(limpiarError(err))
        } finally {
          setOcupado(null)
        }
      }
    })
  }
  function restablecer(u: UsuarioSolicitante): void {
    modal.confirm({
      title: 'Restablecer acceso del usuario',
      content: `Se reemplazará la clave de ${u.nombre} y se habilitará su acceso con una clave temporal nueva.`,
      okText: 'Restablecer',
      okButtonProps: { danger: true },
      cancelText: 'Volver',
      onOk: async () => {
        setOcupado(u.id)
        try {
          mostrarClave(await window.api.habilitarSolicitante(u.cedula))
          await cargar()
        } catch (err) {
          message.error(limpiarError(err))
        } finally {
          setOcupado(null)
        }
      }
    })
  }
  return (
    <>
      {error && (
        <Alert
          type="warning"
          showIcon
          title="No se pudo cargar la lista de usuarios"
          description={
            lista.length > 0
              ? `${error} La lista visible corresponde a la última consulta completada; no se pudo actualizar.`
              : error
          }
        />
      )}
      <div className="cuentas-arriba">
        <HabilitarSolicitantes alCambiar={cargar} />
        <div className="cuentas-filtros">
          <Row gutter={[16, 12]}>
            <Col xs={24} md={12}>
              <label htmlFor="cuentas-reparto" className="cuentas-filtro">
                Reparto
              </label>

              <Select
                id="cuentas-reparto"
                style={{ width: '100%', marginTop: 4 }}
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder="Todos los repartos con cuentas"
                value={reparto}
                options={repartos}
                onChange={(valor) => {
                  setReparto(valor)
                  setDirectoria(undefined)
                  setPagina(1)
                }}
              />
            </Col>
            <Col xs={24} md={12}>
              <label htmlFor="cuentas-directoria" className="cuentas-filtro">
                Directoría
              </label>

              <Select
                id="cuentas-directoria"
                style={{ width: '100%', marginTop: 4 }}
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder="Todas las directorías"
                value={directoria}
                options={directorias}
                onChange={(valor) => {
                  setDirectoria(valor)
                  setPagina(1)
                }}
              />
            </Col>
            <Col xs={24} md={12}>
              <label htmlFor="cuentas-busqueda" className="cuentas-filtro">
                Nombre o cédula
              </label>

              <Input
                id="cuentas-busqueda"
                style={{ marginTop: 4 }}
                allowClear
                placeholder="Buscar usuario"
                value={busqueda}
                onChange={(e) => {
                  setBusqueda(e.target.value)
                  setPagina(1)
                }}
              />
            </Col>
            <Col xs={24} md={12}>
              <label htmlFor="cuentas-estado" className="cuentas-filtro">
                Estado de la cuenta
              </label>

              <Select<Estado>
                id="cuentas-estado"
                style={{ width: '100%', marginTop: 4 }}
                value={estado}
                onChange={(valor) => {
                  setEstado(valor)
                  setPagina(1)
                }}
                options={[
                  { value: 'todos', label: 'Todos los estados' },
                  { value: 'activos', label: 'Acceso habilitado' },
                  { value: 'desactivados', label: 'Cuenta desactivada' },
                  { value: 'temporal', label: 'Clave temporal' },
                  { value: 'bloqueados', label: 'Bloqueo por intentos' },
                  { value: 'noVigentes', label: 'Personal no vigente' }
                ]}
              />
            </Col>
          </Row>
          <Space wrap style={{ marginTop: 16 }}>
            <Button
              disabled={!reparto && !directoria && !busqueda && estado === 'todos'}
              onClick={() => {
                setReparto(undefined)
                setDirectoria(undefined)
                setBusqueda('')
                setEstado('todos')
                setPagina(1)
              }}
            >
              Limpiar filtros
            </Button>
            <Typography.Text type="secondary">
              {filtrados.length} cuentas mostradas de {lista.length} registradas
            </Typography.Text>
            <BotonRecargar cargando={cargando} onClick={cargar} />
          </Space>
        </div>
      </div>
      {/* Cada cifra filtra la tabla al pulsarla; pulsarla otra vez vuelve a todas. Es el mismo filtro
          que "Estado de la cuenta". */}
      <div style={{ marginBottom: 16 }}>
        <GrupoTarjetas
          titulo={`Resumen (${grupo.length} cuentas)`}
          ayuda="Solo personas con cuenta creada. Cuenta el reparto, la directoría y la búsqueda elegidos, antes del filtro de estado. Pulse una cifra para ver solo esas cuentas."
          tarjetas={(
            [
              ['activos', 'Con acceso habilitado', dibujoHabilitada],
              ['temporal', 'Con clave temporal', dibujoTemporal],
              ['bloqueados', 'Bloqueadas', dibujoBloqueada],
              ['desactivados', 'Desactivadas', dibujoDesactivada],
              ['noVigentes', 'No vigentes', dibujoNoVigente]
            ] as [Exclude<Estado, 'todos'>, string, string][]
          ).map(([clave, nombre, imagen]) => ({
            clave,
            nombre,
            imagen,
            cifra: resumen[clave],
            alerta: clave === 'bloqueados' && resumen.bloqueados > 0,
            elegida: estado === clave,
            ir: () => {
              setEstado(estado === clave ? 'todos' : clave)
              setPagina(1)
            }
          }))}
        />
      </div>
      <Table<UsuarioSolicitante>
        rowKey="id"
        loading={cargando}
        dataSource={filtrados}
        scroll={{ x: 1150 }}
        locale={{
          emptyText: error
            ? 'No se pudo obtener la lista. Pulse el botón de actualizar (↻).'
            : 'No hay cuentas que coincidan con estos filtros.'
        }}
        pagination={{
          pageSize: 15,
          current: Math.min(pagina, Math.max(1, Math.ceil(filtrados.length / 15))),
          onChange: setPagina,
          showSizeChanger: false,
          showTotal: (total, rango) => `${rango[0]}–${rango[1]} de ${total} cuentas`
        }}
        columns={[
          { title: 'Cédula', dataIndex: 'cedula' },
          { title: 'Nombre', dataIndex: 'nombre' },
          { title: 'Reparto', dataIndex: 'reparto', width: 110 },
          {
            title: 'Directoría',
            dataIndex: 'directoria',
            width: 150,
            render: (valor) => valor || 'Sin asignar'
          },
          {
            title: 'Estado',
            render: (_, u) => (
              <Space wrap size={[0, 4]}>
                <Tag>{u.activo ? 'Activo' : 'Desactivado'}</Tag>
                {u.claveTemporal && <Tag>Clave temporal</Tag>}
                {u.bloqueado && <Tag>Bloqueado</Tag>}
                {!u.vigente && <Tag>No vigente</Tag>}
              </Space>
            )
          },
          {
            title: 'Acciones',
            render: (_, u) => (
              <Space wrap>
                <BotonConAyuda
                  ayuda="Genera una clave temporal para esta cuenta y pide cambiarla al ingresar. Revise la confirmación antes de continuar."
                  disabled={ocupado !== null || !u.vigente}
                  onClick={() => restablecer(u)}
                >
                  Restablecer clave
                </BotonConAyuda>
                <BotonConAyuda
                  ayuda={
                    u.activo
                      ? 'Impide que esta persona ingrese al portal. Conserva la cuenta y sus órdenes existentes.'
                      : 'Permite que esta persona vuelva a ingresar con su cuenta existente.'
                  }
                  danger={u.activo}
                  disabled={ocupado !== null || (!u.activo && !u.vigente)}
                  onClick={async () => {
                    setOcupado(u.id)
                    try {
                      await window.api.activarSolicitante(u.id, !u.activo)
                      await cargar()
                    } catch (err) {
                      message.error(limpiarError(err))
                    } finally {
                      setOcupado(null)
                    }
                  }}
                >
                  {u.activo ? 'Desactivar' : 'Activar'}
                </BotonConAyuda>
                <BotonConAyuda
                  ayuda="Desactiva la cuenta y la oculta de esta lista. No se borra: si la persona vuelve a necesitar acceso, se la habilita de nuevo."
                  danger
                  disabled={ocupado !== null}
                  onClick={() => quitar(u)}
                >
                  Quitar de la lista
                </BotonConAyuda>
              </Space>
            )
          }
        ]}
      />
    </>
  )
}
