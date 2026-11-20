-- Migracion 020: subseccion del personal (pedido de Christopher, 2026-10-27). Tercer nivel:
-- directoria, seccion y subseccion. Cada subseccion pertenece a una seccion.
-- - Mismas reglas que la directoria y la seccion: abreviada, solo MAYUSCULAS, sin numeros, maximo
--   10 (dominio nombre_abreviado, 015 y 016). Es opcional.
-- - Se agrega desde Altas (agregar_subseccion) y se corrige en "Actualizar datos"
--   (actualizar_personal, que ahora recibe tambien la subseccion).
-- - El administrador la renombra o la une (019). Al unir secciones o directorias, sus subsecciones
--   pasan con ellas (si ya hay una con el mismo nombre, se juntan).
-- Requiere 001 a 019. Ejecutar una sola vez, como postgres, y despues usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/020_subseccion.sql

BEGIN;

CREATE TABLE subsecciones (
  id         INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  seccion_id INT NOT NULL REFERENCES secciones(id),
  nombre     nombre_abreviado NOT NULL,
  UNIQUE (seccion_id, nombre),
  -- Para que personal pueda exigir que su subseccion sea de su seccion
  UNIQUE (id, seccion_id)
);

ALTER TABLE personal
  ADD COLUMN subseccion_id INT,
  ADD CONSTRAINT subseccion_de_su_seccion
    FOREIGN KEY (subseccion_id, seccion_id) REFERENCES subsecciones(id, seccion_id),
  ADD CONSTRAINT subseccion_con_seccion CHECK (subseccion_id IS NULL OR seccion_id IS NOT NULL);

ALTER TABLE personal_historial DROP CONSTRAINT personal_historial_dato_check;
ALTER TABLE personal_historial ADD CONSTRAINT personal_historial_dato_check
  CHECK (dato IN ('grado', 'reparto', 'telefono', 'directoria', 'seccion', 'subseccion'));

ALTER TABLE catalogo_historial DROP CONSTRAINT catalogo_historial_que_check;
ALTER TABLE catalogo_historial ADD CONSTRAINT catalogo_historial_que_check
  CHECK (que IN ('directoria', 'seccion', 'subseccion'));

-- Agrega una subseccion a una seccion (o devuelve la que ya existe) y devuelve su id
CREATE FUNCTION agregar_subseccion(p_seccion_id INT, p_nombre TEXT) RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_nombre TEXT;
  v_id     INT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM secciones WHERE id = p_seccion_id) THEN
    RAISE EXCEPTION 'Primero elija la sección.';
  END IF;
  v_nombre := validar_abreviado(p_nombre, 'subsección');
  INSERT INTO subsecciones (seccion_id, nombre) VALUES (p_seccion_id, v_nombre)
  ON CONFLICT (seccion_id, nombre) DO NOTHING;
  SELECT id INTO v_id FROM subsecciones WHERE seccion_id = p_seccion_id AND nombre = v_nombre;
  RETURN v_id;
END;
$$;

-- Igual que en la 015, con la subseccion al final. Si llega en NULL se conserva, salvo que haya
-- cambiado la seccion (entonces la anterior ya no sirve y se borra).
DROP FUNCTION actualizar_personal(TEXT, INT, INT, TEXT, TEXT, INT, INT, INT);

CREATE FUNCTION actualizar_personal(
  p_cedula TEXT, p_grado_id INT, p_reparto_id INT, p_telefono TEXT, p_pc TEXT,
  p_ticket_id INT DEFAULT NULL, p_directoria_id INT DEFAULT NULL, p_seccion_id INT DEFAULT NULL,
  p_subseccion_id INT DEFAULT NULL)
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
  v_subseccion_id INT;
  v_nueva_dir     INT;
  v_nueva_sec     INT;
  v_nueva_sub     INT;
  v_cambios       INT := 0;
