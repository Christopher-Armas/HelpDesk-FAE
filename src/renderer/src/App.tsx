import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import {
  BarChartOutlined,
  ClockCircleOutlined,
  DesktopOutlined,
  FileSearchOutlined,
  FileTextOutlined,
  HomeOutlined,
  InboxOutlined,
  QuestionCircleOutlined,
  SettingOutlined
} from '@ant-design/icons'
import AyudaControl from './components/AyudaControl'
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router'
import {
  App as AntApp,
  Badge,
  ConfigProvider,
  Layout,
  Menu,
  Modal,
  Space,
  Typography,
  theme as temaAntd
} from 'antd'
import type { Plazos, RecordatorioEscalafon, Sesion } from '../../shared/tipos'
import type { CierreRemoto } from '../../shared/conexiones'
import Login from './pages/Login'
import RutaProtegida from './routes/RutaProtegida'
import { ContextoSesion } from './utils/sesion'
import {
  ContextoTema,
  anotarDuracionFundido,
  aplicarTema,
  cambioSinFundido,
  temaGuardado,
  type Tema
} from './utils/tema'
import MenuPerfil from './components/MenuPerfil'
import esES from 'antd/locale/es_ES'
import NuevoTicket from './pages/usuario/NuevoTicket'
import PortalUsuario from './pages/usuario/PortalUsuario'
import Modificacion from './pages/admin/Modificacion'
import Consulta from './pages/admin/Consulta'
import Bajas from './pages/admin/Bajas'
import EtapaSinSolucion from './pages/admin/EtapaSinSolucion'
import Atencion from './pages/admin/Atencion'
import Escalafon from './pages/admin/Escalafon'
import Usuarios from './pages/admin/Usuarios'
import BackupYRestauracion from './pages/admin/BackupYRestauracion'
import RegistroErrores from './pages/admin/RegistroErrores'
import RegistroActividad from './pages/admin/RegistroActividad'
import FirmasOrden from './pages/admin/FirmasOrden'
import SiglasInforme from './pages/admin/SiglasInforme'
import PrioridadGrados from './pages/admin/PrioridadGrados'
import EncerarSistema from './pages/admin/EncerarSistema'
import ProblemasComunes from './pages/ProblemasComunes'
import Inicio from './pages/Inicio'
import BotonVolver from './components/BotonVolver'
import Administracion from './pages/admin/Administracion'
import Ayuda from './pages/Ayuda'
import { InventarioEquipos, ReportesTickets, SeguimientoPlazos } from './pages/admin/MenusTarjetas'
import PrepararServidor from './pages/PrepararServidor'
import TipoDePc, { type TipoPc } from './pages/TipoDePc'
import InicioAutomatico from './pages/InicioAutomatico'
import type { EstadoConfiguracion } from '../../shared/configuracionInicial'
import PantallaConError from './components/PantallaConError'
import CargarInventario from './pages/admin/equipos/CargarInventario'
import EquiposSinResponsable from './pages/admin/equipos/EquiposSinResponsable'
import ConsultaEquipos from './pages/admin/equipos/ConsultaEquipos'
import PanelEquipos from './pages/admin/equipos/panel/PanelEquipos'
import ParqueInformatico from './pages/admin/equipos/panel/ParqueInformatico'
import IngresarEquipo from './pages/admin/equipos/IngresarEquipo'
import AsignarEquipo from './pages/admin/equipos/AsignarEquipo'
import RastreoEquipos from './pages/admin/equipos/panel/RastreoEquipos'
import Pases from './pages/admin/Pases'
import CampanaAvisos from './components/CampanaAvisos'
import BotonesVentana from './components/BotonesVentana'
import AvisoConexion from './components/AvisoConexion'
import CambiarClave from './components/CambiarClave'
import { mostrarCodigo } from './utils/codigoRecuperacion'
import ImagenBase from './components/ImagenBase'
import ProveedorVistaReparto from './components/ProveedorVistaReparto'
import MarcaMenu from './components/MarcaMenu'

const { Sider, Header, Content } = Layout
// Si falla una carga, el limite de errores permite volver a Altas conservando el ticket.
const Reportes = lazy(() => import('./pages/admin/Reportes'))
const Conexiones = lazy(() => import('./pages/admin/Conexiones'))
const InformePeriodo = lazy(() => import('./pages/admin/reportes/InformePeriodo'))
const ResumenReparto = lazy(() => import('./pages/admin/reportes/ResumenReparto'))
const ControlNumeracion = lazy(() => import('./pages/admin/reportes/ControlNumeracion'))
const InformeTecnico = lazy(() => import('./pages/admin/reportes/InformeTecnico'))
const ReporteEquipos = lazy(() => import('./pages/admin/equipos/ReporteEquipos'))

