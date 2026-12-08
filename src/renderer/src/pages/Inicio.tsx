import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import {
  ClockCircleOutlined,
  DesktopOutlined,
  ExclamationCircleOutlined,
  FlagOutlined,
  HourglassOutlined,
  InboxOutlined,
  RollbackOutlined,
  ToolOutlined,
  UserDeleteOutlined,
  UserOutlined
} from '@ant-design/icons'
import dibujoEsperando from '../assets/menu/esperando.svg'
import dibujoAtendiendo from '../assets/menu/atendiendo.svg'
import dibujoAtrasados from '../assets/menu/atrasados.svg'
import dibujoPrioritarios from '../assets/menu/prioritarios.svg'
import dibujoEsperaRepuesto from '../assets/menu/espera-repuesto.svg'
import dibujoPorDevolver from '../assets/menu/por-devolver.svg'
import dibujoControlEquipos from '../assets/menu/control-equipos.svg'
import dibujoConResponsable from '../assets/menu/con-responsable.svg'
import dibujoBodega from '../assets/menu/bodega.svg'
import dibujoReparacion from '../assets/menu/reparacion.svg'
import dibujoEquiposSinResponsable from '../assets/menu/equipos-sin-responsable.svg'
import type { SituacionEquipo } from '../../../shared/tipos'
import { diaDePlazo } from '../../../shared/etapas'
import { useSesion } from '../utils/sesion'
import { limpiarError } from '../utils/formato'
import {
  EstadoCifras,
  GrupoTarjetas,
  PortadaInicio,
  type TarjetaInicio
} from '../components/TarjetasInicio'

// Pantalla de inicio (2026-12-02, pedido de Christopher): una portada con la foto del avion bajo un
// velo azul marino y, debajo, como esta el trabajo hoy. No repite el menu lateral: cada tarjeta es
// una cifra (tickets esperando, atrasados, prioritarios, equipos por devolver, equipos por
// situacion) y lleva a la pantalla donde se atiende. El tecnico ve menos tarjetas (las de su
// trabajo); el solicitante tiene el suyo en InicioSolicitante.tsx.

type Cifras = {
  esperando: number
  atendiendo: number
  enEspera: number
  prioritarios: number
  atrasados: number
  diasAtencion: number
  porDevolver: number
  equipos: Record<SituacionEquipo, number> & { total: number }
}

async function leerCifras(): Promise<Cifras> {
  const [bandeja, avisos, equipos] = await Promise.all([
    window.api.bandejaAtencion(),
    window.api.listarAvisos(),
    window.api.resumenEquipos()
  ])
  const abiertos = bandeja.tickets.filter((t) => [1, 2, 3].includes(t.estadoId))
  return {
    esperando: abiertos.filter((t) => t.estadoId === 1).length,
    atendiendo: abiertos.filter((t) => t.estadoId === 2).length,
    enEspera: abiertos.filter((t) => t.estadoId === 3).length,
    prioritarios: abiertos.filter((t) => t.casoPrioritario).length,
    // Mismo criterio que Atencion: ESPERANDO o SIENDO ATENDIDO sin el equipo en TICs, pasado el plazo
    atrasados: abiertos.filter(
      (t) =>
        (t.estadoId === 1 || t.estadoId === 2) &&
        !t.equipoRecibidoEn &&
        diaDePlazo(t.creadoEn, bandeja.diasAtencion).vencido
    ).length,
    diasAtencion: bandeja.diasAtencion,
    porDevolver: avisos.length,
    equipos
  }
}

type Props = { nombre: string; rol: string }

