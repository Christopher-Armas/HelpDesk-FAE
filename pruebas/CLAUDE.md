# HelpDesk TI - instrucciones para Claude

- Responder siempre en español.
- **Al iniciar cada sesión:** leer `BITACORA.md` y `CRONOGRAMA.md` para saber en qué punto está el proyecto y qué falta.
- **Al iniciar, revisar en qué PC se está y si está al día** (ver "Actualizar cada PC" abajo). Primero hacer `git fetch --prune`.
- **Regla principal: sincronizar antes de trabajar, en cualquier PC (casa, oficina o laptop de Rosa)** (pedido de Christopher, 2026-11-10). Nadie trabaja sobre una copia vieja:
  1. `git fetch --all --prune` y `git status -sb`. Si `main` está atrás, actualizar (`git pull --ff-only`; si hay cambios locales sin subir, primero commit en una rama o `git stash`).
  2. Revisar qué trajeron los demás: `git log --oneline HEAD..origin/main` y leer sus entradas nuevas en la bitácora.
  3. Por si alguien dejó una rama aparte (desde el 2026-11-11 se trabaja solo en `main`), revisarla con `git cherry -v origin/main origin/<rama>`: las líneas con `+` son trabajo que todavía no está en `main`. Ver qué hace cada commit, probarlo y unirlo a `main` si sirve (resolviendo choques), o anotar en la bitácora por qué no se une. Algunos ya se decidió no unirlos: ver la bitácora antes (por ejemplo `85f1eae` de `rosa-hoja-orden-trabajo`, decisión del 2026-11-09).
  4. Migraciones nuevas: comparar `db/migraciones/` con la tabla `migraciones` de la base de esa PC y aplicar las que falten, en orden, con un respaldo antes, y después `usuario_app.sql`.
  5. **Números de migración:** antes de crear una migración, hacer el paso 1 y usar el número siguiente al más alto de `origin/main` y de las ramas abiertas. Si al unir dos PCs usaron el mismo número, la que todavía no se subió pasa al siguiente (su archivo, su `INSERT INTO migraciones`, la prueba de versiones y la bitácora) y en la base de esa PC se cambia el nombre en la tabla `migraciones`. Así se hizo el 2026-11-10: las de casa pasaron de 034, 035 y 036 a 035, 036 y 037 porque la oficina ya tenía la 034.
  6. Al terminar, subir (o dejar en una rama) para que las otras PCs no queden atrás.

## Actualizar cada PC
Saber en qué PC se está:
| PC | Cómo se reconoce |
|---|---|
| Laptop de Rosa | Proyecto en `C:\HelpDesk-FAE\...`, o `git config user.name` es `RositaQuito`, o el usuario es Rosa |
| PC de casa de Christopher | Proyecto en `C:\Proyectos\HelpDesk-FAE` (desde el 2026-11-07; antes `C:\Users\Administrator\Proyectos\HelpDesk-FAE` y `D:\HelpDesk_TI\HelpDesk_TI`). Se abre con `Abrir HelpDesk.bat` o el acceso directo del Escritorio |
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
3. **Desde el 2026-11-11 hay una sola rama: `main`** (pedido de Christopher). Ya no se crean ramas aparte: todos trabajan en `main`. Antes de empezar, `git pull`; al terminar cada cambio, commit y `git push`. Si al subir GitHub dice que hay cambios nuevos, `git pull` (une lo de los demás), probar (`npm run typecheck`, `npm test`, `npm run test:db`) y volver a subir. El trabajo viejo que no se unió quedó en la etiqueta `archivo/rosa-hoja-orden-trabajo`.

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
