import { useState, type ReactNode } from 'react'
import { Button, Form, Input, Space, Steps } from 'antd'
import {
  AppstoreOutlined,
  DesktopOutlined,
  EditOutlined,
  GlobalOutlined,
  PlusOutlined,
  PrinterOutlined,
  SaveOutlined
} from '@ant-design/icons'
import type { Equipo, ItemEscalafon, LogosOrden, Seccion, Subseccion } from '../../../shared/tipos'
import {
  etiquetaDeEquipo,
  ubicacionFaltante,
  type TipoUbicacion,
  type Ubicacion
} from '../utils/registroTicket'
import CampoConAyuda from './CampoConAyuda'
import BotonConAyuda from './BotonConAyuda'
import OpcionesTarjeta from './OpcionesTarjeta'
import SelectorAbreviado from './SelectorAbreviado'

// Piezas comunes del registro de un ticket (2026-12-02, pedido de Christopher: "todos los cambios
// deben estar en los 3"). Las usan Altas (tecnico y administrador, NuevoTicket.tsx) y el portal del
// solicitante (PortalUsuario.tsx): un cambio aqui se ve en las tres. Lo que es solo de TICs
// (buscar a otra persona, grado y reparto, prioridad, recibir o registrar equipos) queda en Altas.

// Los dos pasos: 1 Solicitante, 2 Problema
export function PasosRegistro({ paso }: { paso: 0 | 1 }): React.JSX.Element {
  return (
    <Steps
      current={paso}
      size="small"
      style={{ marginBottom: 24 }}
      items={[{ title: 'Solicitante' }, { title: 'Problema' }]}
    />
  )
}

// Datos en dos columnas como en la hoja impresa
export function DatosDeLaHoja({ datos }: { datos: [string, string][] }): React.JSX.Element {
  return (
    <dl className="registro-ticket-datos">
      {datos.map(([etiqueta, valor]) => (
        <div key={etiqueta}>
          <dt>{etiqueta}:</dt>
          <dd>{valor || '-'}</dd>
        </div>
      ))}
    </dl>
  )
}

// Marca de agua, encabezado de la FAE y la fila del numero; children va debajo (prioridad en Altas)
export function EncabezadoHoja({
  logos,
  numero,
  children
}: {
  logos: LogosOrden | null
  // null: el numero se asigna al registrar (portal)
  numero: string | null
  children?: ReactNode
}): React.JSX.Element {
  return (
    <>
      {logos?.marcaAgua && <img className="registro-ticket-marca" src={logos.marcaAgua} alt="" />}
      <header className="registro-ticket-encabezado">
        {logos?.logo && <img src={logos.logo} alt="Fuerza Aérea Ecuatoriana" />}
        <h1>FUERZA AÉREA ECUATORIANA</h1>
        <p>DIRECCIÓN DE LA ADMINISTRACIÓN CENTRAL FAE</p>
        <p>DEPARTAMENTO TIC - SOPORTE DIRACE</p>
        <h2>FORMULARIO DE REGISTRO DE SOPORTE TÉCNICO Y TICKETS</h2>
      </header>
      <div className="registro-ticket-numero">
        <strong>
          TICKET N.º: <span>{numero ?? 'se asigna al registrar'}</span>
        </strong>
        <span>ESTADO: ESPERANDO ATENCIÓN</span>
      </div>
      {children}
    </>
  )
}

// "1. DATOS DEL USUARIO (SOLICITANTE)" de la hoja
export function DatosSolicitanteHoja(d: {
  nombre: string
  cedula: string
  reparto: string
  directoria: string
  seccion: string
  subseccion: string
  telefono: string
}): React.JSX.Element {
  return (
    <>
      <h3>1. DATOS DEL USUARIO (SOLICITANTE)</h3>
      <DatosDeLaHoja
        datos={[
          ['Nombre completo', d.nombre],
          ['Cédula', d.cedula],
          ['Reparto', d.reparto],
          ['Directoría', d.directoria],
          ['Sección', d.seccion],
          ...(d.subseccion ? [['Subsección', d.subseccion] as [string, string]] : []),
          ['Teléfono', d.telefono]
        ]}
      />
    </>
  )
}

