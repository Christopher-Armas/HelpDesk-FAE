import { ipcMain } from 'electron'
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
  recibirEquipo,
  retomar,
  solucionar,
  tomar
} from '../datos/atencion'
import type {
  AvisoCampana,
  BandejaAtencion,
  DatosSolucion,
  EventoHistorial,
  Tecnico
} from '../../shared/tipos'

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
  ipcMain.handle('atencion:bandeja', (): Promise<BandejaAtencion> => listarBandeja())
  // Avisos de la campana: equipos por devolver
  ipcMain.handle('avisos:listar', (): Promise<AvisoCampana[]> => listarAvisos())
  ipcMain.handle('atencion:historial', (_e, id: unknown): Promise<EventoHistorial[]> =>
    listarHistorial(entero(id, 'el ticket'))
  )
  ipcMain.handle('tecnicos:listar', (): Promise<Tecnico[]> => listarTecnicos())
  ipcMain.handle('tecnicos:agregar', (_e, nombres: unknown): Promise<number> =>
    agregarTecnico(texto(nombres, 'el nombre del técnico'))
  )
  ipcMain.handle('atencion:archivar', (): Promise<number> => archivarVencidos(hostname()))

  ipcMain.handle('atencion:tomar', (_e, id: unknown, tecnicoId: unknown) =>
    tomar(hostname(), entero(id, 'el ticket'), entero(tecnicoId, 'el técnico'))
  )
  ipcMain.handle('atencion:recibir', (_e, id: unknown) =>
    recibirEquipo(hostname(), entero(id, 'el ticket'))
  )
  ipcMain.handle('atencion:solucionar', (_e, id: unknown, datos: DatosSolucion) =>
    solucionar(hostname(), entero(id, 'el ticket'), {
      tecnicoId: datos?.tecnicoId == null ? null : entero(datos.tecnicoId, 'el técnico'),
      categoriaId: entero(datos?.categoriaId, 'la categoría'),
      falla: texto(datos?.falla, 'la falla encontrada'),
      solucion: texto(datos?.solucion, 'la solución'),
      // Si el equipo está en TICs, la base exige quién se lo lleva
      retiradoPor: String(datos?.retiradoPor ?? '').trim() || null
    })
  )
  ipcMain.handle('atencion:espera', (_e, id: unknown, motivo: unknown) =>
    ponerEnEspera(hostname(), entero(id, 'el ticket'), texto(motivo, 'el motivo'))
  )
  ipcMain.handle('atencion:retomar', (_e, id: unknown) =>
    retomar(hostname(), entero(id, 'el ticket'))
  )
  ipcMain.handle('atencion:reabrir', (_e, id: unknown) =>
    reabrir(hostname(), entero(id, 'el ticket'))
  )
  ipcMain.handle('atencion:devuelto', (_e, id: unknown, motivo: unknown) =>
    equipoDevuelto(hostname(), entero(id, 'el ticket'), texto(motivo, 'el motivo de la devolución'))
  )
}
