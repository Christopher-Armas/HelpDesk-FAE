-- Migración 045: el TAG del OCS Inventory en cada equipo y el correo de la persona (pedido de
-- Christopher, 2026-11-17).
-- - equipos.tag_ocs: en el OCS Inventory el TAG es la cédula de quien usa el equipo. En los 200 PC
--   donde ya se instaló el agente se olvidaron de ponerlo y ya no se cambia; desde ahora se pide al
--   ingresar un equipo (la app lo exige si el custodio es una persona). Son 10 cifras de una cédula
--   (la app revisa además el dígito verificador). ingresar_equipo y editar_equipo (043) lo guardan
--   y ficha_equipo lo compara para el historial.
-- - personal.correo: el correo institucional, para que se vea en Altas. Ya existió (027) y se quitó
--   (030) cuando TICs dijo que no se enviarían correos; ahora vuelve solo como dato, sin avisos ni
--   envíos. Se llena con el correo que trae la ficha de los equipos de cada persona (la matriz del
--   edificio) y se cambia con guardar_correo(), que lo anota en personal_historial.
-- Requiere 001 a 044. Ejecutar una sola vez, como postgres, y después usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/045_tag_y_correo.sql

BEGIN;

-- 1. TAG del OCS Inventory
ALTER TABLE equipos ADD COLUMN tag_ocs VARCHAR(10)
  CONSTRAINT equipo_tag_cedula CHECK (tag_ocs ~ '^[0-9]{10}$');

-- Revisa el TAG antes de guardarlo, con un mensaje claro (uso interno)
CREATE FUNCTION tag_de_equipo(p_tag TEXT) RETURNS TEXT
LANGUAGE plpgsql IMMUTABLE
AS $$
DECLARE
  v TEXT := nullif(regexp_replace(coalesce(p_tag, ''), '\s', '', 'g'), '');
BEGIN
  -- Excel y algunos programas le quitan el cero de adelante a la cédula
  IF v ~ '^[0-9]{9}$' THEN
    v := '0' || v;
  END IF;
  IF v IS NOT NULL AND v !~ '^[0-9]{10}$' THEN
    RAISE EXCEPTION 'El TAG % no es una cédula: deben ser 10 cifras.', v;
  END IF;
  RETURN v;
END;
$$;

CREATE OR REPLACE FUNCTION ficha_equipo(e equipos) RETURNS JSONB
LANGUAGE sql STABLE
SET search_path FROM CURRENT
AS $$
  SELECT jsonb_build_object('codigo', e.codigo, 'serial', e.serial, 'nombre', e.nombre,
    'usuario', e.usuario, 'correo', e.correo, 'tipo', e.tipo, 'propiedad', e.propiedad,
    'marca', e.marca, 'modelo', e.modelo, 'mac', e.mac, 'ip', e.ip,
    'almacenamiento', e.almacenamiento, 'memoria', e.memoria, 'procesador', e.procesador,
    'sistema', e.sistema, 'conexion', e.conexion, 'directorio_activo', e.directorio_activo,
    'tag', e.tag_ocs,
    'reparto', (SELECT nombre FROM repartos WHERE id = e.reparto_id),
    'directoria', (SELECT nombre FROM directorias WHERE id = e.directoria_id),
    'seccion', (SELECT nombre FROM secciones WHERE id = e.seccion_id))
$$;

CREATE OR REPLACE FUNCTION ingresar_equipo(p_datos JSONB, p_custodio JSONB, p_motivo TEXT,
                                           p_usuario TEXT, p_pc TEXT) RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_codigo  TEXT := nullif(upper(regexp_replace(btrim(p_datos ->> 'codigo'), '\s+', ' ', 'g')), '');
  v_serial  TEXT := nullif(upper(btrim(p_datos ->> 'serial')), '');
  v_reparto INT := (p_datos ->> 'reparto_id')::INT;
  v_correo  TEXT := correo_equipo(p_datos ->> 'correo');
  v_conexion TEXT := valor_de_lista(p_datos ->> 'conexion', ARRAY['CABLE', 'WIFI', 'SIN RED'],
                                    'La conexión');
  v_da      TEXT := valor_de_lista(p_datos ->> 'directorio_activo', ARRAY['AGREGADO', 'PENDIENTE'],
                                   'El Directorio Activo');
  v_tag     TEXT := tag_de_equipo(p_datos ->> 'tag');
  v_id      INT;
