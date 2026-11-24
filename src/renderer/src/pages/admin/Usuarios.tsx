import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  App,
  Button,
  Card,
  Form,
  Input,
  Modal,
  Space,
  Table,
  Tabs,
  Tag,
  Typography
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import {
  CheckCircleOutlined,
  KeyOutlined,
  PlusOutlined,
  StopOutlined,
  UnlockOutlined
} from '@ant-design/icons'
import BotonOpcion from '../../components/BotonOpcion'
import type { UsuarioAdministrador, UsuarioTecnico } from '../../../../shared/tipos'
import { fechaHora, limpiarError } from '../../utils/formato'
import { useSesion } from '../../utils/sesion'
import TituloWidget from '../../components/TituloWidget'
import CuentasSolicitantes from './CuentasSolicitantes'

// "Usuarios y claves" (migracion 032, solo administrador): administradores y tecnicos.
// - Administrador nuevo o restablecido: la base genera una clave temporal que se muestra UNA vez;
//   al entrar, la app le obliga a cambiarla.
// - Tecnico restablecido: se le borra la clave y la crea el mismo la proxima vez que entre.
// - Desbloquear: quien se equivoco 5 veces queda bloqueado 5 minutos; aqui se le quita antes.
// - Desactivar: ya no puede entrar, pero su nombre sigue en los tickets que atendio.
// Las claves nunca se ven: solo si hay clave, si esta bloqueado y el ultimo ingreso.

const ultimo = (fecha: string | null): string => (fecha ? fechaHora(fecha) : 'Nunca')

