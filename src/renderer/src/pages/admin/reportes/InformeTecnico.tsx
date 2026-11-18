import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import {
  Alert,
  AutoComplete,
  Button,
  Card,
  Col,
  DatePicker,
  Divider,
  Form,
  Input,
  message,
  Row,
  Select,
  Table
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import {
  ArrowLeftOutlined,
  CloseOutlined,
  FilePdfOutlined,
  FileSearchOutlined,
  PlusOutlined
} from '@ant-design/icons'
import dayjs, { type Dayjs } from 'dayjs'
import discoDuro from '../../../assets/informe/disco_duro.png'
import tarjetaDeRed from '../../../assets/informe/tarjeta_de_red.png'
import fuenteDePoder from '../../../assets/informe/fuente_de_poder.png'
import mainboard from '../../../assets/informe/mainboard.png'
import memoriaRam from '../../../assets/informe/memoria_ram.png'
import monitor from '../../../assets/informe/monitor.png'
import teclado from '../../../assets/informe/teclado.png'
import mouse from '../../../assets/informe/mouse.png'
import type { Equipo } from '../../../../../shared/tipos'
import type { DatosInformeTecnico } from '../../../../../shared/informeTecnico'
import { nombreDeEquipo } from '../../../../../shared/inventario'
import { limpiarError } from '../../../utils/formato'
import TituloWidget from '../../../components/TituloWidget'

// Informe técnico de equipos (pedido de Rosa, 2026-11-11; con el modelo de TICs desde el
// 2026-11-16). Se entra desde Reportes, o desde un ticket NO SOLUCIONADO (Esperando pieza), que
// trae su equipo. Se elige el tipo en un cuadro y se llena el informe con las partes del modelo
// ("Informe Tecnico.pdf"): número, fecha, PARA, ASUNTO, antecedente, desarrollo con la Tabla nro. 1
// de equipos, conclusión, recomendación y firma. Los tipos de una pieza ponen esa pieza en la
// tabla; GENERAL junta varios equipos con su pieza cada uno. El PDF lo arma el proceso principal
// (shared/informeTecnico.ts). No cambia la base.

// Cada tipo con la imagen que eligió Rosa y la pieza que va en la tabla
const TIPOS_INFORME = [
  { nombre: 'Cambio o Daño de Disco Duro', pieza: 'Disco Duro', imagen: discoDuro },
  { nombre: 'Cambio o Daño de Tarjeta de Red', pieza: 'Tarjeta de Red', imagen: tarjetaDeRed },
  { nombre: 'Cambio o Daño de Fuente de Poder', pieza: 'Fuente de Poder', imagen: fuenteDePoder },
  { nombre: 'Cambio o Daño de Mainboard', pieza: 'Mainboard', imagen: mainboard },
  // Agregada el 2026-11-17 (Rosa)
  { nombre: 'Cambio o Daño de Memoria RAM', pieza: 'Memoria RAM', imagen: memoriaRam },
  { nombre: 'Cambio o Daño de Monitor', pieza: 'Monitor', imagen: monitor },
  { nombre: 'Cambio o Daño de Teclado', pieza: 'Teclado', imagen: teclado },
  { nombre: 'Cambio o Daño de Mouse', pieza: 'Mouse', imagen: mouse }
]

// Un solo informe con varios equipos, cada uno con su pieza (Rosa, 2026-11-11)
const VARIOS = 'GENERAL'

// Lo que manda el ticket NO SOLUCIONADO al abrir el informe
export interface DesdeTicket {
  numeroTicket: string
  equipoCodigo: string | null
}

interface Fila {
  clave: number
  codigo: string
  equipo: string
  marcaModelo: string
  novedad: string
}

// Lo que se recuerda en esta PC para el próximo informe (no son datos de la base)
const RECORDAR = [
  'codigo',
  'paraNombre',
  'paraCargo',
  'firmaNombre',
  'firmaGrado',
  'firmaCargo'
] as const
type Recordado = Partial<Record<(typeof RECORDAR)[number], string>>
const leerRecordado = (): Recordado => {
  try {
    return JSON.parse(localStorage.getItem('informeTecnico') ?? '{}') as Recordado
  } catch {
    return {}
  }
}

// Marca y modelo como en la tabla del modelo: "modelo / marca"
const marcaModeloDe = (e: Equipo): string => [e.modelo, e.marca].filter(Boolean).join(' / ')

function FormularioInforme({
  pieza,
  equipoInicial
}: {
  // La pieza del tipo elegido, o null en GENERAL
  pieza: string | null
  equipoInicial: Equipo | null
}): React.JSX.Element {
  const recordado = leerRecordado()
  const siguiente = useRef(2)
  // El código lo escribe el técnico (FA-JI-H); el año y el número los pone la app al guardar (046)
  const [codigo, setCodigo] = useState(recordado.codigo ?? '')
  const [proximo, setProximo] = useState('')
  const [vuelta, setVuelta] = useState(0)
  const [fecha, setFecha] = useState<Dayjs>(dayjs())
  const [ciudad, setCiudad] = useState('Quito D.M.')
  const [paraNombre, setParaNombre] = useState(recordado.paraNombre ?? '')
  const [paraCargo, setParaCargo] = useState(
    recordado.paraCargo ?? 'Director de la Administración Central FAE'
  )
  const [asunto, setAsunto] = useState(
    pieza ? `Informe técnico ${pieza}` : 'Informe técnico de equipos'
  )
  const [antecedente, setAntecedente] = useState('')
  const [desarrollo, setDesarrollo] = useState('')
  const [filas, setFilas] = useState<Fila[]>([
    {
      clave: 1,
      codigo: equipoInicial ? (equipoInicial.codigo ?? nombreDeEquipo(equipoInicial)) : '',
      equipo: pieza ?? '',
      marcaModelo: equipoInicial ? marcaModeloDe(equipoInicial) : '',
      novedad: ''
    }
  ])
  const [analisis, setAnalisis] = useState('')
  const [conclusion, setConclusion] = useState('')
  const [recomendacion, setRecomendacion] = useState('')
  const [firmaNombre, setFirmaNombre] = useState(recordado.firmaNombre ?? '')
  const [firmaGrado, setFirmaGrado] = useState(recordado.firmaGrado ?? '')
  const [firmaCargo, setFirmaCargo] = useState(recordado.firmaCargo ?? 'Técnico Dpto. TIC DIRACE.')
  const [sugerencias, setSugerencias] = useState<{ value: string; label: string }[]>([])
  const encontrados = useRef(new Map<string, Equipo>())
  const [guardando, setGuardando] = useState(false)
  const [aviso, contextoAviso] = message.useMessage()

  const cambiarFila = (clave: number, cambios: Partial<Fila>): void =>
    setFilas((f) => f.map((fila) => (fila.clave === clave ? { ...fila, ...cambios } : fila)))

  // Sugerencias del inventario mientras se escribe el código; al elegir una, se llena la marca
  const sugerir = (texto: string): void => {
    if (texto.trim().length < 2) {
      setSugerencias([])
      return
    }
    window.api
      .buscarEquiposParaTicket(texto.trim())
      .then((equipos) => {
        encontrados.current = new Map(equipos.map((e) => [e.codigo ?? nombreDeEquipo(e), e]))
        setSugerencias(
          equipos.slice(0, 10).map((e) => ({
            value: e.codigo ?? nombreDeEquipo(e),
            label: [nombreDeEquipo(e), [e.marca, e.modelo].filter(Boolean).join(' ')]
              .filter(Boolean)
              .join(' - ')
          }))
        )
      })
      .catch(() => setSugerencias([]))
  }

  const columnas: ColumnsType<Fila> = [
    { title: 'ORD.', key: 'ord', width: 60, render: (_: unknown, __: Fila, i) => i + 1 },
    {
      title: 'CÓDIGO DEL BIEN',
      key: 'codigo',
      width: 190,
      render: (_: unknown, f) => (
        <AutoComplete
          style={{ width: '100%' }}
          value={f.codigo}
          options={sugerencias}
          onSearch={sugerir}
          onChange={(v) => cambiarFila(f.clave, { codigo: v })}
          onSelect={(v: string) => {
            const e = encontrados.current.get(v)
            if (e && !f.marcaModelo) cambiarFila(f.clave, { marcaModelo: marcaModeloDe(e) })
          }}
        />
      )
    },
    {
      title: 'EQUIPO',
      key: 'equipo',
      width: 190,
      render: (_: unknown, f) =>
        pieza ? (
          <b>{pieza.toUpperCase()}</b>
        ) : (
          <Select
            style={{ width: '100%' }}
            value={f.equipo || undefined}
            onChange={(v) => cambiarFila(f.clave, { equipo: v })}
            options={TIPOS_INFORME.map((t) => ({ value: t.pieza, label: t.pieza }))}
          />
        )
    },
    {
      title: 'MARCA / MODELO',
      key: 'marca',
      width: 190,
      render: (_: unknown, f) => (
        <Input
          value={f.marcaModelo}
          onChange={(e) => cambiarFila(f.clave, { marcaModelo: e.target.value })}
        />
      )
    },
    {
      title: 'NOVEDAD',
      key: 'novedad',
      render: (_: unknown, f) => (
        <Input.TextArea
          value={f.novedad}
          onChange={(e) => cambiarFila(f.clave, { novedad: e.target.value })}
          autoSize={{ minRows: 1, maxRows: 4 }}
        />
      )
    },
    {
      title: '',
      key: 'quitar',
      width: 50,
      render: (_: unknown, f) => (
        <Button
          type="text"
          icon={<CloseOutlined />}
          aria-label="Quitar este equipo"
          disabled={filas.length === 1}
          onClick={() => setFilas((x) => x.filter((y) => y.clave !== f.clave))}
        />
      )
    }
  ]

  const codigoValido = /^[A-Z0-9]+(-[A-Z0-9]+)*$/.test(codigo.trim())
  const anio = fecha.year()
  // El número que tendrá el informe (046): se vuelve a pedir al cambiar el código, el año o después
  // de guardar uno. Es una vista: el número de verdad lo aparta la base al guardar.
  useEffect(() => {
    let vigente = true
    if (!codigoValido) {
      Promise.resolve().then(() => vigente && setProximo(''))
      return () => {
        vigente = false
      }
    }
    window.api
      .proximoInformeTecnico(codigo.trim(), anio)
      .then((n) => vigente && setProximo(n))
      .catch(() => vigente && setProximo(''))
    return () => {
      vigente = false
    }
  }, [codigo, codigoValido, anio, vuelta])

  // Lo que falta para poder descargar: todos los campos son obligatorios (Rosa, 2026-11-16)
  const vacio = (v: string): boolean => !v.trim()
  const faltan = [
    vacio(codigo) && 'el código del informe',
    !vacio(codigo) && !codigoValido && 'un código con solo letras, cifras y guiones (como FA-JI-H)',
    vacio(ciudad) && 'la ciudad',
    vacio(paraNombre) && 'el nombre de PARA',
    vacio(paraCargo) && 'el cargo de PARA',
    vacio(asunto) && 'el asunto',
    vacio(antecedente) && 'el antecedente',
    vacio(desarrollo) && 'el desarrollo',
    filas.some((f) => [f.codigo, f.equipo, f.marcaModelo, f.novedad].some(vacio)) &&
      'el código, el equipo, la marca y modelo y la novedad de cada fila de la tabla',
    vacio(analisis) && 'el párrafo de debajo de la tabla',
    vacio(conclusion) && 'la conclusión',
    vacio(recomendacion) && 'la recomendación',
    vacio(firmaNombre) && 'el nombre de quien firma',
    vacio(firmaGrado) && 'el grado de quien firma',
    vacio(firmaCargo) && 'el cargo de quien firma'
  ].filter(Boolean) as string[]

  async function descargar(): Promise<void> {
    const datos: DatosInformeTecnico = {
      codigo: codigo.trim().toUpperCase(),
      numero: '',
      fecha: fecha.format('YYYY-MM-DD'),
      ciudad: ciudad.trim(),
      paraNombre: paraNombre.trim(),
      paraCargo: paraCargo.trim(),
      asunto: asunto.trim(),
      antecedente,
      desarrollo,
      equipos: filas.map(({ codigo, equipo, marcaModelo, novedad }) => ({
        codigo: codigo.trim(),
        equipo: equipo.trim(),
        marcaModelo: marcaModelo.trim(),
        novedad: novedad.trim()
      })),
      analisis,
      conclusion,
      recomendacion,
      firmaNombre: firmaNombre.trim(),
      firmaGrado: firmaGrado.trim(),
      firmaCargo: firmaCargo.trim()
    }
    setGuardando(true)
    try {
      const ruta = await window.api.informeTecnicoPdf(datos)
      if (!ruta) return
      setVuelta((v) => v + 1)
      // Se recuerdan PARA y la firma para el próximo informe, solo en esta PC
      try {
        localStorage.setItem(
          'informeTecnico',
          JSON.stringify(Object.fromEntries(RECORDAR.map((k) => [k, datos[k]])))
        )
      } catch {
        // Si no se puede guardar, solo no se recuerda
      }
      aviso.success({
        content: (
          <>
            Informe guardado.{' '}
            <Button type="link" size="small" onClick={() => window.api.abrirArchivo(ruta)}>
              Abrir
            </Button>
          </>
        ),
        duration: 8
      })
    } catch (err) {
      aviso.error(`No se pudo guardar el informe: ${limpiarError(err)}`)
    } finally {
      setGuardando(false)
    }
  }

  const texto = (valor: string, cambiar: (v: string) => void, filasMin = 3): React.JSX.Element => (
    <Input.TextArea
      value={valor}
      onChange={(e) => cambiar(e.target.value)}
      autoSize={{ minRows: filasMin }}
    />
  )

  return (
    <Form layout="vertical">
      {contextoAviso}
      <Row gutter={16}>
        <Col xs={24} md={10}>
          <Form.Item label="Código" required>
            <Input
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.toUpperCase())}
              maxLength={30}
            />
          </Form.Item>
          {proximo && (
            <div className="numero-informe">
              Número del informe: <b>{proximo}</b>
            </div>
          )}
        </Col>
        <Col xs={12} md={7}>
          <Form.Item label="Ciudad" required>
            <Input value={ciudad} onChange={(e) => setCiudad(e.target.value)} />
          </Form.Item>
        </Col>
        <Col xs={12} md={7}>
          <Form.Item label="Fecha" required>
            <DatePicker
              style={{ width: '100%' }}
              value={fecha}
              onChange={(f) => f && setFecha(f)}
              allowClear={false}
              format="DD/MM/YYYY"
            />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item label="PARA: nombre" required>
            <Input value={paraNombre} onChange={(e) => setParaNombre(e.target.value)} />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item label="PARA: cargo" required>
            <Input value={paraCargo} onChange={(e) => setParaCargo(e.target.value)} />
          </Form.Item>
        </Col>
        <Col xs={24}>
          <Form.Item label="ASUNTO" required>
            <Input value={asunto} onChange={(e) => setAsunto(e.target.value)} />
          </Form.Item>
        </Col>
      </Row>

      <Divider titlePlacement="start">1. Antecedente</Divider>
      <Form.Item required>{texto(antecedente, setAntecedente, 2)}</Form.Item>

      <Divider titlePlacement="start">2. Desarrollo</Divider>
      <Form.Item required>{texto(desarrollo, setDesarrollo, 2)}</Form.Item>
      <Form.Item label="Tabla nro. 1" required>
        <Table
          className="widget-tabla"
          size="small"
          rowKey="clave"
          pagination={false}
          tableLayout="fixed"
          dataSource={filas}
          columns={columnas}
          scroll={{ x: 900 }}
        />
        <Button
          icon={<PlusOutlined />}
          style={{ marginTop: 8 }}
          onClick={() => {
            const clave = siguiente.current++
            setFilas((f) => [
              ...f,
              { clave, codigo: '', equipo: pieza ?? '', marcaModelo: '', novedad: '' }
            ])
          }}
        >
          Agregar equipo
        </Button>
      </Form.Item>
      <Form.Item label="Revisión del equipo" required>
        {texto(analisis, setAnalisis)}
      </Form.Item>

      <Divider titlePlacement="start">3. Conclusión</Divider>
      <Form.Item required>{texto(conclusion, setConclusion)}</Form.Item>

      <Divider titlePlacement="start">4. Recomendación</Divider>
      <Form.Item required>{texto(recomendacion, setRecomendacion)}</Form.Item>

      <Divider titlePlacement="start">Firma</Divider>
      <Row gutter={16}>
        <Col xs={24} md={8}>
          <Form.Item label="Nombre" required>
            <Input value={firmaNombre} onChange={(e) => setFirmaNombre(e.target.value)} />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item label="Grado" required>
            <Input value={firmaGrado} onChange={(e) => setFirmaGrado(e.target.value)} />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item label="Cargo" required>
            <Input value={firmaCargo} onChange={(e) => setFirmaCargo(e.target.value)} />
          </Form.Item>
        </Col>
      </Row>

      {faltan.length > 0 && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message={`Para descargar falta: ${faltan.join(', ')}.`}
        />
      )}
      <Button
        type="primary"
        icon={<FilePdfOutlined />}
        loading={guardando}
        disabled={faltan.length > 0}
        onClick={descargar}
      >
        Descargar PDF
      </Button>
    </Form>
  )
}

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

  const elegido = TIPOS_INFORME.find((t) => t.nombre === tipo)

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
          message={`Informe del ticket N.º ${desde.numeroTicket} (no solucionado): su equipo ya está en la tabla.`}
        />
      )}
      {error && <Alert type="error" showIcon style={{ marginBottom: 16 }} message={error} />}

      {tipo ? (
        // key: al cambiar de tipo el formulario empieza de nuevo
        <FormularioInforme
          key={tipo}
          pieza={tipo === VARIOS ? null : (elegido?.pieza ?? null)}
          equipoInicial={equipo}
        />
      ) : (
        <Row gutter={[16, 16]}>
          {TIPOS_INFORME.map((t) => (
            <Col key={t.nombre} xs={24} sm={12} lg={8}>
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
          {/* Último cuadro: un solo informe con varios equipos y piezas distintas */}
          <Col xs={24} sm={12} lg={8}>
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
