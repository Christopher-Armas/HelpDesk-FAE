-- Migración 015: el personal también pertenece a una directoría y a una sección (requerimiento del
-- 2026-10-27). Además del grado y el reparto del escalafón.
-- - Dos catálogos nuevos: directorias y secciones. Cada sección pertenece a una directoría.
-- - Los nombres van abreviados, solo en MAYÚSCULAS y sin números (por ejemplo DIGTIC, SOPORTE).
--   La base los guarda así y rechaza lo que no cumpla.
-- - Empiezan vacíos: se agregan desde Altas cuando hacen falta (agregar_directoria y agregar_seccion).
-- - En Altas, "Modificar datos" también corrige la directoría y la sección de la persona, con
--   actualizar_personal() de la 009, que ahora recibe esos dos datos (opcionales).
-- Requiere 001 a 014, incluida la 009. Ejecutar una sola vez, como postgres, y después usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/015_directoria_seccion.sql

BEGIN;

-- Nombre abreviado: solo letras en MAYÚSCULAS (con tildes y Ñ), separadas por un espacio, sin números
CREATE DOMAIN nombre_abreviado AS VARCHAR(30)
  CHECK (VALUE ~ '^[A-ZÁÉÍÓÚÜÑ]{2,}( [A-ZÁÉÍÓÚÜÑ]+)*$');

CREATE TABLE directorias (
  id     INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre nombre_abreviado NOT NULL UNIQUE
);

CREATE TABLE secciones (
  id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  directoria_id INT NOT NULL REFERENCES directorias(id),
  nombre        nombre_abreviado NOT NULL,
  UNIQUE (directoria_id, nombre),
  -- Para que personal pueda exigir que su sección sea de su directoría
  UNIQUE (id, directoria_id)
);

ALTER TABLE personal
  ADD COLUMN directoria_id INT REFERENCES directorias(id),
  ADD COLUMN seccion_id    INT,
  -- La sección tiene que ser de la directoría de la persona
  ADD CONSTRAINT seccion_de_su_directoria
    FOREIGN KEY (seccion_id, directoria_id) REFERENCES secciones(id, directoria_id),
  ADD CONSTRAINT seccion_con_directoria CHECK (seccion_id IS NULL OR directoria_id IS NOT NULL);

-- Los cambios de directoría y sección también quedan en el historial del escalafón (009)
ALTER TABLE personal_historial DROP CONSTRAINT personal_historial_dato_check;
ALTER TABLE personal_historial ADD CONSTRAINT personal_historial_dato_check
  CHECK (dato IN ('grado', 'reparto', 'telefono', 'directoria', 'seccion'));

-- Deja el nombre como lo guarda la base: MAYÚSCULAS y un solo espacio entre palabras
CREATE FUNCTION normalizar_abreviado(p_nombre TEXT) RETURNS TEXT
LANGUAGE sql IMMUTABLE
AS $$ SELECT upper(regexp_replace(btrim(p_nombre), '\s+', ' ', 'g')) $$;

-- Agrega una directoría (o devuelve la que ya existe con ese nombre) y devuelve su id
CREATE FUNCTION agregar_directoria(p_nombre TEXT) RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_nombre TEXT := normalizar_abreviado(p_nombre);
  v_id     INT;
BEGIN
  IF v_nombre !~ '^[A-ZÁÉÍÓÚÜÑ]{2,}( [A-ZÁÉÍÓÚÜÑ]+)*$' OR length(v_nombre) > 30 THEN
    RAISE EXCEPTION 'La directoría va abreviada, solo con letras y sin números (por ejemplo DIGTIC).';
  END IF;
  INSERT INTO directorias (nombre) VALUES (v_nombre) ON CONFLICT (nombre) DO NOTHING;
  SELECT id INTO v_id FROM directorias WHERE nombre = v_nombre;
  RETURN v_id;
END;
$$;

-- Agrega una sección a una directoría (o devuelve la que ya existe) y devuelve su id
CREATE FUNCTION agregar_seccion(p_directoria_id INT, p_nombre TEXT) RETURNS INT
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
  IF v_nombre !~ '^[A-ZÁÉÍÓÚÜÑ]{2,}( [A-ZÁÉÍÓÚÜÑ]+)*$' OR length(v_nombre) > 30 THEN
    RAISE EXCEPTION 'La sección va abreviada, solo con letras y sin números (por ejemplo SOPORTE).';
  END IF;
  INSERT INTO secciones (directoria_id, nombre) VALUES (p_directoria_id, v_nombre)
  ON CONFLICT (directoria_id, nombre) DO NOTHING;
  SELECT id INTO v_id FROM secciones WHERE directoria_id = p_directoria_id AND nombre = v_nombre;
  RETURN v_id;
END;
$$;

-- Igual que en la 009, con la directoría y la sección al final. Si llegan en NULL, se conservan las
-- que tenía la persona (así las llamadas anteriores siguen funcionando igual).
DROP FUNCTION actualizar_personal(TEXT, INT, INT, TEXT, TEXT, INT);

