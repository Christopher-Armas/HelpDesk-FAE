import { hostname } from 'os'
import {
  anularPase,
  cargasAnteriores,
  completarPase,
  deshacerCarga,
  entregarEquiposPase,
  listarPases,
  registrarPase,
  revisarDeshacer
} from '../datos/pases'
import { revisarCedula } from '../../shared/cedula'
import {
  fechaValida,
  type CargaAnterior,
  type EntregaPase,
  type Pase,
  type PaseNuevo,
  type ResultadoDeshacer,
  type RevisionDeshacer
} from '../../shared/pases'
import { manejar } from '../ipcSeguro'
import { exigirAdministrador, exigirSesion, obtenerSesion } from '../sesion'

// Los datos se vuelven a validar aqui: no se confia solo en la pantalla
function entero(valor: unknown, que: string): number {
  if (!Number.isSafeInteger(valor) || (valor as number) <= 0 || (valor as number) > 2147483647)
    throw new Error(`Falta ${que}.`)
  return valor as number
}
const texto = (valor: unknown, largo: number): string =>
  (typeof valor === 'string' ? valor : '').trim().slice(0, largo)

function cedula(valor: unknown): string {
  const c = texto(valor, 10)
  const revision = revisarCedula(c)
  if (!revision.valida) throw new Error(revision.motivo)
  return c
}

function entregas(valor: unknown): EntregaPase[] {
  if (!Array.isArray(valor) || valor.length > 200) throw new Error('Lista de equipos no válida.')
  return valor.map((v: Partial<EntregaPase> | null) => {
    const id = entero(v?.id, 'el equipo')
    return v?.cedula === undefined ? { id } : { id, cedula: cedula(v.cedula) }
  })
}

const quien = (): string => obtenerSesion()?.nombre ?? ''

export function registrarIpcPases(): void {
  // Registrar un pase y entregar sus equipos: tecnicos y administradores
  manejar('pases:listar', (): Promise<Pase[]> => {
    exigirSesion()
    return listarPases()
  })
  // La cedula va primero para el registro de actividad
  manejar('pases:registrar', (_e, ci: unknown, datos: unknown): Promise<number[]> => {
    exigirSesion()
    const d = (datos && typeof datos === 'object' ? datos : {}) as Partial<PaseNuevo>
    const fecha = texto(d.fecha, 10)
    if (!fechaValida(fecha)) throw new Error('Elija la fecha del pase.')
    return registrarPase(
      {
        cedula: cedula(ci),
        destinoId: entero(d.destinoId, 'el reparto de destino'),
        fecha,
        documento: texto(d.documento, 100),
        observacion: texto(d.observacion, 500),
        equipos: entregas(d.equipos)
      },
      quien(),
      hostname()
    )
  })
  manejar(
    'pases:entregar',
    (_e, _ci: unknown, pase: unknown, equipos: unknown): Promise<number[]> => {
      exigirSesion()
      const lista = entregas(equipos)
      if (!lista.length) throw new Error('Elija qué hacer con al menos un equipo.')
      return entregarEquiposPase(entero(pase, 'el pase'), lista, quien(), hostname())
    }
  )
  // Completar y anular: solo el administrador
  manejar('pases:completar', (_e, _ci: unknown, pase: unknown): Promise<void> => {
    exigirAdministrador()
    return completarPase(entero(pase, 'el pase'), quien(), hostname())
  })
  manejar('pases:anular', (_e, _ci: unknown, pase: unknown, motivo: unknown): Promise<void> => {
    exigirAdministrador()
    const m = texto(motivo, 300)
    if (!m) throw new Error('Escriba el motivo para anular el pase.')
    return anularPase(entero(pase, 'el pase'), m, quien())
  })

  // Deshacer una carga del parque informatico (074): solo el administrador
  manejar('cargas:listar', (): Promise<CargaAnterior[] | null> => {
    exigirAdministrador()
    return cargasAnteriores()
  })
  manejar('cargas:revisar', (_e, carga: unknown): Promise<RevisionDeshacer> => {
    exigirAdministrador()
    return revisarDeshacer(entero(carga, 'la carga'))
  })
  manejar('cargas:deshacer', (_e, carga: unknown, motivo: unknown): Promise<ResultadoDeshacer> => {
    exigirAdministrador()
    const m = texto(motivo, 300)
    if (!m) throw new Error('Escriba el motivo para deshacer la carga.')
    return deshacerCarga(entero(carga, 'la carga'), m, quien(), hostname())
  })
}
