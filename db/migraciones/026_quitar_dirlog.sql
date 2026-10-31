-- Migración 026: se quita la directoría DIRLOG y su sección GESCOMPUBL (pedido de Christopher,
-- 2026-10-31). DIRLOG es lo mismo que LOGISTICA, que ya está en la lista de la 024.
-- - Si alguien tiene DIRLOG, pasa a LOGISTICA. Su sección y subsección quedan vacías: GESCOMPUBL
--   también se quita, y se vuelven a elegir en Altas si hace falta.
-- - En la PC de casa nadie la usaba (2026-10-31). Si en otra PC no existen, no hace nada.
-- Requiere 001 a 025. Ejecutar una sola vez, como postgres (no cambia permisos):
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/026_quitar_dirlog.sql

BEGIN;

UPDATE personal p
SET directoria_id = l.id, seccion_id = NULL, subseccion_id = NULL
FROM directorias d, directorias l
WHERE p.directoria_id = d.id AND d.nombre = 'DIRLOG' AND l.nombre = 'LOGISTICA';

DELETE FROM subsecciones u
USING secciones s, directorias d
WHERE u.seccion_id = s.id AND s.directoria_id = d.id AND d.nombre = 'DIRLOG';
DELETE FROM secciones s
USING directorias d
WHERE s.directoria_id = d.id AND d.nombre = 'DIRLOG';
DELETE FROM directorias WHERE nombre = 'DIRLOG';

INSERT INTO migraciones (version) VALUES ('026_quitar_dirlog');

COMMIT;