function Usuarios(): React.JSX.Element {
  const { message, modal } = App.useApp()
  const sesion = useSesion()
  const [administradores, setAdministradores] = useState<UsuarioAdministrador[]>([])
  const [tecnicos, setTecnicos] = useState<UsuarioTecnico[]>([])
  const [error, setError] = useState('')
  // Ventanas de "Nuevo administrador" y "Nuevo tecnico"
  const [nuevo, setNuevo] = useState<'admin' | 'tecnico' | null>(null)
  const [usuario, setUsuario] = useState('')
  const [nombre, setNombre] = useState('')
  const [guardando, setGuardando] = useState(false)

  const cargar = useCallback(async (): Promise<void> => {
    try {
      const lista = await window.api.listarUsuarios()
      setAdministradores(lista.administradores)
      setTecnicos(lista.tecnicos)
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
      cancelText: 'Volver',
      onOk: () =>
        hacer(() => window.api.restablecerTecnico(t.id), `${t.nombres} creará una clave nueva`)
    })
  }

  function cerrarNuevo(): void {
    setNuevo(null)
    setUsuario('')
    setNombre('')
  }

  async function guardarNuevo(): Promise<void> {
    setGuardando(true)
    try {
      if (nuevo === 'admin') {
        const clave = await window.api.crearAdministrador(usuario, nombre)
        cerrarNuevo()
        mostrarClaveTemporal(nombre.trim().toUpperCase(), clave)
      } else {
        await window.api.crearTecnico(nombre)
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
      {a.activo ? <Tag color="green">Activo</Tag> : <Tag>Desactivado</Tag>}
      {a.bloqueado && <Tag color="red">Bloqueado</Tag>}
      {a.claveTemporal && <Tag color="gold">Clave temporal</Tag>}
    </Space>
  )

  const columnasAdmin: ColumnsType<UsuarioAdministrador> = [
    { title: 'Usuario', dataIndex: 'usuario', width: 150 },
    { title: 'Nombre', dataIndex: 'nombre' },
    { title: 'Estado', key: 'estado', width: 230, render: (_: unknown, a) => estadoAdmin(a) },
    {
      title: 'Último ingreso',
      dataIndex: 'ultimoIngreso',
      width: 150,
      render: (f: string | null) => ultimo(f)
    },
    {
      title: 'Opciones',
      key: 'acciones',
      width: 170,
      render: (_: unknown, a) => (
        <Space size={8} wrap>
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
          {a.id !== sesion?.id && (
            <BotonOpcion
              tipo={a.activo ? 'baja' : 'equipo'}
              titulo={a.activo ? 'Desactivar' : 'Activar'}
              icono={a.activo ? <StopOutlined /> : <CheckCircleOutlined />}
              onClick={() =>
                hacer(
                  () => window.api.activarAdministrador(a.id, !a.activo),
                  a.activo ? `${a.nombre} desactivado` : `${a.nombre} activado`
                )
              }
            />
          )}
        </Space>
      )
    }
  ]

  const columnasTecnico: ColumnsType<UsuarioTecnico> = [
    { title: 'Nombre', dataIndex: 'nombres' },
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
      title: 'Opciones',
      key: 'acciones',
      width: 170,
      render: (_: unknown, t) => (
        <Space size={8} wrap>
          {t.tieneClave && (
            <BotonOpcion
              tipo="editar"
              titulo="Restablecer la clave"
              icono={<KeyOutlined />}
              onClick={() => restablecerTecnico(t)}
            />
          )}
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
          <BotonOpcion
            tipo={t.activo ? 'baja' : 'equipo'}
            titulo={t.activo ? 'Desactivar' : 'Activar'}
            icono={t.activo ? <StopOutlined /> : <CheckCircleOutlined />}
            onClick={() =>
              hacer(
                () => window.api.activarTecnico(t.id, !t.activo),
                t.activo ? `${t.nombres} desactivado` : `${t.nombres} activado`
              )
            }
          />
        </Space>
      )
    }
  ]

  const usuarioValido = /^[a-z0-9._-]{3,30}$/.test(usuario.trim().toLowerCase())
  const nuevoListo = !!nombre.trim() && (nuevo === 'tecnico' || usuarioValido)

  return (
    <Card title={<TituloWidget icono={<KeyOutlined />}>Usuarios y claves</TituloWidget>}>
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        title="Las claves deben tener al menos 8 caracteres, una mayúscula, una minúscula y un número. Nadie puede ver una clave: solo restablecerla."
      />
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
      <Tabs
        items={[
          {
            key: 'solicitantes',
            label: 'Usuarios solicitantes',
            children: <CuentasSolicitantes />
          },
          {
            key: 'admin',
            label: error ? 'Administradores' : `Administradores (${administradores.length})`,
            children: (
              <>
                <Button
                  icon={<PlusOutlined />}
                  style={{ marginBottom: 12 }}
                  onClick={() => setNuevo('admin')}
                >
                  Nuevo administrador
                </Button>
                <Table<UsuarioAdministrador>
                  rowKey="id"
                  size="middle"
                  dataSource={administradores}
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
                <Button
                  icon={<PlusOutlined />}
                  style={{ marginBottom: 12 }}
                  onClick={() => setNuevo('tecnico')}
                >
                  Nuevo técnico
                </Button>
                <Table<UsuarioTecnico>
                  rowKey="id"
                  size="middle"
                  dataSource={tecnicos}
                  columns={columnasTecnico}
                  pagination={false}
                />
              </>
            )
          }
        ]}
      />

      <Modal
        open={nuevo !== null}
        title={nuevo === 'admin' ? 'Nuevo administrador' : 'Nuevo técnico'}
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
                  : 'Con este usuario entrará. Ej.: juan.perez'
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
          <Form.Item label="Grado y nombre" required>
            <Input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej.: SGOS. PÉREZ LÓPEZ JUAN"
              maxLength={150}
            />
          </Form.Item>
        </Form>
        <Typography.Text type="secondary">
          {nuevo === 'admin'
            ? 'Al guardar se mostrará una clave temporal para entregarle. Al entrar, la cambiará.'
            : 'La primera vez que entre, el técnico creará su propia clave.'}
        </Typography.Text>
      </Modal>
    </Card>
  )
}

export default Usuarios
