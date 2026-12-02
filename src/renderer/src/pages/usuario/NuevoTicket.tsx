import CampoConAyuda from '../../components/CampoConAyuda'
import BotonConAyuda from '../../components/BotonConAyuda'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import {
  Button,
  Alert,
  Card,
  Form,
  Input,
  message,
  Modal,
  Result,
  Select,
  Space,
  Steps,
  Typography
} from 'antd'
import HojaPapel from '../../components/HojaPapel'
import {
  AppstoreOutlined,
  DesktopOutlined,
  EditOutlined,
  ExportOutlined,
  GlobalOutlined,
  PlusCircleOutlined,
  PlusOutlined,
  PrinterOutlined,
  SaveOutlined,
  SwapOutlined,
  ToolOutlined
} from '@ant-design/icons'
import EntregaEquipo from '../../components/EntregaEquipo'
import OpcionesTarjeta from '../../components/OpcionesTarjeta'
import dayjs from 'dayjs'
import CampoCedula from '../../components/CampoCedula'
import type { PersonaEquipo } from '../../components/CampoPersonaEquipo'
import EquiposAsignados from '../../components/EquiposAsignados'
import { telefonoValido } from '../../../../shared/telefono'
import { ubicacionDeEquipo } from '../../../../shared/inventario'
import type {
  Equipo,
  ItemEscalafon,
  LogosOrden,
  NumeroReservado,
  Persona,
  Seccion,
  Subseccion,
  TicketRegistrado,
  GradoPrioridad,
  NivelPrioridad,
  PrioridadTicket
} from '../../../../shared/tipos'
import SelectorPrioridad from '../../components/PrioridadTicket'
import { limpiarError, numeroTicket } from '../../utils/formato'
import SelectorAbreviado from '../../components/SelectorAbreviado'
import { useSesion } from '../../utils/sesion'
import TituloWidget from '../../components/TituloWidget'
import './NuevoTicket.css'

// Altas en dos pasos:
// 1. Solicitante: cedula y datos bloqueados del escalafon. Con "Modificar datos" se pueden corregir
//    el grado, el reparto, la directoria, la seccion y el telefono (si ascendio o cambio de reparto)
//    y "Actualizar datos" los guarda en el escalafon (migraciones 009 y 015). Los nombres no se cambian.
//    "Generar ticket" pregunta si esta seguro y reserva el numero (migracion 003): ahi ya se genera
//    el ticket de la mesa de ayuda (Christopher, 2026-11-30: no es un "Siguiente"). Desde aqui ya no
//    hay marcha atras.
//    Botones (2026-11-30, documento de arquitectura UI/UX): abajo a la derecha y fijos al pie al
//    bajar; "Registrar ticket" solo en el paso 2.
// 2. Problema: se ve el numero desde el principio, se describe el problema y se registra
//    con una confirmacion final. No hay Volver ni Cancelar: el ticket ya esta generado.
// La pantalla no se cierra al cambiar de opcion del menu (App.tsx): el ticket a medias se conserva.
interface Props {
  // Avisa el numero del ticket generado y sin registrar (null cuando no hay ninguno a medias)
  alCambiarEnCurso: (numero: string | null) => void
}

function DatosDeLaHoja({ datos }: { datos: [string, string][] }): React.JSX.Element {
  return (
    <dl className="registro-ticket-datos">
      {datos.map(([etiqueta, valor]) => (
        <div key={etiqueta}>
          <dt>{etiqueta}:</dt>
          <dd>{valor || '-'}</dd>
        </div>
      ))}
    </dl>
  )
}