CREATE FUNCTION actualizar_personal(
  p_cedula TEXT, p_grado_id INT, p_reparto_id INT, p_telefono TEXT, p_pc TEXT,
  p_ticket_id INT DEFAULT NULL, p_directoria_id INT DEFAULT NULL, p_seccion_id INT DEFAULT NULL)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_grado_id      INT;
  v_reparto_id    INT;
  v_telefono      TEXT;
  v_directoria_id INT;
  v_seccion_id    INT;
  v_nueva_dir     INT;
  v_nueva_sec     INT;
  v_cambios       INT := 0;
BEGIN
  SELECT grado_id, reparto_id, telefono, directoria_id, seccion_id
  INTO v_grado_id, v_reparto_id, v_telefono, v_directoria_id, v_seccion_id
  FROM personal WHERE cedula = p_cedula FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La cédula % no consta en el escalafón.', p_cedula;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM grados WHERE id = p_grado_id) THEN
    RAISE EXCEPTION 'El grado elegido no existe.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM repartos WHERE id = p_reparto_id) THEN
    RAISE EXCEPTION 'El reparto elegido no existe.';
  END IF;
  IF coalesce(p_telefono, '') !~ '^(09[0-9]{8}|0[2-7][0-9]{7})$' THEN
    RAISE EXCEPTION 'El teléfono % no es válido.', p_telefono;
  END IF;

  v_nueva_dir := coalesce(p_directoria_id, v_directoria_id);
  -- Si cambió la directoría y no llegó sección, la anterior ya no sirve (era de la otra directoría)
  v_nueva_sec := CASE
    WHEN p_seccion_id IS NOT NULL THEN p_seccion_id
    WHEN v_nueva_dir IS DISTINCT FROM v_directoria_id THEN NULL
    ELSE v_seccion_id
  END;
  IF v_nueva_dir IS NOT NULL AND NOT EXISTS (SELECT 1 FROM directorias WHERE id = v_nueva_dir) THEN
    RAISE EXCEPTION 'La directoría elegida no existe.';
  END IF;
  IF v_nueva_sec IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM secciones WHERE id = v_nueva_sec AND directoria_id = v_nueva_dir) THEN
    RAISE EXCEPTION 'La sección elegida no es de esa directoría.';
  END IF;

  IF p_grado_id <> v_grado_id THEN
    INSERT INTO personal_historial (cedula, dato, antes, despues, pc, ticket_id)
    SELECT p_cedula, 'grado', a.nombre, d.nombre, p_pc, p_ticket_id
    FROM grados a, grados d WHERE a.id = v_grado_id AND d.id = p_grado_id;
    v_cambios := v_cambios + 1;
  END IF;

  IF p_reparto_id <> v_reparto_id THEN
    INSERT INTO personal_historial (cedula, dato, antes, despues, pc, ticket_id)
    SELECT p_cedula, 'reparto', a.nombre, d.nombre, p_pc, p_ticket_id
    FROM repartos a, repartos d WHERE a.id = v_reparto_id AND d.id = p_reparto_id;
    v_cambios := v_cambios + 1;
  END IF;

  IF p_telefono IS DISTINCT FROM v_telefono THEN
    INSERT INTO personal_historial (cedula, dato, antes, despues, pc, ticket_id)
    VALUES (p_cedula, 'telefono', v_telefono, p_telefono, p_pc, p_ticket_id);
    v_cambios := v_cambios + 1;
  END IF;

  IF v_nueva_dir IS DISTINCT FROM v_directoria_id THEN
    INSERT INTO personal_historial (cedula, dato, antes, despues, pc, ticket_id)
    VALUES (p_cedula, 'directoria',
            (SELECT nombre FROM directorias WHERE id = v_directoria_id),
            (SELECT nombre FROM directorias WHERE id = v_nueva_dir), p_pc, p_ticket_id);
    v_cambios := v_cambios + 1;
  END IF;

  IF v_nueva_sec IS DISTINCT FROM v_seccion_id THEN
    INSERT INTO personal_historial (cedula, dato, antes, despues, pc, ticket_id)
    VALUES (p_cedula, 'seccion',
            (SELECT nombre FROM secciones WHERE id = v_seccion_id),
            (SELECT nombre FROM secciones WHERE id = v_nueva_sec), p_pc, p_ticket_id);
    v_cambios := v_cambios + 1;
  END IF;

  IF v_cambios > 0 THEN
    UPDATE personal
    SET grado_id = p_grado_id, reparto_id = p_reparto_id, telefono = p_telefono,
        directoria_id = v_nueva_dir, seccion_id = v_nueva_sec
    WHERE cedula = p_cedula;
  END IF;
  RETURN v_cambios;
END;
$$;

INSERT INTO migraciones (version) VALUES ('015_directoria_seccion');

COMMIT;