type Opcion = { valor: string; titulo: string; detalle: string; icono: ReactNode }

// "¿Cuál es su problema?": sus equipos primero y despues los servicios sin equipo. extra: opciones
// propias de cada pantalla (en el portal, "Mi equipo no aparece")
export function OpcionesProblema({
  equipos,
  valor,
  onChange,
  extra = []
}: {
  equipos: Equipo[]
  valor: string
  onChange: (valor: string) => void
  extra?: Opcion[]
}): React.JSX.Element {
  return (
    <>
      {equipos.length === 0 && (
        <p className="subtitulo-sin-equipo">
          <DesktopOutlined /> Sin equipo asignado: no tiene equipos a su nombre en el inventario.
        </p>
      )}
      <OpcionesTarjeta
        etiqueta="¿Cuál es su problema?"
        valor={valor || undefined}
        onChange={onChange}
        opciones={[
          ...equipos.map((e) => ({
            valor: `p${e.id}`,
            titulo: 'Equipo asignado',
            detalle: etiquetaDeEquipo(e),
            icono: <DesktopOutlined />
          })),
          ...extra,
          {
            valor: 'ninguno:red',
            titulo: 'Red o internet',
            detalle: 'Sin conexión, lentitud o cableado',
            icono: <GlobalOutlined />
          },
          {
            valor: 'ninguno:impresora',
            titulo: 'Impresora compartida',
            detalle: 'La que usa toda la oficina',
            icono: <PrinterOutlined />
          },
          {
            valor: 'ninguno:otro',
            titulo: 'Otro servicio',
            detalle: 'Correo, sistemas o cuentas; no es un equipo',
            icono: <AppstoreOutlined />
          }
        ]}
      />
    </>
  )
}

// Ficha del equipo elegido, debajo de las tarjetas
export function FichaEquipo({ equipo }: { equipo: Equipo }): React.JSX.Element {
  return (
    <div style={{ marginTop: 12 }}>
      <DatosDeLaHoja
        datos={[
          ['Identificación de soporte', equipo.codigoTic],
          [
            'Tipo',
            [equipo.tipo, equipo.propiedad === 'PERSONAL' ? 'PERSONAL' : null]
              .filter(Boolean)
              .join(' · ')
          ],
          ['Serie', equipo.serial ?? ''],
          ['Marca y modelo', [equipo.marca, equipo.modelo].filter(Boolean).join(' ')],
          ['Sistema operativo', equipo.sistema ?? ''],
          ['Procesador', equipo.procesador ?? ''],
          ['Memoria', equipo.memoria ?? ''],
          ['IP', equipo.ip ?? ''],
          ['MAC', equipo.mac ?? '']
        ]}
      />
    </div>
  )
}

// "3. DESCRIPCIÓN DEL PROBLEMA"
export function DescripcionProblema({
  valor,
  onChange
}: {
  valor: string
  onChange: (texto: string) => void
}): React.JSX.Element {
  return (
    <>
      <h3>3. DESCRIPCIÓN DEL PROBLEMA (REPORTE DEL USUARIO)</h3>
      <section className="registro-ticket-cuadro" aria-label="Descripción del problema">
        <CampoConAyuda
          ayuda="Describa qué ocurre, desde cuándo y qué mensaje aparece. No escriba contraseñas en la descripción."
          label="Falla reportada"
          required
        >
          <Input.TextArea
            value={valor}
            maxLength={4000}
            onChange={(e) => onChange(e.target.value)}
            autoSize={{ minRows: 4 }}
            placeholder="Describa qué ocurre con el equipo o servicio"
          />
        </CampoConAyuda>
      </section>
    </>
  )
}

