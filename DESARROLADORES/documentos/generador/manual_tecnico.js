// Manual tecnico con el formato de la plantilla entregada por Christopher
const fs = require('fs')
const path = require('path')
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell,
  WidthType, ShadingType, BorderStyle, Footer, PageNumber, TableOfContents, LevelFormat, PageBreak, ImageRun
} = require('docx')

const FUENTE = 'Times New Roman'
const ANCHO = 9026
const fino = { style: BorderStyle.SINGLE, size: 4, color: '000000' }
const todos = { top: fino, bottom: fino, left: fino, right: fino }

const corridas = (t, o = {}) =>
  String(t).split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((x) =>
    x.startsWith('**') ? new TextRun({ text: x.slice(2, -2), bold: true, ...o }) : new TextRun({ text: x, ...o }))
const p = (t) => new Paragraph({ children: corridas(t), spacing: { after: 140, line: 300 }, alignment: AlignmentType.JUSTIFIED })
const h1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] })
const h2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] })
const vineta = (t) => new Paragraph({ numbering: { reference: 'vinetas', level: 0 }, children: corridas(t), spacing: { after: 60 } })
const check = (t) => new Paragraph({ numbering: { reference: 'checks', level: 0 }, children: corridas(t), spacing: { after: 60 } })
const salto = () => new Paragraph({ children: [new PageBreak()] })
const numeraciones = []
let nPasos = 0
const pasos = (items) => {
  const ref = `pasos${++nPasos}`
  numeraciones.push({ reference: ref, levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] })
  return items.map((t) => new Paragraph({ numbering: { reference: ref, level: 0 }, children: corridas(t), spacing: { after: 80 } }))
}
function codigo(lineas, fuente) {
  return [
    ...lineas.map((l, i) => new Paragraph({
      shading: { fill: 'F4F4F4', type: ShadingType.CLEAR, color: 'auto' },
      border: { left: fino, right: fino, ...(i === 0 ? { top: fino } : {}), ...(i === lineas.length - 1 ? { bottom: fino } : {}) },
      keepLines: true, keepNext: i < lineas.length - 1,
      spacing: { after: 0, line: 240 },
      children: [new TextRun({ text: l.replace(/ /g, '\u00a0') || '\u00a0', font: 'Consolas', size: 17 })]
    })),
    new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: `Fuente: ${fuente}`, italics: true, size: 18 })] })
  ]
}
function tabla(cab, filas, anchos) {
  const c = (t, w, negrita, fondo) => new TableCell({
    borders: todos, width: { size: w, type: WidthType.DXA },
    shading: fondo ? { fill: fondo, type: ShadingType.CLEAR, color: 'auto' } : undefined,
    margins: { top: 50, bottom: 50, left: 90, right: 90 },
    children: [new Paragraph({ children: corridas(t, negrita ? { bold: true } : {}) })]
  })
  return [
    new Table({ width: { size: anchos.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: anchos,
      rows: [new TableRow({ tableHeader: true, children: cab.map((x, i) => c(x, anchos[i], true, 'D9D9D9')) }), ...filas.map((f) => new TableRow({ cantSplit: true, children: f.map((x, i) => c(x, anchos[i])) }))] }),
    new Paragraph({ children: [], spacing: { after: 160 } })
  ]
}

const ilustraciones = []
let carpetas = []
function imagen(nombre, pie, fuente = 'Elaboración propia') {
  ilustraciones.push(pie)
  const n = ilustraciones.length
  const ruta = carpetas.map((c) => path.join(c, `${nombre}.png`)).find((r) => fs.existsSync(r))
  const datos = fs.readFileSync(ruta)
  const w = datos.readUInt32BE(16)
  const h = datos.readUInt32BE(20)
  const ancho = Math.min(600, w)
  let alto = Math.round((ancho * h) / w)
  let anchoFinal = ancho
  if (alto > 760) { anchoFinal = Math.round((ancho * 760) / alto); alto = 760 }
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 40 }, children: [new ImageRun({ type: 'png', data: datos, transformation: { width: anchoFinal, height: alto }, altText: { title: pie, description: pie, name: nombre } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { after: 0 }, children: [new TextRun({ text: `Ilustración ${n} ${pie}`, bold: true, size: 20 })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 220 }, children: [new TextRun({ text: `Fuente: ${fuente}`, size: 18 })] })
  ]
}

