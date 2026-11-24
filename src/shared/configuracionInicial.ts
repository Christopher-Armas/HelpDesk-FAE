// Configuracion inicial de una PC (2026-11-19): tipos que comparten la pantalla y el proceso principal

export type RolPc = 'tecnico' | 'servidor'

export interface EstadoConfiguracion {
  manual?: boolean
  // Falta config.json o esta danado: se muestra la pantalla de Configuracion inicial
  falta: boolean
  problema: string | null
  // Lo que se eligio en el instalador, si se eligio
  rol: RolPc | null
  servidor: string | null
}

export interface DatosConfiguracion {
  rol: RolPc
  // IP o nombre de la PC servidor. Vacio (lo normal): se busca sola en la red. En la PC servidor
  // no se usa: se conecta a si misma.
  servidor: string
  // Clave del usuario de conexion (helpdesk_app); se guarda cifrada
  clave: string
}

// Resultado de probar la conexion: a que servidor se conecto, o que falla
export interface ResultadoConexion {
  falla: string | null
  servidor: string | null
}