// Directoria y seccion en una fila y la subseccion debajo. Bloqueadas hasta "Modificar datos";
// vacias, con la nota gris "Falta llenar". "+ Agregar" y "Ninguna" vienen de SelectorAbreviado.
export function UbicacionPersona({
  editando,
  valor,
  onChange,
  directorias,
  secciones,
  subsecciones,
  onAgregar,
  alError
}: {
  editando: boolean
  valor: Ubicacion
  onChange: (u: Ubicacion) => void
  directorias: ItemEscalafon[]
  secciones: Seccion[]
  subsecciones: Subseccion[]
  onAgregar: (tipo: TipoUbicacion, padreId: number | null, nombre: string) => Promise<number>
  alError: (mensaje: string) => void
}): React.JSX.Element {
  // La subseccion es opcional: se ve si ya tiene una o al pulsar "Agregar subsección"
  const [conSubseccion, setConSubseccion] = useState(false)
  const faltan = ubicacionFaltante(valor, secciones)
  const nota = (dato: string): string | undefined =>
    !editando && faltan.includes(dato) ? 'Falta llenar: use Modificar datos' : undefined
  const verSubseccion = valor.subseccionId !== null || (editando && conSubseccion)
  return (
    <>
      <Space.Compact block style={{ marginBottom: 24, gap: 16 }}>
        <Form.Item
          label="Directoría"
          style={{ flex: 1, marginBottom: 0 }}
          help={nota('Directoría')}
        >
          <SelectorAbreviado
            puedeAgregar
            value={valor.directoriaId}
            opciones={directorias}
            onChange={(id) =>
              onChange(
                id === valor.directoriaId
                  ? valor
                  : { directoriaId: id, seccionId: null, subseccionId: null }
              )
            }
            onAgregar={(nombre) => onAgregar('directoria', null, nombre)}
            que="directoría"
            disabled={!editando}
            alError={alError}
          />
        </Form.Item>
        <Form.Item label="Sección" style={{ flex: 1, marginBottom: 0 }} help={nota('Sección')}>
          <SelectorAbreviado
            puedeAgregar
            value={valor.seccionId}
            opciones={secciones.filter((x) => x.directoriaId === valor.directoriaId)}
            onChange={(id) =>
              onChange(
                id === valor.seccionId ? valor : { ...valor, seccionId: id, subseccionId: null }
              )
            }
            onAgregar={(nombre) => onAgregar('seccion', valor.directoriaId, nombre)}
            que="sección"
            disabled={!editando || valor.directoriaId === null}
            alError={alError}
          />
        </Form.Item>
      </Space.Compact>
      {verSubseccion ? (
        <Form.Item label="Subsección">
          <SelectorAbreviado
            puedeAgregar
            value={valor.subseccionId}
            opciones={subsecciones.filter((x) => x.seccionId === valor.seccionId)}
            onChange={(id) => {
              if (id === null) setConSubseccion(false)
              onChange({ ...valor, subseccionId: id })
            }}
            onAgregar={(nombre) => onAgregar('subseccion', valor.seccionId, nombre)}
            que="subsección"
            disabled={!editando || valor.seccionId === null}
            alError={alError}
          />
        </Form.Item>
      ) : (
        editando &&
        valor.seccionId !== null && (
          <Form.Item>
            <Button type="dashed" icon={<PlusOutlined />} onClick={() => setConSubseccion(true)}>
              Agregar subsección
            </Button>
          </Form.Item>
        )
      )}
    </>
  )
}

// "Modificar datos" (celeste) o, mientras se edita, "Actualizar datos" y "Cancelar"
export function BotonesModificarDatos({
  editando,
  guardando,
  puedeGuardar,
  ayudaModificar,
  ayudaGuardar,
  alModificar,
  alGuardar,
  alCancelar
}: {
  editando: boolean
  guardando: boolean
  puedeGuardar: boolean
  ayudaModificar: string
  ayudaGuardar: string
  alModificar: () => void
  alGuardar: () => void
  alCancelar: () => void
}): React.JSX.Element {
  return (
    <Form.Item>
      {editando ? (
        <Space>
          <BotonConAyuda
            ayuda={ayudaGuardar}
            type="primary"
            icon={<SaveOutlined />}
            loading={guardando}
            disabled={!puedeGuardar}
            onClick={alGuardar}
          >
            Actualizar datos
          </BotonConAyuda>
          <Button disabled={guardando} onClick={alCancelar}>
            Cancelar
          </Button>
        </Space>
      ) : (
        <BotonConAyuda
          ayuda={ayudaModificar}
          className="boton-celeste"
          icon={<EditOutlined />}
          onClick={alModificar}
        >
          Modificar datos
        </BotonConAyuda>
      )}
    </Form.Item>
  )
}
