import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import {
  Button,
  Alert,
  AutoComplete,
  Card,
  Col,
  DatePicker,
  Input,
  message,
  Row,
  Select,
  Table,
  Typography
} from 'antd'
import {
  CloseOutlined,
  FilePdfOutlined,
  FileSearchOutlined,
  PlusOutlined,
  UnorderedListOutlined
} from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import dayjs, { type Dayjs } from 'dayjs'
import ImagenBase from '../../../components/ImagenBase'
import type { Equipo, InformeEmitido, TecnicoFirma } from '../../../../../shared/tipos'
import { fechaInforme, type DatosInformeTecnico } from '../../../../../shared/informeTecnico'
import { nombreDeEquipo } from '../../../../../shared/inventario'
import { fechaHora, limpiarError } from '../../../utils/formato'
import TituloWidget from '../../../components/TituloWidget'
import BotonVolver from '../../../components/BotonVolver'
import BotonConAyuda from '../../../components/BotonConAyuda'
import AyudaControl from '../../../components/AyudaControl'
import { useSesion } from '../../../utils/sesion'

// Informe tecnico de equipos (con el modelo de TICs). Se entra desde Reportes, o desde un ticket NO SOLUCIONADO (Esperando pieza), que
// trae su equipo. Se elige el tipo en un cuadro y se llena el informe con las partes del modelo
// ("Informe Tecnico.pdf"): numero, fecha, PARA, ASUNTO, antecedente, desarrollo con la Tabla nro. 1
// de equipos, conclusion, recomendacion y firma. Los tipos de una pieza ponen esa pieza en la
// tabla; GENERAL junta varios equipos con su pieza cada uno. El PDF lo arma el proceso principal
// (shared/informeTecnico.ts). No cambia la base.

// Cada tipo con su imagen y la pieza que va en la tabla
const TIPOS_INFORME = [
  { nombre: 'Cambio o Daño de Disco Duro', pieza: 'Disco Duro', imagen: 'informe_disco_duro' },
  {
    nombre: 'Cambio o Daño de Tarjeta de Red',
    pieza: 'Tarjeta de Red',
    imagen: 'informe_tarjeta_de_red'
  },
  {
    nombre: 'Cambio o Daño de Fuente de Poder',
    pieza: 'Fuente de Poder',
    imagen: 'informe_fuente_de_poder'
  },
  { nombre: 'Cambio o Daño de Mainboard', pieza: 'Mainboard', imagen: 'informe_mainboard' },
  // Agregada el 2026-11-17
  { nombre: 'Cambio o Daño de Memoria RAM', pieza: 'Memoria RAM', imagen: 'informe_memoria_ram' },
  { nombre: 'Cambio o Daño de Monitor', pieza: 'Monitor', imagen: 'informe_monitor' },
  { nombre: 'Cambio o Daño de Teclado', pieza: 'Teclado', imagen: 'informe_teclado' },
  { nombre: 'Cambio o Daño de Mouse', pieza: 'Mouse', imagen: 'informe_mouse' }
] as const

// Un solo informe con varios equipos, cada uno con su pieza
const VARIOS = 'GENERAL'
// La lista de informes emitidos (083), en la misma pantalla
const REGISTRO = 'REGISTRO'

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

// Las siglas del numero (FA-JI-H-2026-0105-O) se escriben en la hoja; salen solas las del reparto
// de quien hace el informe. El numero sigue la secuencia de esas siglas en el ano (084).

