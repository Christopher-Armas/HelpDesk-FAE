import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { Alert, AutoComplete, Button, Card, Col, Descriptions, Row, Select, Space } from 'antd'
import {
  ArrowLeftOutlined,
  CloseOutlined,
  FileSearchOutlined,
  PlusOutlined
} from '@ant-design/icons'
import discoDuro from '../../../assets/informe/disco_duro.png'
import tarjetaDeRed from '../../../assets/informe/tarjeta_de_red.png'
import fuenteDePoder from '../../../assets/informe/fuente_de_poder.png'
import mainboard from '../../../assets/informe/mainboard.png'
import monitor from '../../../assets/informe/monitor.png'
import teclado from '../../../assets/informe/teclado.png'
import mouse from '../../../assets/informe/mouse.png'
import type { Equipo } from '../../../../../shared/tipos'
import { nombreDeEquipo } from '../../../../../shared/inventario'
import { limpiarError } from '../../../utils/formato'
import TituloWidget from '../../../components/TituloWidget'

// Informe técnico de un equipo (pedido de Rosa, 2026-11-11): cuando a un equipo se le cambia una
// pieza o se le daña. Se entra desde Reportes, o desde un ticket NO SOLUCIONADO (Esperando pieza),
// que trae su equipo. Los tipos se eligen en cuadros, en el orden de Rosa; el último, "General",
// junta en un solo informe varios equipos con su cambio cada uno. El documento de cada tipo
// sale de un PDF de modelo que Rosa va a entregar; por ahora solo se elige. No cambia la base.

// Cada tipo con la imagen que eligió Rosa
const TIPOS_INFORME = [
  { nombre: 'Cambio o Daño de Disco Duro', imagen: discoDuro },
  { nombre: 'Cambio o Daño de Tarjeta de Red', imagen: tarjetaDeRed },
  { nombre: 'Cambio o Daño de Fuente de Poder', imagen: fuenteDePoder },
  { nombre: 'Cambio o Daño de Mainboard', imagen: mainboard },
  { nombre: 'Cambio o Daño de Monitor', imagen: monitor },
  { nombre: 'Cambio o Daño de Teclado', imagen: teclado },
  { nombre: 'Cambio o Daño de Mouse', imagen: mouse }
]

// Un solo informe con varios equipos, cada uno con su cambio (Rosa, 2026-11-11): por ejemplo 5
// equipos, unos con cambio de disco duro, otros de tarjeta de red y otros de fuente de poder
const VARIOS = 'GENERAL'

interface FilaVarios {
  clave: number
  // Código del bien o serie, como se escribió (con sugerencias del inventario)
  equipo: string
  cambio: string | undefined
}

// Lista de equipos del informe de varios equipos: cada fila, el equipo y su cambio
function ListaVarios({ inicial }: { inicial: string | null }): React.JSX.Element {
  const siguiente = useRef(2)
  const [filas, setFilas] = useState<FilaVarios[]>([
    { clave: 1, equipo: inicial ?? '', cambio: undefined }
  ])
  const [sugerencias, setSugerencias] = useState<{ value: string; label: string }[]>([])

  const cambiarFila = (clave: number, cambios: Partial<FilaVarios>): void =>
    setFilas((f) => f.map((fila) => (fila.clave === clave ? { ...fila, ...cambios } : fila)))

  // Sugerencias del inventario mientras se escribe (código, serie o responsable)
  const sugerir = (texto: string): void => {
    if (texto.trim().length < 2) {
      setSugerencias([])
      return
    }
    window.api
      .buscarEquiposParaTicket(texto.trim())
      .then((equipos) =>
        setSugerencias(
          equipos.slice(0, 10).map((e) => ({
            value: nombreDeEquipo(e),
            label: [nombreDeEquipo(e), [e.marca, e.modelo].filter(Boolean).join(' ')]
              .filter(Boolean)
              .join(' - ')
          }))
        )
      )
      .catch(() => setSugerencias([]))
  }

  const completas = filas.filter((f) => f.equipo.trim() && f.cambio).length
  const listo = completas === filas.length

  return (
    <>
      <p>Agregue cada equipo del informe y elija el cambio que se le hizo.</p>
      {filas.map((fila, i) => (
        <Space key={fila.clave} wrap style={{ display: 'flex', marginBottom: 8 }}>
          <b style={{ width: 24, display: 'inline-block' }}>{i + 1}.</b>
          <AutoComplete
            style={{ width: 280 }}
            value={fila.equipo}
            options={sugerencias}
            onSearch={sugerir}
            onChange={(v) => cambiarFila(fila.clave, { equipo: v })}
            placeholder="Código del bien o serie"
          />
          <Select
            style={{ width: 280 }}
            value={fila.cambio}
            onChange={(v) => cambiarFila(fila.clave, { cambio: v })}
            placeholder="Cambio que se hizo"
            options={TIPOS_INFORME.map((t) => ({ value: t.nombre, label: t.nombre }))}
          />
          <Button
            icon={<CloseOutlined />}
            aria-label="Quitar este equipo"
            disabled={filas.length === 1}
            onClick={() => setFilas((f) => f.filter((x) => x.clave !== fila.clave))}
          />
        </Space>
      ))}
      <Button
        icon={<PlusOutlined />}
        style={{ marginTop: 8 }}
        onClick={() => {
          const clave = siguiente.current++
          setFilas((f) => [...f, { clave, equipo: '', cambio: undefined }])
        }}
      >
        Agregar equipo
      </Button>

      <Alert
        style={{ marginTop: 24 }}
        type={listo ? 'warning' : 'info'}
        showIcon
        message={
          listo
            ? `${filas.length} ${filas.length === 1 ? 'equipo listo' : 'equipos listos'}. Todavía no están cargados los PDF de modelo del informe.`
            : `Faltan datos: ${filas.length - completas} de ${filas.length} equipos sin el código o sin el cambio.`
        }
        description={
          listo
            ? 'Cuando se suban los modelos, aquí se podrá llenar un solo informe con todos estos equipos y descargarlo para firmar.'
            : undefined
        }
      />
    </>
  )
}

