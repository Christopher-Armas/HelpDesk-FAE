-- Migracion 012: las categorias del problema pasan a ser solo 3: Red, Soporte y Mantenimiento
-- (decision de Rosa, 2026-10-23). Las 6 de la 001 no se borran, porque puede haber tickets que ya
-- las usan: se desactivan, asi ya no salen al solucionar y los tickets viejos conservan la suya.
-- Requiere 001 a 008 (no depende de la 009 ni de la 010). Ejecutar una sola vez, como postgres:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/012_categorias_red_soporte_mantenimiento.sql

BEGIN;

UPDATE categorias SET activa = false;

-- En este orden salen en la lista (por id)
INSERT INTO categorias (nombre) VALUES ('Red'), ('Soporte'), ('Mantenimiento')
ON CONFLICT (nombre) DO UPDATE SET activa = true;

INSERT INTO migraciones (version) VALUES ('012_categorias_red_soporte_mantenimiento');

COMMIT;