// Ya no se recuerda nada en cada PC (2026-12-10): PARA sale de la base (082) y la firma se elige
// entre los tecnicos habilitados. Se borra lo que haya quedado de antes.
try {
  localStorage.removeItem('informeTecnico')
} catch {
  // Sin acceso al almacenamiento no hay nada que borrar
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
  const siguiente = useRef(2)
  // Siglas del numero (084): salen las del reparto de quien lo hace y se pueden escribir
  const [siglas, setSiglas] = useState('')
  const [proximo, setProximo] = useState('')
  const [vuelta, setVuelta] = useState(0)
  const [fecha, setFecha] = useState<Dayjs>(dayjs())
  const [ciudad, setCiudad] = useState('Quito D.M.')
  const [paraNombre, setParaNombre] = useState('')
  const [paraCargo, setParaCargo] = useState('Director de la Administración Central FAE')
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
  const [firmaNombre, setFirmaNombre] = useState('')
  const [firmaGrado, setFirmaGrado] = useState('')
  const [firmaCargo, setFirmaCargo] = useState('Técnico Dpto. TIC DIRACE.')
  // PARA guardado (082) sale solo en cualquier PC; se puede cambiar para este informe
  useEffect(() => {
    let vigente = true
    window.api
      .datosInforme()
      .then((d) => {
        if (!vigente) return
        if (d.paraNombre) setParaNombre(d.paraNombre)
        if (d.paraCargo) setParaCargo(d.paraCargo)
      })
      .catch(() => undefined)
    return () => {
      vigente = false
    }
  }, [])
  // Quien firma se elige entre los tecnicos habilitados (2026-12-09): llena su nombre y su grado
  const [tecnicos, setTecnicos] = useState<TecnicoFirma[]>([])
  useEffect(() => {
    let vigente = true
    window.api
      .tecnicosFirmaInforme()
      .then((t) => vigente && setTecnicos(t))
      .catch(() => undefined)
    return () => {
      vigente = false
    }
  }, [])
  const [sugerencias, setSugerencias] = useState<{ value: string; label: string }[]>([])
  const encontrados = useRef(new Map<string, Equipo>())
  const [guardando, setGuardando] = useState(false)
  const [aviso, contextoAviso] = message.useMessage()

  const cambiarFila = (clave: number, cambios: Partial<Fila>): void =>
    setFilas((f) => f.map((fila) => (fila.clave === clave ? { ...fila, ...cambios } : fila)))

  // Sugerencias del inventario mientras se escribe el codigo; al elegir una, se llena la marca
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

  // Las siglas guardadas del reparto de quien lo hace salen solas, si todavia no se escribio nada
  useEffect(() => {
    let vigente = true
    window.api
      .siglasPropias()
      .then((p) => vigente && p.siglas && setSiglas((s) => s || p.siglas!))
      .catch(() => undefined)
    return () => {
      vigente = false
    }
  }, [])

  const siglasLimpias = siglas.trim().toUpperCase()
  const siglasValidas = /^[A-Z0-9]+(-[A-Z0-9]+)*$/.test(siglasLimpias)
  const anio = fecha.year()
  // El numero que tendra el informe (084): sigue la secuencia de esas siglas en el ano; sin
  // informes con esas siglas empieza en 0001. Se vuelve a pedir al cambiar las siglas, el ano o
  // despues de guardar uno. Es una vista: el numero de verdad lo aparta la base al guardar.
  useEffect(() => {
    let vigente = true
    if (!siglasValidas) {
      queueMicrotask(() => vigente && setProximo(''))
      return () => {
        vigente = false
      }
    }
    window.api
      .proximoInformeTecnico(siglasLimpias, anio)
      .then((n) => vigente && setProximo(n))
      .catch(() => vigente && setProximo(''))
    return () => {
      vigente = false
    }
  }, [siglasLimpias, siglasValidas, anio, vuelta])

  // Lo que falta para poder descargar: todos los campos son obligatorios
  const vacio = (v: string): boolean => !v.trim()
  const faltan = [
    vacio(siglas) && 'las siglas del número (como FA-JI-H)',
    !vacio(siglas) &&
      !siglasValidas &&
      'unas siglas con solo letras, números y guiones (como FA-JI-H)',
    vacio(ciudad) && 'la ciudad',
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
      // Las siglas escritas; el numero lo pone la base al guardar (084)
      codigo: siglasLimpias,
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
      // PARA queda guardado para el proximo informe de cualquier PC (082). El codigo ya no se usa:
      // son las siglas del reparto (084)
      window.api
        .recordarDatosInforme({
          codigo: '',
          paraNombre: datos.paraNombre,
          paraCargo: datos.paraCargo
        })
        .catch(() => undefined)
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

  // Un cuadro de texto que crece al escribir, con la letra de la hoja
  const texto = (
    valor: string,
    cambiar: (v: string) => void,
    filasMin = 2,
    ayuda = ''
  ): React.JSX.Element => (
    <AyudaControl ayuda={ayuda}>
      <Input.TextArea
        className="campo-hoja"
        variant="borderless"
        value={valor}
        onChange={(e) => cambiar(e.target.value)}
        autoSize={{ minRows: filasMin }}
      />
    </AyudaControl>
  )
  // Una linea de texto dentro de la hoja
  const linea = (
    valor: string,
    cambiar: (v: string) => void,
    clase = '',
    largo = 300,
    // Texto gris que dice que va en el campo vacio; no sale en el informe
    guia = ''
  ): React.JSX.Element => (
    <Input
      className={`campo-hoja ${clase}`}
      variant="borderless"
      placeholder={guia}
      value={valor}
      onChange={(e) => cambiar(e.target.value)}
      maxLength={largo}
    />
  )
  // El numero que tendra el informe, sin las siglas (las siglas se escriben al lado)
  const restoNumero = proximo ? proximo.slice(siglasLimpias.length) : `-${anio}-____-O`

  return (
    <>
      {/* Descargar arriba y fijo al bajar (2026-11-26); fuera del fondo, que tiene su propio
          desplazamiento y no lo dejaria quedarse fijo */}
      <div className="acciones-fijas hoja-acciones">
        {/* Lo que falta sale en la nota gris al pasar el mouse sobre el boton */}
        <BotonConAyuda
          ayuda={
            faltan.length > 0
              ? `Para guardar el informe falta completar: ${faltan.join(', ')}.`
              : 'Guarda en PDF el informe técnico que llenó en esta hoja, para revisarlo, imprimirlo o firmarlo.'
          }
          type="primary"
          icon={<FilePdfOutlined />}
          loading={guardando}
          disabled={faltan.length > 0}
          onClick={descargar}
        >
          Exportar PDF
        </BotonConAyuda>
      </div>
      <div className="hoja-informe-fondo">
        {contextoAviso}
        {/* La hoja como el PDF: se escribe directo en los espacios celestes */}
        <div className="hoja-informe">
          <div className="hoja-cabecera">
            <ImagenBase clave="logo_informe_tecnico" alt="" />
            <h1>FUERZA AÉREA</h1>
            <h2>DIRECCIÓN DE LA ADMINISTRACIÓN CENTRAL</h2>
            <div className="hoja-titulo">INFORME</div>
          </div>

          <div className="hoja-numero">
            Nro.{' '}
            <AyudaControl ayuda="Escriba las siglas, como FA-JI-H. El número es automático: si no hay informes con esas siglas en el año empieza en 0001, si hay sigue la secuencia. Se aparta al guardar el PDF.">
              <span>
                <Input
                  className="campo-hoja campo-codigo"
                  variant="borderless"
                  placeholder="SIGLAS"
                  aria-label="Siglas del número del informe"
                  value={siglas}
                  maxLength={30}
                  status={siglas.trim() && !siglasValidas ? 'error' : undefined}
                  onChange={(e) => setSiglas(e.target.value.toUpperCase())}
                  style={{ width: `${Math.max(siglas.length, 6) + 2}ch` }}
                />
                {restoNumero}
              </span>
            </AyudaControl>
          </div>

          <div className="hoja-fecha">
            {linea(ciudad, setCiudad, 'campo-ciudad', 60)},{' '}
            <DatePicker
              className="campo-hoja campo-fecha"
              variant="borderless"
              value={fecha}
              onChange={(f) => f && setFecha(f)}
              allowClear={false}
              suffixIcon={null}
              format={(f) => fechaInforme(f.format('YYYY-MM-DD'))}
            />
          </div>

          <div className="hoja-para">
            <b>PARA:</b>
            <div>
              {linea(paraNombre, setParaNombre, '', 300, 'Grado y nombre (opcional)')}
              {linea(paraCargo, setParaCargo, 'campo-mayusculas', 300, 'Su cargo')}
            </div>
            <b>ASUNTO:</b>
            <div className="hoja-asunto">
              {linea(asunto, setAsunto, '', 300, 'De qué trata el informe')}
              <span>. -</span>
            </div>
          </div>

          <h3>
            <span>1.</span>ANTECEDENTE
          </h3>
          <div className="hoja-seccion hoja-vineta">
            <span>•</span>
            {texto(
              antecedente,
              setAntecedente,
              2,
              'Explique qué solicitud o hecho motivó la revisión técnica. La hoja ya incluye la viñeta inicial.'
            )}
          </div>

          <h3>
            <span>2.</span>DESARROLLO
          </h3>
          <div className="hoja-seccion">
            {texto(
              desarrollo,
              setDesarrollo,
              2,
              'Describa la revisión realizada, los equipos examinados y los hallazgos que sustentan el informe.'
            )}
          </div>
          <div className="hoja-seccion hoja-tabla-titulo">Tabla nro. 1</div>
          <table className="hoja-tabla">
            <colgroup>
              <col style={{ width: '7%' }} />
              <col style={{ width: '22%' }} />
              <col style={{ width: '24%' }} />
              <col style={{ width: '20%' }} />
              <col style={{ width: '27%' }} />
            </colgroup>
            <thead>
              <tr>
                <th>ORD.</th>
                <th>CÓDIGO DEL BIEN</th>
                <th>EQUIPO</th>
                <th>MARCA / MODELO</th>
                <th>NOVEDAD</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f, i) => (
                <tr key={f.clave}>
                  <td className="hoja-ord">
                    {i + 1}
                    {filas.length > 1 && (
                      <BotonConAyuda
                        ayuda="Quita esta fila del informe que está preparando; no elimina el equipo del inventario."
                        type="text"
                        size="small"
                        className="hoja-quitar"
                        icon={<CloseOutlined />}
                        aria-label="Quitar este equipo"
                        onClick={() => setFilas((x) => x.filter((y) => y.clave !== f.clave))}
                      />
                    )}
                  </td>
                  <td>
                    <AyudaControl ayuda="Identificador del equipo que se analiza. Puede buscar una coincidencia del inventario para completar su marca y modelo.">
                      <AutoComplete
                        className="campo-hoja"
                        variant="borderless"
                        style={{ width: '100%' }}
                        value={f.codigo}
                        options={sugerencias}
                        onSearch={sugerir}
                        onChange={(v) => cambiarFila(f.clave, { codigo: v })}
                        onSelect={(v: string) => {
                          const e = encontrados.current.get(v)
                          if (e && !f.marcaModelo) {
                            cambiarFila(f.clave, { marcaModelo: marcaModeloDe(e) })
                          }
                        }}
                      />
                    </AyudaControl>
                  </td>
                  <td>
                    {pieza ? (
                      pieza.toUpperCase()
                    ) : (
                      <Select
                        className="campo-hoja"
                        variant="borderless"
                        style={{ width: '100%' }}
                        value={f.equipo || undefined}
                        onChange={(v) => cambiarFila(f.clave, { equipo: v })}
                        options={TIPOS_INFORME.map((t) => ({
                          value: t.pieza,
                          label: t.pieza.toUpperCase()
                        }))}
                      />
                    )}
                  </td>
                  <td>
                    <Input.TextArea
                      className="campo-hoja"
                      variant="borderless"
                      value={f.marcaModelo}
                      onChange={(e) => cambiarFila(f.clave, { marcaModelo: e.target.value })}
                      autoSize={{ minRows: 1 }}
                    />
                  </td>
                  <td>
                    <Input.TextArea
                      className="campo-hoja"
                      variant="borderless"
                      value={f.novedad}
                      onChange={(e) => cambiarFila(f.clave, { novedad: e.target.value })}
                      autoSize={{ minRows: 1 }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <BotonConAyuda
            ayuda="Agrega una fila de equipo al informe; no registra una computadora nueva en el inventario."
            size="small"
            icon={<PlusOutlined />}
            className="hoja-agregar"
            onClick={() => {
              const clave = siguiente.current++
              setFilas((f) => [
                ...f,
                { clave, codigo: '', equipo: pieza ?? '', marcaModelo: '', novedad: '' }
              ])
            }}
          >
            Agregar equipo
          </BotonConAyuda>
          <div className="hoja-seccion">
            {texto(
              analisis,
              setAnalisis,
              3,
              'Explique qué significan los hallazgos de la tabla y por qué sustentan el criterio técnico.'
            )}
          </div>

          <h3>
            <span>3.</span>CONCLUSIÓN
          </h3>
          <div className="hoja-seccion">
            {texto(
              conclusion,
              setConclusion,
              3,
              'Resuma el resultado de la revisión y el estado técnico del equipo, de acuerdo con los hallazgos.'
            )}
          </div>

          <h3>
            <span>4.</span>RECOMENDACIÓN
          </h3>
          <div className="hoja-seccion">
            {texto(
              recomendacion,
              setRecomendacion,
              3,
              'Indique la acción que recomienda: reparar, reemplazar una pieza u otra medida respaldada por el análisis.'
            )}
          </div>

          <div className="hoja-firma">
            {/* Elegir quien firma entre los tecnicos habilitados: llena su nombre y su grado.
                No sale en el PDF. */}
            <AyudaControl ayuda="Elija al técnico que firma: se llenan su nombre y su grado. Solo salen los técnicos habilitados.">
              <Select
                className="hoja-buscar-firma"
                showSearch
                allowClear
                placeholder="Buscar técnico que firma"
                optionFilterProp="label"
                value={null}
                options={tecnicos.map((t) => ({
                  value: t.id,
                  label: [t.grado, t.nombre].filter(Boolean).join(' ')
                }))}
                onChange={(id) => {
                  const t = tecnicos.find((x) => x.id === id)
                  if (!t) return
                  setFirmaNombre(t.nombre.toUpperCase())
                  setFirmaGrado(t.grado ? `${t.grado}.` : '')
                }}
                notFoundContent="No hay técnicos habilitados con ese nombre"
              />
            </AyudaControl>
            {linea(firmaNombre, setFirmaNombre, '', 300, 'Nombre de quien firma')}
            {linea(firmaGrado, setFirmaGrado, '', 300, 'Grado de quien firma')}
            {linea(
              firmaCargo,
              setFirmaCargo,
              'campo-mayusculas campo-negrita',
              300,
              'Cargo de quien firma'
            )}
          </div>
        </div>
      </div>
    </>
  )
}

// Registro de informes (083): los informes tecnicos emitidos, con su numero, a quien iba, quien lo
// firmo, los equipos y quien lo genero. Solo para ver.
const columnasRegistro: ColumnsType<InformeEmitido> = [
  { title: 'Nro.', dataIndex: 'numero', width: 190 },
  { title: 'Fecha', dataIndex: 'fecha', width: 150, render: (f: string) => fechaHora(f) },
  { title: 'Asunto', dataIndex: 'asunto', ellipsis: true },
  {
    title: 'Equipos',
    dataIndex: 'equipos',
    ellipsis: true,
    render: (t: string | null) => t || '-'
  },
  { title: 'Firma', dataIndex: 'firma', ellipsis: true, render: (t: string | null) => t || '-' },
  { title: 'Para', dataIndex: 'para', ellipsis: true, render: (t: string | null) => t || '-' },
  {
    title: 'Generado por',
    dataIndex: 'usuario',
    width: 150,
    ellipsis: true,
    render: (u: string | null, f) => [u, f.pc].filter(Boolean).join(' / ')
  }
]

function RegistroInformes(): React.JSX.Element {
  const [informes, setInformes] = useState<InformeEmitido[] | null>(null)
  const [texto, setTexto] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let vigente = true
    window.api
      .informesEmitidos()
      .then((l) => vigente && setInformes(l))
      .catch((err) => vigente && setError(limpiarError(err)))
    return () => {
      vigente = false
    }
  }, [])

  const buscado = texto.trim().toLowerCase()
  const filas = (informes ?? []).filter(
    (i) =>
      !buscado ||
      [i.numero, i.asunto, i.equipos, i.firma, i.para, i.usuario, i.pc].some((v) =>
        (v ?? '').toLowerCase().includes(buscado)
      )
  )

  return (
    <>
      {error && <Alert type="error" showIcon style={{ marginBottom: 16 }} title={error} />}
      <Input.Search
        allowClear
        placeholder="Buscar por número, asunto, equipo, firma o PC"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        style={{ maxWidth: 420, marginBottom: 16 }}
      />
      <Table
        rowKey="id"
        size="middle"
        tableLayout="fixed"
        scroll={{ x: 1100 }}
        loading={informes === null && !error}
        columns={columnasRegistro}
        dataSource={filas}
        pagination={{ pageSize: 15, showSizeChanger: false }}
        locale={{ emptyText: 'Todavía no se ha emitido ningún informe técnico.' }}
      />
    </>
  )
}

