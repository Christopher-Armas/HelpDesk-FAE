import { useState } from 'react'
import { Button, Card, Col, Descriptions, Drawer, Empty, Row, Space, Tag, Typography } from 'antd'
import {
  ArrowLeftOutlined,
  CheckCircleFilled,
  DesktopOutlined,
  EditOutlined,
  InboxOutlined,
  LaptopOutlined,
  LoginOutlined,
  PlusOutlined,
  PrinterOutlined,
  SearchOutlined,
  StopOutlined
} from '@ant-design/icons'
import type { Equipo } from '../../../shared/tipos'
import { nombreDeEquipo, ubicacionDeEquipo } from '../../../shared/inventario'
import FormularioEquipo from '../pages/admin/equipos/panel/FormularioEquipo'
import TituloWidget from './TituloWidget'
import AsignarDeBodega from './AsignarDeBodega'
import EquipoRapido from './EquipoRapido'

// Equipos asignados al solicitante en Altas (pedido de Christopher, 2026-11-16). Es un panel que se
// desliza encima de Altas, sin cambiar la pantalla del ticket. Una tarjeta por equipo con todas sus
// caracteristicas: se hace clic en la tarjeta para seleccionarla y abajo aparecen sus acciones,
// "Ingresar este equipo a TICs" y "Corregir datos" (con el mismo formulario del Panel de
// equipos). Tambien se puede elegir otro equipo del inventario o ninguno, asignarle uno de la
// bodega o registrarle uno nuevo. Lo elegido queda marcado en el paso 2.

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
  cedula,
  nombre,
  reparto,
  repartoSugerido = null,
  equipos,
  eleccion,
  alElegir,
  alCorregir,
  alNuevo
}: {
  abierto: boolean
  alCerrar: () => void
  // El solicitante: los equipos de la bodega o los nuevos quedan a su nombre
  cedula: string
  nombre: string
  // Reparto de la persona en el escalafon: si su equipo es de otro inventario se avisa, sin cambiar
  // nada (puede estar agregada o con el escalafon desactualizado)
  reparto?: string | null
  // Reparto sugerido para un equipo nuevo (054)
  repartoSugerido?: number | null
  equipos: Equipo[]
  // Lo que ya quedo elegido para el ticket
  eleccion: EleccionEquipo
  alElegir: (valor: EleccionEquipo) => void
  // El equipo con los datos ya corregidos
  alCorregir: (equipo: Equipo) => void
  // Un equipo que ahora es suyo (de la bodega o recien registrado): se agrega y se elige
  alNuevo: (equipo: Equipo) => void
}): React.JSX.Element {
  // Lo seleccionado en el panel (todavia no confirmado). Empieza con lo ya elegido.
  const [seleccion, setSeleccion] = useState<EleccionEquipo>(eleccion)
  const [corrigiendo, setCorrigiendo] = useState<Equipo | null>(null)
  const [deBodega, setDeBodega] = useState(false)
  const [registrando, setRegistrando] = useState(false)

  const seleccionado = equipos.find((e) => `p${e.id}` === seleccion) ?? null

  function seleccionar(valor: EleccionEquipo): void {
    setRegistrando(false)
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
      <Button icon={<ArrowLeftOutlined />} onClick={alCerrar}>
        Regresar al ticket
      </Button>
      <Space wrap>
        {seleccionado && (
          <>
            <Button icon={<EditOutlined />} onClick={() => setCorrigiendo(seleccionado)}>
              Corregir datos
            </Button>
            <Button type="primary" icon={<LoginOutlined />} onClick={() => alElegir(seleccion)}>
              Ingresar este equipo a TICs
            </Button>
          </>
        )}
        {seleccion === 'otro' && (
          <Button type="primary" icon={<SearchOutlined />} onClick={() => alElegir('otro')}>
            Continuar: buscarlo en el paso 2
          </Button>
        )}
        {seleccion === 'ninguno' && (
          <Button type="primary" icon={<StopOutlined />} onClick={() => alElegir('ninguno')}>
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
      extra={
        <Button icon={<ArrowLeftOutlined />} onClick={alCerrar}>
          Regresar
        </Button>
      }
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
        <Button
          block
          icon={<InboxOutlined />}
          onClick={() => setDeBodega(true)}
          style={{ justifyContent: 'flex-start' }}
        >
          Asignarle un equipo de la bodega
        </Button>
        <Button
          block
          icon={<PlusOutlined />}
          type={registrando ? 'primary' : 'default'}
          ghost={registrando}
          onClick={() => {
            setSeleccion('')
            setRegistrando((r) => !r)
          }}
          style={{ justifyContent: 'flex-start' }}
        >
          Registrar un equipo nuevo a su nombre
        </Button>
        {opcion('ninguno', 'No es de un equipo (red, cableado…)', <StopOutlined />)}
      </Space>

      {/* El formulario rapido de Altas (037): el equipo queda a nombre del solicitante */}
      {registrando && (
        <div style={{ marginTop: 12 }}>
          <EquipoRapido
            cedula={cedula}
            repartoSugerido={repartoSugerido}
            alCancelar={() => setRegistrando(false)}
            alGuardar={(e) => {
              setRegistrando(false)
              alNuevo(e)
            }}
          />
        </div>
      )}
      {deBodega && (
        <AsignarDeBodega
          cedula={cedula}
          nombre={nombre}
          alCerrar={() => setDeBodega(false)}
          alAsignar={(e) => {
            setDeBodega(false)
            alNuevo(e)
          }}
        />
      )}
      {corrigiendo && (
        <FormularioEquipo
          key={corrigiendo.id}
          equipo={corrigiendo}
          abierto
          alCerrar={() => setCorrigiendo(null)}
          alGuardar={(e) => {
            setCorrigiendo(null)
            alCorregir(e)
          }}
        />
      )}
    </Drawer>
  )
}

export default EquiposAsignados
