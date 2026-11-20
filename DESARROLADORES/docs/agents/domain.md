# Domain Docs

Reglas de consumo de la documentación de dominio de este repo para las skills
de ingeniería.

## Antes de explorar, leer

- **`GLOSSARY.md`** en la raíz del repo.
- **`docs/adr/`**: leer los ADR que toquen la zona de trabajo.

Si no existen, **proceder en silencio**: no flaggear su ausencia ni sugerir
crearlos por adelantado. La skill `/domain-modeling` los crea perezosamente
cuando términos o decisiones se resuelven de verdad.

Fallback interno mientras `GLOSSARY.md` no exista: `BITACORA.md` y
`PLAN_CIERRE_MENU.md` son la fuente vigente del dominio (estados, normas,
interpretaciones aprobadas por Christopher).

## Estructura de archivos

Repo **single-context**:

```
/
├── GLOSSARY.md        (se creará perezosamente)
├── docs/adr/
└── src/
```

## Vocabulario obligatorio de tickets

Usar el vocabulario de la base y de `src/main/ipc/` sin variar:

- Estados: **PENDIENTE, EN PROCESO, EN ESPERA, SOLUCIONADO, ARCHIVADO, ANULADO**.
- SOLUCIONADO y ANULADO son finales; ARCHIVADO admite reapertura con el mismo número.
- Las transiciones y las fechas las imponen los triggers de PostgreSQL
  (`tickets_antes` / `tickets_despues`), no las pantallas.
- Escalafón: **personal / vigente / no vigente / origen / externo**; una sola
  tabla `personal` con `origen` y `vigente`.
- Plazo: los 7 días empiezan cuando el equipo se **recibe** en TICs
  (`equipo_recibido_en`); el **archivado automático** ocurre al vencer el plazo;
  sin equipo recibido no hay plazo ni archivado por antigüedad.
- No confundir: **ticket anulado** ≠ **ticket archivado** ≠ **equipo dado de
  baja del inventario**.

## Usar el vocabulario del glosario

Cuando la salida nombre un concepto de dominio (título de issue, propuesta de
refactor, hipótesis, nombre de test), usar el término tal como está definido.
Si el concepto no está en el glosario, es indicio de hueco de modelado:
apuntarlo para `/domain-modeling`.

## Flaggear conflictos con ADRs

Si la salida contradice un ADR existente, decirlo explícitamente en vez de
sobreescribirlo en silencio.
