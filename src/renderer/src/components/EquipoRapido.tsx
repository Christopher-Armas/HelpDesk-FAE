import BotonConAyuda from './BotonConAyuda'
import EtiquetaConAyuda from './EtiquetaConAyuda'
import AyudaControl from './AyudaControl'
import { useEffect, useId, useState } from 'react'
import { Button, Alert, Card, Collapse, Input, Radio, Select, Space } from 'antd'
import { CloseOutlined, PlusOutlined } from '@ant-design/icons'
import type { DatosEquipoNuevo, Equipo, ItemEscalafon } from '../../../shared/tipos'
import { limpiarError } from '../utils/formato'
import './EquipoRapido.css'

// Registro de equipo con valores comunes y "Otro" para escribir. Primero se identifica el tipo,
// la marca y el custodio; los detalles tecnicos desconocidos pueden completarse despues.
// El reparto del inventario se elige por separado del reparto de la persona.

const OTRO = '__otro'
const MARCA_DESCONOCIDA = 'No se sabe'

const AYUDAS_RAPIDAS: Partial<Record<string, string>> = {
  'Reparto del equipo':
    'Inventario al que pertenece el equipo. Puede ser distinto del reparto de quien lo utiliza.',
  'Nombre en la red':
    'Nombre con el que la computadora se identifica en la red. En Windows aparece como nombre del dispositivo.',
  'Código del bien (opcional)':
    'Identificador de bodega o contabilidad, si lo tiene. El sistema genera por separado el código TIC de soporte.',
  'Número de serie (opcional)':
    'Está en la etiqueta del fabricante, normalmente junto a S/N o Serial. Si no puede identificarlo, deje el campo vacío.',
  Procesador:
    'Elija la familia y complete el modelo exacto si lo conoce, por ejemplo Core i5 y 7500.',
  'Memoria RAM (GB)':
    'Cantidad de memoria RAM, expresada en GB. Es distinta de la capacidad del disco.',
  Disco:
    'SSD es una unidad de estado sólido y HDD es un disco duro. Registre solo el tipo o la capacidad que conozca. Agregar otro disco corresponde a otra unidad de la misma computadora.',
  Discos:
    'Registre por separado el tipo y la capacidad que conozca de cada unidad. SSD es una unidad de estado sólido y HDD es un disco duro.'
}

interface Disco {
  id: number
  tipo: '' | 'SSD' | 'HDD'
  capacidad: string
}

// Familias de procesador mas comunes; se puede completar el modelo exacto si se conoce.
const FAMILIAS = [
  'Core i3',
  'Core i5',
  'Core i7',
  'Core i9',
  'Ryzen 3',
  'Ryzen 5',
  'Ryzen 7',
  'Pentium',
  'Celeron',
  'Core 2 Duo'
]

// Una fila del formulario: la etiqueta a la izquierda, siempre del mismo ancho, y los botones a la
// derecha (2026-11-10: dentro del formulario de Altas un Form propio dejaba espacios enormes)
function Fila({
  etiqueta,
  obligatoria = false,
  children
}: {
  etiqueta: string
  obligatoria?: boolean
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="equipo-rapido-fila">
      <span className="equipo-rapido-etiqueta">
        {obligatoria && (
          <span className="equipo-dato-obligatorio" aria-hidden="true">
            *
          </span>
        )}
        <EtiquetaConAyuda ayuda={AYUDAS_RAPIDAS[etiqueta]}>{etiqueta}</EtiquetaConAyuda>
      </span>
      <div className="equipo-rapido-controles">{children}</div>
    </div>
  )
}

// Una fila de botones con los valores comunes y "Otro", que abre un campo para escribir
function Opciones({
  valores,
  valor,
  onChange,
  sufijo = '',
  ancho = 280,
  queEscribir = 'Escriba',
  etiqueta,
  etiquetas,
  obligatoria = false
}: {
  valores: string[]
  valor: string
  onChange: (v: string) => void
  sufijo?: string
  ancho?: number
  // Lo que dice el cuadro de "Otro" cuando esta vacio: "Escriba el procesador"
  queEscribir?: string
  etiqueta?: string
  etiquetas?: Record<string, string>
  obligatoria?: boolean
}): React.JSX.Element {
  const conSufijo = (v: string): string => (sufijo ? `${v} ${sufijo}` : v)
  const esComun = valores.some((v) => conSufijo(v) === valor)
  const [otro, setOtro] = useState(!esComun && valor !== '')
  return (
    <div className="equipo-opciones">
      <Radio.Group
        role="radiogroup"
        aria-label={etiqueta}
        aria-required={obligatoria}
        optionType="button"
        buttonStyle="solid"
        value={otro ? OTRO : esComun ? valor : undefined}
        onChange={(e) => {
          if (e.target.value === OTRO) {
            setOtro(true)
            onChange('')
          } else {
            setOtro(false)
            onChange(e.target.value)
          }
        }}
        options={[
          ...valores.map((v) => ({ value: conSufijo(v), label: etiquetas?.[v] ?? v })),
          { value: OTRO, label: 'Otro' }
        ]}
      />
      {otro && (
        <Input
          autoFocus
          aria-label={etiqueta ? `${etiqueta}: otro valor` : queEscribir}
          style={{ width: ancho, maxWidth: '100%' }}
          value={valor}
          suffix={sufijo || undefined}
          onChange={(e) => onChange(e.target.value)}
          placeholder={queEscribir}
        />
      )}
    </div>
  )
}

