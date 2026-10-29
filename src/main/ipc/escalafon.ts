import { BrowserWindow, dialog, ipcMain } from 'electron'
import { hostname } from 'os'
import {
  aplicarCarga,
  cambiosDeCarga,
  descartarCarga,
  detalleDeCarga,
  listarCargas,
  prepararCarga,
  recordatorio
} from '../datos/escalafon'
import { leerExcelEscalafon, type LecturaEscalafon } from '../escalafonExcel'
import { exigirAdministrador, obtenerSesion } from '../sesion'
import {
  MAX_ERRORES_ESCALAFON,
  type CambioEscalafon,
  type CargaEscalafon,
  type CargaPreparada,
  type RecordatorioEscalafon,
  type VistaPreviaEscalafon
} from '../../shared/tipos'

function numeroCarga(valor: unknown): number {
  const n = Number(valor)
  if (!Number.isInteger(n) || n <= 0) throw new Error('Falta la carga: vuelva a elegir el archivo.')
  return n
}

// Actualizar escalafón (migración 021): todo es solo para el administrador
export function registrarIpcEscalafon(): void {
  // Elegir el Excel, leerlo y dejarlo listo para revisar. null si se cancela.
  ipcMain.handle('escalafon:elegir', async (e): Promise<CargaPreparada | null> => {
    exigirAdministrador()
    const opciones: Electron.OpenDialogOptions = {
      title: 'Elegir el Excel del escalafón',
      filters: [{ name: 'Excel', extensions: ['xlsx'] }],
      properties: ['openFile']
    }
    const ventana = BrowserWindow.fromWebContents(e.sender)
    const eleccion = ventana
      ? await dialog.showOpenDialog(ventana, opciones)
      : await dialog.showOpenDialog(opciones)
    if (eleccion.canceled || !eleccion.filePaths[0]) return null

    let lectura: LecturaEscalafon
    try {
      lectura = await leerExcelEscalafon(eleccion.filePaths[0])
    } catch (err) {
      const motivo = err instanceof Error ? err.message : String(err)
      throw new Error(`No se pudo leer el Excel: ${motivo}`)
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
    return {
      archivo: lectura.archivo,
      vistaPrevia,
      errores: lectura.errores.slice(0, MAX_ERRORES_ESCALAFON),
      totalErrores: lectura.errores.length
    }
  })

  ipcMain.handle('escalafon:cambios', (_e, carga: unknown): Promise<CambioEscalafon[]> => {
    exigirAdministrador()
    return cambiosDeCarga(numeroCarga(carga))
  })

  ipcMain.handle(
    'escalafon:aplicar',
    (_e, carga: unknown, confirmarPocos: unknown): Promise<VistaPreviaEscalafon> => {
      exigirAdministrador()
      return aplicarCarga(numeroCarga(carga), confirmarPocos === true)
    }
  )

  ipcMain.handle('escalafon:descartar', (_e, carga: unknown): Promise<void> => {
    exigirAdministrador()
    return descartarCarga(numeroCarga(carga))
  })

  ipcMain.handle('escalafon:cargas', (): Promise<CargaEscalafon[]> => {
    exigirAdministrador()
    return listarCargas()
  })

  ipcMain.handle('escalafon:detalle', (_e, carga: unknown): Promise<CambioEscalafon[]> => {
    exigirAdministrador()
    return detalleDeCarga(numeroCarga(carga))
  })

  ipcMain.handle('escalafon:recordatorio', (): Promise<RecordatorioEscalafon> => {
    exigirAdministrador()
    return recordatorio()
  })
}
