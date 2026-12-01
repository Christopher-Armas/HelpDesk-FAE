import BotonConAyuda from './BotonConAyuda'
import { useEffect, useState } from 'react'
import { Button, Alert, Card, Input, Table, Tag, Typography } from 'antd'
import {
  CheckCircleFilled,
  CloseCircleFilled,
  ExclamationCircleFilled,
  LoadingOutlined,
  SearchOutlined
} from '@ant-design/icons'
import { revisarCedula } from '../utils/cedula'
import { palabrasDeBusqueda } from '../../../shared/busquedaNombre'
import { MAX_ENCONTRADOS, type Persona, type PersonaEncontrada } from '../../../shared/tipos'

type Estado =
  | { tipo: 'escribiendo' }
  | { tipo: 'invalida'; motivo: string }
  | { tipo: 'buscando' }
  | { tipo: 'encontrada' }
  | { tipo: 'no-consta' }
  | { tipo: 'no-vigente' }
  | { tipo: 'encontrada-no-vigente' }
  | { tipo: 'error'; motivo: string }

interface Props {
  // Se llama con la persona encontrada, o con null si la cedula cambia o no consta
  onPersona: (persona: Persona | null) => void
  // Altas: quien ya no esta vigente en el escalafon (migracion 021) no puede generar tickets, asi que
  // se avisa y no se devuelve la persona. En Consulta, Modificacion y Bajas si se devuelve.
  soloVigentes?: boolean
  // Cedula con la que empieza (por ejemplo, la persona del ticket de Altas); se busca sola
  inicial?: string
  // Toma el foco al aparecer (no, si hay dos en la misma pantalla, como en Pies de firma)
  enfocar?: boolean
}

// Electron antepone "Error invoking remote method '...': Error:" al mensaje
function limpiarError(err: unknown): string {
  const texto = err instanceof Error ? err.message : String(err)
  return texto.replace(/^Error invoking remote method '[^']+': (Error: )?/, '')
}

