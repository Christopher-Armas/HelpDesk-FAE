const { p, h1, h2, h3, vineta, tabla, portada, documento, indice, salto } = require('./comun')

const rf = (filas) => tabla(['Código', 'Requisito', 'Prioridad'], filas, [1100, 6626, 1300])

module.exports = (version) =>
  documento('Especificación de Requisitos de Software', [
    ...portada('Especificación de Requisitos de Software (SRS)', 'Sistema HelpDesk TI: mesa de ayuda y control de equipos', version),
    ...indice(),

    h1('1. Introducción'),
    h2('1.1 Propósito'),
    p('Este documento especifica los requisitos del sistema HelpDesk TI, desarrollado para el Departamento de TICs de la Fuerza Aérea Ecuatoriana. Describe qué hace el sistema, quiénes lo usan y con qué restricciones funciona. Sigue la estructura recomendada por la norma IEEE 830 y su sucesora ISO/IEC/IEEE 29148.'),
    p('Está dirigido al ingeniero responsable de TICs, a los técnicos que mantendrán el sistema y a la Universidad de las Fuerzas Armadas ESPE como evidencia de las prácticas preprofesionales.'),
    h2('1.2 Alcance'),
    p('HelpDesk TI es una aplicación de escritorio para Windows que reemplaza el registro manual de las solicitudes de soporte técnico. Permite:'),
    vineta('Registrar solicitudes (tickets) del personal, con número automático por año y hoja de trabajo imprimible.'),
    vineta('Atender los tickets con estados, plazos, avisos en tiempo real y devolución de equipos.'),
    vineta('Consultar, modificar y dar de baja tickets, y obtener reportes e informes en Excel y PDF.'),
    vineta('Llevar el inventario de equipos informáticos, sus responsables, movimientos y componentes.'),
    vineta('Administrar el escalafón del personal, las cuentas, los respaldos, las conexiones y las actualizaciones del programa.'),
    p('El sistema no gestiona compras, garantías ni proveedores, y no reemplaza a los sistemas institucionales de personal.'),
    h2('1.3 Definiciones y abreviaturas'),
    ...tabla(['Término', 'Significado'], [
      ['Ticket u orden de trabajo', 'Solicitud de soporte registrada en el sistema, con número del tipo 015/2026.'],
      ['Escalafón', 'Listado del personal con cédula, grado, nombres, reparto y directoría.'],
      ['Solicitante', 'Persona que pide soporte. Puede registrar su propia solicitud desde el portal de usuario.'],
      ['Técnico', 'Personal de TICs que atiende los tickets.'],
      ['Administrador', 'Responsable de TICs con acceso a todas las opciones.'],
      ['Equipo principal o servidor', 'PC que tiene la base de datos PostgreSQL y atiende a las demás.'],
      ['PC cliente', 'Cualquier PC con HelpDesk instalado que se conecta al servidor.'],
      ['Migración', 'Archivo SQL numerado que crea o cambia tablas y funciones de la base.'],
      ['SRS', 'Software Requirements Specification, especificación de requisitos de software.'],
      ['TLS', 'Protocolo de cifrado de las conexiones de red.']
    ], [2600, 6426]),
    h2('1.4 Referencias'),
    vineta('IEEE Std 830-1998, Recommended Practice for Software Requirements Specifications.'),
    vineta('ISO/IEC/IEEE 29148:2018, Requirements engineering.'),
    vineta('Ley Orgánica de Protección de Datos Personales del Ecuador (LOPDP).'),
    vineta('Manual de usuario y Manual técnico de HelpDesk TI.'),

    h1('2. Descripción general'),
    h2('2.1 Perspectiva del producto'),
    p('Es un sistema nuevo y autónomo que funciona en la red interna. Todas las PCs usan el mismo programa de escritorio y se conectan a una base de datos PostgreSQL central ubicada en el equipo principal. No depende de Internet.'),
    ...tabla(['Componente', 'Descripción'], [
      ['Programa de escritorio', 'Electron con React y TypeScript. Es el mismo instalador para usuarios, técnicos y administradores.'],
      ['Base de datos', 'PostgreSQL 18 en el equipo principal. La lógica de negocio está en funciones SQL; la aplicación usa una cuenta limitada.'],
      ['Conexión', 'Red local cifrada con TLS. Las PCs nuevas encuentran el servidor solas y se preparan al ingresar con su cuenta.'],
      ['Documentos', 'Hojas de trabajo, actas, reportes e informes en PDF y Excel, con los logos guardados en la base.']
    ], [2600, 6426]),
    h2('2.2 Funciones principales'),
    vineta('Ingreso de tickets: Altas, Atención técnica, Modificación, Consulta y Bajas.'),
    vineta('Consulta de incidencias: equipos por devolver, incidencias del mes, esperando pieza y tickets anulados.'),
    vineta('Reportes: reporte personalizado, informe del mes, informe del trimestre e informe técnico.'),
    vineta('Control de equipos: panel, consulta, equipos sin responsable, carga de inventario y reporte de equipos.'),
    vineta('Actualizar la base: escalafón, usuarios y claves, conexiones, backup y restauración, y actualizaciones del programa.'),
    vineta('Ayuda: problemas comunes y registro de errores.'),
    vineta('Portal de usuario: el solicitante registra su orden de trabajo con su cédula y clave.'),
    h2('2.3 Usuarios del sistema'),
    ...tabla(['Rol', 'Descripción', 'Acceso'], [
      ['Usuario (solicitante)', 'Personal de la institución, sin conocimientos técnicos.', 'Portal de usuario: registrar su orden de trabajo.'],
      ['Técnico', 'Personal de TICs que atiende el soporte.', 'Ingreso de tickets, panel de equipos y ayuda.'],
      ['Administrador', 'Responsable de TICs.', 'Todas las opciones, incluidas las de administración, reportes e inventario.']
    ], [1900, 3400, 3726]),
    h2('2.4 Restricciones'),
    vineta('Funciona en Windows de 64 bits y en la red interna de la institución.'),
    vineta('Requiere PostgreSQL 18 en el equipo principal y HelpDesk abierto en él para la conexión automática de PCs nuevas.'),
    vineta('Los datos personales se tratan según la LOPDP: solo los necesarios y con plazos de conservación configurables.'),
    vineta('Los respaldos y archivos de configuración se guardan fuera del programa y no se distribuyen con él.'),
    h2('2.5 Suposiciones y dependencias'),
    vineta('La red permite la comunicación entre las PCs y el servidor en los puertos 5432, 5443 y 5444.'),
    vineta('TICs entrega el escalafón actualizado en Excel para cargarlo en el sistema.'),
    vineta('Existe una persona de TICs responsable de los respaldos y de las cuentas de administrador.'),

    h1('3. Requisitos específicos'),
    h2('3.1 Requisitos funcionales'),
    h3('Ingreso y cuentas'),
    ...rf([
      ['RF-01', 'El sistema permitirá ingresar con tres roles: Usuario (cédula y clave), Técnico (nombre y clave) y Administrador (usuario y clave).', 'Alta'],
      ['RF-02', 'Las cuentas nuevas o restablecidas tendrán una clave temporal que se debe cambiar en el primer ingreso.', 'Alta'],
      ['RF-03', 'El administrador podrá crear, activar, desactivar, desbloquear y restablecer la clave de técnicos, administradores y usuarios, y habilitar usuarios por directoría.', 'Alta'],
      ['RF-04', 'El sistema registrará los ingresos a la aplicación y los conservará el tiempo configurado.', 'Media'],
      ['RF-05', 'Una PC nueva encontrará el servidor en la red local y quedará preparada cuando la persona ingrese con su cuenta, sin escribir direcciones ni claves de conexión.', 'Alta']
    ]),
    h3('Tickets'),
    ...rf([
      ['RF-06', 'En Altas se registrará un ticket buscando a la persona por cédula en el escalafón, con categoría, descripción del problema y equipo relacionado (su equipo, otro equipo, equipo nuevo o ninguno).', 'Alta'],
      ['RF-07', 'Cada ticket recibirá un número automático y consecutivo por año (por ejemplo 015/2026). Los números reservados y no usados quedarán registrados.', 'Alta'],
      ['RF-08', 'El sistema imprimirá la hoja de trabajo del ticket con los logos institucionales y los espacios de firma.', 'Alta'],
      ['RF-09', 'En Atención técnica el técnico podrá atender, poner en espera, solucionar, anular y devolver el equipo, según las transiciones permitidas entre estados.', 'Alta'],
      ['RF-10', 'Los estados serán: ESPERANDO ATENCIÓN, SIENDO ATENDIDO, EN ESPERA, ARCHIVADO, SOLUCIONADO, ANULADO y NO SOLUCIONADO. Los tres últimos son finales.', 'Alta'],
      ['RF-11', 'El sistema avisará en tiempo real a todas las PCs cuando se registre o cambie un ticket.', 'Media'],
      ['RF-12', 'Los plazos de atención, de espera y de repuesto serán configurables; al vencer, el ticket se archivará solo y se avisará el equipo por devolver.', 'Alta'],
      ['RF-13', 'Un ticket archivado se podrá reabrir durante el plazo configurado; después se cerrará como NO SOLUCIONADO.', 'Media'],
      ['RF-14', 'En Modificación se podrá corregir la orden, el trabajo realizado, la categoría y el equipo, y reactivar una orden.', 'Media'],
      ['RF-15', 'En Consulta se buscarán tickets por número, cédula, fechas, estado y categoría, y se verá su historial.', 'Alta'],
      ['RF-16', 'En Bajas el administrador podrá dar de baja un ticket con motivo e imprimir el acta.', 'Media']
    ]),
    h3('Reportes'),
    ...rf([
      ['RF-17', 'El sistema generará un reporte personalizado por fechas, estado, categoría, técnico y reparto, con exportación a Excel y PDF.', 'Alta'],
      ['RF-18', 'El sistema generará el informe del mes y del trimestre con gráficos y tablas.', 'Media'],
      ['RF-19', 'El sistema generará el informe técnico del equipo con número automático, en el formato institucional de TICs.', 'Media']
    ]),
    h3('Control de equipos'),
    ...rf([
      ['RF-20', 'El sistema llevará el inventario de equipos por reparto: código del bien, serie, MAC, IP, nombre, tipo, propiedad, procesador, memoria, almacenamiento y sistema operativo.', 'Alta'],
      ['RF-21', 'Se cargará el inventario desde Excel con columnas configurables, revisión previa y sin borrar datos que el archivo no trae.', 'Alta'],
      ['RF-22', 'Cada equipo tendrá un responsable vinculado por cédula, su directoría y el historial de movimientos y tickets.', 'Alta'],
      ['RF-23', 'El panel de equipos mostrará la composición del parque informático y permitirá ver la ficha de cada equipo.', 'Media'],
      ['RF-24', 'El reporte de equipos permitirá elegir columnas y exportar a Excel y PDF.', 'Media']
    ]),
    h3('Administración'),
    ...rf([
      ['RF-25', 'El administrador actualizará el escalafón desde un Excel, con resumen previo y confirmación si llegan menos personas de lo esperado.', 'Alta'],
      ['RF-26', 'El sistema hará respaldos automáticos de la base y permitirá respaldar a un USB y restaurar desde un asistente.', 'Alta'],
      ['RF-27', 'El panel de conexiones mostrará las PCs con contacto reciente, cuál es el servidor y permitirá activar la conexión automática.', 'Media'],
      ['RF-28', 'Las versiones nuevas del programa se publicarán en la base con firma de TICs y las PCs se actualizarán desde allí.', 'Media'],
      ['RF-29', 'Cada PC guardará un registro de errores sin datos personales, visible para el administrador.', 'Baja']
    ]),
    h2('3.2 Requisitos no funcionales'),
    ...tabla(['Código', 'Tipo', 'Requisito'], [
      ['RNF-01', 'Seguridad', 'Las claves de las cuentas se guardan cifradas con un algoritmo de derivación; nunca en texto plano.'],
      ['RNF-02', 'Seguridad', 'La aplicación se conecta a la base con una cuenta limitada que solo puede ejecutar las funciones permitidas.'],
      ['RNF-03', 'Seguridad', 'Las conexiones de red usan TLS 1.2 o superior y se verifica el certificado del servidor.'],
      ['RNF-04', 'Seguridad', 'Cada operación verifica el rol de la sesión en el proceso principal antes de ejecutarse.'],
      ['RNF-05', 'Privacidad', 'Los datos personales tienen plazos de conservación configurables y no aparecen en registros de errores.'],
      ['RNF-06', 'Usabilidad', 'El personal sin conocimientos técnicos debe poder abrir el programa y registrar su solicitud sin configurar nada.'],
      ['RNF-07', 'Usabilidad', 'La interfaz está en español, con un diseño sobrio y mensajes de error claros.'],
      ['RNF-08', 'Disponibilidad', 'Si se pierde la conexión, el programa avisa y se reconecta solo cuando el servidor vuelve.'],
      ['RNF-09', 'Integridad', 'Las reglas de estados y transiciones se validan en la base de datos, no solo en la pantalla.'],
      ['RNF-10', 'Mantenibilidad', 'Los cambios de la base se aplican con migraciones numeradas y probadas.'],
      ['RNF-11', 'Portabilidad', 'Un solo instalador para Windows de 64 bits, sin instalar PostgreSQL ni otras herramientas en las PCs cliente.'],
      ['RNF-12', 'Recuperación', 'Respaldos automáticos dos veces al día y copia semanal externa.']
    ], [1100, 1500, 6426]),
    h2('3.3 Interfaces externas'),
    vineta('**Interfaz de usuario:** ventana de escritorio con menú lateral por secciones y pantallas en Ant Design.'),
    vineta('**Interfaz con archivos:** lectura de Excel (escalafón e inventario) y generación de Excel y PDF.'),
    vineta('**Interfaz de red:** PostgreSQL en TCP 5432; ingreso inicial cifrado en TCP 5443; descubrimiento en UDP 5444.'),
    vineta('**Impresión:** hojas de trabajo, actas e informes en tamaño A4.'),

    h1('4. Modelo de datos'),
    p('La base tiene 38 tablas y 147 funciones. Las principales son:'),
    ...tabla(['Grupo', 'Tablas'], [
      ['Tickets', 'tickets, ticket_historial, ticket_reservas, numeracion_anual, estados, transiciones, categorias'],
      ['Personal', 'personal, personal_historial, grados, repartos, directorias, secciones, subsecciones, cargas_escalafon'],
      ['Cuentas', 'tecnicos, administradores, usuarios_solicitantes, ingresos'],
      ['Equipos', 'equipos, equipos_historial, equipos_movimientos, ubicaciones, formatos_inventario, cargas_inventario'],
      ['Informes', 'informes_tecnicos, numeracion_informes, imagenes'],
      ['Sistema', 'configuracion, migraciones, versiones_app, presencia_clientes, cierres_anio']
    ], [1900, 7126]),
    h2('4.1 Ciclo de vida del ticket'),
    ...tabla(['Desde', 'Puede pasar a'], [
      ['ESPERANDO ATENCIÓN', 'SIENDO ATENDIDO, SOLUCIONADO, ANULADO, ARCHIVADO, NO SOLUCIONADO'],
      ['SIENDO ATENDIDO', 'EN ESPERA, SOLUCIONADO, ANULADO, ARCHIVADO, NO SOLUCIONADO'],
      ['EN ESPERA', 'SIENDO ATENDIDO, ARCHIVADO, NO SOLUCIONADO'],
      ['ARCHIVADO', 'SIENDO ATENDIDO (reabrir), NO SOLUCIONADO'],
      ['SOLUCIONADO', 'SIENDO ATENDIDO (reactivar)']
    ], [2600, 6426]),
    h2('4.2 Parámetros configurables'),
    ...tabla(['Parámetro', 'Valor inicial', 'Uso'], [
      ['dias_atencion', '7', 'Días para atender un ticket sin equipo en TICs antes de marcarlo atrasado.'],
      ['dias_espera', '7', 'Días desde que TICs recibe el equipo para solucionarlo; después se archiva.'],
      ['dias_repuesto', '30', 'Días en EN ESPERA por un repuesto antes de archivar.'],
      ['meses_archivado', '3', 'Meses en que un archivado se puede reabrir.'],
      ['meses_registro_ingresos', '12', 'Meses que se guarda el registro de ingresos.'],
      ['meses_detalle_escalafon', '24', 'Meses que se guarda el detalle de cada carga del escalafón.'],
      ['minimo_escalafon_pct', '80', 'Porcentaje mínimo del personal en un escalafón nuevo antes de pedir confirmación.']
    ], [2700, 1300, 5026]),

    h1('5. Casos de uso principales'),
    ...tabla(['Caso de uso', 'Actor', 'Flujo básico'], [
      ['CU-01 Registrar solicitud', 'Usuario', 'Ingresa con cédula y clave, describe el problema, elige el equipo y envía la orden. Recibe el número.'],
      ['CU-02 Registrar ticket en TICs', 'Técnico', 'En Altas busca la cédula, completa categoría, descripción y equipo, confirma e imprime la hoja.'],
      ['CU-03 Atender ticket', 'Técnico', 'En Atención toma el ticket, lo pone en espera si falta una pieza y lo soluciona o devuelve el equipo.'],
      ['CU-04 Consultar ticket', 'Técnico', 'En Consulta busca por número o cédula y revisa el historial.'],
      ['CU-05 Obtener reporte', 'Administrador', 'Elige el periodo y los filtros y descarga el Excel o el PDF.'],
      ['CU-06 Cargar inventario', 'Administrador', 'Elige el Excel, ajusta las columnas, revisa la vista previa y aplica.'],
      ['CU-07 Actualizar escalafón', 'Administrador', 'Carga el Excel nuevo, revisa el resumen y confirma.'],
      ['CU-08 Preparar una PC nueva', 'Cualquier rol', 'Abre HelpDesk, espera "Conexión encontrada" e ingresa con su cuenta.'],
      ['CU-09 Respaldar y restaurar', 'Administrador', 'Hace un backup externo a USB o restaura el último respaldo con el asistente.']
    ], [2500, 1500, 5026]),

    h1('6. Mejoras futuras'),
    vineta('Actualizar Electron a una versión más reciente y revisar sus avisos de seguridad.'),
    vineta('Registrar proveedores y garantías de los equipos.'),
    vineta('Traspasos de equipos entre responsables y lista de equipos disponibles.'),
    vineta('Trasladar las operaciones a una API central para no compartir la cuenta limitada de la base con los clientes.')
  ])
