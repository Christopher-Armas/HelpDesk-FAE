import { useEffect, useState } from 'react'
import { Alert, Card, Descriptions, Empty, Space, Tag, Timeline } from 'antd'
import {
  CheckOutlined,
  DeleteOutlined,
  EditOutlined,
  InboxOutlined,
  PrinterOutlined,
  SwapOutlined,
  ToolOutlined
} from '@ant-design/icons'
import type {
  Equipo,
  MovimientoEquipo as Movimiento,
  SituacionEquipo,
  TipoMovimiento
} from '../../../../../../shared/tipos'
import {
  nombreDeEquipo,
  ubicacionDeEquipo,
  usuarioDeEquipo
} from '../../../../../../shared/inventario'
import BotonConAyuda from '../../../../components/BotonConAyuda'
import PanelLateral from '../../../../components/PanelLateral'
import { fechaHora, limpiarError } from '../../../../utils/formato'
import { useSesion } from '../../../../utils/sesion'

// Ficha del equipo en un panel a la derecha: sus datos, quien lo tiene y sus movimientos, con las
// acciones para moverlo o corregirlo. Desde el 2026-12-01 es un componente aparte (antes estaba
// dentro del Panel de equipos), asi tambien la abre el Rastreo sin salir de su pantalla.

export type Mover = Exclude<TipoMovimiento, 'INGRESO'>

const COLOR_SITUACION: Record<SituacionEquipo, string> = {
  'CON RESPONSABLE': 'green',
  'EN BODEGA': 'blue',
  'EN REPARACIÓN': 'orange',
  'SIN CUSTODIO': 'gold',
  BAJA: 'red'
}

const oGuion = (t: string | null): string => t || '-'

// Lo que dice cada movimiento en la ficha, con palabras ("de X a Y")
function textoMovimiento(m: Movimiento): string {
  switch (m.tipo) {
    case 'INGRESO':
      return `Ingresado a cargo de ${m.aCustodio ?? 'nadie'}`
    case 'CAMBIO DE CUSTODIO':
      return `Custodio cambiado de ${m.deCustodio ?? 'nadie'} a ${m.aCustodio ?? 'nadie'}`
    case 'A BODEGA':
      return `Enviado a ${m.aCustodio} (lo tenía ${m.deCustodio ?? 'nadie'})`
    case 'A REPARACIÓN':
      return 'Enviado a reparación'
    case 'REPARADO':
      return 'Reparado'
    case 'BAJA':
      return 'Dado de baja'
  }
}

