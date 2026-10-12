import { Navigate } from 'react-router'

interface Props {
  permitido: boolean
  children: React.JSX.Element
}

// Muestra la pantalla solo si el rol tiene permiso; si no, vuelve al login
function RutaProtegida({ permitido, children }: Props): React.JSX.Element {
  return permitido ? children : <Navigate to="/" replace />
}

export default RutaProtegida
