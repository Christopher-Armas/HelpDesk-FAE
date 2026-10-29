# HelpDesk TI - instrucciones para Claude

- Responder siempre en español.
- **Al iniciar cada sesión:** leer `BITACORA.md` y `CRONOGRAMA.md` para saber en qué punto está el proyecto y qué falta.
- **Al iniciar, revisar en qué PC se está y si está al día** (ver "Actualizar cada PC" abajo). Primero hacer `git fetch --prune`.

## Actualizar cada PC
Saber en qué PC se está:
| PC | Cómo se reconoce |
|---|---|
| Laptop de Rosa | Proyecto en `C:\HelpDesk-FAE\...`, o `git config user.name` es `RositaQuito`, o el usuario es Rosa |
| PC de casa de Christopher | Proyecto en `C:\Users\Administrator\Proyectos\HelpDesk-FAE` (desde el 2026-10-28; antes `D:\HelpDesk_TI\HelpDesk_TI`) |
| PC de la oficina de Christopher | Proyecto en `D:\HelpDesk_TI`, usuario de Windows `CETEL` |

Correo de git correcto en cada PC (GitHub atribuye el commit por el correo):
| Quién | `user.name` | `user.email` |
|---|---|---|
| Christopher (casa y oficina) | `Christopher Armas` | `255790777+Christopher-Armas@users.noreply.github.com` |
| Rosa | `RositaQuito` | `169621552+RositaQuito@users.noreply.github.com` |

**Si es la laptop de Rosa**, antes de cualquier otra cosa:
1. Revisar `git config --global user.name` y `user.email`. Si no son los de la tabla, pedirle que los corrija:
   ```
   git config --global user.name "RositaQuito"
   git config --global user.email "169621552+RositaQuito@users.noreply.github.com"
   ```
2. Revisar si su rama está al día con `origin/main` (`git status -sb` después del fetch). El 2026-10-19 se reescribió el historial para corregir los autores, así que la primera vez `git pull` dará un error de "ramas divergentes". **No usar `git pull` esa vez.** Pedirle que actualice así:
   - `git status`: si tiene cambios sin subir, guardarlos primero (copiarlos aparte o `git stash`).
   - `git checkout main`
   - `git fetch --prune`
   - `git reset --hard origin/main`
3. Recordarle que trabaje en ramas nuevas que salgan de `main` y que no las una a `main` sin que Christopher las revise.

**Si es la PC de casa de Christopher**: lo mismo, con su correo de la tabla, y `git fetch --prune` + `git reset --hard origin/main` la primera vez después del 2026-10-19.

**Antes de cada commit**: confirmar que `git config user.email` sea el de la tabla. Si no, el commit sale a nombre de otra cuenta de GitHub.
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
