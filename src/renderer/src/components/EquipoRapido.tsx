import { useEffect, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Collapse,
  Input,
  Radio,
  Select,
  Space,
  Typography
} from 'antd'
import { CloseOutlined, PlusOutlined } from '@ant-design/icons'
import type { DatosEquipoNuevo, Equipo, ItemEscalafon } from '../../../shared/tipos'
import { limpiarError } from '../utils/formato'

// Formulario rapido para registrar un equipo que no esta en el inventario (migracion 037). Se quito
// de Altas y volvio el 2026-11-30 como modo "Registro rapido" de la pantalla Ingresar equipo. Casi todo se elige con un clic entre los valores mas
// comunes, con "Otro" para escribir. Los datos que se piden primero son los que mas importan para
// el parque informatico: tipo, propiedad, procesador, memoria, disco y sistema operativo (con ellos
// se sabe que equipos estan obsoletos y cuantas licencias hacen falta).
// El equipo queda a nombre del solicitante, en su reparto y su directoria.

const OTRO = '__otro'

interface Disco {
  id: number
  tipo: 'SSD' | 'HDD'
  capacidad: string
}

// Familias de procesador mas comunes; despues de elegir una se escribe el modelo exacto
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
  children
}: {
  etiqueta: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div
      className="equipo-rapido-fila"
      style={{
        display: 'grid',
        gridTemplateColumns: '130px 1fr',
        alignItems: 'center',
        columnGap: 12,
        padding: '8px 0',
        borderBottom: '1px solid #eef2f8'
      }}
    >
      <span style={{ fontWeight: 600, color: 'rgba(0,0,0,0.75)' }}>{etiqueta}</span>
      <div>{children}</div>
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
  queEscribir = 'Escriba'
}: {
  valores: string[]
  valor: string
  onChange: (v: string) => void
  sufijo?: string
  ancho?: number
  // Lo que dice el cuadro de "Otro" cuando esta vacio: "Escriba el procesador"
  queEscribir?: string
}): React.JSX.Element {
  const conSufijo = (v: string): string => (sufijo ? `${v} ${sufijo}` : v)
  const esComun = valores.some((v) => conSufijo(v) === valor)
  const [otro, setOtro] = useState(!esComun && valor !== '')
  return (
    <Space wrap size={8}>
      <Radio.Group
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
          ...valores.map((v) => ({ value: conSufijo(v), label: v })),
          { value: OTRO, label: 'Otro' }
        ]}
      />
      {otro && (
        <Input
          autoFocus
          style={{ width: ancho }}
          value={valor}
          suffix={sufijo || undefined}
          onChange={(e) => onChange(e.target.value)}
          placeholder={queEscribir}
        />
      )}
    </Space>
  )
}

