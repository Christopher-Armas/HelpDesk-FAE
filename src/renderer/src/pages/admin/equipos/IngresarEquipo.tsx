import { App as AntApp } from 'antd'
import { useLocation, useNavigate } from 'react-router'
import FormularioEquipo from './panel/FormularioEquipo'

// Ingresar equipo como pantalla propia (2026-11-30, pedido de Christopher): el mismo formulario del
// Panel de equipos. Desde el Panel, para registrar cualquier equipo nuevo. Desde Altas, para
// registrarle uno a la persona del ticket: llega con su cedula como custodio y, al guardar, vuelve a
// Altas (que vuelve a leer sus equipos).
function IngresarEquipo(): React.JSX.Element {
  const { message } = AntApp.useApp()
  const desde = useLocation().state as { cedula?: string; desdeAltas?: boolean } | null
  const navegar = useNavigate()
  const volverA = desde?.desdeAltas ? '/altas' : '/panel-equipos'

  return (
    <FormularioEquipo
      equipo={null}
      abierto
      pantalla
      cedulaInicial={desde?.cedula}
      alCerrar={() => navegar(volverA)}
      alGuardar={(e) => {
        message.success(
          desde?.desdeAltas
            ? `Equipo ${e.codigoTic} ingresado. Ya puede elegirlo en el ticket.`
            : `Equipo ${e.codigoTic} ingresado.`
        )
        navegar(volverA)
      }}
    />
  )
}

export default IngresarEquipo
