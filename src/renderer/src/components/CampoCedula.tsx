import { useEffect, useState } from 'react'
import { Alert, Button, Card, Input, Table, Tag, Typography } from 'antd'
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
            <Alert
              type="info"
              showIcon
              style={{ marginTop: 12 }}
              title={`Hay más de ${MAX_ENCONTRADOS} personas con ese nombre: escriba también el segundo nombre o el segundo apellido.`}
            />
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

// Campo de cedula estilo banco: solo numeros, valida el digito verificador mientras se escribe
// y, si la cedula es valida, busca a la persona en el escalafon.
function CampoCedula({ onPersona, soloVigentes = false, inicial = '' }: Props): React.JSX.Element {
  const [cedula, setCedula] = useState(inicial)
  const [porNombre, setPorNombre] = useState(false)
  // Respuesta de la base, guardada junto a la cedula que se consulto
  const [busqueda, setBusqueda] = useState<{ cedula: string; estado: Estado } | null>(null)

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

  const estado: Estado =
    revision === null
      ? { tipo: 'escribiendo' }
      : !revision.valida
        ? { tipo: 'invalida', motivo: revision.motivo }
        : busqueda?.cedula === cedula
          ? busqueda.estado
          : { tipo: 'buscando' }

  function alEscribir(texto: string): void {
    setCedula(texto.replace(/\D/g, '').slice(0, 10))
    onPersona(null)
  }

  const icono = {
    escribiendo: null,
    invalida: <CloseCircleFilled style={{ color: '#cf1322' }} />,
    buscando: <LoadingOutlined />,
    encontrada: <CheckCircleFilled style={{ color: '#389e0d' }} />,
    'no-consta': <ExclamationCircleFilled style={{ color: '#d48806' }} />,
    'no-vigente': <CloseCircleFilled style={{ color: '#cf1322' }} />,
    'encontrada-no-vigente': <ExclamationCircleFilled style={{ color: '#d48806' }} />,
    error: <CloseCircleFilled style={{ color: '#cf1322' }} />
  }[estado.tipo]

  const mensaje = {
    escribiendo: { texto: `${cedula.length}/10`, tipo: 'secondary' },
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
  }[estado.tipo] as { texto: string; tipo: 'secondary' | 'danger' | 'success' | 'warning' }

  // Mientras se busca por nombre, el campo de la cedula se esconde: se
  // usa una cosa o la otra. Al elegir a la persona o cerrar, vuelve con su cedula.
  return (
    <div>
      {!porNombre && (
        <>
          <Input
            size="large"
            value={cedula}
            onChange={(e) => alEscribir(e.target.value)}
            placeholder="0000000000"
            inputMode="numeric"
            autoComplete="off"
            autoFocus
            allowClear
            suffix={icono}
            status={
              estado.tipo === 'invalida' || estado.tipo === 'error' || estado.tipo === 'no-vigente'
                ? 'error'
                : undefined
            }
            style={{
              fontFamily: 'Consolas, "Courier New", monospace',
              fontSize: 24,
              letterSpacing: '0.35em'
            }}
          />
          <Typography.Text type={mensaje.tipo} style={{ display: 'block', marginTop: 6 }}>
            {mensaje.texto}
          </Typography.Text>
        </>
      )}
      {/* Se oculta en cuanto hay una cedula valida que consta (o se esta buscando): ya no hace falta */}
      {!['buscando', 'encontrada', 'encontrada-no-vigente'].includes(estado.tipo) && (
        <BuscarPorNombre alElegir={alEscribir} alAbrir={setPorNombre} />
      )}
    </div>
  )
}

export default CampoCedula