BEGIN
  SELECT grado_id, reparto_id, telefono, directoria_id, seccion_id, subseccion_id
  INTO v_grado_id, v_reparto_id, v_telefono, v_directoria_id, v_seccion_id, v_subseccion_id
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
  v_nueva_sec := CASE
    WHEN p_seccion_id IS NOT NULL THEN p_seccion_id
    WHEN v_nueva_dir IS DISTINCT FROM v_directoria_id THEN NULL
    ELSE v_seccion_id
  END;
  v_nueva_sub := CASE
    WHEN p_subseccion_id IS NOT NULL THEN p_subseccion_id
    WHEN v_nueva_sec IS DISTINCT FROM v_seccion_id THEN NULL
    ELSE v_subseccion_id
  END;
  IF v_nueva_dir IS NOT NULL AND NOT EXISTS (SELECT 1 FROM directorias WHERE id = v_nueva_dir) THEN
    RAISE EXCEPTION 'La directoría elegida no existe.';
  END IF;
  IF v_nueva_sec IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM secciones WHERE id = v_nueva_sec AND directoria_id = v_nueva_dir) THEN
    RAISE EXCEPTION 'La sección elegida no es de esa directoría.';
  END IF;
  IF v_nueva_sub IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM subsecciones WHERE id = v_nueva_sub AND seccion_id = v_nueva_sec) THEN
    RAISE EXCEPTION 'La subsección elegida no es de esa sección.';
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

  IF v_nueva_sub IS DISTINCT FROM v_subseccion_id THEN
    INSERT INTO personal_historial (cedula, dato, antes, despues, pc, ticket_id)
    VALUES (p_cedula, 'subseccion',
            (SELECT nombre FROM subsecciones WHERE id = v_subseccion_id),
            (SELECT nombre FROM subsecciones WHERE id = v_nueva_sub), p_pc, p_ticket_id);
    v_cambios := v_cambios + 1;
  END IF;

  IF v_cambios > 0 THEN
    UPDATE personal
    SET grado_id = p_grado_id, reparto_id = p_reparto_id, telefono = p_telefono,
        directoria_id = v_nueva_dir, seccion_id = v_nueva_sec, subseccion_id = v_nueva_sub
    WHERE cedula = p_cedula;
  END IF;
  RETURN v_cambios;
END;
$$;

-- Pasa las subsecciones de una seccion a otra (al unir). Si en la nueva ya hay una con el mismo
-- nombre, se juntan; si no, se crea. El personal se mueve con su subseccion. Interna.
CREATE FUNCTION mover_subsecciones(p_de INT, p_a INT, p_directoria INT) RETURNS VOID
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
DECLARE
  v_sub   RECORD;
  v_nueva INT;
BEGIN
  FOR v_sub IN SELECT id, nombre FROM subsecciones WHERE seccion_id = p_de LOOP
    SELECT id INTO v_nueva FROM subsecciones WHERE seccion_id = p_a AND nombre = v_sub.nombre;
    IF v_nueva IS NULL THEN
      INSERT INTO subsecciones (seccion_id, nombre) VALUES (p_a, v_sub.nombre)
      RETURNING id INTO v_nueva;
    END IF;
    UPDATE personal SET directoria_id = p_directoria, seccion_id = p_a, subseccion_id = v_nueva
    WHERE subseccion_id = v_sub.id;
    DELETE FROM subsecciones WHERE id = v_sub.id;
    v_nueva := NULL;
  END LOOP;
END;
$$;
REVOKE EXECUTE ON FUNCTION mover_subsecciones(INT, INT, INT) FROM PUBLIC;

-- Igual que en la 019, moviendo tambien las subsecciones
CREATE OR REPLACE FUNCTION unir_secciones(p_origen INT, p_destino INT, p_admin TEXT, p_pc TEXT)
RETURNS INT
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

  SELECT count(*) INTO v_total FROM personal WHERE seccion_id = p_origen;
  INSERT INTO personal_historial (cedula, dato, antes, despues, pc)
  SELECT cedula, 'seccion', v_origen.nombre, v_destino.nombre, p_pc
  FROM personal WHERE seccion_id = p_origen;

  PERFORM mover_subsecciones(p_origen, p_destino, v_destino.directoria_id);
  UPDATE personal SET seccion_id = p_destino WHERE seccion_id = p_origen;

  DELETE FROM secciones WHERE id = p_origen;
  INSERT INTO catalogo_historial (que, accion, antes, despues, personas, admin, pc)
  VALUES ('seccion', 'unir', v_origen.nombre, v_destino.nombre, v_total, p_admin, p_pc);
  RETURN v_total;
END;
$$;

