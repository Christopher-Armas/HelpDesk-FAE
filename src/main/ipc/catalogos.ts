import { ipcMain } from 'electron'
import { hostname } from 'os'
import { listarDirectoriasConSecciones, renombrar, unir } from '../datos/catalogos'
import { exigirAdministrador, obtenerSesion } from '../sesion'
import type { DirectoriaConSecciones, NivelCatalogo } from '../../shared/tipos'

// Los datos se vuelven a validar aquí: no se confía solo en la pantalla
function entero(valor: unknown, que: string): number {
  const n = Number(valor)
  if (!Number.isInteger(n) || n <= 0) throw new Error(`Falta ${que}.`)
  return n
}

// Solo estos tres valores: el nombre de la función de la base sale de aquí
function tipo(valor: unknown): NivelCatalogo {
  if (valor !== 'directoria' && valor !== 'seccion' && valor !== 'subseccion') {
    throw new Error('Dato no válido.')
  }
  return valor
}

// Corregir directorías y secciones mal escritas: solo el administrador (migración 019)
export function registrarIpcCatalogos(): void {
  ipcMain.handle('catalogos:listar', (): Promise<DirectoriaConSecciones[]> => {
    exigirAdministrador()
    return listarDirectoriasConSecciones()
  })

  ipcMain.handle(
    'catalogos:renombrar',
    (_e, que: unknown, id: unknown, nombre: unknown): Promise<void> => {
      exigirAdministrador()
      return renombrar(
        tipo(que),
        entero(id, 'cuál corregir'),
        String(nombre ?? '').trim(),
        obtenerSesion()?.nombre ?? '',
        hostname()
      )
    }
  )

  ipcMain.handle(
    'catalogos:unir',
    (_e, que: unknown, origen: unknown, destino: unknown): Promise<number> => {
      exigirAdministrador()
      return unir(
        tipo(que),
        entero(origen, 'la mal escrita'),
        entero(destino, 'la correcta'),
        obtenerSesion()?.nombre ?? '',
        hostname()
      )
    }
  )
}