// Menu lateral en secciones desplegables.
// 1. Ingreso de tickets: el trabajo del dia, en el orden de la vida del ticket.
// 2. Consulta de incidencias: el plazo de cada estado de un ticket sin solucion (7 dias para el
//    equipo en TICs, 30 dias EN ESPERA y 3 meses ARCHIVADO, migracion 029) y los anulados.
// 3. Reportes: la lista de tickets para descargar (personalizado) y el informe con las cifras
//    del mes o del trimestre.
// 4. Administracion del sistema: el escalafon cambia seguido porque el personal se mueve mucho.
// El tecnico ve solo "Ingreso de tickets" y el Panel de equipos; el administrador, todo (migracion
// 017). Una opcion con soloAdmin se esconde al tecnico aunque su seccion se vea.
// Grupos del menu (2026-11-30): un titulo y un color de acento por grupo, para que no se vea todo
// igual. Las secciones van en el orden de su grupo.
type Grupo = 'tickets' | 'equipos' | 'sistema'
const GRUPOS: Record<Grupo, string> = { tickets: 'TICKETS', equipos: 'EQUIPOS', sistema: 'SISTEMA' }
const grupoDe: Record<string, Grupo> = {
  ingreso: 'tickets',
  incidencias: 'tickets',
  reportes: 'tickets',
  equipos: 'equipos',
  'informe-tecnico': 'equipos',
  'reporte-equipos': 'equipos',
  base: 'sistema',
  ayuda: 'sistema'
}
const iconosSeccion: Record<string, React.ReactNode> = {
  ingreso: <InboxOutlined />,
  incidencias: <ClockCircleOutlined />,
  reportes: <BarChartOutlined />,
  equipos: <DesktopOutlined />,
  'informe-tecnico': <FileTextOutlined />,
  'reporte-equipos': <FileSearchOutlined />,
  base: <SettingOutlined />,
  ayuda: <QuestionCircleOutlined />
}
const secciones: {
  key: string
  label: string
  soloAdmin: boolean
  opciones: { key: string; label: string; soloAdmin?: boolean; soloMaestro?: boolean }[]
}[] = [
  {
    key: 'ingreso',
    label: 'Gestión de tickets',
    soloAdmin: false,
    opciones: [
      { key: '/altas', label: 'Altas' },
      { key: '/atencion', label: 'Atención técnica' },
      { key: '/modificacion', label: 'Modificación' },
      { key: '/consulta', label: 'Consulta' },
      { key: '/bajas', label: 'Bajas' }
    ]
  },
  {
    key: 'incidencias',
    label: 'Seguimiento y plazos',
    soloAdmin: true,
    opciones: [
      { key: '/equipos-por-devolver', label: 'Equipos por devolver' },
      { key: '/incidencias-del-mes', label: 'En espera de repuesto' },
      { key: '/esperando-pieza', label: 'Tickets archivados' },
      { key: '/tickets-anulados', label: 'Tickets anulados' }
    ]
  },
  // Reportes separados por tickets y por equipos (2026-11-30)
  {
    key: 'reportes',
    label: 'Reportes de tickets',
    soloAdmin: true,
    opciones: [
      { key: '/reportes', label: 'Reporte personalizado' },
      { key: '/informe-del-mes', label: 'Informe del mes' },
      { key: '/informe-del-trimestre', label: 'Informe del trimestre' },
      // Para auditorias (2026-11-30): tickets por reparto y control de la numeracion
      { key: '/resumen-reparto', label: 'Resumen por reparto' },
      { key: '/control-numeracion', label: 'Auditoría de secuencia' }
    ]
  },
  {
    // Control de equipos, fase 1 (migracion 033): inventario por reparto y tickets de cada equipo.
    // Desde la 041 el Panel de equipos (ingresar y mover equipos) lo usan tambien los tecnicos.
    key: 'equipos',
    label: 'Inventario de equipos',
    soloAdmin: false,
    opciones: [
      { key: '/panel-equipos', label: 'Control de equipos' },
      // Fuera de Control de equipos, en su pantalla (2026-12-10)
      { key: '/parque-informatico', label: 'Parque informático' },
      // Rastreo al menu (guia de botones, 2026-11-30): antes solo se llegaba con un boton del Panel
      { key: '/rastreo-equipos', label: 'Rastreo de equipos' },
      // La misma pantalla de Administracion, para que el tecnico llegue desde sus tarjetas (075)
      { key: '/pases-equipos', label: 'Pases' },
      { key: '/consulta-equipos', label: 'Consulta de equipos', soloAdmin: true },
      { key: '/equipos-sin-responsable', label: 'Equipos sin responsable', soloAdmin: true }
      // Los equipos se ingresan y se corrigen en el Panel de equipos y en Altas. El parque completo de
      // un reparto se carga en Administracion (071). El informe en Excel esta en el panel.
    ]
  },
  {
    // Los dos reportes de equipos, cada uno con su boton (2026-12-07)
    key: 'informe-tecnico',
    label: 'Informe técnico',
    // Los tecnicos tambien hacen informes (084)
    soloAdmin: false,
    opciones: [{ key: '/informe-tecnico', label: 'Informe técnico' }]
  },
  {
    // Como "Reporte personalizado" de tickets, pero de equipos (Excel o PDF)
    key: 'reporte-equipos',
    label: 'Reporte de equipos',
    soloAdmin: true,
    opciones: [{ key: '/reporte-equipos', label: 'Reporte de equipos' }]
  },
  {
    key: 'base',
    label: 'Administración',
    soloAdmin: true,
    opciones: [
      { key: '/escalafon', label: 'Actualizar escalafón' },
      // El parque de cada reparto, desde OCS Inventory o un Excel (071)
      { key: '/cargar-inventario', label: 'Cargar parque informático' },
      // Administradores y tecnicos: crear, restablecer clave, activar y desbloquear (032)
      // Separadas (2026-12-02): las del personal y las de TICs, para no mezclarlas
      { key: '/cuentas-personal', label: 'Cuentas del personal' },
      { key: '/usuarios', label: 'Cuentas de TICs' },
      // Personal que sale a otro reparto (075)
      { key: '/pases', label: 'Pases' },
      { key: '/conexiones', label: 'Conexiones en red' },
      // Nombres del supervisor y del jefe en la orden de trabajo (059)
      { key: '/firmas-orden', label: 'Pies de firma' },
      // Siglas del numero del informe tecnico de cada reparto (084)
      { key: '/siglas-informe', label: 'Siglas del informe' },
      // Prioridad de los tickets segun el grado del solicitante (067)
      { key: '/prioridad-grados', label: 'Prioridad por grado' },
      // Recuperar el ultimo respaldo si el sistema falla (2026-11-18, solo en la PC servidor)
      // Hacer Backup externo y Restaurar sistema juntos (2026-11-18, solo en la PC servidor)
      // Solo el administrador maestro (057)
      { key: '/backup', label: 'Backup y restauración', soloMaestro: true },
      // Quien entro y que hizo (058)
      { key: '/actividad', label: 'Registro de actividad', soloMaestro: true },
      // Dejar en cero lo de prueba antes del uso real (061)
      { key: '/encerar', label: 'Encerar el sistema', soloMaestro: true }
    ]
  },
  {
    // Ayuda (2026-11-19): que hacer cuando algo pasa (para todos) y lo que fallo en esta PC
    key: 'ayuda',
    label: 'Ayuda',
    soloAdmin: false,
    opciones: [
      { key: '/problemas-comunes', label: 'Problemas comunes' },
      { key: '/registro-errores', label: 'Registro de errores', soloAdmin: true }
    ]
  }
]

