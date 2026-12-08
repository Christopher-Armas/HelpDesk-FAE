// Revision de esta PC para Backup y restauracion ("a prueba de fallas": no se sabe que le puede
// faltar a otra PC). db/respaldos/revisar.ps1 junta los datos y aqui
// se convierten en una lista en palabras simples: que falta, a que afecta y como se arregla.
// - error: no deja usar esa parte (el boton queda deshabilitado y dice por que).
// - aviso: se puede usar, pero conviene arreglarlo.

export type Parte = 'backup' | 'restaurar'
export type EstadoRevision = 'ok' | 'aviso' | 'error'

export interface PuntoRevision {
  clave: string
  titulo: string
  estado: EstadoRevision
  detalle?: string
  arreglo?: string
  // Lo arregla la app con un boton, en la PC servidor
  sePuedeProgramar?: boolean
  afecta: Parte[]
}

export interface Revision {
  puntos: PuntoRevision[]
  // Lo que no se puede usar y por que (el primer error de cada parte)
  bloqueado: Partial<Record<Parte, string>>
  carpeta: string | null
}

// Lo que devuelve revisar.ps1 (ver ese archivo)
export interface DatosRevision {
  lenguaje?: string
  politica?: string
  ventanas?: boolean
  config?: 'ok' | 'falta' | 'ilegible' | 'sinAdmin'
  claveEnConfig?: boolean
  pgpass?: boolean
  bin?: string | null
  servicio?: 'corriendo' | 'detenido' | 'noEncontrado'
  conexion?: 'ok' | 'error' | 'sinProbar'
  conexionDetalle?: string
  carpeta?: string
  carpetaEscribible?: boolean
  carpetaError?: string
  libreMB?: number | null
  ultimo?: string
  ultimoHoras?: number
  frase?: 'ok' | 'falta' | 'ilegible'
  tarea?: boolean
  usb?: number
  permisos?: boolean
}

const AMBAS: Parte[] = ['backup', 'restaurar']

function horasEnPalabras(h: number): string {
  if (h < 1) return 'hace menos de una hora'
  if (h < 48) return `hace ${Math.round(h)} horas`
  return `hace ${Math.round(h / 24)} días`
}

// Lo que respondio programar_respaldo.ps1, en palabras simples
export function problemaProgramar(respuesta: string): string {
  if (respuesta === 'SIN_FRASE') {
    return 'No se programó el respaldo automático: este usuario de Windows no tiene la frase de los respaldos. Póngala en Frase de los respaldos, o entre a Windows con el usuario que la guardó.'
  }
  if (respuesta === 'SIN_PERMISO') {
    return 'No se programó el respaldo automático: Windows no dio permiso. Cierre HelpDesk, ábralo con clic derecho y "Ejecutar como administrador", y pulse "Programar ahora".'
  }
  return 'No se pudo programar el respaldo automático. Pulse "Programar ahora" para volver a intentar. Si sigue igual, avise a TICs.'
}