const VACIO: DatosEquipoNuevo = {
  codigo: '',
  serial: '',
  nombre: '',
  tipo: '',
  propiedad: 'INSTITUCIONAL',
  marca: '',
  modelo: '',
  procesador: '',
  memoria: '',
  almacenamiento: '',
  sistema: '',
  ip: '',
  mac: ''
}

function EquipoRapido({
  cedula,
  bodegaId,
  repartoSugerido,
  alGuardar,
  alCancelar
}: {
  // Custodio: una persona (cedula) o, si todavia no se sabe a quien, la bodega (2026-12-01)
  cedula: string
  bodegaId?: number
  // De que inventario es el equipo (054): el de sus otros equipos o, si no tiene, el de la persona.
  // Se puede cambiar: un agregado usa un PC del reparto donde trabaja.
  repartoSugerido: number | null
  alGuardar: (equipo: Equipo) => void
  alCancelar: () => void
}): React.JSX.Element {
  const [d, setD] = useState<DatosEquipoNuevo>(VACIO)
  const [repartos, setRepartos] = useState<ItemEscalafon[]>([])
  const [repartoEquipo, setRepartoEquipo] = useState<number | null>(repartoSugerido)
  useEffect(() => {
    // Si no se puede leer la lista, el equipo queda con el reparto sugerido (o el de la persona)
    window.api
      .listarRepartos()
      .then(setRepartos)
      .catch(() => setRepartos([]))
  }, [])
  // Los discos (2026-11-30: un equipo puede tener un SSD y un HDD, o dos iguales). Cada uno se arma
  // con el tipo y la capacidad y se guardan juntos: "SSD 480 GB + HDD 1 TB". Los reportes del parque
  // ya lo leen como "SSD y HDD" y "Varias capacidades registradas".
  const [discos, setDiscos] = useState<Disco[]>([{ id: 1, tipo: '', capacidad: '' }])
  const cambiarDisco = (id: number, cambio: Partial<Disco>): void =>
    setDiscos((lista) => lista.map((x) => (x.id === id ? { ...x, ...cambio } : x)))
  // El modelo del procesador, despues de la familia: "1165G7" en "Core i5 1165G7".
  const [modeloProcesador, setModeloProcesador] = useState('')
  const idModeloProcesador = useId()
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const poner = (dato: keyof DatosEquipoNuevo) => (v: string) => setD({ ...d, [dato]: v })

  // El codigo TIC identifica al equipo. Los datos tecnicos y los identificadores externos pueden
  // completarse despues; la marca debe elegirse, incluso si no se pudo identificar.
  // A la bodega no hay persona de donde sacar el reparto: hay que elegirlo
  const listo = !!d.tipo.trim() && !!d.marca.trim() && (!bodegaId || repartoEquipo !== null)

  async function guardar(): Promise<void> {
    if (!listo || guardando) return
    setGuardando(true)
    setError('')
    try {
      const datos: DatosEquipoNuevo = {
        ...d,
        marca: d.marca === MARCA_DESCONOCIDA ? '' : d.marca,
        procesador:
          FAMILIAS.includes(d.procesador) && modeloProcesador.trim()
            ? `${d.procesador} ${modeloProcesador.trim()}`
            : d.procesador,
        almacenamiento: discos
          .filter((x) => x.tipo || x.capacidad.trim())
          .map((x) => [x.tipo, x.capacidad.trim()].filter(Boolean).join(' '))
          .join(' + '),
        reparto_id: repartoEquipo ? String(repartoEquipo) : ''
      }
      // A la bodega: el mismo ingreso del Panel de equipos, con la bodega de custodio. El codigo
      // TIC lo pone la base igual
      const equipo = bodegaId
        ? await window.api.ingresarEquipo(
            {
              codigo: datos.codigo,
              serial: datos.serial,
              nombre: datos.nombre,
              usuario: '',
              correo: '',
              tipo: datos.tipo,
              propiedad: datos.propiedad,
              marca: datos.marca,
              modelo: datos.modelo,
              mac: datos.mac,
              ip: datos.ip,
              almacenamiento: datos.almacenamiento,
              memoria: datos.memoria,
              procesador: datos.procesador,
              sistema: datos.sistema,
              conexion: '',
              directorioActivo: '',
              repartoId: repartoEquipo,
              directoriaId: null,
              seccionId: null
            },
            { ubicacionId: bodegaId }
          )
        : await window.api.registrarEquipo(cedula, datos)
      alGuardar(equipo)
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="equipo-rapido">
      {/* Identificacion primero; los detalles que pueden desconocerse son opcionales. */}
      <div className="tarjetas-formulario">
        <Card size="small" className="tarjeta-formulario" title="Ubicación administrativa">
          <Fila etiqueta="Reparto del equipo">
            <Select
              showSearch
              optionFilterProp="label"
              style={{ width: 300, maxWidth: '100%' }}
              value={repartoEquipo}
              onChange={setRepartoEquipo}
              options={repartos.map((r) => ({ value: r.id, label: r.nombre }))}
              placeholder={bodegaId ? 'Elija el reparto del equipo' : 'El de la persona'}
            />
          </Fila>
          <Fila etiqueta="Propiedad">
            <Radio.Group
              optionType="button"
              buttonStyle="solid"
              value={d.propiedad}
              onChange={(e) => poner('propiedad')(e.target.value)}
              options={[
                { value: 'INSTITUCIONAL', label: 'Institucional' },
                { value: 'PERSONAL', label: 'Personal' }
              ]}
            />
          </Fila>
        </Card>
        <Card size="small" className="tarjeta-formulario" title="Identificación del equipo">
          <Fila etiqueta="Tipo" obligatoria>
            <Opciones
              etiqueta="Tipo de equipo"
              obligatoria
              valores={['Escritorio', 'Laptop', 'Todo en uno', 'Servidor']}
              valor={d.tipo}
              onChange={poner('tipo')}
              queEscribir="Escriba el tipo (ej.: tablet)"
            />
          </Fila>
          <Fila etiqueta="Marca" obligatoria>
            <Opciones
              etiqueta="Marca del equipo"
              obligatoria
              valores={[
                'HP',
                'Dell',
                'Lenovo',
                'Asus',
                'Acer',
                'Genérico (clon)',
                MARCA_DESCONOCIDA
              ]}
              etiquetas={{
                'Genérico (clon)': 'Genérico / ensamblado',
                [MARCA_DESCONOCIDA]: 'Marca no identificada'
              }}
              valor={d.marca}
              onChange={poner('marca')}
              queEscribir="Escriba la marca (ej.: Ultratech)"
            />
          </Fila>
          <Fila etiqueta="Modelo (opcional)">
            <Input
              value={d.modelo}
              onChange={(e) => poner('modelo')(e.target.value)}
              maxLength={120}
              placeholder="Ej.: ProDesk 400 G6"
            />
          </Fila>
          <Fila etiqueta="Número de serie (opcional)">
            <Input
              value={d.serial}
              onChange={(e) => poner('serial')(e.target.value.toUpperCase())}
              maxLength={80}
              placeholder="Etiqueta S/N o Serial; déjelo vacío si no lo conoce"
            />
          </Fila>
          <Collapse
            ghost
            size="small"
            items={[
              {
                key: 'adicionales',
                label: 'Datos de inventario y red (opcional)',
                children: (
                  <>
                    <Fila etiqueta="Nombre en la red">
                      <Input
                        value={d.nombre}
                        onChange={(e) => poner('nombre')(e.target.value.toUpperCase())}
                        maxLength={120}
                        placeholder="Ej.: CG-FIN-PC01"
                      />
                    </Fila>
                    <Fila etiqueta="Código del bien (opcional)">
                      <Input
                        value={d.codigo}
                        onChange={(e) => poner('codigo')(e.target.value.toUpperCase())}
                        maxLength={30}
                        placeholder="Código patrimonial de bodega, si está disponible"
                      />
                    </Fila>
                    <Fila etiqueta="Dirección IP">
                      <AyudaControl ayuda="Dirección de red del equipo, si se conoce. Puede cambiar y no reemplaza su identificación TIC.">
                        <Input
                          value={d.ip}
                          onChange={(e) => poner('ip')(e.target.value)}
                          placeholder="Ej.: 192.168.1.25"
                        />
                      </AyudaControl>
                    </Fila>
                    <Fila etiqueta="Dirección MAC">
                      <AyudaControl ayuda="Dirección física de la tarjeta de red. Puede copiarla desde la información de la conexión.">
                        <Input
                          value={d.mac}
                          onChange={(e) => poner('mac')(e.target.value)}
                          placeholder="Ej.: 00:1A:2B:3C:4D:5E"
                        />
                      </AyudaControl>
                    </Fila>
                  </>
                )
              }
            ]}
          />
        </Card>
        <Card
          size="small"
          className="tarjeta-formulario"
          title="Especificaciones técnicas (opcional)"
        >
          <Fila etiqueta="Procesador">
            <div className="equipo-procesador">
              <Opciones
                etiqueta="Familia del procesador"
                valores={FAMILIAS}
                valor={d.procesador}
                onChange={(v) => {
                  poner('procesador')(v)
                  setModeloProcesador('')
                }}
                queEscribir="Escriba el procesador (ej.: Core i5-7500)"
                ancho={300}
              />
              {/* El modelo va debajo, separado de la familia. No se arrastra al cambiarla. */}
              {FAMILIAS.includes(d.procesador) && (
                <div className="equipo-modelo-procesador">
                  <label htmlFor={idModeloProcesador}>Modelo del procesador (opcional)</label>
                  <Input
                    id={idModeloProcesador}
                    value={modeloProcesador}
                    onChange={(e) => setModeloProcesador(e.target.value.toUpperCase())}
                    maxLength={40}
                    placeholder="Ej.: 7500 o 1235U"
                  />
                </div>
              )}
            </div>
          </Fila>
          <Fila etiqueta="Memoria RAM (GB)">
            <Opciones
              etiqueta="Memoria RAM en GB"
              valores={['2', '4', '6', '8', '12', '16', '32']}
              sufijo="GB"
              valor={d.memoria}
              onChange={poner('memoria')}
              queEscribir="Cuántos GB"
              ancho={150}
            />
          </Fila>
          <Fila etiqueta={discos.length > 1 ? 'Discos' : 'Disco'}>
            <Space orientation="vertical" size={8} style={{ width: '100%' }}>
              {discos.map((x, i) => (
                <div key={x.id} className="disco-tarjeta">
                  <b style={{ minWidth: 56 }}>Disco {i + 1}</b>
                  <Radio.Group
                    aria-label={`Tipo del disco ${i + 1}`}
                    optionType="button"
                    buttonStyle="solid"
                    value={x.tipo}
                    onChange={(e) => cambiarDisco(x.id, { tipo: e.target.value })}
                    options={['SSD', 'HDD']}
                  />
                  <Opciones
                    etiqueta={`Capacidad del disco ${i + 1}`}
                    valores={[
                      '120 GB',
                      '240 GB',
                      '256 GB',
                      '480 GB',
                      '500 GB',
                      '512 GB',
                      '1 TB',
                      '2 TB'
                    ]}
                    valor={x.capacidad}
                    onChange={(v) => cambiarDisco(x.id, { capacidad: v })}
                    queEscribir="Ej.: 320 GB"
                    ancho={150}
                  />
                  {discos.length > 1 && (
                    <BotonConAyuda
                      ayuda="Quita este disco del formulario que está llenando; el cambio se aplica al guardar el equipo."
                      danger
                      type="text"
                      icon={<CloseOutlined />}
                      aria-label={`Quitar el disco ${i + 1}`}
                      onClick={() => setDiscos((lista) => lista.filter((d) => d.id !== x.id))}
                    />
                  )}
                </div>
              ))}
              {discos.length < 4 && (
                <BotonConAyuda
                  ayuda={
                    'Añade otro disco del mismo equipo, por ejemplo cuando tiene un SSD y un disco adicional. No registra otra computadora.'
                  }
                  type="dashed"
                  icon={<PlusOutlined />}
                  onClick={() =>
                    setDiscos((lista) => [
                      ...lista,
                      { id: Math.max(...lista.map((d) => d.id)) + 1, tipo: '', capacidad: '' }
                    ])
                  }
                >
                  Agregar otro disco
                </BotonConAyuda>
              )}
            </Space>
          </Fila>
          <Fila etiqueta="Sistema operativo">
            <Opciones
              etiqueta="Sistema operativo"
              valores={[
                'Windows 11',
                'Windows 10',
                'Windows 8.1',
                'Windows 7',
                'Windows XP',
                'Linux'
              ]}
              valor={d.sistema}
              onChange={poner('sistema')}
              queEscribir="Escriba el sistema (ej.: Windows Vista)"
              ancho={300}
            />
          </Fila>
        </Card>
      </div>
      {error && <Alert type="error" showIcon title={error} style={{ marginTop: 8 }} />}
      {/* Guia de botones: abajo a la derecha, Cancelar a la izquierda y Guardar a la derecha */}
      <div className="pie-formulario">
        <Button onClick={alCancelar}>Cancelar</Button>
        <BotonConAyuda
          ayuda={
            !listo
              ? 'Elija el tipo y la marca del equipo. Si no puede identificar la marca, seleccione Marca no identificada. Los datos técnicos y la serie son opcionales.'
              : undefined
          }
          type="primary"
          disabled={!listo}
          loading={guardando}
          onClick={guardar}
        >
          Guardar equipo
        </BotonConAyuda>
      </div>
    </div>
  )
}

export default EquipoRapido
