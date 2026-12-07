import { describe, expect, it } from 'vitest'
import { armarRevision, problemaProgramar, type DatosRevision } from './revisionRespaldo'

// Una PC servidor con todo en orden (lo que devolvio revisar.ps1 en la PC de la oficina)
const bien: DatosRevision = {
  lenguaje: 'FullLanguage',
  politica: 'Undefined',
  ventanas: true,
  config: 'ok',
  pgpass: true,
  bin: 'C:\\Program Files\\PostgreSQL\\18\\bin',
  servicio: 'corriendo',
  conexion: 'ok',
  carpeta: 'D:\\Respaldos_HelpDesk',
  carpetaEscribible: true,
  libreMB: 474184,
  ultimo: 'HelpDesk_2026-11-18_0946.backup.cifrado',
  ultimoHoras: 0.1,
  frase: 'ok',
  tarea: true,
  usb: 1,
  permisos: true
}
const sinFaltas = { scriptsFaltan: [] }

describe('revisión de la PC para backup y restauración', () => {
  it('con todo en orden no bloquea nada', () => {
    const r = armarRevision(bien, sinFaltas)
    expect(r.bloqueado).toEqual({})
    expect(r.puntos.every((x) => x.estado === 'ok')).toBe(true)
  })

  it('sin PowerShell bloquea las dos partes', () => {
    const r = armarRevision(null, { scriptsFaltan: [], fallaPowerShell: 'spawn ENOENT' })
    expect(r.bloqueado.backup).toMatch(/PowerShell/)
    expect(r.bloqueado.restaurar).toMatch(/PowerShell/)
  })

  it('si faltan archivos del programa, pide reinstalar', () => {
    const r = armarRevision(bien, { scriptsFaltan: ['revisar.ps1'] })
    expect(r.bloqueado.backup).toMatch(/instalar/)
  })

  it('sin la frase guardada no deja sacar el backup, pero sí restaurar', () => {
    const r = armarRevision({ ...bien, frase: 'falta' }, sinFaltas)
    expect(r.bloqueado.backup).toMatch(/Frase de los respaldos/)
    expect(r.bloqueado.restaurar).toBeUndefined()
  })

  it('sin la clave de PostgreSQL guardada dice cómo guardarla', () => {
    const r = armarRevision({ ...bien, conexion: 'error', pgpass: false }, sinFaltas)
    expect(r.bloqueado.restaurar).toMatch(/clave de PostgreSQL.*Manual técnico/)
  })

  it('sin USB ni respaldo reciente solo avisa', () => {
    const r = armarRevision({ ...bien, usb: 0, ultimoHoras: 80 }, sinFaltas)
    expect(r.bloqueado).toEqual({})
    expect(r.puntos.find((x) => x.clave === 'ultimo')?.detalle).toMatch(/hace 3 días/)
    expect(r.puntos.find((x) => x.clave === 'usb')?.estado).toBe('aviso')
  })

  it('sin la tarea ofrece programarla, sin bloquear nada', () => {
    const r = armarRevision({ ...bien, tarea: false }, sinFaltas)
    const tarea = r.puntos.find((x) => x.clave === 'tarea')
    expect(tarea?.estado).toBe('aviso')
    expect(tarea?.sePuedeProgramar).toBe(true)
    expect(tarea?.arreglo).toMatch(/Programar ahora/)
    expect(r.bloqueado).toEqual({})
  })

  it('sin la tarea ni la frase, primero pide la frase', () => {
    for (const frase of ['falta', 'ilegible'] as const) {
      const r = armarRevision({ ...bien, tarea: false, frase }, sinFaltas)
      const tarea = r.puntos.find((x) => x.clave === 'tarea')
      expect(tarea?.sePuedeProgramar).toBe(false)
      expect(tarea?.arreglo).toMatch(/al poner la frase/)
    }
  })

  it('con la tarea ya programada no ofrece el botón', () => {
    const r = armarRevision(bien, sinFaltas)
    expect(r.puntos.find((x) => x.clave === 'tarea')?.sePuedeProgramar).toBe(false)
  })

  it('explica por qué no se pudo programar', () => {
    expect(problemaProgramar('SIN_FRASE')).toMatch(/frase de los respaldos/)
    expect(problemaProgramar('SIN_PERMISO')).toMatch(/Ejecutar como administrador/)
    expect(problemaProgramar('')).toMatch(/avise a TICs/)
  })

  it('PowerShell restringido por política bloquea todo', () => {
    const r = armarRevision({ ...bien, politica: 'AllSigned' }, sinFaltas)
    expect(r.bloqueado.backup).toMatch(/restringido/)
  })
})