module.exports = function generar(salida, dirCapturas, dirDiagramas, logo) {
  carpetas = [dirDiagramas, dirCapturas]
  const logoDatos = fs.readFileSync(logo)

  const cuerpo = [
    h1('1. INTRODUCCIÓN'),
    p('El sistema HelpDesk TI, mesa de ayuda y control de equipos del Departamento de Tecnologías de la Información y Comunicaciones (TICs) de la Fuerza Aérea Ecuatoriana, está compuesto de forma que la información de las solicitudes de soporte, del personal y de los equipos informáticos se registre, atienda y consulte desde un mismo programa instalado en las PCs de la red interna.'),
    p('Para alcanzar estos propósitos se usó Electron con React y TypeScript para la aplicación de escritorio y PostgreSQL para la base de datos central. Las reglas del negocio están en la base de datos, de forma que la administración y la seguridad de la información se dan de forma centralizada.'),
    p('En este manual se incluyen todos los aspectos técnicos necesarios para instalar, configurar, mantener y continuar el desarrollo del sistema.'),

    h1('2. OBJETIVO DE ESTE MANUAL'),
    p('El objetivo de este manual es guiar al personal técnico en las herramientas y procedimientos necesarios para que el sistema HelpDesk TI entre en producción y se mantenga en funcionamiento, y para poder:'),
    check('Instalar y configurar el servidor, la base de datos y las PCs cliente.'),
    check('Conocer la arquitectura, la estructura del código y el modelo de datos.'),
    check('Respaldar, restaurar y actualizar el sistema.'),
    check('Diagnosticar y resolver los problemas más comunes.'),

    h1('3. DIRIGIDO'),
    p('Este manual está orientado al personal técnico del Departamento de TICs de la Fuerza Aérea Ecuatoriana. Solamente dichas personas están autorizadas a realizar modificaciones en el sistema, en el servidor y en la base de datos.'),
    p('El Departamento de TICs es el encargado de definir las políticas para la administración del sistema: cuentas de administrador, plazos de conservación de datos, respaldos y publicación de versiones.'),

    h1('4. CONOCIMIENTOS PREVIOS'),
    p('Los conocimientos mínimos que deben tener las personas que mantengan el sistema son:'),
    vineta('Administración básica de Windows y de redes locales (direcciones IP, puertos y firewall).'),
    vineta('Administración básica de PostgreSQL: respaldos, restauración y ejecución de scripts SQL.'),
    vineta('Para el desarrollo: TypeScript, React, Node.js y Git.'),

    h1('5. ESPECIFICACIONES TÉCNICAS'),
    p('Para la implementación del sistema HelpDesk TI se requiere lo siguiente:'),
    h2('5.1. HARDWARE'),
    ...tabla(['Equipo', 'Requerimiento'], [
      ['Servidor (equipo principal)', 'PC o servidor con Windows de 64 bits, espacio en disco para la base y los respaldos, conexión a la red interna y una unidad USB o disco externo para la copia semanal.'],
      ['PC cliente', 'PC con Windows 10 u 11 de 64 bits conectada a la red interna.'],
      ['Impresora', 'Para las hojas de trabajo, actas e informes en A4.']
    ], [2600, 6426]),
    h2('5.2. SOFTWARE'),
    ...tabla(['Componente', 'Versión', 'Uso'], [
      ['PostgreSQL', '18', 'Base de datos central, solo en el servidor.'],
      ['HelpDesk TI', '1.0.11', 'Programa instalado en el servidor y en todas las PCs.'],
      ['Node.js y npm', 'LTS', 'Solo para compilar el código fuente y generar el instalador.'],
      ['Git', 'Reciente', 'Control de versiones del código fuente.'],
      ['Visual Studio Code', 'Reciente', 'Editor recomendado para el desarrollo.']
    ], [2400, 1400, 5226]),

    h1('6. DESCRIPCIÓN DEL SISTEMA HELPDESK TI'),
    p('El sistema contiene la información de las solicitudes de soporte técnico, del personal según el escalafón y de los equipos informáticos con sus responsables. Todas las PCs usan el mismo programa y se conectan a la base de datos del equipo principal por la red interna con conexión cifrada.'),
    ...imagen('arquitectura', 'Arquitectura del sistema HelpDesk TI'),
    p('En la barra superior se encuentran:'),
    check('Campana de avisos'), check('Menú de la cuenta: Cambiar clave, modo claro u oscuro y Cerrar sesión'),
    p('En el menú lateral, según el rol:'),
    check('Inicio, con el resumen de tickets y equipos'),
    check('Gestión de tickets: Altas, Atención técnica, Modificación, Consulta y Bajas'),
    check('Seguimiento y plazos'), check('Reportes de tickets'), check('Inventario de equipos'), check('Informe técnico'), check('Reporte de equipos'), check('Administración'), check('Ayuda'),

    h1('7. DESCRIPCIÓN DE CONTENIDO DEL SISTEMA HELPDESK TI'),
    p('El sistema se desarrolló según las necesidades del Departamento de TICs: un programa sencillo para el personal, que funcione en la red interna sin Internet y que proteja los datos personales. Para ello se usaron las siguientes tecnologías:'),
    h2('7.1. ELECTRON, REACT Y TYPESCRIPT'),
    p('Electron 45 permite crear una aplicación de escritorio para Windows con tecnologías web. Las pantallas están hechas con React 19 y la librería de componentes Ant Design 6. Todo el código está escrito en TypeScript, que revisa los tipos antes de compilar. La compilación usa electron-vite y el instalador se genera con electron-builder (NSIS).'),
    h2('7.2. POSTGRESQL'),
    p('PostgreSQL 18 guarda toda la información y contiene las reglas del negocio en 147 funciones: estados y transiciones de los tickets, plazos, numeración por reparto y año, permisos y conservación de datos. La aplicación se conecta con la librería node-postgres (pg) usando TLS.'),
    h2('7.3. OTRAS LIBRERÍAS'),
    vineta('**ExcelJS:** lectura del escalafón y del inventario y generación de reportes en Excel.'),
    vineta('**Generación de PDF:** las hojas, actas e informes se imprimen a PDF desde la propia ventana de Electron.'),
    vineta('**Vitest:** pruebas automáticas del código y de las migraciones.'),

    h1('8. FUNCIONES PRINCIPALES DEL SISTEMA HELPDESK TI'),
    ...tabla(['Módulo', 'Funciones'], [
      ['Gestión de tickets', 'Registro con número automático por reparto y año, prioridad según el grado, atención con estados y plazos, modificación, consulta y bajas.'],
      ['Seguimiento y plazos', 'Equipos por devolver, en espera de repuesto, tickets archivados y tickets anulados.'],
      ['Reportes de tickets', 'Reporte personalizado, informes del mes y del trimestre, resumen por reparto y auditoría de secuencia.'],
      ['Informe técnico y Reporte de equipos', 'Informe de un equipo en el formato de TICs, hecho por técnicos y administradores, con las siglas escritas en la hoja y número automático por siglas y año (migración 084), y listado exportable.'],
      ['Inventario de equipos', 'Control, parque informático, rastreo y consulta de equipos, responsables y movimientos, de un reparto o de todos (el selector Reparto dice qué repartos tienen su parque cargado y cuáles están vacíos).'],
      ['Administración', 'Escalafón, carga inteligente del parque informático por reparto (migración 085), cuentas del personal y de TICs, conexiones en red y control de PCs, pies de firma, siglas del informe técnico, prioridad por grado, respaldos, registro de actividad y encerar.'],
      ['Portal de usuario', 'El personal registra su propia orden de trabajo y ve su estado.']
    ], [2600, 6426]),

    h1('9. ESTRUCTURA DEL PROYECTO'),
    p('El código fuente se organiza en las tres partes de una aplicación Electron: las pantallas, el puente seguro y el proceso principal, más la carpeta de la base de datos.'),
    ...imagen('estructura', 'Estructura de la aplicación de escritorio'),
    ...tabla(['Carpeta', 'Contenido'], [
      ['src/main', 'Proceso principal: conexión a la base, canales IPC por módulo, sesión y permisos, respaldos y conexión automática.'],
      ['src/preload', 'Puente seguro: expone a las pantallas solo las funciones permitidas como window.api.'],
      ['src/renderer', 'Pantallas en React: pages (una por opción del menú) y components (piezas reutilizables).'],
      ['src/shared', 'Tipos y reglas comunes a las tres partes.'],
      ['db/base_completa.sql', 'La base entera en un archivo (equivale a las migraciones 001 a 085). Junto a ella, usuario_app.sql con los permisos de la cuenta limitada.'],
      ['DESARROLADORES/migraciones', 'Cambios numerados para una base que ya existe (001 a 085), con su LEEME. Están en el código fuente; no van en el paquete de instalación.'],
      ['src/shared/versionBase.ts', 'La última migración que necesita esta versión del programa (MIGRACION_NECESARIA). Se sube con cada migración nueva.'],
      ['db/imagenes', 'Lote de las 15 imágenes institucionales y su carga en la base.'],
      ['db/respaldos, db/servidor', 'Respaldos, restauración y preparación del servidor (TLS).'],
      ['scripts', 'Preparación del instalador y del certificado público.'],
      ['docs', 'Arquitectura, instalación, paso a la web, guía corta del personal y manuales.'],
      ['build, resources, plantillas', 'Configuración del instalador, ícono y plantillas de documentos.']
    ], [2700, 6326]),
    p('Comandos principales: **npm install**, **npm run dev** (desarrollo), **npm run typecheck** y **npm run lint** (revisión), **npm test** y **npm run test:db** (pruebas) y **npm run build:win** (instalador).'),

    h1('10. CONEXIÓN DE BASE DE DATOS'),
    p('La base de datos vive en una sola computadora, la **PC servidor**, que tiene PostgreSQL 18. Las demás PCs (técnicos, administrador, solicitantes) solo tienen el programa: no tienen PostgreSQL y no guardan datos. Nadie en la oficina necesita saber direcciones IP ni claves de conexión: cada PC encuentra sola el servidor.'),
    ...tabla(['Pieza', 'Qué es'], [
      ['PC servidor', 'La única con PostgreSQL y la base **HelpDesk**. Tiene HelpDesk abierto durante la jornada: responde a las PCs nuevas y archiva los tickets vencidos.'],
      ['PCs de trabajo', 'Solo el programa. Al abrirlo por primera vez buscan el servidor; después se conectan directo a la base.'],
      ['Cuenta helpdesk_app', 'La cuenta limitada de PostgreSQL con la que entran todas las PCs. Su clave (clave de conexión) es una sola para todo el sistema.'],
      ['Autoridad de certificados', 'Certificado propio del HelpDesk. Su parte pública va dentro del instalador; con ella cada PC comprueba que habla con el servidor verdadero.']
    ], [2600, 6426]),

    h2('10.1. PREPARAR LA PC SERVIDOR (UNA SOLA VEZ)'),
    ...pasos([
      'Con PostgreSQL y la base listos (sección 17.1), se crean los certificados con **db/servidor/seguridad_servidor.ps1**. Quedan en **C:\\ProgramData\\HelpDesk\\tls**; el usuario de Windows que abre HelpDesk solo puede leer el certificado y la clave del servidor, no la de la autoridad.',
      'Se instala HelpDesk y se abre normalmente, sin scripts. Como no tiene configuración, pregunta **¿Cómo se usará esta computadora?** Se elige **Servidor**.',
      'En **Preparación del servidor** TICs escribe la clave de conexión, pulsa **Probar la conexión** y **Guardar y entrar**.',
      'La clave se guarda cifrada con la protección de datos de Windows (DPAPI) en **%APPDATA%\\helpdesk-ti\\config.json**. Queda activada la conexión automática para las PCs nuevas y HelpDesk se vuelve a abrir solo.',
      'Se revisa en **Administración > Conexiones en red** que diga que las PCs nuevas pueden encontrar HelpDesk.'
    ]),
    p('En las PCs de trabajo se elige **Cliente** y siguen el camino de la sección 10.2.'),

    h2('10.2. CÓMO UNA PC NUEVA ENCUENTRA EL SERVIDOR'),
    ...pasos([
      '**Pregunta por la red.** Envía un aviso UDP al grupo 239.192.77.77, puerto 5444, con un número al azar. El HelpDesk del servidor contesta repitiendo ese número; los mensajes ajenos se ignoran.',
      '**Plan B.** Si nadie contesta (redes que bloquean ese tipo de aviso), revisa las direcciones de la red local, hasta 512, buscando el puerto 5443 abierto.',
      '**Comprueba que sea el servidor verdadero.** Se conecta por HTTPS (puerto 5443) y solo acepta el certificado firmado por la autoridad del HelpDesk que trae el instalador. Le pide su identidad (**servidor_id**, un código único de esa base).',
      '**Uno solo.** Si encuentra exactamente un servidor muestra **Conexión encontrada** y la lista de técnicos. Si encuentra dos o más, no elige: muestra **Se encontró más de un HelpDesk. Solicite ayuda a TICs** (sección 10.4).',
      '**La persona entra con su cuenta habitual.** El servidor verifica usuario y clave en la base con las mismas reglas de siempre (intentos fallidos y bloqueo). Solo si son correctos le entrega los datos de conexión de helpdesk_app.',
      '**La PC prueba y guarda.** Se conecta a PostgreSQL con TLS, confirma que la identidad sea la misma y guarda la conexión: la clave cifrada con DPAPI, el certificado y el **servidor_id**. Desde ahí abre directo, sin volver a buscar.'
    ]),

    h2('10.3. USO DIARIO Y CAMBIO DE IP'),
    vineta('Cada PC se conecta directo a PostgreSQL (puerto 5432) con **TLS**, verificando el certificado del servidor. Los avisos en tiempo real usan las notificaciones de PostgreSQL (LISTEN/NOTIFY).'),
    vineta('Si el servidor cambia de IP, la PC lo vuelve a buscar sola en la red y solo acepta el que tenga la misma identidad (**servidor_id**). No hay que tocar nada en las PCs.'),
    vineta('Si se cae la red o el servidor, la PC muestra que perdió la conexión y se reconecta sola cuando vuelve.'),

    h2('10.4. MÁS DE UN SERVIDOR EN LA RED'),
    vineta('Instalar HelpDesk **no** convierte una PC en servidor. Solo es servidor la PC que tiene PostgreSQL con la base del HelpDesk, y eso lo instala TICs a propósito.'),
    vineta('Si aun así hubiera dos servidores, las PCs nuevas no eligen uno al azar: muestran **Se encontró más de un HelpDesk. Solicite ayuda a TICs** y no entran hasta que quede uno.'),
    vineta('Las PCs ya preparadas no se confunden: guardaron la identidad de su servidor y solo se conectan a ese, aunque aparezca otro.'),

    h2('10.5. PUERTOS Y CONFIGURACIÓN DEL SERVIDOR'),
    ...tabla(['Puerto', 'Uso'], [
      ['TCP 5432', 'Conexión de las PCs a PostgreSQL, siempre cifrada (TLS).'],
      ['TCP 5443', 'Primer ingreso cifrado de las PCs nuevas (HelpDesk del servidor).'],
      ['UDP 5444', 'Descubrimiento del servidor en la red local (grupo 239.192.77.77).']
    ], [2000, 7026]),
    p('**db/servidor/seguridad_servidor.ps1** deja en **postgresql.conf** ssl = on con TLS 1.2 como mínimo y el certificado en **C:\\ProgramData\\HelpDesk\\tls**. En **pg_hba.conf** solo se admite la cuenta de la aplicación, cifrada y desde la red de la oficina:'),
    ...codigo(['hostssl  "HelpDesk"  helpdesk_app  192.168.0.0/24  scram-sha-256'], 'pg_hba.conf del servidor'),
    p('La cuenta **postgres** solo entra desde la misma PC (127.0.0.1). En el Firewall de Windows se permite la entrada en TCP 5432, TCP 5443 y UDP 5444 solo desde la red local.'),
    ...imagen('conexiones', 'Conexiones en red', 'Captura del sistema HelpDesk TI'),

    h2('10.6. CONTROL DE PCS'),
    p('Desde **Conexiones en red** el administrador maestro decide qué PCs pueden entrar (migraciones 072 y 073):'),
    vineta('Cada conexión dice a la base qué PC es (**helpdesk.cliente**, un identificador propio de la instalación). Las funciones de ingreso y de recuperación de clave llaman a **exigir_pc_permitida()** y rechazan a una PC bloqueada.'),
    vineta('**Bloquear** pide un motivo y queda en la tabla **pcs_bloqueadas** con quién y cuándo; **Permitir** anota quién la volvió a permitir. La fila no se borra.'),
    vineta('**Cerrar sesión** saca a la persona en un minuto como máximo. Solo funciona con la versión nueva del programa en esa PC; el bloqueo también alcanza a las versiones anteriores.'),
    vineta('**Eliminar** quita de la lista una PC sin contacto y sin bloqueo. Si vuelve a abrir HelpDesk, aparece otra vez.'),
    vineta('La PC servidor nunca queda bloqueada. Todas las PCs usan la misma cuenta de la base, así que este control no reemplaza al firewall ni a pg_hba.conf.'),

    h1('11. MODELO DE DATOS'),
    p('La base tiene 41 tablas. Para que se lean con claridad, el modelo se presenta en cuatro partes. PK es la clave primaria y FK la clave foránea; el punto indica la tabla referida.'),
    ...imagen('er_tickets', 'Modelo de datos: tickets y atención'),
    ...imagen('er_personal', 'Modelo de datos: personal y organización'),
    ...imagen('er_equipos', 'Modelo de datos: control de equipos'),
    ...imagen('er_sistema', 'Modelo de datos: cuentas, documentos y sistema'),
    h2('11.1. ESTADOS DEL TICKET'),
    ...tabla(['Desde', 'Puede pasar a'], [
      ['ESPERANDO ATENCIÓN', 'SIENDO ATENDIDO, SOLUCIONADO, ANULADO, ARCHIVADO, NO SOLUCIONADO'],
      ['SIENDO ATENDIDO', 'EN ESPERA, SOLUCIONADO, ANULADO, ARCHIVADO, NO SOLUCIONADO'],
      ['EN ESPERA', 'SIENDO ATENDIDO, ARCHIVADO, NO SOLUCIONADO'],
      ['ARCHIVADO', 'SIENDO ATENDIDO (reabrir), NO SOLUCIONADO'],
      ['SOLUCIONADO', 'SIENDO ATENDIDO (reactivar)']
    ], [2600, 6426]),
    h2('11.2. PARÁMETROS DE CONFIGURACIÓN'),
    ...tabla(['Parámetro', 'Valor', 'Uso'], [
      ['dias_atencion', '7', 'Días para atender un ticket sin equipo en TICs.'],
      ['dias_espera', '7', 'Días para solucionar con el equipo en TICs; después se archiva.'],
      ['dias_repuesto', '30', 'Días en EN ESPERA por un repuesto.'],
      ['meses_archivado', '3', 'Meses en que se puede reabrir un archivado.'],
      ['meses_registro_ingresos', '12', 'Conservación del registro de ingresos.'],
      ['meses_detalle_escalafon', '24', 'Conservación del detalle de cada carga del escalafón.'],
      ['meses_actualizar_escalafon', '6', 'Aviso para actualizar el escalafón.'],
      ['minimo_escalafon_pct', '80', 'Mínimo del personal esperado en un escalafón nuevo.']
    ], [2900, 1000, 5126]),
    h2('11.3. DIRECTORÍAS POR REPARTO, CARGA DEL PARQUE E INFORME TÉCNICO'),
    vineta('**Directorías por reparto** (migración 085): cada directoría puede ser de un reparto (directorias.reparto_id). Las que no tienen reparto son las generales de la sede. El nombre no se repite dentro del mismo reparto, así la FINANZAS de un comando de afuera no se confunde con la de la sede.'),
    vineta('**Carga inteligente del parque** (migración 085): al leer el Excel, "No", "S/N" o un texto sin números en el código del bien no son un código, y "Sin uso" o "Sin usuario actual" no son una persona (quedan como nota). El responsable sin cédula se busca por su nombre en el escalafón: si queda una sola persona vigente con el mismo grado y del reparto de la carga, se asigna sola; si no, la vista previa muestra hasta cinco personas posibles para elegir (elegir_responsable_inventario). Las unidades del archivo que no son una directoría conocida se crean como directorías propias del reparto al aplicar (aplicar_inventario de tres datos). Un equipo sin código, serie, MAC, nombre ni IP entra sin identificar y en otra carga se reconoce por su responsable, marca y procesador.'),
    vineta('**Informe técnico** (migración 084): las siglas del número se escriben en la hoja y el número sigue la secuencia de esas siglas en el año (emitir_informe_siglas, con un candado para que dos PCs no saquen el mismo número). Cada reparto puede tener sus siglas guardadas (repartos.siglas_informe), que salen solas en la hoja de quien trabaja en ese reparto.'),

    h1('12. PROCESO PRINCIPAL (CONTROLADORES)'),
    h2('12.1. DEFINICIÓN'),
    p('El proceso principal cumple el papel de controlador: recibe los pedidos de las pantallas por canales IPC, verifica que vengan de la pantalla propia y que el rol de la sesión tenga permiso, y llama a las funciones de la base de datos.'),
    h2('12.2. EJEMPLO DEL CONTROLADOR EN EL SISTEMA HELPDESK TI'),
    p('Cada canal se registra con **manejar**, que rechaza los pedidos que no vienen de la pantalla del HelpDesk y revisa el permiso del rol antes de ejecutar:'),
    ...codigo([
      'export function manejar(canal: string, funcion: Manejador): void {',
      '  ipcMain.handle(canal, async (evento, ...datos) => {',
      '    if (!esLaPantallaPropia(evento.senderFrame)) {',
      "      throw new Error('Pedido rechazado: no viene de la pantalla del HelpDesk.')",
      '    }',
      '    try {',
      '      revisarPermisoIpc(canal, obtenerSesion())',
      '      ...'
    ], 'src/main/ipcSeguro.ts'),
    p('Ejemplo de un canal que reserva el número del ticket en Altas. El reparto lo busca en la base, no lo manda la pantalla:'),
    ...codigo([
      "manejar('tickets:reservar', async (_e, cedula: unknown) => {",
      "  const ci = String(cedula ?? '').trim()",
      '  const { rows } = await pool.query<{ reparto_id: number }>(',
      "    'SELECT reparto_id FROM personal WHERE cedula = $1 AND vigente',",
      '    [ci]',
      '  )',
      "  if (!rows[0]) throw new Error('La persona no consta vigente en el escalafón.')",
      '  return reservarNumero(hostname(), rows[0].reparto_id)',
      '})',
      '',
      'export async function reservarNumero(pc: string, repartoId: number) {',
      '  const { rows } = await pool.query<NumeroReservado>(',
      "    'SELECT id, anio, numero, sigla FROM reservar_ticket_del_anio($1, $2)',",
      '    [pc, repartoId]',
      '  )',
      '  return rows[0]',
      '}'
    ], 'src/main/ipc/tickets.ts y src/main/datos/tickets.ts'),

    h1('13. BASE DE DATOS (MODELO)'),
    h2('13.1. DEFINICIÓN'),
    p('El modelo está en PostgreSQL. Las tablas guardan los datos y las funciones aplican las reglas: así, aunque alguien se conecte con otro programa, la cuenta limitada solo puede hacer lo que las funciones permiten. Una base nueva se crea con db/base_completa.sql; una base que ya existe se actualiza con los cambios numerados de DESARROLADORES/migraciones. La tabla migraciones dice hasta cuál está (001 a 085).'),
    h2('13.2. EJEMPLO DEL MODELO EN EL SISTEMA HELPDESK TI'),
    p('Función que aparta el siguiente número del ticket del reparto y deja registrada la reserva con la PC que la pidió:'),
    ...codigo([
      'CREATE FUNCTION public.reservar_numero_ticket(p_pc text, p_reparto integer)',
      'RETURNS integer LANGUAGE plpgsql SECURITY DEFINER',
      "SET search_path TO 'public'",
      'AS $$',
      'DECLARE',
      "  v_id   INT := nextval(pg_get_serial_sequence('tickets', 'id'));",
      '  v_anio SMALLINT := extract(year FROM hoy_ecuador());',
      'BEGIN',
      '  IF NOT EXISTS (SELECT 1 FROM repartos WHERE id = p_reparto) THEN',
      "    RAISE EXCEPTION 'Elija el reparto del ticket.';",
      '  END IF;',
      '  INSERT INTO ticket_reservas (numero, pc, anio, numero_anual, reparto_id)',
      "  VALUES (v_id, coalesce(nullif(btrim(p_pc), ''), 'SIN NOMBRE'), v_anio,",
      '          siguiente_numero_anual(p_reparto, v_anio), p_reparto);',
      '  RETURN v_id;',
      'END;',
      '$$;'
    ], 'db/base_completa.sql'),

    h1('14. PANTALLAS (VISTAS)'),
    h2('14.1. DEFINICIÓN'),
    p('Las vistas son las pantallas en React. No tienen acceso directo a Node ni a la base: solo llaman a las funciones que el puente seguro (preload) expone como window.api.'),
    h2('14.2. EJEMPLO DE VISTA EN EL SISTEMA HELPDESK TI'),
    p('El puente expone la reserva del número a la pantalla de Altas:'),
    ...codigo(['reservarNumeroTicket: (cedula: string): Promise<NumeroReservado> =>', "  ipcRenderer.invoke('tickets:reservar', cedula),"], 'src/preload/index.ts'),
    p('La pantalla de Altas llama a window.api.reservarNumeroTicket(cedula) al generar el ticket y muestra el número con las siglas del reparto:'),
    ...imagen('altas-problema', 'Pantalla de Altas (src/renderer/src/pages/usuario/NuevoTicket.tsx)', 'Captura del sistema HelpDesk TI'),

    h1('15. DISTRIBUCIÓN DE ROLES DE USUARIO'),
    ...imagen('casos_uso', 'Diagrama general de casos de uso'),
    ...tabla(['Rol', 'Ingresa con', 'Acceso'], [
      ['Usuario', 'Cédula y clave', 'Portal para registrar su orden de trabajo y ver su estado.'],
      ['Técnico', 'Su nombre y clave', 'Gestión de tickets, control y rastreo de equipos y problemas comunes.'],
      ['Administrador maestro', 'Usuario y clave', 'Todo el sistema: administración, reportes, inventario, manejo de administradores, control de PCs, Backup y restauración, registro de actividad y encerar.'],
      ['Administrador', 'Usuario y clave', 'Todo lo del maestro, menos lo reservado al maestro.']
    ], [1800, 2200, 5026]),
    ...imagen('login', 'Ingreso al sistema de acuerdo al rol', 'Captura del sistema HelpDesk TI'),

    h1('16. FASE SIGUIENTE: TICS POR REPARTO'),
    p('Hoy el sistema funciona con un solo Departamento de TICs (Comando General). Esta sección deja diseñado cómo llevarlo a nivel Fuerza, cuando cada reparto tenga su propio TICs, para que quien continúe el desarrollo sepa qué cambiar y en qué orden.'),
    h2('16.1. LO QUE YA ESTÁ LISTO'),
    ...tabla(['Tema', 'Estado'], [
      ['Escalafón central', 'Un solo escalafón para toda la Fuerza, con resumen previo y conservación de datos (021). Un pase de reparto vacía la directoría y la sección anteriores y lo anota (053).'],
      ['Inventario por reparto', 'Cada reparto carga su propio Excel; el reparto del equipo es el inventario al que pertenece.'],
      ['Equipo y persona independientes', 'Asignar un equipo no cambia su reparto ni su ubicación (052). Un agregado usa un PC de otro reparto sin moverlo de inventario.'],
      ['Equipo nuevo', 'Al registrarlo en Altas se elige de qué reparto es (054).'],
      ['Numeración por reparto', 'Cada reparto lleva su contador por año y el número se muestra con sus siglas: BAMAS-001/2026 (063 a 065). Sale solo del reparto de la persona según el escalafón. El ticket guarda su reparto (tickets.reparto_id) y no cambia después.'],
      ['Vista por reparto', 'Las listas y los informes de tickets se pueden filtrar por el reparto del ticket.'],
      ['Ayudas sin sobrescribir', 'La directoría de la persona se completa desde su equipo solo si está vacía; si los repartos no coinciden, solo se avisa.']
    ], [2600, 6426]),
    h2('16.2. LO QUE FALTA'),
    vineta('**Ámbito de las cuentas:** los técnicos y administradores no tienen reparto; todos ven todo.'),
    vineta('**Red:** el descubrimiento automático (UDP 5444) no cruza a redes o VLAN de otros repartos.'),
    h2('16.3. MODELO PROPUESTO'),
    ...tabla(['Cambio', 'Detalle'], [
      ['tecnicos.reparto_id y administradores.reparto_id', 'Ámbito de cada cuenta. Vacío significa nivel Fuerza (DIRTIC o administrador general).'],
      ['Roles', 'Administrador general (todo), administrador de reparto (sus cuentas, su inventario y sus reportes) y técnico de reparto.'],
      ['tickets.reparto_atiende_id (opcional)', 'Qué TICs atiende, si un reparto atiende a otro.'],
      ['Equipos', 'Sin cambios: ya tienen reparto (inventario) y ubicación.']
    ], [3200, 5826]),
    h2('16.4. DÓNDE SE APLICA EL FILTRO'),
    p('Todas las PCs usan la misma cuenta limitada de la base, por eso el filtro por reparto debe ir en las funciones SQL, que reciben la cuenta que pide y devuelven solo su ámbito, y el proceso principal lo vuelve a verificar con la sesión, como ya hace con los roles. Más adelante se puede reforzar con Row Level Security de PostgreSQL usando una variable de sesión por conexión.'),
    h2('16.5. RED E INSTALACIÓN'),
    p('Se recomienda un solo servidor central (por ejemplo en la DIRTIC) para toda la Fuerza: un escalafón, un inventario y reportes consolidados. Las PCs de otros repartos se preparan con la dirección conocida del servidor, porque el descubrimiento por la red local no llega a otras redes. Un servidor por reparto no se recomienda: duplica el escalafón y separa los datos.'),
    h2('16.6. PASOS DE IMPLEMENTACIÓN'),
    p('La guía completa para el equipo que lo publique en la red de la Fuerza o en la nube está en el código fuente: **docs/PASO_A_LA_WEB.md** (qué se conserva, la API, el ingreso seguro, el ámbito por reparto, qué TICs atiende, avisos en tiempo real, alojamiento y lista de verificación). El funcionamiento interno está en **docs/ARQUITECTURA.md**.'),
    ...pasos([
      'Migración: columnas de ámbito en las cuentas. Completar las cuentas actuales con ámbito COMG o nivel Fuerza.',
      'Funciones SQL con filtro por ámbito en Atención, Consulta, Modificación, Bajas, Seguimiento, reportes y equipos.',
      'Pantallas: elegir el reparto de cada cuenta en Cuentas de TICs.',
      'Pruebas de permisos por reparto (que un técnico no vea ni cambie tickets de otro reparto).',
      'Piloto con dos repartos antes de extenderlo.'
    ]),

    h1('17. INSTALACIÓN Y PUESTA EN MARCHA'),
    h2('17.1. PREPARAR EL SERVIDOR'),
    ...pasos([
      'Instalar PostgreSQL 18 y crear la base **HelpDesk**. Si ya hay una base en uso, hacer primero un respaldo.',
      'Base nueva: crearla con **db/base_completa.sql**. Base que ya existe: aplicar en orden las de **DESARROLADORES/migraciones** que falten (por ejemplo, de la 071 a la 085 para una base que está en la 070); la tabla **migraciones** indica cuáles ya están.',
      'Ejecutar **db/usuario_app.sql** para crear la cuenta limitada y sus permisos.',
      'Cargar las imágenes: **node db/imagenes/cargar_imagenes.mjs --revisar** y después **--cargar**.',
      'Crear la primera cuenta de administrador con **db/admin/crear_admin.mjs**.',
      'Preparar el certificado TLS con **db/servidor/seguridad_servidor.ps1** y configurar pg_hba.conf y el firewall (sección 10.5).',
      'Instalar HelpDesk, abrirlo y elegir **Servidor** y completar la preparación con la clave de conexión (sección 10.1).'
    ]),
    h2('17.2. GENERAR EL INSTALADOR'),
    ...codigo(['npm install', 'npm run perfil:conexion -- "RUTA\\servidor-ca.crt"', 'npm run build:win'], 'Comandos desde la carpeta del código fuente'),
    p('El instalador queda en **dist\\HelpDesk-TI-Instalador.exe**. Debe generarse con el certificado público del servidor de destino. Se anota su huella con **Get-FileHash** para comprobar las copias.'),
    h2('17.3. INSTALAR EN LAS PCS'),
    ...pasos([
      'En el servidor: preparado como en la sección 10.1 (la conexión automática queda activada sola).',
      'En cada PC: ejecutar el instalador, abrir HelpDesk, elegir **Cliente**, esperar **Conexión encontrada** e ingresar con la cuenta habitual. No se escribe ninguna IP ni clave de conexión.',
      'Mantener HelpDesk abierto en el servidor: la conexión automática y el archivado automático dependen de él.'
    ]),

    h1('18. RESPALDOS Y ACTUALIZACIONES'),
    vineta('En la PC servidor, al poner la frase en **Backup y restauración > Frase de los respaldos**, HelpDesk programa solo el respaldo automático: dos veces al día y cifrado. Si falta, se usa el botón **Programar ahora** de esa página. La PC debe quedar encendida y con la sesión de Windows iniciada (puede estar bloqueada). Además, hacer una copia semanal a USB.'),
    vineta('Desde la app, **Backup y restauración** revisa el estado, hace el respaldo externo y restaura el sistema.'),
    vineta('Una versión nueva se instala abriendo el instalador nuevo en cada PC y pulsando **Actualizar**: cierra el HelpDesk abierto y conserva la configuración, los datos y el registro de errores. El instalador no aplica migraciones: se aplican aparte con respaldo previo.'),
    vineta('**Base atrasada:** cada versión sabe qué migración necesita (src/shared/versionBase.ts). Si la base del servidor no la tiene, al entrar sale una franja roja que dice qué actualización falta y hasta cuál tiene el servidor, y si una opción usa algo que falta, el mensaje dice que la base no está al día en vez del error de PostgreSQL. Se arregla con respaldo, las migraciones que falten en orden y db/usuario_app.sql. Por eso, primero se actualiza la base y después se instala la versión nueva en las PCs.'),

    h1('19. SEGURIDAD DEL SISTEMA'),
    p('La seguridad del HelpDesk TI se organiza por capas: quién puede entrar, qué puede hacer la aplicación en la base de datos, cómo se protege el programa instalado, cómo se guardan los respaldos, cómo llegan las actualizaciones y cómo se cuidan los datos personales. Cada medida de este capítulo está implementada en esta versión.'),

    h2('19.1. ACCESO Y CUENTAS'),
    vineta('Tres roles: **administrador**, **técnico** y **usuario solicitante**. Cada uno ve solo las opciones de su rol (sección 15).'),
    vineta('Dos tipos de administrador (migración 057). El **maestro** puede todo. El **administrador** normal no maneja otros administradores, no controla las PCs y no usa **Backup y restauración**, **Registro de actividad** ni **Encerar el sistema**. El programa le pregunta a la base el tipo en cada una de esas acciones, así que un cambio de tipo vale enseguida. Solo un maestro cambia el tipo de otro (nunca el propio) y la base no deja que quede ningún maestro activo.'),
    vineta('Las claves se guardan cifradas en la base con **bcrypt** (pgcrypto, costo 10). La aplicación no puede leerlas: solo pide a la base que verifique una clave.'),
    vineta('Reglas de clave segura que revisa la base: al menos 8 caracteres, una mayúscula, una minúscula y un número, sin espacios y distinta de la anterior.'),
    vineta('**Cinco intentos fallidos bloquean la cuenta cinco minutos.** El administrador puede desbloquearla antes desde **Cuentas del personal** o **Cuentas de TICs**.'),
    vineta('Las claves temporales (cuentas nuevas o restablecidas) se deben cambiar al entrar.'),
    vineta('Cada ingreso, intento fallido y salida queda registrado con la PC de origen, y se conserva 12 meses.'),
    vineta('**Registro de actividad** (migración 058): cada acción que cambia datos (registrar, atender, solucionar, anular, modificar, cuentas, equipos, escalafón), cada reporte descargado y cada cambio de seguridad queda anotado con quién estaba conectado, la PC y la hora. El administrador maestro lo ve en **Administración > Registro de actividad**, junto con los ingresos, lo más reciente arriba. La aplicación solo puede agregar filas: no las cambia ni las borra. Se conserva 12 meses.'),

    vineta('**Control de PCs** (072 y 073): el administrador maestro bloquea, con motivo, la PC que no debe entrar y puede cerrar una sesión a distancia (sección 10.6).'),

    h2('19.2. BASE DE DATOS Y CONEXIÓN'),
    vineta('La aplicación se conecta con la cuenta limitada **helpdesk_app**, que solo ejecuta las funciones permitidas y lee las tablas necesarias (**db/usuario_app.sql**). No puede leer las claves ni crear administradores.'),
    vineta('Las reglas del negocio (estados, plazos, numeración, permisos de cada operación) están en funciones de PostgreSQL. Aunque alguien manipulara la aplicación, la base rechaza lo que no cumple sus reglas.'),
    vineta('La cuenta **postgres** solo entra desde el propio servidor; desde la red solo entra **helpdesk_app**.'),
    vineta('Todas las conexiones por la red van cifradas con **TLS 1.2 o superior**, con una autoridad de certificados propia del HelpDesk, y las claves de PostgreSQL usan **SCRAM-SHA-256** (**db/servidor/seguridad_servidor.ps1**). Desde la red, PostgreSQL rechaza las conexiones sin cifrar, la cuenta postgres y las direcciones fuera de la red de la oficina.'),
    vineta('Las PCs solo aceptan el servidor cuyo certificado firmó esa autoridad y cuya identidad (**servidor_id**) es la guardada. Un equipo que se haga pasar por el servidor no recibe ninguna clave.'),
    vineta('El primer ingreso de una PC nueva (puerto 5443) solo responde a direcciones de la red interna, rechaza pedidos que vengan de un navegador web, admite como máximo 5 intentos por minuto desde cada PC y entrega la clave de conexión solo después de verificar la cuenta de la persona.'),
    vineta('La clave de conexión es una sola y se escribe una sola vez, en la PC servidor. El personal nunca la ve ni la escribe; en cada PC queda cifrada con DPAPI.'),
    vineta('Los certificados del servidor están en **C:\\ProgramData\\HelpDesk\\tls** con permisos limitados: la clave de la autoridad solo la leen el sistema, los administradores de Windows y el servicio de PostgreSQL.'),

    h2('19.3. PROGRAMA INSTALADO'),
    vineta('La pantalla funciona aislada del sistema: **sandbox**, aislamiento de contexto y sin acceso directo a Node. Una política de contenido (CSP) solo permite recursos propios del programa y se bloquean las ventanas emergentes.'),
    vineta('Cada pedido de la pantalla al proceso principal se revisa dos veces: que venga de la pantalla del HelpDesk y que quien lo pide haya entrado con el rol correcto. Registrar, atender, solucionar, corregir y consultar tickets, y buscar o cambiar datos del personal, exigen una sesión de técnico o administrador; las funciones de administración, una sesión de administrador; las solicitudes, una sesión de usuario solicitante.'),
    vineta('Fusibles de Electron: sin modo Node, sin inspección por línea de comandos, con verificación de integridad del paquete y carga solo desde el paquete instalado.'),
    vineta('La clave de conexión de cada PC se guarda cifrada con la protección de datos de Windows (DPAPI) del usuario. Copiada a otra PC o a otro usuario no sirve.'),
    vineta('El instalador lleva una lista cerrada de archivos: nunca incluye la configuración, claves, respaldos ni datos personales.'),

    h2('19.4. RESPALDOS'),
    vineta('Respaldo automático dos veces al día (tarea programada de Windows), cifrado con **AES-256**, con la clave derivada de una frase (PBKDF2-SHA256, 200 000 vueltas) y un sello **HMAC-SHA256** que detecta cualquier alteración. La frase queda protegida con DPAPI. Se conservan 30 días.'),
    vineta('Copia externa semanal a una USB desde **Backup y restauración**, con comprobación de que cada copia sea idéntica. Sin la frase, nadie puede leer los respaldos aunque se pierda la USB.'),
    vineta('La restauración se hace primero en una base aparte, muestra qué trae y pide confirmar. La base anterior no se borra: queda guardada con otro nombre.'),
    vineta('Para recuperar el sistema: si HelpDesk abre, **Backup y restauración > Restaurar sistema**; si la base está dañada, **Restaurar el sistema** en la pantalla de ingreso, que pide la frase. En un servidor nuevo, primero se prepara la PC (sección 10) y se escribe la frase de la Hoja de claves.'),
    vineta('Si el respaldo es de antes de cambiar la frase, el asistente pide la anterior.'),
    vineta('Una prueba automática de restauración cada cuatro semanas comprueba que los respaldos se pueden recuperar.'),

    h2('19.5. ACTUALIZACIONES'),
    vineta('El programa no se actualiza solo ni baja versiones por la red: TICs entrega el instalador nuevo y se abre en cada PC. Así ninguna PC instala algo que no haya traído TICs.'),
    vineta('El instalador pide permiso de administrador de Windows, cierra el HelpDesk abierto y conserva la configuración, los datos y el registro de errores.'),
    vineta('El instalador no tiene firma de código: Windows puede mostrar "Editor desconocido". Distribuirlo solo desde TICs (USB o carpeta de la red).'),

    h2('19.6. DATOS PERSONALES'),
    vineta('Conservación limitada (LOPDP): la base borra sola el registro de ingresos de más de 12 meses, el detalle de las cargas del escalafón de más de 24 meses y las cargas preparadas que no se aplicaron.'),
    vineta('El registro de errores de cada PC tapa cédulas, teléfonos y correos antes de escribir. Se guardan 6 meses, con un máximo de 5 MB por mes.'),
    vineta('El código fuente, los documentos y las capturas no contienen datos reales del personal.'),

    h2('19.7. CLAVES DEL SISTEMA'),
    p('Los valores de las claves no van en este manual: se escriben a mano en la **Hoja de claves**, que se entrega en sobre cerrado al responsable de TICs y se guarda bajo llave. Esta tabla dice para qué sirve cada una, dónde se guarda y cómo se cambia.'),
    ...tabla(['Clave', 'Para qué sirve', 'Dónde se guarda', 'Cómo se cambia'], [
      ['Usuario y clave de cada administrador y técnico', 'Entrar al HelpDesk.', 'En la base, cifrada (bcrypt). Nadie la puede leer.', 'Cada persona: **Cambiar clave**. El administrador: **Cuentas del personal** o **Cuentas de TICs** (restablecer o desbloquear).'],
      ['Clave de conexión (helpdesk_app)', 'Que cada PC se conecte a la base. Es una sola para todo el sistema.', 'Se escribe una sola vez, en la preparación de la PC servidor. Las demás PCs la reciben al encontrar el servidor. En cada PC queda cifrada para su usuario de Windows.', 'TICs la cambia en PostgreSQL y la vuelve a escribir en la PC servidor.'],
      ['Clave de postgres', 'Administrar la base, respaldos y restauración, solo en el servidor.', 'En el servidor (pgpass.conf de su usuario).', 'TICs la cambia en PostgreSQL y la guarda con **db/respaldos/guardar_clave_postgres.ps1**.'],
      ['Frase de los respaldos', 'Cifrar y abrir los respaldos (disco y USB).', 'En el servidor, cifrada para su usuario de Windows.', 'El administrador maestro, en el servidor: **Backup y restauración > Cambiar frase de respaldo**. Los respaldos anteriores siguen con la frase anterior: conservarla mientras sirvan.']
    ], [1900, 2050, 2450, 2626]),
    p('**Si se olvida una clave:**'),
    ...tabla(['Qué se olvidó', 'Qué hacer'], [
      ['Clave del administrador maestro', 'En el ingreso, recuperarla con el usuario y el **código de recuperación**. Sin el código, otro administrador maestro la restablece en **Cuentas de TICs**. Conviene tener dos administradores maestros.'],
      ['Clave y código del único administrador maestro', "En el servidor, con la clave de postgres: psql -U postgres -d HelpDesk -c \"SELECT restablecer_clave_administrador(id) FROM administradores WHERE usuario = 'USUARIO'\". Muestra una clave temporal, que se cambia al entrar."],
      ['Frase de los respaldos, con el servidor funcionando', 'Cambiarla en **Backup y restauración**. En ese momento se saca un respaldo con la frase nueva. Los anteriores solo se abren con la anterior.'],
      ['Frase de los respaldos, con el servidor dañado', 'Esos respaldos no se pueden abrir. Por eso la frase se guarda en la Hoja de claves, separada de la USB.']
    ], [3000, 6026]),

    h1('20. SOLUCIÓN DE PROBLEMAS'),
    ...tabla(['Síntoma', 'Causa probable', 'Qué revisar'], [
      ['La PC nueva no encuentra HelpDesk.', 'Servidor cerrado o red que bloquea UDP 5444 / TCP 5443.', 'HelpDesk abierto en el servidor, conexión automática activada en Conexiones en red, firewall y aislamiento de Wi-Fi.'],
      ['Se encontró más de un HelpDesk.', 'Hay otra PC con PostgreSQL y una base del HelpDesk en la red.', 'Apagar o desconectar el servidor que no corresponde (sección 10.4).'],
      ['No se pudo activar la conexión automática.', 'Faltan los certificados o el servidor no usa helpdesk_app.', 'Ejecutar seguridad_servidor.ps1 y volver a preparar la PC servidor (sección 10.1).'],
      ['Encuentra el servidor pero no entra.', 'pg_hba.conf o firewall bloquean TCP 5432.', 'Línea hostssl para la red de la oficina y regla 5432.'],
      ['Al activar la conexión automática avisa que el instalador trae el certificado de otro servidor.', 'Instalador con el certificado de otro servidor.', 'Generar el instalador con el certificado del servidor de destino.'],
      ['Dice que la PC está bloqueada.', 'El administrador maestro la bloqueó.', 'Conexiones en red > Permitir.'],
      ['Error 28P01 en el registro.', 'Cambió la clave de helpdesk_app.', 'Cerrar y abrir HelpDesk; si sigue, volver a preparar esa PC.'],
      ['Hojas e informes sin logos.', 'Faltan las imágenes en la base.', 'node db/imagenes/cargar_imagenes.mjs --revisar'],
      ['No se archivan los tickets vencidos.', 'Ninguna PC tiene HelpDesk abierto.', 'Mantener HelpDesk abierto en el servidor.'],
      ['Franja roja: la base de datos del servidor no está al día con esta versión.', 'Se instaló una versión nueva y la base no tiene sus migraciones.', 'Respaldo, aplicar en orden las migraciones que falten y db/usuario_app.sql (sección 17.1).'],
      ['Mensaje: la base de datos no está al día con esta versión de HelpDesk.', 'Una opción usa una función, tabla o columna que la base todavía no tiene.', 'Lo mismo que la fila anterior.']
    ], [2600, 3000, 3426]),
    p('Cada PC guarda su registro de errores en **%APPDATA%\\helpdesk-ti\\registros**, visible en **Ayuda > Registro de errores**.')
  ]

  const portada = [
    new Paragraph({ spacing: { before: 200, after: 1200 }, children: [new TextRun({ text: 'MANUAL TÉCNICO', bold: true, size: 22 })] }),
    new Table({
      width: { size: ANCHO, type: WidthType.DXA }, columnWidths: [4200, ANCHO - 4200],
      borders: { top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' } },
      rows: [new TableRow({ children: [
        new TableCell({ width: { size: 4200, type: WidthType.DXA }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ type: 'png', data: logoDatos, transformation: { width: 150, height: 165 }, altText: { title: 'Logo FAE', description: 'Logo de la Fuerza Aérea Ecuatoriana', name: 'logo' } })] })] }),
        new TableCell({ width: { size: ANCHO - 4200, type: WidthType.DXA }, verticalAlign: 'center', children: [
          new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'HELPDESK TI', bold: true, size: 26 })] }),
          new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'MESA DE AYUDA Y CONTROL DE EQUIPOS', bold: true, size: 22 })] }),
          new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'FUERZA AÉREA ECUATORIANA', bold: true, size: 22 })] })
        ] })
      ] })]
    }),
    new Paragraph({ spacing: { before: 1400 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Manual Técnico', bold: true, size: 22 })] }),
    new Paragraph({ children: [new TextRun({ text: 'Para:', bold: true, size: 22 })] }),
    ...['Sistema HelpDesk TI', 'Departamento de Tecnologías de la Información y Comunicaciones', 'Fuerza Aérea Ecuatoriana'].map((t) => new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: t, bold: true, size: 22 })] })),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 600 }, children: [new TextRun({ text: 'Versión 1.1.10', size: 22 })] }),
    new Paragraph({ spacing: { after: 300 }, children: [new TextRun({ text: 'Preparado por:', bold: true, size: 22 })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Armas Piarpuezan Christopher Joel      ', size: 22 }), new TextRun({ text: 'cjarmas1@espe.edu.ec', size: 22, color: '0563C1', underline: {} })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 700 }, children: [new TextRun({ text: 'Quito Soto Rosa Silvana      ', size: 22 }), new TextRun({ text: 'rsquito@espe.edu.ec', size: 22, color: '0563C1', underline: {} })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Fecha: ', bold: true, size: 22 }), new TextRun({ text: 'Quito - Diciembre 2026', size: 22 })] }),
    salto()
  ]
  const contenido = [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [new TextRun({ text: 'Contenido', bold: true, size: 28, color: '2E74B5' })] }),
    new TableOfContents('Contenido', { hyperlink: true, headingStyleRange: '1-2' }),
    new Paragraph({ children: [new TextRun({ text: 'Para actualizar el contenido en Word: clic derecho sobre él y "Actualizar campos".', italics: true, size: 16, color: '808080' })] }),
    salto(),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [new TextRun({ text: 'TABLA DE ILUSTRACIONES', bold: true, size: 22 })] }),
    ...ilustraciones.map((t, i) => new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: `Ilustración ${i + 1} ${t}`, size: 22 })] })),
    salto()
  ]

  const solido = { style: BorderStyle.SINGLE, size: 6, color: '000000', space: 24 }
  const doc = new Document({
    creator: 'Christopher Armas',
    title: 'Manual técnico del sistema HelpDesk TI',
    styles: {
      default: { document: { run: { font: FUENTE, size: 22 } } },
      paragraphStyles: [
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FUENTE, size: 22, bold: true }, paragraph: { spacing: { before: 280, after: 140 }, keepNext: true, outlineLevel: 0, indent: { left: 360 } } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FUENTE, size: 22, bold: true }, paragraph: { spacing: { before: 200, after: 120 }, keepNext: true, outlineLevel: 1, indent: { left: 720 } } }
      ]
    },
    numbering: {
      config: [
        { reference: 'vinetas', levels: [{ level: 0, format: LevelFormat.BULLET, text: '\u2022', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1080, hanging: 360 } } } }] },
        { reference: 'checks', levels: [{ level: 0, format: LevelFormat.BULLET, text: '\u2713', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1080, hanging: 360 } } } }] },
        ...numeraciones
      ]
    },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1300, bottom: 1300, left: 1440, right: 1440 }, borders: { pageBorderTop: solido, pageBorderBottom: solido, pageBorderLeft: solido, pageBorderRight: solido } } },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ children: [PageNumber.CURRENT], size: 20 })] })] }) },
      children: [...portada, ...contenido, ...cuerpo]
    }]
  })
  return Packer.toBuffer(doc).then((b) => fs.writeFileSync(salida, b))
}

if (require.main === module) module.exports(...process.argv.slice(2)).then(() => console.log('ok'))
