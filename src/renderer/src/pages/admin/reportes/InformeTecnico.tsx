import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { Alert, Button, Card, Col, Descriptions, Row } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import discoDuro from '../../../assets/informe/disco_duro.png'
import tarjetaDeRed from '../../../assets/informe/tarjeta_de_red.png'
import fuenteDePoder from '../../../assets/informe/fuente_de_poder.png'
import mainboard from '../../../assets/informe/mainboard.png'
import type { Equipo } from '../../../../../shared/tipos'
import { nombreDeEquipo } from '../../../../../shared/inventario'
import { limpiarError } from '../../../utils/formato'

// Informe técnico de un equipo (pedido de Rosa, 2026-11-11): cuando a un equipo se le cambia una
// pieza. Se entra desde Reportes, o desde un ticket NO SOLUCIONADO (Esperando pieza), que trae su
// equipo. Los tipos se eligen en cuadros, en el orden de la hoja de Rosa. El documento de cada tipo
// sale de un PDF de modelo que Rosa va a entregar; por ahora solo se elige. No cambia la base.

// Cada tipo con la imagen que eligió Rosa
const TIPOS_INFORME = [
  { nombre: 'Cambio de disco duro', imagen: discoDuro },
  { nombre: 'Cambio de tarjeta de red', imagen: tarjetaDeRed },
  { nombre: 'Cambio de fuente de poder', imagen: fuenteDePoder },
  { nombre: 'Cambio de Mainboard', imagen: mainboard }
]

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
      title={tipo ? `Informe técnico - ${tipo}` : 'Informe técnico'}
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

      {tipo ? (
        <Alert
          type="warning"
          showIcon
          message={`Todavía no está cargado el PDF de modelo del informe "${tipo}".`}
          description="Cuando se suba el modelo, aquí se podrá llenar y descargar para firmar."
        />
      ) : (
        <Row gutter={[16, 16]}>
          {TIPOS_INFORME.map((t) => (
            <Col key={t.nombre} xs={24} sm={12}>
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
        </Row>
      )}
    </Card>
  )
}

export default InformeTecnico
