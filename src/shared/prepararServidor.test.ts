import { randomInt } from 'crypto'
import { describe, expect, it } from 'vitest'
import {
  claveNueva,
  conClavePgpass,
  esInstaladorPostgres,
  explicarFalla,
  leerAvance
} from './prepararServidor'

describe('preparación de la PC servidor', () => {
  it('crea claves distintas, con el formato que acepta preparar_servidor.ps1', () => {
    const claves = Array.from({ length: 50 }, () => claveNueva(randomInt))
    expect(new Set(claves).size).toBe(50)
    for (const c of claves) {
      expect(c).toMatch(/^[A-Z0-9-]{20,60}$/)
      expect(c).not.toMatch(/[ILOU01]/)
    }
  })

  it('lee el avance y pasa por alto uno a medio escribir', () => {
    expect(leerAvance('\uFEFF{"paso":"base","estado":"haciendo"}')?.paso).toBe('base')
    expect(leerAvance('{"paso":"ba')).toBeNull()
    expect(leerAvance('')).toBeNull()
    expect(leerAvance('{"paso":"base","estado":"otro"}')).toBeNull()
  })

  it('reconoce el instalador de PostgreSQL 18', () => {
    expect(esInstaladorPostgres('postgresql-18.4-1-windows-x64.exe')).toBe(true)
    expect(esInstaladorPostgres('PostgreSQL-18.4-x64.exe')).toBe(true)
    expect(esInstaladorPostgres('postgresql-17.2-1-windows-x64.exe')).toBe(false)
    expect(esInstaladorPostgres('helpdesk-ti-1.0.11-setup.exe')).toBe(false)
  })

  it('cambia solo su línea de pgpass.conf', () => {
    const d = { host: '127.0.0.1', puerto: 5432, usuario: 'postgres', clave: 'a:b\\c' }
    const r = conClavePgpass('otra:5432:*:x:y\r\n127.0.0.1:5432:*:postgres:vieja\r\n', d)
    expect(r).toBe('otra:5432:*:x:y\r\n127.0.0.1:5432:*:postgres:a\\:b\\\\c\r\n')
  })

  it('explica las fallas sin nombres internos', () => {
    expect(explicarFalla('YA_HAY_POSTGRES')).toMatch(/No se cambió nada/)
    expect(explicarFalla('ALGO_NUEVO')).toMatch(/avise a TICs/)
    expect(explicarFalla(undefined)).toMatch(/avise a TICs/)
  })
})
