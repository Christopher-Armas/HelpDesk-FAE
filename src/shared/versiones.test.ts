import { describe, expect, it } from 'vitest'
import { compararVersiones, textoFirmado, versionDeInstalador } from './versiones'

describe('versiones del programa', () => {
  it('compara número por número', () => {
    expect(compararVersiones('1.10.0', '1.9.0')).toBeGreaterThan(0)
    expect(compararVersiones('1.0.0', '1.0.1')).toBeLessThan(0)
    expect(compararVersiones('2.0.0', '2.0.0')).toBe(0)
    expect(compararVersiones('1.2', '1.2.0')).toBe(0)
  })

  it('saca la versión del nombre del instalador', () => {
    expect(versionDeInstalador('helpdesk-ti-1.2.3-setup.exe')).toBe('1.2.3')
    expect(versionDeInstalador('HelpDesk-TI-10.0.12-Setup.EXE')).toBe('10.0.12')
    expect(versionDeInstalador('helpdesk-ti-1.2-setup.exe')).toBeNull()
    expect(versionDeInstalador('otro-programa-1.0.0-setup.exe')).toBeNull()
    expect(versionDeInstalador('helpdesk-ti-1.0.0-setup.exe.blockmap')).toBeNull()
  })

  it('el texto firmado lleva la versión y la huella en minúsculas', () => {
    expect(textoFirmado('1.0.1', 'ABCDEF')).toBe('helpdesk-ti|1.0.1|abcdef')
  })
})