// Secciones que son un solo boton (2026-12-02): abren una pantalla con
// tarjetas, como el Inicio. Sus pantallas marcan ese boton y llevan arriba "volver" a las tarjetas.
// Informe tecnico y Reporte de equipos abren su pantalla directo, sin tarjetas ni "volver".
const BOTONES: Record<string, string> = {
  incidencias: '/seguimiento-plazos',
  reportes: '/reportes-tickets',
  equipos: '/inventario-equipos',
  'informe-tecnico': '/informe-tecnico',
  'reporte-equipos': '/reporte-equipos',
  base: '/administracion',
  ayuda: '/ayuda'
}
const botonDeRuta = (ruta: string): { ruta: string; texto: string } | null => {
  const s = secciones.find(
    (x) => BOTONES[x.key] && BOTONES[x.key] !== ruta && x.opciones.some((o) => o.key === ruta)
  )
  return s ? { ruta: BOTONES[s.key], texto: s.label } : null
}

interface PropsPrincipal {
  sesion: Sesion
  alSalir: () => void
  // Al cambiar la clave, la sesion deja de tener la clave temporal
  alCambiarSesion: (sesion: Sesion) => void
}

function Principal({ sesion, alSalir, alCambiarSesion }: PropsPrincipal): React.JSX.Element {
  const { modal, message } = AntApp.useApp()
  const [cambiandoClave, setCambiandoClave] = useState(false)
  // Omitio el cambio de la clave temporal en esta sesion
  const [omitioClave, setOmitioClave] = useState(false)
  const esAdmin = sesion.rol === 'admin'
  const esMaestro = esAdmin && sesion.maestro === true
  const navegar = useNavigate()
  const ubicacion = useLocation()
  const { pathname } = ubicacion
  // Trabajo a medias de la pantalla actual (escalafon revisado sin aplicar): su aviso. Mientras
  // haya uno, salir de la pantalla pide confirmar y se puede cancelar para quedarse.
  const [pendiente, setPendiente] = useState<string | null>(null)
  const alCambiarPendiente = useCallback((texto: string | null) => {
    setPendiente(texto)
    // Tambien al cerrar la ventana (proceso principal)
    window.api.avisarPendiente(texto)
  }, [])
  function confirmarSalida(salir: () => void): void {
    if (pendiente === null) {
      salir()
      return
    }
    modal.confirm({
      title: 'Cambios sin aplicar',
      content: `${pendiente} Si sale ahora, no se guarda nada y tendrá que volver a elegir el archivo.`,
      okText: 'Salir sin aplicar',
      cancelText: 'Cancelar',
      okButtonProps: { danger: true },
      autoFocusButton: 'cancel',
      onOk: salir
    })
  }
  function irA(ruta: string, estado?: { ticket: number }): void {
    if (ruta === pathname && !estado) return
    confirmarSalida(() => void navegar(ruta, estado ? { state: estado } : undefined))
  }
  // Opcion del menu de la pantalla actual. Ingresar equipo no esta en el menu: se marca
  // Inventario de equipos, de donde se abre
  // Asignar equipo (2026-12-01) se abre desde Altas: se marca Altas
  // Las pantallas de Administracion marcan su boton (2026-12-02: ya no es un desplegable)
  const rutaMenu = botonDeRuta(pathname)
    ? botonDeRuta(pathname)!.ruta
    : pathname === '/ingresar-equipo'
      ? BOTONES.equipos
      : pathname === '/asignar-equipo'
        ? '/altas'
        : pathname
  // Ticket pedido desde la campana de avisos
  const ticketPedido = (ubicacion.state as { ticket?: number } | null)?.ticket
  // Solo se abre el grupo de una ruta que pertenece a un desplegable. Inicio no tiene grupo.
  const grupoRuta = secciones.find(
    (s) => !BOTONES[s.key] && s.opciones.some((o) => o.key === rutaMenu)
  )?.key
  const [abiertas, setAbiertas] = useState<string[]>(() => (grupoRuta ? [grupoRuta] : []))
  const [rutaAnterior, setRutaAnterior] = useState(pathname)
  if (pathname !== rutaAnterior) {
    setRutaAnterior(pathname)
    setAbiertas(grupoRuta ? [grupoRuta] : [])
  }
  // Clic en un aviso de la campana: ir a Atencion con ese ticket abierto, y abrir su seccion
  const abrirTicket = (id: number): void => {
    setAbiertas(['ingreso'])
    irA('/atencion', { ticket: id })
  }

  // Numero del ticket generado en Altas y todavia sin registrar
  // N.º del ticket generado y sin registrar, ya escrito ("001/2027")
  const [enCurso, setEnCurso] = useState<string | null>(null)

  // Aviso al administrador cuando pasaron 6 meses sin actualizar el escalafon (migracion 021).
  // Va en la campana, no como franja: el escalafon nuevo puede salir antes o despues de los 6 meses.
  // Se vuelve a revisar al entrar a otra pantalla, asi desaparece despues de actualizar.
  const [escalafon, setEscalafon] = useState<RecordatorioEscalafon | null>(null)
  useEffect(() => {
    if (!esAdmin) return
    window.api
      .recordatorioEscalafon()
      .then(setEscalafon)
      .catch(() => setEscalafon(null))
  }, [esAdmin, pathname])

  // Los plazos de la configuracion, para las tarjetas de Seguimiento y plazos (es del
  // administrador). Se vuelven a leer al cambiar de pantalla, por si se cambio la configuracion.
  const [plazos, setPlazos] = useState<Plazos | null>(null)
  useEffect(() => {
    if (!esAdmin) return
    window.api
      .plazos()
      .then(setPlazos)
      .catch(() => setPlazos(null))
  }, [esAdmin, pathname])

  const alCambiarEnCurso = useCallback((numero: string | null) => {
    setEnCurso(numero)
    // El proceso principal pregunta antes de cerrar la app si queda un ticket a medias
    window.api.avisarTicketEnCurso(numero)
  }, [])

  function confirmarRecarga(): void {
    modal.confirm({
      title: 'Recargar la aplicación',
      content: enCurso
        ? `Tiene el ticket N.º ${enCurso} sin registrar. Si recarga, perderá lo escrito y ese número no se usará. Puede volver a Altas para terminarlo antes.`
        : 'Se perderán los cambios que todavía no haya guardado. Puede seguir trabajando y recargar después.',
      okText: 'Recargar de todas formas',
      cancelText: 'Seguir trabajando',
      okButtonProps: { danger: true },
      autoFocusButton: 'cancel',
      onOk: () => {
        alCambiarEnCurso(null)
        window.location.reload()
      }
    })
  }

  // Cerrar sesion: vuelve al ingreso. Si hay un ticket a medias en Altas, ese numero se pierde.
  function cerrarSesion(): void {
    const salir = async (): Promise<void> => {
      try {
        await window.api.cerrarSesion()
        alCambiarEnCurso(null)
        alSalir()
      } catch {
        message.error('No se pudo cerrar la sesión. Inténtelo de nuevo.')
      }
    }
    if (enCurso === null) {
      confirmarSalida(() => void salir())
      return
    }
    modal.confirm({
      title: 'Ticket sin registrar',
      content: `Tiene el ticket N.º ${enCurso} sin registrar. Si cierra la sesión, ese número no se usará.`,
      okText: 'Cerrar sesión de todas formas',
      cancelText: 'Volver al ticket',
      onOk: salir
    })
  }

  // Gestion de tickets es un desplegable; Altas lleva un punto rojo si hay un ticket a medias
  const visibles = secciones.filter((s) => esAdmin || !s.soloAdmin)
  // Las demas secciones son un solo boton (BOTONES)
  const secciones2 = visibles.map((s) =>
    BOTONES[s.key]
      ? { key: BOTONES[s.key], label: s.label, icon: iconosSeccion[s.key] }
      : {
          key: s.key,
          label: s.label,
          icon: iconosSeccion[s.key],
          children: s.opciones
            .filter((o) => (esAdmin || !o.soloAdmin) && (esMaestro || !o.soloMaestro))
            .map(({ key, label }) => ({ key, label }))
            .map((o) =>
              o.key === '/altas' && enCurso !== null
                ? {
                    ...o,
                    // El texto va fuera del Badge: dentro, el Badge lo pintaba con el color oscuro por
                    // defecto y en el menu azul marino casi no se veia (2026-11-06)
                    label: (
                      <AyudaControl
                        ayuda={`El ticket N.º ${enCurso} está pendiente de registrar. Vuelva a Altas para completar el problema.`}
                      >
                        <span>
                          Altas
                          <Badge dot style={{ marginLeft: 6, verticalAlign: 'top' }} />
                        </span>
                      </AyudaControl>
                    )
                  }
                : o
            )
        }
  )
  const nombreRol = esMaestro ? 'Administrador maestro' : esAdmin ? 'Administrador' : 'Técnico'
  // Un titulo antes de la primera seccion de cada grupo; Inicio va primero, fuera de los grupos
  const itemsGrupos = secciones2.flatMap((s, i) => {
    // Por la clave de la seccion: la de un boton es su ruta
    const grupo = grupoDe[visibles[i].key]
    const anterior = i > 0 ? grupoDe[visibles[i - 1].key] : null
    return grupo === anterior
      ? [s]
      : [
          {
            type: 'group' as const,
            key: `grupo-${grupo}`,
            label: GRUPOS[grupo],
            className: `titulo-grupo titulo-${grupo}`,
            children: []
          },
          s
        ]
  })

  const items = [{ key: '/inicio', label: 'Inicio', icon: <HomeOutlined /> }, ...itemsGrupos]

  return (
    <Layout className="armazon">
      <Sider theme="dark" width={254} className="menu-lateral">
        <MarcaMenu />
        {/* Menu lateral con animacion al desplegar (2026-11-30): el resto
            del programa sigue sin animaciones (motion: false); solo aqui se activan. El grupo se
            abre deslizandose y sus opciones entran una tras otra (main.css, "Menu lateral"). */}
        <ConfigProvider
          theme={{
            token: {
              motion: true,
              motionDurationMid: '0.2s',
              motionDurationSlow: '0.26s',
              motionEaseInOut: 'cubic-bezier(0.22, 1, 0.36, 1)'
            }
          }}
        >
          <Menu
            theme="dark"
            mode="inline"
            selectedKeys={[rutaMenu]}
            openKeys={abiertas}
            onOpenChange={(claves) => {
              setAbiertas((anteriores) => {
                const nueva = claves.find((clave) => !anteriores.includes(clave))
                return nueva ? [nueva] : claves.slice(-1)
              })
            }}
            items={items}
            onClick={({ key }) => irA(key)}
          />
        </ConfigProvider>
      </Sider>
      <Layout className="zona-pantalla">
        <Header className="cabecera" style={{ justifyContent: 'space-between' }}>
          <Typography.Title level={4} style={{ margin: 0 }}>
            Mesa de ayuda
            {pathname === '/altas' && (
              <>
                <span className="cabecera-separador" aria-hidden="true">
                  {' '}
                  /{' '}
                </span>
                Nuevo ticket
              </>
            )}
          </Typography.Title>
          <Space size="middle">
            <CampanaAvisos
              alAbrir={abrirTicket}
              escalafon={escalafon?.toca ? escalafon : null}
              alAbrirEscalafon={() => {
                setAbiertas(['base'])
                irA('/escalafon')
              }}
            />
            {/* Menu de perfil: modo de pantalla, Cambiar clave (administradores y tecnicos,
                migracion 032) y Cerrar sesion */}
            <MenuPerfil
              nombre={sesion.nombre}
              rol={nombreRol}
              alCambiarClave={() => setCambiandoClave(true)}
              alSalir={cerrarSesion}
            />
          </Space>
        </Header>
        <AvisoConexion />
        {/* Clave temporal (GENERAL, o la que da "Usuarios y claves", migracion 032): sale al entrar.
            Desde el 2026-11-10 se puede omitir; vuelve a salir en el proximo ingreso. */}
        <CambiarClave
          abierta={cambiandoClave || (sesion.claveTemporal === true && !omitioClave)}
          obligatoria={sesion.claveTemporal === true}
          conCodigo={esAdmin}
          alCerrar={() => {
            setCambiandoClave(false)
            // Si la omitio, no vuelve a salir hasta el proximo ingreso
            setOmitioClave(true)
          }}
          alCambiar={(codigo) => {
            alCambiarSesion({ ...sesion, claveTemporal: false })
            if (codigo) mostrarCodigo(modal, codigo)
            else
              modal.success({ title: 'Clave cambiada', content: 'Use su clave nueva al entrar.' })
          }}
        />
        <div className="area-contenido">
          <Content className="contenido">
            {/* Altas no se cierra al cambiar de opcion: asi un ticket a medias no se pierde */}
            {/* Si una pantalla falla, se dice y se puede volver sin cerrar el HelpDesk */}
            <div style={{ display: pathname === '/altas' ? undefined : 'none' }}>
              <PantallaConError
                llave="/altas"
                alVolver={confirmarRecarga}
                textoVolver="Recargar aplicación"
              >
                <NuevoTicket alCambiarEnCurso={alCambiarEnCurso} />
              </PantallaConError>
            </div>
            <PantallaConError
              llave={pathname}
              alVolver={() => navegar('/altas')}
              alRecargar={confirmarRecarga}
            >
              {/* Pantallas que se abren desde tarjetas: volver a sus tarjetas (2026-12-02) */}
              {botonDeRuta(pathname) && (
                <div style={{ marginBottom: 16 }}>
                  <BotonVolver
                    texto={botonDeRuta(pathname)!.texto}
                    onClick={() => irA(botonDeRuta(pathname)!.ruta)}
                  />
                </div>
              )}
              <Suspense fallback={<p role="status">Cargando pantalla...</p>}>
                <Routes>
                  <Route path="/altas" element={null} />
                  <Route
                    path="/inicio"
                    element={<Inicio nombre={sesion.nombre} rol={nombreRol} />}
                  />
                  <Route
                    path="/conexiones"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <Conexiones />
                      </RutaProtegida>
                    }
                  />
                  <Route path="/modificacion" element={<Modificacion />} />
                  <Route path="/consulta" element={<Consulta />} />
                  <Route path="/bajas" element={<Bajas />} />
                  {/* Solo el administrador: si un tecnico llega aqui, vuelve a Altas */}
                  <Route
                    path="/equipos-por-devolver"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <Atencion key={ubicacion.key} soloDevolver />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/tickets-anulados"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <Reportes key={ubicacion.key} vista="anulados" />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/incidencias-del-mes"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <EtapaSinSolucion key={ubicacion.key} etapa="espera" />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/esperando-pieza"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <EtapaSinSolucion key={ubicacion.key} etapa="archivados" />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/reportes"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <Reportes key={ubicacion.key} vista="personalizado" />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/informe-del-mes"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <InformePeriodo key={ubicacion.key} unidad="mes" />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/informe-del-trimestre"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <InformePeriodo key={ubicacion.key} unidad="trimestre" />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/resumen-reparto"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <ResumenReparto />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/control-numeracion"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <ControlNumeracion />
                      </RutaProtegida>
                    }
                  />
                  {/* Tecnicos y administradores (084) */}
                  <Route
                    path="/informe-tecnico"
                    element={<InformeTecnico key={ubicacion.key} />}
                  />
                  <Route
                    path="/administracion"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <Administracion nombre={sesion.nombre} rol={nombreRol} />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/escalafon"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <Escalafon alCambiarPendiente={alCambiarPendiente} />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/usuarios"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <Usuarios grupo="tics" />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/cuentas-personal"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <Usuarios grupo="personal" />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/ayuda"
                    element={<Ayuda nombre={sesion.nombre} rol={nombreRol} esAdmin={esAdmin} />}
                  />
                  <Route
                    path="/seguimiento-plazos"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <SeguimientoPlazos nombre={sesion.nombre} rol={nombreRol} plazos={plazos} />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/reportes-tickets"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <ReportesTickets nombre={sesion.nombre} rol={nombreRol} />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/inventario-equipos"
                    element={
                      <InventarioEquipos nombre={sesion.nombre} rol={nombreRol} esAdmin={esAdmin} />
                    }
                  />
                  <Route path="/panel-equipos" element={<PanelEquipos />} />
                  <Route path="/parque-informatico" element={<ParqueInformatico />} />
                  {/* Pantalla propia para ingresar un equipo (tecnicos y administradores) */}
                  <Route path="/ingresar-equipo" element={<IngresarEquipo />} />
                  <Route path="/asignar-equipo" element={<AsignarEquipo />} />
                  <Route path="/rastreo-equipos" element={<RastreoEquipos />} />
                  <Route path="/pases-equipos" element={<Pases />} />
                  <Route
                    path="/pases"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <Pases />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/reporte-equipos"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <ReporteEquipos />
                      </RutaProtegida>
                    }
                  />
                  <Route path="/problemas-comunes" element={<ProblemasComunes />} />
                  <Route
                    path="/registro-errores"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <RegistroErrores />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/backup"
                    element={
                      <RutaProtegida permitido={esMaestro}>
                        <BackupYRestauracion />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/firmas-orden"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <FirmasOrden />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/siglas-informe"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <SiglasInforme />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/prioridad-grados"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <PrioridadGrados />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/encerar"
                    element={
                      <RutaProtegida permitido={esMaestro}>
                        <EncerarSistema />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/actividad"
                    element={
                      <RutaProtegida permitido={esMaestro}>
                        <RegistroActividad />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/consulta-equipos"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <ConsultaEquipos />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/equipos-sin-responsable"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <EquiposSinResponsable />
                      </RutaProtegida>
                    }
                  />
                  <Route
                    path="/cargar-inventario"
                    element={
                      <RutaProtegida permitido={esAdmin}>
                        <CargarInventario />
                      </RutaProtegida>
                    }
                  />
                  {/* key: cada clic en un aviso de la campana vuelve a abrir Atencion con su ticket */}
                  <Route
                    path="/atencion"
                    element={<Atencion key={ubicacion.key} ticketInicial={ticketPedido} />}
                  />
                  <Route path="*" element={<Navigate to="/inicio" replace />} />
                </Routes>
              </Suspense>
            </PantallaConError>
          </Content>
        </div>
      </Layout>
    </Layout>
  )
}

