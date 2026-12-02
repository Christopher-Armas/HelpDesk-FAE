import BotonConAyuda from './BotonConAyuda'
import { useState } from 'react'
import { Button, Card, Col, Descriptions, Empty, Row, Space, Tag, Typography } from 'antd'
import PanelLateral from './PanelLateral'
import BotonVolver from './BotonVolver'
import {
  PlusOutlined,
  CheckCircleFilled,
  DesktopOutlined,
  LaptopOutlined,
  LoginOutlined,
  PrinterOutlined,
  StopOutlined,
  SwapOutlined
} from '@ant-design/icons'
import type { Equipo } from '../../../shared/tipos'
import { ubicacionDeEquipo } from '../../../shared/inventario'
import { usuarioDeEquipo } from '../../../shared/inventario'
import TituloWidget from './TituloWidget'

// Equipos asignados al solicitante en Altas. Es un panel que se
// desliza encima de Altas, sin cambiar la pantalla del ticket. Una tarjeta por equipo con todas sus
// caracteristicas: se hace clic en la tarjeta para seleccionarla y abajo aparece "Ingresar este
// equipo a TICs". Tambien se puede continuar con un servicio sin equipo. Lo elegido queda marcado
// en el paso 2; no se eligen equipos asignados a otras personas.
// Aqui solo se elige (2026-11-30, pedido de Christopher): asignar de la bodega, registrar uno
// nuevo, corregir la ficha o cambiar el custodio se hacen en el Panel de equipos ("Ir al Panel de
// equipos"), asi esas funciones estan en un solo lugar.

// Lo que se elige: "p<id>" un equipo suyo o "ninguno:..." para servicios (como el paso 2).
export type EleccionEquipo = string

const icono = (e: Equipo): React.ReactNode =>
  e.tipo === 'LAPTOP' ? (
    <LaptopOutlined />
  ) : e.tipo === 'IMPRESORA' ? (
    <PrinterOutlined />
  ) : (
    <DesktopOutlined />
  )

const falta = <Tag color="orange">Falta</Tag>

// Los datos que pidio TICs para cada equipo; si falta alguno, se ofrece corregirlo
const DATOS: [string, (e: Equipo) => string | null][] = [
  ['Serie', (e) => e.serial],
  ['Marca y modelo', (e) => [e.marca, e.modelo].filter(Boolean).join(' ') || null],
  // Donde esta el PC ahora; puede cambiar, por eso se muestra aparte de los datos de la persona
  ['Ubicación del equipo', ubicacionDeEquipo],
  ['Dispositivo', (e) => e.nombre],
  ['Usuario', (e) => usuarioDeEquipo(e)],
  ['Correo', (e) => e.correo],
  ['Procesador', (e) => e.procesador],
  ['RAM', (e) => e.memoria],
  ['Disco', (e) => e.almacenamiento],
  ['Sistema operativo', (e) => e.sistema],
  ['IP', (e) => e.ip],
  ['MAC', (e) => e.mac],
  ['Conexión', (e) => e.conexion],
  ['Directorio Activo', (e) => e.directorioActivo]
]

