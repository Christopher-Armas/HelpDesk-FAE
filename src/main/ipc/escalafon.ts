import { BrowserWindow, dialog } from 'electron'
import { hostname } from 'os'
import {
  aplicarCarga,
  cambiosDeCarga,
  descartarCarga,
  detalleDeCarga,
  equiposLibres,
  listarCargas,
  nombresDeCedulas,
  prepararCarga,
  recordatorio
} from '../datos/escalafon'
import {
  EXTENSIONES_ESCALAFON,
  leerArchivoEscalafon,
  type LecturaEscalafon
} from '../escalafonExcel'
import { exigirAdministrador, obtenerSesion } from '../sesion'
import {
  MAX_ERRORES_ESCALAFON,
  type CambioEscalafon,
  type CargaEscalafon,
  type CargaPreparada,
  type EquipoLibreEscalafon,
  type RecordatorioEscalafon,
  type VistaPreviaEscalafon
} from '../../shared/tipos'
import { manejar } from '../ipcSeguro'

function numeroCarga(valor: unknown): number {
  const n = Number(valor)
  if (!Number.isInteger(n) || n <= 0) throw new Error('Falta la carga: vuelva a elegir el archivo.')
  return n
}

// Actualizar escalafon (migracion 021): todo es solo para el administrador
export function registrarIpcEscalafon(): void {
  // Elegir el Excel o el CSV, leerlo y dejarlo listo para revisar. null si se cancela.
  manejar('escalafon:elegir', async (e): Promise<CargaPreparada | null> => {
    exigirAdministrador()
    const opciones: Electron.OpenDialogOptions = {
      title: 'Elegir el Excel o CSV del escalafón',
      filters: [
        { name: 'Excel o CSV', extensions: EXTENSIONES_ESCALAFON },
        { name: 'Excel (.xlsx)', extensions: ['xlsx'] },
        { name: 'CSV (.csv)', extensions: ['csv'] }
      ],
      properties: ['openFile']
    }
    const ventana = BrowserWindow.fromWebContents(e.sender)
    const eleccion = ventana
      ? await dialog.showOpenDialog(ventana, opciones)
      : await dialog.showOpenDialog(opciones)
    if (eleccion.canceled || !eleccion.filePaths[0]) return null

    let lectura: LecturaEscalafon
    try {
      lectura = await leerArchivoEscalafon(eleccion.filePaths[0])
    } catch (err) {
      const motivo = err instanceof Error ? err.message : String(err)
      throw new Error(`No se pudo leer el archivo: ${motivo}`)
    }
    if (lectura.filas.length === 0) {
      throw new Error('El archivo no tiene ninguna fila válida del escalafón.')
    }
    const vistaPrevia = await prepararCarga(
      lectura.archivo,
      lectura.filas,
      lectura.errores.length,
      obtenerSesion()?.usuario ?? 'administrador',
      hostname()
    )
    // Si la fila no trae nombre, el de la base para esa cedula (si esta)
    const errores = lectura.errores.slice(0, MAX_ERRORES_ESCALAFON)
    const deLaBase = await nombresDeCedulas(
      errores.filter((f) => !f.nombres && f.cedula).map((f) => f.cedula)
    ).catch(() => new Map<string, string>())
    return {
      archivo: lectura.archivo,
      vistaPrevia,
      errores: errores.map((f) => ({ ...f, nombres: f.nombres || deLaBase.get(f.cedula) || '' })),
      totalErrores: lectura.errores.length
    }
  })

  manejar('escalafon:cambios', (_e, carga: unknown): Promise<CambioEscalafon[]> => {
    exigirAdministrador()
    return cambiosDeCarga(numeroCarga(carga))
  })

  manejar('escalafon:equipos-libres', (_e, carga: unknown): Promise<EquipoLibreEscalafon[]> => {
    exigirAdministrador()
    return equiposLibres(numeroCarga(carga))
  })

  manejar(
    'escalafon:aplicar',
    (_e, carga: unknown, confirmarPocos: unknown): Promise<VistaPreviaEscalafon> => {
      exigirAdministrador()
      return aplicarCarga(numeroCarga(carga), confirmarPocos === true)
    }
  )

  manejar('escalafon:descartar', (_e, carga: unknown): Promise<void> => {
    exigirAdministrador()
    return descartarCarga(numeroCarga(carga))
  })

  manejar('escalafon:cargas', (): Promise<CargaEscalafon[]> => {
    exigirAdministrador()
    return listarCargas()
  })

  manejar('escalafon:detalle', (_e, carga: unknown): Promise<CambioEscalafon[]> => {
    exigirAdministrador()
    return detalleDeCarga(numeroCarga(carga))
  })

  manejar('escalafon:recordatorio', (): Promise<RecordatorioEscalafon> => {
    exigirAdministrador()
    return recordatorio()
  })
}
