import { useState } from 'react'
import { Button, Card, Col, Descriptions, Drawer, Empty, Row, Space, Tag, Typography } from 'antd'
import {
  PlusOutlined,
  CheckCircleFilled,
  DesktopOutlined,
  LaptopOutlined,
  LoginOutlined,
  PrinterOutlined,
  SettingOutlined,
  SearchOutlined,
  StopOutlined
} from '@ant-design/icons'
import type { Equipo } from '../../../shared/tipos'
import { nombreDeEquipo, ubicacionDeEquipo } from '../../../shared/inventario'
import TituloWidget from './TituloWidget'
import BotonVolver from './BotonVolver'

// Equipos asignados al solicitante en Altas. Es un panel que se
// desliza encima de Altas, sin cambiar la pantalla del ticket. Una tarjeta por equipo con todas sus
// caracteristicas: se hace clic en la tarjeta para seleccionarla y abajo aparece "Ingresar este
// equipo a TICs". Tambien se puede elegir otro equipo del inventario o ninguno. Lo elegido queda
// marcado en el paso 2.
// Aqui solo se elige (2026-11-30, pedido de Christopher): asignar de la bodega, registrar uno
// nuevo, corregir la ficha o cambiar el custodio se hacen en el Panel de equipos ("Ir al Panel de
// equipos"), asi esas funciones estan en un solo lugar.

// Lo que se elige: "p<id>" un equipo suyo, "otro" o "ninguno" (como el paso 2)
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
  ['Código del bien', (e) => e.codigo],
  ['Serie', (e) => e.serial],
  ['Marca y modelo', (e) => [e.marca, e.modelo].filter(Boolean).join(' ') || null],
  // Donde esta el PC ahora; puede cambiar, por eso se muestra aparte de los datos de la persona
  ['Ubicación del equipo', ubicacionDeEquipo],
  ['Dispositivo', (e) => e.nombre],
  ['Usuario', (e) => e.usuario],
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
    <Button
      block
      icon={seleccion === valor ? <CheckCircleFilled /> : icon}
      type={seleccion === valor ? 'primary' : 'default'}
      ghost={seleccion === valor}
      onClick={() => seleccionar(valor)}
      style={{ justifyContent: 'flex-start' }}
    >
      {texto}
    </Button>
  )

  // Las acciones de abajo segun lo seleccionado
  const pie = (
    <div className="pie-equipos">
      <BotonVolver texto="Regresar al ticket" onClick={alCerrar} />
      <Space wrap>
        {seleccionado && (
          <Button type="primary" icon={<LoginOutlined />} onClick={() => alElegir(seleccion)}>
            Ingresar este equipo a TICs
          </Button>
        )}
        {seleccion === 'otro' && (
          <Button type="primary" icon={<SearchOutlined />} onClick={() => alElegir('otro')}>
            Continuar: buscarlo en el paso 2
          </Button>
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
    <Drawer
      open={abierto}
      onClose={alCerrar}
      placement="right"
      // Flotante, mas angosto y con esquinas redondeadas (estilo cajon-equipos en main.css)
      size={equipos.length > 1 ? 620 : 520}
      rootClassName="cajon-equipos"
      closable={false}
      title={
        <TituloWidget icono={<DesktopOutlined />}>
          {`${
            equipos.length === 0
              ? 'Equipos asignados'
              : `${equipos.length} ${equipos.length === 1 ? 'equipo asignado' : 'equipos asignados'}`
          } a ${nombre}`}
        </TituloWidget>
      }
      extra={<BotonVolver texto="Regresar" onClick={alCerrar} />}
      footer={pie}
    >
      {equipos.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="No tiene equipos asignados en el inventario."
        />
      ) : (
        <>
          <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 8 }}>
            Haga clic en el equipo que trae para seleccionarlo.
          </Typography.Text>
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
                          {nombreDeEquipo(e)}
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

      <Typography.Text type="secondary" style={{ display: 'block', margin: '16px 0 6px' }}>
        {equipos.length > 0 ? '¿O es otro?' : '¿Con qué equipo es el problema?'}
      </Typography.Text>
      <Space orientation="vertical" style={{ width: '100%' }}>
        {opcion(
          'otro',
          'Es otro equipo del inventario (lo busca en el paso 2)',
          <SearchOutlined />
        )}
        {opcion('ninguno:red', 'Red, internet o impresora compartida', <StopOutlined />)}
      </Space>

      {/* Equipo nuevo: Ingresar equipo. Asignar de la bodega, corregir o cambiar custodio: Panel */}
      <Button
        block
        type="primary"
        icon={<PlusOutlined />}
        onClick={alRegistrarNuevo}
        style={{ justifyContent: 'flex-start', marginTop: 16 }}
      >
        Registrar equipo nuevo
      </Button>
      <Button
        block
        icon={<SettingOutlined />}
        onClick={alIrAlPanel}
        style={{ justifyContent: 'flex-start', marginTop: 8 }}
      >
        Asignar o corregir equipos: ir al Panel de equipos
      </Button>
    </Drawer>
  )
}

export default EquiposAsignados