// Lo que manda el ticket NO SOLUCIONADO al abrir el informe
export interface DesdeTicket {
  numeroTicket: string
  equipoCodigo: string | null
}

const oGuion = (texto: string | null | undefined): string => texto || '-'

function InformeTecnico(): React.JSX.Element {
  const desde = (useLocation().state as { desdeTicket?: DesdeTicket } | null)?.desdeTicket ?? null
  const [equipo, setEquipo] = useState<Equipo | null>(null)
  const [tipo, setTipo] = useState<string | null>(null)
  const [error, setError] = useState('')

  // Desde un ticket: se trae su equipo por el código del bien
  useEffect(() => {
    if (!desde?.equipoCodigo) return
    let vigente = true
    window.api
      .equipoPorCodigo(desde.equipoCodigo)
      .then((e) => {
        if (!vigente) return
        if (e) setEquipo(e)
        else setError(`El equipo ${desde.equipoCodigo} del ticket no está en el inventario.`)
      })
      .catch((err) => vigente && setError(`No se pudo traer el equipo: ${limpiarError(err)}`))
    return () => {
      vigente = false
    }
  }, [desde?.equipoCodigo])

  return (
    <Card
      title={
        <TituloWidget icono={<FileSearchOutlined />}>
          {tipo ? `Informe técnico - ${tipo}` : 'Informe técnico'}
        </TituloWidget>
      }
      extra={
        tipo && (
          <Button icon={<ArrowLeftOutlined />} onClick={() => setTipo(null)}>
            Elegir otro
          </Button>
        )
      }
    >
      {desde && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message={`Informe del ticket N.º ${desde.numeroTicket} (no solucionado).`}
        />
      )}
      {error && <Alert type="error" showIcon style={{ marginBottom: 16 }} message={error} />}

      {equipo && (
        <Descriptions
          title="Equipo del ticket"
          bordered
          size="small"
          column={{ xs: 1, sm: 2 }}
          style={{ marginBottom: 24 }}
        >
          <Descriptions.Item label="Equipo">{nombreDeEquipo(equipo)}</Descriptions.Item>
          <Descriptions.Item label="Tipo">{oGuion(equipo.tipo)}</Descriptions.Item>
          <Descriptions.Item label="Marca">{oGuion(equipo.marca)}</Descriptions.Item>
          <Descriptions.Item label="Modelo">{oGuion(equipo.modelo)}</Descriptions.Item>
          <Descriptions.Item label="Serie">{oGuion(equipo.serial)}</Descriptions.Item>
          <Descriptions.Item label="Responsable">
            {oGuion(equipo.responsable ?? equipo.responsableTexto)}
          </Descriptions.Item>
        </Descriptions>
      )}

      {tipo === VARIOS ? (
        <ListaVarios inicial={equipo ? nombreDeEquipo(equipo) : (desde?.equipoCodigo ?? null)} />
      ) : tipo ? (
        <Alert
          type="warning"
          showIcon
          message={`Todavía no está cargado el PDF de modelo del informe "${tipo}".`}
          description="Cuando se suba el modelo, aquí se podrá llenar y descargar para firmar."
        />
      ) : (
        <Row gutter={[16, 16]}>
          {TIPOS_INFORME.map((t) => (
            <Col key={t.nombre} xs={24} sm={12} lg={6}>
              <Card
                hoverable
                className="cuadro-informe"
                onClick={() => setTipo(t.nombre)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setTipo(t.nombre)}
              >
                <img className="cuadro-informe-imagen" src={t.imagen} alt="" />
                <div className="cuadro-informe-nombre">{t.nombre}</div>
              </Card>
            </Col>
          ))}
          {/* Último cuadro: un solo informe con varios equipos y cambios distintos */}
          <Col xs={24} sm={12} lg={6}>
            <Card
              hoverable
              className="cuadro-informe cuadro-informe-general"
              onClick={() => setTipo(VARIOS)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setTipo(VARIOS)}
            >
              <div className="cuadro-informe-general-nombre">{VARIOS}</div>
              <div className="cuadro-informe-detalle">Varios equipos con distintos cambios</div>
            </Card>
          </Col>
        </Row>
      )}
    </Card>
  )
}

export default InformeTecnico
