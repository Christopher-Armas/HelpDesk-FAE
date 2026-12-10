import EtiquetaConAyuda from '../../components/EtiquetaConAyuda'
import CampoConAyuda from '../../components/CampoConAyuda'
import BotonConAyuda from '../../components/BotonConAyuda'
import { useCallback, useEffect, useState } from 'react'
import {
  Button,
  Alert,
  App,
  Card,
  Collapse,
  Form,
  Input,
  Modal,
  Radio,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Typography
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import {
  CheckCircleOutlined,
  CrownOutlined,
  DeleteOutlined,
  IdcardOutlined,
  KeyOutlined,
  StopOutlined,
  UnlockOutlined
} from '@ant-design/icons'
import BotonOpcion from '../../components/BotonOpcion'
import dibujoNuevoAdmin from '../../assets/menu/nuevo-administrador.svg'
import dibujoNuevoTecnico from '../../assets/menu/nuevo-tecnico.svg'
import '../Inicio.css'
import MenuAcciones from '../../components/MenuAcciones'
import type {
  Persona,
  TecnicoEliminado,
  UsuarioAdministrador,
  UsuarioTecnico
} from '../../../../shared/tipos'
import { fechaHora, limpiarError } from '../../utils/formato'
import { useSesion } from '../../utils/sesion'
import TituloWidget from '../../components/TituloWidget'
import CuentasSolicitantes from './CuentasSolicitantes'
import CampoCedula from '../../components/CampoCedula'

// "Usuarios y claves" (migracion 032, solo administrador): administradores y tecnicos.
// - Administrador nuevo o restablecido: la base genera una clave temporal que se muestra UNA vez;
//   al entrar, la app le obliga a cambiarla.
// - Tecnico restablecido: se le borra la clave y la crea el mismo la proxima vez que entre.
// - Desbloquear: quien se equivoco 5 veces queda bloqueado 5 minutos; aqui se le quita antes.
// - Desactivar: ya no puede entrar, pero su nombre sigue en los tickets que atendio.
// Las claves nunca se ven: solo si hay clave, si esta bloqueado y el ultimo ingreso.

const ultimo = (fecha: string | null): string => (fecha ? fechaHora(fecha) : 'Nunca')

// grupo (2026-12-02): las cuentas del personal (solicitantes) y las de TICs
// (tecnicos y administradores) van en pantallas separadas para no mezclarlas

// Tarjeta grande con dibujo para crear una cuenta (2026-12-10), como las de Administracion
function TarjetaNueva({
  imagen,
  nombre,
  detalle,
  alPulsar
}: {
  imagen: string
  nombre: string
  detalle: string
  alPulsar: () => void
}): React.JSX.Element {
  return (
    <div className="inicio-tarjetas cuentas-tarjeta-nueva">
      <button type="button" className="inicio-tarjeta inicio-tarjeta-dibujo" onClick={alPulsar}>
        <span className="inicio-tarjeta-icono-grande" aria-hidden>
          <img src={imagen} alt="" draggable={false} />
        </span>
        <span className="inicio-tarjeta-nombre">{nombre}</span>
        <span className="inicio-tarjeta-detalle">{detalle}</span>
      </button>
    </div>
  )
}

function Usuarios({ grupo }: { grupo: 'personal' | 'tics' }): React.JSX.Element {
  const { message, modal } = App.useApp()
  const sesion = useSesion()
  const esMaestroSesion = sesion?.maestro === true
  const [administradores, setAdministradores] = useState<UsuarioAdministrador[]>([])
  const [tecnicos, setTecnicos] = useState<UsuarioTecnico[]>([])
  // Buscar por nombre (2026-12-09): filtra la tabla de tecnicos y la de administradores mientras se
  // escribe, sin importar mayusculas ni tildes; tambien la cedula del tecnico y el usuario del admin
  const [busqueda, setBusqueda] = useState('')
  const normal = (t: string | null | undefined): string =>
    (t ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
  const buscado = normal(busqueda.trim())
  const tecnicosVistos = buscado
    ? tecnicos.filter((t) => normal(`${t.nombres} ${t.cedula ?? ''}`).includes(buscado))
    : tecnicos
  const administradoresVistos = buscado
    ? administradores.filter((a) => normal(`${a.nombre} ${a.usuario}`).includes(buscado))
    : administradores
  const buscador = (
    <Input.Search
      allowClear
      placeholder="Buscar por nombre"
      aria-label="Buscar por nombre"
      style={{ maxWidth: 320 }}
      value={busqueda}
      onChange={(e) => setBusqueda(e.target.value)}
    />
  )
  // Tecnicos eliminados dejando registro (070)
  const [eliminados, setEliminados] = useState<TecnicoEliminado[]>([])
  const [eliminando, setEliminando] = useState<UsuarioTecnico | null>(null)
  const [motivoEliminar, setMotivoEliminar] = useState('')
  const [error, setError] = useState('')
  // Ventanas de "Nuevo administrador" y "Nuevo tecnico"
  const [nuevo, setNuevo] = useState<'admin' | 'tecnico' | null>(null)
  const [usuario, setUsuario] = useState('')
  const [nombre, setNombre] = useState('')
  // Tipo del administrador nuevo (057)
  const [nuevoMaestro, setNuevoMaestro] = useState(false)
  const [guardando, setGuardando] = useState(false)
  // Ventana "Cedula y correo" de un tecnico (056): su persona del escalafon y su correo (045)
  const [vinculando, setVinculando] = useState<UsuarioTecnico | null>(null)
  const [cedulaVin, setCedulaVin] = useState('')
  const [personaVin, setPersonaVin] = useState<Persona | null>(null)
  const [correoVin, setCorreoVin] = useState('')
  const [buscandoVin, setBuscandoVin] = useState(false)
  // Reparto de trabajo de cada cuenta (076): lo cambia solo el maestro
  const [repartos, setRepartos] = useState<{ id: number; nombre: string }[]>([])
  useEffect(() => {
    window.api
      .listarRepartos()
      .then(setRepartos)
      .catch(() => setRepartos([]))
  }, [])

  const cargar = useCallback(async (): Promise<void> => {
    try {
      const lista = await window.api.listarUsuarios()
      setAdministradores(lista.administradores)
      setTecnicos(lista.tecnicos)
      setEliminados(await window.api.tecnicosEliminados().catch(() => []))
      setError('')
    } catch (err) {
      setError(`No se pudo cargar la lista: ${limpiarError(err)}`)
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(cargar)
  }, [cargar])

  // Hace una accion, avisa y vuelve a cargar la lista
  async function hacer(trabajo: () => Promise<unknown>, exito: string): Promise<void> {
    try {
      await trabajo()
      message.success(exito)
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      await cargar()
    }
  }

  // La clave temporal se muestra una sola vez, para anotarla y entregarla a la persona
  function mostrarClaveTemporal(quien: string, clave: string): void {
    modal.info({
      title: `Clave temporal de ${quien}`,
      width: 480,
      content: (
        <>
          <Typography.Paragraph>
            Entréguesela a la persona. Al entrar, el sistema le pedirá poner una clave propia.
          </Typography.Paragraph>
          <Typography.Title level={3} copyable style={{ fontFamily: 'Consolas, monospace' }}>
            {clave}
          </Typography.Title>
          <Typography.Text type="warning">
            Esta clave no se volverá a mostrar. Si se pierde, use otra vez &quot;Restablecer
            clave&quot;.
          </Typography.Text>
        </>
      ),
      okText: 'Ya la anoté'
    })
  }

  function restablecerAdmin(a: UsuarioAdministrador): void {
    modal.confirm({
      title: `¿Restablecer la clave de ${a.nombre}?`,
      content: 'Se le dará una clave temporal nueva y la actual dejará de servir.',
      okText: 'Restablecer',
      okButtonProps: { danger: true },
      cancelText: 'Volver',
      onOk: async () => {
        try {
          const clave = await window.api.restablecerAdministrador(a.id)
          mostrarClaveTemporal(a.nombre, clave)
        } catch (err) {
          message.error(limpiarError(err))
        } finally {
          await cargar()
        }
      }
    })
  }

  function restablecerTecnico(t: UsuarioTecnico): void {
    modal.confirm({
      title: `¿Restablecer la clave de ${t.nombres}?`,
      content: 'Su clave actual dejará de servir y la próxima vez que entre creará una nueva.',
      okText: 'Restablecer',
      okButtonProps: { danger: true },
      cancelText: 'Volver',
      onOk: () =>
        hacer(() => window.api.restablecerTecnico(t.id), `${t.nombres} creará una clave nueva`)
    })
  }

  function abrirVinculo(t: UsuarioTecnico): void {
    setVinculando(t)
    setCedulaVin(t.cedula ?? '')
    setCorreoVin(t.correo ?? '')
    setPersonaVin(null)
    if (t.cedula) void buscarVinculo(t.cedula)
  }

  // Con los 10 digitos busca a la persona para confirmar el nombre y traer su correo
  async function buscarVinculo(cedula: string): Promise<void> {
    setPersonaVin(null)
    if (!/^\d{10}$/.test(cedula)) return
    setBuscandoVin(true)
    try {
      const p = await window.api.buscarPersona(cedula)
      setPersonaVin(p)
      if (p?.correo) setCorreoVin((actual) => actual || p.correo || '')
    } catch {
      setPersonaVin(null)
    } finally {
      setBuscandoVin(false)
    }
  }

  async function guardarVinculo(quitar: boolean): Promise<void> {
    if (!vinculando) return
    setGuardando(true)
    try {
      await window.api.vincularCedulaTecnico(vinculando.id, quitar ? '' : cedulaVin)
      if (!quitar && personaVin && correoVin !== (personaVin.correo ?? ''))
        await window.api.guardarCorreo(cedulaVin, correoVin)
      message.success(
        quitar
          ? `${vinculando.nombres}: cédula desvinculada`
          : `${vinculando.nombres}: cédula y correo institucional guardados`
      )
      setVinculando(null)
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setGuardando(false)
      await cargar()
    }
  }

  function cerrarNuevo(): void {
    setNuevo(null)
    setUsuario('')
    setNombre('')
    setNuevoMaestro(false)
    setCedulaVin('')
    setCorreoVin('')
    setPersonaVin(null)
  }

  // Tecnico nuevo (2026-11-27): con la cedula se busca en el escalafon y se llenan solos el grado y
  // nombre; su reparto y correo se ven aqui y la cedula queda vinculada (salen en la orden)
  async function guardarNuevo(): Promise<void> {
    setGuardando(true)
    try {
      if (nuevo === 'admin') {
        const clave = await window.api.crearAdministrador(usuario, nombre, nuevoMaestro)
        cerrarNuevo()
        mostrarClaveTemporal(nombre.trim().toUpperCase(), clave)
      } else {
        await window.api.crearTecnico(nombre, personaVin ? cedulaVin : '')
        if (personaVin && correoVin !== (personaVin.correo ?? ''))
          await window.api.guardarCorreo(cedulaVin, correoVin)
        cerrarNuevo()
        message.success('Técnico agregado: creará su clave la primera vez que entre')
      }
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setGuardando(false)
      await cargar()
    }
  }

  const estadoAdmin = (a: UsuarioAdministrador): React.ReactNode => (
    <Space size={4} wrap>
      {a.maestro ? <Tag color="purple">Maestro</Tag> : <Tag color="blue">Normal</Tag>}
      {a.activo ? <Tag color="green">Activo</Tag> : <Tag>Desactivado</Tag>}
      {a.bloqueado && <Tag color="red">Bloqueado</Tag>}
      {a.claveTemporal && <Tag color="gold">Clave temporal</Tag>}
    </Space>
  )

  // Columna "Reparto de trabajo" (076, 2026-12-03): en que reparto trabaja la cuenta. El tecnico ve
  // solo los tickets de ese reparto; el administrador normal abre en el suyo. Del tecnico sale de
  // su cedula salvo que el maestro ponga otro; vale desde su proximo ingreso.
  const columnaReparto = <T extends UsuarioTecnico | UsuarioAdministrador>(
    rol: 'tecnico' | 'admin'
  ): ColumnsType<T>[number] => ({
    title: (
      <EtiquetaConAyuda ayuda="El reparto cuyos tickets ve y atiende. El técnico solo ve los de su reparto; el administrador normal abre en el suyo y puede ver todos. El cambio vale desde su próximo ingreso.">
        Reparto de trabajo
      </EtiquetaConAyuda>
    ),
    key: 'reparto',
    width: 210,
    render: (_: unknown, c: T) =>
      esMaestroSesion ? (
        <>
          <Select
            size="small"
            style={{ width: 170 }}
            showSearch
            optionFilterProp="label"
            allowClear
            placeholder={rol === 'tecnico' ? 'El de su cédula' : 'Sin reparto'}
            aria-label="Reparto de trabajo"
            value={c.repartoDelEscalafon ? undefined : (c.repartoId ?? undefined)}
            onChange={(v: number | undefined) =>
              void hacer(
                () => window.api.cambiarRepartoTrabajo(rol, c.id, v ?? null),
                'Reparto de trabajo guardado. Vale desde su próximo ingreso.'
              )
            }
            options={repartos.map((r) => ({ value: r.id, label: r.nombre }))}
          />
          {c.repartoDelEscalafon && (
            <Typography.Text type="secondary" style={{ display: 'block', fontSize: 12 }}>
              {c.reparto} (de su cédula)
            </Typography.Text>
          )}
        </>
      ) : c.reparto ? (
        <>
          {c.reparto}
          {c.repartoDelEscalafon && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {' '}
              (de su cédula)
            </Typography.Text>
          )}
        </>
      ) : (
        <Typography.Text type="warning">Sin reparto</Typography.Text>
      )
  })

  const columnasAdmin: ColumnsType<UsuarioAdministrador> = [
    { title: 'Usuario', dataIndex: 'usuario', width: 150 },
    { title: 'Nombre', dataIndex: 'nombre' },
    columnaReparto<UsuarioAdministrador>('admin'),
    {
      title: 'Tipo y estado',
      key: 'estado',
      width: 260,
      render: (_: unknown, a) => estadoAdmin(a)
    },
    {
      title: 'Último ingreso',
      dataIndex: 'ultimoIngreso',
      width: 150,
      render: (f: string | null) => ultimo(f)
    },
    {
      title: 'Acciones',
      key: 'acciones',
      width: 210,
      render: (_: unknown, a) => (
        <Space size={8}>
          <BotonOpcion
            tipo="editar"
            titulo="Restablecer la clave"
            icono={<KeyOutlined />}
            onClick={() => restablecerAdmin(a)}
          />
          {a.bloqueado && (
            <BotonOpcion
              tipo="ver"
              titulo="Desbloquear"
              icono={<UnlockOutlined />}
              onClick={() =>
                hacer(() => window.api.desbloquearAdministrador(a.id), `${a.nombre} desbloqueado`)
              }
            />
          )}
          <MenuAcciones
            acciones={
              a.id === sesion?.id
                ? []
                : [
                    {
                      clave: 'tipo',
                      ayuda: a.maestro
                        ? 'Retira los permisos para gestionar administradores y las opciones de respaldo y restauración.'
                        : 'Concede los permisos de administrador maestro, incluidos gestionar administradores y las opciones de respaldo y restauración.',
                      texto: a.maestro
                        ? 'Pasar a administrador normal'
                        : 'Pasar a administrador maestro',
                      icono: <CrownOutlined />,
                      alElegir: () =>
                        hacer(
                          () => window.api.tipoAdministrador(a.id, !a.maestro),
                          a.maestro
                            ? `${a.nombre} ahora es administrador normal`
                            : `${a.nombre} ahora es administrador maestro`
                        )
                    },
                    {
                      clave: 'activo',
                      ayuda: a.activo
                        ? 'Impide que esta cuenta de administrador vuelva a ingresar. Conserva su historial.'
                        : 'Permite que esta cuenta de administrador vuelva a ingresar con su clave.',
                      texto: a.activo ? 'Desactivar' : 'Activar',
                      icono: a.activo ? <StopOutlined /> : <CheckCircleOutlined />,
                      peligro: a.activo,
                      alElegir: () =>
                        hacer(
                          () => window.api.activarAdministrador(a.id, !a.activo),
                          a.activo ? `${a.nombre} desactivado` : `${a.nombre} activado`
                        )
                    }
                  ]
            }
          />
        </Space>
      )
    }
  ]

  const columnasTecnico: ColumnsType<UsuarioTecnico> = [
    { title: 'Nombre', dataIndex: 'nombres' },
    {
      title: 'Cédula y correo institucional',
      key: 'cedula',
      width: 240,
      render: (_: unknown, t) =>
        t.cedula ? (
          <>
            {t.cedula}
            <Typography.Text type="secondary" style={{ display: 'block', fontSize: 12 }}>
              {t.correo ?? 'Sin correo institucional'}
            </Typography.Text>
          </>
        ) : (
          <Typography.Text type="secondary">Sin vincular</Typography.Text>
        )
    },
    columnaReparto<UsuarioTecnico>('tecnico'),
    {
      title: 'Estado',
      key: 'estado',
      width: 230,
      render: (_: unknown, t) => (
        <Space size={4} wrap>
          {t.activo ? <Tag color="green">Activo</Tag> : <Tag>Desactivado</Tag>}
          {t.bloqueado && <Tag color="red">Bloqueado</Tag>}
          {!t.tieneClave && <Tag color="gold">Sin clave</Tag>}
        </Space>
      )
    },
    {
      title: 'Último ingreso',
      dataIndex: 'ultimoIngreso',
      width: 150,
      render: (f: string | null) => ultimo(f)
    },
    {
      title: 'Acciones',
      key: 'acciones',
      width: 170,
      render: (_: unknown, t) => (
        <Space size={8}>
          <BotonOpcion
            tipo="ver"
            titulo="Cédula y correo institucional"
            icono={<IdcardOutlined />}
            onClick={() => abrirVinculo(t)}
          />
          {t.bloqueado && (
            <BotonOpcion
              tipo="ver"
              titulo="Desbloquear"
              icono={<UnlockOutlined />}
              onClick={() =>
                hacer(() => window.api.desbloquearTecnico(t.id), `${t.nombres} desbloqueado`)
              }
            />
          )}
          <MenuAcciones
            acciones={[
              ...(t.tieneClave
                ? [
                    {
                      clave: 'clave',
                      ayuda:
                        'Restablece el acceso del técnico para que cree una nueva clave al ingresar. Se pedirá confirmar.',
                      texto: 'Restablecer la clave',
                      icono: <KeyOutlined />,
                      peligro: true,
                      alElegir: () => restablecerTecnico(t)
                    }
                  ]
                : []),
              {
                clave: 'activo',
                ayuda: t.activo
                  ? 'Impide que el técnico vuelva a ingresar. Conserva sus tickets y su historial.'
                  : 'Permite que el técnico vuelva a ingresar con su cuenta.',
                texto: t.activo ? 'Desactivar' : 'Activar',
                icono: t.activo ? <StopOutlined /> : <CheckCircleOutlined />,
                peligro: t.activo,
                alElegir: () =>
                  hacer(
                    () => window.api.activarTecnico(t.id, !t.activo),
                    t.activo ? `${t.nombres} desactivado` : `${t.nombres} activado`
                  )
              },
              // Solo el administrador maestro (070): sale de la lista pero queda en el registro
              ...(sesion?.maestro
                ? [
                    {
                      clave: 'eliminar',
                      ayuda:
                        'Quita al técnico de la lista y de los selectores. Sus tickets conservan su nombre y queda registrado quién lo eliminó, cuándo y por qué.',
                      texto: 'Eliminar técnico',
                      icono: <DeleteOutlined />,
                      peligro: true,
                      alElegir: () => {
                        setMotivoEliminar('')
                        setEliminando(t)
                      }
                    }
                  ]
                : [])
            ]}
          />
        </Space>
      )
    }
  ]

  const usuarioValido = /^[a-z0-9._-]{3,30}$/.test(usuario.trim().toLowerCase())
  // Tecnico nuevo del escalafon sin correo registrado: hay que escribirlo
  const faltaCorreoVin = !!personaVin && !personaVin.correo && !correoVin.trim()
  const nuevoListo =
    !!nombre.trim() &&
    (nuevo === 'tecnico'
      ? !buscandoVin &&
        (!correoVin || /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(correoVin)) &&
        // Si la persona no tiene correo en el escalafon, se pide (2026-12-09)
        !faltaCorreoVin
      : usuarioValido)

  return (
    <Card
      title={
        <TituloWidget
          icono={<KeyOutlined />}
          ayuda="Las claves deben tener al menos 8 caracteres, una mayúscula, una minúscula y un número. Nadie puede ver una clave: solo restablecerla."
        >
          {grupo === 'personal' ? 'Cuentas del personal' : 'Cuentas de TICs'}
        </TituloWidget>
      }
    >
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
      {grupo === 'personal' ? (
        <CuentasSolicitantes />
      ) : (
        <Tabs
          items={[
            // Solo el administrador maestro maneja administradores (057)
            sesion?.maestro && {
              key: 'admin',
              label: error ? 'Administradores' : `Administradores (${administradores.length})`,
              children: (
                <>
                  <TarjetaNueva
                    imagen={dibujoNuevoAdmin}
                    nombre="Nuevo administrador"
                    detalle="Crear la cuenta de un administrador del sistema"
                    alPulsar={() => setNuevo('admin')}
                  />
                  <div style={{ marginBottom: 12 }}>{buscador}</div>
                  <Table<UsuarioAdministrador>
                    rowKey="id"
                    size="middle"
                    dataSource={administradoresVistos}
                    locale={{
                      emptyText: buscado ? 'Ningún administrador con ese nombre.' : undefined
                    }}
                    columns={columnasAdmin}
                    pagination={false}
                  />
                </>
              )
            },
            {
              key: 'tecnicos',
              label: error ? 'Técnicos' : `Técnicos (${tecnicos.length})`,
              children: (
                <>
                  <TarjetaNueva
                    imagen={dibujoNuevoTecnico}
                    nombre="Nuevo técnico"
                    detalle="Crear la cuenta de un técnico desde el escalafón"
                    alPulsar={() => setNuevo('tecnico')}
                  />
                  <div style={{ marginBottom: 12 }}>{buscador}</div>
                  <Table<UsuarioTecnico>
                    rowKey="id"
                    size="middle"
                    dataSource={tecnicosVistos}
                    locale={{ emptyText: buscado ? 'Ningún técnico con ese nombre.' : undefined }}
                    columns={columnasTecnico}
                    pagination={false}
                  />
                  {/* Registro de los eliminados (070): no se borran, quedan aqui */}
                  {eliminados.length > 0 && (
                    <Collapse
                      ghost
                      style={{ marginTop: 16 }}
                      items={[
                        {
                          key: 'eliminados',
                          label: `Técnicos eliminados (${eliminados.length})`,
                          children: (
                            <Table<TecnicoEliminado>
                              rowKey="id"
                              size="small"
                              dataSource={eliminados}
                              pagination={false}
                              columns={[
                                { title: 'Nombre', dataIndex: 'nombres' },
                                {
                                  title: 'Eliminado',
                                  key: 'cuando',
                                  render: (_: unknown, e) =>
                                    `${fechaHora(e.eliminadoEn)}${e.eliminadoPor ? ` por ${e.eliminadoPor}` : ''}`
                                },
                                { title: 'Motivo', dataIndex: 'motivo' },
                                { title: 'Tickets a su nombre', dataIndex: 'tickets', width: 160 }
                              ]}
                            />
                          )
                        }
                      ]}
                    />
                  )}
                </>
              )
            }
          ].filter((t) => !!t)}
        />
      )}

      {/* Eliminar tecnico (070): pide el motivo, que queda en el registro */}
      <Modal
        open={eliminando !== null}
        title={`¿Eliminar a ${eliminando?.nombres ?? ''}?`}
        okText="Eliminar técnico"
        cancelText="Volver"
        okButtonProps={{ danger: true, disabled: !motivoEliminar.trim(), loading: guardando }}
        onCancel={() => setEliminando(null)}
        onOk={async () => {
          if (!eliminando) return
          setGuardando(true)
          try {
            await window.api.eliminarTecnico(eliminando.id, motivoEliminar.trim())
            message.success(`${eliminando.nombres} eliminado; queda en el registro`)
            setEliminando(null)
          } catch (err) {
            message.error(limpiarError(err))
          } finally {
            setGuardando(false)
            await cargar()
          }
        }}
      >
        <Typography.Paragraph>
          Ya no podrá entrar ni aparecerá en las listas. Sus tickets conservan su nombre y queda
          registrado quién lo eliminó, cuándo y por qué. No se puede deshacer.
        </Typography.Paragraph>
        <Form layout="vertical">
          <Form.Item label="Motivo" required>
            <Input.TextArea
              value={motivoEliminar}
              onChange={(e) => setMotivoEliminar(e.target.value)}
              maxLength={300}
              autoSize={{ minRows: 2 }}
              placeholder="Ej.: ya no trabaja en TICs, cuenta creada por error"
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={nuevo !== null}
        title={
          <EtiquetaConAyuda
            ayuda={
              nuevo === 'admin'
                ? 'Al guardar se mostrará una clave temporal para entregarle. Al entrar, la cambiará.'
                : 'La primera vez que entre, el técnico creará su propia clave.'
            }
          >
            {nuevo === 'admin' ? 'Nuevo administrador' : 'Nuevo técnico'}
          </EtiquetaConAyuda>
        }
        okText="Guardar"
        cancelText="Volver"
        okButtonProps={{ disabled: !nuevoListo, loading: guardando }}
        onCancel={cerrarNuevo}
        onOk={guardarNuevo}
        destroyOnHidden
      >
        <Form layout="vertical">
          {nuevo === 'admin' && (
            <Form.Item
              label="Usuario"
              required
              help={
                usuario && !usuarioValido
                  ? 'De 3 a 30 letras sin tildes, números, punto, guion o guion bajo, sin espacios'
                  : undefined
              }
              validateStatus={usuario && !usuarioValido ? 'error' : undefined}
            >
              <Input
                value={usuario}
                onChange={(e) => setUsuario(e.target.value.toLowerCase())}
                autoComplete="off"
              />
            </Form.Item>
          )}
          {nuevo === 'admin' && (
            <CampoConAyuda
              ayuda="El administrador maestro también puede gestionar administradores y las opciones de respaldo y restauración."
              label="Tipo"
              required
            >
              <Radio.Group value={nuevoMaestro} onChange={(e) => setNuevoMaestro(e.target.value)}>
                <Space direction="vertical">
                  <Radio value={false}>
                    <b>Administrador</b>: todo, menos manejar administradores y Backup y
                    restauración
                  </Radio>
                  <Radio value={true}>
                    <b>Administrador maestro</b>: todo
                  </Radio>
                </Space>
              </Radio.Group>
            </CampoConAyuda>
          )}
          {nuevo === 'tecnico' && (
            <CampoConAyuda
              ayuda="Vincula al técnico con su ficha del escalafón y completa sus datos para la orden de trabajo. Si no sabe la cédula, búsquelo por apellidos y nombre."
              label="Cédula o nombre del técnico"
            >
              {/* Busca por cedula o por nombre (2026-12-09); si no consta, se escribe el grado y el
                  nombre abajo */}
              <CampoCedula
                enfocar
                onPersona={(p) => {
                  setPersonaVin(p)
                  setCedulaVin(p?.cedula ?? '')
                  if (p) {
                    setNombre(`${p.grado} ${p.nombres}`)
                    setCorreoVin(p.correo ?? '')
                  }
                }}
              />
            </CampoConAyuda>
          )}
          {nuevo === 'tecnico' && personaVin && (
            <CampoConAyuda
              ayuda="Correo institucional de la ficha del técnico en el escalafón. Si no tiene, escríbalo: es obligatorio y se guarda también allí."
              label="Correo institucional"
              required={!personaVin.correo}
              validateStatus={faltaCorreoVin ? 'warning' : undefined}
              help={
                faltaCorreoVin ? 'No tiene correo registrado: escríbalo para continuar' : undefined
              }
            >
              <Input
                value={correoVin}
                maxLength={150}
                inputMode="email"
                placeholder="nombre@fae.mil.ec"
                onChange={(e) => setCorreoVin(e.target.value.trim().toLowerCase())}
              />
            </CampoConAyuda>
          )}
          <Form.Item label="Grado y nombre" required>
            <Input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej.: SGOS. PÉREZ LÓPEZ JUAN"
              maxLength={150}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={vinculando !== null}
        title={vinculando ? `Cédula y correo institucional de ${vinculando.nombres}` : ''}
        onCancel={() => setVinculando(null)}
        footer={
          <Space>
            {vinculando?.cedula && (
              <BotonConAyuda
                ayuda="Desvincula la cédula de esta cuenta técnica; revise la confirmación antes de continuar."
                danger
                disabled={guardando}
                onClick={() => void guardarVinculo(true)}
              >
                Quitar cédula
              </BotonConAyuda>
            )}
            <Button onClick={() => setVinculando(null)}>Cancelar</Button>
            <BotonConAyuda
              ayuda="Guarda la cédula vinculada al técnico y su correo; el correo también se actualiza en el escalafón."
              type="primary"
              loading={guardando}
              disabled={
                !personaVin ||
                (!!correoVin && !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(correoVin))
              }
              onClick={() => void guardarVinculo(false)}
            >
              Guardar
            </BotonConAyuda>
          </Space>
        }
      >
        <Form layout="vertical">
          <CampoConAyuda
            ayuda="Vincula al técnico con su ficha del escalafón y completa sus datos para la orden de trabajo."
            label="Cédula del técnico"
            required
            help={
              buscandoVin
                ? 'Buscando en el escalafón...'
                : personaVin
                  ? `${personaVin.grado} ${personaVin.nombres}`
                  : cedulaVin.length === 10
                    ? 'No consta en el escalafón'
                    : undefined
            }
            validateStatus={
              cedulaVin.length === 10 && !buscandoVin && !personaVin ? 'error' : undefined
            }
          >
            <Input
              value={cedulaVin}
              maxLength={10}
              inputMode="numeric"
              placeholder="0000000000"
              onChange={(e) => {
                const c = e.target.value.replace(/\D/g, '')
                setCedulaVin(c)
                void buscarVinculo(c)
              }}
            />
          </CampoConAyuda>
          <CampoConAyuda
            ayuda="Correo institucional de la ficha del técnico en el escalafón. Si lo cambia aquí, también se actualizará allí."
            label="Correo institucional"
          >
            <Input
              value={correoVin}
              maxLength={150}
              inputMode="email"
              placeholder="nombre@fae.mil.ec"
              disabled={!personaVin}
              onChange={(e) => setCorreoVin(e.target.value.trim().toLowerCase())}
            />
          </CampoConAyuda>
        </Form>
      </Modal>
    </Card>
  )
}

export default Usuarios