function App(): React.JSX.Element {
  // Quien entro. Sin sesion se muestra el ingreso (Login).
  const [sesion, setSesion] = useState<Sesion | null>(null)
  const [revisada, setRevisada] = useState(false)
  // El administrador cerro la sesion o bloqueo esta PC desde Conexiones en red (072)
  const [cierre, setCierre] = useState<CierreRemoto | null>(null)
  // Primera pregunta de una PC sin configurar: cliente o servidor
  const [tipoPc, setTipoPc] = useState<TipoPc | null>(null)
  // Sin configuracion en esta PC: solo la pantalla de Configuracion inicial (2026-11-19)
  const [configuracion, setConfiguracion] = useState<EstadoConfiguracion | null>(null)
  // Modo claro u oscuro, recordado en esta PC (utils/tema.ts)
  const [tema, setTema] = useState<Tema>(() => {
    const t = temaGuardado()
    aplicarTema(t)
    return t
  })
  const oscuro = tema === 'oscuro'
  // Cambio fluido (2026-11-30: "cambia medio raro"). Antes cada parte cambiaba
  // de color a su ritmo (unas con transicion, otras de golpe). Ahora todo cambia a la vez, sin
  // transiciones propias, y la pantalla entera pasa de un modo al otro con un fundido corto.
  const cambiarTema = (t: Tema): void => {
    const raiz = document.documentElement
    const aplicar = (): void => {
      flushSync(() => {
        aplicarTema(t)
        setTema(t)
      })
    }
    raiz.classList.add('cambiando-tema')
    const quitar = (): void => raiz.classList.remove('cambiando-tema')
    // En equipos con tarjeta grafica antigua el cambio es instantaneo (utils/tema.ts)
    if (typeof document.startViewTransition === 'function' && !cambioSinFundido()) {
      const inicio = performance.now()
      document.startViewTransition(aplicar).finished.finally(() => {
        quitar()
        anotarDuracionFundido(performance.now() - inicio)
      })
    } else {
      aplicar()
      requestAnimationFrame(() => requestAnimationFrame(quitar))
    }
  }

  useEffect(
    () =>
      window.api.alCerrarSesionRemota((motivo) => {
        setSesion(null)
        setCierre(motivo)
      }),
    []
  )

  // Si la pantalla se vuelve a abrir (por ejemplo, tras un fallo), la sesion sigue en el proceso
  // principal: se recupera en vez de pedir el ingreso otra vez
  useEffect(() => {
    window.api
      .estadoConfiguracion()
      .then((c) => {
        setConfiguracion(c)
        if (c.falta) return null
        return window.api.obtenerSesion().then(setSesion)
      })
      .catch(() => setSesion(null))
      .finally(() => setRevisada(true))
  }, [])

  return (
    <ContextoTema.Provider value={{ tema, cambiar: cambiarTema }}>
      <ConfigProvider
        locale={esES}
        tooltip={{
          mouseEnterDelay: 0.6,
          mouseLeaveDelay: 0.1,
          trigger: ['hover', 'focus'],
          styles: { root: { maxWidth: 380 } }
        }}
        theme={{
          algorithm: oscuro ? temaAntd.darkAlgorithm : temaAntd.defaultAlgorithm,
          // Todo el modulo con el estilo de las listas desplegables: esquinas
          // redondeadas, azules del ingreso y halo azul suave. El resto esta en main.css,
          // "Estilo de todo el modulo".
          token: {
            // Azul de los botones principales (especificacion UX, 2026-11-30)
            colorPrimary: oscuro ? '#4da3ff' : '#0e4d8b',
            colorLink: oscuro ? '#4da3ff' : '#0e4d8b',
            colorWarning: '#f59e0b',
            // Bordes sobrios (2026-11-30): 8 contenedores, 6 controles, 4 etiquetas
            borderRadius: 6,
            borderRadiusLG: 8,
            borderRadiusSM: 4,
            // Superficies del modo oscuro, igual que en assets/oscuro.css
            ...(oscuro
              ? {
                  colorBgLayout: '#2b4055',
                  colorBgContainer: '#344c62',
                  colorBgElevated: '#3c556e',
                  colorBorder: '#6c849a',
                  colorBorderSecondary: '#58718a'
                }
              : {}),
            // Las pantallas y los desplegables se muestran sin animacion en equipos modestos.
            motion: false,
            motionDurationFast: '0.06s',
            motionDurationMid: '0.12s',
            motionDurationSlow: '0.18s',
            motionEaseInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
            motionEaseOut: 'cubic-bezier(0.2, 0, 0, 1)'
          },
          components: {
            Tooltip: {
              colorBgSpotlight: '#4b5563',
              colorTextLightSolid: '#ffffff'
            },
            Button: {
              primaryShadow: '0 6px 14px rgba(22, 119, 255, 0.28)',
              defaultHoverBorderColor: '#4096ff',
              defaultHoverColor: oscuro ? '#ffffff' : '#0b3a6e'
            },
            Input: {
              hoverBorderColor: '#4096ff',
              activeBorderColor: '#1677ff',
              activeShadow: '0 0 0 3px rgba(22, 119, 255, 0.15)'
            },
            InputNumber: {
              hoverBorderColor: '#4096ff',
              activeBorderColor: '#1677ff',
              activeShadow: '0 0 0 3px rgba(22, 119, 255, 0.15)'
            },
            DatePicker: {
              hoverBorderColor: '#4096ff',
              activeBorderColor: '#1677ff',
              activeShadow: '0 0 0 3px rgba(22, 119, 255, 0.15)',
              cellHoverBg: oscuro ? '#323237' : '#e6f4ff'
            },
            Table: {
              headerBg: oscuro ? '#3c556e' : '#f0f7ff',
              headerColor: oscuro ? '#d4e3f0' : '#0b3a6e',
              rowHoverBg: oscuro ? '#45637e' : '#e6f4ff',
              headerSplitColor: 'rgba(22, 119, 255, 0.15)'
            },
            Card: {
              headerFontSize: 17
            },
            // Menu lateral del mismo azul marino que la barra de la ventana (.barra-titulo). Los
            // submenus (Altas, Consulta...) quedan con su fondo de siempre
            Layout: {
              siderBg: '#051b38'
            },
            Menu: {
              darkItemBg: '#051b38'
            },
            Tabs: {
              itemSelectedColor: oscuro ? '#ffffff' : '#0b3a6e',
              itemHoverColor: '#1677ff',
              inkBarColor: '#1677ff'
            },
            // Listas desplegables: opciones mas altas y en azul para no perderse.
            // Los colores, el vidrio y el degradado estan en main.css,
            // "Listas desplegables".
            Select: {
              optionHeight: 40,
              optionPadding: '9px 14px',
              optionFontSize: 15,
              optionSelectedFontWeight: 600,
              optionSelectedColor: '#fff',
              optionSelectedBg: '#1677ff',
              // Casilla cerrada: borde azul y un halo suave al pasar el mouse o al escribir
              hoverBorderColor: '#4096ff',
              activeBorderColor: '#1677ff',
              activeOutlineColor: 'rgba(22, 119, 255, 0.15)'
            }
          }
        }}
      >
        <AntApp className="ventana">
          {/* Barra de titulo propia: se arrastra para mover la ventana (main/index.ts) */}
          <div className="barra-titulo">
            {revisada && !configuracion?.falta && <ImagenBase clave="icono_app" alt="" />}
            <span>HelpDesk TI</span>
            <BotonesVentana />
          </div>
          <div className="ventana-cuerpo">
            {!revisada ? null : configuracion?.falta ? (
              // Sin configurar: primero solo si es cliente o servidor (2026-12-03)
              !tipoPc ? (
                <TipoDePc alElegir={setTipoPc} />
              ) : tipoPc === 'servidor' ? (
                <PrepararServidor estado={configuracion} alVolver={() => setTipoPc(null)} />
              ) : (
                <InicioAutomatico
                  alEntrar={(s) => {
                    setConfiguracion({
                      falta: false,
                      problema: null,
                      rol: 'tecnico',
                      servidor: null
                    })
                    setSesion(s)
                  }}
                />
              )
            ) : sesion ? (
              <ContextoSesion.Provider value={sesion}>
                <HashRouter>
                  {sesion.rol === 'usuario' ? (
                    <PortalUsuario
                      sesion={sesion}
                      alSalir={() => setSesion(null)}
                      alCambiarSesion={setSesion}
                    />
                  ) : (
                    // Reparto de trabajo de la cuenta para las pantallas de tickets (076)
                    <ProveedorVistaReparto key={`${sesion.rol}-${sesion.id}`} sesion={sesion}>
                      <Principal
                        sesion={sesion}
                        alSalir={() => setSesion(null)}
                        alCambiarSesion={setSesion}
                      />
                    </ProveedorVistaReparto>
                  )}
                </HashRouter>
              </ContextoSesion.Provider>
            ) : (
              <Login alEntrar={setSesion} />
            )}
          </div>
          <Modal
            open={cierre !== null}
            title={cierre === 'BLOQUEADA' ? 'Esta PC fue bloqueada' : 'Se cerró su sesión'}
            okText="Entendido"
            cancelButtonProps={{ style: { display: 'none' } }}
            onOk={() => setCierre(null)}
            onCancel={() => setCierre(null)}
          >
            {cierre === 'BLOQUEADA'
              ? 'TICs bloqueó el acceso a HelpDesk desde esta PC. Comuníquese con TICs para volver a entrar.'
              : 'El administrador cerró su sesión desde otra PC. Puede volver a entrar con su cuenta.'}
          </Modal>
          {/* Version nueva publicada: avisa en todas las PCs, hayan entrado o no (047) */}
        </AntApp>
      </ConfigProvider>
    </ContextoTema.Provider>
  )
}

export default App
