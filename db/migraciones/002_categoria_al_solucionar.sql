-- Migración 002: la categoría la elige el técnico al solucionar, no quien registra.
-- Quien pide ayuda no sabe si es Hardware o Software; el técnico lo sabe al revisar.
-- Requiere 001. Ejecutar una sola vez, como postgres:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/002_categoria_al_solucionar.sql

BEGIN;

-- En Altas ya no se pide
ALTER TABLE tickets ALTER COLUMN categoria_id DROP NOT NULL;

-- Al solucionar es obligatoria, junto con la falla encontrada y la solución
ALTER TABLE tickets DROP CONSTRAINT solucion_completa;
ALTER TABLE tickets ADD CONSTRAINT solucion_completa CHECK (
  estado_id <> 5 OR (
    btrim(coalesce(falla_encontrada, '')) <> ''
    AND btrim(coalesce(solucion, '')) <> ''
    AND categoria_id IS NOT NULL));

INSERT INTO migraciones (version) VALUES ('002_categoria_al_solucionar');

COMMIT;