export default function Inicio({ nombre, rol }: Props): React.JSX.Element {
  const navegar = useNavigate()
  const esAdmin = useSesion()?.rol === 'admin'
  const [cifras, setCifras] = useState<Cifras | null>(null)
  const [error, setError] = useState('')

  const cargar = useCallback(async (): Promise<void> => {
    try {
      setCifras(await leerCifras())
      setError('')
    } catch (err) {
      setError(limpiarError(err))
    }
  }, [])
  useEffect(() => {
    void Promise.resolve().then(cargar)
  }, [cargar])

  const atencion = (): void => void navegar('/atencion')
  const panel = (situacion?: SituacionEquipo) => (): void =>
    void navegar('/panel-equipos', { state: situacion ? { situacion } : null })

  const tickets: TarjetaInicio[] = cifras
    ? [
        {
          clave: 'esperando',
          icono: HourglassOutlined,
          imagen: dibujoEsperando,
          cifra: cifras.esperando,
          nombre: 'Esperando atención',
          ir: atencion
        },
        {
          clave: 'atendiendo',
          icono: ToolOutlined,
          imagen: dibujoAtendiendo,
          cifra: cifras.atendiendo,
          nombre: 'Siendo atendidos',
          ir: atencion
        },
        {
          clave: 'atrasados',
          icono: ExclamationCircleOutlined,
          imagen: dibujoAtrasados,
          cifra: cifras.atrasados,
          nombre: 'Atrasados',
          detalle: `Pasaron sus ${cifras.diasAtencion} días`,
          alerta: cifras.atrasados > 0,
          ir: atencion
        },
        {
          clave: 'prioritarios',
          icono: FlagOutlined,
          imagen: dibujoPrioritarios,
          cifra: cifras.prioritarios,
          nombre: 'Casos prioritarios',
          detalle: 'Abiertos',
          alerta: cifras.prioritarios > 0,
          ir: atencion
        },
        {
          clave: 'espera',
          icono: ClockCircleOutlined,
          imagen: dibujoEsperaRepuesto,
          cifra: cifras.enEspera,
          nombre: 'En espera de repuesto',
          ir: () => void navegar(esAdmin ? '/incidencias-del-mes' : '/atencion')
        },
        {
          clave: 'devolver',
          icono: RollbackOutlined,
          imagen: dibujoPorDevolver,
          cifra: cifras.porDevolver,
          nombre: 'Equipos por devolver',
          ir: () => void navegar(esAdmin ? '/equipos-por-devolver' : '/atencion')
        }
      ]
    : []
  const equipos: TarjetaInicio[] = cifras
    ? [
        {
          clave: 'total',
          icono: DesktopOutlined,
          imagen: dibujoControlEquipos,
          cifra: cifras.equipos.total,
          nombre: 'Equipos registrados',
          ir: panel()
        },
        {
          clave: 'responsable',
          icono: UserOutlined,
          imagen: dibujoConResponsable,
          cifra: cifras.equipos['CON RESPONSABLE'],
          nombre: 'Con responsable',
          ir: panel('CON RESPONSABLE')
        },
        {
          clave: 'bodega',
          icono: InboxOutlined,
          imagen: dibujoBodega,
          cifra: cifras.equipos['EN BODEGA'],
          nombre: 'En bodega',
          ir: panel('EN BODEGA')
        },
        {
          clave: 'reparacion',
          icono: ToolOutlined,
          imagen: dibujoReparacion,
          cifra: cifras.equipos['EN REPARACIÓN'],
          nombre: 'En reparación',
          ir: panel('EN REPARACIÓN')
        },
        {
          clave: 'sin-custodio',
          icono: UserDeleteOutlined,
          imagen: dibujoEquiposSinResponsable,
          cifra: cifras.equipos['SIN CUSTODIO'],
          nombre: 'Sin custodio',
          ir: panel('SIN CUSTODIO')
        }
      ]
    : []

  // El tecnico: solo los tickets de su trabajo y los equipos en bodega o en reparacion
  const deTecnico = new Set([
    'esperando',
    'atendiendo',
    'atrasados',
    'prioritarios',
    'total',
    'bodega',
    'reparacion'
  ])
  const ver = (t: TarjetaInicio): boolean => esAdmin || deTecnico.has(t.clave)

  return (
    <div className="inicio">
      <PortadaInicio
        nombre={nombre}
        rol={rol}
        textoNuevo="Nuevo ticket"
        alNuevo={() => void navegar('/altas')}
        alActualizar={() => void cargar()}
      />
      <EstadoCifras cargado={cifras !== null} error={error} />
      {cifras && <GrupoTarjetas titulo="Tickets abiertos" tarjetas={tickets.filter(ver)} />}
      {cifras && <GrupoTarjetas titulo="Equipos" tarjetas={equipos.filter(ver)} tono="equipos" />}
    </div>
  )
}
