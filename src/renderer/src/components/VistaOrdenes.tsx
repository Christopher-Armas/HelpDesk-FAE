import { useEffect, useRef } from 'react'
import type { FirmasOrden } from '../../../shared/tipos'

// La hoja de trabajo tal como se imprime, para verla en Consulta y escribir sobre ella los nombres
// del supervisor y del jefe de departamento (2026-11-25), como en el informe tecnico. El HTML lo
// arma el proceso principal (el mismo de la impresion, con esos dos nombres como campos). Va dentro
// de un shadow DOM: sus estilos no se mezclan con los de la app.
// Si hay varias ordenes, lo que se escribe en una se copia en todas.
function VistaOrdenes({
  html,
  firmas,
  onCambio
}: {
  html: string
  firmas: FirmasOrden
  onCambio: (firmas: FirmasOrden) => void
}): React.JSX.Element {
  const caja = useRef<HTMLDivElement>(null)
  // Lo ultimo escrito, sin volver a dibujar la hoja en cada tecla
  const actuales = useRef(firmas)
  const avisar = useRef(onCambio)
  useEffect(() => {
    avisar.current = onCambio
  }, [onCambio])

  useEffect(() => {
    const div = caja.current
    if (!div) return
    const raiz = div.shadowRoot ?? div.attachShadow({ mode: 'open' })
    // Del documento completo se usan sus estilos y su contenido; "body" pasa a ser el contenedor
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const estilo = Array.from(doc.querySelectorAll('style'))
      .map((s) => s.textContent ?? '')
      .join('\n')
      .replace(/\bbody\s*\{/g, '.vista-hojas {')
    raiz.innerHTML = `<style>${estilo}
      .vista-hojas { padding: 12px 0; }
      .hoja { width: 194mm; margin: 0 auto 14px; background: #fff;
        box-shadow: 0 3px 14px rgba(15, 35, 70, 0.14); }
      .campo-firma { width: 100%; box-sizing: border-box; border: none; resize: none;
        overflow: hidden; display: block; line-height: 1.3;
        border-bottom: 1px dashed #1677ff; background: #eef5ff; text-align: center;
        font: inherit; text-transform: uppercase; padding: 2px; outline: none; }
      .campo-firma:focus { background: #dcebff; }
    </style><div class="vista-hojas">${doc.body.innerHTML}</div>`

    const campos = Array.from(raiz.querySelectorAll<HTMLTextAreaElement>('textarea.campo-firma'))
    // El cuadro crece con cada linea (Enter para escribir debajo, por ejemplo la cedula)
    const ajustar = (c: HTMLTextAreaElement): void => {
      c.style.height = 'auto'
      c.style.height = `${c.scrollHeight}px`
    }
    for (const campo of campos) {
      const cual = campo.dataset.firma as keyof FirmasOrden
      campo.value = actuales.current[cual] ?? ''
      ajustar(campo)
      campo.addEventListener('input', () => {
        const valor = campo.value.toUpperCase()
        // El mismo nombre en todas las hojas
        for (const otro of campos) {
          if (otro.dataset.firma !== cual) continue
          if (otro !== campo) otro.value = valor
          ajustar(otro)
        }
        actuales.current = { ...actuales.current, [cual]: valor }
        avisar.current(actuales.current)
      })
    }
    // El cursor en el primer nombre que falte
    campos.find((c) => !c.value)?.focus()
  }, [html])

  return <div ref={caja} />
}

export default VistaOrdenes
