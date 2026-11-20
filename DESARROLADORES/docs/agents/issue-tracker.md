# Issue tracker: GitHub

Los issues y especificaciones de este repo viven como GitHub issues en
`Christopher-Armas/HelpDesk-FAE` (privado). Se opera con el CLI `gh`, autenticado
como `Christopher-Armas`. Inferir el repo de `git remote -v` (gh lo hace solo
dentro del clon).

## Convenciones de este proyecto

- Los cuerpos de issues van **en español**.
- **Nunca escribir datos personales en un issue** (cédulas completas, teléfonos,
  nombres reales del escalafón). Referir a registros por número de ticket o ID.
  Esta regla replica la de `pruebas/CLAUDE.md`: sin datos personales en el repo.
- Los hallazgos de auditoría (`AUDITORIA_2026-11-02.md`) se convierten en issues
  citando archivo y línea (ej. `src/main/ipc/bajas.ts:10-15`), no pegando el
  archivo completo.
- Crear issues solo en este repo. Antes del primer `gh issue create` de una
  sesión, confirmar el destino con `gh repo view --json nameWithOwner`.

## Comandos (convenciones de la plantilla base)

- **Crear issue**: `gh issue create --title "..." --body "..."` (heredoc para
  cuerpos multilínea).
- **Leer**: `gh issue view <n> --json number,title,body,labels,comments`.
- **Listar abiertos**: `gh issue list --state open --json number,title,body,labels,comments`.
- **Sub-issue de un padre**: `gh issue create --parent <n> ...` o
  `gh issue edit <n> --add-sub-issue <m>` (gh 2.94+).
- **Bloqueos**: dependencias nativas: `gh issue edit <child> --add-blocked-by <n>`
  (en gh viejo: `gh api --method POST repos/<owner>/<repo>/issues/<child>/dependencies/blocked_by -F issue_id=<db-id>`,
  con el id numérico de `gh api repos/<owner>/<repo>/issues/<n> --jq .id`, no el `#número`).
  Queda desbloqueado cuando todos los blockers están cerrados.
- **Contar blockers abiertos**: `gh api repos/<owner>/<repo>/issues/<n> --jq .issue_dependencies_summary.blocked_by`.
- **Comentar**: `gh issue comment <n> --body "..."`.
- **Etiquetas**: `gh issue edit <n> --add-label "..."` / `--remove-label "..."`.
- **Cerrar**: comentar la explicación y luego `gh issue close <n>`.
- `#42` puede ser issue o PR (comparten numeración): resolver con
  `gh pr view 42` y volver a intentarlo como issue si falla.

## Pull requests como superficie de triage

**PRs como request-surface: no.** (Flaggero fijado; `/triage` lo lee.)

## Cuando una skill dice "publish to the issue tracker"

Crear un issue de GitHub.

## Cuando una skill dice "fetch the relevant ticket"

Leerlo como en **Leer** arriba.
