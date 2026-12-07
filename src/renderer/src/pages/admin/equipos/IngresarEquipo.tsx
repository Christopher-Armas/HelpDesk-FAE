import { useEffect, useState } from 'react'
import { App as AntApp, Card, Typography } from 'antd'
import { InboxOutlined, PlusOutlined, UserOutlined } from '@ant-design/icons'
import { useLocation, useNavigate } from 'react-router'
import type { Equipo, ItemEscalafon, Persona } from '../../../../../shared/tipos'
import OpcionesTarjeta from '../../../components/OpcionesTarjeta'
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
  // La bodega (un lugar del inventario) y si el equipo queda ahi
  const [aBodega, setABodega] = useState(false)
  const [bodega, setBodega] = useState<ItemEscalafon | null>(null)
  useEffect(() => {
    window.api
      .listarUbicaciones()
      .then((lista) =>
        setBodega(lista.find((u) => u.nombre.toUpperCase().includes('BODEGA')) ?? null)
      )
      .catch(() => setBodega(null))
  }, [])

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
        <BotonVolver texto={desde?.desdeAltas ? 'Altas' : 'Control de equipos'} onClick={cerrar} />
      </div>
      <Card
        className="formulario-pantalla"
        title={
          <TituloWidget icono={<PlusOutlined />}>
            Ingresar un equipo (el código TIC se genera solo)
          </TituloWidget>
        }
      >
        <Typography.Text strong style={{ display: 'block', marginBottom: 8 }}>
          ¿Quién queda a cargo del equipo?
        </Typography.Text>
        {/* Una persona o, si todavia no se sabe a quien se le entrega, la bodega (2026-12-01,
            pedido de Christopher). Desde Altas siempre es la persona del ticket. */}
        {!desde?.desdeAltas && bodega && (
          <div style={{ marginBottom: 14 }}>
            <OpcionesTarjeta
              etiqueta="¿Quién queda a cargo del equipo?"
              columnas={2}
              valor={aBodega}
              onChange={setABodega}
              opciones={[
                {
                  valor: false,
                  titulo: 'Una persona',
                  detalle: 'Búsquela por cédula o apellidos',
                  icono: <UserOutlined />
                },
                {
                  valor: true,
                  titulo: 'Bodega TICs',
                  detalle: 'Todavía no se sabe a quién se entrega',
                  icono: <InboxOutlined />
                }
              ]}
            />
          </div>
        )}
        {aBodega ? (
          <Typography.Text type="secondary">
            El equipo queda en la bodega. Después se entrega con &quot;Cambiar custodio&quot; en
            Control de equipos o con &quot;Asignar equipo existente&quot; en Altas.
          </Typography.Text>
        ) : (
          <CampoCedula inicial={desde?.cedula} onPersona={setPersona} />
        )}
      </Card>
      {/* Las tarjetas del equipo van debajo, fuera de la del custodio (especificacion UX) */}
      {aBodega && bodega ? (
        <EquipoRapido
          key="bodega"
          cedula=""
          bodegaId={bodega.id}
          repartoSugerido={null}
          alGuardar={guardado}
          alCancelar={cerrar}
        />
      ) : (
        persona && (
          <EquipoRapido
            key={persona.cedula}
            cedula={persona.cedula}
            repartoSugerido={persona.repartoId}
            alGuardar={guardado}
            alCancelar={cerrar}
          />
        )
      )}
    </>
  )
}

export default IngresarEquipo
