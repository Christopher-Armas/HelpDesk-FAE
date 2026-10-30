import { hostname } from 'os'
import {
  agregarTecnico,
  archivarVencidos,
  equipoDevuelto,
  listarBandeja,
  listarAvisos,
  listarHistorial,
  listarTecnicos,
  ponerEnEspera,
  reabrir,
  retomar,
  solucionar,
  tomar
} from '../datos/atencion'
import type {
  AvisoCampana,
  BandejaAtencion,
  DatosDevolucion,
  DatosSolucion,
  EventoHistorial,
  Tecnico
} from '../../shared/tipos'
import { manejar } from '../ipcSeguro'
import { personaEquipo } from './personaEquipo'

// Los datos se vuelven a validar aquí: no se confía solo en la pantalla
function entero(valor: unknown, que: string): number {
  const n = Number(valor)
  if (!Number.isInteger(n) || n <= 0) throw new Error(`Falta ${que}.`)
  return n
}

function texto(valor: unknown, que: string): string {
  const t = String(valor ?? '').trim()
  if (!t) throw new Error(`Escriba ${que}.`)
  return t
}

export function registrarIpcAtencion(): void {
  manejar('atencion:bandeja', (): Promise<BandejaAtencion> => listarBandeja())
  // Avisos de la campana: equipos por devolver
  manejar('avisos:listar', (): Promise<AvisoCampana[]> => listarAvisos())
  manejar('atencion:historial', (_e, id: unknown): Promise<EventoHistorial[]> =>
    listarHistorial(entero(id, 'el ticket'))
  )
  manejar('tecnicos:listar', (): Promise<Tecnico[]> => listarTecnicos())
  manejar('tecnicos:agregar', (_e, nombres: unknown): Promise<number> =>
    agregarTecnico(texto(nombres, 'el nombre del técnico'))
  )
  manejar('atencion:archivar', (): Promise<number> => archivarVencidos(hostname()))

  manejar('atencion:tomar', (_e, id: unknown, tecnicoId: unknown) =>
    tomar(hostname(), entero(id, 'el ticket'), entero(tecnicoId, 'el técnico'))
  )
  manejar('atencion:solucionar', (_e, id: unknown, datos: DatosSolucion) => {
    // Si el equipo está en TICs, quién se lo lleva y su cédula (la base exige el nombre, 013 y 025)
    const retira =
      datos?.retiradoPor == null
        ? null
        : personaEquipo(datos.retiradoPor, datos.retiradoCedula, 'quién se lleva el equipo')
    return solucionar(hostname(), entero(id, 'el ticket'), {
      tecnicoId: datos?.tecnicoId == null ? null : entero(datos.tecnicoId, 'el técnico'),
      categoriaId: entero(datos?.categoriaId, 'la categoría'),
      falla: texto(datos?.falla, 'la falla encontrada'),
      solucion: texto(datos?.solucion, 'la solución'),
      retiradoPor: retira?.nombre ?? null,
      retiradoCedula: retira?.cedula ?? null
    })
  })
  manejar('atencion:espera', (_e, id: unknown, motivo: unknown) =>
    ponerEnEspera(hostname(), entero(id, 'el ticket'), texto(motivo, 'el motivo'))
  )
  manejar('atencion:retomar', (_e, id: unknown) => retomar(hostname(), entero(id, 'el ticket')))
  manejar('atencion:reabrir', (_e, id: unknown, tecnicoId: unknown) =>
    reabrir(
      hostname(),
      entero(id, 'el ticket'),
      tecnicoId == null ? null : entero(tecnicoId, 'el técnico')
    )
  )
  manejar('atencion:devuelto', (_e, id: unknown, datos: DatosDevolucion) => {
    const retira = personaEquipo(
      datos?.retiradoPor,
      datos?.retiradoCedula,
      'quién se lleva el equipo'
    )
    return equipoDevuelto(hostname(), entero(id, 'el ticket'), {
      motivo: texto(datos?.motivo, 'el motivo de la devolución'),
      retiradoPor: retira.nombre,
      retiradoCedula: retira.cedula
    })
  })
}
