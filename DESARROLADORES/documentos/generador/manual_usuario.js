// Manual de usuario con el formato de la plantilla entregada por Christopher
const fs = require('fs')
const path = require('path')
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell,
  WidthType, ShadingType, BorderStyle, Header, PageNumber, Footer, TableOfContents, LevelFormat,
  PageBreak, ImageRun, TabStopType
} = require('docx')

const FUENTE = 'Times New Roman'
const AZUL = '2E74B5'
const ANCHO = 9026
const fino = { style: BorderStyle.SINGLE, size: 4, color: '000000' }

const corridas = (t, o = {}) =>
  String(t).split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((x) =>
    x.startsWith('**') ? new TextRun({ text: x.slice(2, -2), bold: true, ...o }) : new TextRun({ text: x, ...o }))
const p = (t) => new Paragraph({ children: corridas(t), spacing: { after: 160, line: 360 }, alignment: AlignmentType.JUSTIFIED })
const h1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] })
const h2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] })
const h3 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(t)] })
const vineta = (t, nivel = 0) => new Paragraph({ numbering: { reference: nivel ? 'circulos' : 'vinetas', level: 0 }, children: corridas(t), spacing: { after: 60 } })
const letra = (t) => new Paragraph({ numbering: { reference: 'letras', level: 0 }, children: corridas(t), spacing: { before: 120, after: 80 } })
let nPasos = 0
const numeraciones = []
const pasos = (items) => {
  const ref = `pasos${++nPasos}`
  numeraciones.push({ reference: ref, levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] })
  return items.map((t) => new Paragraph({ numbering: { reference: ref, level: 0 }, children: corridas(t), spacing: { after: 80 } }))
}
const salto = () => new Paragraph({ children: [new PageBreak()] })

function tabla(cab, filas, anchos) {
  const c = (t, w, negrita, fondo) => new TableCell({
    borders: { top: fino, bottom: fino, left: fino, right: fino }, width: { size: w, type: WidthType.DXA },
    shading: fondo ? { fill: fondo, type: ShadingType.CLEAR, color: 'auto' } : undefined,
    margins: { top: 50, bottom: 50, left: 90, right: 90 },
    children: [new Paragraph({ children: corridas(t, negrita ? { bold: true } : {}) })]
  })
  return [
    new Table({
      width: { size: anchos.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: anchos,
      rows: [new TableRow({ tableHeader: true, children: cab.map((x, i) => c(x, anchos[i], true, 'DEEAF6')) }), ...filas.map((f) => new TableRow({ cantSplit: true, children: f.map((x, i) => c(x, anchos[i])) }))]
    }),
    new Paragraph({ children: [], spacing: { after: 160 } })
  ]
}

let figura = 0
let carpeta = '.'
function captura(nombre, pie) {
  figura++
  const ruta = path.join(carpeta, `${nombre}.png`)
  const leyenda = new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240 }, children: [new TextRun({ text: `Ilustración ${figura}. ${pie}`, italics: true, size: 20 })] })
  if (!fs.existsSync(ruta)) {
    return [new Paragraph({ alignment: AlignmentType.CENTER, border: { top: fino, bottom: fino, left: fino, right: fino }, spacing: { before: 120, after: 60 }, children: [new TextRun({ text: `[Insertar captura: ${pie}]`, italics: true, color: '666666' })] }), leyenda]
  }
  const datos = fs.readFileSync(ruta)
  const w = datos.readUInt32BE(16)
  const h = datos.readUInt32BE(20)
  const ancho = 590
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 60 }, children: [new ImageRun({ type: 'png', data: datos, transformation: { width: ancho, height: Math.round((ancho * h) / w) }, altText: { title: pie, description: pie, name: nombre } })] }),
    leyenda
  ]
}