function NuevoTicket({ alCambiarEnCurso }: Props): React.JSX.Element {
  // Solo el administrador agrega directorias, secciones o subsecciones nuevas
  const esAdmin = useSesion()?.rol === 'admin'
  const [modal, contextoModal] = Modal.useModal()
  const [mensaje, contextoMensaje] = message.useMessage()
  const [paso, setPaso] = useState(0)
  const [logos, setLogos] = useState<LogosOrden | null>(null)
  useEffect(() => {
    if (paso !== 1) return
    let vigente = true
    void window.api
      .logosOrden()
      .then((datos) => {
        if (vigente) setLogos(datos)
      })
      .catch(() => {})
    return () => {
      vigente = false
    }
  }, [paso])
  const [persona, setPersona] = useState<Persona | null>(null)
  const [telefono, setTelefono] = useState('')
  // Correo de la persona (045): opcional. Si no lo tiene, se sugiere el de su equipo y se guarda
  // al generar el ticket o con "Actualizar datos"; sale en la orden de trabajo
  const [correo, setCorreo] = useState('')
  // Grado y reparto: empiezan con los del escalafon y se corrigen con "Modificar datos"
  const [gradoId, setGradoId] = useState<number | null>(null)
  const [repartoId, setRepartoId] = useState<number | null>(null)
  // Directoria y seccion (migracion 015): tambien se corrigen con "Modificar datos"
  const [directoriaId, setDirectoriaId] = useState<number | null>(null)
  const [seccionId, setSeccionId] = useState<number | null>(null)
  // Subseccion (migracion 020): de la seccion elegida. Es opcional: el campo aparece solo si la
  // persona ya tiene una o si se pulsa "Agregar subseccion"
  const [subseccionId, setSubseccionId] = useState<number | null>(null)
  const [conSubseccion, setConSubseccion] = useState(false)
  const verSubseccion = subseccionId !== null || conSubseccion
  const [editando, setEditando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [grados, setGrados] = useState<ItemEscalafon[]>([])
  const [repartos, setRepartos] = useState<ItemEscalafon[]>([])
  const [directorias, setDirectorias] = useState<ItemEscalafon[]>([])
  const [secciones, setSecciones] = useState<Seccion[]>([])
  const [subsecciones, setSubsecciones] = useState<Subseccion[]>([])
  // Numero apartado al generar: id interno y N.º del ano (034)
  const [numero, setNumero] = useState<NumeroReservado | null>(null)
  const [generando, setGenerando] = useState(false)
  const [descripcion, setDescripcion] = useState('')
  // La persona deja el equipo en TICs: empieza el plazo de 7 dias (migracion 006)
  const [equipoEnTics, setEquipoEnTics] = useState(false)
  // Si ya se respondio "¿deja el equipo?" (2026-11-26): es obligatorio para registrar, asi no se
  // olvida marcarlo y el equipo queda en TICs sin plazo
  const [respondioEquipo, setRespondioEquipo] = useState(false)
  // Prioridad (067, 2026-11-30): sale del grado del solicitante; null mientras no se cambie a mano
  const [prioridad, setPrioridad] = useState<PrioridadTicket | null>(null)
  // Prioridad de cada grado; vacia si la base no tiene la 067 (no se muestra la prioridad)
  const [prioridadesGrado, setPrioridadesGrado] = useState<GradoPrioridad[]>([])
  useEffect(() => {
    window.api
      .prioridadesDeGrados()
      .then(setPrioridadesGrado)
      .catch(() => setPrioridadesGrado([]))
  }, [])
  // Si hoy se reciben equipos: no en los ultimos dias del ano (cierre de ano, migracion 031)
  const [recepcion, setRecepcion] = useState<{ permitido: boolean; dias: number } | null>(null)
  const sinRecibirEquipos = recepcion !== null && !recepcion.permitido
  // Si deja el equipo: quien lo entrega con su cedula (010 y 025). Se elige expresamente, null
  // mientras falte la cedula o el nombre. El modelo ya no se escribe (2026-11-30): sale del equipo
  // elegido del inventario (modeloEquipo, mas abajo).
  const [entregado, setEntregado] = useState<PersonaEquipo | null>(null)
  // El equipo del problema debe estar asignado al solicitante. "ninguno" corresponde a servicios
  // como red o impresora compartida. Si tiene un solo equipo, se elige solo.
  const [equiposPersona, setEquiposPersona] = useState<Equipo[]>([])
  // Cedula buscada ahora: una respuesta tardia de otra persona no se aplica
  const cedulaActual = useRef<string | null>(null)
  // La revision distingue incluso volver a elegir la misma persona tras cambiarla.
  const revisionPersona = useRef(0)
  // El panel deslizable de equipos (EquiposAsignados) abierto
  const [verEquipos, setVerEquipos] = useState(false)
  const [eleccion, setEleccion] = useState<string>('')
  // Con un equipo de por medio hay que responder si lo deja (no aplica a red, impresora u otro
  // servicio, ni cuando no se reciben equipos)
  const faltaRespuestaEquipo =
    !respondioEquipo && !sinRecibirEquipos && !eleccion.startsWith('ninguno')
  const [equipo, setEquipo] = useState<Equipo | null>(null)
  // La identificacion sale del equipo elegido; no se escribe ni se mantiene por separado.
  const codigoEquipo = equipo?.codigoTic ?? ''
  const faltaElegirEquipo =
    !eleccion.startsWith('ninguno') &&
    (!equipo ||
      equipo.responsableCedula !== persona?.cedula ||
      !equiposPersona.some((e) => e.id === equipo.id))
  const [error, setError] = useState('')
  const [registrado, setRegistrado] = useState<TicketRegistrado | null>(null)
  // Cambiar la clave vuelve a montar CampoCedula vacio
  const [formulario, setFormulario] = useState(0)

  // Al corregir una ficha en el Panel se refresca tambien la seleccion. Una asignacion que ya
  // no corresponde a esta persona deja de ser elegible sin cambiar la persona del ticket.
  const actualizarEquipos = useCallback((lista: Equipo[]) => {
    setEquiposPersona(lista)
    setEquipo((actual) => (actual ? (lista.find((e) => e.id === actual.id) ?? null) : null))
    setEleccion((actual) =>
      actual.startsWith('p') && !lista.some((e) => `p${e.id}` === actual) ? '' : actual
    )
  }, [])

  // useCallback evita que CampoCedula vuelva a buscar en cada render
  const alCambiarPersona = useCallback(
    (p: Persona | null) => {
      const revision = ++revisionPersona.current
      setPersona(p)
      setTelefono(p?.telefono ?? '')
      setCorreo(p?.correo ?? '')
      setGradoId(p?.gradoId ?? null)
      setRepartoId(p?.repartoId ?? null)
      setDirectoriaId(p?.directoriaId ?? null)
      setSeccionId(p?.seccionId ?? null)
      setSubseccionId(p?.subseccionId ?? null)
      setConSubseccion(false)
      setEditando(false)
      setError('')
      setEquiposPersona([])
      setVerEquipos(false)
      setEleccion('')
      setEquipo(null)
      setEquipoEnTics(false)
      setRespondioEquipo(false)
      setPrioridad(null)
      setEntregado(null)
      cedulaActual.current = p?.cedula ?? null
      if (!p) return
      // Sin directoria o seccion en el escalafon: se completan desde sus equipos si todos coinciden
      // (misma regla del rastreo). Es solo una ayuda: queda guardado en la persona y no depende del
      // equipo despues (si el PC cambia o se da de baja, la persona conserva su directoria).
      // Solo llena lo vacio; si falla, se sigue con lo que habia.
      if (p.directoriaId === null || p.seccionId === null) {
        Promise.resolve()
          .then(() => window.api.completarUbicacionPersona(p.cedula))
          .then((u) => {
            if (!u || revisionPersona.current !== revision) return
            const directoriaId = p.directoriaId ?? u.directoriaId
            const seccionId = p.seccionId ?? u.seccionId
            setDirectoriaId(directoriaId)
            setSeccionId(seccionId)
            setPersona({
              ...p,
              directoriaId,
              directoria: p.directoria ?? u.directoria,
              seccionId,
              seccion: p.seccion ?? u.seccion
            })
          })
          .catch(() => {})
      }
      // Sus equipos del inventario. No se eligen equipos asignados a otras personas.
      // Va dentro de una promesa para que ni un error inmediato llegue a la cedula.
      Promise.resolve()
        .then(() => window.api.equiposDePersona(p.cedula))
        .then((lista) => {
          if (revisionPersona.current !== revision) return
          actualizarEquipos(lista)
          setVerEquipos(lista.length > 0)
          // Sin correo en el escalafon: se sugiere el de su equipo (no pisa lo que ya se escribio)
          const delEquipo = lista.find((x) => x.correo)?.correo
          if (!p.correo && delEquipo && cedulaActual.current === p.cedula)
            setCorreo((actual) => actual || delEquipo.toLowerCase())
          if (lista.length === 1) {
            setEleccion(`p${lista[0].id}`)
            setEquipo(lista[0])
          }
        })
        .catch(() => {})
    },
    [actualizarEquipos]
  )

  // Elegir el equipo del problema determina su codigo TIC. Solo se admiten sus equipos o uno
  // de los servicios sin equipo; el entregante se registra por separado.
  function elegirEquipo(valor: string): void {
    const e = equiposPersona.find((x) => `p${x.id}` === valor) ?? null
    const esServicio = ['ninguno:red', 'ninguno:impresora', 'ninguno:otro'].includes(valor)
    if (!esServicio && (!e || e.responsableCedula !== persona?.cedula)) return
    setEleccion(valor)
    setEquipo(e)
    // Sin equipo no se deja nada en TICs
    if (valor.startsWith('ninguno')) {
      setEquipoEnTics(false)
      setEntregado(null)
    }
  }

  // Registrar, asignar de la bodega, corregir la ficha o cambiar el custodio se hacen en el Panel de
  // equipos (2026-11-30, pedido de Christopher): Altas solo elige. Se abre buscando a esta persona;
  // Altas no se cierra (App.tsx), asi lo escrito se conserva al volver.
  const navegar = useNavigate()
  const { pathname } = useLocation()
  // Asignar un equipo del inventario a la persona (2026-12-01, pedido de Christopher): pantalla
  // propia, como "Registrar equipo nuevo"; al confirmar vuelve aqui y se vuelven a leer sus equipos
  function abrirAsignar(): void {
    setVerEquipos(false)
    navegar('/asignar-equipo', {
      state: {
        cedula: persona?.cedula ?? '',
        nombre: persona ? `${grado} ${persona.nombres}`.toUpperCase() : ''
      }
    })
  }
  // Equipo nuevo para la persona del ticket: pantalla "Ingresar equipo" con su cedula de custodio;
  // al guardar vuelve aqui y la lista de sus equipos se vuelve a leer
  function registrarEquipoNuevo(): void {
    setVerEquipos(false)
    navegar('/ingresar-equipo', { state: { cedula: persona?.cedula ?? '', desdeAltas: true } })
  }

  // Al volver a Altas se vuelven a leer sus equipos: pudieron cambiar en el Panel
  const cedulaPersona = persona?.cedula ?? null
  useEffect(() => {
    if (pathname !== '/altas' || !cedulaPersona) return
    let vigente = true
    const revision = revisionPersona.current
    window.api
      .equiposDePersona(cedulaPersona)
      .then((lista) => {
        if (vigente && revisionPersona.current === revision) actualizarEquipos(lista)
      })
      .catch(() => {})
    return () => {
      vigente = false
    }
  }, [pathname, cedulaPersona, actualizarEquipos])

  // Abre el panel de equipos leyendo otra vez la lista: pudo cambiar desde que se busco a la
  // persona (por ejemplo, se le asigno un equipo en el Panel de equipos)
  function abrirEquipos(): void {
    setVerEquipos(true)
    if (!persona) return
    const cedula = persona.cedula
    const revision = revisionPersona.current
    Promise.resolve()
      .then(() => window.api.equiposDePersona(cedula))
      .then((lista) => {
        if (revisionPersona.current === revision) actualizarEquipos(lista)
      })
      .catch(() => {})
  }

  // Desde el recuadro de equipos asignados del paso 1: el equipo elegido "entra a TICs", asi que
  // en el paso 2 ya sale marcado que la persona lo deja (si en estos dias se reciben equipos)
  function elegirDesdeAsignados(valor: string): void {
    elegirEquipo(valor)
    setVerEquipos(false)
    const e = equiposPersona.find((x) => `p${x.id}` === valor)
    if (e && !sinRecibirEquipos) {
      setEquipoEnTics(true)
      setRespondioEquipo(true)
    }
  }

  // El codigo TIC identifica al equipo en las listas junto a su descripcion y ubicacion.
  const etiquetaEquipo = (e: Equipo, conResponsable: boolean): string =>
    [
      e.codigoTic,
      [e.marca, e.modelo].filter(Boolean).join(' '),
      ubicacionDeEquipo(e),
      conResponsable ? (e.responsable ?? e.responsableTexto) : null
    ]
      .filter(Boolean)
      .join(' · ')

  useEffect(() => {
    Promise.all([
      window.api.listarGrados(),
      window.api.listarRepartos(),
      window.api.listarDirectorias(),
      window.api.listarSecciones(),
      window.api.listarSubsecciones()
    ])
      .then(([g, r, d, s, ss]) => {
        setGrados(g)
        setRepartos(r)
        setDirectorias(d)
        setSecciones(s)
        setSubsecciones(ss)
      })
      .catch((err) => setError(`No se pudieron cargar las listas: ${limpiarError(err)}`))
    // Los ultimos dias del ano no se reciben equipos (031). Si no se puede saber, la base igual
    // lo revisa al registrar.
    window.api
      .recibeEquipos()
      .then(setRecepcion)
      .catch(() => setRecepcion(null))
  }, [])

  // Agregar una directoria o seccion nueva desde la lista, y volver a traer las listas
  async function agregarDirectoria(nombre: string): Promise<number> {
    const id = await window.api.agregarDirectoria(nombre)
    setDirectorias(await window.api.listarDirectorias())
    return id
  }
  async function agregarSeccion(nombre: string): Promise<number> {
    const id = await window.api.agregarSeccion(directoriaId as number, nombre)
    setSecciones(await window.api.listarSecciones())
    return id
  }
  async function agregarSubseccion(nombre: string): Promise<number> {
    const id = await window.api.agregarSubseccion(seccionId as number, nombre)
    setSubsecciones(await window.api.listarSubsecciones())
    return id
  }

  const telefonoCorrecto = telefonoValido(telefono)
  // Mismo formato que valida guardar_correo en la base
  const correoCorrecto = !correo || /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(correo)
  const correoNuevo = !!persona && correo !== (persona.correo ?? '')
  const datosEquipoCompletos = entregado !== null
  // El modelo que pide la base cuando la persona deja el equipo: el del equipo elegido del
  // inventario (marca y modelo, o su nombre e identificador de soporte).
  const modeloEquipo = equipo
    ? [equipo.marca, equipo.modelo].filter(Boolean).join(' ') || equipo.nombre || equipo.codigoTic
    : ''

  const nombreDe = (lista: ItemEscalafon[], id: number | null, otro: string): string =>
    lista.find((i) => i.id === id)?.nombre ?? otro
  const grado = persona ? nombreDe(grados, gradoId, persona.grado) : ''
  // La prioridad que corresponde al grado elegido y la que se ve en la hoja
  const nivelGrado = (prioridadesGrado.find((g) => g.id === gradoId)?.prioridad ??
    1) as NivelPrioridad
  const prioridadVista: PrioridadTicket = prioridad ?? {
    nivel: nivelGrado,
    casoPrioritario: false
  }
  const reparto = persona ? nombreDe(repartos, repartoId, persona.reparto) : ''
  const directoria = persona ? nombreDe(directorias, directoriaId, persona.directoria ?? '') : ''
  const seccion = persona ? nombreDe(secciones, seccionId, persona.seccion ?? '') : ''
  const subseccion = persona ? nombreDe(subsecciones, subseccionId, persona.subseccion ?? '') : ''
  // La lista de secciones muestra solo las de la directoria elegida, y la de subsecciones solo
  // las de la seccion elegida
  const seccionesDeDirectoria = secciones.filter((s) => s.directoriaId === directoriaId)
  const subseccionesDeSeccion = subsecciones.filter((s) => s.seccionId === seccionId)

  // Lo que cambiara en el escalafon al presionar "Actualizar datos", en palabras:
  // "de MANTO a DIRACE"
  const deA = (antes: string | null, despues: string): string =>
    `de ${antes || 'ninguna'} a ${despues || 'ninguna'}`
  const cambios: { dato: string; texto: string }[] = []
  if (persona) {
    if (gradoId !== persona.gradoId)
      cambios.push({ dato: 'Grado', texto: deA(persona.grado, grado) })
    if (repartoId !== persona.repartoId)
      cambios.push({ dato: 'Reparto', texto: deA(persona.reparto, reparto) })
    if (directoriaId !== persona.directoriaId)
      cambios.push({ dato: 'Directoría', texto: deA(persona.directoria, directoria) })
    if (seccionId !== persona.seccionId)
      cambios.push({
        dato: 'Sección',
        // Mismo nombre en otra directoria (TICS de MANTO y TICS de DIRACE): se aclara
        texto:
          seccion && seccion === persona.seccion
            ? `${seccion}, ahora de la directoría ${directoria}`
            : deA(persona.seccion, seccion)
      })
    if (subseccionId !== persona.subseccionId)
      cambios.push({
        dato: 'Subsección',
        texto:
          subseccion && subseccion === persona.subseccion
            ? `${subseccion}, ahora de la sección ${seccion}`
            : deA(persona.subseccion, subseccion)
      })
    if (correoNuevo) cambios.push({ dato: 'Correo', texto: deA(persona.correo, correo) })
    if (telefono !== (persona.telefono ?? ''))
      cambios.push({ dato: 'Teléfono', texto: deA(persona.telefono, telefono) })
  }

  // Deja todo como estaba en el escalafon
  function cancelarEdicion(): void {
    alCambiarPersona(persona)
  }

  function actualizarDatos(): void {
    if (!persona || gradoId === null || repartoId === null) return
    if (cambios.length === 0) {
      setEditando(false)
      return
    }
    modal.confirm({
      title: '¿Actualizar los datos en el escalafón?',
      width: 520,
      content: (
        <>
          <p>
            <b>{persona.nombres}</b>
          </p>
          <ul style={{ paddingLeft: 20 }}>
            {cambios.map((c) => (
              <li key={c.dato}>
                <b>{c.dato}:</b> {c.texto}
              </li>
            ))}
          </ul>
        </>
      ),
      okText: 'Sí, actualizar',
      cancelText: 'Revisar',
      onOk: async () => {
        setGuardando(true)
        try {
          await window.api.actualizarPersona(persona.cedula, {
            gradoId,
            repartoId,
            telefono,
            directoriaId,
            seccionId,
            subseccionId
          })
          if (correoNuevo) await window.api.guardarCorreo(persona.cedula, correo)
          // Desde ahora estos son los datos del escalafon
          setPersona({
            ...persona,
            gradoId,
            grado,
            repartoId,
            reparto,
            telefono,
            directoriaId,
            directoria: directoria || null,
            seccionId,
            seccion: seccion || null,
            subseccionId,
            subseccion: subseccion || null,
            correo: correo || null
          })
          setEditando(false)
          setError('')
          mensaje.success('Datos actualizados en el escalafón')
        } catch (err) {
          setError(`No se pudieron actualizar los datos: ${limpiarError(err)}`)
        } finally {
          setGuardando(false)
        }
      }
    })
  }

  function limpiar(): void {
    alCambiarPersona(null)
    setPaso(0)
    setNumero(null)
    setDescripcion('')
    setEquipoEnTics(false)
    setRespondioEquipo(false)
    setPrioridad(null)
    setEntregado(null)
    setRegistrado(null)
    setFormulario((n) => n + 1)
    alCambiarEnCurso(null)
  }

  // Del paso 1 al 2: primero pregunta, porque al generar ya no hay marcha atras
  function generar(): void {
    if (!persona) return
    setError('')
    modal.confirm({
      title: 'Generar ticket',
      content: (
        <>
          <p>
            Se asignará el número del ticket de <b>{persona.reparto}</b> para{' '}
            <b>
              {grado} {persona.nombres}
            </b>
            .
          </p>
          <p>
            <b>¿Está seguro de generar el ticket?</b>
          </p>
        </>
      ),
      okText: 'Sí, generar',
      cancelText: 'Revisar los datos',
      onOk: async () => {
        setGenerando(true)
        try {
          // El correo escrito o sugerido queda guardado en la persona antes de generar
          if (correoNuevo && correo) {
            await window.api.guardarCorreo(persona.cedula, correo)
            setPersona({ ...persona, correo })
          }
          const reservado = await window.api.reservarNumeroTicket(persona.cedula)
          setNumero(reservado)
          setPaso(1)
          alCambiarEnCurso(numeroTicket(reservado))
        } catch (err) {
          setError(`No se pudo generar el número del ticket: ${limpiarError(err)}`)
        } finally {
          setGenerando(false)
        }
      }
    })
  }

  // Segunda confirmacion: resumen del ticket antes de guardarlo
  function confirmar(): void {
    if (!persona || numero === null) return
    if (faltaElegirEquipo) {
      setError('Elija el equipo del problema o seleccione el servicio afectado.')
      return
    }
    if (faltaRespuestaEquipo || (equipoEnTics && !datosEquipoCompletos)) {
      setError('Indique si recibe el equipo e identifique a la persona que lo entrega.')
      return
    }
    modal.confirm({
      title: `¿Registrar el ticket N.º ${numeroTicket(numero)}?`,
      content: (
        <>
          <p>
            <b>Persona que necesita atención:</b> {grado} {persona.nombres}
          </p>
          <p>
            <b>Cédula:</b> {persona.cedula}
          </p>
          <p>
            <b>Reparto:</b> {reparto}
          </p>
          <p>
            <b>Directoría y sección:</b> {directoria || '-'}, {seccion || '-'}
            {subseccion && `, subsección ${subseccion}`}
          </p>
          <p>
            <b>Teléfono:</b> {telefono}
          </p>
          <p>
            <b>Descripción:</b> {descripcion.trim()}
          </p>
          <p>
            <b>Equipo o servicio:</b>{' '}
            {equipo
              ? `${modeloEquipo} · ${codigoEquipo}`
              : eleccion === 'ninguno:red'
                ? 'Red o internet'
                : eleccion === 'ninguno:impresora'
                  ? 'Impresora compartida'
                  : 'Otro servicio'}
          </p>
          <p>
            <b>Equipo en TICs:</b> {equipoEnTics ? 'Sí (empieza el plazo de 7 días)' : 'No'}
          </p>
          {equipoEnTics && (
            <>
              <p>
                <b>Entrega el equipo:</b> {entregado?.nombre} (cédula {entregado?.cedula})
              </p>
              <p>
                <b>Equipo:</b> {modeloEquipo}
              </p>
            </>
          )}
        </>
      ),
      okText: 'Sí, registrar',
      cancelText: 'Volver',
      onOk: async () => {
        try {
          setRegistrado(
            await window.api.registrarTicket(
              numero.id,
              persona.cedula,
              telefono,
              descripcion,
              equipoEnTics && entregado
                ? {
                    entregadoPor: entregado.nombre,
                    entregadoCedula: entregado.cedula,
                    modelo: modeloEquipo
                  }
                : null,
              codigoEquipo,
              prioridad
            )
          )
          alCambiarEnCurso(null)
        } catch (err) {
          setError(`No se pudo registrar el ticket: ${limpiarError(err)}`)
        }
      }
    })
  }

  if (registrado) {
    return (
      <Result
        status="success"
        title={`Ticket N.º ${numeroTicket(registrado)} registrado`}
        subTitle={`Fecha y hora: ${dayjs(registrado.creadoEn).format('DD/MM/YYYY HH:mm')} · Estado: ESPERANDO ATENCIÓN`}
        extra={
          <Button type="primary" onClick={limpiar}>
            Registrar otro ticket
          </Button>
        }
      />
    )
  }

  const pasos = (
    <Steps
      current={paso}
      size="small"
      style={{ marginBottom: 24 }}
      items={[{ title: 'Solicitante' }, { title: 'Problema' }]}
    />
  )

  return (
    <>
      {contextoModal}
      {contextoMensaje}

      {/* Paso 1: aqui todavia se puede cancelar, porque no se ha generado nada */}
      {paso === 0 && (
        <>
          <Card
            title={<TituloWidget icono={<PlusCircleOutlined />}>Nuevo ticket</TituloWidget>}
            style={{ maxWidth: 640, margin: '0 auto' }}
          >
            {pasos}
            <Form layout="vertical">
              <Form.Item label="Persona que necesita atención (cédula o apellidos)" required>
                <CampoCedula key={formulario} onPersona={alCambiarPersona} soloVigentes />
              </Form.Item>
              {/* Datos del escalafon: se llenan solos y quedan bloqueados. "Modificar datos" desbloquea
                el grado, el reparto y el telefono; los nombres no se cambian */}
              <Form.Item label="Nombres">
                <Input value={persona?.nombres ?? ''} readOnly disabled={!persona} />
              </Form.Item>
              <Form.Item label="Grado">
                <Select
                  value={gradoId}
                  onChange={setGradoId}
                  options={grados.map((g) => ({ value: g.id, label: g.nombre }))}
                  showSearch
                  optionFilterProp="label"
                  disabled={!editando}
                />
              </Form.Item>
              {/* A que reparto va el ticket (063): sale solo del reparto de la persona */}
              <CampoConAyuda
                ayuda={
                  persona
                    ? `El ticket se asignará al reparto de la persona: ${persona.reparto}. Use Modificar datos si necesita corregirlo.`
                    : 'Se completa al elegir al solicitante.'
                }
                label="Reparto"
              >
                <Select
                  value={repartoId}
                  onChange={setRepartoId}
                  options={repartos.map((r) => ({ value: r.id, label: r.nombre }))}
                  showSearch
                  optionFilterProp="label"
                  disabled={!editando}
                />
              </CampoConAyuda>

              {/* Directoria, seccion (015) y subseccion (020): abreviadas, en MAYUSCULAS y sin
                numeros. Si no existen, se agregan desde la lista. Cada una es de la anterior. */}
              {persona && (
                <Space.Compact block style={{ marginBottom: 24, gap: 16 }}>
                  <Form.Item label="Directoría" style={{ flex: 1, marginBottom: 0 }}>
                    <SelectorAbreviado
                      puedeAgregar={esAdmin}
                      value={directoriaId}
                      opciones={directorias}
                      onChange={(id) => {
                        if (id !== directoriaId) {
                          setSeccionId(null)
                          setSubseccionId(null)
                        }
                        setDirectoriaId(id)
                      }}
                      onAgregar={agregarDirectoria}
                      que="directoría"
                      disabled={!editando}
                      alError={(m) => mensaje.error(limpiarError(m))}
                    />
                  </Form.Item>
                  <Form.Item label="Sección" style={{ flex: 1, marginBottom: 0 }}>
                    <SelectorAbreviado
                      puedeAgregar={esAdmin}
                      value={seccionId}
                      opciones={seccionesDeDirectoria}
                      onChange={(id) => {
                        if (id !== seccionId) setSubseccionId(null)
                        setSeccionId(id)
                      }}
                      onAgregar={agregarSeccion}
                      que="sección"
                      disabled={!editando || directoriaId === null}
                      alError={(m) => mensaje.error(limpiarError(m))}
                    />
                  </Form.Item>
                </Space.Compact>
              )}

              {/* Subseccion (020), opcional: solo se muestra si la persona ya tiene una o si se
                pulsa "Agregar subseccion" */}
              {persona &&
                (verSubseccion ? (
                  <Form.Item
                    label="Subsección"
                    extra={
                      editando && persona.subseccionId === null ? (
                        <BotonConAyuda
                          ayuda="Quita la subsección de la edición actual. Use Actualizar datos para guardar el cambio en el escalafón."
                          type="link"
                          size="small"
                          style={{ padding: 0 }}
                          onClick={() => {
                            setSubseccionId(null)
                            setConSubseccion(false)
                          }}
                        >
                          Quitar subsección
                        </BotonConAyuda>
                      ) : undefined
                    }
                  >
                    <SelectorAbreviado
                      puedeAgregar={esAdmin}
                      value={subseccionId}
                      opciones={subseccionesDeSeccion}
                      onChange={setSubseccionId}
                      onAgregar={agregarSubseccion}
                      que="subsección"
                      disabled={!editando || seccionId === null}
                      alError={(m) => mensaje.error(limpiarError(m))}
                    />
                  </Form.Item>
                ) : (
                  editando &&
                  seccionId !== null && (
                    <Form.Item>
                      <Button
                        type="dashed"
                        icon={<PlusOutlined />}
                        onClick={() => setConSubseccion(true)}
                      >
                        Agregar subsección
                      </Button>
                    </Form.Item>
                  )
                ))}

              {/* Telefono: obligatorio si el escalafon no lo tiene; si lo tiene, se cambia con Modificar */}
              {persona && (
                <CampoConAyuda
                  ayuda="Número para contactar al solicitante: celular de 10 dígitos o teléfono fijo de 9 dígitos. Si no consta en el escalafón, debe registrarlo para continuar."
                  label={persona.telefono ? 'Teléfono' : 'Teléfono de contacto'}
                  required
                  validateStatus={telefono && !telefonoCorrecto ? 'error' : undefined}
                  help={
                    telefono && !telefonoCorrecto
                      ? 'Celular de 10 dígitos (09…) o fijo de 9 dígitos (02…)'
                      : undefined
                  }
                >
                  <Input
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value.replace(/\D/g, ''))}
                    maxLength={10}
                    inputMode="numeric"
                    placeholder="Ej.: 0991234567"
                    disabled={!!persona.telefono && !editando}
                  />
                </CampoConAyuda>
              )}

              {/* Correo: opcional. Si la persona lo tiene, se cambia con Modificar datos */}
              {persona && (
                <Form.Item
                  label="Correo"
                  validateStatus={correoCorrecto ? undefined : 'error'}
                  help={correoCorrecto ? undefined : 'Escríbalo como nombre@fae.mil.ec'}
                >
                  <Input
                    value={correo}
                    onChange={(e) => setCorreo(e.target.value.trim().toLowerCase())}
                    maxLength={150}
                    inputMode="email"
                    placeholder="nombre@fae.mil.ec"
                    disabled={!!persona.correo && !editando}
                  />
                </Form.Item>
              )}

              {/* Los equipos se ven en un panel que se desliza encima (EquiposAsignados), sin
                    cambiar esta pantalla. Aqui: cuantos tiene (o que no tiene), el boton para
                    verlos y elegir el que entra a TICs, y debajo asignar o registrar uno. */}
              {persona && (
                <Form.Item label="Equipos asignados">
                  <div className="aviso-equipos">
                    <Typography.Text
                      strong
                      type={equiposPersona.length === 0 ? 'secondary' : undefined}
                    >
                      <DesktopOutlined />{' '}
                      {equiposPersona.length === 0
                        ? 'No tiene equipos asignados'
                        : `${equiposPersona.length} ${equiposPersona.length === 1 ? 'equipo asignado' : 'equipos asignados'}`}
                    </Typography.Text>
                    {equiposPersona.length > 0 && (
                      <Button type="primary" ghost onClick={abrirEquipos}>
                        Ver y elegir el equipo
                      </Button>
                    )}
                  </div>
                  {equipo && eleccion.startsWith('p') && (
                    <Typography.Text type="success" style={{ display: 'block', marginTop: 6 }}>
                      Entra a TICs: {etiquetaEquipo(equipo, false)}
                    </Typography.Text>
                  )}
                  {/* Dos botones (2026-11-30, pedido de Christopher): el "+" llevaba al Panel y no
                      a agregar. Registrar abre Ingresar equipo con esta persona de custodio. */}
                  <Space wrap style={{ marginTop: 6 }}>
                    <BotonConAyuda
                      ayuda={
                        'Abre el registro de un equipo que todavía no está en el inventario, con este solicitante como responsable. Después vuelve al ticket.'
                      }
                      icon={<PlusOutlined />}
                      onClick={registrarEquipoNuevo}
                    >
                      Registrar equipo nuevo
                    </BotonConAyuda>
                    <BotonConAyuda
                      ayuda={
                        'Busca un equipo que ya está en el inventario (en la bodega o a nombre de otra persona, por ejemplo alguien que ya salió) y lo pasa a este solicitante. Queda en el historial del equipo.'
                      }
                      icon={<SwapOutlined />}
                      onClick={abrirAsignar}
                    >
                      Asignar equipo existente
                    </BotonConAyuda>
                  </Space>
                </Form.Item>
              )}

              {persona && (
                <Form.Item>
                  {editando ? (
                    <Space>
                      <BotonConAyuda
                        ayuda={
                          'Guarda las correcciones del solicitante en el escalafón. Esta acción todavía no registra el ticket.'
                        }
                        type="primary"
                        icon={<SaveOutlined />}
                        loading={guardando}
                        disabled={!telefonoCorrecto || !correoCorrecto}
                        onClick={actualizarDatos}
                      >
                        Actualizar datos
                      </BotonConAyuda>
                      <Button onClick={cancelarEdicion}>Cancelar</Button>
                    </Space>
                  ) : (
                    <BotonConAyuda
                      ayuda={
                        'Permite corregir los datos del solicitante, como reparto, grado, teléfono o correo. Después pulse Actualizar datos para guardarlos.'
                      }
                      icon={<EditOutlined />}
                      onClick={() => setEditando(true)}
                    >
                      Modificar datos
                    </BotonConAyuda>
                  )}
                </Form.Item>
              )}

              {error && <Alert type="error" showIcon title={error} />}
            </Form>
            {/* Abajo a la derecha y fija al pie al bajar */}
            <div className="acciones-fijas acciones-pie">
              <Button onClick={limpiar}>Cancelar</Button>
              <BotonConAyuda
                ayuda={
                  'Reserva el número del ticket para esta persona y abre la hoja donde se describe el problema. El número queda asignado desde este paso.'
                }
                type="primary"
                disabled={!persona || !telefonoCorrecto || !correoCorrecto || editando}
                loading={generando}
                onClick={generar}
              >
                Generar ticket
              </BotonConAyuda>
            </div>
          </Card>
          {/* Panel deslizable con los equipos: se abre solo si tiene equipos, o con el boton */}
          {persona && (
            <EquiposAsignados
              key={persona.cedula}
              // Solo en Altas: Altas sigue montada al ir a otra pantalla y el panel quedaba encima
              abierto={verEquipos && pathname === '/altas'}
              alCerrar={() => setVerEquipos(false)}
              nombre={`${grado} ${persona.nombres}`}
              reparto={reparto}
              equipos={equiposPersona}
              eleccion={eleccion}
              alElegir={elegirDesdeAsignados}
              alIrAlPanel={abrirAsignar}
              alRegistrarNuevo={registrarEquipoNuevo}
            />
          )}
        </>
      )}

      {/* Paso 2: el numero del ticket se ve desde el principio. Ya no hay marcha atras. */}
      {paso === 1 && persona && numero !== null && (
        <div className="registro-ticket-documento">
          <div className="registro-ticket-pasos">{pasos}</div>
          <HojaPapel aria-label="Hoja de registro del ticket">
            {logos?.marcaAgua && (
              <img className="registro-ticket-marca" src={logos.marcaAgua} alt="" />
            )}
            <header className="registro-ticket-encabezado">
              {logos?.logo && <img src={logos.logo} alt="Fuerza Aérea Ecuatoriana" />}
              <h1>FUERZA AÉREA ECUATORIANA</h1>
              <p>DIRECCIÓN DE LA ADMINISTRACIÓN CENTRAL FAE</p>
              <p>DEPARTAMENTO TIC - SOPORTE DIRACE</p>
              <h2>FORMULARIO DE REGISTRO DE SOPORTE TÉCNICO Y TICKETS</h2>
            </header>
            <div className="registro-ticket-numero">
              <strong>
                TICKET N.º: <span>{numeroTicket(numero)}</span>
              </strong>
              <span>ESTADO: ESPERANDO ATENCIÓN</span>
            </div>
            {prioridadesGrado.length > 0 && (
              <SelectorPrioridad
                valor={prioridadVista}
                nivelGrado={nivelGrado}
                grado={grado}
                onChange={setPrioridad}
              />
            )}
            <h3>1. DATOS DEL USUARIO (SOLICITANTE)</h3>
            <DatosDeLaHoja
              datos={[
                ['Nombre completo', `${grado} ${persona.nombres}`],
                ['Cédula', persona.cedula],
                ['Reparto', reparto],
                ['Directoría', directoria],
                ['Sección', seccion],
                ...(subseccion ? [['Subsección', subseccion] as [string, string]] : []),
                ['Teléfono', telefono]
              ]}
            />

            <Form layout="vertical" className="registro-ticket-formulario">
              {/* Sin "Datos del tecnico asignado" (2026-11-30): el tecnico se asigna despues, en
              Atencion. La orden impresa si lo lleva. */}
              <h3>2. EQUIPO O SERVICIO AFECTADO</h3>
              <section className="registro-ticket-cuadro" aria-label="Equipo afectado">
                {/* Equipos asignados a la persona afectada o un servicio sin equipo. */}
                <CampoConAyuda
                  ayuda="Elija un equipo asignado a la persona que necesita atención o el servicio afectado. Si falta un equipo o su asignación es incorrecta, revise su ficha en el Panel de equipos. Quien lo entrega se registra por separado."
                  label="¿Cuál es su problema?"
                >
                  {/* Todas las opciones a la vista como tarjetas (2026-12-01): un clic en vez de abrir
                  una lista. Sus equipos primero */}
                  {/* Sin equipos a su nombre: no se ofrece elegir el de otra persona. */}
                  {equiposPersona.length === 0 && (
                    <p className="subtitulo-sin-equipo">
                      <DesktopOutlined /> Sin equipo asignado: no tiene equipos a su nombre en el
                      inventario.
                    </p>
                  )}
                  <div style={{ marginBottom: 10 }}>
                    <OpcionesTarjeta
                      etiqueta="¿Cuál es su problema?"
                      valor={eleccion || undefined}
                      onChange={elegirEquipo}
                      opciones={[
                        ...equiposPersona.map((e) => ({
                          valor: `p${e.id}`,
                          titulo: 'Equipo asignado',
                          detalle: etiquetaEquipo(e, false),
                          icono: <DesktopOutlined />
                        })),
                        {
                          valor: 'ninguno:red',
                          titulo: 'Red o internet',
                          detalle: 'Sin conexión, lentitud o cableado',
                          icono: <GlobalOutlined />
                        },
                        {
                          valor: 'ninguno:impresora',
                          titulo: 'Impresora compartida',
                          detalle: 'La que usa toda la oficina',
                          icono: <PrinterOutlined />
                        },
                        {
                          valor: 'ninguno:otro',
                          titulo: 'Otro servicio',
                          detalle: 'Correo, sistemas o cuentas; no es un equipo',
                          icono: <AppstoreOutlined />
                        }
                      ]}
                    />
                  </div>
                  {/* Si el equipo no esta en el inventario o hay que corregirlo, se hace en el Panel de
                  equipos (2026-11-30); al volver, la lista de sus equipos se actualiza sola */}
                  {/* Si el equipo no aparece: dos acciones separadas, en una linea propia
                  (2026-12-01: antes salian pegadas y se mezclaban) */}
                  <div className="acciones-equipo">
                    <span className="acciones-equipo-titulo">¿No aparece el equipo?</span>
                    <BotonConAyuda
                      ayuda={
                        'Permite registrar en el inventario el equipo del problema y después volver a completar este ticket.'
                      }
                      type="link"
                      icon={<PlusOutlined />}
                      onClick={registrarEquipoNuevo}
                    >
                      Registrar equipo nuevo
                    </BotonConAyuda>
                    <span className="acciones-equipo-separador" aria-hidden />
                    <Button type="link" icon={<SwapOutlined />} onClick={abrirAsignar}>
                      Asignar equipo existente
                    </Button>
                  </div>
                  {equipo && (
                    <DatosDeLaHoja
                      datos={[
                        ['Identificación de soporte', equipo.codigoTic],
                        [
                          'Tipo',
                          [equipo.tipo, equipo.propiedad === 'PERSONAL' ? 'PERSONAL' : null]
                            .filter(Boolean)
                            .join(' · ')
                        ],
                        ['Serie', equipo.serial ?? ''],
                        ['Marca y modelo', [equipo.marca, equipo.modelo].filter(Boolean).join(' ')],
                        ['Sistema operativo', equipo.sistema ?? ''],
                        ['Procesador', equipo.procesador ?? ''],
                        ['Memoria', equipo.memoria ?? ''],
                        ['IP', equipo.ip ?? ''],
                        ['MAC', equipo.mac ?? '']
                      ]}
                    />
                  )}
                </CampoConAyuda>

                {/* Si el problema no es de un equipo (red, cableado...), no hay codigo ni equipo que
                dejar en TICs: estos campos no se muestran */}
                {!eleccion.startsWith('ninguno') && (
                  <>
                    {/* Si deja el equipo, el plazo empieza aqui: el tecnico no tiene que marcar nada */}
                    <CampoConAyuda
                      ayuda="Marque Sí solo si recibe físicamente el equipo. Desde la recepción corren 7 días para solucionarlo; si no se soluciona, se avisa que debe devolverse."
                      label="¿La persona deja el equipo en TICs?"
                      required={!sinRecibirEquipos}
                      validateStatus={sinRecibirEquipos ? 'warning' : undefined}
                      help={
                        sinRecibirEquipos
                          ? `En los últimos ${recepcion?.dias} días del año no se reciben equipos. Registre el ticket sin dejar el equipo.`
                          : undefined
                      }
                    >
                      <div
                        className={`pregunta-equipo${faltaRespuestaEquipo ? ' sin-responder' : ''}`}
                      >
                        <OpcionesTarjeta
                          etiqueta="¿La persona deja el equipo en TICs?"
                          columnas={2}
                          disabled={sinRecibirEquipos}
                          valor={respondioEquipo ? equipoEnTics && !sinRecibirEquipos : undefined}
                          onChange={(deja) => {
                            setRespondioEquipo(true)
                            setEquipoEnTics(deja)
                            if (!deja) setEntregado(null)
                          }}
                          // Las mismas tarjetas que "¿Cuál es su problema?" (2026-12-01)
                          opciones={[
                            {
                              valor: true,
                              titulo: 'Sí, deja el equipo',
                              detalle: 'Queda en TICs para revisarlo',
                              icono: <ToolOutlined />
                            },
                            {
                              valor: false,
                              titulo: 'No, se lo lleva',
                              detalle: 'Se atiende sin recibir el equipo',
                              icono: <ExportOutlined />
                            }
                          ]}
                        />
                      </div>
                    </CampoConAyuda>

                    {/* Datos del equipo: se despliegan aqui mismo al marcar la casilla, sin ventana aparte */}
                    {equipoEnTics && (
                      <div className="registro-ticket-entrega">
                        <CampoConAyuda
                          ayuda="Identifique a quien entrega físicamente el equipo. Puede ser otra persona; el ticket y su prioridad siguen a nombre de quien necesita atención."
                          label="¿Quién entrega el equipo?"
                          required
                        >
                          {/* El mismo solicitante viene elegido; "Otra persona" despliega el buscador
                          (2026-12-01, pedido de Christopher) */}
                          <EntregaEquipo
                            key={persona.cedula}
                            solicitante={{
                              cedula: persona.cedula,
                              nombre: `${grado} ${persona.nombres}`.toUpperCase()
                            }}
                            onChange={setEntregado}
                          />
                        </CampoConAyuda>
                      </div>
                    )}
                  </>
                )}
              </section>
              <h3>3. DESCRIPCIÓN DEL PROBLEMA (REPORTE DEL USUARIO)</h3>
              <section className="registro-ticket-cuadro" aria-label="Descripción del problema">
                <CampoConAyuda
                  ayuda="Describa qué ocurre, desde cuándo y qué mensaje aparece. No escriba contraseñas en la descripción."
                  label="Falla reportada"
                  required
                >
                  <Input.TextArea
                    value={descripcion}
                    onChange={(e) => setDescripcion(e.target.value)}
                    autoSize={{ minRows: 4 }}
                    placeholder="Describa qué ocurre con el equipo o servicio"
                  />
                </CampoConAyuda>
              </section>
              {error && <Alert type="error" showIcon title={error} />}
            </Form>
          </HojaPapel>
          {/* Abajo a la derecha y fija al pie al bajar: se ve siempre */}
          <div className="acciones-fijas acciones-pie">
            <BotonConAyuda
              ayuda={
                !descripcion.trim()
                  ? 'Describa el problema para poder registrar el ticket.'
                  : faltaElegirEquipo
                    ? 'Primero elija el equipo del problema o seleccione el servicio afectado.'
                    : faltaRespuestaEquipo
                      ? 'Indique si la persona deja el equipo en TICs o se lo lleva.'
                      : equipoEnTics && !datosEquipoCompletos
                        ? 'Complete los datos del equipo y de la persona que lo entrega a TICs.'
                        : 'Guarda el problema y la identificación automática del equipo con el número reservado. El ticket queda disponible para que TICs lo atienda.'
              }
              type="primary"
              disabled={
                !descripcion.trim() ||
                faltaElegirEquipo ||
                faltaRespuestaEquipo ||
                (equipoEnTics && !datosEquipoCompletos)
              }
              onClick={confirmar}
            >
              Registrar ticket
            </BotonConAyuda>
          </div>
        </div>
      )}
    </>
  )
}

export default NuevoTicket
