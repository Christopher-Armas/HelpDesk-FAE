# HelpDesk TI - instrucciones para Claude

- Responder siempre en español.
- **Al iniciar cada sesión:** leer `BITACORA.md` y `CRONOGRAMA.md` para saber en qué punto está el proyecto y qué falta.
- **Al terminar cualquier cambio:** actualizar `BITACORA.md`.
  - Agregar una entrada nueva arriba en "Historial", con fecha absoluta y lo que se hizo.
  - Ajustar "Estado actual" y "Pendientes": marcar `[x]` lo hecho y agregar lo nuevo.
- No escribir en la bitácora ni en el repo datos personales del escalafón (cédulas, teléfonos o nombres). Solo conteos, rutas y decisiones.
- `config.json` (contraseña de PostgreSQL) y `HelpDesk.backup` nunca se suben a git.
- Verificación: `npm run typecheck` y `npm run lint`.
- No usar el guion largo ni el guion medio en el código, la app ni los documentos: siempre el guion corto (-).
- Los commits van solo a nombre del usuario: sin línea `Co-Authored-By`.
- Los mensajes de commit van en palabras simples, sin símbolos como `+`, `→`, `/`, `:` ni paréntesis. Ejemplo: "Proyecto inicial con Electron React y TypeScript".
- Lo de pruebas va en `pruebas/`, sin comentarios ni líneas en blanco, separado de `src/` y `db/`.
- Este archivo es temporal: se retira al final del proyecto, cuando se depure la carpeta `pruebas/`.

## Preparar en cada PC (no se sube)
- En la raíz del proyecto crear un `CLAUDE.md` con una sola línea: `@pruebas/CLAUDE.md`.
- Ocultarlo a git agregando la línea `/CLAUDE.md` en `.git/info/exclude`.
- Fuera de `pruebas/` no debe aparecer la palabra Claude en el código ni en los commits. La bitácora sí puede mencionarlo: es solo para el usuario y para Claude.
