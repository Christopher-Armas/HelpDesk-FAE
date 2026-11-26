import { pool } from '../db'
import { telefonoValido } from '../../shared/telefono'
import {
  MAX_ENCONTRADOS,
  type DatosPersona,
  type ItemEscalafon,
  type Persona,
  type PersonaEncontrada,
  type Seccion,
  type Subseccion
} from '../../shared/tipos'

// Busca a una persona del escalafon por su cedula. Devuelve null si no consta. Tambien devuelve a
// los que ya no estan vigentes (vigente = false), para consultar sus tickets.
// Un telefono con formato invalido se devuelve como null, para que el registro lo pida.
export async function buscarPersonaPorCedula(cedula: string): Promise<Persona | null> {
  const { rows } = await pool.query<Persona>(
    `SELECT p.cedula, p.nombres, p.grado_id AS "gradoId", g.nombre AS grado,
            p.reparto_id AS "repartoId", r.nombre AS reparto, p.telefono,
            p.directoria_id AS "directoriaId", d.nombre AS directoria,
            p.seccion_id AS "seccionId", s.nombre AS seccion,
            p.subseccion_id AS "subseccionId", ss.nombre AS subseccion, p.vigente, p.correo
     FROM personal p
     JOIN grados g ON g.id = p.grado_id
     JOIN repartos r ON r.id = p.reparto_id
     LEFT JOIN directorias d ON d.id = p.directoria_id
     LEFT JOIN secciones s ON s.id = p.seccion_id
     LEFT JOIN subsecciones ss ON ss.id = p.subseccion_id
     WHERE p.cedula = $1`,
    [cedula]
  )
  const persona = rows[0]
  if (!persona) return null
  if (persona.telefono && !telefonoValido(persona.telefono)) persona.telefono = null
  return persona
}

// Busca por nombre a quien no sabe la cedula: por ejemplo, quien
// trae el equipo de otra persona. Cada palabra tiene que estar al inicio de alguna palabra de los
// nombres, en cualquier orden y sin importar tildes ("juan perez" encuentra a "PEREZ LOPEZ JUAN").
// Las palabras llegan ya revisadas (solo letras): ver ipc/personal.ts.
// Trae MAX_ENCONTRADOS + 1 para saber si hay mas de los que se muestran.
export async function buscarPersonasPorNombre(palabras: string[]): Promise<PersonaEncontrada[]> {
  const condiciones = palabras.map(
    (_, i) => `translate(p.nombres, 'ÁÉÍÓÚÜ', 'AEIOUU') ~ ('(^| )' || $${i + 1})`
  )
  const { rows } = await pool.query<PersonaEncontrada>(
    `SELECT p.cedula, p.nombres, g.nombre AS grado, r.nombre AS reparto, p.vigente
     FROM personal p
     JOIN grados g ON g.id = p.grado_id
     JOIN repartos r ON r.id = p.reparto_id
     WHERE ${condiciones.join(' AND ')}
     ORDER BY p.vigente DESC, p.nombres
     LIMIT ${MAX_ENCONTRADOS + 1}`,
    palabras
  )
  return rows
}

// "Actualizar datos" en Altas: cambia el grado, el reparto, el telefono, la directoria y la seccion
// en el escalafon, y la base anota cada cambio en personal_historial (migraciones 009 y 015).
// Devuelve cuantos datos cambiaron.
// Guarda el correo de una persona con guardar_correo (045): valida el formato y lo anota en su
// historial. Vacio lo quita. Devuelve si cambio.
export async function guardarCorreo(cedula: string, correo: string, pc: string): Promise<boolean> {
  const { rows } = await pool.query<{ cambio: boolean }>(
    'SELECT guardar_correo($1, $2, $3) AS cambio',
    [cedula, correo, pc]
  )
  return rows[0].cambio
}

export async function actualizarPersona(
  cedula: string,
  datos: DatosPersona,
  pc: string
): Promise<number> {
  const { rows } = await pool.query<{ n: number }>(
    'SELECT actualizar_personal($1, $2, $3, $4, $5, NULL, $6, $7, $8) AS n',
    [
      cedula,
      datos.gradoId,
      datos.repartoId,
      datos.telefono,
      pc,
      datos.directoriaId,
      datos.seccionId,
      datos.subseccionId
    ]
  )
  return rows[0].n
}

// Listas para corregir el grado o el reparto en Altas (migracion 009)
export async function listarGrados(): Promise<ItemEscalafon[]> {
  const { rows } = await pool.query<ItemEscalafon>('SELECT id, nombre FROM grados ORDER BY nombre')
  return rows
}

export async function listarRepartos(): Promise<ItemEscalafon[]> {
  const { rows } = await pool.query<ItemEscalafon>(
    'SELECT id, nombre FROM repartos ORDER BY nombre'
  )
  return rows
}

// Directorias y secciones (migracion 015). Solo el administrador agrega nuevas, desde Altas.
export async function listarDirectorias(): Promise<ItemEscalafon[]> {
  const { rows } = await pool.query<ItemEscalafon>(
    'SELECT id, nombre FROM directorias ORDER BY nombre'
  )
  return rows
}

export async function listarSecciones(): Promise<Seccion[]> {
  const { rows } = await pool.query<Seccion>(
    'SELECT id, nombre, directoria_id AS "directoriaId" FROM secciones ORDER BY nombre'
  )
  return rows
}

// La base lo deja en MAYUSCULAS, rechaza numeros y no repite uno que ya existe. Devuelve el id.
export async function agregarDirectoria(nombre: string): Promise<number> {
  const { rows } = await pool.query<{ id: number }>('SELECT agregar_directoria($1) AS id', [nombre])
  return rows[0].id
}

// Subsecciones (migracion 020)
export async function listarSubsecciones(): Promise<Subseccion[]> {
  const { rows } = await pool.query<Subseccion>(
    'SELECT id, nombre, seccion_id AS "seccionId" FROM subsecciones ORDER BY nombre'
  )
  return rows
}

export async function agregarSubseccion(seccionId: number, nombre: string): Promise<number> {
  const { rows } = await pool.query<{ id: number }>('SELECT agregar_subseccion($1, $2) AS id', [
    seccionId,
    nombre
  ])
  return rows[0].id
}

export async function agregarSeccion(directoriaId: number, nombre: string): Promise<number> {
  const { rows } = await pool.query<{ id: number }>('SELECT agregar_seccion($1, $2) AS id', [
    directoriaId,
    nombre
  ])
  return rows[0].id
}
