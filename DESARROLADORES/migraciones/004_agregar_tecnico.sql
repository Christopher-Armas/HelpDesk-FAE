-- Migracion 004: agregar tecnicos desde Atencion, sin duplicarlos.
-- El tecnico se busca escribiendo; si no existe, se agrega ahi mismo. El nombre se guarda en
-- MAYUSCULAS y sin espacios de mas, asi "juan  perez" y "JUAN PEREZ" son la misma persona.
-- Requiere 001 a 003. Ejecutar una sola vez, como postgres:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/004_agregar_tecnico.sql

BEGIN;

-- Los nombres que ya existan quedan con el mismo formato
UPDATE tecnicos SET nombres = upper(regexp_replace(btrim(nombres), '\s+', ' ', 'g'));

-- Un mismo nombre no puede repetirse
CREATE UNIQUE INDEX tecnicos_nombre_unico ON tecnicos (nombres);

-- Agrega un tecnico y devuelve su id. Si ya existe (o estaba inactivo), devuelve el mismo y lo activa.
CREATE FUNCTION agregar_tecnico(p_nombres TEXT) RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_nombres TEXT := upper(regexp_replace(btrim(coalesce(p_nombres, '')), '\s+', ' ', 'g'));
  v_id INT;
BEGIN
  IF length(v_nombres) < 3 THEN
    RAISE EXCEPTION 'Escriba el nombre del técnico (al menos 3 letras).';
  END IF;
  INSERT INTO tecnicos (nombres) VALUES (v_nombres)
  ON CONFLICT (nombres) DO UPDATE SET activo = true
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

INSERT INTO migraciones (version) VALUES ('004_agregar_tecnico');

COMMIT;
