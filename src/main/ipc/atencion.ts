import { hostname } from 'os'
import {
  agregarTecnico,
  archivarVencidos,
  equipoDevuelto,
  leerPlazos,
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
  DatosRetomar,
  DatosSolucion,
  EventoHistorial,
  Plazos,
  Tecnico
} from '../../shared/tipos'
import { manejar } from '../ipcSeguro'
import { manejarConSesion } from '../ipcSesion'
import { exigirSesion } from '../sesion'
import { personaEquipo } from './personaEquipo'

// Los datos se vuelven a validar aqui: no se confia solo en la pantalla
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
  manejarConSesion('atencion:bandeja', (): Promise<BandejaAtencion> => listarBandeja())
  // Los plazos de la configuracion (029), para el menu de Consulta de incidencias
  manejarConSesion('atencion:plazos', (): Promise<Plazos> => leerPlazos())
  // Avisos de la campana: equipos por devolver
  manejarConSesion('avisos:listar', (): Promise<AvisoCampana[]> => listarAvisos())
  manejarConSesion('atencion:historial', (_e, id: unknown): Promise<EventoHistorial[]> =>
    listarHistorial(entero(id, 'el ticket'))
  )
  manejarConSesion('tecnicos:listar', (): Promise<Tecnico[]> => listarTecnicos())
  manejar('tecnicos:agregar', (_e, nombres: unknown): Promise<number> => {
    // Agregar un colega al reparto lo hace el tecnico que entro, no una ventana sin sesion
    // (auditoria 2026-11-02, C3: exige sesion activa; solo-admin se decide con TICs
    // porque es el flujo diario del tecnico al atender)
    exigirSesion()
    return agregarTecnico(texto(nombres, 'el nombre del técnico'))
  })
  manejarConSesion('atencion:archivar', (): Promise<number> => archivarVencidos(hostname()))

  manejarConSesion('atencion:tomar', (_e, id: unknown, tecnicoId: unknown) =>
    tomar(hostname(), entero(id, 'el ticket'), entero(tecnicoId, 'el técnico'))
  )
  manejarConSesion('atencion:solucionar', (_e, id: unknown, datos: DatosSolucion) => {
    // Si el equipo esta en TICs, quien se lo lleva y su cedula (la base exige el nombre, 013 y 025)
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
  manejarConSesion('atencion:espera', (_e, id: unknown, motivo: unknown) =>
    ponerEnEspera(hostname(), entero(id, 'el ticket'), texto(motivo, 'el motivo'))
  )
  manejarConSesion('atencion:retomar', (_e, id: unknown, equipo: DatosRetomar | null) => {
    // Si el equipo se devolvio mientras esperaba, quien lo trae de nuevo con su cedula (029)
    const trae =
      equipo == null
        ? null
        : personaEquipo(equipo.entregadoPor, equipo.entregadoCedula, 'quién trae el equipo')
    return retomar(
      hostname(),
      entero(id, 'el ticket'),
      trae && {
        entregadoPor: trae.nombre,
        entregadoCedula: trae.cedula,
        modelo: texto(equipo?.modelo, 'el modelo del equipo')
      }
    )
  })
  manejarConSesion('atencion:reabrir', (_e, id: unknown, tecnicoId: unknown) =>
    reabrir(
      hostname(),
      entero(id, 'el ticket'),
      tecnicoId == null ? null : entero(tecnicoId, 'el técnico')
    )
  )
  manejarConSesion('atencion:devuelto', (_e, id: unknown, datos: DatosDevolucion) => {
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
