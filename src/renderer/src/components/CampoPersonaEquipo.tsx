import { useEffect, useState } from 'react'
import { Button, Input, Typography } from 'antd'
import {
  CheckCircleFilled,
  CloseCircleFilled,
  ExclamationCircleFilled,
  LoadingOutlined,
  UserOutlined
} from '@ant-design/icons'
import { revisarCedula } from '../utils/cedula'
import { limpiarError } from '../utils/formato'
import type { Persona } from '../../../shared/tipos'
import { BuscarPorNombre } from './CampoCedula'

export interface PersonaEquipo {
  cedula: string
  nombre: string
}

interface Props {
  // Con que empieza (por ejemplo, el solicitante al solucionar)
  inicial?: PersonaEquipo
  // Para el boton "Es el mismo solicitante"
  solicitante?: PersonaEquipo
  // Recibe la persona completa (cedula valida y nombre), o null mientras falte algo.
  // Tiene que ser una funcion estable (por ejemplo, el set de un useState).
  onChange: (persona: PersonaEquipo | null) => void
}

type Busqueda = { cedula: string; persona: Persona | null; error?: string }

// Quien deja o quien retira el equipo (migracion 025): se escribe la cedula (o se busca por
// nombre). Si consta en el escalafon, se pone su grado y nombre; si no consta (un civil, alguien
// de otra unidad), se escribe el nombre a mano. La cedula se valida con el digito verificador.
function CampoPersonaEquipo({ inicial, solicitante, onChange }: Props): React.JSX.Element {
  const [cedula, setCedula] = useState(inicial?.cedula ?? '')
  const [manual, setManual] = useState(inicial?.nombre ?? '')
  const [busqueda, setBusqueda] = useState<Busqueda | null>(null)

  const revision = cedula.length === 10 ? revisarCedula(cedula) : null
  const valida = revision?.valida === true

  useEffect(() => {
    if (!valida) return
    // Si se cambia la cedula antes de que responda la base, se ignora la respuesta vieja
    let vigente = true
    window.api
      .buscarPersona(cedula)
      .then((persona) => vigente && setBusqueda({ cedula, persona }))
      .catch((err) => vigente && setBusqueda({ cedula, persona: null, error: limpiarError(err) }))
    return () => {
      vigente = false
    }
  }, [cedula, valida])

  const resultado = valida && busqueda?.cedula === cedula ? busqueda : null
  const buscando = valida && resultado === null
  const delEscalafon = resultado?.persona
    ? `${resultado.persona.grado} ${resultado.persona.nombres}`
    : null
  const noConsta = resultado !== null && !resultado.persona && !resultado.error
  const nombre = (delEscalafon ?? (noConsta ? manual.trim() : '')).toUpperCase()
  const completo = valida && nombre !== ''

  useEffect(() => {
    onChange(completo ? { cedula, nombre } : null)
  }, [completo, cedula, nombre, onChange])

  const icono =
    revision === null ? (
      <UserOutlined style={{ color: '#bfbfbf' }} />
    ) : !revision.valida || resultado?.error ? (
      <CloseCircleFilled style={{ color: '#cf1322' }} />
    ) : buscando ? (
      <LoadingOutlined />
    ) : delEscalafon ? (
      <CheckCircleFilled style={{ color: '#389e0d' }} />
    ) : (
      <ExclamationCircleFilled style={{ color: '#d48806' }} />
    )

  return (
    <div>
      <Input
        value={cedula}
        onChange={(e) => setCedula(e.target.value.replace(/\D/g, '').slice(0, 10))}
        placeholder="Cédula"
        inputMode="numeric"
        autoComplete="off"
        allowClear
        suffix={icono}
        status={revision && !revision.valida ? 'error' : undefined}
        style={{
          fontFamily: 'var(--fuente-campos-hoja, Consolas, "Courier New", monospace)',
          letterSpacing: 'var(--espaciado-cedula-hoja, 0.15em)'
        }}
      />

      {revision && !revision.valida && (
        <Typography.Text type="danger" style={{ display: 'block', marginTop: 4 }}>
          {revision.motivo}
        </Typography.Text>
      )}
      {resultado?.error && (
        <Typography.Text type="danger" style={{ display: 'block', marginTop: 4 }}>
          No se pudo consultar la base de datos: {resultado.error}
        </Typography.Text>
      )}
      {delEscalafon && (
        <Typography.Text type="success" style={{ display: 'block', marginTop: 4 }}>
          {delEscalafon}
        </Typography.Text>
      )}
      {noConsta && (
        <div style={{ marginTop: 8 }}>
          <Typography.Text type="warning" style={{ display: 'block', marginBottom: 4 }}>
            No consta en el escalafón: escriba su grado y nombre.
          </Typography.Text>

          <Input
            value={manual}
            onChange={(e) => setManual(e.target.value)}
            placeholder="Ej.: SP. PÉREZ LÓPEZ JUAN"
            maxLength={150}
          />
        </div>
      )}
      {!completo && (
        // Los botones van uno junto al otro; el buscador por nombre, al abrirse, va debajo
        <div style={{ marginTop: 2 }}>
          {solicitante && cedula !== solicitante.cedula && (
            <Button
              type="link"
              style={{ paddingInline: 0, marginRight: 16, marginTop: 4 }}
              onClick={() => setCedula(solicitante.cedula)}
            >
              Es el mismo solicitante
            </Button>
          )}
          <BuscarPorNombre alElegir={setCedula} />
        </div>
      )}
    </div>
  )
}

export default CampoPersonaEquipo