function EquiposAsignados({
  abierto,
  alCerrar,
  nombre,
  reparto,
  equipos,
  eleccion,
  alElegir,
  alIrAlPanel,
  alRegistrarNuevo
}: {
  abierto: boolean
  alCerrar: () => void
  nombre: string
  // Reparto de la persona en el escalafon: si su equipo es de otro inventario se avisa, sin cambiar
  // nada (puede estar agregada o con el escalafon desactualizado)
  reparto?: string | null
  equipos: Equipo[]
  // Lo que ya quedo elegido para el ticket
  eleccion: EleccionEquipo
  alElegir: (valor: EleccionEquipo) => void
  // Abre el Panel de equipos buscando a esta persona, para asignar o corregir
  alIrAlPanel: () => void
  // Abre Ingresar equipo con esta persona de custodio
  alRegistrarNuevo: () => void
}): React.JSX.Element {
  // Lo seleccionado en el panel (todavia no confirmado). Empieza con lo ya elegido.
  const [seleccion, setSeleccion] = useState<EleccionEquipo>(eleccion)

  const seleccionado = equipos.find((e) => `p${e.id}` === seleccion) ?? null

  function seleccionar(valor: EleccionEquipo): void {
    setSeleccion(valor)
  }

  // Una opcion que no es una tarjeta: se selecciona igual y se confirma abajo
  const opcion = (valor: string, texto: string, icon: React.ReactNode): React.JSX.Element => (
    <BotonConAyuda
      ayuda="Continúa con un servicio de red, internet o impresora compartida, sin elegir una computadora."
      block
      icon={seleccion === valor ? <CheckCircleFilled /> : icon}
      type={seleccion === valor ? 'primary' : 'default'}
      ghost={seleccion === valor}
      onClick={() => seleccionar(valor)}
      style={{ justifyContent: 'flex-start' }}
    >
      {texto}
    </BotonConAyuda>
  )

  // Las acciones de abajo segun lo seleccionado
  const pie = (
    <div className="pie-equipos">
      <BotonVolver texto="Regresar al ticket" onClick={alCerrar} />
      <Space wrap>
        {seleccionado && (
          <BotonConAyuda
            ayuda={
              'Elige este equipo para el ticket e indica que la persona lo deja en TICs para su atención.'
            }
            type="primary"
            icon={<LoginOutlined />}
            onClick={() => alElegir(seleccion)}
          >
            Ingresar este equipo a TICs
          </BotonConAyuda>
        )}
        {seleccion === 'ninguno:red' && (
          <Button type="primary" icon={<StopOutlined />} onClick={() => alElegir('ninguno:red')}>
            Continuar sin equipo
          </Button>
        )}
      </Space>
    </div>
  )

  return (
    // Panel lateral estandar (2026-12-01): antes flotaba y quedaba bajo la barra de la ventana
    <PanelLateral
      abierto={abierto}
      alCerrar={alCerrar}
      ancho={equipos.length > 1 ? 'amplio' : 'normal'}
      titulo={
        <TituloWidget icono={<DesktopOutlined />}>
          {`${
            equipos.length === 0
              ? 'Equipos asignados'
              : `${equipos.length} ${equipos.length === 1 ? 'equipo asignado' : 'equipos asignados'}`
          } a ${nombre}`}
        </TituloWidget>
      }
      pie={pie}
    >
      {equipos.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="No tiene equipos asignados en el inventario."
        />
      ) : (
        <>
          <Row gutter={[12, 12]}>
            {equipos.map((e) => {
              const marcado = seleccion === `p${e.id}`
              const faltan = DATOS.filter(([, valor]) => !valor(e)).length
              return (
                <Col key={e.id} xs={24} xl={equipos.length === 1 ? 24 : 12}>
                  <Card
                    size="small"
                    hoverable
                    role="button"
                    tabIndex={0}
                    aria-pressed={marcado}
                    onClick={() => seleccionar(`p${e.id}`)}
                    onKeyDown={(ev) => ev.key === 'Enter' && seleccionar(`p${e.id}`)}
                    className={`tarjeta-equipo${marcado ? ' tarjeta-elegida' : ''}`}
                    title={
                      <Space>
                        <span className="icono-equipo">
                          {marcado ? <CheckCircleFilled /> : icono(e)}
                        </span>
                        <span>
                          {e.codigoTic}
                          <Typography.Text
                            type="secondary"
                            style={{ display: 'block', fontSize: 12 }}
                          >
                            {[e.tipo, e.propiedad === 'PERSONAL' ? 'PERSONAL' : null]
                              .filter(Boolean)
                              .join(' · ') || 'Tipo sin registrar'}
                          </Typography.Text>
                        </span>
                      </Space>
                    }
                    extra={faltan > 0 && <Tag color="orange">{`Faltan ${faltan} datos`}</Tag>}
                  >
                    <Descriptions size="small" column={1} colon={false}>
                      {DATOS.map(([etiqueta, valor]) => (
                        <Descriptions.Item key={etiqueta} label={etiqueta}>
                          {valor(e) || falta}
                        </Descriptions.Item>
                      ))}
                      <Descriptions.Item label="Código del bien (opcional)">
                        {e.codigo || 'No registrado'}
                      </Descriptions.Item>
                    </Descriptions>
                    {reparto && e.reparto !== reparto && (
                      <Typography.Text type="secondary" style={{ display: 'block', fontSize: 12 }}>
                        La persona consta en {reparto}; el equipo es del inventario de {e.reparto}.
                      </Typography.Text>
                    )}
                  </Card>
                </Col>
              )
            })}
          </Row>
        </>
      )}

      <Space orientation="vertical" style={{ width: '100%' }}>
        {opcion('ninguno:red', 'Red, internet o impresora compartida', <StopOutlined />)}
      </Space>

      {/* Equipo nuevo: Ingresar equipo. Asignar de la bodega, corregir o cambiar custodio: Panel */}
      <BotonConAyuda
        ayuda={
          'Abre el formulario para añadir al inventario un equipo de esta persona que todavía no esté registrado.'
        }
        block
        type="primary"
        icon={<PlusOutlined />}
        onClick={alRegistrarNuevo}
        style={{ justifyContent: 'flex-start', marginTop: 16 }}
      >
        Registrar equipo nuevo
      </BotonConAyuda>
      <BotonConAyuda
        ayuda={
          'Busca un equipo que ya está en el inventario (en la bodega o a nombre de otra persona) y lo pasa a esta persona. Queda en el historial del equipo.'
        }
        block
        icon={<SwapOutlined />}
        onClick={alIrAlPanel}
        style={{ justifyContent: 'flex-start', marginTop: 8 }}
      >
        Asignar otro equipo existente
      </BotonConAyuda>
    </PanelLateral>
  )
}

export default EquiposAsignados
