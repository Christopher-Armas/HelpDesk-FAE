-- Migracion 044: la situacion ASIGNADO pasa a llamarse CON RESPONSABLE (pedido de Christopher,
-- 2026-11-17). Solo cambia el nombre que devuelve situacion_equipo (041); la situacion se calcula,
-- no se guarda, asi que no hay datos que convertir.
-- Requiere 001 a 043. Ejecutar una sola vez, como postgres, y despues usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/044_con_responsable.sql

BEGIN;

CREATE OR REPLACE FUNCTION situacion_equipo(e equipos) RETURNS TEXT
LANGUAGE sql STABLE
SET search_path FROM CURRENT
AS $$
  SELECT CASE
    WHEN e.estado = 'BAJA' THEN 'BAJA'
    WHEN e.en_reparacion THEN 'EN REPARACIÓN'
    WHEN e.ubicacion_id = (SELECT id FROM ubicaciones WHERE nombre = 'BODEGA TICS') THEN 'EN BODEGA'
    WHEN e.responsable_cedula IS NOT NULL OR e.responsable_texto IS NOT NULL
      OR e.ubicacion_id IS NOT NULL THEN 'CON RESPONSABLE'
    ELSE 'SIN CUSTODIO'
  END
$$;

INSERT INTO migraciones (version) VALUES ('044_con_responsable');

COMMIT;
