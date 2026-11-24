const fs = require('fs')
const path = require('path')
const { Packer } = require('docx')
const { reiniciarFiguras } = require('./comun')
const version = '1.0.7'
const salida = process.argv[2]
fs.mkdirSync(salida, { recursive: true })
;(async () => {
  for (const [archivo, gen] of [['Manual_tecnico_HelpDesk_TI.docx', require('./tecnico')]]) {
    reiniciarFiguras()
    fs.writeFileSync(path.join(salida, archivo), await Packer.toBuffer(gen(version)))
    console.log('ok', archivo)
  }
})()