function InformeTecnico(): React.JSX.Element {
  const desde = (useLocation().state as { desdeTicket?: DesdeTicket } | null)?.desdeTicket ?? null
  const [equipo, setEquipo] = useState<Equipo | null>(null)
  const [tipo, setTipo] = useState<string | null>(null)
  const [error, setError] = useState('')
  // Los tecnicos tambien hacen informes (084); el Registro de informes es del administrador
  const esAdmin = useSesion()?.rol === 'admin'

  // Desde un ticket: se trae su equipo por el codigo del bien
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
          {tipo === REGISTRO
            ? 'Registro de informes'
            : tipo
              ? `Informe técnico - ${tipo}`
              : 'Informe técnico'}
        </TituloWidget>
      }
      extra={
        tipo ? (
          <BotonVolver
            texto={tipo === REGISTRO ? 'Volver' : 'Elegir otro'}
            onClick={() => setTipo(null)}
          />
        ) : (
          esAdmin && (
            <BotonConAyuda
              ayuda="Lista de los informes técnicos emitidos, con su número, fecha, equipos, firma y quién los generó."
              icon={<UnorderedListOutlined />}
              onClick={() => setTipo(REGISTRO)}
            >
              Registro de informes
            </BotonConAyuda>
          )
        )
      }
    >
      {desde && (
        <Typography.Paragraph type="secondary" style={{ marginBottom: 16 }}>
          {`Informe del ticket N.º ${desde.numeroTicket} (no solucionado): su equipo ya está en la tabla.`}
        </Typography.Paragraph>
      )}
      {error && <Alert type="error" showIcon style={{ marginBottom: 16 }} message={error} />}

      {tipo === REGISTRO ? (
        <RegistroInformes />
      ) : tipo ? (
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
                <ImagenBase className="cuadro-informe-imagen" clave={t.imagen} alt="" />
                <div className="cuadro-informe-nombre">{t.nombre}</div>
              </Card>
            </Col>
          ))}
          {/* Ultimo cuadro: un solo informe con varios equipos y piezas distintas */}
          <Col xs={24} sm={12} lg={8}>
            <Card
              hoverable
              className="cuadro-informe cuadro-informe-general"
              onClick={() => setTipo(VARIOS)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setTipo(VARIOS)}
            >
              <div className="cuadro-informe-general-nombre">Informe múltiple</div>
              <div className="cuadro-informe-detalle">Varios componentes</div>
            </Card>
          </Col>
        </Row>
      )}
    </Card>
  )
}

export default InformeTecnico
