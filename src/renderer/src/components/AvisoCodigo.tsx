import { useEffect, useState } from 'react'
import { Alert, Typography } from 'antd'
import type { Equipo } from '../../../shared/tipos'
import { normalizarCodigo, ubicacionDeEquipo } from '../../../shared/inventario'

// Altas, debajo de "Codigo del equipo": si el codigo se escribe o se escanea a mano y no es del
// equipo elegido, dice de quien es en el inventario (idea de la PC de la oficina, 2026-11-09, que
// venia en EquiposDePersona.tsx; la lista de equipos de la persona ahora esta en "Equipo del
// problema", 2026-11-10). Sin inventario cargado no estorba.

interface Props {
  // El codigo escrito en "Codigo del equipo"
  codigo: string
  // El codigo del equipo elegido en "Equipo del problema" (no se avisa de ese)
  codigoElegido: string | null
}

const descripcion = (e: Equipo): string =>
  [e.marca, e.modelo].filter(Boolean).join(' ') || e.nombre || 'Equipo'

function AvisoCodigo({ codigo, codigoElegido }: Props): React.JSX.Element | null {
  const [ajeno, setAjeno] = useState<{ codigo: string; equipo: Equipo | null } | null>(null)
  const buscado = normalizarCodigo(codigo)
  const esElElegido = !!codigoElegido && buscado === codigoElegido

  // Se busca en el inventario un momento despues de dejar de escribir
  useEffect(() => {
    if (!buscado || esElElegido || /^S\/?N$/.test(buscado)) return
    let vigente = true
    const espera = setTimeout(() => {
      window.api
        .equipoPorCodigo(buscado)
        .then((equipo) => vigente && setAjeno({ codigo: buscado, equipo }))
        .catch(() => {})
    }, 400)
    return () => {
      vigente = false
      clearTimeout(espera)
    }
  }, [buscado, esElElegido])

  const deOtro = !esElElegido && ajeno?.codigo === buscado ? ajeno : null
  if (!deOtro) return null
  return deOtro.equipo ? (
    <Alert
      type="warning"
      showIcon
      style={{ marginTop: 8 }}
      title={`El equipo ${deOtro.codigo} (${descripcion(deOtro.equipo)}) está a cargo de ${
        deOtro.equipo.responsable ?? 'nadie todavía'
      }, ${ubicacionDeEquipo(deOtro.equipo) ?? deOtro.equipo.reparto}.`}
      description="Puede registrarlo igual (por ejemplo, si lo trae un compañero). Revise que el código esté bien escrito."
    />
  ) : (
    <Typography.Paragraph type="secondary" style={{ marginTop: 8, marginBottom: 0 }}>
      El código {deOtro.codigo} no está en el inventario.
    </Typography.Paragraph>
  )
}

export default AvisoCodigo
