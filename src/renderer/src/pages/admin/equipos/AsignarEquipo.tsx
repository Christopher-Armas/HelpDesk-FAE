import { useEffect, useState } from 'react'
import { App as AntApp, Button, Card, Empty, Input, Segmented, Spin, Typography } from 'antd'
import {
  ArrowLeftOutlined,
  DesktopOutlined,
  InboxOutlined,
  SearchOutlined,
  SwapOutlined
} from '@ant-design/icons'
import { useLocation, useNavigate } from 'react-router'
import type { Equipo } from '../../../../../shared/tipos'
import { nombreDeEquipo } from '../../../../../shared/inventario'
import { limpiarError } from '../../../utils/formato'
import TituloWidget from '../../../components/TituloWidget'
import BotonVolver from '../../../components/BotonVolver'
import './AsignarEquipo.css'

// Asignar un equipo que ya esta en el inventario a la persona del ticket (2026-12-01, pedido de
// Christopher). Pantalla propia como "Ingresar equipo": llega desde Altas con la cedula y el nombre
// de la persona, tiene [<- Altas] arriba y, al confirmar, vuelve a Altas (que vuelve a leer sus
// equipos). Antes era un panel lateral que quedaba encima de otras pantallas.
// Dos formas de encontrar el equipo:
// - Buscar cualquier equipo por codigo, serie, nombre o por la persona que lo tenia (por ejemplo,
//   alguien que ya salio): queda como cambio de custodio en el historial del equipo.
// - Ver los equipos libres de la bodega.
// Al confirmar se hace el mismo "Cambio de custodio" del Panel de equipos, con su motivo.

type Modo = 'buscar' | 'bodega'

const custodioDe = (e: Equipo): string =>
  e.custodio || e.responsable || e.responsableTexto || 'Sin custodio registrado'