// "¿No sabe la cedula? Buscar por nombre": por ejemplo, quien
// trae el equipo de otra persona y no sabe su cedula. Se abre aqui mismo, sin ventana: se escribe
// nombre y apellido, se elige a la persona y su cedula pasa al campo de arriba.
export function BuscarPorNombre({
  alElegir,
  alAbrir
}: {
  alElegir: (cedula: string) => void
  // Avisa cuando se abre o se cierra (CampoCedula esconde el campo de la cedula mientras tanto)
  alAbrir?: (abierto: boolean) => void
}): React.JSX.Element {
  const [abierto, setAbierto] = useState(false)
  const [texto, setTexto] = useState('')
  const [cargando, setCargando] = useState(false)
  const [resultado, setResultado] = useState<PersonaEncontrada[] | null>(null)
  const [error, setError] = useState('')

  async function buscar(): Promise<void> {
    // Mismo control que el proceso principal: se avisa aqui sin preguntar a la base
    if (palabrasDeBusqueda(texto).length < 2) {
      setResultado(null)
      setError('Escriba al menos un nombre y un apellido.')
      return
    }
    setCargando(true)
    setError('')
    try {
      setResultado(await window.api.buscarPersonasPorNombre(texto))
    } catch (err) {
      setResultado(null)
      setError(limpiarError(err))
    } finally {
      setCargando(false)
    }
  }

  function cerrar(): void {
    setAbierto(false)
    alAbrir?.(false)
    setTexto('')
    setResultado(null)
    setError('')
  }

  if (!abierto) {
    return (
      <Button
        type="link"
        icon={<SearchOutlined />}
        style={{ paddingInline: 0, marginTop: 4 }}
        onClick={() => {
          setAbierto(true)
          alAbrir?.(true)
        }}
      >
        ¿No sabe la cédula? Buscar por nombre
      </Button>
    )
  }

  const hayMas = (resultado?.length ?? 0) > MAX_ENCONTRADOS
  const filas = resultado?.slice(0, MAX_ENCONTRADOS) ?? []

  return (
    <Card
      size="small"
      title="Buscar por nombre"
      extra={
        <Button type="link" size="small" onClick={cerrar}>
          Cerrar
        </Button>
      }
      style={{ marginTop: 12 }}
    >
      <Input.Search
        value={texto}
        onChange={(e) =>
          // Siempre en mayusculas y solo letras: sin numeros ni simbolos, un solo espacio
          setTexto(
            e.target.value
              .toUpperCase()
              .replace(/[^A-ZÁÉÍÓÚÜÑ ]/g, '')
              .replace(/ {2,}/g, ' ')
              .replace(/^ /, '')
          )
        }
        onSearch={buscar}
        loading={cargando}
        enterButton="Buscar"
        placeholder="Nombre y apellido, por ejemplo: JUAN PEREZ"
        maxLength={100}
        autoFocus
        allowClear
      />

      {error && <Alert type="warning" showIcon title={error} style={{ marginTop: 12 }} />}
      {resultado && (
        <>
          {hayMas && (
            <Typography.Paragraph type="secondary" style={{ marginTop: 12 }}>
              {`Hay más de ${MAX_ENCONTRADOS} personas con ese nombre: escriba también el segundo nombre o el segundo apellido.`}
            </Typography.Paragraph>
          )}
          <Table<PersonaEncontrada>
            rowKey="cedula"
            size="small"
            style={{ marginTop: 12 }}
            dataSource={filas}
            pagination={false}
            locale={{ emptyText: 'No hay nadie con ese nombre en el escalafón.' }}
            columns={[
              { title: 'Cédula', dataIndex: 'cedula', width: 120 },
              {
                title: 'Nombres',
                dataIndex: 'nombres',
                render: (n: string, p) => (
                  <>
                    {n} {!p.vigente && <Tag color="orange">No vigente</Tag>}
                  </>
                )
              },
              { title: 'Grado', dataIndex: 'grado', width: 110 },
              { title: 'Reparto', dataIndex: 'reparto', width: 120 },
              {
                key: 'usar',
                width: 90,
                render: (_: unknown, p) => (
                  <Button
                    type="primary"
                    size="small"
                    onClick={() => {
                      alElegir(p.cedula)
                      cerrar()
                    }}
                  >
                    Usar
                  </Button>
                )
              }
            ]}
          />
        </>
      )}
    </Card>
  )
}