module.exports = function generar(salida, dirCapturas, logo) {
  carpeta = dirCapturas
  const logoDatos = fs.readFileSync(logo)

  const cabecera = new Header({
    children: [
      new Table({
        width: { size: ANCHO, type: WidthType.DXA },
        columnWidths: [1200, ANCHO - 1200],
        borders: { top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, bottom: { style: BorderStyle.SINGLE, size: 6, color: AZUL } },
        rows: [new TableRow({ children: [
          new TableCell({ width: { size: 1200, type: WidthType.DXA }, borders: { top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, bottom: { style: BorderStyle.SINGLE, size: 6, color: AZUL } }, children: [new Paragraph({ children: [new ImageRun({ type: 'png', data: logoDatos, transformation: { width: 44, height: 48 }, altText: { title: 'Logo FAE', description: 'Logo de la Fuerza Aérea Ecuatoriana', name: 'logo' } })] })] }),
          new TableCell({ width: { size: ANCHO - 1200, type: WidthType.DXA }, verticalAlign: 'center', borders: { top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, bottom: { style: BorderStyle.SINGLE, size: 6, color: AZUL } }, children: [
            new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'FUERZA AÉREA ECUATORIANA', bold: true, color: AZUL, font: 'Arial', size: 22 })] }),
            new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'DEPARTAMENTO DE TICS', bold: true, color: AZUL, font: 'Arial', size: 22 })] })
          ] })
        ] })]
      }),
      new Paragraph({ children: [] })
    ]
  })
  const pie = new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ children: [PageNumber.CURRENT], size: 20 })] })] })
  const guion = { style: BorderStyle.DASHED, size: 6, color: '000000', space: 24 }
  const pagina = {
    size: { width: 11906, height: 16838 },
    margin: { top: 1700, bottom: 1300, left: 1440, right: 1440, header: 500 },
    borders: { pageBorderTop: guion, pageBorderBottom: guion, pageBorderLeft: guion, pageBorderRight: guion }
  }

  const portada = [
    new Paragraph({ spacing: { before: 3600 }, children: [] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 480 }, children: [new TextRun({ text: 'MANUAL DE USUARIO DEL SISTEMA', bold: true, size: 32 })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 1800 }, children: [new TextRun({ text: '“HelpDesk TI” V 1.0.11', bold: true, size: 32 })] }),
    new Paragraph({ indent: { left: 700 }, children: [new TextRun({ text: 'Elaborado por: ', bold: true, size: 20 }), new TextRun({ text: 'Armas Piarpuezan Christopher Joel y Quito Soto Rosa Silvana', size: 20 })] }),
    new Paragraph({ spacing: { before: 4200 }, alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'Diciembre 2026', size: 18 })] }),
    salto()
  ]
  const indice = [
    new Paragraph({ spacing: { after: 240 }, children: [new TextRun({ text: 'INDICE GENERAL', bold: true, size: 24 })] }),
    new TableOfContents('Índice general', { hyperlink: true, headingStyleRange: '1-3' }),
    new Paragraph({ children: [new TextRun({ text: 'Para actualizar el índice en Word: clic derecho sobre él y "Actualizar campos".', italics: true, size: 16, color: '808080' })] }),
    salto()
  ]

  const cuerpo = [
    h1('1. Introducción'),
    p('HelpDesk TI es el sistema de mesa de ayuda y control de equipos del Departamento de TICs de la Fuerza Aérea Ecuatoriana. Está pensado para registrar las solicitudes de soporte técnico del personal, atenderlas con plazos y avisos en tiempo real, llevar el inventario de equipos informáticos con sus responsables y obtener reportes e informes, todo desde un mismo programa instalado en las PCs de la red interna.'),
    p('Este manual explica cómo usar cada pantalla según el rol de la persona: Administrador, Técnico o Usuario. Las capturas son del sistema real con personas y equipos inventados.'),

    h1('2. Implementación del Sistema'),
    letra('Requerimiento de Hardware'),
    p('Contar con:'),
    vineta('Computadora personal con Windows de 64 bits', 1),
    vineta('Conexión a la red interna de la institución', 1),
    vineta('Impresora para las hojas de trabajo, actas e informes (opcional)', 1),
    letra('Requerimiento de Software'),
    p('Contar con:'),
    vineta('Sistema operativo Windows 10 u 11 de 64 bits'),
    vineta('Programa HelpDesk TI instalado (lo instala TICs)'),
    vineta('Lector de PDF y Microsoft Excel para abrir los reportes'),
    p('La base de datos y el servidor los administra TICs. Las PCs del personal no necesitan instalar nada más.'),

    h1('3. Pantalla principal del sistema'),
    p('Al ingresar como técnico o administrador se muestra **Inicio**, con cuántos tickets hay en cada etapa y el resumen de los equipos. Al pulsar un cuadro se abre su lista. A la izquierda está el menú con los módulos del sistema. Arriba a la derecha están la campana de avisos y el nombre y el rol de quien ingresó: al pulsarlo se abre el menú de la cuenta, con **Cambiar clave**, el modo claro u oscuro de la pantalla y **Cerrar sesión**.'),
    ...captura('inicio', 'Pantalla principal del sistema'),
    p('Las secciones **Seguimiento y plazos**, **Reportes de tickets**, **Inventario de equipos**, **Administración** y **Ayuda** abren una página con una tarjeta por opción. Dentro de cada opción, el botón de arriba a la izquierda regresa a esa página.'),

    h1('4. Ingreso al Sistema'),
    p('Para acceder a la aplicación, la persona debe usar sus credenciales de acceso. Primero elige su rol en la parte superior del formulario:'),
    ...tabla(['Rol', 'Qué escribe'], [
      ['Usuario', 'Su número de cédula y su clave.'],
      ['Técnico', 'Elige su nombre en la lista y escribe su clave.'],
      ['Administrador', 'Su usuario y su clave.']
    ], [2400, 6626]),
    h2('4.1 Acceso'),
    p('En caso de que la persona no tenga credenciales de acceso, debe ponerse en contacto con el administrador del Departamento de TICs para que habilite su cuenta. La primera vez, la clave de un usuario es su número de cédula.'),
    ...captura('login', 'Pantalla de ingreso al sistema'),
    p('Una vez escritos los datos, se pulsa el botón **Ingresar** para entrar a los módulos que corresponden a su rol.'),
    h2('4.2 Primer ingreso y clave temporal'),
    p('La primera vez, o cuando TICs restablece una cuenta, el sistema pide cambiar la clave. Se escribe la clave nueva dos veces y se guarda. Las claves deben tener al menos 8 caracteres, una mayúscula, una minúscula y un número.'),
    h2('4.3 PC nueva'),
    p('La primera vez que se abre HelpDesk en una PC, pregunta cómo se usará la computadora. Se elige **Cliente** y el programa busca solo el servidor de la oficina (**Servidor** es solo para el equipo principal, que prepara TICs). Se espera a que diga **Conexión encontrada** y se ingresa con la cuenta habitual. No hace falta escribir direcciones ni claves de conexión.'),

    h1('5. Módulos que integran el sistema'),
    p('Los módulos que integran el sistema se encuentran en el menú lateral. El administrador ve todos; el técnico ve Inicio, Gestión de tickets, Inventario de equipos, Informe técnico y Ayuda; el usuario solo ve su portal.'),

    h2('5.1 Módulo de Administrador'),
    p('Este módulo permite manejar todas las funciones del sistema: seguimiento, reportes, equipos, escalafón, cuentas, conexiones y respaldos. Además, el administrador tiene todas las opciones del técnico (sección 5.2).'),
    h3('5.1.1 Sección Seguimiento y plazos'),
    ...captura('seguimiento-plazos', 'Seguimiento y plazos'),
    vineta('**Equipos por devolver:** equipos de tickets que cumplieron su plazo en TICs sin solución. Se abre el ticket y se usa "Equipo devuelto" al entregarlo; los entregados quedan en "Ya devueltos".'),
    ...captura('equipos-por-devolver', 'Equipos por devolver'),
    vineta('**En espera de repuesto:** tickets EN ESPERA porque falta un repuesto, con su plazo de 30 días.'),
    ...captura('incidencias-del-mes', 'En espera de repuesto'),
    vineta('**Tickets archivados:** tickets que cumplieron su plazo. Se pueden reabrir durante 3 meses si llega la pieza; después pasan a No solucionados.'),
    ...captura('esperando-pieza', 'Tickets archivados'),
    vineta('**Tickets anulados:** consulta y exportación de los tickets anulados con su motivo, por periodo.'),
    ...captura('tickets-anulados', 'Tickets anulados'),
    h3('5.1.2 Secciones Reportes de tickets, Informe técnico y Reporte de equipos'),
    p('**Reportes de tickets** reúne el reporte personalizado, los informes del mes y del trimestre, el resumen por reparto y la auditoría de secuencia. **Informe técnico** y **Reporte de equipos** tienen su propio botón en el menú.'),
    ...captura('reportes-tickets', 'Reportes de tickets'),
    p('**Resumen por reparto:** de un rango de fechas, una fila por reparto con cuántos tickets hay en cada estado y el total; se exporta en PDF. **Auditoría de secuencia:** por reparto y año, el último ticket emitido, los tickets guardados, los folios abiertos sin guardar (se pulsó Generar ticket y no se registró), con la PC y la hora, y los saltos en la secuencia, que deben ser 0. Sirven para auditorías.'),
    ...captura('resumen-reparto', 'Resumen por reparto'),
    ...captura('control-numeracion', 'Auditoría de secuencia de tickets'),
    p('**Reporte personalizado:** se marcan los estados, se elige el periodo (este mes, mes anterior, trimestre, todas las fechas u otro) y, si se desea, la categoría y el técnico. Se pulsa **Exportar Excel** o **Exportar PDF**. Los gráficos muestran los porcentajes por categoría, estado y técnico. **Limpiar filtros** vuelve a empezar.'),
    ...captura('reportes', 'Reporte personalizado'),
    p('**Informe del mes** e **Informe del trimestre:** se elige el mes o el trimestre y se pulsa **Exportar PDF**. También se puede ver un solo reparto. Muestran tickets recibidos, solucionados, abiertos, no solucionados y anulados, el tiempo promedio de atención y gráficos.'),
    ...captura('informe-del-mes', 'Informe del mes'),
    ...captura('informe-del-trimestre', 'Informe del trimestre'),
    p('**Informe técnico:** lo hacen el administrador y el técnico. Se elige el tipo de cambio o daño (disco duro, tarjeta de red, fuente de poder, mainboard, memoria RAM, monitor, teclado, mouse o informe múltiple) y se llena el informe en el formato de TICs.'),
    vineta('**Número:** al lado de **Nro.** se escriben las siglas, por ejemplo FA-JI-H; solo letras, números y guiones. Si el reparto de quien hace el informe ya tiene siglas guardadas, salen solas. El número es automático: si en el año no hay informes con esas siglas empieza en 0001, y si ya hay, sigue la secuencia (FA-JI-H-2026-0002-O). Se aparta al guardar el PDF.'),
    vineta('**Registro de informes** (solo el administrador): lista de los informes emitidos con su número, fecha, equipos, firma y quién los generó.'),
    ...captura('informe-tecnico', 'Informe técnico'),
    p('**Reporte de equipos:** se eligen los equipos (situación, reparto, directoría, tipo, propiedad, conexión, dominio) y las columnas, se revisa abajo lo que lleva el reporte y se pulsa **Exportar Excel** o **Exportar PDF**.'),
    ...captura('reporte-equipos', 'Reporte de equipos'),
    h3('5.1.3 Sección Inventario de equipos'),
    ...captura('inventario-equipos', 'Inventario de equipos'),
    p('En todas las pantallas de equipos, arriba a la izquierda está el selector **Reparto**. Con **Todos los repartos** (y el total de equipos) se ve el parque completo; al elegir un reparto se ve solo el suyo. La lista separa los repartos **Con parque cargado**, con cuántos equipos tiene cada uno, de los **Sin parque, vacíos**, y al lado dice cuántos hay de cada tipo.'),
    p('**Control de equipos:** muestra los equipos en uso, con responsable, en bodega, en reparación y sin custodio. Al pulsar un cuadro se ven sus equipos. Desde aquí también se ingresa un equipo nuevo y se exporta la lista en Excel.'),
    p('**Parque informático:** la composición del parque por procesador, memoria, almacenamiento y sistema operativo, de un reparto o de todos. Al pulsar un grupo se ven sus equipos.'),
    ...captura('panel-equipos', 'Control de equipos'),
    p('**Rastreo de equipos:** muestra dónde está cada equipo y quién lo tiene, con filtros por reparto, directoría y sección. **Ver equipo** abre su ficha con los movimientos. En **Reemplazar equipo** se cambia el equipo de una persona por otro: el anterior va a la bodega, el nuevo queda a su nombre y se puede imprimir el acta.'),
    ...captura('rastreo-equipos', 'Rastreo de equipos'),
    p('**Consulta de equipos:** búsqueda por código, serie, MAC, IP, nombre o cédula, con filtros por reparto y por responsable.'),
    ...captura('consulta-equipos', 'Consulta de equipos'),
    p('**Equipos sin responsable:** equipos que no tienen una persona del escalafón como responsable: no se encontró o no se eligió al cargar el parque, o su responsable ya no consta en el escalafón. La columna **Ubicación** muestra la directoría y la sección que el equipo conserva, y **Custodio en inventario anterior**, el nombre que traía el archivo; las dos ayudan a saber a quién asignarlo. Con **Asignar** se busca a la persona por cédula o por nombre.'),
    ...captura('equipos-sin-responsable', 'Equipos sin responsable'),
    h3('5.1.4 Sección Administración'),
    ...captura('administracion', 'Administración'),
    p('**Actualizar escalafón:** se elige el Excel o CSV del escalafón. El sistema muestra un resumen de nuevos, actualizados, no vigentes y eliminados; no se cambia nada hasta pulsar **Aplicar**. Las filas con error dicen el número de fila, la cédula y el nombre de la persona. Los equipos de quien ya no consta o pasa a otro reparto quedan **sin responsable**: se ven en una lista antes de aplicar y en el detalle de cada actualización, y después se buscan en Control de equipos con el filtro Sin responsable. Abajo queda el historial de actualizaciones. Mientras haya un archivo revisado sin aplicar, si se intenta salir de la pantalla, cerrar sesión o cerrar la ventana, el sistema pregunta y se puede pulsar **Cancelar** para quedarse.'),
    ...captura('escalafon', 'Actualizar escalafón'),
    p('**Cargar parque informático:** registra o actualiza los equipos de un reparto desde el Excel o CSV que exporta OCS Inventory, la matriz de activos o la plantilla del programa.'),
    ...pasos([
      'En **Archivo** se elige el reparto de los equipos (con **Nuevo reparto** se agrega uno que falte) y el archivo. **Descargar plantilla** da un Excel vacío con las columnas y las instrucciones.',
      'En **Columnas** se revisa qué dato es cada columna. Se puede guardar ese formato para la próxima vez.',
      'En **Revisar y aplicar** se ven los equipos nuevos, los que cambian y las filas con error. Si hace falta, se deciden dos cosas antes de aplicar: los **Responsables por confirmar** y las **Directorías del archivo que no están en el catálogo**. No se cambia nada hasta pulsar **Confirmar y aplicar**.'
    ]),
    p('La carga es inteligente: entiende archivos hechos a mano y sin cédulas.'),
    vineta('**Sin código:** "No", "S/N" o un texto sin números en el código del bien cuentan como vacío. Un equipo sin código, serie, MAC, nombre ni IP entra igual con su código TIC y queda sin identificar; en la siguiente carga se reconoce por su responsable, marca y procesador.'),
    vineta('**Responsable sin cédula:** se busca por el nombre en el escalafón. Se asigna solo si es seguro (mismo nombre, grado y reparto). Si hay dudas (otro grado por un ascenso, otro reparto, varias personas o una letra de diferencia, como Jhonn por Jhon), sale en **Responsables por confirmar** con las personas posibles: se elige una o se deja vacío para asignarlo después en Equipos sin responsable. "Sin uso" o "Sin usuario actual" no se buscan.'),
    vineta('**Directorías:** si el archivo no trae la directoría, se usa lo que dice la sección. Lo que no esté en el catálogo sale con una abreviatura propuesta (por ejemplo, Educación Militar queda EDUMIL), que se puede corregir, cambiar por una directoría que ya existe o no poner. Las nuevas se crean como propias del reparto y no se mezclan con las de la sede.'),
    p('La carga no cambia el responsable que un equipo ya tiene, no toca los dados de baja y solo pasa un equipo de otro reparto si el administrador lo marca. Los que no vienen en el archivo se conservan. Al elegir el reparto, la lista dice cuáles ya tienen su parque cargado y cuáles están vacíos.'),
    ...captura('cargar-inventario', 'Cargar parque informático'),
    p('**Cuentas del personal:** las cuentas de quienes piden ayuda. **Activar cuentas de personal** da acceso por reparto o directoría. Los cuadros muestran cuántas cuentas están habilitadas, con clave temporal, bloqueadas, desactivadas o no vigentes; en la lista se restablece la clave, se desactiva o se desbloquea cada una.'),
    ...captura('cuentas-personal', 'Cuentas del personal'),
    p('**Cuentas de TICs:** en las pestañas Administradores y Técnicos se crean cuentas, se restablecen claves y se activan, desactivan o desbloquean. Al crear un técnico se escribe primero su **cédula**: el sistema lo busca en el escalafón, llena su grado y nombre, muestra su reparto y su correo, y deja la cédula vinculada para la orden de trabajo. Hay dos tipos de administrador: el **maestro** puede todo; el **administrador** normal no maneja otros administradores, no controla las PCs y no ve **Backup y restauración**, **Registro de actividad** ni **Encerar el sistema**. Al crear un administrador, el maestro elige su tipo, y lo puede cambiar después. El maestro también puede **eliminar** a un técnico sin tickets abiertos, con su motivo: deja de aparecer en las listas, pero sus tickets conservan su nombre.'),
    ...captura('usuarios-tecnicos', 'Cuentas de TICs, pestaña Técnicos'),
    p('**Conexiones en red:** indica qué PC es el servidor y qué PCs abrieron HelpDesk en los últimos 30 días, con su usuario, versión y último contacto. Los cuadros separan las conectadas, sin contacto, bloqueadas y por actualizar. Desde aquí se activa la conexión automática de las PCs nuevas.'),
    ...captura('conexiones', 'Conexiones en red'),
    p('El administrador maestro controla qué PCs entran:'),
    ...tabla(['Botón', 'Qué hace'], [
      ['Bloquear', 'Nadie puede entrar a HelpDesk desde esa PC hasta que se la permita. Pide el motivo.'],
      ['Permitir', 'Quita el bloqueo.'],
      ['Cerrar sesión', 'Saca a la persona de esa PC en un minuto como máximo. Puede volver a entrar. Necesita la versión nueva del programa en esa PC.'],
      ['Eliminar', 'Quita de la lista una PC sin contacto y sin bloqueo. Si vuelve a abrir HelpDesk, aparece otra vez.']
    ], [2400, 6626]),
    p('La PC servidor no se puede bloquear. Bloquear una PC no bloquea a la persona: para eso se desactiva su cuenta.'),
    ...captura('conexiones-bloquear', 'Bloquear una PC'),
    p('**Pies de firma:** el grado y nombre y la cédula del supervisor y del jefe de departamento, que salen impresos bajo su línea de firma en todas las órdenes de trabajo. Se escriben una vez y se pulsa **Guardar**; cuando cambie la persona, se escribe el nuevo. **Quitar** deja la línea para firmar y escribir a mano. En Consulta la hoja sale con estos nombres, solo para ver e imprimir. En Modificación se pueden cambiar sobre la hoja solo para esa impresión, y también se pueden llenar los espacios en blanco (oficina, marca, repuestos, prioridad...), que salen en el PDF pero no se guardan.'),
    ...captura('firmas-orden', 'Pies de firma de la orden de trabajo'),
    p('**Siglas del informe:** las siglas del informe técnico de cada reparto, por ejemplo FA-JI-H. Salen solas en la hoja del informe de quien trabaja en ese reparto y se pueden cambiar ahí. Si un reparto no tiene, quedan guardadas las primeras que se usen en un informe.'),
    p('**Prioridad por grado:** la prioridad (baja, media, alta o crítica) que reciben los tickets según el grado de quien pide ayuda. El cambio se guarda al elegir y vale para los tickets nuevos.'),
    ...captura('prioridad-grados', 'Prioridad por grado'),
    p('**Registro de actividad** (solo el administrador maestro): quién entró, quién se equivocó de clave, quién salió y qué hizo cada uno (por ejemplo, «Solucionó un ticket · Ticket BAMAS-015/2026»), desde qué PC y a qué hora. Se elige el rango de fechas y se puede buscar por persona, PC o ticket. Lo más reciente sale arriba.'),
    ...captura('actividad', 'Registro de actividad'),
    p('**Encerar el sistema** (solo el administrador maestro): borra todos los tickets, los técnicos y los informes técnicos, y la numeración vuelve a 001. Conserva el escalafón, los equipos y la configuración. Pide el motivo o memorando que lo autoriza y la clave del administrador maestro. Debe hacerse en la PC servidor, donde saca un respaldo antes de borrar; desde otra PC no puede sacarlo y lo avisa en rojo. Para un ticket equivocado no se encera: se da de baja en **Bajas**.'),
    ...captura('encerar', 'Encerar el sistema'),
    p('**Backup y restauración** (solo el administrador maestro): revisa el estado de los respaldos de la PC servidor, hace un **Backup externo** a una memoria USB y permite **Restaurar sistema**. Los respaldos van cifrados con una frase, que se pone o se cambia al final de la página, en **Frase de los respaldos**. Al ponerla, el respaldo automático de todos los días queda programado; la PC servidor debe quedar encendida y con la sesión de Windows iniciada. Anote la frase en la Hoja de claves y guárdela bajo llave, lejos de la USB: si se daña la PC servidor, sin ella no se pueden abrir los respaldos. Al cambiarla, guarde también la anterior, porque los respaldos de antes se abren con esa.'),
    ...captura('backup', 'Backup y restauración'),
    p('**Versión nueva del programa:** TICs entrega el instalador nuevo. Se abre en cada PC y se pulsa **Actualizar** y luego **Instalar**. Si el HelpDesk está abierto, se cierra solo; no se pierde nada y no pide ninguna clave. Antes, TICs actualiza la base del servidor: si una PC tiene una versión más nueva que la base, al entrar sale una franja roja que dice que la base no está al día, y hay que avisar a TICs.'),
    h3('5.1.5 Sección Ayuda'),
    p('**Registro de errores:** muestra lo que falló en esa PC durante el mes actual y el anterior, sin datos personales. **Copiar reporte técnico** copia la lista para pedir soporte.'),
    ...captura('registro-errores', 'Registro de errores'),

    h2('5.2 Módulo Técnico'),
    p('El técnico registra y atiende los tickets. Ve Inicio y las secciones Gestión de tickets, Inventario de equipos (Control y Rastreo de equipos), Informe técnico (como en la sección 5.1.2, sin el Registro de informes) y Ayuda (Problemas comunes).'),
    h3('5.2.1 Sección Gestión de tickets'),
    p('**Altas:** registra un ticket nuevo en dos pasos.'),
    ...pasos([
      'En **Solicitante** se escribe la cédula o se busca por nombre a la persona que necesita la atención. El sistema completa nombres, grado y reparto desde el escalafón y muestra sus equipos asignados. Con **Modificar datos** se corrige el reparto, la directoría, la sección, el teléfono o el correo.',
      'Se pulsa **Generar ticket** y se confirma. El sistema asigna el número con las siglas del **reparto de la persona** (por ejemplo BAMAS-015/2026); nadie lo elige. Cada reparto lleva su propia numeración, que empieza en 001 cada año.',
      'En **Problema** se abre la hoja del ticket. La prioridad sale del grado; **Caso prioritario** la pasa a crítica y el ticket sale primero en Atención técnica.',
      'Se elige el equipo asignado, se registra uno nuevo, se asigna uno existente o se marca red o internet, impresora compartida u otro servicio. Se describe el problema y se responde si la persona deja el equipo en TICs y quién lo deja.',
      'Se pulsa **Registrar ticket**. Después se puede imprimir la hoja de trabajo.'
    ]),
    ...captura('altas', 'Altas, paso Solicitante'),
    ...captura('altas-problema', 'Altas, paso Problema'),
    p('**Atención técnica:** reúne todo lo que falta por hacer, con filtros Todos, Esperando atención, Siendo atendidos, En espera y Equipos por devolver. Los colores avisan el tiempo: verde va bien, amarillo se acaba el plazo y rojo ya se pasó. Se abre cada ticket con **Abrir ticket**.'),
    ...captura('atencion', 'Atención técnica'),
    p('Dentro del ticket se elige el técnico, se escribe el trabajo y se usan los botones de arriba, que cambian según el estado:'),
    ...captura('atencion-ticket', 'Ticket abierto en Atención técnica'),
    ...tabla(['Acción', 'Qué hace'], [
      ['Empezar a atender', 'El técnico toma el ticket. Pasa a SIENDO ATENDIDO.'],
      ['Poner en espera', 'Falta una pieza o algo externo. Pasa a EN ESPERA.'],
      ['Llegó el repuesto', 'Un ticket EN ESPERA vuelve a SIENDO ATENDIDO.'],
      ['Solucionar', 'Registra el trabajo realizado. Pasa a SOLUCIONADO y se entrega el equipo.'],
      ['Equipo devuelto', 'Registra la entrega del equipo sin solución y quién lo retira.'],
      ['Reabrir', 'Vuelve a atender un ticket archivado dentro del plazo.']
    ], [2400, 6626]),
    p('**Modificación:** corrige una orden ya registrada. Se busca por cédula o se elige de los tickets recientes, se pulsa **Modificar la orden** y se guardan los cambios. **Reactivar orden** vuelve a abrir una orden cerrada.'),
    ...captura('modificacion', 'Modificación de órdenes de trabajo'),
    p('**Consulta:** busca tickets por cédula del solicitante o desde los tickets recientes, y muestra la hoja de trabajo y el historial de cada uno.'),
    ...captura('consulta', 'Consulta de tickets'),
    p('**Bajas:** busca el ticket por número o por cédula. Solo el administrador puede darlo de baja, con su motivo; luego se imprime el acta. Abajo se listan los tickets dados de baja.'),
    ...captura('bajas', 'Baja de tickets'),
    h3('5.2.2 Sección Ayuda'),
    p('**Problemas comunes:** explica qué hacer en los casos más frecuentes, como clave olvidada, sin conexión con el servidor, la cédula no aparece o el equipo no aparece. Se pulsa el problema para ver los pasos.'),
    ...captura('problemas-comunes', 'Problemas comunes'),

    h2('5.3 Módulo Usuario'),
    p('El usuario (solicitante) ingresa con su cédula y su clave. En **Inicio** ve sus órdenes de trabajo con su estado y los equipos que tiene a su nombre.'),
    ...captura('portal-usuario', 'Inicio del usuario'),
    p('Para pedir ayuda:'),
    ...pasos([
      'Pulsa **Generar orden de trabajo**. Sus datos salen solos del escalafón; si algo falta o cambió, usa **Modificar datos**.',
      'Pulsa **Generar ticket** y confirma. El sistema le da el número de su solicitud.',
      'Elige el equipo o servicio que tiene el problema, explica con sus palabras qué pasa e indica si deja el equipo en TICs.',
      'Pulsa **Registrar ticket**, revisa el resumen y confirma. La orden llega a TICs y su avance se ve en **Inicio**.'
    ]),
    ...captura('portal-orden', 'Generar una orden de trabajo'),

    h1('6. Salir'),
    p('Para terminar se pulsa el nombre, arriba a la derecha, y luego **Cerrar sesión**. El sistema vuelve a la pantalla de ingreso. Si se cierra la ventana con un ticket generado y sin registrar, el sistema pregunta antes de cerrar.'),
    p('Para cambiar la clave en cualquier momento se usa **Cambiar clave**, en el mismo menú.')
  ]

  const doc = new Document({
    creator: 'Christopher Armas',
    title: 'Manual de usuario del sistema HelpDesk TI',
    styles: {
      default: { document: { run: { font: FUENTE, size: 24 } } },
      paragraphStyles: [
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FUENTE, size: 24, bold: true }, paragraph: { spacing: { before: 240, after: 160 }, keepNext: true, outlineLevel: 0, indent: { left: 360 } } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FUENTE, size: 24, bold: true }, paragraph: { spacing: { before: 200, after: 120 }, keepNext: true, outlineLevel: 1 } },
        { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FUENTE, size: 24, bold: true }, paragraph: { spacing: { before: 200, after: 120 }, keepNext: true, outlineLevel: 2 } }
      ]
    },
    numbering: {
      config: [
        { reference: 'vinetas', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1080, hanging: 360 } } } }] },
        { reference: 'circulos', levels: [{ level: 0, format: LevelFormat.BULLET, text: 'o', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1440, hanging: 360 } } } }] },
        { reference: 'letras', levels: [{ level: 0, format: LevelFormat.LOWER_LETTER, text: '%1)', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
        ...numeraciones
      ]
    },
    sections: [{ properties: { page: pagina }, headers: { default: cabecera }, footers: { default: pie }, children: [...portada, ...indice, ...cuerpo] }]
  })
  return Packer.toBuffer(doc).then((b) => fs.writeFileSync(salida, b))
}

if (require.main === module) module.exports(process.argv[2], process.argv[3], process.argv[4]).then(() => console.log('ok'))
