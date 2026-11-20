# Plan de cierre del menu HelpDesk

Fecha: 2026-11-01. PC de casa (Cris).

## Base de trabajo

Christopher confirma que ha probado el funcionamiento existente durante semanas. Se toma como base funcional; no se inicia otra ronda general de pruebas. La revision de cierre se limita a faltantes y a comprobar las partes afectadas al implementarlos.

Se conservan las tres secciones actuales, su orden, permisos, diseno, pantallas y reglas de tickets. El menu inicial del ingeniero orienta la cobertura; no sustituye las decisiones posteriores. Las interpretaciones siguientes son propuestas operativas para completar el alcance, no declaraciones de requisitos confirmados por el ingeniero.

## Cobertura y faltantes

| Pedido | Lo existente | Trabajo necesario |
|---|---|---|
| Ingreso y egreso de personal | Actualizar escalafon compara el Excel, muestra nuevos y bajas, conserva historia y bloquea solicitantes no vigentes | Conservar la pantalla. No crear altas/bajas manuales paralelas |
| Reindexo o actualizacion de base | Actualizar escalafon con vista previa, aplicacion e historial | Usar esa funcion. No exponer reindexacion tecnica como una accion rutinaria |
| Altas, Consulta, Modificacion y Bajas | Pantallas e IPC conectados | Conservar su alcance actual |
| Atencion | Bandeja, estados, devolucion y reapertura | Mantenerla aunque el esquema inicial no la mencione |
| Reporte | Reportes personalizados con filtros y Excel/PDF, solo administrador | Reutilizar para las vistas mensual y trimestral |
| Devolucion de equipos: una semana | Atencion tiene Equipos por devolver y campana; la base archiva vencidos con equipo en TICs | Agregar acceso directo desde Consulta de incidencias a la bandeja existente filtrada, sin duplicar acciones |
| Incidencia de equipos: un mes | Reportes ya permite seleccionar fechas y estado | Propuesta: acceso Incidencias del mes con filtro inicial del mes actual y rango editable |
| Reporte de equipos: tres meses | Reportes permite rangos, resumen y exportacion | Propuesta: acceso Reporte trimestral con trimestre calendario actual y rango editable |
| Incidencia de tickets eliminados | Bajas contiene lista de ANULADO con motivo | Agregar acceso de consulta de anulados sin convertirlo en otra pantalla de anular |

## Definicion de las consultas a completar

### Devolucion de equipos

- Mostrar ARCHIVADO con equipo_recibido_en no nulo y equipo_devuelto_en nulo, igual que la bandeja y la campana actuales.
- La semana significa el plazo configurado de permanencia del equipo sin solucion. No es un filtro de tickets creados en los ultimos siete dias ni un nuevo plazo de retiro.
- El plazo empieza al recibir el equipo, puede hacerlo desde Altas; cubre PENDIENTE, EN PROCESO y EN ESPERA segun la migracion 006 y posteriores.
- Sin equipo recibido no aplicar vencimiento. No anular por antiguedad.
- Reutilizar Atencion y su pestana Equipos por devolver. El acceso nuevo sera de administrador porque pertenece a Consulta de incidencias; el tecnico conserva el acceso actual desde Atencion.

### Incidencias del mes

- Interpretacion propuesta: tickets registrados en el mes calendario actual, desde el dia 1 incluido hasta el primer dia del mes siguiente excluido.
- Reutilizar los filtros de fecha de registro, estado, categoria y tecnico de Reportes. No confundir fecha de registro con fecha de solucion o devolucion.
- Incluir todos los estados inicialmente; mantener identificados los anulados. No filtrar solo equipos con codigo: existen servicios de red y cableado sin equipo concreto.
- Conservar resumen por estado y exportaciones actuales. Sin datos, mostrar lista vacia y total cero.
- Mostrar el periodo usado, permitir cambiarlo y no modificar estados al cumplir un mes.