function AsignarEquipo(): React.JSX.Element {
  const { message } = AntApp.useApp()
  const navegar = useNavigate()
  const desde = useLocation().state as { cedula?: string; nombre?: string } | null
  const persona = { cedula: desde?.cedula ?? '', nombre: desde?.nombre ?? '' }
  const volver = (): void => {
    navegar('/altas')
  }

  const [modo, setModo] = useState<Modo>('buscar')
  const [texto, setTexto] = useState('')
  const [lista, setLista] = useState<Equipo[]>([])
  const [cargando, setCargando] = useState(false)
  const [elegido, setElegido] = useState<Equipo | null>(null)
  const [motivo, setMotivo] = useState('')
  const [guardando, setGuardando] = useState(false)

  // Busca al escribir (con una pausa corta) o trae la bodega
  useEffect(() => {
    let vigente = true
    const t = texto.trim()
    if (modo === 'buscar' && t.length < 2) {
      void Promise.resolve().then(() => vigente && setLista([]))
      return () => {
        vigente = false
      }
    }
    const id = setTimeout(
      () => {
        setCargando(true)
        const pedido =
          modo === 'bodega'
            ? window.api.equiposDelPanel(t, 'EN BODEGA')
            : window.api.buscarEquiposParaTicket(t)
        pedido
          .then((r) => vigente && setLista(r))
          .catch((err) => vigente && message.error(limpiarError(err)))
          .finally(() => vigente && setCargando(false))
      },
      modo === 'bodega' ? 0 : 300
    )
    return () => {
      vigente = false
      clearTimeout(id)
    }
  }, [modo, texto, message])

  function elegir(e: Equipo): void {
    setElegido(e)
    setMotivo(
      e.situacion === 'EN BODEGA'
        ? `Entregado desde la bodega a ${persona.nombre}.`
        : `Cambio de custodio: pasa de ${custodioDe(e)} a ${persona.nombre}.`
    )
  }

  async function confirmar(): Promise<void> {
    if (!elegido) return
    setGuardando(true)
    try {
      await window.api.moverEquipo(
        elegido.id,
        'CAMBIO DE CUSTODIO',
        { cedula: persona.cedula },
        motivo.trim()
      )
      message.success(
        `${nombreDeEquipo(elegido)} asignado a ${persona.nombre}. Ya puede elegirlo en el ticket.`
      )
      volver()
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setGuardando(false)
    }
  }

  if (!persona.cedula) {
    return (
      <>
        <div className="cabecera-orden">
          <BotonVolver texto="Altas" onClick={volver} />
        </div>
        <Card>
          <Empty description="Abra esta pantalla desde Altas, con la persona del ticket." />
        </Card>
      </>
    )
  }

  return (
    <>
      <div className="cabecera-orden">
        <BotonVolver texto="Altas" onClick={volver} />
      </div>
      <Card
        title={
          <TituloWidget icono={<SwapOutlined />}>{`Asignar equipo a ${persona.nombre}`}</TituloWidget>
        }
        style={{ maxWidth: 760, margin: '0 auto' }}
      >
        {elegido ? (
          <div className="asignar-confirmar">
            <Typography.Text type="secondary">Equipo elegido</Typography.Text>
            <div className="asignar-fila elegida">
              <DesktopOutlined className="asignar-icono" />
              <div>
                <div className="asignar-titulo">{nombreDeEquipo(elegido)}</div>
                <div className="asignar-detalle">
                  {[elegido.marca, elegido.modelo].filter(Boolean).join(' ') ||
                    'Sin marca ni modelo'}
                  {elegido.serial ? ` · Serie ${elegido.serial}` : ''}
                </div>
              </div>
            </div>
            <div className="asignar-cambio">
              <div>
                <span className="asignar-rotulo">Ahora está a cargo de</span>
                <b>{elegido.situacion === 'EN BODEGA' ? 'Bodega TICs' : custodioDe(elegido)}</b>
              </div>
              <div>
                <span className="asignar-rotulo">Pasará a</span>
                <b>{persona.nombre}</b>
              </div>
            </div>
            <Typography.Text strong style={{ display: 'block', margin: '16px 0 6px' }}>
              Motivo (queda en el historial del equipo)
            </Typography.Text>
            <Input.TextArea
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              autoSize={{ minRows: 2, maxRows: 4 }}
              maxLength={300}
            />
            <div className="pie-formulario">
              <Button icon={<ArrowLeftOutlined />} onClick={() => setElegido(null)}>
                Elegir otro
              </Button>
              <Button
                type="primary"
                loading={guardando}
                disabled={motivo.trim().length < 5}
                onClick={() => void confirmar()}
              >
                Confirmar asignación
              </Button>
            </div>
          </div>
        ) : (
          <>
            <Segmented<Modo>
              block
              value={modo}
              onChange={(m) => {
                setModo(m)
                setLista([])
              }}
              options={[
                { value: 'buscar', label: 'Buscar un equipo', icon: <SearchOutlined /> },
                { value: 'bodega', label: 'Libres en bodega', icon: <InboxOutlined /> }
              ]}
              style={{ marginBottom: 12 }}
            />
            <Typography.Paragraph type="secondary" style={{ marginBottom: 10 }}>
              {modo === 'buscar'
                ? 'Escriba el código TIC, la serie, el nombre del equipo o el nombre de quien lo tenía. Si estaba a nombre de otra persona (por ejemplo, alguien que ya salió), se hace un cambio de custodio.'
                : 'Equipos que no están a cargo de nadie y se pueden entregar.'}
            </Typography.Paragraph>
            <Input
              allowClear
              autoFocus
              prefix={<SearchOutlined />}
              placeholder={
                modo === 'buscar' ? 'Código, serie, equipo o persona…' : 'Filtrar la bodega…'
              }
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              style={{ marginBottom: 12 }}
            />
            <Spin spinning={cargando}>
              {lista.length === 0 ? (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={
                    modo === 'buscar' && texto.trim().length < 2
                      ? 'Escriba al menos 2 letras o números'
                      : 'No se encontraron equipos'
                  }
                />
              ) : (
                <div className="asignar-lista">
                  {lista.map((e) => (
                    <button
                      key={e.id}
                      type="button"
                      className="asignar-fila"
                      onClick={() => elegir(e)}
                    >
                      <DesktopOutlined className="asignar-icono" />
                      <div className="asignar-textos">
                        <div className="asignar-titulo">{nombreDeEquipo(e)}</div>
                        <div className="asignar-detalle">
                          {[e.marca, e.modelo].filter(Boolean).join(' ') || 'Sin marca ni modelo'}
                          {e.serial ? ` · Serie ${e.serial}` : ''}
                        </div>
                        <div className="asignar-detalle">
                          {e.situacion === 'EN BODEGA'
                            ? 'En la bodega de TICs'
                            : `A cargo de ${custodioDe(e)}`}
                        </div>
                      </div>
                      <span className="asignar-accion">Elegir</span>
                    </button>
                  ))}
                </div>
              )}
            </Spin>
          </>
        )}
      </Card>
    </>
  )
}

export default AsignarEquipo
