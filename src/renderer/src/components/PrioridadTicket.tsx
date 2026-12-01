import { Checkbox, Radio, Tag } from 'antd'
import AyudaControl from './AyudaControl'
import {
  NIVELES_PRIORIDAD,
  nombrePrioridad,
  type NivelPrioridad,
  type PrioridadTicket
} from '../../../shared/tipos'
import './PrioridadTicket.css'

// Prioridad del ticket (migracion 067, 2026-11-30, pedido de Christopher): sale sola del grado del
// solicitante y se puede cambiar. "Caso prioritario" es la marca para lo urgente: lo deja en
// Critica y lo pone primero en Atencion tecnica. Lo usan Altas (sobre la hoja) y Modificacion.

// Color de cada nivel en las listas: gris, azul, dorado y rojo
const COLOR_PRIORIDAD: Record<NivelPrioridad, string> = {
  1: 'default',
  2: 'blue',
  3: 'gold',
  4: 'red'
}

// Etiqueta corta para listas y tablas
export function EtiquetaPrioridad({
  nivel,
  caso
}: {
  nivel: number
  caso: boolean
}): React.JSX.Element {
  return (
    <span className="etiqueta-prioridad">
      <Tag color={COLOR_PRIORIDAD[(nivel as NivelPrioridad) || 1]} style={{ marginInlineEnd: 0 }}>
        {nombrePrioridad(nivel)}
      </Tag>
      {caso && (
        <Tag color="red" className="tag-caso-prioritario">
          Caso prioritario
        </Tag>
      )}
    </span>
  )
}

function PrioridadTicket({
  valor,
  nivelGrado,
  grado,
  onChange,
  disabled = false
}: {
  valor: PrioridadTicket
  // La que corresponde al grado del solicitante
  nivelGrado: NivelPrioridad
  grado: string
  onChange: (valor: PrioridadTicket) => void
  disabled?: boolean
}): React.JSX.Element {
  const aMano = !valor.casoPrioritario && valor.nivel !== nivelGrado
  return (
    <div className="prioridad-ticket">
      <span className="prioridad-ticket-rotulo">PRIORIDAD:</span>
      <Radio.Group
        size="small"
        optionType="button"
        buttonStyle="outline"
        disabled={disabled || valor.casoPrioritario}
        value={valor.nivel}
        onChange={(e) => onChange({ ...valor, nivel: e.target.value as NivelPrioridad })}
        options={NIVELES_PRIORIDAD.map((n) => ({ value: n.nivel, label: n.nombre }))}
        className={`prioridad-niveles nivel-${valor.nivel}`}
      />
      <AyudaControl ayuda="Márquelo solo si el caso no puede esperar: el ticket queda en Crítica y aparece primero en Atención técnica.">
        <Checkbox
          disabled={disabled}
          checked={valor.casoPrioritario}
          onChange={(e) =>
            onChange({
              casoPrioritario: e.target.checked,
              // Al quitar la marca vuelve a la del grado
              nivel: e.target.checked ? 4 : nivelGrado
            })
          }
          className="prioridad-caso"
        >
          Caso prioritario
        </Checkbox>
      </AyudaControl>
      {!valor.casoPrioritario && (
        <span className="prioridad-ticket-nota">
          {aMano ? (
            <>
              Prioridad ajustada. Sugerida por grado {grado}: {nombrePrioridad(nivelGrado)}.
              {!disabled && (
                <button
                  type="button"
                  className="prioridad-restablecer"
                  onClick={() => onChange({ nivel: nivelGrado, casoPrioritario: false })}
                >
                  Restablecer sugerida
                </button>
              )}
            </>
          ) : (
            `Asignada según el grado ${grado}.`
          )}
        </span>
      )}
    </div>
  )
}

export default PrioridadTicket
