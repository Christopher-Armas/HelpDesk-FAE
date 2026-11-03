import { hostname } from 'os'
import { palabrasDeBusqueda } from '../../shared/busquedaNombre'
import { revisarCedula } from '../../shared/cedula'
import { telefonoValido } from '../../shared/telefono'
import { correoValido, normalizarCorreo } from '../../shared/correo'
import {
  actualizarPersona,
  agregarDirectoria,
  agregarSeccion,
  agregarSubseccion,
  buscarPersonaPorCedula,
  buscarPersonasPorNombre,
  guardarCorreo,
  listarDirectorias,
  listarGrados,
  listarRepartos,
  listarSecciones,
  listarSubsecciones
} from '../datos/personal'
import type {
  DatosPersona,
  ItemEscalafon,
  Persona,
  PersonaEncontrada,
  Seccion,
  Subseccion
} from '../../shared/tipos'
import { manejar } from '../ipcSeguro'
import { exigirAdministrador, exigirSesion } from '../sesion'

// Los datos se vuelven a validar aquí: no se confía solo en la pantalla
function entero(valor: unknown, que: string): number {
  const n = Number(valor)
  if (!Number.isInteger(n) || n <= 0) throw new Error(`Falta ${que}.`)
  return n
}

const enteroOpcional = (valor: unknown, que: string): number | null =>
  valor == null ? null : entero(valor, que)

function texto(valor: unknown, que: string): string {
  const t = String(valor ?? '').trim()
  if (!t) throw new Error(`Escriba ${que}.`)
  return t
}

export function registrarIpcPersonal(): void {
  manejar('personal:buscar', async (_evento, cedula: unknown): Promise<Persona | null> => {
    const textoCedula = String(cedula ?? '').trim()
    const resultado = revisarCedula(textoCedula)
    if (!resultado.valida) throw new Error(resultado.motivo)
    return buscarPersonaPorCedula(textoCedula)
  })
  // Buscar por nombre: al menos nombre y apellido (2 palabras de 2 letras o más), así no se puede
  // recorrer todo el escalafón con una sola letra. Sin tildes y en MAYÚSCULAS, como en la base.
  manejar(
    'personal:buscarNombre',
    async (_evento, nombre: unknown): Promise<PersonaEncontrada[]> => {
      const palabras = palabrasDeBusqueda(String(nombre ?? ''))
      if (palabras.length < 2) throw new Error('Escriba al menos un nombre y un apellido.')
      return buscarPersonasPorNombre(palabras)
    }
  )
  manejar('grados:listar', (): Promise<ItemEscalafon[]> => listarGrados())
  manejar('repartos:listar', (): Promise<ItemEscalafon[]> => listarRepartos())

  // Directorías y secciones (migración 015). La lista ya viene cargada (024): agregar una nueva
  // queda solo para el administrador, así no se crean nombres mal escritos (2026-10-31)
  manejar('directorias:listar', (): Promise<ItemEscalafon[]> => listarDirectorias())
  manejar('secciones:listar', (): Promise<Seccion[]> => listarSecciones())
  manejar('directorias:agregar', (_e, nombre: unknown): Promise<number> => {
    exigirAdministrador()
    return agregarDirectoria(texto(nombre, 'la directoría'))
  })
  manejar('secciones:agregar', (_e, directoriaId: unknown, nombre: unknown): Promise<number> => {
    exigirAdministrador()
    return agregarSeccion(entero(directoriaId, 'la directoría'), texto(nombre, 'la sección'))
  })
  // Subsecciones (migración 020)
  manejar('subsecciones:listar', (): Promise<Subseccion[]> => listarSubsecciones())
  manejar('subsecciones:agregar', (_e, seccionId: unknown, nombre: unknown): Promise<number> => {
    exigirAdministrador()
    return agregarSubseccion(entero(seccionId, 'la sección'), texto(nombre, 'la subsección'))
  })

  // Correo institucional de la persona (027): vacío lo quita. Lo revisa aquí y en la base.
  manejar('personal:correo', (_e, cedula: unknown, correo: unknown): Promise<boolean> => {
    exigirSesion()
    const textoCedula = String(cedula ?? '').trim()
    const resultado = revisarCedula(textoCedula)
    if (!resultado.valida) throw new Error(resultado.motivo)
    const texto = normalizarCorreo(String(correo ?? ''))
    if (texto && !correoValido(texto))
      throw new Error('El correo no tiene la forma nombre@dominio.')
    return guardarCorreo(textoCedula, texto, hostname())
  })

  manejar(
    'personal:actualizar',
    async (_evento, cedula: unknown, datos: DatosPersona): Promise<number> => {
      const textoCedula = String(cedula ?? '').trim()
      const resultado = revisarCedula(textoCedula)
      if (!resultado.valida) throw new Error(resultado.motivo)
      const telefono = String(datos?.telefono ?? '').trim()
      if (!telefonoValido(telefono)) throw new Error('El teléfono no es válido.')
      const directoriaId = enteroOpcional(datos?.directoriaId, 'la directoría')
      const seccionId = enteroOpcional(datos?.seccionId, 'la sección')
      if (seccionId !== null && directoriaId === null) throw new Error('Falta la directoría.')
      const subseccionId = enteroOpcional(datos?.subseccionId, 'la subsección')
      if (subseccionId !== null && seccionId === null) throw new Error('Falta la sección.')

      return actualizarPersona(
        textoCedula,
        {
          gradoId: entero(datos?.gradoId, 'el grado'),
          repartoId: entero(datos?.repartoId, 'el reparto'),
          telefono,
          directoriaId,
          seccionId,
          subseccionId
        },
        hostname()
      )
    }
  )
}
