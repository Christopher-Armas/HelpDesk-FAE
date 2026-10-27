-- Migración 016: la directoría y la sección van abreviadas, máximo 10 caracteres (pedido de
-- Christopher, 2026-10-27: que no se escriba un texto larguísimo). Antes eran 30 (015).
-- Requiere 015. Ejecutar una sola vez, como postgres:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/016_abreviado_maximo_10.sql

BEGIN;

-- Falla si ya hay algún nombre de más de 10 caracteres (hay que acortarlo antes)
ALTER DOMAIN nombre_abreviado ADD CONSTRAINT maximo_10 CHECK (length(VALUE) <= 10);

-- Igual que en la 015, con el máximo de 10 y el mensaje que lo dice
CREATE OR REPLACE FUNCTION agregar_directoria(p_nombre TEXT) RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_nombre TEXT := normalizar_abreviado(p_nombre);
  v_id     INT;
BEGIN
  IF v_nombre !~ '^[A-ZÁÉÍÓÚÜÑ]{2,}( [A-ZÁÉÍÓÚÜÑ]+)*$' OR length(v_nombre) > 10 THEN
    RAISE EXCEPTION 'La directoría va abreviada: solo letras, sin números y máximo 10 (por ejemplo DIGTIC).';
  END IF;
  INSERT INTO directorias (nombre) VALUES (v_nombre) ON CONFLICT (nombre) DO NOTHING;
  SELECT id INTO v_id FROM directorias WHERE nombre = v_nombre;
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION agregar_seccion(p_directoria_id INT, p_nombre TEXT) RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_nombre TEXT := normalizar_abreviado(p_nombre);
  v_id     INT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM directorias WHERE id = p_directoria_id) THEN
    RAISE EXCEPTION 'Primero elija la directoría.';
  END IF;
  IF v_nombre !~ '^[A-ZÁÉÍÓÚÜÑ]{2,}( [A-ZÁÉÍÓÚÜÑ]+)*$' OR length(v_nombre) > 10 THEN
    RAISE EXCEPTION 'La sección va abreviada: solo letras, sin números y máximo 10 (por ejemplo SOPORTE).';
  END IF;
  INSERT INTO secciones (directoria_id, nombre) VALUES (p_directoria_id, v_nombre)
  ON CONFLICT (directoria_id, nombre) DO NOTHING;
  SELECT id INTO v_id FROM secciones WHERE directoria_id = p_directoria_id AND nombre = v_nombre;
  RETURN v_id;
END;
$$;

INSERT INTO migraciones (version) VALUES ('016_abreviado_maximo_10');

COMMIT;
