// Configuración inicial de una PC (2026-11-19): tipos que comparten la pantalla y el proceso principal

export type RolPc = 'tecnico' | 'servidor'

export interface EstadoConfiguracion {
  // Falta config.json o está dañado: se muestra la pantalla de Configuración inicial
  falta: boolean
  problema: string | null
  // Lo que se eligió en el instalador, si se eligió
  rol: RolPc | null
  servidor: string | null
}

export interface DatosConfiguracion {
  rol: RolPc
  // IP o nombre de la PC servidor. Vacío (lo normal): se busca sola en la red. En la PC servidor
  // no se usa: se conecta a sí misma.
  servidor: string
  // Clave del usuario de conexión (helpdesk_app); se guarda cifrada
  clave: string
}

// Resultado de probar la conexión: a qué servidor se conectó, o qué falla
export interface ResultadoConexion {
  falla: string | null
  servidor: string | null
}
