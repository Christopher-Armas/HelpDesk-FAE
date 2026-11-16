-- Migración 041: panel de equipos (pedido de Christopher, 2026-11-16). El inventario deja de
-- depender del escalafón y de los Excel de cada reparto: en el panel se ingresa un equipo o se le
-- cambia el custodio con un formulario corto, como en Snipe-IT o GLPI, y cada cambio queda como un
-- movimiento que puede imprimirse como acta de entrega-recepción (Reglamento de bienes de la
-- Contraloría, Acuerdo 067-CG-2018).
-- - El custodio de un equipo es una de 3 cosas: una persona del escalafón (responsable_cedula), una
--   persona escrita a mano (responsable_texto, sin cédula del escalafón) o un lugar (ubicacion_id,
--   por ejemplo BODEGA TICS).
-- - ubicaciones: los lugares que pueden tener equipos. BODEGA TICS viene de inicio.
-- - equipos.en_reparacion: el equipo está en reparación y sigue a nombre de su custodio.
-- - situacion_equipo(): lo que ve el usuario, calculado y nunca guardado aparte: BAJA, EN
--   REPARACIÓN, EN BODEGA, ASIGNADO o SIN CUSTODIO.
-- - equipos_movimientos: cada ingreso, cambio de custodio, paso a bodega, reparación y baja, con
--   el custodio de antes y el de después como estaban en ese momento (para el acta).
-- - ingresar_equipo y mover_equipo: las usan técnicos y administradores. Dar de baja, la app solo
--   lo deja al administrador.
-- - asignar_responsable (035) y registrar_equipo (037) también anotan su movimiento.
-- Requiere 001 a 040. Ejecutar una sola vez, como postgres, y después usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/041_panel_de_equipos.sql

BEGIN;

