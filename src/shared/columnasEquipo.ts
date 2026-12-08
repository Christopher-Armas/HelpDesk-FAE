import type { Equipo } from './tipos'
import { usuarioDeEquipo } from './inventario'

// Las columnas que puede llevar el Reporte de equipos (para elegir,
// por ejemplo, la directoria y los equipos con solo la RAM, solo el disco, solo el procesador o los
// 3). Las usan la pantalla (vista previa) y el proceso principal (Excel y PDF), asi no se desfasan.
// resumen: si en la hoja Resumen del Excel se cuentan los equipos por esta columna.

export type ClaveColumna =
  | 'codigoTic'
  | 'codigo'
  | 'serial'
  | 'tipo'
  | 'propiedad'
  | 'marcaModelo'
  | 'nombre'
  | 'procesador'
  | 'memoria'
  | 'almacenamiento'
  | 'sistema'
  | 'ip'
  | 'mac'
  | 'conexion'
  | 'directorioActivo'
  | 'custodio'
  | 'cedula'
  | 'usuario'
  | 'tag'
  | 'correo'
  | 'reparto'
  | 'directoria'
  | 'seccion'
  | 'situacion'

export interface ColumnaEquipo {
  clave: ClaveColumna
  titulo: string
  grupo: 'Identificación' | 'Características' | 'Red' | 'Quién lo tiene' | 'Dónde está'
  // Ancho en Excel (caracteres)
  ancho: number
  resumen: boolean
  valor: (e: Equipo) => string
}

const o = (t: string | null | undefined): string => t ?? ''

export const COLUMNAS_EQUIPO: ColumnaEquipo[] = [
  {
    clave: 'codigoTic',
    titulo: 'Código TIC',
    grupo: 'Identificación',
    ancho: 12,
    resumen: false,
    valor: (e) => e.codigoTic
  },
  {
    clave: 'codigo',
    titulo: 'Código del bien',
    grupo: 'Identificación',
    ancho: 18,
    resumen: false,
    valor: (e) => o(e.codigo)
  },
  {
    clave: 'serial',
    titulo: 'Serie',
    grupo: 'Identificación',
    ancho: 16,
    resumen: false,
    valor: (e) => o(e.serial)
  },
  {
    clave: 'tipo',
    titulo: 'Tipo',
    grupo: 'Identificación',
    ancho: 13,
    resumen: true,
    valor: (e) => o(e.tipo)
  },
  {
    clave: 'propiedad',
    titulo: 'Propiedad',
    grupo: 'Identificación',
    ancho: 14,
    resumen: true,
    valor: (e) => e.propiedad
  },
  {
    clave: 'marcaModelo',
    titulo: 'Marca y modelo',
    grupo: 'Identificación',
    ancho: 22,
    resumen: false,
    valor: (e) => [e.marca, e.modelo].filter(Boolean).join(' ')
  },
  {
    clave: 'nombre',
    titulo: 'Dispositivo',
    grupo: 'Identificación',
    ancho: 18,
    resumen: false,
    valor: (e) => o(e.nombre)
  },
  {
    clave: 'procesador',
    titulo: 'Procesador',
    grupo: 'Características',
    ancho: 26,
    resumen: true,
    valor: (e) => o(e.procesador)
  },
  {
    clave: 'memoria',
    titulo: 'RAM',
    grupo: 'Características',
    ancho: 8,
    resumen: true,
    valor: (e) => o(e.memoria)
  },
  {
    clave: 'almacenamiento',
    titulo: 'Disco',
    grupo: 'Características',
    ancho: 13,
    resumen: true,
    valor: (e) => o(e.almacenamiento)
  },
  {
    clave: 'sistema',
    titulo: 'Sistema operativo',
    grupo: 'Características',
    ancho: 22,
    resumen: true,
    valor: (e) => o(e.sistema)
  },
  { clave: 'ip', titulo: 'IP', grupo: 'Red', ancho: 14, resumen: false, valor: (e) => o(e.ip) },
  { clave: 'mac', titulo: 'MAC', grupo: 'Red', ancho: 18, resumen: false, valor: (e) => o(e.mac) },
  {
    clave: 'conexion',
    titulo: 'Conexión',
    grupo: 'Red',
    ancho: 10,
    resumen: true,
    valor: (e) => o(e.conexion)
  },
  {
    clave: 'directorioActivo',
    titulo: 'Dominio',
    grupo: 'Red',
    ancho: 13,
    resumen: true,
    valor: (e) => o(e.directorioActivo)
  },
  {
    clave: 'custodio',
    titulo: 'Custodio',
    grupo: 'Quién lo tiene',
    ancho: 34,
    resumen: false,
    valor: (e) => o(e.custodio)
  },
  {
    clave: 'cedula',
    titulo: 'Cédula del custodio',
    grupo: 'Quién lo tiene',
    ancho: 14,
    resumen: false,
    valor: (e) => o(e.responsableCedula)
  },
  {
    clave: 'usuario',
    titulo: 'Usuario',
    grupo: 'Quién lo tiene',
    ancho: 14,
    resumen: false,
    // Sin usuario de Windows, el custodio (usuarioDeEquipo)
    valor: (e) => o(usuarioDeEquipo(e))
  },
  {
    clave: 'tag',
    titulo: 'TAG (OCS)',
    grupo: 'Quién lo tiene',
    ancho: 13,
    resumen: false,
    valor: (e) => o(e.tag)
  },
  {
    clave: 'correo',
    titulo: 'Correo institucional',
    grupo: 'Quién lo tiene',
    ancho: 26,
    resumen: false,
    valor: (e) => o(e.correo)
  },
  {
    clave: 'reparto',
    titulo: 'Reparto',
    grupo: 'Dónde está',
    ancho: 10,
    resumen: true,
    valor: (e) => e.reparto
  },
  {
    clave: 'directoria',
    titulo: 'Directoría',
    grupo: 'Dónde está',
    ancho: 12,
    resumen: true,
    valor: (e) => o(e.directoria)
  },
  {
    clave: 'seccion',
    titulo: 'Sección',
    grupo: 'Dónde está',
    ancho: 12,
    resumen: false,
    valor: (e) => o(e.seccion)
  },
  {
    clave: 'situacion',
    titulo: 'Situación',
    grupo: 'Dónde está',
    ancho: 14,
    resumen: true,
    valor: (e) => e.situacion
  }
]

export const TODAS_LAS_COLUMNAS: ClaveColumna[] = COLUMNAS_EQUIPO.map((c) => c.clave)

// Las columnas elegidas, en el orden de COLUMNAS_EQUIPO; lo que no es una columna se ignora. Si no
// queda ninguna, van todas.
export function columnasElegidas(claves: readonly string[]): ColumnaEquipo[] {
  const elegidas = COLUMNAS_EQUIPO.filter((c) => claves.includes(c.clave))
  return elegidas.length ? elegidas : COLUMNAS_EQUIPO
}

// Atajos de la pantalla
export const ATAJOS_COLUMNAS: { nombre: string; claves: ClaveColumna[] }[] = [
  { nombre: 'Todas', claves: TODAS_LAS_COLUMNAS },
  {
    nombre: 'Básico',
    claves: ['codigoTic', 'codigo', 'tipo', 'custodio', 'directoria', 'situacion']
  },
  {
    nombre: 'Solo hardware',
    claves: ['codigoTic', 'directoria', 'custodio', 'procesador', 'memoria', 'almacenamiento']
  }
]