BEGIN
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

  INSERT INTO equipos (codigo, reparto_id, serial, nombre, usuario, correo, tipo, propiedad, marca,
                       modelo, procesador, memoria, almacenamiento, sistema, ip, mac, conexion,
                       directorio_activo, tag_ocs)
  VALUES (v_codigo, v_reparto, v_serial,
          left(nullif(upper(btrim(p_datos ->> 'nombre')), ''), 120),
          left(nullif(btrim(p_datos ->> 'usuario'), ''), 100),
          v_correo,
          left(nullif(upper(btrim(p_datos ->> 'tipo')), ''), 30),
          coalesce(nullif(upper(btrim(p_datos ->> 'propiedad')), ''), 'INSTITUCIONAL'),
          nullif(upper(btrim(p_datos ->> 'marca')), ''),
          left(nullif(btrim(p_datos ->> 'modelo'), ''), 120),
          left(nullif(btrim(p_datos ->> 'procesador'), ''), 120),
          left(nullif(btrim(p_datos ->> 'memoria'), ''), 60),
          left(nullif(btrim(p_datos ->> 'almacenamiento'), ''), 60),
          left(nullif(btrim(p_datos ->> 'sistema'), ''), 120),
          left(nullif(btrim(p_datos ->> 'ip'), ''), 45),
          left(nullif(upper(btrim(p_datos ->> 'mac')), ''), 30),
          v_conexion, v_da, v_tag)
  RETURNING id INTO v_id;

  PERFORM poner_custodio(v_id, p_custodio);
  -- El reparto, la directoría y la sección elegidos mandan sobre los de la persona
  UPDATE equipos
  SET reparto_id = v_reparto,
      directoria_id = coalesce((p_datos ->> 'directoria_id')::INT, directoria_id),
      seccion_id = CASE WHEN (p_datos ->> 'directoria_id') IS NOT NULL
                        THEN (p_datos ->> 'seccion_id')::INT ELSE seccion_id END
  WHERE id = v_id;
  PERFORM anotar_movimiento(v_id, 'INGRESO', NULL, NULL, p_motivo, p_usuario, p_pc);
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION editar_equipo(p_equipo INT, p_datos JSONB, p_usuario TEXT, p_pc TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_e       equipos%ROWTYPE;
  v_antes   JSONB;
  v_cambios JSONB;
  v_codigo  TEXT := nullif(upper(regexp_replace(btrim(p_datos ->> 'codigo'), '\s+', ' ', 'g')), '');
  v_serial  TEXT := nullif(upper(btrim(p_datos ->> 'serial')), '');
  v_reparto INT := (p_datos ->> 'reparto_id')::INT;
BEGIN
  SELECT * INTO v_e FROM equipos WHERE id = p_equipo FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe ese equipo.';
  END IF;
  IF v_e.estado = 'BAJA' THEN
    RAISE EXCEPTION 'El equipo está dado de baja: ya no se puede corregir.';
  END IF;
  IF v_codigo IS NOT NULL AND EXISTS (SELECT 1 FROM equipos WHERE codigo = v_codigo AND id <> p_equipo) THEN
    RAISE EXCEPTION 'El código del bien % ya es de otro equipo.', v_codigo;
  END IF;
  IF v_serial IS NOT NULL AND EXISTS (SELECT 1 FROM equipos WHERE serial = v_serial AND id <> p_equipo) THEN
    RAISE EXCEPTION 'La serie % ya es de otro equipo.', v_serial;
  END IF;
  IF v_reparto IS NULL OR NOT EXISTS (SELECT 1 FROM repartos WHERE id = v_reparto) THEN
    RAISE EXCEPTION 'Elija el reparto del equipo.';
  END IF;

  v_antes := ficha_equipo(v_e);
  UPDATE equipos
  SET codigo = v_codigo, serial = v_serial,
      nombre = left(nullif(upper(btrim(p_datos ->> 'nombre')), ''), 120),
      usuario = left(nullif(btrim(p_datos ->> 'usuario'), ''), 100),
      correo = correo_equipo(p_datos ->> 'correo'),
      tipo = left(nullif(upper(btrim(p_datos ->> 'tipo')), ''), 30),
      propiedad = coalesce(nullif(upper(btrim(p_datos ->> 'propiedad')), ''), 'INSTITUCIONAL'),
      marca = nullif(upper(btrim(p_datos ->> 'marca')), ''),
      modelo = left(nullif(btrim(p_datos ->> 'modelo'), ''), 120),
      procesador = left(nullif(btrim(p_datos ->> 'procesador'), ''), 120),
      memoria = left(nullif(btrim(p_datos ->> 'memoria'), ''), 60),
      almacenamiento = left(nullif(btrim(p_datos ->> 'almacenamiento'), ''), 60),
      sistema = left(nullif(btrim(p_datos ->> 'sistema'), ''), 120),
      ip = left(nullif(btrim(p_datos ->> 'ip'), ''), 45),
      mac = left(nullif(upper(btrim(p_datos ->> 'mac')), ''), 30),
      conexion = valor_de_lista(p_datos ->> 'conexion', ARRAY['CABLE', 'WIFI', 'SIN RED'],
                                'La conexión'),
      directorio_activo = valor_de_lista(p_datos ->> 'directorio_activo',
                                         ARRAY['AGREGADO', 'PENDIENTE'], 'El Directorio Activo'),
      tag_ocs = tag_de_equipo(p_datos ->> 'tag'),
      reparto_id = v_reparto,
      directoria_id = (p_datos ->> 'directoria_id')::INT,
      seccion_id = (p_datos ->> 'seccion_id')::INT
  WHERE id = p_equipo;

  SELECT cambios_entre(v_antes, ficha_equipo(e)) INTO v_cambios FROM equipos e WHERE e.id = p_equipo;
  IF v_cambios IS NULL THEN
    RETURN;
  END IF;
  UPDATE equipos SET actualizado_en = now() WHERE id = p_equipo;
  INSERT INTO equipos_historial (equipo_id, nota, cambios, pc)
  VALUES (p_equipo,
          'Datos corregidos por ' || coalesce(nullif(btrim(p_usuario), ''), 'SIN NOMBRE') || ': '
            || (SELECT string_agg(k, ', ' ORDER BY k) FROM jsonb_object_keys(v_cambios) k),
          v_cambios, p_pc);
END;
$$;

-- 2. El correo de la persona, solo como dato
ALTER TABLE personal
  ADD COLUMN correo VARCHAR(150)
    CONSTRAINT correo_formato
    CHECK (correo IS NULL OR (correo = lower(btrim(correo))
                              AND correo ~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$'));

ALTER TABLE personal_historial DROP CONSTRAINT personal_historial_dato_check;
ALTER TABLE personal_historial ADD CONSTRAINT personal_historial_dato_check
  CHECK (dato IN ('grado', 'reparto', 'telefono', 'directoria', 'seccion', 'subseccion',
                  'correo'));

-- El correo que vino en la ficha de sus equipos (el más reciente, si tiene varios)
UPDATE personal p
SET correo = c.correo
FROM (SELECT DISTINCT ON (responsable_cedula) responsable_cedula, lower(btrim(correo)) AS correo
      FROM equipos
      WHERE responsable_cedula IS NOT NULL
        AND lower(btrim(correo)) ~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$'
      ORDER BY responsable_cedula, actualizado_en DESC, id DESC) c
WHERE p.cedula = c.responsable_cedula;

-- Guarda el correo de una persona (vacío lo quita) y anota el cambio. Devuelve si cambió.
CREATE FUNCTION guardar_correo(p_cedula TEXT, p_correo TEXT, p_pc TEXT) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_antes TEXT;
  v_nuevo TEXT := nullif(lower(btrim(p_correo)), '');
BEGIN
  SELECT correo INTO v_antes FROM personal WHERE cedula = p_cedula FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe la persona con esa cédula.';
  END IF;
  IF v_nuevo IS NOT NULL AND v_nuevo !~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$' THEN
    RAISE EXCEPTION 'El correo % no es válido (debe ser como nombre@fae.mil.ec).', v_nuevo;
  END IF;
  IF v_nuevo IS NOT DISTINCT FROM v_antes THEN
    RETURN false;
  END IF;
  UPDATE personal SET correo = v_nuevo WHERE cedula = p_cedula;
  INSERT INTO personal_historial (cedula, dato, antes, despues, pc)
  VALUES (p_cedula, 'correo', v_antes, v_nuevo, p_pc);
  RETURN true;
END
$$;

REVOKE ALL ON FUNCTION tag_de_equipo(TEXT), guardar_correo(TEXT, TEXT, TEXT) FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('045_tag_y_correo');

COMMIT;
