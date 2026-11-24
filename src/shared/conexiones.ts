export interface PcConectada {
  id: string
  nombre: string
  ip: string
  usuario: string
  rol: string
  version: string
  ultimoContacto: string
  conectada: boolean
}

export interface PanelConexiones {
  habilitado: boolean
  servidor: string
  // Esta PC tiene la base: las demas PCs se conectan a ella por estas direcciones
  esServidor: boolean
  direccionesServidor: string[]
  // Identificador de esta instalacion para marcar su fila en la lista
  estaPc: string
  postgres: string
  consultadoEn: string
  pcs: PcConectada[]
}
