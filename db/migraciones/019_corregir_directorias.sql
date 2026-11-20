-- Migracion 019: el administrador corrige directorias y secciones mal escritas (pedido de
-- Christopher, 2026-10-27: "BAMAS con B y VAMAS con V").
-- - Renombrar: corrige el nombre (todo el personal que la tiene ve el nombre nuevo).
-- - Unir: todo el personal de la mal escrita pasa a la correcta, y la mal escrita se borra.
--   Al unir directorias, sus secciones pasan a la correcta (si ya hay una con el mismo nombre,
--   se juntan).
-- Cada correccion queda en catalogo_historial, y el cambio de cada persona en personal_historial.
-- La app solo deja hacerlo al administrador (sesion.ts).
-- Requiere 015 a 018. Ejecutar una sola vez, como postgres, y despues usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/019_corregir_directorias.sql

BEGIN;

CREATE TABLE catalogo_historial (
  id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  fecha    TIMESTAMPTZ NOT NULL DEFAULT now(),
  que      TEXT NOT NULL CHECK (que IN ('directoria', 'seccion')),
  accion   TEXT NOT NULL CHECK (accion IN ('renombrar', 'unir')),
  antes    TEXT NOT NULL,
  despues  TEXT NOT NULL,
  -- Cuantas personas cambiaron (al unir)
  personas INT NOT NULL DEFAULT 0,
  admin    TEXT,
  pc       TEXT
);

-- Revisa un nombre abreviado igual que agregar_directoria (015 y 016) y lo devuelve normalizado
CREATE FUNCTION validar_abreviado(p_nombre TEXT, p_que TEXT) RETURNS TEXT
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
DECLARE
  v_nombre TEXT := normalizar_abreviado(p_nombre);
BEGIN
  IF v_nombre !~ '^[A-ZÁÉÍÓÚÜÑ]{2,}( [A-ZÁÉÍÓÚÜÑ]+)*$' OR length(v_nombre) > 10 THEN
    RAISE EXCEPTION 'La % va abreviada: solo letras, sin números y máximo 10.', p_que;
  END IF;
  RETURN v_nombre;
END;
$$;

