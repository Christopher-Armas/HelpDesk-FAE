// Claves publicas de recursos institucionales; no se aceptan rutas ni nombres arbitrarios.
export const CLAVES_IMAGEN = [
  'sello_fae',
  'icono_app',
  'escudo_ecuador',
  'logo_fae',
  'hoja_logo',
  'hoja_marca_agua',
  'logo_informe_tecnico',
  'informe_disco_duro',
  'informe_tarjeta_de_red',
  'informe_fuente_de_poder',
  'informe_mainboard',
  'informe_memoria_ram',
  'informe_monitor',
  'informe_teclado',
  'informe_mouse'
] as const

export type ClaveImagen = (typeof CLAVES_IMAGEN)[number]
