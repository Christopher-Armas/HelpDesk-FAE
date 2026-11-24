// Hoja de claves del HelpDesk TI: una pagina para imprimir y llenar A MANO, que se entrega en sobre
// cerrado al responsable de TICs. Este programa no lleva ningun valor de clave.
// Uso: node hoja_claves.js <salida.docx>   (guardarla fuera del repositorio, por ejemplo el escritorio)
const fs = require('fs')
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  ShadingType,
  BorderStyle
} = require('docx')

const FUENTE = 'Arial'
const fino = { style: BorderStyle.SINGLE, size: 4, color: '000000' }
const bordes = { top: fino, bottom: fino, left: fino, right: fino }
const texto = (t, extra = {}) => new TextRun({ text: t, font: FUENTE, size: 20, ...extra })
const parrafo = (t, extra = {}, despues = 120) =>
  new Paragraph({ spacing: { after: despues }, children: [texto(t, extra)] })

const celda = (t, ancho, cabecera = false) =>
  new TableCell({
    borders: bordes,
    width: { size: ancho, type: WidthType.DXA },
    shading: cabecera ? { fill: 'D9D9D9', type: ShadingType.CLEAR, color: 'auto' } : undefined,
    margins: { top: 80, bottom: 80, left: 90, right: 90 },
    children: [new Paragraph({ children: [texto(t, cabecera ? { bold: true } : {})] })]
  })

const CLAVES = [
  ['Usuario y clave del administrador "general"', 'Entrar al HelpDesk como administrador.'],
  ['Clave de conexión (helpdesk_app)', 'Configurar cada PC (Configuración inicial).'],
  ['Clave de postgres', 'Administrar la base en el servidor.'],
  ['Frase de los respaldos', 'Abrir los respaldos (disco y USB).'],
  ['Frase de la clave de firma', 'Abrir el archivo clave_privada_firma.pem.']
]
const anchos = [2900, 3000, 3826]

const doc = new Document({
  sections: [
    {
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1100, bottom: 1100, left: 1100, right: 1100 }
        }
      },
      children: [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 80 },
          children: [texto('HOJA DE CLAVES - HELPDESK TI', { bold: true, size: 28 })]
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 240 },
          children: [texto('CONFIDENCIAL: llenar a mano. No escanear, fotografiar ni enviar por correo.', { bold: true, color: 'C00000' })]
        }),
        parrafo(
          'Se entrega en sobre cerrado al responsable de TICs y se guarda bajo llave, separada de la USB con la clave de firma. Si una clave cambia, se tacha y se escribe la nueva con la fecha. Cómo se cambia cada clave está en el manual técnico, sección 19.7.'
        ),
        new Table({
          width: { size: anchos.reduce((a, b) => a + b, 0), type: WidthType.DXA },
          columnWidths: anchos,
          rows: [
            new TableRow({
              tableHeader: true,
              children: [
                celda('Clave', anchos[0], true),
                celda('Para qué', anchos[1], true),
                celda('Valor (escribir a mano)', anchos[2], true)
              ]
            }),
            ...CLAVES.map(
              ([clave, para]) =>
                new TableRow({
                  height: { value: 900, rule: 'atLeast' },
                  children: [celda(clave, anchos[0]), celda(para, anchos[1]), celda('', anchos[2])]
                })
            )
          ]
        }),
        parrafo('', {}, 240),
        parrafo('Fecha de entrega: ____________________'),
        parrafo('Entrega (nombre y firma): ______________________________________________', {}, 360),
        parrafo('Recibe, responsable de TICs (nombre y firma): ______________________________')
      ]
    }
  ]
})

Packer.toBuffer(doc).then((b) => {
  fs.writeFileSync(process.argv[2], b)
  console.log('ok')
})
