# Desarrollo interno

Esta carpeta pertenece a Christopher y Rosa. No forma parte de la entrega.
La aplicacion debe compilar, instalarse y funcionar aunque esta carpeta no exista.

## Al comenzar

1. Trabajar desde la raiz del repositorio, la carpeta superior a esta.
   Buscar en la bitacora la entrada "Puesta al dia del 2026-11-23" de esta PC; si no esta, seguir primero `ACTUALIZAR_PC.md`.
2. Leer `DESARROLADORES/HANDOFF.md`: estado, decisiones vigentes y pendientes.
   No leer `BITACORA.md` entera (mas de 700 KB): buscar por tema o fecha y abrir solo esas lineas.
   Si hay entradas del Historial posteriores a la fecha de `HANDOFF.md`, leerlas tambien.
   `CRONOGRAMA.md` solo si la tarea trata de fechas o entregas.
3. Hacer `git fetch --all --prune` y revisar el estado antes de editar.
4. Conservar cambios existentes. No ejecutar reset destructivo ni publicar sin autorizacion.

## Durante el trabajo

- Responder en espanol.
- Guardar aqui las instrucciones de Claude/Codex, planes, auditorias y ensayos locales.
- No mencionar asistentes ni proveedores en codigo, comentarios o documentacion de entrega.
- Comentarios del codigo: explicar el funcionamiento y escribir sin tildes.
- Conservar tildes de textos visibles y datos; no cambiar literales al limpiar comentarios.
- No cambiar credenciales, datos reales, migraciones aplicadas ni Windows sin autorizacion.
- No agregar ni ejecutar pruebas sin pedido; se pueden compilar y revisar tipos y lint.
- Commits simples en espanol, sin prefijos ni coautores. No hacer push sin permiso.

## Al terminar

1. Agregar una entrada breve en `DESARROLADORES/BITACORA.md`, arriba en Historial, y
   actualizar en `HANDOFF.md` lo que haya cambiado (maximo dos paginas).
2. Registrar decisiones duraderas en la memoria compartida indicada por el usuario.
3. Informar cambios, comprobaciones y limites reales.

Para generar el codigo fuente de entrega, consultar `DESARROLADORES/README.md`.