CREATE FUNCTION renombrar_directoria(p_id INT, p_nombre TEXT, p_admin TEXT, p_pc TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_antes TEXT;
  v_nuevo TEXT := validar_abreviado(p_nombre, 'directoría');
BEGIN
  SELECT nombre INTO v_antes FROM directorias WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La directoría ya no existe.';
  END IF;
  IF v_nuevo = v_antes THEN
    RETURN;
  END IF;
  IF EXISTS (SELECT 1 FROM directorias WHERE nombre = v_nuevo) THEN
    RAISE EXCEPTION 'Ya existe la directoría %: use "Unir" para juntarlas.', v_nuevo;
  END IF;
  UPDATE directorias SET nombre = v_nuevo WHERE id = p_id;
  INSERT INTO catalogo_historial (que, accion, antes, despues, admin, pc)
  VALUES ('directoria', 'renombrar', v_antes, v_nuevo, p_admin, p_pc);
END;
$$;

CREATE FUNCTION renombrar_seccion(p_id INT, p_nombre TEXT, p_admin TEXT, p_pc TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_antes TEXT;
  v_dir   INT;
  v_nuevo TEXT := validar_abreviado(p_nombre, 'sección');
BEGIN
  SELECT nombre, directoria_id INTO v_antes, v_dir FROM secciones WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La sección ya no existe.';
  END IF;
  IF v_nuevo = v_antes THEN
    RETURN;
  END IF;
  IF EXISTS (SELECT 1 FROM secciones WHERE directoria_id = v_dir AND nombre = v_nuevo) THEN
    RAISE EXCEPTION 'Ya existe la sección % en esa directoría: use "Unir" para juntarlas.', v_nuevo;
  END IF;
  UPDATE secciones SET nombre = v_nuevo WHERE id = p_id;
  INSERT INTO catalogo_historial (que, accion, antes, despues, admin, pc)
  VALUES ('seccion', 'renombrar', v_antes, v_nuevo, p_admin, p_pc);
END;
$$;

-- Une la seccion p_origen (mal escrita) con p_destino (la correcta), de la misma directoria.
-- Devuelve cuantas personas cambiaron.
CREATE FUNCTION unir_secciones(p_origen INT, p_destino INT, p_admin TEXT, p_pc TEXT) RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_origen  secciones%ROWTYPE;
  v_destino secciones%ROWTYPE;
  v_total   INT;
BEGIN
  IF p_origen = p_destino THEN
    RAISE EXCEPTION 'Elija dos secciones distintas.';
  END IF;
  SELECT * INTO v_origen FROM secciones WHERE id = p_origen FOR UPDATE;
  SELECT * INTO v_destino FROM secciones WHERE id = p_destino FOR UPDATE;
  IF v_origen.id IS NULL OR v_destino.id IS NULL THEN
    RAISE EXCEPTION 'Alguna de las secciones ya no existe.';
  END IF;
  IF v_origen.directoria_id <> v_destino.directoria_id THEN
    RAISE EXCEPTION 'Solo se unen secciones de la misma directoría.';
  END IF;

  INSERT INTO personal_historial (cedula, dato, antes, despues, pc)
  SELECT cedula, 'seccion', v_origen.nombre, v_destino.nombre, p_pc
  FROM personal WHERE seccion_id = p_origen;
  UPDATE personal SET seccion_id = p_destino WHERE seccion_id = p_origen;
  GET DIAGNOSTICS v_total = ROW_COUNT;

  DELETE FROM secciones WHERE id = p_origen;
  INSERT INTO catalogo_historial (que, accion, antes, despues, personas, admin, pc)
  VALUES ('seccion', 'unir', v_origen.nombre, v_destino.nombre, v_total, p_admin, p_pc);
  RETURN v_total;
END;
$$;

-- Une la directoria p_origen (mal escrita) con p_destino (la correcta). Sus secciones pasan a la
-- correcta: si ya hay una con el mismo nombre se juntan; si no, se crea. Devuelve cuantas personas
-- cambiaron.
CREATE FUNCTION unir_directorias(p_origen INT, p_destino INT, p_admin TEXT, p_pc TEXT) RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_antes   TEXT;
  v_despues TEXT;
  v_seccion RECORD;
  v_nueva   INT;
  v_total   INT;
BEGIN
  IF p_origen = p_destino THEN
    RAISE EXCEPTION 'Elija dos directorías distintas.';
  END IF;
  SELECT nombre INTO v_antes FROM directorias WHERE id = p_origen FOR UPDATE;
  SELECT nombre INTO v_despues FROM directorias WHERE id = p_destino FOR UPDATE;
  IF v_antes IS NULL OR v_despues IS NULL THEN
    RAISE EXCEPTION 'Alguna de las directorías ya no existe.';
  END IF;

  SELECT count(*) INTO v_total FROM personal WHERE directoria_id = p_origen;
  INSERT INTO personal_historial (cedula, dato, antes, despues, pc)
  SELECT cedula, 'directoria', v_antes, v_despues, p_pc
  FROM personal WHERE directoria_id = p_origen;

  -- Cada seccion de la mal escrita pasa a la correcta (o se junta con la del mismo nombre)
  FOR v_seccion IN SELECT id, nombre FROM secciones WHERE directoria_id = p_origen LOOP
    SELECT id INTO v_nueva FROM secciones
    WHERE directoria_id = p_destino AND nombre = v_seccion.nombre;
    IF v_nueva IS NULL THEN
      INSERT INTO secciones (directoria_id, nombre) VALUES (p_destino, v_seccion.nombre)
      RETURNING id INTO v_nueva;
    END IF;
    UPDATE personal SET directoria_id = p_destino, seccion_id = v_nueva
    WHERE seccion_id = v_seccion.id;
    DELETE FROM secciones WHERE id = v_seccion.id;
    v_nueva := NULL;
  END LOOP;

  -- Quien tenia la directoria sin seccion
  UPDATE personal SET directoria_id = p_destino WHERE directoria_id = p_origen;
  DELETE FROM directorias WHERE id = p_origen;

  INSERT INTO catalogo_historial (que, accion, antes, despues, personas, admin, pc)
  VALUES ('directoria', 'unir', v_antes, v_despues, v_total, p_admin, p_pc);
  RETURN v_total;
END;
$$;

REVOKE EXECUTE ON FUNCTION validar_abreviado(TEXT, TEXT) FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('019_corregir_directorias');

COMMIT;
