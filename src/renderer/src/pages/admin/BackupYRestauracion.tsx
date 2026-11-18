import { Space } from 'antd'
import RespaldoUsb from './RespaldoUsb'
import RestaurarSistema from './RestaurarSistema'

// Backup y restauración (Actualizar la base, solo administrador; pedido de Christopher,
// 2026-11-18): las dos opciones juntas en una página. Arriba, Hacer Backup externo (lo de cada
// semana); abajo, Restaurar sistema (solo si algo falla).
function BackupYRestauracion(): React.JSX.Element {
  return (
    <Space orientation="vertical" size={16} style={{ width: '100%' }}>
      <RespaldoUsb />
      <RestaurarSistema />
    </Space>
  )
}

export default BackupYRestauracion
