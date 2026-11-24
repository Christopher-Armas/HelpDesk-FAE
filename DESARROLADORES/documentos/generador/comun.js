const d = require('docx')
const {
  Document, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell,
  WidthType, ShadingType, BorderStyle, Header, Footer, PageNumber, TableOfContents,
  LevelFormat, PageBreak
} = d

const ANCHO = 9026 // A4 con margenes de 2,5 cm aprox
const borde = { style: BorderStyle.SINGLE, size: 4, color: '9AA5B1' }
const bordes = { top: borde, bottom: borde, left: borde, right: borde }

function texto(t, o = {}) {
  // **negrita** dentro del texto
  const partes = String(t).split(/(\*\*[^*]+\*\*)/)
  return partes.filter(Boolean).map((p) =>
    p.startsWith('**') ? new TextRun({ text: p.slice(2, -2), bold: true, ...o }) : new TextRun({ text: p, ...o })
  )
}
const p = (t, o = {}) => new Paragraph({ children: texto(t), spacing: { after: 120 }, ...o })
const h1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] })
const h2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] })
const h3 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(t)] })
const vineta = (t, nivel = 0) => new Paragraph({ numbering: { reference: 'vinetas', level: nivel }, children: texto(t), spacing: { after: 60 } })
let listaNum = 0
const pasos = (items) => {
  const ref = `pasos${++listaNum}`
  numeraciones.push({
    reference: ref,
    levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }]
  })
  return items.map((t) => new Paragraph({ numbering: { reference: ref, level: 0 }, children: texto(t), spacing: { after: 60 } }))
}
const salto = () => new Paragraph({ children: [new PageBreak()] })

function tabla(cabecera, filas, anchos) {
  const total = anchos.reduce((a, b) => a + b, 0)
  const celda = (t, cab) =>
    new TableCell({
      borders: bordes,
      width: { size: 0, type: WidthType.DXA },
      shading: cab ? { fill: 'DCE4EE', type: ShadingType.CLEAR, color: 'auto' } : undefined,
      margins: { top: 60, bottom: 60, left: 100, right: 100 },
      children: [new Paragraph({ children: texto(t, cab ? { bold: true } : {}) })]
    })
  const fila = (cols, cab) =>
    new TableRow({
      tableHeader: cab,
      children: cols.map((c, i) => {
        const x = celda(c, cab)
        x.options = undefined
        return new TableCell({
          borders: bordes,
          width: { size: anchos[i], type: WidthType.DXA },
          shading: cab ? { fill: 'DCE4EE', type: ShadingType.CLEAR, color: 'auto' } : undefined,
          margins: { top: 60, bottom: 60, left: 100, right: 100 },
          children: [new Paragraph({ children: texto(c, cab ? { bold: true } : {}) })]
        })
      })
    })
  return [
    new Table({ width: { size: total, type: WidthType.DXA }, columnWidths: anchos, rows: [fila(cabecera, true), ...filas.map((f) => fila(f, false))] }),
    new Paragraph({ children: [], spacing: { after: 120 } })
  ]
}

let figura = 0
function captura(descripcion) {
  figura++
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 60 },
      border: { top: borde, bottom: borde, left: borde, right: borde },
      shading: { fill: 'F3F5F8', type: ShadingType.CLEAR, color: 'auto' },
      children: [new TextRun({ text: `[Insertar captura: ${descripcion}]`, italics: true, color: '6B7785' })]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [new TextRun({ text: `Figura ${figura}. ${descripcion}`, italics: true, size: 20 })]
    })
  ]
}

const numeraciones = [
  {
    reference: 'vinetas',
    levels: [
      { level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } },
      { level: 1, format: LevelFormat.BULLET, text: '◦', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1440, hanging: 360 } } } }
    ]
  }
]

function portada(titulo, subtitulo, version) {
  const c = (t, o = {}) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 160 }, children: [new TextRun({ text: t, ...o })] })
  return [
    new Paragraph({ spacing: { before: 1800 }, children: [] }),
    c('FUERZA AÉREA ECUATORIANA', { bold: true, size: 28 }),
    c('Departamento de Tecnologías de la Información y Comunicaciones (TICs)', { size: 22 }),
    new Paragraph({ spacing: { before: 1200 }, children: [] }),
    c(titulo, { bold: true, size: 44, color: '1F3A5F' }),
    c(subtitulo, { size: 28 }),
    new Paragraph({ spacing: { before: 1400 }, children: [] }),
    c(`Versión del sistema: ${version}`, { size: 22 }),
    c('Elaborado por: [nombres completos de los autores]', { size: 22 }),
    c('Prácticas preprofesionales, Universidad de las Fuerzas Armadas ESPE', { size: 22 }),
    c('Quito, noviembre de 2026', { size: 22 }),
    salto()
  ]
}

function documento(titulo, hijos) {
  return new Document({
    creator: 'Christopher Armas',
    title: titulo,
    styles: {
      default: { document: { run: { font: 'Arial', size: 22 } } },
      paragraphStyles: [
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Arial', size: 32, bold: true, color: '1F3A5F' }, paragraph: { spacing: { before: 360, after: 160 }, keepNext: true, outlineLevel: 0 } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Arial', size: 26, bold: true, color: '1F3A5F' }, paragraph: { spacing: { before: 240, after: 120 }, keepNext: true, outlineLevel: 1 } },
        { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Arial', size: 23, bold: true }, paragraph: { spacing: { before: 200, after: 100 }, keepNext: true, outlineLevel: 2 } }
      ]
    },
    numbering: { config: numeraciones },
    sections: [
      {
        properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1418, bottom: 1418, left: 1440, right: 1440 } } },
        headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: `HelpDesk TI - ${titulo}`, size: 18, color: '6B7785' })] })] }) },
        footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: ['Página ', PageNumber.CURRENT, ' de ', PageNumber.TOTAL_PAGES], size: 18, color: '6B7785' })] })] }) },
        children: hijos
      }
    ]
  })
}

const indice = () => [
  new Paragraph({ children: [new TextRun({ text: 'Contenido', bold: true, size: 32, color: '1F3A5F' })], spacing: { after: 200 } }),
  new TableOfContents('Contenido', { hyperlink: true, headingStyleRange: '1-2' }),
  p('Para actualizar el índice en Word: clic derecho sobre él y "Actualizar campos".', { children: [new TextRun({ text: 'Para actualizar el índice en Word: clic derecho sobre él y "Actualizar campos".', italics: true, size: 18, color: '6B7785' })] }),
  salto()
]

module.exports = { d, p, h1, h2, h3, vineta, pasos, salto, tabla, captura, portada, documento, indice, ANCHO, reiniciarFiguras: () => (figura = 0) }
