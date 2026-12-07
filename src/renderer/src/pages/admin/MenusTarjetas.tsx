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
  RollbackOutlined,
  SearchOutlined,
  StopOutlined,
  UserDeleteOutlined
} from '@ant-design/icons'
import type { Plazos } from '../../../../shared/tipos'
import { GrupoTarjetas, PortadaInicio, type TarjetaInicio } from '../../components/TarjetasInicio'

// Seguimiento y plazos, Reportes de tickets e Inventario de equipos (2026-12-07, pedido de
// Christopher): un solo boton en el menu, como Administracion, que abre sus opciones en tarjetas.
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
          nombre: 'Equipos por devolver',
          detalle: `Plazo: ${plazos?.diasEspera ?? 7} días`
        },
        {
          ruta: '/incidencias-del-mes',
          icono: ClockCircleOutlined,
          nombre: 'En espera de repuesto',
          detalle: `Plazo: ${plazos?.diasRepuesto ?? 30} días`
        },
        {
          ruta: '/esperando-pieza',
          icono: FolderOutlined,
          nombre: 'Tickets archivados',
          detalle: `Plazo: ${plazos?.mesesArchivado ?? 3} meses`
        },
        {
          ruta: '/tickets-anulados',
          icono: StopOutlined,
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
          nombre: 'Reporte personalizado',
          detalle: 'Lista de tickets con los filtros que elija'
        },
        {
          ruta: '/informe-del-mes',
          icono: CalendarOutlined,
          nombre: 'Informe del mes',
          detalle: 'Cifras de los tickets de un mes'
        },
        {
          ruta: '/informe-del-trimestre',
          icono: BarChartOutlined,
          nombre: 'Informe del trimestre',
          detalle: 'Cifras de los tickets de un trimestre'
        },
        {
          ruta: '/resumen-reparto',
          icono: ClusterOutlined,
          nombre: 'Resumen por reparto',
          detalle: 'Tickets de cada reparto'
        },
        {
          ruta: '/control-numeracion',
          icono: OrderedListOutlined,
          nombre: 'Auditoría de secuencia',
          detalle: 'Control de la numeración de los tickets'
        }
      ]}
    />
  )
}

// El tecnico ve solo el Panel y el Rastreo
export function InventarioEquipos({
  esAdmin,
  ...quien
}: Props & { esAdmin: boolean }): React.JSX.Element {
  const opciones: Opcion[] = [
    {
      ruta: '/panel-equipos',
      icono: DesktopOutlined,
      nombre: 'Control de equipos',
      detalle: 'Todos los equipos: buscar, ingresar, corregir y mover',
      principal: true
    },
    {
      ruta: '/rastreo-equipos',
      icono: HistoryOutlined,
      nombre: 'Rastreo de equipos',
      detalle: 'Por dónde pasó cada equipo'
    }
  ]
  if (esAdmin)
    opciones.push(
      {
        ruta: '/consulta-equipos',
        icono: SearchOutlined,
        nombre: 'Consulta de equipos',
        detalle: 'Los datos y los tickets de un equipo'
      },
      {
        ruta: '/equipos-sin-responsable',
        icono: UserDeleteOutlined,
        nombre: 'Equipos sin responsable',
        detalle: 'Asignar una persona a los que no tienen'
      }
    )
  return (
    <MenuTarjetas {...quien} titulo="INVENTARIO DE EQUIPOS" grupo="Equipos" opciones={opciones} />
  )
}