// Buscador de funcionario (2026-11-30, documento de arquitectura UI/UX): un solo campo de tamano
// normal donde se escribe la cedula o el apellido y nombre. Con numeros valida el digito
// verificador mientras se escribe y, si la cedula es valida, busca a la persona. Con letras, 300 ms
// despues de dejar de escribir (al menos dos palabras, como pide la base) muestra las personas que
// coinciden en una lista en la pagina, con [Usar persona]; al elegir, su cedula pasa al campo y sale
// [Cambiar].
// Reemplaza el campo grande "0000000000" y el enlace aparte "¿No sabe la cédula?".
function CampoCedula({
  onPersona,
  soloVigentes = false,
  inicial = '',
  enfocar = true
}: Props): React.JSX.Element {
  const [texto, setTexto] = useState(inicial)
  const esCedula = /^\d*$/.test(texto)
  const cedula = esCedula ? texto : ''
  // Respuesta de la base, guardada junto a la cedula que se consulto
  const [busqueda, setBusqueda] = useState<{ cedula: string; estado: Estado } | null>(null)
  // Personas encontradas por nombre, guardadas junto al texto que se busco
  const [porNombre, setPorNombre] = useState<{
    texto: string
    lista: PersonaEncontrada[]
    error?: string
  } | null>(null)

  const revision = cedula.length === 10 ? revisarCedula(cedula) : null
  const valida = revision?.valida === true

  useEffect(() => {
    if (!valida) return
    // Si se cambia la cedula antes de que responda la base, se ignora la respuesta vieja
    let vigente = true
    window.api
      .buscarPersona(cedula)
      .then((persona) => {
        if (!vigente) return
        if (persona && !persona.vigente && soloVigentes) {
          setBusqueda({ cedula, estado: { tipo: 'no-vigente' } })
          onPersona(null)
          return
        }
        const tipo = !persona
          ? 'no-consta'
          : persona.vigente
            ? 'encontrada'
            : 'encontrada-no-vigente'
        setBusqueda({ cedula, estado: { tipo } })
        onPersona(persona)
      })
      .catch((err) => {
        if (vigente) setBusqueda({ cedula, estado: { tipo: 'error', motivo: limpiarError(err) } })
      })
    return () => {
      vigente = false
    }
  }, [cedula, valida, onPersona, soloVigentes])

  const palabras = esCedula ? [] : palabrasDeBusqueda(texto)
  const suficientes = palabras.length >= 2
  useEffect(() => {
    if (esCedula || !suficientes) return
    let vigente = true
    const espera = setTimeout(() => {
      window.api
        .buscarPersonasPorNombre(texto)
        .then((lista) => {
          if (vigente) setPorNombre({ texto, lista })
        })
        .catch((err) => {
          if (vigente) setPorNombre({ texto, lista: [], error: limpiarError(err) })
        })
    }, 300)
    return () => {
      vigente = false
      clearTimeout(espera)
    }
  }, [texto, esCedula, suficientes])

  const estado: Estado =
    revision === null
      ? { tipo: 'escribiendo' }
      : !revision.valida
        ? { tipo: 'invalida', motivo: revision.motivo }
        : busqueda?.cedula === cedula
          ? busqueda.estado
          : { tipo: 'buscando' }

  function alEscribir(valor: string): void {
    // Si empieza con un numero es una cedula: solo numeros, hasta 10. Si no, un nombre: mayusculas,
    // solo letras y un espacio entre palabras.
    const limpio = valor.replace(/^\s+/, '')
    setTexto(
      /^\d/.test(limpio) || limpio === ''
        ? limpio.replace(/\D/g, '').slice(0, 10)
        : limpio
            .toUpperCase()
            .replace(/[^A-ZÁÉÍÓÚÜÑ ]/g, '')
            .replace(/ {2,}/g, ' ')
            .slice(0, 100)
    )
    onPersona(null)
  }

  const iconos: Record<Estado['tipo'], React.ReactNode> = {
    escribiendo: null,
    invalida: <CloseCircleFilled style={{ color: '#cf1322' }} />,
    buscando: <LoadingOutlined />,
    encontrada: <CheckCircleFilled style={{ color: '#389e0d' }} />,
    'no-consta': <ExclamationCircleFilled style={{ color: '#d48806' }} />,
    'no-vigente': <CloseCircleFilled style={{ color: '#cf1322' }} />,
    'encontrada-no-vigente': <ExclamationCircleFilled style={{ color: '#d48806' }} />,
    error: <CloseCircleFilled style={{ color: '#cf1322' }} />
  }

  type Mensaje = { texto: string; tipo: 'secondary' | 'danger' | 'success' | 'warning' }
  const mensajesCedula: Record<Estado['tipo'], Mensaje> = {
    escribiendo: {
      texto: cedula ? `${cedula.length}/10` : 'Escriba la cédula (10 números) o apellido y nombre.',
      tipo: 'secondary'
    },
    invalida: { texto: estado.tipo === 'invalida' ? estado.motivo : '', tipo: 'danger' },
    buscando: { texto: 'Cédula válida. Buscando en el escalafón…', tipo: 'secondary' },
    encontrada: { texto: 'Cédula válida · consta en el escalafón', tipo: 'success' },
    'no-consta': { texto: 'Cédula válida, pero no consta en el escalafón.', tipo: 'warning' },
    'no-vigente': {
      texto: 'Esta persona ya no consta en el escalafón vigente y no puede generar tickets.',
      tipo: 'danger'
    },
    'encontrada-no-vigente': {
      texto: 'Cédula válida · ya no consta en el escalafón vigente (se ven sus tickets anteriores)',
      tipo: 'warning'
    },
    error: {
      texto: `No se pudo consultar la base de datos: ${estado.tipo === 'error' ? estado.motivo : ''}`,
      tipo: 'danger'
    }
  }

  const resultado = !esCedula && porNombre?.texto === texto ? porNombre : null
  let mensaje: Mensaje
  if (esCedula) mensaje = mensajesCedula[estado.tipo]
  else if (!suficientes)
    mensaje = { texto: 'Escriba apellido y nombre para buscar en el escalafón.', tipo: 'secondary' }
  else if (!resultado) mensaje = { texto: 'Buscando en el escalafón…', tipo: 'secondary' }
  else if (resultado.error) mensaje = { texto: resultado.error, tipo: 'danger' }
  else if (resultado.lista.length === 0)
    mensaje = { texto: 'No hay nadie con ese nombre en el escalafón.', tipo: 'warning' }
  else
    mensaje = {
      texto:
        resultado.lista.length === 1
          ? 'Persona encontrada en el escalafón.'
          : 'Personas encontradas en el escalafón.',
      tipo: resultado.lista.some((p) => p.vigente) ? 'success' : 'warning'
    }

  const hayMas = (resultado?.lista.length ?? 0) > MAX_ENCONTRADOS
  const lista = resultado?.lista.slice(0, MAX_ENCONTRADOS) ?? []
  // Ya hay una persona elegida (o una cedula valida que consta): se ofrece [Cambiar]
  const elegida =
    esCedula && (estado.tipo === 'encontrada' || estado.tipo === 'encontrada-no-vigente')

  return (
    <div className="campo-funcionario">
      <Input
        size="large"
        value={texto}
        onChange={(e) => alEscribir(e.target.value)}
        placeholder="Cédula o apellido y nombre"
        aria-label="Buscar funcionario por cédula o apellidos"
        prefix={<SearchOutlined />}
        suffix={esCedula ? iconos[estado.tipo] : null}
        autoComplete="off"
        autoFocus={enfocar}
        allowClear
        readOnly={elegida}
        status={
          esCedula &&
          (estado.tipo === 'invalida' || estado.tipo === 'error' || estado.tipo === 'no-vigente')
            ? 'error'
            : undefined
        }
        style={{ maxWidth: 480 }}
      />

      <div className="campo-funcionario-pie">
        <Typography.Text type={mensaje.tipo}>{mensaje.texto}</Typography.Text>
        {elegida && (
          <BotonConAyuda
            ayuda={'Quita la persona elegida para buscar a otra por su cédula o sus apellidos.'}
            size="small"
            onClick={() => alEscribir('')}
          >
            Cambiar
          </BotonConAyuda>
        )}
      </div>
      {/* Lista en la pagina (especificacion UX, 2026-11-30): empuja el formulario hacia abajo en vez
          de flotar encima. Cada persona en dos lineas y un boton explicito, para no confundir
          homonimos. */}
      {lista.length > 0 && (
        <div className="lista-personas" role="list">
          <div className="lista-personas-titulo">
            {lista.length === 1 ? '1 persona encontrada' : `${lista.length} personas encontradas`}
          </div>
          {lista.map((p) => (
            <div className="lista-personas-fila" role="listitem" key={p.cedula}>
              <div>
                <div className="lista-personas-nombre">
                  {p.grado && p.grado !== 'SINDE' ? `${p.grado}. ${p.nombres}` : p.nombres}
                  {!p.vigente && (
                    <Tag color="orange" style={{ marginLeft: 8 }}>
                      No vigente
                    </Tag>
                  )}
                </div>
                <dl className="lista-personas-identificacion">
                  <div>
                    <dt>Cédula</dt>
                    <dd>{p.cedula}</dd>
                  </div>
                  <div>
                    <dt>Reparto</dt>
                    <dd>{p.reparto}</dd>
                  </div>
                </dl>
              </div>
              <Button onClick={() => setTexto(p.cedula)}>Usar persona</Button>
            </div>
          ))}
          {hayMas && (
            <div className="lista-personas-dato" style={{ padding: '8px 12px' }}>
              Hay más de {MAX_ENCONTRADOS}: escriba también el segundo apellido o nombre.
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default CampoCedula