-- Igual que en la 019, moviendo tambien las subsecciones de cada seccion
CREATE OR REPLACE FUNCTION unir_directorias(p_origen INT, p_destino INT, p_admin TEXT, p_pc TEXT)
RETURNS INT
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

  FOR v_seccion IN SELECT id, nombre FROM secciones WHERE directoria_id = p_origen LOOP
    SELECT id INTO v_nueva FROM secciones
    WHERE directoria_id = p_destino AND nombre = v_seccion.nombre;
    IF v_nueva IS NULL THEN
      INSERT INTO secciones (directoria_id, nombre) VALUES (p_destino, v_seccion.nombre)
      RETURNING id INTO v_nueva;
    END IF;
    PERFORM mover_subsecciones(v_seccion.id, v_nueva, p_destino);
    UPDATE personal SET directoria_id = p_destino, seccion_id = v_nueva
    WHERE seccion_id = v_seccion.id;
    DELETE FROM secciones WHERE id = v_seccion.id;
    v_nueva := NULL;
  END LOOP;

  UPDATE personal SET directoria_id = p_destino WHERE directoria_id = p_origen;
  DELETE FROM directorias WHERE id = p_origen;

  INSERT INTO catalogo_historial (que, accion, antes, despues, personas, admin, pc)
  VALUES ('directoria', 'unir', v_antes, v_despues, v_total, p_admin, p_pc);
  RETURN v_total;
END;
$$;

CREATE FUNCTION renombrar_subseccion(p_id INT, p_nombre TEXT, p_admin TEXT, p_pc TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_antes TEXT;
  v_sec   INT;
  v_nuevo TEXT := validar_abreviado(p_nombre, 'subsección');
BEGIN
  SELECT nombre, seccion_id INTO v_antes, v_sec FROM subsecciones WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La subsección ya no existe.';
  END IF;
  IF v_nuevo = v_antes THEN
    RETURN;
  END IF;
  IF EXISTS (SELECT 1 FROM subsecciones WHERE seccion_id = v_sec AND nombre = v_nuevo) THEN
    RAISE EXCEPTION 'Ya existe la subsección % en esa sección: use "Unir" para juntarlas.', v_nuevo;
  END IF;
  UPDATE subsecciones SET nombre = v_nuevo WHERE id = p_id;
  INSERT INTO catalogo_historial (que, accion, antes, despues, admin, pc)
  VALUES ('subseccion', 'renombrar', v_antes, v_nuevo, p_admin, p_pc);
END;
$$;

-- Une la subseccion p_origen (mal escrita) con p_destino (la correcta), de la misma seccion
CREATE FUNCTION unir_subsecciones(p_origen INT, p_destino INT, p_admin TEXT, p_pc TEXT)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_origen  subsecciones%ROWTYPE;
  v_destino subsecciones%ROWTYPE;
  v_total   INT;
BEGIN
  IF p_origen = p_destino THEN
    RAISE EXCEPTION 'Elija dos subsecciones distintas.';
  END IF;
  SELECT * INTO v_origen FROM subsecciones WHERE id = p_origen FOR UPDATE;
  SELECT * INTO v_destino FROM subsecciones WHERE id = p_destino FOR UPDATE;
  IF v_origen.id IS NULL OR v_destino.id IS NULL THEN
    RAISE EXCEPTION 'Alguna de las subsecciones ya no existe.';
  END IF;
  IF v_origen.seccion_id <> v_destino.seccion_id THEN
    RAISE EXCEPTION 'Solo se unen subsecciones de la misma sección.';
  END IF;

  INSERT INTO personal_historial (cedula, dato, antes, despues, pc)
  SELECT cedula, 'subseccion', v_origen.nombre, v_destino.nombre, p_pc
  FROM personal WHERE subseccion_id = p_origen;
  UPDATE personal SET subseccion_id = p_destino WHERE subseccion_id = p_origen;
  GET DIAGNOSTICS v_total = ROW_COUNT;

  DELETE FROM subsecciones WHERE id = p_origen;
  INSERT INTO catalogo_historial (que, accion, antes, despues, personas, admin, pc)
  VALUES ('subseccion', 'unir', v_origen.nombre, v_destino.nombre, v_total, p_admin, p_pc);
  RETURN v_total;
END;
$$;

INSERT INTO migraciones (version) VALUES ('020_subseccion');

COMMIT;
