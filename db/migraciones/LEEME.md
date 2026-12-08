# Cambios para una base que ya existe

Una base nueva se crea con `db/base_completa.sql`, que ya incluye todo hasta la 075. Estos archivos
son solo para una base en uso que quedo en la 070.

1. Hacer un respaldo y comprobar que se puede restaurar.
2. Ver hasta donde esta la base: `SELECT version FROM migraciones ORDER BY version DESC LIMIT 3;`
3. Con HelpDesk cerrado, aplicar en orden solo las que falten, como `postgres`, en la PC servidor:

   ```powershell
   psql -U postgres -d HelpDesk -X -v ON_ERROR_STOP=1 -f db/migraciones/071_parque_por_reparto.sql
   psql -U postgres -d HelpDesk -X -v ON_ERROR_STOP=1 -f db/migraciones/072_control_de_pcs.sql
   psql -U postgres -d HelpDesk -X -v ON_ERROR_STOP=1 -f db/migraciones/073_eliminar_pc_de_la_lista.sql
   psql -U postgres -d HelpDesk -X -v ON_ERROR_STOP=1 -f db/migraciones/074_deshacer_carga.sql
   psql -U postgres -d HelpDesk -X -v ON_ERROR_STOP=1 -f db/migraciones/075_pases.sql
   psql -U postgres -d HelpDesk -X -v ON_ERROR_STOP=1 -f db/usuario_app.sql
   ```

4. Instalar la version nueva del programa en todas las PCs.

| Archivo | Que agrega |
|---|---|
| `071_parque_por_reparto` | Carga del parque informatico por reparto y eliminar tecnicos con registro. |
| `072_control_de_pcs` | Bloquear, permitir y cerrar la sesion de una PC desde Conexiones en red. |
| `073_eliminar_pc_de_la_lista` | Quitar de la lista las PCs que ya no se usan. |
| `074_deshacer_carga` | Deshacer una carga del parque informatico. |
| `075_pases` | Pases del personal a otro reparto y entrega de sus equipos. |

Un archivo aplicado no se modifica. El siguiente cambio es el `076`.