function FichaEquipo({
  equipo,
  version,
  esAdmin,
  alCerrar,
  alEditar,
  alMover,
  alActa,
  alEliminar
}: {
  equipo: Equipo | null
  // Cambia cada vez que el equipo se mueve o se corrige, para volver a pedir sus movimientos
  version: number
  esAdmin: boolean
  alCerrar: () => void
  // Sin alEditar ni alMover, la ficha solo se ve (por ejemplo, desde el Rastreo)
  alEditar?: (e: Equipo) => void
  alMover?: (e: Equipo, tipo: Mover) => void
  // Acta de entrega-recepcion de un movimiento (paso 4)
  alActa: (movimiento: number) => void
  // Eliminar del parque un equipo metido por error (078); el boton solo lo ve el maestro
  alEliminar?: (e: Equipo) => void
}): React.JSX.Element {
  const maestro = useSesion()?.maestro === true
  // Los movimientos se guardan con el equipo y la version que se pidieron: si no coinciden con los
  // de ahora, todavia se estan cargando
  const [leidos, setLeidos] = useState<{ clave: string; lista: Movimiento[] } | null>(null)
  const [error, setError] = useState('')
  const clave = equipo ? `${equipo.id}-${version}` : ''
  const movimientos = leidos && leidos.clave === clave ? leidos.lista : null

  useEffect(() => {
    if (!equipo) return
    window.api
      .movimientosEquipo(equipo.id)
      .then((lista) => setLeidos({ clave: `${equipo.id}-${version}`, lista }))
      .catch((err) => setError(limpiarError(err)))
  }, [equipo, version])

  const activo = equipo && equipo.situacion !== 'BAJA' && alMover && alEditar
  return (
    <PanelLateral
      abierto={!!equipo}
      alCerrar={alCerrar}
      ancho="amplio"
      titulo={equipo ? `Equipo ${nombreDeEquipo(equipo)}` : ''}
      extra={equipo && <Tag color={COLOR_SITUACION[equipo.situacion]}>{equipo.situacion}</Tag>}
    >
      {equipo && (
        <>
          {activo && (
            <Space wrap style={{ marginBottom: 16 }}>
              {!equipo.enReparacion && (
                <BotonConAyuda
                  ayuda={
                    'Permite entregar este equipo a otra persona o a un lugar. El cambio queda en el historial del equipo.'
                  }
                  type="primary"
                  icon={<SwapOutlined />}
                  onClick={() => alMover!(equipo, 'CAMBIO DE CUSTODIO')}
                >
                  Cambiar custodio
                </BotonConAyuda>
              )}
              {!equipo.enReparacion && equipo.situacion !== 'EN BODEGA' && (
                <BotonConAyuda
                  ayuda={
                    'Registra que este equipo vuelve a la bodega de TICs y queda disponible para entregarlo a otra persona.'
                  }
                  icon={<InboxOutlined />}
                  onClick={() => alMover!(equipo, 'A BODEGA')}
                >
                  A la bodega
                </BotonConAyuda>
              )}
              {equipo.enReparacion ? (
                <BotonConAyuda
                  ayuda={
                    'Registra que el equipo terminó su reparación y vuelve a estar disponible para su responsable.'
                  }
                  icon={<CheckOutlined />}
                  onClick={() => alMover!(equipo, 'REPARADO')}
                >
                  Reparado
                </BotonConAyuda>
              ) : (
                <BotonConAyuda
                  ayuda={
                    'Registra que el equipo necesita reparación. Conserva a la persona responsable y deja constancia del movimiento.'
                  }
                  icon={<ToolOutlined />}
                  onClick={() => alMover!(equipo, 'A REPARACIÓN')}
                >
                  A reparación
                </BotonConAyuda>
              )}
              <BotonConAyuda
                ayuda={
                  'Abre la ficha para corregir datos como marca, serie o ubicación. Para cambiar al responsable, use Cambiar custodio.'
                }
                icon={<EditOutlined />}
                onClick={() => alEditar!(equipo)}
              >
                Corregir datos
              </BotonConAyuda>
              {esAdmin && (
                <BotonConAyuda
                  ayuda={
                    'Permite retirar este equipo del uso y escribir el motivo. Su historial se conserva y después no podrá asignarlo desde el panel.'
                  }
                  danger
                  icon={<DeleteOutlined />}
                  onClick={() => alMover!(equipo, 'BAJA')}
                >
                  Dar de baja
                </BotonConAyuda>
              )}
            </Space>
          )}
          {maestro && alEliminar && (
            <Space wrap style={{ marginBottom: 16 }}>
              <BotonConAyuda
                ayuda="Solo para un equipo metido por error y sin tickets. Lo quita del parque informático; queda un registro con sus datos, el motivo, quién y cuándo. Si el equipo existe y ya no se usa, use Dar de baja."
                danger
                icon={<DeleteOutlined />}
                onClick={() => alEliminar(equipo)}
              >
                Eliminar del parque
              </BotonConAyuda>
            </Space>
          )}
          <Descriptions size="small" bordered column={2} style={{ marginBottom: 16 }}>
            <Descriptions.Item label="Custodio" span={2}>
              {equipo.custodio ?? <Tag color="gold">Sin custodio</Tag>}
              {equipo.responsableCedula && (
                <Tag style={{ marginLeft: 6 }}>C.I. {equipo.responsableCedula}</Tag>
              )}
            </Descriptions.Item>
            {/* Tres datos separados (052): de que inventario es, donde esta y quien lo tiene */}
            <Descriptions.Item label="Reparto (inventario)">{equipo.reparto}</Descriptions.Item>
            <Descriptions.Item label="Ubicación">
              {ubicacionDeEquipo({ ...equipo, reparto: null }) ?? '-'}
            </Descriptions.Item>
            <Descriptions.Item label="Usuario">{oGuion(usuarioDeEquipo(equipo))}</Descriptions.Item>
            <Descriptions.Item label="Correo institucional">
              {oGuion(equipo.correo)}
            </Descriptions.Item>
            <Descriptions.Item label="Código TIC">
              <b>{equipo.codigoTic}</b>
            </Descriptions.Item>
            <Descriptions.Item label="Código del bien">{oGuion(equipo.codigo)}</Descriptions.Item>
            <Descriptions.Item label="Serie">{oGuion(equipo.serial)}</Descriptions.Item>
            <Descriptions.Item label="Nombre del dispositivo">
              {oGuion(equipo.nombre)}
            </Descriptions.Item>
            <Descriptions.Item label="Tipo">{oGuion(equipo.tipo)}</Descriptions.Item>
            <Descriptions.Item label="Marca">{oGuion(equipo.marca)}</Descriptions.Item>
            <Descriptions.Item label="Modelo">{oGuion(equipo.modelo)}</Descriptions.Item>
            <Descriptions.Item label="Procesador">{oGuion(equipo.procesador)}</Descriptions.Item>
            <Descriptions.Item label="RAM">{oGuion(equipo.memoria)}</Descriptions.Item>
            <Descriptions.Item label="Disco">{oGuion(equipo.almacenamiento)}</Descriptions.Item>
            <Descriptions.Item label="Sistema operativo">
              {oGuion(equipo.sistema)}
            </Descriptions.Item>
            <Descriptions.Item label="IP">{oGuion(equipo.ip)}</Descriptions.Item>
            <Descriptions.Item label="MAC">{oGuion(equipo.mac)}</Descriptions.Item>
            <Descriptions.Item label="Conexión">{oGuion(equipo.conexion)}</Descriptions.Item>
            <Descriptions.Item label="Dominio">{oGuion(equipo.directorioActivo)}</Descriptions.Item>
            <Descriptions.Item label="TAG (OCS)">{oGuion(equipo.tag)}</Descriptions.Item>
            <Descriptions.Item label="Propiedad">
              {equipo.propiedad === 'PERSONAL' ? (
                <Tag color="orange">PERSONAL</Tag>
              ) : (
                'INSTITUCIONAL'
              )}
            </Descriptions.Item>
          </Descriptions>
          <Card type="inner" size="small" className="recuadro" title="Movimientos">
            {error && <Alert type="error" showIcon title={error} />}
            {movimientos && movimientos.length === 0 ? (
              <Empty description="Este equipo todavía no tiene movimientos." />
            ) : (
              <Timeline
                items={(movimientos ?? []).map((m) => ({
                  children: (
                    <>
                      <b>{fechaHora(m.fecha)}</b> {textoMovimiento(m)}
                      {m.motivo && <div style={{ fontSize: 12 }}>Motivo: {m.motivo}</div>}
                      <div style={{ fontSize: 12, opacity: 0.6 }}>
                        Movimiento N.º {m.id}, por {m.usuario}
                        {m.pc ? ` en la PC ${m.pc}` : ''}
                      </div>
                      <BotonConAyuda
                        ayuda={
                          'Prepara un documento PDF del movimiento de entrega o recepción del equipo, para guardarlo, imprimirlo y firmarlo.'
                        }
                        size="small"
                        type="link"
                        icon={<PrinterOutlined />}
                        style={{ paddingInline: 0 }}
                        onClick={() => alActa(m.id)}
                      >
                        Imprimir acta
                      </BotonConAyuda>
                    </>
                  )
                }))}
              />
            )}
          </Card>
        </>
      )}
    </PanelLateral>
  )
}

export default FichaEquipo