const VACIO: DatosEquipoNuevo = {
  codigo: '',
  serial: '',
  nombre: '',
  tipo: 'Escritorio',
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
  repartoSugerido,
  alGuardar,
  alCancelar
}: {
  cedula: string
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
  const [discos, setDiscos] = useState<Disco[]>([{ id: 1, tipo: 'SSD', capacidad: '' }])
  const cambiarDisco = (id: number, cambio: Partial<Disco>): void =>
    setDiscos((lista) => lista.map((x) => (x.id === id ? { ...x, ...cambio } : x)))
  // El modelo del procesador, despues de la familia: "1165G7" en "Core i3 1165G7"
  const [modeloProcesador, setModeloProcesador] = useState('')
  const [sinSerie, setSinSerie] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const poner = (dato: keyof DatosEquipoNuevo) => (v: string) => setD({ ...d, [dato]: v })

  // Lo minimo para que sirva: el procesador o la marca, y el codigo del bien o la serie (o que
  // no tiene serie)
  const listo =
    (!!d.procesador.trim() || !!d.marca.trim()) &&
    (!!d.codigo.trim() || !!d.serial.trim() || sinSerie)

  async function guardar(): Promise<void> {
    setGuardando(true)
    setError('')
    try {
      const equipo = await window.api.registrarEquipo(cedula, {
        ...d,
        procesador:
          FAMILIAS.includes(d.procesador) && modeloProcesador.trim()
            ? `${d.procesador} ${modeloProcesador.trim()}`
            : d.procesador,
        serial: sinSerie ? '' : d.serial,
        almacenamiento: discos
          .filter((x) => x.capacidad.trim())
          .map((x) => `${x.tipo} ${x.capacidad.trim()}`)
          .join(' + '),
        reparto_id: repartoEquipo ? String(repartoEquipo) : ''
      })
      alGuardar(equipo)
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="equipo-rapido">
      {/* En tarjetas (especificacion UX, 2026-11-30): en vez de 12 filas seguidas, tres grupos
          sobre el fondo gris. Los campos y su logica no cambian. */}
      <div className="tarjetas-formulario">
        <Card size="small" className="tarjeta-formulario" title="Ubicación administrativa">
        <Fila etiqueta="Reparto del equipo">
          <Select
            showSearch
            optionFilterProp="label"
            style={{ width: 300 }}
            value={repartoEquipo}
            onChange={setRepartoEquipo}
            options={repartos.map((r) => ({ value: r.id, label: r.nombre }))}
            placeholder="El de la persona"
          />
          <Typography.Text
            type="secondary"
            style={{ display: 'block', fontSize: 12, marginTop: 4 }}
          >
            El inventario al que pertenece el PC. Si la persona está agregada, elija el reparto
            donde trabaja.
          </Typography.Text>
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
        <Fila etiqueta="Tipo">
          <Opciones
            valores={['Escritorio', 'Laptop', 'Todo en uno', 'Servidor']}
            valor={d.tipo}
            onChange={poner('tipo')}
            queEscribir="Escriba el tipo (ej.: tablet)"
          />
        </Fila>
        <Fila etiqueta="Marca">
          <Opciones
            valores={['HP', 'Dell', 'Lenovo', 'Asus', 'Acer', 'Genérico (clon)', 'No se sabe']}
            valor={d.marca}
            onChange={poner('marca')}
            queEscribir="Escriba la marca (ej.: Ultratech)"
          />
        </Fila>
        <Fila etiqueta="Modelo">
          <Input
            value={d.modelo}
            onChange={(e) => poner('modelo')(e.target.value)}
            maxLength={120}
            placeholder="Ej.: ProDesk 400 G6"
          />
        </Fila>
        <Fila etiqueta="Nombre del equipo">
          <Input
            value={d.nombre}
            onChange={(e) => poner('nombre')(e.target.value.toUpperCase())}
            maxLength={120}
            placeholder="El nombre en la red, ej.: CG-FIN-PC01"
          />
        </Fila>
        <Fila etiqueta="Código del bien">
          <Input
            value={d.codigo}
            onChange={(e) => poner('codigo')(e.target.value.toUpperCase())}
            maxLength={30}
            placeholder="El del sticker; puede escanearlo"
            style={{ fontFamily: 'Consolas, "Courier New", monospace' }}
          />
        </Fila>
        <Fila etiqueta="Serie">
          <Space wrap>
            <Input
              disabled={sinSerie}
              value={sinSerie ? '' : d.serial}
              onChange={(e) => poner('serial')(e.target.value.toUpperCase())}
              maxLength={80}
              style={{ width: 240 }}
            />
            <Checkbox checked={sinSerie} onChange={(e) => setSinSerie(e.target.checked)}>
              No tiene serie (equipo viejo o clon)
            </Checkbox>
          </Space>
        </Fila>
        </Card>
        <Card size="small" className="tarjeta-formulario" title="Especificaciones técnicas">
        <Fila etiqueta="Procesador">
          <Opciones
            valores={FAMILIAS}
            valor={d.procesador}
            onChange={poner('procesador')}
            queEscribir="Escriba el procesador (ej.: Core i5-7500)"
            ancho={300}
          />
          {/* Con la familia elegida, el modelo exacto: no es lo mismo un i3 6600U que un i3
              1165G7 (dice la generacion y si esta obsoleto). Con "Otro" ya se escribe todo. */}
          {FAMILIAS.includes(d.procesador) && (
            <Input
              style={{ width: 300, marginTop: 8 }}
              addonBefore={d.procesador}
              value={modeloProcesador}
              onChange={(e) => setModeloProcesador(e.target.value.toUpperCase())}
              maxLength={40}
              placeholder="Modelo (ej.: 6600U, 1165G7)"
            />
          )}
        </Fila>
        <Fila etiqueta="Memoria RAM">
          <Opciones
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
                  optionType="button"
                  buttonStyle="solid"
                  value={x.tipo}
                  onChange={(e) => cambiarDisco(x.id, { tipo: e.target.value })}
                  options={['SSD', 'HDD']}
                />
                <Opciones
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
                  <Button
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
              <Button
                type="dashed"
                icon={<PlusOutlined />}
                onClick={() =>
                  setDiscos((lista) => [
                    ...lista,
                    { id: Math.max(...lista.map((d) => d.id)) + 1, tipo: 'HDD', capacidad: '' }
                  ])
                }
              >
                Agregar otro disco
              </Button>
            )}
          </Space>
        </Fila>
        <Fila etiqueta="Sistema">
          <Opciones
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
        <Collapse
          style={{ marginTop: 4 }}
          ghost
          size="small"
          items={[
            {
              key: 'red',
              label: 'IP y MAC (opcional)',
              children: (
                <Space wrap>
                  <Input
                    addonBefore="IP"
                    value={d.ip}
                    onChange={(e) => poner('ip')(e.target.value)}
                    style={{ width: 220 }}
                  />
                  <Input
                    addonBefore="MAC"
                    value={d.mac}
                    onChange={(e) => poner('mac')(e.target.value)}
                    style={{ width: 260 }}
                  />
                </Space>
              )
            }
          ]}
        />
        </Card>
      </div>
      {error && <Alert type="error" showIcon title={error} style={{ marginTop: 8 }} />}
      {/* Guia de botones: abajo a la derecha, Cancelar a la izquierda y Guardar a la derecha */}
      <div className="pie-formulario">
        {!listo && (
          <span style={{ fontSize: 12, opacity: 0.65, marginRight: 'auto' }}>
            Falta el procesador o la marca, y el código del bien, la serie o marcar que no tiene
            serie.
          </span>
        )}
        <Button onClick={alCancelar}>Cancelar</Button>
        <Button type="primary" disabled={!listo} loading={guardando} onClick={guardar}>
          Guardar equipo
        </Button>
      </div>
    </div>
  )
}

export default EquipoRapido
