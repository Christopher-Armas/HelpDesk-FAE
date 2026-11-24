const { p, h1, h2, h3, vineta, pasos, tabla, captura, portada, documento, indice } = require('./comun')

module.exports = (version) =>
  documento('Manual técnico', [
    ...portada('Manual técnico', 'Instalación, configuración y mantenimiento de HelpDesk TI', version),
    ...indice(),

    h1('1. Introducción'),
    p('Este manual es para el personal de TICs que instala, configura y mantiene HelpDesk TI. Explica la arquitectura, la preparación del servidor, la instalación en las PCs, los respaldos, las actualizaciones y la solución de problemas.'),

    h1('2. Arquitectura'),
    p('Todas las PCs usan el mismo programa de escritorio. El equipo principal (servidor) tiene la base de datos PostgreSQL; las demás PCs se conectan a ella por la red interna con conexión cifrada.'),
    ...captura('Diagrama: equipo principal con PostgreSQL y PCs cliente en la red local'),
    ...tabla(['Componente', 'Tecnología', 'Versión'], [
      ['Programa de escritorio', 'Electron, React, TypeScript, Ant Design', 'Electron 39, React 19, Ant Design 6'],
      ['Base de datos', 'PostgreSQL', '18'],
      ['Conexión a la base', 'node-postgres (pg) con TLS', '8'],
      ['Excel', 'ExcelJS', '4'],
      ['Instalador', 'electron-builder (NSIS), Windows x64', '-']
    ], [2600, 3900, 2526]),
    h2('2.1 Seguridad'),
    vineta('La aplicación usa la cuenta limitada **helpdesk_app**, que solo puede ejecutar las funciones permitidas. La cuenta administrativa de PostgreSQL nunca se distribuye.'),
    vineta('La lógica y las validaciones están en funciones de la base: estados, transiciones, plazos y numeración.'),
    vineta('Las conexiones usan TLS 1.2 o superior con un certificado propio de la institución. El instalador lleva solo el certificado público.'),
    vineta('La clave de conexión de cada PC se guarda cifrada con la protección de Windows (DPAPI) del usuario.'),
    vineta('Cada operación verifica el rol de la sesión antes de ejecutarse.'),
    h2('2.2 Puertos'),
    ...tabla(['Puerto', 'Uso'], [
      ['TCP 5432', 'Conexión de los clientes a PostgreSQL.'],
      ['TCP 5443', 'Ingreso inicial cifrado de las PCs nuevas.'],
      ['UDP 5444', 'Descubrimiento del servidor en la red local (multicast 239.192.77.77).']
    ], [2000, 7026]),

    h1('3. Requisitos'),
    ...tabla(['Equipo', 'Requisitos'], [
      ['Servidor', 'Windows de 64 bits, PostgreSQL 18, disco con espacio para respaldos y un USB o disco externo para la copia semanal.'],
      ['PC cliente', 'Windows de 64 bits y conexión a la red interna. No necesita PostgreSQL, Node.js ni otras herramientas.']
    ], [2000, 7026]),

    h1('4. Preparar el servidor'),
    h2('4.1 Base de datos'),
    ...pasos([
      'Instalar PostgreSQL 18 y crear la base **HelpDesk**.',
      'Si ya existe una base en uso, hacer primero un respaldo y ensayar los cambios en una copia.',
      'Aplicar en orden las migraciones de **db/migraciones** (001 a 051) que falten. La tabla **migraciones** indica cuáles ya están.',
      'Ejecutar **db/migraciones/usuario_app.sql** para crear o actualizar la cuenta limitada **helpdesk_app** y sus permisos.',
      'Cargar las imágenes institucionales: **node db/imagenes/cargar_imagenes.mjs --revisar** y después **--cargar**. Sin ellas, las hojas y los informes salen sin logos.',
      'Crear la primera cuenta de administrador con **db/admin/crear_admin.mjs**.'
    ]),
    h2('4.2 Certificado y conexiones de red'),
    ...pasos([
      'Preparar el certificado TLS con **db/servidor/seguridad_servidor.ps1**. Los archivos quedan en **C:\\ProgramData\\HelpDesk\\tls** (servidor.crt y servidor.key). La clave privada no sale del servidor.',
      'En **postgresql.conf**: listen_addresses = \'*\' y ssl = on.',
      'En **pg_hba.conf**, permitir solo la cuenta de la aplicación, con SSL y desde la red de la oficina. Ejemplo para la red 192.168.1.0/24: **hostssl "HelpDesk" helpdesk_app 192.168.1.0/24 scram-sha-256**. Después: **SELECT pg_reload_conf();**',
      'En el Firewall de Windows, permitir la entrada en TCP 5432 solo desde la subred local, y en TCP 5443 y UDP 5444 para HelpDesk.'
    ]),
    h2('4.3 Activar la conexión automática'),
    ...pasos([
      'Instalar HelpDesk en el servidor. Si es una instalación nueva, abrir **Preparar equipo principal.bat** y elegir **Equipo principal** en el asistente.',
      'Ingresar como administrador.',
      'Abrir **Actualizar la base > Conexiones del HelpDesk** y pulsar **Activar en el equipo principal**.',
      'Comprobar que diga que las PCs nuevas pueden encontrar HelpDesk y que el dato Servidor indique **Esta PC es el servidor**.',
      'Mantener HelpDesk abierto en el servidor mientras se use el sistema: la conexión automática y las tareas programadas dependen de él.'
    ]),
    ...captura('Conexiones del HelpDesk con la conexión automática activada'),

    h1('5. Instalador'),
    h2('5.1 Generar el instalador'),
    p('El instalador debe llevar el certificado público del servidor de destino. Desde el código fuente:'),
    ...pasos([
      '**npm install**',
      '**npm run perfil:conexion -- "RUTA\\servidor-ca.crt"** con el certificado público del servidor de la oficina.',
      '**npm run build:win**. El instalador queda en **dist\\helpdesk-ti-<versión>-setup.exe**.',
      'Calcular su huella con **Get-FileHash** y anotarla, para comprobar las copias que se distribuyan.'
    ]),
    p('Un instalador generado con el certificado de otro entorno no conecta con el servidor de la oficina.'),
    h2('5.2 Instalar en las PCs cliente'),
    ...pasos([
      'Ejecutar el instalador y seguir el asistente. Se instala para todos los usuarios de la PC.',
      'Abrir HelpDesk. Aparece **Buscando HelpDesk** y luego **Conexión encontrada**.',
      'La persona ingresa con su cuenta. La PC queda preparada para ese usuario de Windows.'
    ]),
    p('La configuración de cada usuario queda en **%APPDATA%\\helpdesk-ti**. Si hay redes separadas, VLAN o aislamiento de Wi-Fi, el descubrimiento puede no llegar y hay que revisar la red.'),

    h1('6. Respaldos y restauración'),
    vineta('Programar los respaldos automáticos con **db/respaldos/programar_respaldo.ps1**: dos veces al día y una copia semanal a USB.'),
    vineta('Los respaldos se guardan en la carpeta que se configura en ese script. Contienen datos personales: guardarlos en un lugar protegido.'),
    vineta('Desde la app: **Actualizar la base > Backup y restauración** hace un respaldo externo o restaura el sistema con un asistente.'),
    vineta('Probar la restauración en una base de prueba al menos una vez antes de necesitarla.'),

    h1('7. Actualizaciones'),
    h2('7.1 Del programa'),
    p('Las versiones nuevas se publican desde **Actualizar la base > Actualizaciones del programa**, firmadas con la clave de TICs. Las PCs las descargan desde la base. La clave de firma se prepara con **scripts/crear_clave_firma.mjs** y queda bajo custodia de TICs.'),
    h2('7.2 De la base de datos'),
    p('Cada cambio de la base es una migración numerada en **db/migraciones**. Para actualizar: respaldo, aplicar las migraciones nuevas en orden, ejecutar **usuario_app.sql** y verificar. El instalador no aplica migraciones.'),

    h1('8. Configuración'),
    p('Los parámetros se guardan en la tabla **configuracion**:'),
    ...tabla(['Parámetro', 'Valor inicial', 'Uso'], [
      ['dias_atencion', '7', 'Días para atender un ticket sin equipo en TICs.'],
      ['dias_espera', '7', 'Días para solucionar con el equipo en TICs; después se archiva.'],
      ['dias_repuesto', '30', 'Días en EN ESPERA por un repuesto.'],
      ['meses_archivado', '3', 'Meses en que se puede reabrir un archivado.'],
      ['meses_registro_ingresos', '12', 'Conservación del registro de ingresos.'],
      ['meses_detalle_escalafon', '24', 'Conservación del detalle de cada carga del escalafón.'],
      ['meses_actualizar_escalafon', '6', 'Aviso para actualizar el escalafón.'],
      ['minimo_escalafon_pct', '80', 'Mínimo del personal esperado en un escalafón nuevo.']
    ], [2900, 1300, 4826]),

    h1('9. Solución de problemas'),
    ...tabla(['Síntoma', 'Causa probable', 'Qué revisar'], [
      ['La PC nueva no encuentra HelpDesk.', 'Servidor cerrado, conexión automática desactivada o red que bloquea UDP 5444 / TCP 5443.', 'HelpDesk abierto en el servidor, Conexiones activado, firewall y aislamiento de Wi-Fi.'],
      ['Encuentra el servidor pero no entra.', 'pg_hba.conf o firewall bloquean TCP 5432.', 'Línea hostssl para la red de la oficina y regla de firewall 5432.'],
      ['"El certificado no corresponde".', 'Instalador armado con el certificado de otro servidor.', 'Generar el instalador con el certificado del servidor de destino.'],
      ['Error 28P01 en el registro.', 'Cambió la clave de helpdesk_app.', 'Cerrar y abrir HelpDesk; si sigue, volver a preparar la conexión de esa PC.'],
      ['Hojas e informes sin logos.', 'Faltan las imágenes en la base.', 'node db/imagenes/cargar_imagenes.mjs --revisar.'],
      ['No archiva los tickets vencidos.', 'Ninguna PC tiene HelpDesk abierto.', 'Mantener HelpDesk abierto en el servidor.']
    ], [2600, 3100, 3326]),
    p('Cada PC guarda su registro de errores en **%APPDATA%\\helpdesk-ti\\registros**, visible desde **Ayuda > Registro de errores**.'),

    h1('10. Estructura del código fuente'),
    ...tabla(['Carpeta', 'Contenido'], [
      ['src/main', 'Proceso principal: conexión a la base, canales IPC, sesión, respaldos, conexión automática.'],
      ['src/renderer', 'Pantallas en React.'],
      ['src/shared', 'Tipos y reglas compartidas entre el proceso principal y las pantallas.'],
      ['src/preload', 'Puente seguro entre las pantallas y el proceso principal.'],
      ['db/migraciones', 'Migraciones numeradas y permisos de la cuenta limitada.'],
      ['db/imagenes', 'Lote de imágenes institucionales y su carga.'],
      ['db/respaldos, db/servidor', 'Respaldos, restauración y preparación del servidor.'],
      ['scripts', 'Preparación del instalador, del certificado público y de la firma.'],
      ['resources, plantillas, build', 'Ícono, plantillas de documentos y configuración del instalador.']
    ], [2700, 6326]),
    p('Comprobaciones: **npm run typecheck**, **npm run lint**, **npm test** y **npm run test:db**.')
  ])
