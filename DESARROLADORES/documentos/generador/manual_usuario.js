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
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 1800 }, children: [new TextRun({ text: '“HelpDesk TI” V 1.0.7', bold: true, size: 32 })] }),
    new Paragraph({ indent: { left: 700 }, children: [new TextRun({ text: 'Elaborado por: ', bold: true, size: 20 }), new TextRun({ text: '[Nombres completos de los autores]', size: 20 })] }),
    new Paragraph({ spacing: { before: 4200 }, alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'Noviembre 2026', size: 18 })] }),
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
    p('Este manual explica cómo usar cada pantalla según el rol de la persona: Administrador, Técnico o Usuario. Las capturas son del sistema real; los datos personales aparecen difuminados para protegerlos.'),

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
    p('Al ingresar como técnico o administrador se muestra la pantalla principal. A la izquierda está el menú con los módulos del sistema; arriba a la derecha están la campana de avisos, **Cambiar clave** y **Cerrar sesión**. Debajo del logo se indica el rol y el nombre de quien ingresó.'),
    ...captura('principal', 'Pantalla principal del sistema'),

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
    p('La primera vez que se abre HelpDesk en una PC, el programa busca solo el servidor de la oficina. Se espera a que diga **Conexión encontrada** y se ingresa con la cuenta habitual. No hace falta escribir direcciones ni claves de conexión.'),

    h1('5. Módulos que integran el sistema'),
    p('Los módulos que integran el sistema se encuentran en el menú lateral. El administrador ve todos; el técnico ve Ingreso de tickets, Control de equipos y Ayuda; el usuario solo ve su portal.'),

    h2('5.1 Módulo de Administrador'),
    p('Este módulo permite manejar todas las funciones del sistema: incidencias, reportes, equipos, escalafón, cuentas, conexiones y respaldos. Además, el administrador tiene todas las opciones del técnico (sección 5.2).'),
    h3('5.1.1 Sección Consulta de incidencias'),
    vineta('**Equipos por devolver:** equipos de tickets que cumplieron su plazo en TICs sin solución. Se abre el ticket y se usa "Equipo devuelto" al entregarlo; los entregados quedan en "Ya devueltos".'),
    ...captura('equipos-por-devolver', 'Equipos por devolver'),
    vineta('**Incidencias del mes:** tickets EN ESPERA porque falta un repuesto, con su plazo de 30 días.'),
    ...captura('incidencias-del-mes', 'Incidencias del mes'),
    vineta('**Esperando pieza:** tickets archivados que se pueden reabrir en Modificación durante 3 meses si llega la pieza.'),
    ...captura('esperando-pieza', 'Esperando pieza'),
    vineta('**Tickets anulados:** consulta y exportación de los tickets anulados con su motivo, por periodo.'),
    ...captura('tickets-anulados', 'Tickets anulados'),
    h3('5.1.2 Secciones Reportes de tickets y Reportes de equipos'),
    p('Los reportes están separados: **Reportes de tickets** (reporte personalizado, informes del mes y del trimestre, resumen por reparto y control de numeración) y **Reportes de equipos** (informe técnico y reporte de equipos).'),
    p('**Resumen por reparto:** de un rango de fechas, una fila por reparto con cuántos tickets hay en cada estado y el total; se descarga en PDF. **Control de numeración:** por reparto y año, el último número dado, cuántos son tickets registrados y cuántos quedaron reservados sin usar (se pulsó Generar ticket y no se registró), con la PC y la hora; «Sin explicación» debe ser 0. Sirven para auditorías.'),
    p('**Reporte personalizado:** se marcan los estados, se elige el periodo (este mes, mes anterior, trimestre, todas las fechas u otro) y, si se desea, la categoría y el técnico. Se pulsa **Descargar Excel** o **Descargar PDF**. Los gráficos muestran los porcentajes por categoría, estado y técnico. **Limpiar** vuelve a empezar.'),
    ...captura('reportes', 'Reporte personalizado'),
    p('**Informe del mes** e **Informe del trimestre:** se elige el mes o el trimestre y se pulsa **Descargar PDF**. Muestran tickets recibidos, solucionados, abiertos, no solucionados y anulados, el tiempo promedio de atención y gráficos.'),
    ...captura('informe-del-mes', 'Informe del mes'),
    ...captura('informe-del-trimestre', 'Informe del trimestre'),
    p('**Informe técnico:** se elige el tipo de cambio o daño (disco duro, tarjeta de red, fuente de poder, mainboard, memoria RAM, monitor, teclado, mouse o general) y se llena el informe en el formato de TICs, con número automático.'),
    ...captura('informe-tecnico', 'Informe técnico'),
    p('**Reporte de equipos:** se eligen los equipos (situación, reparto, directoría, tipo, propiedad) y las columnas, y se descarga el reporte.'),
    ...captura('reporte-equipos', 'Reporte de equipos'),
    h3('5.1.3 Sección Control de equipos'),
    p('**Panel de equipos:** muestra los equipos en uso, con responsable, en bodega, en reparación y sin custodio, y la composición del parque informático por procesador, memoria, almacenamiento y sistema operativo. Al pulsar un grupo se ven sus equipos. Desde aquí también se ingresa un equipo nuevo, se descarga en Excel y se hace el rastreo y cambio de PC.'),
    ...captura('panel-equipos', 'Panel de equipos'),
    p('**Consulta de equipos:** búsqueda por código, serie, MAC, IP, nombre o cédula, con filtros por reparto y por responsable.'),
    ...captura('consulta-equipos', 'Consulta de equipos'),
    p('**Equipos sin responsable:** equipos cuyo responsable no se encontró al cargar el inventario. Se escribe la cédula o se busca por nombre para asignarlo.'),
    ...captura('equipos-sin-responsable', 'Equipos sin responsable'),
    p('**Cargar inventario:** en tres pasos. En **Archivo** se elige el reparto y el Excel o CSV; en **Columnas** se indica qué dato es cada columna; en **Revisar y aplicar** se ve el resumen. No se cambia nada hasta pulsar **Aplicar**.'),
    ...captura('cargar-inventario', 'Cargar inventario'),
    h3('5.1.4 Sección Administración del sistema'),
    p('**Actualizar escalafón:** se elige el Excel o CSV del escalafón. El sistema muestra un resumen de nuevos, actualizados, no vigentes y eliminados; no se cambia nada hasta pulsar **Aplicar**. Abajo queda el historial de actualizaciones.'),
    ...captura('escalafon', 'Actualizar escalafón'),
    p('**Usuarios y claves:** en las pestañas Usuarios solicitantes, Administradores y Técnicos se crean cuentas, se restablecen claves y se activan, desactivan o desbloquean. Al crear un técnico se escribe primero su **cédula**: el sistema lo busca en el escalafón, llena su grado y nombre, muestra su reparto y su correo, y deja la cédula vinculada para la orden de trabajo. Hay dos tipos de administrador: el **maestro** puede todo; el **administrador** normal no ve la pestaña Administradores ni **Backup y restauración**. Al crear un administrador, el maestro elige su tipo, y con el botón de la corona lo cambia después. **Habilitar usuarios** da acceso al personal por reparto o directoría.'),
    ...captura('usuarios', 'Usuarios y claves'),
    p('**Conexiones del HelpDesk:** indica qué PC es el servidor y qué PCs tienen contacto reciente. Desde aquí se activa la conexión automática de las PCs nuevas.'),
    ...captura('conexiones', 'Conexiones del HelpDesk'),
    p('**Firmas de la orden:** el grado y nombre y la cédula del supervisor y del jefe de departamento, que salen impresos bajo su línea de firma en todas las órdenes de trabajo. Se escriben una vez y se pulsa **Guardar**; cuando cambie la persona, se escribe el nuevo. **Quitar** deja la línea para firmar y escribir a mano. En Consulta la hoja sale con estos nombres, solo para ver e imprimir. En Modificación se pueden cambiar sobre la hoja solo para esa impresión, y también se pueden llenar los espacios en blanco (oficina, marca, repuestos, prioridad...), que salen en el PDF pero no se guardan.'),
    p('**Registro de actividad** (solo el administrador maestro): quién entró, quién se equivocó de clave, quién salió y qué hizo cada uno (por ejemplo, «Solucionó un ticket · Ticket 015/2026»), desde qué PC y a qué hora. Se elige el rango de fechas y se puede buscar por persona, PC o ticket. Lo más reciente sale arriba.'),
    p('**Encerar el sistema** (solo el administrador maestro, en la PC servidor): antes del uso real borra los tickets, técnicos e informes técnicos de prueba y la numeración vuelve a 001. Conserva el escalafón, los equipos, las cuentas y la configuración. Saca un respaldo antes y pide escribir **ENCERAR**. Cuando empieza el uso real se pulsa **Ya empezó el uso real: bloquear**; desde ahí solo se vuelve a habilitar con **Desbloquear** y la clave del administrador maestro. Para un ticket equivocado no se encera: se anula en **Bajas**.'),
    p('**Backup y restauración** (solo el administrador maestro): revisa el estado de los respaldos de la PC servidor, hace un **Backup externo** a una memoria USB y permite **Restaurar sistema**. Los respaldos van cifrados.'),
    ...captura('backup', 'Backup y restauración'),
    p('**Versión nueva del programa:** TICs entrega el instalador nuevo. Se abre en cada PC y se pulsa **Actualizar** y luego **Instalar**. Si el HelpDesk está abierto, se cierra solo; no se pierde nada y no pide ninguna clave.'),
    h3('5.1.5 Sección Ayuda'),
    p('**Registro de errores:** muestra lo que falló en esa PC durante el mes actual y el anterior, sin datos personales. **Copiar para TICs** copia la lista para pedir soporte.'),
    ...captura('registro-errores', 'Registro de errores'),

    h2('5.2 Módulo Técnico'),
    p('El técnico registra y atiende los tickets. Ve las secciones Ingreso de tickets, Control de equipos (Panel de equipos) y Ayuda (Problemas comunes).'),
    h3('5.2.1 Sección Ingreso de tickets'),
    p('**Altas:** registra un ticket nuevo en dos pasos.'),
    ...pasos([
      'En **Solicitante** se escribe la cédula (o se busca por nombre). El sistema completa nombres, grado y reparto desde el escalafón y muestra los equipos asignados.',
      'En **Problema** se elige la categoría, se describe el problema y se indica el equipo: su equipo, otro equipo ya registrado, red o internet, impresora compartida u otro servicio. Se responde si la persona deja el equipo en TICs y, si lo deja, quién lo deja.',
      'En Altas solo se elige el equipo. Registrar uno nuevo, asignar uno de la bodega, corregir su ficha o cambiar el custodio se hace en el **Panel de equipos**: el botón de Altas lo abre buscando a la persona, y **Volver a Altas** regresa con el ticket como estaba.',
      'El número sale solo del **reparto de la persona** según el escalafón (se ve en Altas como **N.º del ticket de**); nadie lo elige. Si la persona ya cambió de reparto, se corrige con **Modificar datos** antes de generar. Cada reparto lleva su propia numeración, que empieza en 001 cada año.',
      'Se pulsa **Generar ticket** y se confirma. El sistema asigna el número con las siglas del reparto (por ejemplo BAMAS-015/2026) y permite imprimir la hoja de trabajo.'
    ]),
    ...captura('principal', 'Altas, paso Solicitante'),
    p('**Atención técnica:** reúne todo lo que falta por hacer, con filtros Todos, Esperando atención, Siendo atendidos, En espera y Equipos por devolver. Los colores avisan el tiempo: verde va bien, amarillo se acaba el plazo y rojo ya se pasó. Se abre cada ticket con **Atender**.'),
    ...captura('atencion', 'Atención técnica'),
    ...tabla(['Acción', 'Qué hace'], [
      ['Atender', 'El técnico toma el ticket. Pasa a SIENDO ATENDIDO.'],
      ['Poner en espera', 'Falta una pieza o algo externo. Pasa a EN ESPERA.'],
      ['Solucionar', 'Registra el trabajo realizado. Pasa a SOLUCIONADO y se entrega el equipo.'],
      ['Devolver equipo', 'Entrega el equipo sin solución; queda registrado quién lo retira.'],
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
    p('El usuario (solicitante) ingresa con su cédula y su clave y ve su portal con la orden de trabajo:'),
    ...pasos([
      'En **1. Datos del usuario solicitante** sus datos salen solos del escalafón.',
      'En **2. Equipo afectado** elige el equipo que tiene el problema, si corresponde.',
      'En **3. Descripción del problema** explica con sus palabras qué pasa.',
      'Pulsa **Enviar orden de trabajo**. El sistema le muestra el número de su solicitud; conviene anotarlo.'
    ]),
    ...captura('portal-usuario', 'Portal de usuario con la orden de trabajo'),

    h1('6. Salir'),
    p('Para terminar se pulsa **Cerrar sesión**, arriba a la derecha. El sistema vuelve a la pantalla de ingreso. Si se cierra la ventana con un ticket generado y sin registrar, el sistema pregunta antes de cerrar.'),
    p('Para cambiar la clave en cualquier momento se usa **Cambiar clave**, en la misma barra.')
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
