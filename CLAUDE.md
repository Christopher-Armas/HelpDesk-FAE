# HelpDesk TI — instrucciones para Claude

- Responder siempre en español.
- **Al iniciar cada sesión:** leer `BITACORA.md` y `CRONOGRAMA.md` para saber en qué punto está el proyecto y qué falta.
- **Al terminar cualquier cambio:** actualizar `BITACORA.md`.
  - Agregar una entrada nueva arriba en "Historial", con fecha absoluta y lo que se hizo.
  - Ajustar "Estado actual" y "Pendientes": marcar `[x]` lo hecho y agregar lo nuevo.
- No escribir en la bitácora ni en el repo datos personales del escalafón (cédulas, teléfonos o nombres). Solo conteos, rutas y decisiones.
- `config.json` (contraseña de PostgreSQL) y `HelpDesk.backup` nunca se suben a git.
- Verificación: `npm run typecheck` y `npm run lint`.
