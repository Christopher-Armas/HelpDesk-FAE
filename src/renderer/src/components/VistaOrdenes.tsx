import { useEffect, useRef } from 'react'
import type { FirmasOrden } from '../../../shared/tipos'
import { revisarCedula } from '../utils/cedula'

// La hoja de trabajo tal como se imprime, para verla en Consulta y escribir sobre ella los nombres
// del supervisor y del jefe de departamento (2026-11-25), como en el informe tecnico. El HTML lo
// arma el proceso principal (el mismo de la impresion, con esos dos nombres como campos). Va dentro
// de un shadow DOM: sus estilos no se mezclan con los de la app.
// Si hay varias ordenes, lo que se escribe en una se copia en todas.
// Pone en los campos vacios del supervisor y del jefe las firmas guardadas en la base
function llenarVacios(
  campos: (HTMLTextAreaElement | HTMLInputElement)[],
  firmas: FirmasOrden
): void {
  for (const c of campos) {
    const cual = c.dataset.firma as 'supervisor' | 'supervisorCi' | 'jefe' | 'jefeCi'
    if (c.value || !firmas[cual]) continue
    c.value = firmas[cual]
    if (c.tagName === 'TEXTAREA') {
      c.style.height = 'auto'
      c.style.height = `${c.scrollHeight}px`
    }
  }
}

