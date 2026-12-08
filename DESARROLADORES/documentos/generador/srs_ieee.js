// SRS con el formato de la plantilla IEEE 830 entregada por Christopher
const fs = require('fs')
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell,
  WidthType, ShadingType, BorderStyle, Header, Footer, PageNumber, TableOfContents, LevelFormat,
  PageBreak, TabStopType, ImageRun
} = require('docx')

const PROYECTO = 'HelpDesk TI'
const ANCHO = 9026
const fino = { style: BorderStyle.SINGLE, size: 4, color: '000000' }
const bordes = { top: fino, bottom: fino, left: fino, right: fino }

const corridas = (t, o = {}) =>
  String(t).split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((x) =>
    x.startsWith('**') ? new TextRun({ text: x.slice(2, -2), bold: true, ...o }) : new TextRun({ text: x, ...o }))
const p = (t, o = {}) => new Paragraph({ children: corridas(t), spacing: { after: 120, line: 276 }, alignment: AlignmentType.JUSTIFIED, indent: { left: 340 }, ...o })
const h1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] })
const h2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] })
const h3 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(t)] })
const vineta = (t) => new Paragraph({ numbering: { reference: 'vinetas', level: 0 }, children: corridas(t), spacing: { after: 60 } })
const salto = () => new Paragraph({ children: [new PageBreak()] })
const vacio = (n = 120) => new Paragraph({ children: [], spacing: { after: n } })

function celda(contenido, ancho, o = {}) {
  const hijos = Array.isArray(contenido)
    ? contenido
    : [new Paragraph({ alignment: o.centro ? AlignmentType.CENTER : AlignmentType.LEFT, children: corridas(contenido, o.negrita ? { bold: true } : {}) })]
  return new TableCell({
    borders: bordes,
    width: { size: ancho, type: WidthType.DXA },
    columnSpan: o.span,
    shading: o.fondo ? { fill: o.fondo, type: ShadingType.CLEAR, color: 'auto' } : undefined,
    margins: { top: 50, bottom: 50, left: 90, right: 90 },
    children: hijos
  })
}
function tabla(cab, filas, anchos) {
  const total = anchos.reduce((a, b) => a + b, 0)
  return [
    new Table({
      width: { size: total, type: WidthType.DXA },
      columnWidths: anchos,
      rows: [
        ...(cab ? [new TableRow({ tableHeader: true, children: cab.map((c, i) => celda(c, anchos[i], { negrita: true, centro: true, fondo: 'D9D9D9' })) })] : []),
        ...filas.map((f) => new TableRow({ children: f.map((c, i) => celda(c, anchos[i], { negrita: !cab && i === 0 })) }))
      ]
    }),
    vacio(200)
  ]
}

// Ficha de requisito como en la plantilla: etiqueta a la izquierda y valor a la derecha
function requisito(id, nombre, caracteristicas, descripcion, rnf, prioridad) {
  const iz = 2500
  const de = ANCHO - iz
  const fila = (etq, valor) => new TableRow({ cantSplit: true, children: [celda(etq, iz, { negrita: true, fondo: 'F2F2F2' }), celda(valor, de)] })
  const filas = [
    fila('Identificación del requerimiento:', id),
    fila('Nombre del requerimiento:', nombre),
    fila('Características:', caracteristicas),
    fila('Descripción del requerimiento:', descripcion)
  ]
  if (rnf) filas.push(fila('Requerimiento NO funcional:', rnf.map((r) => new Paragraph({ numbering: { reference: 'vinetas', level: 0 }, children: [new TextRun(r)] }))))
  filas.push(new TableRow({ children: [celda([new Paragraph({ children: [new TextRun({ text: 'Prioridad del requerimiento:', bold: true })] }), new Paragraph({ children: [new TextRun(prioridad)] })], ANCHO, { span: 2 })] }))
  return [new Table({ width: { size: ANCHO, type: WidthType.DXA }, columnWidths: [iz, de], rows: filas }), vacio(240)]
}

