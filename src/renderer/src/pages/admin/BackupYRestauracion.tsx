import { useCallback, useEffect, useState } from 'react'
import { Space } from 'antd'
import RespaldoUsb from './RespaldoUsb'
import RestaurarSistema from './RestaurarSistema'
import RevisionPc from '../../components/RevisionPc'
import { limpiarError } from '../../utils/formato'
import type { Revision } from '../../../../shared/revisionRespaldo'

// Backup y restauracion (Actualizar la base, solo administrador; pedido de Christopher,
// 2026-11-18): las dos opciones juntas en una pagina. Arriba, la Revision de esta PC (que falta y
// como arreglarlo); despues Hacer Backup externo (lo de cada semana) y Restaurar sistema (solo si
// algo falla). Si a la PC le falta algo que impide una parte, su boton queda deshabilitado y dice
// por que.
function BackupYRestauracion(): React.JSX.Element {
  const [revision, setRevision] = useState<Revision | null>(null)
  // La revision corre al abrir la pagina: empieza en "revisando"
  const [revisando, setRevisando] = useState(true)
  const [error, setError] = useState('')

  const pedir = useCallback(() => {
    window.api
      .revisarRespaldo()
      .then(setRevision)
      .catch((err) => setError(limpiarError(err)))
      .finally(() => setRevisando(false))
  }, [])

  useEffect(pedir, [pedir])

  function revisar(): void {
    setRevisando(true)
    setError('')
    pedir()
  }

  return (
    <Space orientation="vertical" size={16} style={{ width: '100%' }}>
      <RevisionPc revision={revision} revisando={revisando} error={error} onRevisar={revisar} />
      <RespaldoUsb revisando={revisando} bloqueo={revision?.bloqueado.backup} />
      <RestaurarSistema revisando={revisando} bloqueo={revision?.bloqueado.restaurar} />
    </Space>
  )
}

export default BackupYRestauracion
