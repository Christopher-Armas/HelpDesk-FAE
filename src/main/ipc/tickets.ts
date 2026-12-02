import { hostname } from 'os'
import { revisarCedula } from '../../shared/cedula'
import { telefonoValido } from '../../shared/telefono'
import { guardarTicket, listarCategorias, recibeEquipos, reservarNumero } from '../datos/tickets'
import type {
  Categoria,
  DatosEquipo,
  GradoPrioridad,
  NivelPrioridad,
  NumeroReservado,
  PrioridadTicket,
  TicketRegistrado
} from '../../shared/tipos'
import { cambiarPrioridadGrado, prioridadesDeGrados } from '../datos/prioridad'
import { exigirAdministrador, obtenerSesion } from '../sesion'
import { manejar } from '../ipcSeguro'
import { pool } from '../db'
import { personaEquipo } from './personaEquipo'
import { equiposDePersona } from '../datos/equipos'
import { normalizarCodigo } from '../../shared/inventario'

export function registrarIpcTickets(): void {
  manejar('categorias:listar', (): Promise<Categoria[]> => listarCategorias())
  // Si hoy se reciben equipos o ya son los ultimos dias del ano (031)
  manejar('tickets:recibeEquipos', () => recibeEquipos())

  // "Generar ticket": aparta el numero para mostrarlo desde el principio
  // El N.º sale del contador del reparto de la persona segun el escalafon (063, decision de
  // Christopher del 2026-11-30: sin elegirlo a mano, para evitar errores). Lo busca aqui en la base,
  // no lo manda la pantalla. Si la persona cambio de reparto, se corrige antes con "Actualizar datos".
  manejar('tickets:reservar', async (_e, cedula: unknown): Promise<NumeroReservado> => {
    const ci = String(cedula ?? '').trim()
    const { rows } = await pool.query<{ reparto_id: number }>(
      'SELECT reparto_id FROM personal WHERE cedula = $1 AND vigente',
      [ci]
    )
    if (!rows[0]) throw new Error('La persona no consta vigente en el escalafón.')
    return reservarNumero(hostname(), rows[0].reparto_id)
  })

  // Los datos se vuelven a validar aqui: no se confia solo en la pantalla
  manejar(
    'tickets:registrar',
    async (
      _evento,
      numero: unknown,
      cedula: unknown,
      telefono: unknown,
      descripcion: unknown,
      equipo: unknown,
      codigo: unknown,
      prioridad?: unknown
    ): Promise<TicketRegistrado> => {
      const sesion = obtenerSesion()
      const numeroTicket = Number(numero)
      const textoCedula = String(cedula ?? '').trim()
      const textoTelefono = String(telefono ?? '').trim()
      const texto = String(descripcion ?? '').trim()
      // Equipo en TICs: quien lo deja (con su cedula, 025) y el modelo son obligatorios
      let datosEquipo: DatosEquipo | null = null
      if (equipo) {
        const e = equipo as Partial<DatosEquipo>
        const deja = personaEquipo(e.entregadoPor, e.entregadoCedula, 'quién deja el equipo')
        datosEquipo = {
          entregadoPor: deja.nombre,
          entregadoCedula: deja.cedula,
          modelo: String(e.modelo ?? '').trim()
        }
        if (!datosEquipo.modelo) throw new Error('Escriba el modelo del equipo.')
      }

      if (!Number.isInteger(numeroTicket) || numeroTicket <= 0) {
        throw new Error('Falta el número del ticket: presione "Generar ticket".')
      }
      const resultado = revisarCedula(textoCedula)
      if (!resultado.valida) throw new Error(resultado.motivo)
      if (!telefonoValido(textoTelefono)) throw new Error('El teléfono no es válido.')
      if (!texto) throw new Error('La descripción no puede estar vacía.')
      const textoCodigo = normalizarCodigo(String(codigo ?? ''))
      if (textoCodigo.length > 30)
        throw new Error('El código del equipo tiene más de 30 caracteres.')

      if (datosEquipo && !textoCodigo) {
        throw new Error('Elija el equipo asignado a la persona antes de registrar su recepción.')
      }
      // Se consulta la asignacion vigente al registrar, porque pudo cambiar desde que se abrio
      // el formulario. La cedula del entregante nunca sustituye a la de la persona afectada.
      if (textoCodigo) {
        const asignados = await equiposDePersona(textoCedula)
        if (!asignados.some((e) => e.codigoTic === textoCodigo || e.codigo === textoCodigo)) {
          throw new Error(
            'El equipo no está asignado a la persona del ticket. Revise la ficha en el Panel de equipos y vuelva a elegirlo.'
          )
        }
      }
      if (obtenerSesion() !== sesion) throw new Error('La sesión cambió. Vuelva a ingresar.')

      return guardarTicket(
        numeroTicket,
        textoCedula,
        textoTelefono,
        texto,
        hostname(),
        datosEquipo,
        textoCodigo || null,
        leerPrioridad(prioridad)
      )
    }
  )

  // Prioridad de cada grado (067): Altas la usa para sugerir la del solicitante
  manejar('grados:prioridades', (): Promise<GradoPrioridad[]> => prioridadesDeGrados())
  // Administracion: cambiar la prioridad de un grado
  manejar('grados:cambiar-prioridad', async (_e, id: unknown, nivel: unknown): Promise<void> => {
    exigirAdministrador()
    const grado = Number(id)
    if (!Number.isInteger(grado) || grado <= 0) throw new Error('Elija un grado.')
    const elegido = leerPrioridad({ nivel, casoPrioritario: false })
    if (!elegido) throw new Error('Elija la prioridad.')
    await cambiarPrioridadGrado(grado, elegido.nivel)
  })
}

// Prioridad recibida de la pantalla: null si no vino (la base usa la del grado)
export function leerPrioridad(valor: unknown): PrioridadTicket | null {
  if (valor == null) return null
  const v = valor as Partial<PrioridadTicket>
  const nivel = Number(v.nivel)
  if (![1, 2, 3, 4].includes(nivel)) throw new Error('La prioridad no es válida.')
  return { nivel: nivel as NivelPrioridad, casoPrioritario: v.casoPrioritario === true }
}
