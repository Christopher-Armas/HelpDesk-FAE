import { useEffect, useState } from 'react'
import { Input, Typography } from 'antd'
import {
  CheckCircleFilled,
  CloseCircleFilled,
  ExclamationCircleFilled,
  LoadingOutlined
} from '@ant-design/icons'
import { revisarCedula } from '../utils/cedula'
import type { Persona } from '../../../shared/tipos'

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
  // Se llama con la persona encontrada, o con null si la cédula cambia o no consta
  onPersona: (persona: Persona | null) => void
  // Altas: quien ya no está vigente en el escalafón (migración 021) no puede generar tickets, así que
  // se avisa y no se devuelve la persona. En Consulta, Modificación y Bajas sí se devuelve.
  soloVigentes?: boolean
}

// Electron antepone "Error invoking remote method '...': Error:" al mensaje
function limpiarError(err: unknown): string {
  const texto = err instanceof Error ? err.message : String(err)
  return texto.replace(/^Error invoking remote method '[^']+': (Error: )?/, '')
}

// Campo de cédula estilo banco: solo números, valida el dígito verificador mientras se escribe
// y, si la cédula es válida, busca a la persona en el escalafón.
function CampoCedula({ onPersona, soloVigentes = false }: Props): React.JSX.Element {
  const [cedula, setCedula] = useState('')
  // Respuesta de la base, guardada junto a la cédula que se consultó
  const [busqueda, setBusqueda] = useState<{ cedula: string; estado: Estado } | null>(null)

  const revision = cedula.length === 10 ? revisarCedula(cedula) : null
  const valida = revision?.valida === true

  useEffect(() => {
    if (!valida) return
    // Si se cambia la cédula antes de que responda la base, se ignora la respuesta vieja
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

  return (
    <div>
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
    </div>
  )
}

export default CampoCedula
