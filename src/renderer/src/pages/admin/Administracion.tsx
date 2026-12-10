import { useNavigate } from 'react-router'
import {
  ApiOutlined,
  ClearOutlined,
  CloudServerOutlined,
  DesktopOutlined,
  EditOutlined,
  FileTextOutlined,
  FlagOutlined,
  HistoryOutlined,
  IdcardOutlined,
  KeyOutlined,
  SwapOutlined,
  TeamOutlined
} from '@ant-design/icons'
import dibujoEscalafon from '../../assets/menu/escalafon.svg'
import dibujoParque from '../../assets/menu/parque.svg'
import dibujoCuentasPersonal from '../../assets/menu/cuentas-personal.svg'
import dibujoPases from '../../assets/menu/pases.svg'
import dibujoCuentasTics from '../../assets/menu/cuentas-tics.svg'
import dibujoConexiones from '../../assets/menu/conexiones.svg'
import dibujoFirmas from '../../assets/menu/firmas.svg'
import dibujoSiglas from '../../assets/menu/informe-mes.svg'
import dibujoPrioridad from '../../assets/menu/prioridad.svg'
import dibujoBackup from '../../assets/menu/backup.svg'
import dibujoActividad from '../../assets/menu/actividad.svg'
import dibujoEncerar from '../../assets/menu/encerar.svg'
import { GrupoTarjetas, PortadaInicio, type TarjetaInicio } from '../../components/TarjetasInicio'
import { useSesion } from '../../utils/sesion'

// Administracion (2026-12-02): un solo boton en el menu que abre esta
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
      imagen: dibujoEscalafon,
      nombre: 'Actualizar escalafón',
      detalle: 'Cargar el escalafón nuevo del personal',
      ir: ir('/escalafon')
    },
    {
      clave: 'parque',
      icono: DesktopOutlined,
      imagen: dibujoParque,
      nombre: 'Cargar parque informático',
      detalle: 'Equipos de un reparto desde OCS o Excel',
      ir: ir('/cargar-inventario')
    },
    {
      clave: 'personal',
      icono: IdcardOutlined,
      imagen: dibujoCuentasPersonal,
      nombre: 'Cuentas del personal',
      detalle: 'Cuentas de quienes piden tickets: claves y desbloqueo',
      ir: ir('/cuentas-personal')
    },
    {
      clave: 'tics',
      icono: KeyOutlined,
      imagen: dibujoCuentasTics,
      nombre: 'Cuentas de TICs',
      detalle: 'Técnicos y administradores: crear, claves y desbloqueo',
      ir: ir('/usuarios')
    },
    {
      clave: 'pases',
      icono: SwapOutlined,
      imagen: dibujoPases,
      nombre: 'Pases',
      detalle: 'Personal que sale a otro reparto y sus equipos',
      ir: ir('/pases')
    },
    {
      clave: 'conexiones',
      icono: ApiOutlined,
      imagen: dibujoConexiones,
      nombre: 'Conexiones en red',
      detalle: 'Quién está conectado y desde qué PC',
      ir: ir('/conexiones')
    }
  ]
  const orden: TarjetaInicio[] = [
    {
      clave: 'firmas',
      icono: EditOutlined,
      imagen: dibujoFirmas,
      nombre: 'Pies de firma',
      detalle: 'Supervisor y jefe en la orden de trabajo',
      ir: ir('/firmas-orden')
    },
    {
      clave: 'siglas-informe',
      icono: FileTextOutlined,
      imagen: dibujoSiglas,
      nombre: 'Siglas del informe',
      detalle: 'Siglas del informe técnico de cada reparto',
      ir: ir('/siglas-informe')
    },
    {
      clave: 'prioridad',
      icono: FlagOutlined,
      imagen: dibujoPrioridad,
      nombre: 'Prioridad por grado',
      detalle: 'Prioridad del ticket según el grado',
      ir: ir('/prioridad-grados')
    }
  ]
  const sistema: TarjetaInicio[] = [
    {
      clave: 'backup',
      icono: CloudServerOutlined,
      imagen: dibujoBackup,
      nombre: 'Backup y restauración',
      detalle: 'Respaldo externo y recuperar el sistema',
      ir: ir('/backup')
    },
    {
      clave: 'actividad',
      icono: HistoryOutlined,
      imagen: dibujoActividad,
      nombre: 'Registro de actividad',
      detalle: 'Quién entró y qué hizo',
      ir: ir('/actividad')
    },
    {
      clave: 'encerar',
      icono: ClearOutlined,
      imagen: dibujoEncerar,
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
