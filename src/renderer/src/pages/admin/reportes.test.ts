import { describe, expect, it } from 'vitest'
import dayjs from 'dayjs'
import { rangoTrimestre } from '../../utils/fechas'

// El trimestre calendario del reporte trimestral: siempre arranca en enero, abril, julio
// u octubre y cubre meses enteros, aunque la fecha de entrada caiga a mitad de mes o de
// trimestre. Los bordes son lo que se equivoca de mas facil (T6 del cierre del menu).
const ascii = (d: dayjs.Dayjs): string => d.format('YYYY-MM-DD')
const extremos = (fecha: string): [string, string] => {
  const [inicio, fin] = rangoTrimestre(dayjs(fecha))
  return [ascii(inicio), ascii(fin)]
}

describe('rangoTrimestre', () => {
  it('cada trimestre nace en el mes 1, 4, 7 o 10 y termina al fin de su tercer mes', () => {
    expect(extremos('2026-11-02')).toEqual(['2026-10-01', '2026-12-31'])
    expect(extremos('2026-01-31')).toEqual(['2026-01-01', '2026-03-31'])
    expect(extremos('2026-04-15')).toEqual(['2026-04-01', '2026-06-30'])
    expect(extremos('2026-07-01')).toEqual(['2026-07-01', '2026-09-30'])
  })

  it('abril con 30 dias no arrastra al 31 de mayo', () => {
    expect(extremos('2026-06-30')).toEqual(['2026-04-01', '2026-06-30'])
    expect(extremos('2026-05-31')).toEqual(['2026-04-01', '2026-06-30'])
  })

  it('de regreso 3 meses desde enero cae al trimestre anterior del anio pasado', () => {
    expect(extremos(dayjs('2026-01-01').subtract(3, 'month').format('YYYY-MM-DD'))).toEqual([
      '2025-10-01',
      '2025-12-31'
    ])
  })
})
