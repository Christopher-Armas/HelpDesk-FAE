import { useNavigate } from 'react-router'
import {
  BarChartOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
  ClusterOutlined,
  DesktopOutlined,
  FileSearchOutlined,
  FolderOutlined,
  HistoryOutlined,
  OrderedListOutlined,
  PieChartOutlined,
  RollbackOutlined,
  SearchOutlined,
  StopOutlined,
  SwapOutlined,
  UserDeleteOutlined
} from '@ant-design/icons'
import dibujoControl from '../../assets/menu/control-equipos.svg'
import dibujoRastreo from '../../assets/menu/rastreo-equipos.svg'
import dibujoParque from '../../assets/menu/procesador.svg'
import dibujoPases from '../../assets/menu/pases.svg'
import dibujoConsulta from '../../assets/menu/consulta-equipos.svg'
import dibujoSinResponsable from '../../assets/menu/equipos-sin-responsable.svg'
import dibujoPorDevolver from '../../assets/menu/por-devolver.svg'
import dibujoEsperaRepuesto from '../../assets/menu/espera-repuesto.svg'
import dibujoArchivados from '../../assets/menu/archivados.svg'
import dibujoAnulados from '../../assets/menu/anulados.svg'
import dibujoReportePersonalizado from '../../assets/menu/reporte-personalizado.svg'
import dibujoInformeMes from '../../assets/menu/informe-mes.svg'
import dibujoInformeTrimestre from '../../assets/menu/informe-trimestre.svg'
import dibujoResumenReparto from '../../assets/menu/resumen-reparto.svg'
import dibujoSecuencia from '../../assets/menu/secuencia.svg'
import type { Plazos } from '../../../../shared/tipos'
import { GrupoTarjetas, PortadaInicio, type TarjetaInicio } from '../../components/TarjetasInicio'

// Seguimiento y plazos, Reportes de tickets e Inventario de equipos (2026-12-07): un
// solo boton en el menu, como Administracion, que abre sus opciones en tarjetas.
type Props = { nombre: string; rol: string }
type Opcion = Omit<TarjetaInicio, 'clave' | 'ir'> & { ruta: string }

function MenuTarjetas({
  nombre,
  rol,
  titulo,
  grupo,
  opciones
}: Props & { titulo: string; grupo: string; opciones: Opcion[] }): React.JSX.Element {
  const navegar = useNavigate()
  return (
    <div className="inicio">
      <PortadaInicio titulo={titulo} nombre={nombre} rol={rol} />
      <GrupoTarjetas
        titulo={grupo}
        tarjetas={opciones.map(({ ruta, ...o }) => ({
          ...o,
          clave: ruta,
          ir: () => void navegar(ruta)
        }))}
      />
    </div>
  )
}

// Los plazos salen de la configuracion de la base (029); mientras carga o si falla, los de siempre
export function SeguimientoPlazos({
  plazos,
  ...quien
}: Props & { plazos: Plazos | null }): React.JSX.Element {
  return (
    <MenuTarjetas
      {...quien}
      titulo="SEGUIMIENTO Y PLAZOS"
      grupo="Tickets por etapa"
      opciones={[
        {
          ruta: '/equipos-por-devolver',
          icono: RollbackOutlined,
          imagen: dibujoPorDevolver,
          nombre: 'Equipos por devolver',
          detalle: `Plazo: ${plazos?.diasEspera ?? 7} días`
        },
        {
          ruta: '/incidencias-del-mes',
          icono: ClockCircleOutlined,
          imagen: dibujoEsperaRepuesto,
          nombre: 'En espera de repuesto',
          detalle: `Plazo: ${plazos?.diasRepuesto ?? 30} días`
        },
        {
          ruta: '/esperando-pieza',
          icono: FolderOutlined,
          imagen: dibujoArchivados,
          nombre: 'Tickets archivados',
          detalle: `Plazo: ${plazos?.mesesArchivado ?? 3} meses`
        },
        {
          ruta: '/tickets-anulados',
          icono: StopOutlined,
          imagen: dibujoAnulados,
          nombre: 'Tickets anulados',
          detalle: 'Los tickets dados de baja'
        }
      ]}
    />
  )
}

export function ReportesTickets(quien: Props): React.JSX.Element {
  return (
    <MenuTarjetas
      {...quien}
      titulo="REPORTES DE TICKETS"
      grupo="Reportes"
      opciones={[
        {
          ruta: '/reportes',
          icono: FileSearchOutlined,
          imagen: dibujoReportePersonalizado,
          nombre: 'Reporte personalizado',
          detalle: 'Lista de tickets con los filtros que elija'
        },
        {
          ruta: '/informe-del-mes',
          icono: CalendarOutlined,
          imagen: dibujoInformeMes,
          nombre: 'Informe del mes',
          detalle: 'Cifras de los tickets de un mes'
        },
        {
          ruta: '/informe-del-trimestre',
          icono: BarChartOutlined,
          imagen: dibujoInformeTrimestre,
          nombre: 'Informe del trimestre',
          detalle: 'Cifras de los tickets de un trimestre'
        },
        {
          ruta: '/resumen-reparto',
          icono: ClusterOutlined,
          imagen: dibujoResumenReparto,
          nombre: 'Resumen por reparto',
          detalle: 'Tickets de cada reparto'
        },
        {
          ruta: '/control-numeracion',
          icono: OrderedListOutlined,
          imagen: dibujoSecuencia,
          nombre: 'Auditoría de secuencia',
          detalle: 'Control de la numeración de los tickets'
        }
      ]}
    />
  )
}

// El tecnico ve el Panel, el Rastreo y los Pases (el administrador los tiene en Administracion)
export function InventarioEquipos({
  esAdmin,
  ...quien
}: Props & { esAdmin: boolean }): React.JSX.Element {
  const opciones: Opcion[] = [
    {
      ruta: '/panel-equipos',
      icono: DesktopOutlined,
      imagen: dibujoControl,
      nombre: 'Control de equipos',
      detalle: 'Todos los equipos: buscar, ingresar, corregir y mover',
      principal: true
    },
    {
      ruta: '/rastreo-equipos',
      icono: HistoryOutlined,
      imagen: dibujoRastreo,
      nombre: 'Rastreo de equipos',
      detalle: 'Por dónde pasó cada equipo y quién lo tuvo'
    },
    {
      ruta: '/parque-informatico',
      icono: PieChartOutlined,
      imagen: dibujoParque,
      nombre: 'Parque informático',
      detalle: 'Procesadores, memoria, discos y sistemas'
    }
  ]
  if (esAdmin)
    opciones.push(
      {
        ruta: '/consulta-equipos',
        icono: SearchOutlined,
        imagen: dibujoConsulta,
        nombre: 'Consulta de equipos',
        detalle: 'Los datos y los tickets de un equipo'
      },
      {
        ruta: '/equipos-sin-responsable',
        icono: UserDeleteOutlined,
        imagen: dibujoSinResponsable,
        nombre: 'Equipos sin responsable',
        detalle: 'Asignar una persona a los que no tienen'
      }
    )
  else
    opciones.push({
      ruta: '/pases-equipos',
      icono: SwapOutlined,
      imagen: dibujoPases,
      nombre: 'Pases',
      detalle: 'Personal que sale a otro reparto y sus equipos'
    })
  return (
    <MenuTarjetas {...quien} titulo="INVENTARIO DE EQUIPOS" grupo="Equipos" opciones={opciones} />
  )
}
