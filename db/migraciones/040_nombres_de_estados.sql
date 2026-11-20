-- Migracion 040: nombres mas claros para dos estados (pedido de Rosa, 2026-11-12).
-- - PENDIENTE pasa a llamarse ESPERANDO ATENCION.
-- - EN PROCESO pasa a llamarse SIENDO ATENDIDO.
-- Solo cambia el nombre que se muestra: el numero de cada estado (1 y 2) no cambia, y la base
-- decide todo por el numero. Como las pantallas, los reportes, los PDF y el historial leen el nombre
-- de esta tabla, el nombre nuevo sale en todas partes sin tocar los tickets.
-- Requiere 001 a 039. Ejecutar una sola vez, como postgres (con PGCLIENTENCODING=UTF8 en Windows),
-- y despues usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/040_nombres_de_estados.sql

BEGIN;

UPDATE estados SET nombre = 'ESPERANDO ATENCIÓN' WHERE id = 1;
UPDATE estados SET nombre = 'SIENDO ATENDIDO' WHERE id = 2;

INSERT INTO migraciones (version) VALUES ('040_nombres_de_estados');

COMMIT;
