import { useNavigate } from 'react-router'
import {
  ApiOutlined,
  ClearOutlined,
  CloudServerOutlined,
  DesktopOutlined,
  EditOutlined,
  FlagOutlined,
  HistoryOutlined,
  IdcardOutlined,
  KeyOutlined,
  TeamOutlined
} from '@ant-design/icons'
import { GrupoTarjetas, PortadaInicio, type TarjetaInicio } from '../../components/TarjetasInicio'
import { useSesion } from '../../utils/sesion'

// Administracion (2026-12-02, pedido de Christopher): un solo boton en el menu que abre esta
// pantalla, con la misma portada y las mismas tarjetas del Inicio. Cada tarjeta abre su pantalla.
// Las del administrador maestro solo se ven para el.
function Administracion({ nombre, rol }: { nombre: string; rol: string }): React.JSX.Element {
  const navegar = useNavigate()
  const sesion = useSesion()
  const maestro = sesion?.rol === 'admin' && sesion.maestro === true
  const ir = (ruta: string) => () => void navegar(ruta)

  const personal: TarjetaInicio[] = [
    {
      clave: 'escalafon',
      icono: TeamOutlined,
      nombre: 'Actualizar escalafón',
      detalle: 'Cargar el escalafón nuevo del personal',
      ir: ir('/escalafon')
    },
    {
      clave: 'parque',
      icono: DesktopOutlined,
      nombre: 'Cargar parque informático',
      detalle: 'Equipos de un reparto desde OCS o Excel',
      ir: ir('/cargar-inventario')
    },
    {
      clave: 'personal',
      icono: IdcardOutlined,
      nombre: 'Cuentas del personal',
      detalle: 'Cuentas de quienes piden tickets: claves y desbloqueo',
      ir: ir('/cuentas-personal')
    },
    {
      clave: 'tics',
      icono: KeyOutlined,
      nombre: 'Cuentas de TICs',
      detalle: 'Técnicos y administradores: crear, claves y desbloqueo',
      ir: ir('/usuarios')
    },
    {
      clave: 'conexiones',
      icono: ApiOutlined,
      nombre: 'Conexiones en red',
      detalle: 'Quién está conectado y desde qué PC',
      ir: ir('/conexiones')
    }
  ]
  const orden: TarjetaInicio[] = [
    {
      clave: 'firmas',
      icono: EditOutlined,
      nombre: 'Pies de firma',
      detalle: 'Supervisor y jefe en la orden de trabajo',
      ir: ir('/firmas-orden')
    },
    {
      clave: 'prioridad',
      icono: FlagOutlined,
      nombre: 'Prioridad por grado',
      detalle: 'Prioridad del ticket según el grado',
      ir: ir('/prioridad-grados')
    }
  ]
  const sistema: TarjetaInicio[] = [
    {
      clave: 'backup',
      icono: CloudServerOutlined,
      nombre: 'Backup y restauración',
      detalle: 'Respaldo externo y recuperar el sistema',
      ir: ir('/backup')
    },
    {
      clave: 'actividad',
      icono: HistoryOutlined,
      nombre: 'Registro de actividad',
      detalle: 'Quién entró y qué hizo',
      ir: ir('/actividad')
    },
    {
      clave: 'encerar',
      icono: ClearOutlined,
      nombre: 'Encerar el sistema',
      detalle: 'Dejar en cero lo de prueba antes del uso real',
      ir: ir('/encerar')
    }
  ]

  return (
    <div className="inicio">
      <PortadaInicio titulo="ADMINISTRACIÓN" nombre={nombre} rol={rol} />
      <GrupoTarjetas titulo="Personal y accesos" tarjetas={personal} />
      <GrupoTarjetas titulo="Orden de trabajo" tarjetas={orden} />
      {maestro && <GrupoTarjetas titulo="Sistema (administrador maestro)" tarjetas={sistema} />}
    </div>
  )
}

export default Administracion
