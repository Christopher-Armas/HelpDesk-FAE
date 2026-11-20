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
  postgres: string
  consultadoEn: string
  pcs: PcConectada[]
}
