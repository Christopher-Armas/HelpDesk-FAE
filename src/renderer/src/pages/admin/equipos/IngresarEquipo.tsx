import { useState } from 'react'
import { App as AntApp, Card, Typography } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import { useLocation, useNavigate } from 'react-router'
import type { Equipo, Persona } from '../../../../../shared/tipos'
import CampoCedula from '../../../components/CampoCedula'
import EquipoRapido from '../../../components/EquipoRapido'
import TituloWidget from '../../../components/TituloWidget'
import BotonVolver from '../../../components/BotonVolver'

// Ingresar equipo como pantalla propia (2026-11-30, pedido de Christopher). Desde el Panel, para
// registrar cualquier equipo nuevo. Desde Altas, para registrarle uno a la persona del ticket: llega
// con su cedula y, al guardar, vuelve a Altas (que vuelve a leer sus equipos).
// Es el registro rapido de antes en Altas (casi todo con botones); el custodio es una persona del
// escalafon. Los lugares (bodega) se ponen despues con "Cambiar custodio" en el Panel.
function IngresarEquipo(): React.JSX.Element {
  const { message } = AntApp.useApp()
  const desde = useLocation().state as { cedula?: string; desdeAltas?: boolean } | null
  const navegar = useNavigate()
  const volverA = desde?.desdeAltas ? '/altas' : '/panel-equipos'
  const [persona, setPersona] = useState<Persona | null>(null)

  const cerrar = (): void => {
    navegar(volverA)
  }
  const guardado = (e: Equipo): void => {
    message.success(
      desde?.desdeAltas
        ? `Equipo ${e.codigoTic} ingresado. Ya puede elegirlo en el ticket.`
        : `Equipo ${e.codigoTic} ingresado.`
    )
    navegar(volverA)
  }

  return (
    <>
      {/* Volver arriba a la izquierda (2026-11-30): antes solo habia "Cancelar" al pie, que aparece
          recien al elegir al custodio */}
      <div className="cabecera-orden">
        <BotonVolver texto={desde?.desdeAltas ? 'Altas' : 'Panel de equipos'} onClick={cerrar} />
      </div>
      <Card
        className="formulario-pantalla"
        title={
          <TituloWidget icono={<PlusOutlined />}>
            Ingresar un equipo (el código TIC se genera solo)
          </TituloWidget>
        }
      >
        <Typography.Text strong style={{ display: 'block', marginBottom: 6 }}>
          Custodio, quién está a cargo (cédula o apellidos)
        </Typography.Text>
        <CampoCedula inicial={desde?.cedula} onPersona={setPersona} />
        {!persona && (
          <Typography.Paragraph type="secondary" style={{ marginTop: 12, marginBottom: 0 }}>
            Busque al custodio para llenar el equipo.
          </Typography.Paragraph>
        )}
      </Card>
      {/* Las tarjetas del equipo van debajo, fuera de la del custodio (especificacion UX) */}
      {persona && (
        <EquipoRapido
          key={persona.cedula}
          cedula={persona.cedula}
          repartoSugerido={persona.repartoId}
          alGuardar={guardado}
          alCancelar={cerrar}
        />
      )}
    </>
  )
}

export default IngresarEquipo