let figura = 0
function imagen(ruta, pie, ancho = 560) {
  figura++
  if (!ruta || !fs.existsSync(ruta)) {
    return [
      new Paragraph({ alignment: AlignmentType.CENTER, border: bordes, shading: { fill: 'F2F2F2', type: ShadingType.CLEAR, color: 'auto' }, spacing: { before: 120, after: 60 }, children: [new TextRun({ text: `[Insertar captura: ${pie}]`, italics: true, color: '666666' })] }),
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [new TextRun({ text: `Ilustración ${figura}. ${pie}`, italics: true, size: 18 })] })
    ]
  }
  const datos = fs.readFileSync(ruta)
  const w = datos.readUInt32BE(16)
  const h = datos.readUInt32BE(20)
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 60 }, children: [new ImageRun({ type: 'png', data: datos, transformation: { width: ancho, height: Math.round((ancho * h) / w) }, altText: { title: pie, description: pie, name: pie } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [new TextRun({ text: `Ilustración ${figura}. ${pie}`, italics: true, size: 18 })] })
  ]
}

module.exports = function generar(salida, capturas = {}) {
  const cap = (k) => capturas[k]
  const portada = [
    new Paragraph({ spacing: { before: 4200 }, children: [] }),
    new Paragraph({ border: { top: { style: BorderStyle.SINGLE, size: 24, color: '000000', space: 6 } }, spacing: { after: 120 }, children: [new TextRun({ text: 'Especificación de requisitos de software', bold: true, size: 36 })] }),
    new Paragraph({ indent: { left: 1800 }, spacing: { after: 1600 }, children: [new TextRun({ text: `Proyecto:  ${PROYECTO}`, bold: true, size: 24 })] }),
    new Paragraph({ border: { top: { style: BorderStyle.SINGLE, size: 24, color: '000000', space: 6 } }, alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'Diciembre del 2026', size: 20 })] }),
    salto()
  ]
  const ficha = [
    new Paragraph({ spacing: { before: 600, after: 200 }, children: [new TextRun({ text: 'Ficha del documento', bold: true, size: 30 })] }),
    ...tabla(['Fecha', 'Revisión', 'Autor', 'Verificado dep. Calidad.'], [['23/11/2026', '1.0', 'Armas Piarpuezan Christopher Joel y Quito Soto Rosa Silvana', ''], ['07/12/2026', '1.1', 'Armas Piarpuezan Christopher Joel y Quito Soto Rosa Silvana', '']], [1700, 1300, 3726, 2300]),
    new Paragraph({ spacing: { before: 2400, after: 120 }, children: [new TextRun({ text: 'Documento validado por las partes en fecha:', size: 20 })] }),
    ...tabla(['Por el proveedor', 'Por el cliente'], [['Estudiantes de prácticas preprofesionales, ESPE\n', 'Departamento de TICs, Fuerza Aérea Ecuatoriana']].map((f) => f.map((x) => x.trim())), [4513, 4513]),
    salto()
  ]
  const contenido = [
    new Paragraph({ spacing: { after: 200 }, children: [new TextRun({ text: 'Contenido', bold: true, size: 30 })] }),
    new TableOfContents('Contenido', { hyperlink: true, headingStyleRange: '1-3' }),
    new Paragraph({ children: [new TextRun({ text: 'Para actualizar el contenido en Word: clic derecho sobre él y "Actualizar campos".', italics: true, size: 16, color: '808080' })] }),
    salto()
  ]

  const RF = [
    ['RF01', 'Autenticación de usuarios.', 'Las personas deben identificarse para usar el sistema.', 'Hay tres formas de ingreso: Usuario con cédula y clave, Técnico eligiendo su nombre y escribiendo su clave, y Administrador con usuario y clave. Cada rol ve solo las opciones que le corresponden.', ['RNF04', 'RNF05', 'RNF06'], 'Alta'],
    ['RF02', 'Clave temporal y recuperación.', 'Las cuentas nuevas o restablecidas reciben una clave temporal.', 'En el primer ingreso el sistema obliga a elegir una clave propia. El administrador tiene además un código de recuperación. Tras varios intentos fallidos la cuenta se bloquea.', ['RNF04', 'RNF05'], 'Alta'],
    ['RF03', 'Gestionar cuentas.', 'El administrador administra las cuentas del sistema.', 'Permite crear técnicos y administradores, restablecer claves, activar, desactivar y desbloquear cuentas, y habilitar a los usuarios solicitantes por reparto o directoría. El administrador maestro puede además manejar administradores y eliminar un técnico sin tickets abiertos, con motivo y registro.', ['RNF04', 'RNF06'], 'Alta'],
    ['RF04', 'Preparar una PC nueva automáticamente.', 'Una PC recién instalada encuentra sola el servidor.', 'Al abrir el programa por primera vez se elige si la PC es cliente o servidor. El cliente busca el servidor en la red local y, cuando la persona ingresa con su cuenta, deja la PC preparada sin pedir direcciones ni claves de conexión.', ['RNF05', 'RNF09', 'RNF14'], 'Alta'],
    ['RF05', 'Registrar ticket (Altas).', 'El técnico registra la solicitud de soporte.', 'Busca a la persona por cédula en el escalafón, muestra sus equipos asignados y registra categoría, descripción y equipo del problema: su equipo, otro equipo, equipo nuevo o ninguno. Indica si deja el equipo en TICs y quién lo deja.', ['RNF01', 'RNF08', 'RNF11'], 'Alta'],
    ['RF06', 'Numeración automática.', 'Cada ticket recibe un número consecutivo por reparto y año.', 'El número lleva las siglas del reparto del solicitante, por ejemplo BAMAS-015/2026, y lo asigna la base de datos. Los números reservados que no se usan quedan registrados para auditoría.', ['RNF11'], 'Alta'],
    ['RF07', 'Hoja de trabajo.', 'Cada ticket se puede imprimir.', 'La hoja de trabajo sale en A4 con los logos institucionales, los datos del solicitante, el equipo, el problema y los espacios de firma.', ['RNF08'], 'Alta'],
    ['RF08', 'Registrar solicitud desde el portal.', 'El usuario registra su propia orden.', 'El usuario ingresa con su cédula y clave, sus datos salen del escalafón, genera el ticket con su número, elige el equipo afectado, describe el problema y registra la orden. Después ve el estado de sus órdenes.', ['RNF07', 'RNF08'], 'Alta'],
    ['RF09', 'Atención técnica.', 'Los técnicos atienden los tickets abiertos.', 'Permite atender, poner en espera, solucionar, devolver el equipo, reabrir y anular, respetando las transiciones permitidas entre estados. El color de cada ticket indica el tiempo que le queda.', ['RNF01', 'RNF11'], 'Alta'],
    ['RF10', 'Estados del ticket.', 'El ticket pasa por estados definidos.', 'ESPERANDO ATENCIÓN, SIENDO ATENDIDO, EN ESPERA, ARCHIVADO, SOLUCIONADO, ANULADO y NO SOLUCIONADO. Los tres últimos son finales. Las transiciones se validan en la base de datos.', ['RNF11'], 'Alta'],
    ['RF11', 'Avisos en tiempo real.', 'Todas las PCs se enteran de los cambios.', 'Cuando se registra o cambia un ticket, Atención se actualiza sola y la campana avisa a los técnicos.', ['RNF02'], 'Media'],
    ['RF12', 'Plazos y archivado automático.', 'Los tickets tienen plazos configurables.', 'Al vencer el plazo, el ticket se archiva solo y su equipo pasa a la lista de equipos por devolver. Un archivado se puede reabrir dentro del plazo; después se cierra como NO SOLUCIONADO.', ['RNF11', 'RNF10'], 'Alta'],
    ['RF13', 'Modificar orden.', 'Se pueden corregir órdenes ya registradas.', 'Permite corregir datos de la orden, el trabajo realizado, la categoría y el equipo, y reactivar una orden cerrada. Los cambios quedan en el historial.', ['RNF06', 'RNF11'], 'Media'],
    ['RF14', 'Consultar tickets.', 'Búsqueda de tickets registrados.', 'Busca por número, cédula, fechas, estado y categoría, y muestra la hoja de trabajo y el historial de cada ticket.', ['RNF01', 'RNF07'], 'Alta'],
    ['RF15', 'Dar de baja.', 'El administrador da de baja tickets.', 'Registra el motivo de la baja y permite imprimir el acta correspondiente.', ['RNF06'], 'Media'],
    ['RF16', 'Seguimiento y plazos.', 'Listas de seguimiento para el administrador.', 'Equipos por devolver, tickets en espera de repuesto, tickets archivados y tickets anulados.', ['RNF07'], 'Media'],
    ['RF17', 'Reportes.', 'El sistema genera reportes.', 'Reporte personalizado por fechas, estado, categoría, técnico y reparto, con exportación a Excel y PDF; informe del mes e informe del trimestre con gráficos y tablas; resumen por reparto y auditoría de la secuencia de tickets.', ['RNF01', 'RNF07'], 'Alta'],
    ['RF18', 'Informe técnico.', 'Informe de un equipo en el formato de TICs.', 'Genera el informe técnico con número automático, antecedentes, revisión de componentes, conclusiones y firmas.', ['RNF08'], 'Media'],
    ['RF19', 'Inventario de equipos.', 'El sistema lleva el inventario por reparto.', 'Guarda código del bien, serie, MAC, IP, nombre, tipo, propiedad, procesador, memoria, almacenamiento y sistema operativo, con su responsable vinculado por cédula y su directoría.', ['RNF11'], 'Alta'],
    ['RF20', 'Cargar el parque informático por reparto.', 'Carga en tres pasos: Archivo, Columnas, Revisar y aplicar.', 'Acepta la exportación de OCS Inventory, un Excel o CSV propio o la plantilla del programa. Permite indicar qué columna es cada dato, guarda ese formato, muestra una vista previa y nunca borra datos que el archivo no trae ni cambia el responsable que un equipo ya tiene.', ['RNF07', 'RNF11'], 'Alta'],
    ['RF21', 'Control, rastreo y ficha de equipos.', 'Vista del parque informático.', 'Muestra la composición por procesador, memoria, almacenamiento y sistema operativo. Cada equipo tiene una ficha con componentes, responsable, movimientos y tickets. El rastreo muestra dónde está cada equipo y permite reemplazar el de una persona.', ['RNF01'], 'Media'],
    ['RF22', 'Reporte de equipos.', 'Listado de equipos exportable.', 'Permite elegir las columnas y descargar en Excel o PDF.', ['RNF07'], 'Media'],
    ['RF23', 'Actualizar escalafón.', 'Carga del personal desde Excel.', 'Muestra un resumen de altas, cambios y bajas antes de confirmar y pide confirmación si el archivo trae menos personas de lo esperado.', ['RNF06', 'RNF12'], 'Alta'],
    ['RF24', 'Respaldo y restauración.', 'Protección de la información.', 'Respaldos automáticos de la base, respaldo externo a USB y asistente para restaurar el sistema desde la PC servidor.', ['RNF10'], 'Alta'],
    ['RF25', 'Conexiones en red y control de PCs.', 'Panel de las PCs que usan el sistema.', 'Muestra las PCs con contacto reciente y cuál es el servidor, y permite activar o desactivar la conexión automática de PCs nuevas. El administrador maestro puede bloquear una PC con motivo, volver a permitirla, cerrar su sesión y quitarla de la lista. La PC servidor no se puede bloquear.', ['RNF06', 'RNF09'], 'Media'],
    ['RF26', 'Versiones nuevas.', 'Instalar una versión nueva sin perder nada.', 'TICs entrega el instalador nuevo; al abrirlo en una PC ofrece Actualizar, cierra el HelpDesk abierto y conserva la configuración y los datos.', ['RNF13', 'RNF14'], 'Media'],
    ['RF27', 'Ayuda y registro de errores.', 'Apoyo al usuario.', 'Problemas comunes con lo que hay que hacer en cada caso y registro de errores de cada PC, sin datos personales.', ['RNF07', 'RNF12'], 'Baja'],
    ['RF28', 'Prioridad de los tickets.', 'Cada ticket tiene prioridad baja, media, alta o crítica.', 'La prioridad sale del grado del solicitante, según la tabla que define el administrador. Un caso prioritario pasa a crítica y aparece primero en Atención técnica.', ['RNF11'], 'Media'],
    ['RF29', 'Registro de actividad.', 'Queda constancia de quién hizo cada cambio.', 'Guarda los ingresos, intentos fallidos, salidas y acciones que cambian datos, con la persona, la PC y la hora. Solo lo consulta el administrador maestro y la aplicación no puede modificarlo.', ['RNF06', 'RNF12'], 'Alta'],
    ['RF30', 'Encerar el sistema.', 'Dejar el sistema en cero con autorización.', 'El administrador maestro borra tickets, técnicos e informes técnicos con su clave y el motivo. En la PC servidor se saca un respaldo antes de borrar.', ['RNF06', 'RNF10'], 'Baja']
  ]
  const RNF = {
    'Requisitos de rendimiento': [
      ['RNF01', 'Tiempo de respuesta.', 'Las consultas habituales responden en pocos segundos.', 'Las búsquedas usan índices en la base y las listas grandes se muestran por páginas; las consultas tienen un tiempo límite para no bloquear la pantalla.', 'Alta'],
      ['RNF02', 'Actualización en vivo.', 'Los cambios se ven sin recargar.', 'Los avisos usan las notificaciones de PostgreSQL (LISTEN/NOTIFY), sin consultar a cada rato.', 'Media'],
      ['RNF03', 'Uso concurrente.', 'Varias PCs trabajan a la vez.', 'La numeración y los cambios de estado se hacen en transacciones de la base, de modo que dos PCs no obtienen el mismo número ni pisan el mismo ticket.', 'Alta']
    ],
    Seguridad: [
      ['RNF04', 'Claves protegidas.', 'Las claves nunca se guardan en texto plano.', 'Las claves de las cuentas se guardan con una función de derivación y se verifican dentro de la base.', 'Alta'],
      ['RNF05', 'Conexión cifrada.', 'Todo el tráfico de red va cifrado.', 'TLS 1.2 o superior con certificado propio de la institución, verificado en cada conexión. La clave de conexión de cada PC se guarda cifrada con la protección de Windows.', 'Alta'],
      ['RNF06', 'Cuenta limitada y permisos por rol.', 'Cada operación verifica quién la pide.', 'La aplicación usa la cuenta limitada helpdesk_app, que solo ejecuta las funciones permitidas, y el proceso principal verifica el rol de la sesión antes de cada operación.', 'Alta']
    ],
    Fiabilidad: [
      ['RNF07', 'Mensajes claros.', 'Los errores se explican en palabras sencillas.', 'Los fallos de conexión, acceso o certificado se muestran con un aviso claro; el detalle técnico queda en el registro de errores.', 'Alta'],
      ['RNF08', 'Documentos completos.', 'Las hojas e informes salen siempre con su formato.', 'Los logos e imágenes se guardan en la base y se verifican con su huella antes de usarse.', 'Media']
    ],
    Disponibilidad: [
      ['RNF09', 'Reconexión automática.', 'El programa se recupera solo de caídas de red.', 'Si se pierde la conexión, avisa y la recupera cuando el servidor vuelve, sin perder la sesión.', 'Alta'],
      ['RNF10', 'Respaldos.', 'La información se puede recuperar.', 'Respaldos automáticos dos veces al día y copia semanal externa, con restauración probada.', 'Alta']
    ],
    Mantenibilidad: [
      ['RNF11', 'Reglas en la base de datos.', 'La lógica de negocio está centralizada.', 'Estados, transiciones, plazos y numeración están en funciones SQL; los cambios de la base se aplican con migraciones numeradas y probadas.', 'Alta'],
      ['RNF12', 'Protección de datos personales.', 'Cumplimiento de la LOPDP.', 'Los datos personales tienen plazos de conservación configurables y no aparecen en registros de errores ni en el código.', 'Alta'],
      ['RNF13', 'Actualización sin pérdida.', 'Una versión nueva conserva todo.', 'El instalador reconoce la versión instalada, cierra el programa abierto y conserva la configuración, los datos y el registro de errores.', 'Media']
    ],
    Portabilidad: [
      ['RNF14', 'Un solo instalador.', 'El mismo programa para todos los roles.', 'Instalador para Windows de 64 bits; las PCs cliente no necesitan PostgreSQL, Node.js ni otras herramientas.', 'Alta']
    ]
  }

  const cuerpo = [
    h1('1 Introducción'),
    p(`Este documento es una Especificación de Requisitos Software (ERS) para el sistema ${PROYECTO}, mesa de ayuda y control de equipos del Departamento de Tecnologías de la Información y Comunicaciones (TICs) de la Fuerza Aérea Ecuatoriana. Esta especificación se ha estructurado basándose en las directrices dadas por el estándar IEEE Práctica Recomendada para Especificaciones de Requisitos Software ANSI/IEEE 830, 1998.`),
    h2('1.1 Propósito'),
    p('El presente documento tiene como propósito definir las especificaciones funcionales y no funcionales del sistema HelpDesk TI, que permite registrar, atender y dar seguimiento a las solicitudes de soporte técnico del personal y llevar el control de los equipos informáticos. Está dirigido a la jefatura de TICs, a los técnicos que mantendrán el sistema y a la Universidad de las Fuerzas Armadas ESPE como parte de las prácticas preprofesionales.'),
    h2('1.2 Alcance'),
    p('HelpDesk TI es una aplicación de escritorio para Windows que funciona en la red interna y reemplaza el registro manual de las solicitudes de soporte. Gestiona los tickets desde su registro hasta su cierre, los reportes e informes, el inventario de equipos con sus responsables, el escalafón del personal, las cuentas de acceso y los respaldos. No gestiona compras, garantías ni proveedores, y no reemplaza los sistemas institucionales de personal.'),
    h2('1.3 Personal involucrado'),
    ...tabla(null, [['Nombre', 'Armas Piarpuezan Christopher Joel'], ['Rol', 'Analista, diseñador y programador de la base de datos, el proceso principal y el servidor'], ['Categoría profesional', 'Ingeniería en Tecnologías de la Información, Universidad de las Fuerzas Armadas ESPE'], ['Responsabilidad', 'Base de datos, seguridad, conexión, instalación y respaldos'], ['Información de contacto', 'cjarmas1@espe.edu.ec']], [2500, 6526]),
    ...tabla(null, [['Nombre', 'Quito Soto Rosa Silvana'], ['Rol', 'Diseñadora y programadora de pantallas y reportes'], ['Categoría profesional', 'Ingeniería en Tecnologías de la Información, Universidad de las Fuerzas Armadas ESPE'], ['Responsabilidad', 'Interfaz de usuario, reportes, hoja de trabajo e informe técnico'], ['Información de contacto', 'rsquito@espe.edu.ec']], [2500, 6526]),
    ...tabla(null, [['Nombre', 'Miranda Carlos'], ['Rol', 'Supervisor de las prácticas en la empresa'], ['Categoría profesional', 'Suboficial, Departamento de Educación, Fuerza Aérea Ecuatoriana'], ['Responsabilidad', 'Recepción y supervisión de los pasantes'], ['Información de contacto', 'cmiranda@fae.mil.ec']], [2500, 6526]),
    ...tabla(null, [['Nombre', 'Analuisa Marcelo'], ['Rol', 'Encargado del Departamento de TICs, cliente del proyecto'], ['Categoría profesional', 'Capitán, Departamento de TICs, Fuerza Aérea Ecuatoriana'], ['Responsabilidad', 'Definición de requisitos, revisión y aprobación']], [2500, 6526]),
    ...tabla(null, [['Nombre', 'Rea Guamán Ángel Marcelo'], ['Rol', 'Tutor académico de las prácticas preprofesionales'], ['Categoría profesional', 'Ingeniero, Universidad de las Fuerzas Armadas ESPE'], ['Responsabilidad', 'Seguimiento académico de las prácticas']], [2500, 6526]),
    h2('1.4 Definiciones, acrónimos y abreviaturas'),
    ...tabla(['Nombre', 'Descripción'], [
      ['ERS / SRS', 'Especificación de Requisitos Software.'],
      ['RF', 'Requerimiento Funcional.'],
      ['RNF', 'Requerimiento No Funcional.'],
      ['Ticket u orden de trabajo', 'Solicitud de soporte registrada, con número del tipo BAMAS-015/2026.'],
      ['Escalafón', 'Listado del personal con cédula, grado, nombres, reparto y directoría.'],
      ['Solicitante', 'Persona que pide soporte técnico.'],
      ['Equipo principal o servidor', 'PC que tiene la base de datos y atiende a las demás.'],
      ['TICs', 'Tecnologías de la Información y Comunicaciones.'],
      ['TLS', 'Protocolo de cifrado de las conexiones de red.'],
      ['LOPDP', 'Ley Orgánica de Protección de Datos Personales del Ecuador.']
    ], [2700, 6326]),
    h2('1.5 Referencias'),
    ...tabla(['Título del documento', 'Referencia'], [
      ['Standard IEEE 830 - 1998', 'IEEE'],
      ['ISO/IEC/IEEE 29148:2018, Requirements engineering', 'ISO'],
      ['Ley Orgánica de Protección de Datos Personales', 'Registro Oficial del Ecuador, 2021'],
      ['Manual de usuario de HelpDesk TI', 'Documento del proyecto'],
      ['Manual técnico de HelpDesk TI', 'Documento del proyecto']
    ], [5800, 3226]),
    h2('1.6 Resumen'),
    p('Este documento consta de tres secciones. En la primera sección se realiza una introducción al mismo y se proporciona una visión general de la especificación de requisitos del sistema.'),
    p('En la segunda sección se realiza una descripción general del sistema, con el fin de conocer las principales funciones que éste debe realizar, los datos asociados y los factores, restricciones, supuestos y dependencias que afectan al desarrollo, sin entrar en excesivos detalles.'),
    p('Por último, la tercera sección define detalladamente los requisitos que debe satisfacer el sistema.'),

    h1('2 Descripción general'),
    h2('2.1 Perspectiva del producto'),
    p('HelpDesk TI es un sistema nuevo e independiente que funciona en la red interna, sin depender de Internet. Sigue un modelo cliente/servidor: todas las PCs usan el mismo programa de escritorio y se conectan a una base de datos PostgreSQL central ubicada en el equipo principal. Las reglas del negocio (estados, plazos, numeración y permisos) están en la base de datos.'),
    h2('2.2 Funcionalidad del producto'),
    ...tabla(['Módulo', 'Funciones'], [
      ['Gestión de tickets', 'Altas, Atención técnica, Modificación, Consulta y Bajas.'],
      ['Seguimiento y plazos', 'Equipos por devolver, en espera de repuesto, tickets archivados y tickets anulados.'],
      ['Reportes de tickets', 'Reporte personalizado, informe del mes, informe del trimestre, resumen por reparto y auditoría de secuencia.'],
      ['Informe técnico y Reporte de equipos', 'Informe de un equipo en el formato de TICs y listado de equipos exportable.'],
      ['Inventario de equipos', 'Control, rastreo y consulta de equipos, y equipos sin responsable.'],
      ['Administración', 'Escalafón, parque informático, cuentas del personal y de TICs, conexiones en red, pies de firma, prioridad por grado, backup y restauración, registro de actividad y encerar el sistema.'],
      ['Ayuda', 'Problemas comunes y registro de errores.'],
      ['Portal de usuario', 'Registro y seguimiento de la orden de trabajo por el propio solicitante.']
    ], [2700, 6326]),
    h2('2.3 Características de los usuarios'),
    ...tabla(null, [['Tipo de usuario', 'Administrador'], ['Formación', 'Responsable del Departamento de TICs'], ['Actividades', 'Control y manejo del sistema en general: cuentas, escalafón, inventario, reportes y respaldos.']], [2500, 6526]),
    ...tabla(null, [['Tipo de usuario', 'Técnico'], ['Formación', 'Personal técnico de TICs'], ['Actividades', 'Registra y atiende los tickets, consulta y modifica órdenes y controla y rastrea los equipos.']], [2500, 6526]),
    ...tabla(null, [['Tipo de usuario', 'Usuario (solicitante)'], ['Formación', 'Personal de la institución, sin conocimientos técnicos'], ['Actividades', 'Ingresa con su cédula y registra su orden de trabajo cuando necesita soporte.']], [2500, 6526]),
    h2('2.4 Restricciones'),
    vineta('Aplicación de escritorio para Windows de 64 bits, usada en la red interna.'),
    vineta('Lenguajes y tecnologías en uso: TypeScript, React, Electron y PostgreSQL 18.'),
    vineta('El sistema sigue un modelo cliente/servidor con una base de datos central.'),
    vineta('El servidor debe atender consultas de varias PCs a la vez.'),
    vineta('La conexión automática de PCs nuevas requiere HelpDesk abierto en el equipo principal.'),
    vineta('El tratamiento de datos personales debe cumplir la LOPDP.'),
    h2('2.5 Suposiciones y dependencias'),
    vineta('Se asume que los requisitos aquí descritos son estables.'),
    vineta('La red de la oficina permite la comunicación entre las PCs y el servidor en los puertos 5432, 5443 y 5444.'),
    vineta('TICs entrega el escalafón y el inventario actualizados en Excel.'),
    vineta('Existe una persona de TICs responsable de las cuentas de administrador y de los respaldos.'),

    h1('3 Requisitos específicos'),
    h2('3.1 Requisitos comunes de las interfaces'),
    h3('3.1.1 Interfaces de usuario'),
    p('Ventana de escritorio en español con un menú lateral por secciones según el rol. Las pantallas usan formularios, tablas paginadas y avisos claros, con un diseño sobrio y los colores institucionales.'),
    ...imagen(cap('login'), 'Pantalla de ingreso del sistema'),
    ...imagen(cap('principal'), 'Pantalla principal con el menú lateral'),
    h3('3.1.2 Interfaces de hardware'),
    p('PCs con Windows de 64 bits conectadas a la red interna, impresora para las hojas de trabajo, actas e informes en A4 y una unidad USB o disco externo para la copia de respaldo.'),
    h3('3.1.3 Interfaces de software'),
    p('Base de datos PostgreSQL 18. Lectura de archivos Excel para el escalafón y el inventario, y generación de documentos Excel y PDF.'),
    h3('3.1.4 Interfaces de comunicación'),
    p('Red local con TLS 1.2 o superior: PostgreSQL en TCP 5432, ingreso inicial de PCs nuevas en TCP 5443 y descubrimiento del servidor en UDP 5444.'),
    h2('3.2 Requerimientos funcionales'),
    ...RF.flatMap((r) => requisito(...r)),
    h2('3.3 Requerimientos no funcionales'),
    ...Object.entries(RNF).flatMap(([grupo, lista], i) => [h3(`3.3.${i + 1} ${grupo}`), ...lista.flatMap(([id, n, c, d, pr]) => requisito(id, n, c, d, null, pr))])
  ]

  const cabecera = new Header({
    children: [
      new Paragraph({ tabStops: [{ type: TabStopType.CENTER, position: 4513 }, { type: TabStopType.RIGHT, position: ANCHO }], children: [new TextRun({ text: '\t' }), new TextRun({ text: PROYECTO, bold: true, size: 28 }), new TextRun({ text: '\t' }), new TextRun({ children: ['Pág. ', PageNumber.CURRENT], size: 18 })] }),
      new Paragraph({ alignment: AlignmentType.CENTER, border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '000000', space: 4 } }, children: [new TextRun({ text: 'Especificación de requisitos de software', bold: true, size: 18 })] })
    ]
  })
  const pie = new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, border: { top: { style: BorderStyle.SINGLE, size: 6, color: '000000', space: 4 } }, children: [new TextRun({ text: 'Descripción de requisitos del software', size: 16 })] })] })
  const pagina = { size: { width: 11906, height: 16838 }, margin: { top: 1418, bottom: 1418, left: 1440, right: 1440 } }

  const doc = new Document({
    creator: 'Christopher Armas',
    title: 'Especificación de requisitos de software - HelpDesk TI',
    styles: {
      default: { document: { run: { font: 'Arial', size: 22 } } },
      paragraphStyles: [
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Arial', size: 32, bold: true }, paragraph: { spacing: { before: 360, after: 200 }, keepNext: true, outlineLevel: 0 } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Arial', size: 26, bold: true }, paragraph: { spacing: { before: 240, after: 120 }, keepNext: true, outlineLevel: 1 } },
        { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Arial', size: 23, bold: true }, paragraph: { spacing: { before: 200, after: 100 }, keepNext: true, outlineLevel: 2 } }
      ]
    },
    numbering: { config: [{ reference: 'vinetas', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] }] },
    sections: [
      { properties: { page: pagina }, children: [...portada, ...ficha] },
      { properties: { page: pagina }, headers: { default: cabecera }, footers: { default: pie }, children: [...contenido, ...cuerpo] }
    ]
  })
  return Packer.toBuffer(doc).then((b) => fs.writeFileSync(salida, b))
}

if (require.main === module) {
  const capturas = process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3], 'utf8')) : {}
  module.exports(process.argv[2], capturas).then(() => console.log('ok'))
}