-- 1. Lugares que pueden tener equipos a su cargo
CREATE TABLE ubicaciones (
  id        INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre    VARCHAR(80) NOT NULL UNIQUE
    CONSTRAINT ubicacion_nombre_formato
    CHECK (nombre = upper(regexp_replace(btrim(nombre), '\s+', ' ', 'g')) AND nombre <> ''),
  activa    BOOLEAN NOT NULL DEFAULT true,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO ubicaciones (nombre) VALUES ('BODEGA TICS');

-- 2. El custodio puede ser un lugar, y el equipo puede estar en reparación
ALTER TABLE equipos ADD COLUMN ubicacion_id INT REFERENCES ubicaciones (id);
ALTER TABLE equipos ADD COLUMN en_reparacion BOOLEAN NOT NULL DEFAULT false;
-- Un solo custodio: si es un lugar, no hay persona
ALTER TABLE equipos ADD CONSTRAINT equipo_un_custodio
  CHECK (ubicacion_id IS NULL OR (responsable_cedula IS NULL AND responsable_texto IS NULL));
CREATE INDEX equipos_ubicacion ON equipos (ubicacion_id);

-- 3. Movimientos de cada equipo
CREATE TABLE equipos_movimientos (
  id         INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  equipo_id  INT NOT NULL REFERENCES equipos (id),
  fecha      TIMESTAMPTZ NOT NULL DEFAULT now(),
  tipo       VARCHAR(20) NOT NULL CHECK (tipo IN ('INGRESO', 'CAMBIO DE CUSTODIO', 'A BODEGA',
                                                  'A REPARACIÓN', 'REPARADO', 'BAJA')),
  -- El custodio de antes y el de después, como estaban ese día ("SGOS. PEREZ JUAN", "BODEGA TICS")
  de_custodio TEXT,
  de_cedula   VARCHAR(10),
  a_custodio  TEXT,
  a_cedula    VARCHAR(10),
  motivo      TEXT,
  -- Quién lo hizo (técnico o administrador con sesión) y desde qué PC
  usuario     TEXT NOT NULL,
  pc          TEXT
);

CREATE INDEX ON equipos_movimientos (equipo_id, fecha);

-- 4. El custodio en palabras, y la situación del equipo
CREATE FUNCTION custodio_equipo(e equipos) RETURNS TEXT
LANGUAGE sql STABLE
SET search_path FROM CURRENT
AS $$
  SELECT CASE
    WHEN e.responsable_cedula IS NOT NULL THEN
      (SELECT g.nombre || ' ' || p.nombres
       FROM personal p JOIN grados g ON g.id = p.grado_id WHERE p.cedula = e.responsable_cedula)
    WHEN e.responsable_texto IS NOT NULL THEN e.responsable_texto
    WHEN e.ubicacion_id IS NOT NULL THEN (SELECT nombre FROM ubicaciones WHERE id = e.ubicacion_id)
  END
$$;

CREATE FUNCTION situacion_equipo(e equipos) RETURNS TEXT
LANGUAGE sql STABLE
SET search_path FROM CURRENT
AS $$
  SELECT CASE
    WHEN e.estado = 'BAJA' THEN 'BAJA'
    WHEN e.en_reparacion THEN 'EN REPARACIÓN'
    WHEN e.ubicacion_id = (SELECT id FROM ubicaciones WHERE nombre = 'BODEGA TICS') THEN 'EN BODEGA'
    WHEN e.responsable_cedula IS NOT NULL OR e.responsable_texto IS NOT NULL
      OR e.ubicacion_id IS NOT NULL THEN 'ASIGNADO'
    ELSE 'SIN CUSTODIO'
  END
$$;

-- 5. Agrega un lugar (o devuelve el que ya existe con ese nombre)
CREATE FUNCTION agregar_ubicacion(p_nombre TEXT) RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_nombre TEXT := upper(regexp_replace(btrim(coalesce(p_nombre, '')), '\s+', ' ', 'g'));
  v_id     INT;
BEGIN
  IF v_nombre = '' THEN
    RAISE EXCEPTION 'Escriba el nombre del lugar.';
  END IF;
  IF length(v_nombre) > 80 THEN
    RAISE EXCEPTION 'El nombre del lugar es muy largo (máximo 80 letras).';
  END IF;
  SELECT id INTO v_id FROM ubicaciones WHERE nombre = v_nombre;
  IF FOUND THEN
    UPDATE ubicaciones SET activa = true WHERE id = v_id;
    RETURN v_id;
  END IF;
  INSERT INTO ubicaciones (nombre) VALUES (v_nombre) RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

-- 6. Pone el custodio de un equipo (uso interno). p_custodio, uno de estos:
--   {"cedula": "17..."}                         persona del escalafón: el equipo pasa a su reparto
--                                                y, si la tiene, a su directoría y su sección
--   {"nombre": "SGOS. PEREZ", "reparto_id": 3}  persona escrita a mano (reparto opcional)
--   {"ubicacion_id": 1}                         un lugar
CREATE FUNCTION poner_custodio(p_equipo INT, p_custodio JSONB) RETURNS VOID
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
DECLARE
  v_cedula  TEXT := nullif(btrim(p_custodio ->> 'cedula'), '');
  v_nombre  TEXT := nullif(upper(regexp_replace(btrim(p_custodio ->> 'nombre'), '\s+', ' ', 'g')), '');
  v_lugar   INT := (p_custodio ->> 'ubicacion_id')::INT;
  v_reparto INT := (p_custodio ->> 'reparto_id')::INT;
  v_persona personal%ROWTYPE;
BEGIN
  IF (v_cedula IS NOT NULL)::INT + (v_nombre IS NOT NULL)::INT + (v_lugar IS NOT NULL)::INT <> 1 THEN
    RAISE EXCEPTION 'Elija un solo custodio: una persona del escalafón, una persona escrita a mano o un lugar.';
  END IF;

  IF v_cedula IS NOT NULL THEN
    SELECT * INTO v_persona FROM personal WHERE cedula = v_cedula;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Esa cédula no consta en el escalafón: escriba el nombre a mano.';
    END IF;
    UPDATE equipos
    SET responsable_cedula = v_cedula, responsable_texto = NULL, ubicacion_id = NULL,
        reparto_id = v_persona.reparto_id,
        directoria_id = coalesce(v_persona.directoria_id, directoria_id),
        seccion_id = CASE WHEN v_persona.directoria_id IS NOT NULL THEN v_persona.seccion_id
                          ELSE seccion_id END,
        actualizado_en = now()
    WHERE id = p_equipo;
  ELSIF v_nombre IS NOT NULL THEN
    IF length(v_nombre) > 150 THEN
      RAISE EXCEPTION 'El nombre del custodio es muy largo (máximo 150 letras).';
    END IF;
    IF v_reparto IS NOT NULL AND NOT EXISTS (SELECT 1 FROM repartos WHERE id = v_reparto) THEN
      RAISE EXCEPTION 'No existe ese reparto.';
    END IF;
    UPDATE equipos
    SET responsable_cedula = NULL, responsable_texto = v_nombre, ubicacion_id = NULL,
        reparto_id = coalesce(v_reparto, reparto_id), actualizado_en = now()
    WHERE id = p_equipo;
  ELSE
    IF NOT EXISTS (SELECT 1 FROM ubicaciones WHERE id = v_lugar AND activa) THEN
      RAISE EXCEPTION 'No existe ese lugar.';
    END IF;
    UPDATE equipos
    SET responsable_cedula = NULL, responsable_texto = NULL, ubicacion_id = v_lugar,
        actualizado_en = now()
    WHERE id = p_equipo;
  END IF;
END;
$$;

-- 7. Anota un movimiento y la nota del historial (uso interno)
CREATE FUNCTION anotar_movimiento(p_equipo INT, p_tipo TEXT, p_de TEXT, p_de_cedula TEXT,
                                  p_motivo TEXT, p_usuario TEXT, p_pc TEXT) RETURNS INT
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
DECLARE
  v_e  equipos%ROWTYPE;
  v_a  TEXT;
  v_id INT;
BEGIN
  SELECT * INTO v_e FROM equipos WHERE id = p_equipo;
  v_a := custodio_equipo(v_e);
  INSERT INTO equipos_movimientos (equipo_id, tipo, de_custodio, de_cedula, a_custodio, a_cedula,
                                   motivo, usuario, pc)
  VALUES (p_equipo, p_tipo, p_de, p_de_cedula, v_a, v_e.responsable_cedula,
          nullif(btrim(p_motivo), ''), coalesce(nullif(btrim(p_usuario), ''), 'SIN NOMBRE'), p_pc)
  RETURNING id INTO v_id;

  INSERT INTO equipos_historial (equipo_id, nota, pc)
  VALUES (p_equipo,
          CASE p_tipo
            WHEN 'INGRESO' THEN 'Ingresado a cargo de ' || coalesce(v_a, 'nadie')
            WHEN 'CAMBIO DE CUSTODIO' THEN 'Custodio cambiado: de ' || coalesce(p_de, 'nadie')
                                           || ' a ' || coalesce(v_a, 'nadie')
            WHEN 'A BODEGA' THEN 'Enviado a ' || v_a || ' (lo tenía ' || coalesce(p_de, 'nadie') || ')'
            WHEN 'A REPARACIÓN' THEN 'Enviado a reparación'
            WHEN 'REPARADO' THEN 'Reparado'
            WHEN 'BAJA' THEN 'Dado de baja'
          END || coalesce(': ' || nullif(btrim(p_motivo), ''), ''),
          p_pc);
  RETURN v_id;
END;
$$;

-- 8. Ingresa un equipo nuevo con su custodio y devuelve su número. p_datos: {codigo, serial,
-- nombre, tipo, propiedad, marca, modelo, procesador, memoria, almacenamiento, sistema, ip, mac,
-- reparto_id}. El reparto hace falta si el custodio no es del escalafón.
CREATE FUNCTION ingresar_equipo(p_datos JSONB, p_custodio JSONB, p_motivo TEXT, p_usuario TEXT,
                                p_pc TEXT) RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_codigo  TEXT := nullif(upper(regexp_replace(btrim(p_datos ->> 'codigo'), '\s+', ' ', 'g')), '');
  v_serial  TEXT := nullif(upper(btrim(p_datos ->> 'serial')), '');
  v_reparto INT := (p_datos ->> 'reparto_id')::INT;
  v_id      INT;
BEGIN
  IF v_codigo IS NULL AND v_serial IS NULL THEN
    RAISE EXCEPTION 'Escriba el código del bien o la serie: sin ninguno de los dos no se puede reconocer el equipo después.';
  END IF;
  IF v_codigo IS NOT NULL AND EXISTS (SELECT 1 FROM equipos WHERE codigo = v_codigo) THEN
    RAISE EXCEPTION 'El código del bien % ya es de otro equipo: búsquelo en el panel.', v_codigo;
  END IF;
  IF v_serial IS NOT NULL AND EXISTS (SELECT 1 FROM equipos WHERE serial = v_serial) THEN
    RAISE EXCEPTION 'La serie % ya es de otro equipo: búsquelo en el panel.', v_serial;
  END IF;
  -- Con una persona del escalafón, el reparto sale de ella
  IF v_reparto IS NULL AND nullif(btrim(p_custodio ->> 'cedula'), '') IS NOT NULL THEN
    SELECT reparto_id INTO v_reparto FROM personal WHERE cedula = btrim(p_custodio ->> 'cedula');
  END IF;
  IF v_reparto IS NULL THEN
    RAISE EXCEPTION 'Elija el reparto del equipo.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM repartos WHERE id = v_reparto) THEN
    RAISE EXCEPTION 'No existe ese reparto.';
  END IF;

  INSERT INTO equipos (codigo, reparto_id, serial, nombre, tipo, propiedad, marca, modelo,
                       procesador, memoria, almacenamiento, sistema, ip, mac)
  VALUES (v_codigo, v_reparto, v_serial,
          left(nullif(upper(btrim(p_datos ->> 'nombre')), ''), 120),
          left(nullif(upper(btrim(p_datos ->> 'tipo')), ''), 30),
          coalesce(nullif(upper(btrim(p_datos ->> 'propiedad')), ''), 'INSTITUCIONAL'),
          nullif(upper(btrim(p_datos ->> 'marca')), ''),
          left(nullif(btrim(p_datos ->> 'modelo'), ''), 120),
          left(nullif(btrim(p_datos ->> 'procesador'), ''), 120),
          left(nullif(btrim(p_datos ->> 'memoria'), ''), 60),
          left(nullif(btrim(p_datos ->> 'almacenamiento'), ''), 60),
          left(nullif(btrim(p_datos ->> 'sistema'), ''), 120),
          left(nullif(btrim(p_datos ->> 'ip'), ''), 45),
          left(nullif(upper(btrim(p_datos ->> 'mac')), ''), 30))
  RETURNING id INTO v_id;

  PERFORM poner_custodio(v_id, p_custodio);
  -- El reparto elegido manda sobre el de la persona
  IF (p_datos ->> 'reparto_id') IS NOT NULL THEN
    UPDATE equipos SET reparto_id = v_reparto WHERE id = v_id;
  END IF;
  PERFORM anotar_movimiento(v_id, 'INGRESO', NULL, NULL, p_motivo, p_usuario, p_pc);
  RETURN v_id;
END;
$$;

-- 9. Mueve un equipo y devuelve el número del movimiento (el del acta). p_tipo:
--   CAMBIO DE CUSTODIO  p_custodio con el nuevo custodio (ver poner_custodio) y motivo
--   A BODEGA            pasa a BODEGA TICS
--   A REPARACIÓN        queda en reparación, a nombre del mismo custodio
--   REPARADO            sale de reparación
--   BAJA                se da de baja, con motivo (la app solo lo deja al administrador)
CREATE FUNCTION mover_equipo(p_equipo INT, p_tipo TEXT, p_custodio JSONB, p_motivo TEXT,
                             p_usuario TEXT, p_pc TEXT) RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_e      equipos%ROWTYPE;
  v_de     TEXT;
  v_de_ced TEXT;
  v_motivo TEXT := nullif(btrim(p_motivo), '');
BEGIN
  SELECT * INTO v_e FROM equipos WHERE id = p_equipo FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe ese equipo.';
  END IF;
  IF v_e.estado = 'BAJA' THEN
    RAISE EXCEPTION 'El equipo está dado de baja: ya no se puede mover.';
  END IF;
  v_de := custodio_equipo(v_e);
  v_de_ced := v_e.responsable_cedula;

  CASE p_tipo
    WHEN 'CAMBIO DE CUSTODIO' THEN
      IF v_e.en_reparacion THEN
        RAISE EXCEPTION 'El equipo está en reparación: primero márquelo como reparado.';
      END IF;
      IF v_motivo IS NULL THEN
        RAISE EXCEPTION 'Escriba el motivo del cambio de custodio.';
      END IF;
      PERFORM poner_custodio(p_equipo, coalesce(p_custodio, '{}'::JSONB));
      SELECT * INTO v_e FROM equipos WHERE id = p_equipo;
      IF custodio_equipo(v_e) IS NOT DISTINCT FROM v_de THEN
        RAISE EXCEPTION 'Ese ya es el custodio del equipo.';
      END IF;
    WHEN 'A BODEGA' THEN
      IF v_e.en_reparacion THEN
        RAISE EXCEPTION 'El equipo está en reparación: primero márquelo como reparado.';
      END IF;
      IF situacion_equipo(v_e) = 'EN BODEGA' THEN
        RAISE EXCEPTION 'El equipo ya está en la bodega.';
      END IF;
      PERFORM poner_custodio(p_equipo,
        jsonb_build_object('ubicacion_id', (SELECT id FROM ubicaciones WHERE nombre = 'BODEGA TICS')));
    WHEN 'A REPARACIÓN' THEN
      IF v_e.en_reparacion THEN
        RAISE EXCEPTION 'El equipo ya está en reparación.';
      END IF;
      UPDATE equipos SET en_reparacion = true, actualizado_en = now() WHERE id = p_equipo;
    WHEN 'REPARADO' THEN
      IF NOT v_e.en_reparacion THEN
        RAISE EXCEPTION 'El equipo no está en reparación.';
      END IF;
      UPDATE equipos SET en_reparacion = false, actualizado_en = now() WHERE id = p_equipo;
    WHEN 'BAJA' THEN
      IF v_motivo IS NULL THEN
        RAISE EXCEPTION 'Escriba el motivo de la baja.';
      END IF;
      UPDATE equipos SET estado = 'BAJA', en_reparacion = false, actualizado_en = now()
      WHERE id = p_equipo;
    ELSE
      RAISE EXCEPTION 'Movimiento desconocido: %.', p_tipo;
  END CASE;

  RETURN anotar_movimiento(p_equipo, p_tipo, v_de, v_de_ced, v_motivo, p_usuario, p_pc);
END;
$$;

-- 10. Equipos sin responsable (035) y Altas (037) también dejan su movimiento
CREATE OR REPLACE FUNCTION asignar_responsable(p_equipo INT, p_cedula TEXT, p_pc TEXT) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_e  equipos%ROWTYPE;
  v_de TEXT;
BEGIN
  SELECT * INTO v_e FROM equipos WHERE id = p_equipo FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe ese equipo.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM personal WHERE cedula = p_cedula) THEN
    RAISE EXCEPTION 'Esa cédula no consta en el escalafón.';
  END IF;
  IF v_e.responsable_cedula IS NOT DISTINCT FROM p_cedula THEN
    RETURN;
  END IF;
  v_de := custodio_equipo(v_e);
  PERFORM poner_custodio(p_equipo, jsonb_build_object('cedula', p_cedula));
  PERFORM anotar_movimiento(p_equipo, 'CAMBIO DE CUSTODIO', v_de, v_e.responsable_cedula,
                            'Asignado en Equipos sin responsable', 'ADMINISTRADOR', p_pc);
