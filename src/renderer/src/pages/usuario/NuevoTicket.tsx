import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import {
  Alert,
  Radio,
  Button,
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
import {
  DesktopOutlined,
  EditOutlined,
  PlusCircleOutlined,
  PlusOutlined,
  SaveOutlined
} from '@ant-design/icons'
import dayjs from 'dayjs'
import CampoCedula from '../../components/CampoCedula'
import CampoPersonaEquipo, { type PersonaEquipo } from '../../components/CampoPersonaEquipo'
import EquiposAsignados from '../../components/EquiposAsignados'
import AvisoCodigo from '../../components/AvisoCodigo'
import { telefonoValido } from '../../../../shared/telefono'
import { nombreDeEquipo, ubicacionDeEquipo } from '../../../../shared/inventario'
import type {
  Equipo,
  ItemEscalafon,
  LogosOrden,
  NumeroReservado,
  Persona,
  Seccion,
  Subseccion,
  TicketRegistrado
} from '../../../../shared/tipos'
import { limpiarError, numeroTicket } from '../../utils/formato'
import SelectorAbreviado from '../../components/SelectorAbreviado'
import { useSesion } from '../../utils/sesion'
import TituloWidget from '../../components/TituloWidget'
import './NuevoTicket.css'

// Altas en dos pasos:
// 1. Solicitante: cedula y datos bloqueados del escalafon. Con "Modificar datos" se pueden corregir
//    el grado, el reparto, la directoria, la seccion y el telefono (si ascendio o cambio de reparto)
//    y "Actualizar datos" los guarda en el escalafon (migraciones 009 y 015). Los nombres no se cambian. "Generar ticket" pregunta si
//    esta seguro y reserva el numero (migracion 003). Desde aqui ya no hay marcha atras.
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
  // Reparto del N.º del ticket (063): el del TICs de esta PC, que se elige al entrar
  // ("¿En que reparto esta?", pedido del ingeniero de TICs, 2026-11-30). No depende de la persona.
  const [repartoTicket, setRepartoTicket] = useState<number | null>(null)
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
  // Si hoy se reciben equipos: no en los ultimos dias del ano (cierre de ano, migracion 031)
  const [recepcion, setRecepcion] = useState<{ permitido: boolean; dias: number } | null>(null)
  const sinRecibirEquipos = recepcion !== null && !recepcion.permitido
  // Si deja el equipo: quien lo deja con su cedula (empieza con el solicitante, 010 y 025) y el
  // modelo. null mientras falte la cedula o el nombre.
  const [entregado, setEntregado] = useState<PersonaEquipo | null>(null)
  const [modelo, setModelo] = useState('')
  // Codigo del sticker del equipo (migracion 022). Opcional: a veces el problema es de red o cableado.
  const [codigoEquipo, setCodigoEquipo] = useState('')
  // El equipo del problema (Control de equipos, 2026-11-10): los asignados al solicitante en el
  // inventario, "otro" (se busca en todo el inventario: el asignado no es o usa otro PC) o
  // "ninguno" (red, cableado). Si tiene uno solo, se elige solo y se llena su codigo del bien.
  const [equiposPersona, setEquiposPersona] = useState<Equipo[]>([])
  // Cedula buscada ahora: una respuesta tardia de otra persona no se aplica
  const cedulaActual = useRef<string | null>(null)
  // El panel deslizable de equipos (EquiposAsignados) abierto
  const [verEquipos, setVerEquipos] = useState(false)
  const [eleccion, setEleccion] = useState<string>('')
  // Con un equipo de por medio hay que responder si lo deja (no aplica a red, impresora u otro
  // servicio, ni cuando no se reciben equipos)
  const faltaRespuestaEquipo =
    !respondioEquipo && !sinRecibirEquipos && !eleccion.startsWith('ninguno')
  const [equipo, setEquipo] = useState<Equipo | null>(null)
  const [encontrados, setEncontrados] = useState<Equipo[]>([])
  const [buscandoEquipo, setBuscandoEquipo] = useState(false)
  const [error, setError] = useState('')
  const [registrado, setRegistrado] = useState<TicketRegistrado | null>(null)
  // Cambiar la clave vuelve a montar CampoCedula vacio
  const [formulario, setFormulario] = useState(0)

  // useCallback evita que CampoCedula vuelva a buscar en cada render
  const alCambiarPersona = useCallback((p: Persona | null) => {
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
    setEncontrados([])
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
          if (!u || cedulaActual.current !== p.cedula) return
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
    // Su equipo del inventario. Si falla (de cualquier forma), Altas sigue igual: el codigo se
    // escribe a mano. Va dentro de una promesa para que ni un error inmediato llegue a la cedula.
    Promise.resolve()
      .then(() => window.api.equiposDePersona(p.cedula))
      .then((lista) => {
        setEquiposPersona(lista)
        setVerEquipos(lista.length > 0)
        // Sin correo en el escalafon: se sugiere el de su equipo (no pisa lo que ya se escribio)
        const delEquipo = lista.find((x) => x.correo)?.correo
        if (!p.correo && delEquipo && cedulaActual.current === p.cedula)
          setCorreo((actual) => actual || delEquipo.toLowerCase())
        if (lista.length === 1) {
          setEleccion(`p${lista[0].id}`)
          setEquipo(lista[0])
          setCodigoEquipo(lista[0].codigo ?? lista[0].codigoTic)
        }
      })
      .catch(() => {})
  }, [])

  // Elegir el equipo del problema llena el codigo del bien (si lo tiene). "otro" espera a que se
  // busque y se elija; "ninguno:..." (red, impresora, otro servicio) deja el codigo vacio.
  function elegirEquipo(valor: string): void {
    setEleccion(valor)
    const e = equiposPersona.find((x) => `p${x.id}` === valor) ?? null
    setEquipo(e)
    setCodigoEquipo(e ? (e.codigo ?? e.codigoTic) : '')
    if (valor !== 'otro') setEncontrados([])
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
  function irAlPanel(): void {
    setVerEquipos(false)
    navegar('/panel-equipos', { state: { buscar: persona?.cedula ?? '', desdeAltas: true } })
  }
  // El reparto de esta PC: al abrir Altas y al volver (pudo cambiar al entrar de nuevo)
  useEffect(() => {
    if (pathname !== '/altas') return
    let vigente = true
    window.api
      .repartoPc()
      .then((r) => vigente && setRepartoTicket(r))
      .catch(() => {})
    return () => {
      vigente = false
    }
  }, [pathname])

  // Al volver a Altas se vuelven a leer sus equipos: pudieron cambiar en el Panel
  const cedulaPersona = persona?.cedula ?? null
  useEffect(() => {
    if (pathname !== '/altas' || !cedulaPersona) return
    let vigente = true
    window.api
      .equiposDePersona(cedulaPersona)
      .then((lista) => vigente && setEquiposPersona(lista))
      .catch(() => {})
    return () => {
      vigente = false
    }
  }, [pathname, cedulaPersona])

  // Abre el panel de equipos leyendo otra vez la lista: pudo cambiar desde que se busco a la
  // persona (por ejemplo, se le asigno un equipo en el Panel de equipos)
  function abrirEquipos(): void {
    setVerEquipos(true)
    if (!persona) return
    const cedula = persona.cedula
    Promise.resolve()
      .then(() => window.api.equiposDePersona(cedula))
      .then(setEquiposPersona)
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
      setModelo([e.marca, e.modelo].filter(Boolean).join(' '))
    }
  }

  function elegirEncontrado(id: number): void {
    const e = encontrados.find((x) => x.id === id) ?? null
    setEquipo(e)
    setCodigoEquipo(e ? (e.codigo ?? e.codigoTic) : '')
  }

  // Busca en todo el inventario mientras se escribe (desde 2 letras o cifras)
  function buscarOtroEquipo(texto: string): void {
    if (texto.trim().length < 2) {
      setEncontrados([])
      return
    }
    setBuscandoEquipo(true)
    Promise.resolve()
      .then(() => window.api.buscarEquiposParaTicket(texto))
      .then(setEncontrados)
      .catch(() => setEncontrados([]))
      .finally(() => setBuscandoEquipo(false))
  }

  // Como se ve un equipo en las listas: "FAE-0001 · HP ProDesk · SUBS JUAN PEREZ"
  const etiquetaEquipo = (e: Equipo, conResponsable: boolean): string =>
    [
      nombreDeEquipo(e),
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
  const datosEquipoCompletos = entregado !== null && !!modelo.trim()

  const nombreDe = (lista: ItemEscalafon[], id: number | null, otro: string): string =>
    lista.find((i) => i.id === id)?.nombre ?? otro
  const grado = persona ? nombreDe(grados, gradoId, persona.grado) : ''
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
    setEntregado(null)
    setModelo('')
    setCodigoEquipo('')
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
            Se asignará el número del ticket de{' '}
            <b>{repartos.find((r) => r.id === repartoTicket)?.nombre}</b> para{' '}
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
          const reservado = await window.api.reservarNumeroTicket()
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
    modal.confirm({
      title: `¿Registrar el ticket N.º ${numeroTicket(numero)}?`,
      content: (
        <>
          <p>
            <b>Solicitante:</b> {grado} {persona.nombres}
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
            <b>Código del equipo:</b> {codigoEquipo.trim().toUpperCase() || 'Sin código'}
          </p>
          <p>
            <b>Equipo en TICs:</b> {equipoEnTics ? 'Sí (empieza el plazo de 7 días)' : 'No'}
          </p>
          {equipoEnTics && (
            <>
              <p>
                <b>Deja el equipo:</b> {entregado?.nombre} (cédula {entregado?.cedula})
              </p>
              <p>
                <b>Modelo del equipo:</b> {modelo.trim()}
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
                ? { entregadoPor: entregado.nombre, entregadoCedula: entregado.cedula, modelo }
                : null,
              codigoEquipo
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
            {/* Generar y Cancelar arriba y fijos al bajar (2026-11-26) */}
            <div className="acciones-fijas">
              <Button onClick={limpiar}>Cancelar</Button>
              <Button
                type="primary"
                disabled={
                  !persona || !telefonoCorrecto || !correoCorrecto || editando || !repartoTicket
                }
                loading={generando}
                onClick={generar}
              >
                Generar ticket
              </Button>
            </div>
            {pasos}
            <Form layout="vertical">
              <Form.Item label="Cédula del solicitante" required>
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
              <Form.Item label="Reparto">
                <Select
                  value={repartoId}
                  onChange={setRepartoId}
                  options={repartos.map((r) => ({ value: r.id, label: r.nombre }))}
                  showSearch
                  optionFilterProp="label"
                  disabled={!editando}
                />
              </Form.Item>
              {persona && (
                <Form.Item
                  label="N.º del ticket de"
                  required
                  extra={
                    repartoTicket
                      ? 'Es el reparto de esta PC, elegido al entrar. Cada reparto lleva su propia numeración.'
                      : 'Esta PC todavía no tiene reparto: elija en qué reparto está. Queda guardado para los próximos tickets.'
                  }
                >
                  {repartoTicket ? (
                    <Typography.Text strong>
                      {repartos.find((r) => r.id === repartoTicket)?.nombre}
                    </Typography.Text>
                  ) : (
                    <Select
                      value={repartoTicket}
                      onChange={(v: number) =>
                        void window.api
                          .guardarRepartoPc(v)
                          .then(setRepartoTicket)
                          .catch((err) => setError(limpiarError(err)))
                      }
                      options={repartos.map((r) => ({ value: r.id, label: r.nombre }))}
                      showSearch
                      optionFilterProp="label"
                      placeholder="¿En qué reparto está?"
                    />
                  )}
                </Form.Item>
              )}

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
                        <Button
                          type="link"
                          size="small"
                          style={{ padding: 0 }}
                          onClick={() => {
                            setSubseccionId(null)
                            setConSubseccion(false)
                          }}
                        >
                          Quitar subsección
                        </Button>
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
                <Form.Item
                  label={persona.telefono ? 'Teléfono' : 'Teléfono de contacto'}
                  required
                  validateStatus={telefono && !telefonoCorrecto ? 'error' : undefined}
                  help={
                    telefono && !telefonoCorrecto
                      ? 'Celular de 10 dígitos (09…) o fijo de 9 dígitos (02…)'
                      : persona.telefono
                        ? undefined
                        : 'No consta en el escalafón: es obligatorio registrarlo'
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
                </Form.Item>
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
                  <Button
                    type="link"
                    icon={<PlusOutlined />}
                    style={{ paddingInline: 0, marginTop: 4 }}
                    onClick={irAlPanel}
                  >
                    Asignar, registrar o corregir equipos (Panel de equipos)
                  </Button>
                </Form.Item>
              )}

              {persona && (
                <Form.Item>
                  {editando ? (
                    <Space>
                      <Button
                        type="primary"
                        icon={<SaveOutlined />}
                        loading={guardando}
                        disabled={!telefonoCorrecto || !correoCorrecto}
                        onClick={actualizarDatos}
                      >
                        Actualizar datos
                      </Button>
                      <Button onClick={cancelarEdicion}>Cancelar</Button>
                    </Space>
                  ) : (
                    <Button icon={<EditOutlined />} onClick={() => setEditando(true)}>
                      Modificar datos
                    </Button>
                  )}
                </Form.Item>
              )}

              {error && <Alert type="error" showIcon title={error} />}
            </Form>
          </Card>
          {/* Panel deslizable con los equipos: se abre solo si tiene equipos, o con el boton */}
          {persona && (
            <EquiposAsignados
              key={persona.cedula}
              abierto={verEquipos}
              alCerrar={() => setVerEquipos(false)}
              nombre={`${grado} ${persona.nombres}`}
              reparto={reparto}
              equipos={equiposPersona}
              eleccion={eleccion}
              alElegir={elegirDesdeAsignados}
              alIrAlPanel={irAlPanel}
            />
          )}
        </>
      )}

      {/* Paso 2: el numero del ticket se ve desde el principio. Ya no hay marcha atras. */}
      {paso === 1 && persona && numero !== null && (
        <div className="registro-ticket-documento">
          <div className="registro-ticket-pasos">{pasos}</div>
          {/* Arriba y fijo al bajar (2026-11-26): se ve siempre, sin buscarlo al final de la hoja */}
          <div className="acciones-fijas">
            <Button
              type="primary"
              disabled={
                !descripcion.trim() ||
                faltaRespuestaEquipo ||
                (equipoEnTics && !datosEquipoCompletos)
              }
              onClick={confirmar}
            >
              Registrar ticket
            </Button>
          </div>
          <article className="registro-ticket-hoja" aria-label="Hoja de registro del ticket">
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
            <p className="registro-ticket-indicacion">Complete los espacios celestes de la hoja.</p>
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
              <h3>2. DATOS DEL TÉCNICO ASIGNADO</h3>
              <div className="registro-ticket-pendiente">Pendiente de asignación en Atención.</div>
              <h3>3. DETALLES DEL EQUIPO AFECTADO</h3>
              <section className="registro-ticket-cuadro" aria-label="Equipo afectado">
                {/* El equipo del problema segun el inventario (Control de equipos): sus equipos
                asignados (con uno se elige solo), otro equipo del inventario o ninguno */}
                <Form.Item
                  label="Equipo del problema"
                  extra={
                    equipo && !equipo.codigo
                      ? 'Este equipo no tiene código del bien en el inventario: si lo ve en el CPU, escríbalo abajo.'
                      : equiposPersona.length === 0 && eleccion === ''
                        ? 'No tiene un equipo asignado en el inventario. Si el problema es de un equipo, elija "Otro equipo ya registrado" y búsquelo.'
                        : undefined
                  }
                >
                  <Select
                    variant="borderless"
                    placeholder="¿Con cuál equipo es el problema?"
                    value={eleccion || undefined}
                    onChange={elegirEquipo}
                    style={{ width: '100%', marginBottom: 8 }}
                    options={[
                      ...equiposPersona.map((e) => ({
                        value: `p${e.id}`,
                        label: `Su equipo: ${etiquetaEquipo(e, false)}`
                      })),
                      { value: 'otro', label: 'Otro equipo ya registrado: buscarlo' },
                      // No es de un equipo: el tipo se elige directo (todos dejan el codigo vacio)
                      { value: 'ninguno:red', label: 'Red o internet' },
                      { value: 'ninguno:impresora', label: 'Impresora compartida' },
                      { value: 'ninguno:otro', label: 'Otro servicio (no es un equipo)' }
                    ]}
                  />
                  {eleccion === 'otro' && (
                    <Select
                      variant="borderless"
                      showSearch
                      filterOption={false}
                      onSearch={buscarOtroEquipo}
                      onChange={elegirEncontrado}
                      value={equipo?.id}
                      loading={buscandoEquipo}
                      placeholder="Escriba el código, la serie, la IP, el nombre del equipo o del responsable"
                      notFoundContent={
                        buscandoEquipo ? 'Buscando…' : 'Escriba al menos 2 letras o cifras'
                      }
                      style={{ width: '100%', marginBottom: 8 }}
                      options={encontrados.map((e) => ({
                        value: e.id,
                        label: etiquetaEquipo(e, true)
                      }))}
                    />
                  )}
                  {/* Si el equipo no esta en el inventario o hay que corregirlo, se hace en el Panel de
                  equipos (2026-11-30); al volver, la lista de sus equipos se actualiza sola */}
                  <Button
                    type="link"
                    icon={<PlusOutlined />}
                    style={{ paddingInline: 0, marginBottom: 8 }}
                    onClick={irAlPanel}
                  >
                    ¿No está registrado? Regístrelo en el Panel de equipos
                  </Button>
                  {equipo && (
                    <DatosDeLaHoja
                      datos={[
                        [
                          'Tipo',
                          [equipo.tipo, equipo.propiedad === 'PERSONAL' ? 'PERSONAL' : null]
                            .filter(Boolean)
                            .join(' · ')
                        ],
                        ['Código del bien', equipo.codigo ?? ''],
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
                </Form.Item>

                {/* Si el problema no es de un equipo (red, cableado...), no hay codigo ni equipo que
                dejar en TICs: estos campos no se muestran */}
                {!eleccion.startsWith('ninguno') && (
                  <>
                    {/* El lector de codigo de barras escribe aqui como un teclado */}
                    {eleccion !== 'nuevo' && (
                      <Form.Item
                        label="Código del equipo"
                        extra="El código del sticker pegado al CPU. Puede escanearlo. Déjelo vacío si el problema no es de un equipo (red, cableado) o escriba S/N si no tiene sticker."
                      >
                        <Input
                          value={codigoEquipo}
                          onChange={(e) => setCodigoEquipo(e.target.value.toUpperCase())}
                          maxLength={30}
                          allowClear
                          autoComplete="off"
                          placeholder="Ej.: FAE-CPU-0123"
                          style={{ fontFamily: 'Consolas, "Courier New", monospace' }}
                        />
                        <AvisoCodigo
                          codigo={codigoEquipo}
                          codigoElegido={equipo ? (equipo.codigo ?? equipo.codigoTic) : null}
                        />
                      </Form.Item>
                    )}

                    {/* Si deja el equipo, el plazo empieza aqui: el tecnico no tiene que marcar nada */}
                    <Form.Item
                      label="¿La persona deja el equipo en TICs?"
                      required={!sinRecibirEquipos}
                      extra={
                        sinRecibirEquipos
                          ? `En los últimos ${recepcion?.dias} días del año no se reciben equipos: su plazo pasaría al año siguiente. Registre el ticket sin dejar el equipo.`
                          : equipoEnTics
                            ? 'Desde ahora corren 7 días para solucionarlo. Si no, el sistema avisa que hay que devolver el equipo.'
                            : faltaRespuestaEquipo
                              ? 'Responda para poder registrar el ticket.'
                              : undefined
                      }
                    >
                      <div
                        className={`pregunta-equipo${faltaRespuestaEquipo ? ' sin-responder' : ''}`}
                      >
                        <Radio.Group
                          disabled={sinRecibirEquipos}
                          value={respondioEquipo ? equipoEnTics && !sinRecibirEquipos : undefined}
                          onChange={(e) => {
                            const deja = e.target.value === true
                            setRespondioEquipo(true)
                            setEquipoEnTics(deja)
                            if (!deja) setEntregado(null)
                            // El modelo, del equipo del inventario si se sabe
                            if (deja && !modelo.trim() && equipo) {
                              setModelo([equipo.marca, equipo.modelo].filter(Boolean).join(' '))
                            }
                          }}
                          options={[
                            { value: true, label: 'Sí, deja el equipo' },
                            { value: false, label: 'No, se lo lleva' }
                          ]}
                        />
                      </div>
                    </Form.Item>

                    {/* Datos del equipo: se despliegan aqui mismo al marcar la casilla, sin ventana aparte */}
                    {equipoEnTics && (
                      <div className="registro-ticket-entrega">
                        <Form.Item
                          label="¿Quién deja el equipo?"
                          required
                          extra="Casi siempre es el mismo solicitante. Si lo trae otra persona, escriba su cédula."
                        >
                          {/* Empieza con la cedula del solicitante: casi siempre lo deja el mismo */}
                          <CampoPersonaEquipo
                            key={persona.cedula}
                            inicial={{ cedula: persona.cedula, nombre: '' }}
                            solicitante={{
                              cedula: persona.cedula,
                              nombre: `${grado} ${persona.nombres}`
                            }}
                            onChange={setEntregado}
                          />
                        </Form.Item>
                        <Form.Item label="Modelo del equipo" required>
                          <Input
                            value={modelo}
                            onChange={(e) => setModelo(e.target.value)}
                            maxLength={120}
                            placeholder="Ej.: HP ProDesk 400 G6"
                          />
                        </Form.Item>
                      </div>
                    )}
                  </>
                )}
              </section>
              <h3>4. DESCRIPCIÓN DEL PROBLEMA (REPORTE DEL USUARIO)</h3>
              <section className="registro-ticket-cuadro" aria-label="Descripción del problema">
                <Form.Item label="Falla reportada" required>
                  <Input.TextArea
                    value={descripcion}
                    onChange={(e) => setDescripcion(e.target.value)}
                    autoSize={{ minRows: 4 }}
                    placeholder="Describa qué ocurre con el equipo o servicio"
                  />
                </Form.Item>
              </section>
              {error && <Alert type="error" showIcon title={error} />}
            </Form>
          </article>
        </div>
      )}
    </>
  )
}

export default NuevoTicket
