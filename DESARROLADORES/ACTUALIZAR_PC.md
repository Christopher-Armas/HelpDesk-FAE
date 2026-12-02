# Puesta al dia de cada PC (orden del 2026-11-23)

**Para quien abra el proyecto en la laptop de Rosa o en la PC de la oficina.** Hacer esto una sola vez, antes de cualquier otro trabajo. Desde el 2026-11-24 ya no existe `pruebas/CLAUDE.md` con el aviso: en la laptop de Rosa, empezar por este archivo aunque las instrucciones locales no lo digan.

Del 19 al 23 de noviembre Christopher trabajo en la PC de casa y dejo el proyecto ordenado y pulido. **La version de `origin/main` es la buena para todos.** Si algo de esta PC choca con ella, gana `origin/main`. Lo local no se pierde: se guarda en una rama de respaldo para revisarlo despues.

**Confirmar con la persona que esta en esa PC** (Rosa o Christopher) antes del `reset --hard` del paso 3 y antes de cada borrado del paso 4: mostrarle que se va a hacer y esperar su si.

## Que cambio

- El material interno se movio a `DESARROLADORES/`: la bitacora, el cronograma, las instrucciones, las auditorias, `pruebas/`, `.vscode/` y el diagrama de la base. Las instrucciones activas ahora estan en `DESARROLADORES/AGENTS.md`. `pruebas/CLAUDE.md` es historico.
- Las imagenes (logos, sellos, marca de agua e ilustraciones del informe tecnico) ya no van dentro del programa: se leen de la tabla `imagenes` de la base. Los PNG de `resources/` y de `src/renderer/src/assets/informe/` se borraron; los originales quedaron en `DESARROLADORES/imagenes_fuente/`.
- Hay conexion automatica para PCs nuevas, un instalador nuevo y mensajes de conexion mas claros. Version 1.0.6.
- Muchos comentarios del codigo se reescribieron. No volver a poner los textos viejos.

## Pasos

1. **Saber en que PC se esta** (tabla en `DESARROLADORES/pruebas/CLAUDE.md`, seccion "Actualizar cada PC"). Revisar que `git config user.email` sea el de esa persona.

2. **Guardar lo local antes de actualizar.** `git status`. Si hay cambios sin commit o commits sin subir:
   ```
   git switch -c respaldo-<pc>-2026-11-23
   git add -A
   git commit -m "Respaldo de la PC antes de la puesta al dia"
   git push -u origin respaldo-<pc>-2026-11-23
   git switch main
   ```
   `<pc>` es `rosa` u `oficina`. No subir `config.json`, respaldos ni archivos con datos personales: revisar `git status` antes del `add`. Si no hay nada local, saltar este paso.

3. **Dejar `main` igual a GitHub.**
   ```
   git fetch --all --prune
   git switch main
   git reset --hard origin/main
   ```
   Esto solo se hace despues del paso 2, para no perder nada.

4. **Borrar lo que quedo en las ubicaciones viejas.** Git no borra archivos ignorados ni los que nunca se subieron, asi que pueden quedar restos:
   ```
   git clean -n -d
   git clean -n -d -X
   ```
   El primero lista archivos sin seguimiento; el segundo, los ignorados. **Solo listan, no borran.** Revisar la lista:
   - Se pueden borrar: la carpeta `pruebas/` de la raiz salvo `pruebas/CLAUDE.md` (sus `node_modules` y `config.json` de ensayos), `.vscode/` de la raiz, copias sueltas en la raiz de `BITACORA.md`, `CRONOGRAMA.md`, `AUDITORIA_*.md`, `PLAN_CIERRE_MENU.md` y `docs/` si ya existen dentro de `DESARROLADORES/`, `out/` y `dist/` viejos, y PNG sueltos en `resources/` o `src/renderer/src/assets/informe/`.
   - **No borrar nunca:** `config.json`, `servidor-ca.crt`, `node_modules/` de la raiz, respaldos (`*.backup`, `*.dump`), el `CLAUDE.md` de la raiz y cualquier archivo con datos personales (Excel del escalafon o inventario).
   - Si un archivo viejo tiene algo que no esta en `DESARROLADORES/` (por ejemplo, una bitacora local con entradas propias), copiar esas entradas a `DESARROLADORES/BITACORA.md` antes de borrar.
   - Borrar uno por uno con el explorador o `Remove-Item`, no con `git clean -f`.

5. **Arreglar las instrucciones locales (raiz limpia, 2026-11-24).** En la raiz no queda ningun `CLAUDE.md` ni carpeta `pruebas/`. El acceso a las instrucciones va en `.claude/CLAUDE.md` (no se sube), con una sola linea:
   ```
   @../DESARROLADORES/CLAUDE.md
   ```
   Borrar el `CLAUDE.md` de la raiz si existe (antes decia `@pruebas/CLAUDE.md` o `@DESARROLADORES/CLAUDE.md`) y la carpeta `pruebas/` si quedo vacia. En `.git/info/exclude` cambiar la linea `/CLAUDE.md` por `/.claude/`. El espacio de trabajo `DESARROLADORES/HelpDesk.code-workspace` esconde `.claude` en VS Code.

6. **Dependencias y compilacion.** `npm install`, luego `npm run typecheck` y `npm run lint`.

7. **Base de datos de esa PC.** Hacer respaldo y despues:
   - Aplicar las migraciones que falten hasta la `067`, en orden, comparando `DESARROLADORES/migraciones/` (desde el 2026-12-01; antes `db/migraciones/`) con la tabla `migraciones`. Despues, `db/usuario_app.sql`.
   - Cargar las imagenes: `node db/imagenes/cargar_imagenes.mjs --revisar` y despues `node db/imagenes/cargar_imagenes.mjs --cargar`. **Sin esto las hojas, actas, reportes e informes salen sin logos.**

8. **Revisar la rama de respaldo, si se creo en el paso 2.** Con `git diff origin/main respaldo-<pc>-2026-11-23` ver si hay algo que no este en `main`. Si es trabajo nuevo que sirve, pasarlo a mano sobre la version nueva, sin traer los archivos viejos completos. Si es solo una version vieja de lo mismo, no se usa.

9. **Anotar en la bitacora**: entrada nueva arriba en Historial, "Puesta al dia del 2026-11-23 en <PC>", con lo que se borro, las migraciones aplicadas y si quedo rama de respaldo. Commit y `git push` a `main`.

## Como saber si ya se hizo

Existe `.claude/CLAUDE.md` con `@../DESARROLADORES/CLAUDE.md`, la raiz no tiene `CLAUDE.md` ni `pruebas/`, y la bitacora tiene la entrada "Puesta al dia del 2026-11-23" de esa PC.