function VistaOrdenes({
  html,
  firmas,
  onCambio,
  onCampos,
  onCampo
}: {
  html: string
  firmas: FirmasOrden
  onCambio: (firmas: FirmasOrden) => void
  // Las claves de los campos del tecnico que hay en la hoja
  onCampos?: (claves: string[]) => void
  // Modificacion: la categoria o el trabajo realizado que se cambio sobre la hoja
  onCampo?: (campo: string, valor: string) => void
}): React.JSX.Element {
  const caja = useRef<HTMLDivElement>(null)
  // Lo ultimo escrito, sin volver a dibujar la hoja en cada tecla
  const actuales = useRef(firmas)
  const avisar = useRef(onCambio)
  const avisarCampos = useRef(onCampos ?? ((): void => {}))
  const avisarCampo = useRef(onCampo ?? ((): void => {}))
  // Los campos del supervisor y del jefe, para llenarlos cuando llegan las firmas guardadas
  const camposFirma = useRef<(HTMLTextAreaElement | HTMLInputElement)[]>([])
  useEffect(() => {
    avisar.current = onCambio
    avisarCampos.current = onCampos ?? ((): void => {})
    avisarCampo.current = onCampo ?? ((): void => {})
  }, [onCambio, onCampos, onCampo])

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
      .campo-ci { width: 12ch; display: inline-block; text-align: left; letter-spacing: 1px; }
      .campo-firma:focus { background: #dcebff; }
      .campo-hoja { flex: 1; box-sizing: border-box; border: none; border-bottom: 1px dashed #1677ff;
        background: #eef5ff; font: inherit; padding: 2px 4px; outline: none; resize: none;
        overflow: hidden; min-width: 0; }
      .campo-hoja:focus { background: #dcebff; }
      select.campo-hoja { cursor: pointer; }
      .campo-firma.invalida { background: #fff1f0; border-bottom-color: #cf1322; color: #cf1322; }
    </style><div class="vista-hojas">${doc.body.innerHTML}</div>`

    const campos = Array.from(
      raiz.querySelectorAll<HTMLTextAreaElement | HTMLInputElement>('[data-firma]')
    ).filter(
      (c) => !(c instanceof HTMLInputElement && (c.type === 'radio' || c.type === 'checkbox'))
    )
    camposFirma.current = campos.filter((c) => !(c.dataset.firma ?? '').includes('-'))
    // Que campos de tecnico tiene esta hoja: la pantalla los exige para imprimir. Los "x-" (lo que la
    // base no tiene, solo para imprimir) no son obligatorios.
    avisarCampos.current(
      [...new Set(campos.map((c) => c.dataset.firma ?? ''))].filter((c) => c.startsWith('tecnico'))
    )
    // El cuadro crece con cada linea (Enter para escribir debajo, por ejemplo la cedula)
    const ajustar = (c: HTMLTextAreaElement | HTMLInputElement): void => {
      if (c.tagName !== 'TEXTAREA') return
      c.style.height = 'auto'
      c.style.height = `${c.scrollHeight}px`
    }
    // Nombre: solo letras en mayuscula (con tildes y la Ñ) y un espacio entre palabras.
    // Cedula: solo numeros, hasta 10.
    // Los "x-" (oficina, correo, serie, detalles...) se dejan como se escriben.
    const limpiar = (cual: string, valor: string): string =>
      cual.startsWith('x-')
        ? valor
        : /Ci(-\d+)?$/.test(cual)
          ? valor.replace(/\D/g, '').slice(0, 10)
          : valor
              .toUpperCase()
              .replace(/[^A-ZÁÉÍÓÚÜÑ. ]/g, '')
              .replace(/ {2,}/g, ' ')
              .replace(/^ /, '')
    // La cedula se revisa como en Altas (provincia y digito verificador): roja, y al pasar el mouse
    // dice por que, mientras no sea valida
    const marcar = (c: HTMLTextAreaElement | HTMLInputElement): void => {
      if (!/Ci(-\d+)?$/.test(c.dataset.firma ?? '')) return
      const r = c.value ? revisarCedula(c.value) : null
      c.classList.toggle('invalida', Boolean(r && !r.valida))
      c.title = r && !r.valida ? r.motivo : ''
    }
    for (const campo of campos) {
      const cual = campo.dataset.firma ?? ''
      // Los del tecnico ("tecnico-<id>", "tecnicoCi-<id>") van aparte, por ticket
      const deTicket = cual.includes('-')
      const leer = (): string =>
        deTicket
          ? (actuales.current.porTicket?.[cual] ?? '')
          : String(
              actuales.current[cual as 'supervisor' | 'supervisorCi' | 'jefe' | 'jefeCi'] ?? ''
            )
      campo.value = leer()
      ajustar(campo)
      marcar(campo)
      campo.addEventListener('input', () => {
        const valor = limpiar(cual, campo.value)
        if (campo.value !== valor) campo.value = valor
        marcar(campo)
        // El mismo nombre en todas las hojas
        for (const otro of campos) {
          if (otro.dataset.firma !== cual) continue
          if (otro !== campo) otro.value = valor
          ajustar(otro)
        }
        actuales.current = deTicket
          ? {
              ...actuales.current,
              porTicket: { ...actuales.current.porTicket, [cual]: valor }
            }
          : { ...actuales.current, [cual]: valor }
        avisar.current(actuales.current)
      })
    }
    // Casillas para marcar con un clic (prioridad, tipo de equipo, repuestos, estado final): se
    // guarda lo marcado, separado por "|"
    const marcas = Array.from(
      raiz.querySelectorAll<HTMLInputElement>(
        'input[type=radio][data-firma], input[type=checkbox][data-firma]'
      )
    )
    for (const marca of marcas) {
      const cual = marca.dataset.firma ?? ''
      const guardado = actuales.current.porTicket?.[cual]
      if (guardado !== undefined) marca.checked = guardado.split('|').includes(marca.value)
      marca.addEventListener('change', () => {
        const valor = marcas
          .filter((m) => m.dataset.firma === cual && m.checked)
          .map((m) => m.value)
          .join('|')
        actuales.current = {
          ...actuales.current,
          porTicket: { ...actuales.current.porTicket, [cual]: valor }
        }
        avisar.current(actuales.current)
      })
    }
    // Categoria y trabajo realizado de Modificacion: cada cambio se avisa; el cuadro crece
    for (const campo of Array.from(
      raiz.querySelectorAll<HTMLSelectElement | HTMLTextAreaElement>('[data-campo]')
    )) {
      const nombre = campo.dataset.campo ?? ''
      if (campo instanceof HTMLTextAreaElement) {
        const crecer = (): void => {
          campo.style.height = 'auto'
          campo.style.height = `${campo.scrollHeight}px`
        }
        crecer()
        campo.addEventListener('input', () => {
          crecer()
          avisarCampo.current(nombre, campo.value)
        })
      } else {
        campo.addEventListener('change', () => avisarCampo.current(nombre, campo.value))
      }
    }
    // El cursor en el primer nombre que falte
    campos.find((c) => !c.value && !(c.dataset.firma ?? '').startsWith('x-'))?.focus()
  }, [html])

  // Las firmas guardadas en la base llegan despues de dibujar la hoja (2026-11-27): se ponen en los
  // campos del supervisor y del jefe que todavia estan vacios
  useEffect(() => {
    if (firmas === actuales.current) return
    actuales.current = { ...firmas, porTicket: actuales.current.porTicket ?? firmas.porTicket }
    llenarVacios(camposFirma.current, firmas)
  }, [firmas])

  return <div ref={caja} />
}

export default VistaOrdenes
