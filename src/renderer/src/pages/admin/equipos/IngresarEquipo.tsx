import { useState } from 'react'
import { App as AntApp, Card, Segmented, Typography } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import { useLocation, useNavigate } from 'react-router'
import type { Equipo, Persona } from '../../../../../shared/tipos'
import CampoCedula from '../../../components/CampoCedula'
import EquipoRapido from '../../../components/EquipoRapido'
import TituloWidget from '../../../components/TituloWidget'
import FormularioEquipo from './panel/FormularioEquipo'

// Ingresar equipo como pantalla propia (2026-11-30, pedido de Christopher). Desde el Panel, para
// registrar cualquier equipo nuevo. Desde Altas, para registrarle uno a la persona del ticket: llega
// con su cedula y, al guardar, vuelve a Altas (que vuelve a leer sus equipos).
// Dos formas: "Registro rapido" (la de antes en Altas, casi todo con botones; el custodio es una
// persona del escalafon) y "Ficha completa" (todos los campos; el custodio tambien puede ser una
// persona fuera del escalafon o un lugar).
type Modo = 'rapido' | 'completo'

function IngresarEquipo(): React.JSX.Element {
  const { message } = AntApp.useApp()
  const desde = useLocation().state as { cedula?: string; desdeAltas?: boolean } | null
  const navegar = useNavigate()
  const volverA = desde?.desdeAltas ? '/altas' : '/panel-equipos'
  const [modo, setModo] = useState<Modo>('rapido')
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

  const selector = (
    <Segmented<Modo>
      block
      size="large"
      value={modo}
      onChange={(m) => {
        setModo(m)
        setPersona(null)
      }}
      style={{ marginBottom: 16 }}
      options={[
        { value: 'rapido', label: 'Registro rápido (con botones)' },
        { value: 'completo', label: 'Ficha completa (todos los datos)' }
      ]}
    />
  )

  if (modo === 'completo') {
    return (
      <FormularioEquipo
        equipo={null}
        abierto
        pantalla
        cedulaInicial={desde?.cedula}
        arriba={selector}
        alCerrar={cerrar}
        alGuardar={guardado}
      />
    )
  }

  return (
    <Card
      className="formulario-pantalla"
      title={
        <TituloWidget icono={<PlusOutlined />}>
          Ingresar un equipo (el código TIC se genera solo)
        </TituloWidget>
      }
    >
      {selector}
      <Typography.Text strong style={{ display: 'block', marginBottom: 6 }}>
        Cédula del custodio (quién está a cargo)
      </Typography.Text>
      <CampoCedula inicial={desde?.cedula} onPersona={setPersona} />
      {persona ? (
        <div style={{ marginTop: 12 }}>
          <EquipoRapido
            key={persona.cedula}
            cedula={persona.cedula}
            repartoSugerido={persona.repartoId}
            alGuardar={guardado}
            alCancelar={cerrar}
          />
        </div>
      ) : (
        <Typography.Paragraph type="secondary" style={{ marginTop: 12 }}>
          Escriba la cédula para llenar el equipo. Si el custodio es un lugar o una persona fuera
          del escalafón, use &quot;Ficha completa&quot;.
        </Typography.Paragraph>
      )}
    </Card>
  )
}

export default IngresarEquipo