END;
$$;

CREATE OR REPLACE FUNCTION registrar_equipo(p_cedula TEXT, p_datos JSONB, p_pc TEXT) RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_persona personal%ROWTYPE;
  v_codigo  TEXT := nullif(upper(regexp_replace(btrim(p_datos ->> 'codigo'), '\s+', ' ', 'g')), '');
  v_id      INT;
BEGIN
  SELECT * INTO v_persona FROM personal WHERE cedula = btrim(p_cedula);
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Esa cédula no consta en el escalafón.';
  END IF;
  IF v_codigo IS NOT NULL AND EXISTS (SELECT 1 FROM equipos WHERE codigo = v_codigo) THEN
    RAISE EXCEPTION 'El código del bien % ya es de otro equipo del inventario: elíjalo con "Otro equipo".', v_codigo;
  END IF;

  INSERT INTO equipos (codigo, reparto_id, directoria_id, seccion_id, responsable_cedula, serial,
                       nombre, tipo, propiedad, marca, modelo, procesador, memoria, almacenamiento,
                       sistema, ip, mac)
  VALUES (v_codigo, v_persona.reparto_id, v_persona.directoria_id, v_persona.seccion_id,
          v_persona.cedula,
          nullif(upper(btrim(p_datos ->> 'serial')), ''),
          left(nullif(upper(btrim(p_datos ->> 'nombre')), ''), 120),
          left(nullif(upper(btrim(p_datos ->> 'tipo')), ''), 30),
          coalesce(nullif(upper(btrim(p_datos ->> 'propiedad')), ''), 'INSTITUCIONAL'),
          nullif(upper(btrim(p_datos ->> 'marca')), ''),
          left(nullif(btrim(p_datos ->> 'modelo'), ''), 120),
          left(nullif(btrim(p_datos ->> 'procesador'), ''), 120),
          left(nullif(btrim(p_datos ->> 'memoria'), ''), 60),
          left(nullif(btrim(p_datos ->> 'almacenamiento'), ''), 60),
          left(nullif(btrim(p_datos ->> 'sistema'), ''), 120),
          left(nullif(btrim(p_datos ->> 'ip'), ''), 45),
          left(nullif(upper(btrim(p_datos ->> 'mac')), ''), 30))
  RETURNING id INTO v_id;

  -- El movimiento deja también la nota del historial
  INSERT INTO equipos_movimientos (equipo_id, tipo, a_custodio, a_cedula, motivo, usuario, pc)
  VALUES (v_id, 'INGRESO', (SELECT custodio_equipo(e) FROM equipos e WHERE e.id = v_id),
          v_persona.cedula, 'Registrado desde Altas: no estaba en el inventario', 'ALTAS', p_pc);
  INSERT INTO equipos_historial (equipo_id, nota, pc)
  VALUES (v_id, 'Registrado desde Altas: no estaba en el inventario', p_pc);
  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION agregar_ubicacion(TEXT), poner_custodio(INT, JSONB),
  anotar_movimiento(INT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT),
  ingresar_equipo(JSONB, JSONB, TEXT, TEXT, TEXT), mover_equipo(INT, TEXT, JSONB, TEXT, TEXT, TEXT)
  FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('041_panel_de_equipos');

COMMIT;