### Reporte trimestral

- Interpretacion propuesta: trimestre calendario actual: enero-marzo, abril-junio, julio-septiembre u octubre-diciembre. No equivale a los ultimos 90 dias.
- Reutilizar Reportes con fechas precargadas y editables, mismos filtros, resumen y exportaciones.
- El titulo y los archivos deben indicar las fechas efectivas; no decir trimestre si el usuario escoge otro rango.
- Mantener la misma base temporal que el reporte mensual: fecha de registro. No introducir indicadores de tiempo de solucion sin definir y obtener sus datos correctamente.
- No cambiar archivo, espera, solucion o anulacion por cumplir tres meses.

### Tickets anulados

- Consulta de tickets ANULADO, con motivo y acceso a la orden; sin borrado fisico.
- Reutilizar ticketsAnulados y los componentes actuales de Bajas/OrdenConsulta.
- El acceso de Consulta de incidencias no debe mostrar formulario ni boton para dar nuevas bajas. La operacion sigue en Bajas.
- No confundir ticket anulado, ticket archivado y equipo dado de baja del inventario.
- Si se agrega filtro temporal, indicar su fecha de referencia. La consulta actual ordena por fecha de registro; no llamarla fecha de anulacion sin obtener ese evento del historial.

## Menu objetivo conservando la estructura actual

1. Ingreso de tickets: Altas, Atencion de incidencias, Modificacion, Consulta, Bajas.
2. Consulta de incidencias (administrador): Equipos por devolver, Incidencias del mes, Reporte trimestral, Tickets anulados y Reportes personalizados.
3. Actualizar la base (administrador): Actualizar escalafon.

Los accesos especializados reutilizan pantallas y consultas existentes. Reportes personalizados conserva el uso libre de fechas. No se duplica Reportes en Ingreso de tickets ni se separa el historial de escalafon de su pantalla actual.

## Cascada de tareas

- [x] T1. Registrar cobertura, faltantes e interpretaciones propuestas con base en el codigo, la bitacora y el historial.
- [x] T2a. Christopher aprueba el 2026-11-01 consultar incidencias registradas durante el mes, con mes actual inicial y fechas editables.
- [x] T2b. Christopher acepta la propuesta de trimestre calendario actual con fechas editables (2026-11-01).
- [x] T3a. Acceso a Equipos por devolver implementado el 2026-11-01: reutiliza Atencion con su pestana inicial de devoluciones y ruta protegida para administrador.
- [x] T3b. Acceso Tickets anulados implementado el 2026-11-01: reutiliza la lista y orden de Bajas en modo solo consulta, con ruta de administrador y sin formulario de anulacion.
- [x] T4a. Implementada Incidencias del mes reutilizando Reportes. Pendiente revision visual.
- [x] T4b. Implementado Reporte trimestral reutilizando Reportes, con atajos Este trimestre y Trimestre anterior. Pendiente revision visual.
- [ ] T5. Integrar accesos en Consulta de incidencias y comprobar apertura correcta de su seccion, navegacion y permisos. Mantener Altas y su ticket en curso al navegar.
- [ ] T6. Comprobar solo los cambios: periodos y limites de fechas, filtros, listas vacias, exportaciones y roles. Ejecutar tipos y lint; pruebas focalizadas para logica nueva cuando corresponda.
- [ ] T7. Actualizar estado y pendientes de BITACORA sin borrar el historial. Preparar commit revisable.

## Fuera de este cierre

Inventario/control de bienes, bodega, FirmaEC, correo, login individual y panel de administracion mantienen su alcance pendiente o futuro. No agregarlos para llenar el menu. Los instaladores, servidor y respaldos forman otra etapa de entrega.

## Resultado de esta tarea

La primera tarea fue documentar el alcance. Las tareas marcadas posteriormente como implementadas tienen cambios en el renderer y verificaciones registradas en BITACORA.md. No se modifican las reglas de negocio ni la base.