export function armarRevision(
  d: DatosRevision | null,
  previo: { scriptsFaltan: string[]; fallaPowerShell?: string }
): Revision {
  const p: PuntoRevision[] = []
  const punto = (x: PuntoRevision): void => {
    p.push(x)
  }

  // Lo que revisa la app antes de poder correr la revision
  punto(
    previo.scriptsFaltan.length
      ? {
          clave: 'scripts',
          titulo: 'Archivos del programa de respaldo',
          estado: 'error',
          detalle: `Faltan: ${previo.scriptsFaltan.join(', ')}.`,
          arreglo:
            'Vuelva a instalar el HelpDesk en esta PC (faltan archivos de la carpeta db\\respaldos).',
          afecta: AMBAS
        }
      : {
          clave: 'scripts',
          titulo: 'Archivos del programa de respaldo',
          estado: 'ok',
          afecta: AMBAS
        }
  )
  if (previo.fallaPowerShell || !d) {
    punto({
      clave: 'powershell',
      titulo: 'PowerShell de Windows',
      estado: 'error',
      detalle: previo.fallaPowerShell ?? 'La revisión no devolvió datos.',
      arreglo:
        'Windows no dejó usar PowerShell, que hace los respaldos. Pida a TICs que lo habiliten para este usuario (puede bloquearlo un antivirus o una política del dominio).',
      afecta: AMBAS
    })
    return conBloqueos(p, null)
  }

  const restringido =
    (d.lenguaje && d.lenguaje !== 'FullLanguage') ||
    d.politica === 'AllSigned' ||
    d.politica === 'Restricted'
  punto({
    clave: 'powershell',
    titulo: 'PowerShell de Windows',
    estado: restringido ? 'error' : 'ok',
    detalle: restringido ? `Modo: ${d.lenguaje}; política: ${d.politica}.` : undefined,
    arreglo: restringido
      ? 'PowerShell está restringido en esta PC (antivirus o política del dominio). Pida a TICs que permitan los scripts del HelpDesk.'
      : undefined,
    afecta: AMBAS
  })
  punto({
    clave: 'ventanas',
    titulo: 'Ventanas del asistente',
    estado: d.ventanas ? 'ok' : 'error',
    arreglo: d.ventanas
      ? undefined
      : 'Windows no deja mostrar las ventanas del asistente. Pida a TICs que revisen .NET Framework en esta PC.',
    afecta: AMBAS
  })

  const textoConfig = {
    falta: 'No se encontró config.json junto al programa.',
    ilegible: 'config.json está dañado (no se puede leer).',
    sinAdmin: 'config.json no tiene la conexión "admin" de la PC servidor.'
  }
  punto({
    clave: 'config',
    titulo: 'Configuración de la PC servidor',
    estado: d.config === 'ok' ? 'ok' : 'error',
    detalle: d.config && d.config !== 'ok' ? textoConfig[d.config] : undefined,
    arreglo:
      d.config === 'ok'
        ? undefined
        : 'Esto solo funciona en la PC servidor (donde está la base). Si es la PC servidor, pida a TICs que revisen config.json.',
    afecta: AMBAS
  })

  punto({
    clave: 'postgres',
    titulo: 'PostgreSQL (la base de datos)',
    estado: d.bin ? 'ok' : 'error',
    detalle: d.bin ? d.bin : 'No se encontraron pg_dump, pg_restore y psql.',
    arreglo: d.bin
      ? undefined
      : 'Instale PostgreSQL en esta PC o pida a TICs que revisen su instalación.',
    afecta: AMBAS
  })

  if (d.servicio === 'detenido') {
    punto({
      clave: 'servicio',
      titulo: 'Servicio de PostgreSQL',
      estado: 'error',
      detalle: 'Está detenido.',
      arreglo:
        'Reinicie la PC. Si sigue igual, en Windows abra "Servicios" e inicie el que empieza con "postgresql".',
      afecta: AMBAS
    })
  } else {
    punto({
      clave: 'servicio',
      titulo: 'Servicio de PostgreSQL',
      estado: d.servicio === 'corriendo' ? 'ok' : 'aviso',
      detalle: d.servicio === 'noEncontrado' ? 'No se encontró el servicio en esta PC.' : undefined,
      afecta: AMBAS
    })
  }

  if (d.conexion === 'error') {
    const sinClave = !d.pgpass && !d.claveEnConfig
    punto({
      clave: 'conexion',
      titulo: 'Conexión con la base',
      estado: 'error',
      detalle: d.conexionDetalle,
      arreglo: sinClave
        ? 'Falta guardar la clave de PostgreSQL para este usuario de Windows. TICs la guarda una vez en la PC servidor (Manual técnico, Respaldos).'
        : 'Revise que PostgreSQL esté encendido y que la clave guardada sea la correcta.',
      afecta: AMBAS
    })
  } else if (d.conexion === 'ok') {
    punto({ clave: 'conexion', titulo: 'Conexión con la base', estado: 'ok', afecta: AMBAS })
  }

  punto({
    clave: 'carpeta',
    titulo: 'Carpeta de los respaldos',
    estado: d.carpetaEscribible ? 'ok' : 'error',
    detalle: d.carpetaEscribible
      ? d.carpeta
      : `No se puede guardar en ${d.carpeta}${d.carpetaError ? ` (${d.carpetaError})` : ''}.`,
    arreglo: d.carpetaEscribible
      ? undefined
      : 'Pida a TICs que den permiso de escritura en esa carpeta o que pongan otra en config.json ("respaldo": { "carpeta": ... }).',
    afecta: ['backup']
  })

  if (typeof d.libreMB === 'number') {
    const libre =
      d.libreMB >= 1024
        ? `${Math.round(d.libreMB / 102.4) / 10} GB libres`
        : `${d.libreMB} MB libres`
    punto({
      clave: 'espacio',
      titulo: 'Espacio en el disco',
      estado: d.libreMB < 100 ? 'error' : d.libreMB < 1024 ? 'aviso' : 'ok',
      detalle: libre,
      arreglo:
        d.libreMB < 1024
          ? 'Libere espacio en ese disco (borre archivos que no sirvan).'
          : undefined,
      afecta: ['backup']
    })
  }

  if (!d.ultimo) {
    punto({
      clave: 'ultimo',
      titulo: 'Último respaldo',
      estado: 'aviso',
      detalle: 'No hay respaldos en la carpeta de esta PC.',
      arreglo:
        'Para restaurar, conecte la USB del backup externo y en el asistente use "Buscar en otra carpeta o USB".',
      afecta: AMBAS
    })
  } else {
    const viejo = (d.ultimoHoras ?? 0) > 30
    punto({
      clave: 'ultimo',
      titulo: 'Último respaldo',
      estado: viejo ? 'aviso' : 'ok',
      detalle: `${d.ultimo}, ${horasEnPalabras(d.ultimoHoras ?? 0)}.`,
      arreglo: viejo
        ? 'El respaldo automático no se está sacando. Revise que la PC servidor quede encendida y que esté programado (punto de abajo).'
        : undefined,
      afecta: AMBAS
    })
  }

  punto({
    clave: 'frase',
    titulo: 'Frase para cifrar los respaldos',
    estado: d.frase === 'ok' ? 'ok' : 'error',
    detalle:
      d.frase === 'falta'
        ? 'No está guardada en esta PC.'
        : d.frase === 'ilegible'
          ? 'Está guardada con otro usuario de Windows o en otra PC.'
          : undefined,
    arreglo:
      d.frase === 'ok'
        ? undefined
        : 'Sin ella no se puede sacar un respaldo. Póngala más abajo, en Frase de los respaldos, con el usuario de Windows que usa el HelpDesk en esta PC. Para restaurar, el asistente la pedirá.',
    afecta: ['backup']
  })

  punto({
    clave: 'tarea',
    titulo: 'Respaldo automático (todos los días)',
    estado: d.tarea ? 'ok' : 'aviso',
    arreglo: d.tarea
      ? undefined
      : d.frase === 'ok'
        ? 'No está programado. En la PC servidor, pulse "Programar ahora".'
        : 'No está programado. Se programa solo al poner la frase de los respaldos.',
    sePuedeProgramar: !d.tarea && d.frase === 'ok',
    afecta: ['backup']
  })

  punto({
    clave: 'usb',
    titulo: 'Memoria USB o disco externo',
    estado: d.usb ? 'ok' : 'aviso',
    detalle: d.usb ? `${d.usb} conectada${d.usb > 1 ? 's' : ''}.` : 'No hay ninguna conectada.',
    arreglo: d.usb
      ? undefined
      : 'Conéctela antes de pulsar el botón. Si no, se pedirá elegir una carpeta (un disco externo que Windows vea como disco fijo también sirve así).',
    afecta: ['backup']
  })

  punto({
    clave: 'permisos',
    titulo: 'Permisos de la app (usuario_app.sql)',
    estado: d.permisos ? 'ok' : 'aviso',
    arreglo: d.permisos
      ? undefined
      : 'Falta db\\migraciones\\usuario_app.sql: después de restaurar, TICs tendrá que dar los permisos a mano.',
    afecta: ['restaurar']
  })

  return conBloqueos(p, d.carpeta ?? null)
}

function conBloqueos(puntos: PuntoRevision[], carpeta: string | null): Revision {
  const bloqueado: Partial<Record<Parte, string>> = {}
  for (const parte of AMBAS) {
    const e = puntos.find((x) => x.estado === 'error' && x.afecta.includes(parte))
    if (e) bloqueado[parte] = e.arreglo ?? e.titulo
  }
  return { puntos, bloqueado, carpeta }
}
