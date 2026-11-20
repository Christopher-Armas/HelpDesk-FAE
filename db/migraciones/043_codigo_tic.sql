-- Migracion 043: el codigo TIC de cada equipo, la conexion y el Directorio Activo (pedido de
-- Christopher, 2026-11-16, al revisar la matriz de equipos del edificio).
-- - TICs quiere su propio codigo para controlar los equipos: muchos no tienen codigo del bien ni
--   serie (117 de 321 en la matriz). El sistema genera uno para cada equipo, "TIC-00001",
--   correlativo, unico, que nunca cambia ni se reutiliza. Los equipos que ya existen reciben el
--   suyo en el orden en que se ingresaron.
-- - Con el codigo TIC todo equipo queda identificado: ingresar y corregir ya no exigen el codigo
--   del bien ni la serie (si se escriben, siguen sin poder repetirse).
-- - equipos.conexion (CABLE, WIFI o SIN RED) y equipos.directorio_activo (AGREGADO o PENDIENTE):
--   datos del equipo que usa TICs y que no se repiten en otro lado.
-- Requiere 001 a 042. Ejecutar una sola vez, como postgres, y despues usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/043_codigo_tic.sql

BEGIN;

-- 1. El codigo TIC
CREATE SEQUENCE equipos_codigo_tic_seq;
ALTER TABLE equipos ADD COLUMN codigo_tic VARCHAR(9);
UPDATE equipos e
SET codigo_tic = 'TIC-' || lpad(n::TEXT, 5, '0')
FROM (SELECT id, row_number() OVER (ORDER BY creado_en, id) AS n FROM equipos) o
WHERE o.id = e.id;
SELECT setval('equipos_codigo_tic_seq', coalesce((SELECT count(*) FROM equipos), 0) + 1, false);
ALTER TABLE equipos ALTER COLUMN codigo_tic
  SET DEFAULT 'TIC-' || lpad(nextval('equipos_codigo_tic_seq')::TEXT, 5, '0');
ALTER TABLE equipos ALTER COLUMN codigo_tic SET NOT NULL;
ALTER TABLE equipos ADD CONSTRAINT equipos_codigo_tic_unico UNIQUE (codigo_tic);
ALTER SEQUENCE equipos_codigo_tic_seq OWNED BY equipos.codigo_tic;

-- El codigo TIC no se cambia nunca (va pegado en el equipo)
CREATE FUNCTION codigo_tic_fijo() RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.codigo_tic IS DISTINCT FROM OLD.codigo_tic THEN
    RAISE EXCEPTION 'El código TIC de un equipo no se puede cambiar.';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER equipos_codigo_tic_fijo BEFORE UPDATE OF codigo_tic ON equipos
  FOR EACH ROW EXECUTE FUNCTION codigo_tic_fijo();

-- 2. Conexion y Directorio Activo
ALTER TABLE equipos ADD COLUMN conexion VARCHAR(7)
  CONSTRAINT equipo_conexion CHECK (conexion IN ('CABLE', 'WIFI', 'SIN RED'));
ALTER TABLE equipos ADD COLUMN directorio_activo VARCHAR(9)
  CONSTRAINT equipo_directorio_activo CHECK (directorio_activo IN ('AGREGADO', 'PENDIENTE'));

-- Revisa un valor de una lista cerrada con un mensaje claro (uso interno)
CREATE FUNCTION valor_de_lista(p_valor TEXT, p_lista TEXT[], p_que TEXT) RETURNS TEXT
LANGUAGE plpgsql IMMUTABLE
AS $$
DECLARE
  v TEXT := nullif(upper(btrim(p_valor)), '');
BEGIN
  IF v IS NOT NULL AND NOT v = ANY (p_lista) THEN
    RAISE EXCEPTION '% debe ser %.', p_que, array_to_string(p_lista, ', ');
  END IF;
  RETURN v;
END;
$$;

-- 3. La ficha con los datos nuevos (para el antes y el despues de editar_equipo)
CREATE OR REPLACE FUNCTION ficha_equipo(e equipos) RETURNS JSONB
LANGUAGE sql STABLE
SET search_path FROM CURRENT
AS $$
  SELECT jsonb_build_object('codigo', e.codigo, 'serial', e.serial, 'nombre', e.nombre,
    'usuario', e.usuario, 'correo', e.correo, 'tipo', e.tipo, 'propiedad', e.propiedad,
    'marca', e.marca, 'modelo', e.modelo, 'mac', e.mac, 'ip', e.ip,
    'almacenamiento', e.almacenamiento, 'memoria', e.memoria, 'procesador', e.procesador,
    'sistema', e.sistema, 'conexion', e.conexion, 'directorio_activo', e.directorio_activo,
    'reparto', (SELECT nombre FROM repartos WHERE id = e.reparto_id),
    'directoria', (SELECT nombre FROM directorias WHERE id = e.directoria_id),
    'seccion', (SELECT nombre FROM secciones WHERE id = e.seccion_id))
$$;

-- 4. Ingresar: sin exigir codigo ni serie; con conexion y Directorio Activo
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
  v_id      INT;
BEGIN
  IF v_codigo IS NOT NULL AND EXISTS (SELECT 1 FROM equipos WHERE codigo = v_codigo) THEN
    RAISE EXCEPTION 'El código del bien % ya es de otro equipo: búsquelo en el panel.', v_codigo;
  END IF;
  IF v_serial IS NOT NULL AND EXISTS (SELECT 1 FROM equipos WHERE serial = v_serial) THEN
    RAISE EXCEPTION 'La serie % ya es de otro equipo: búsquelo en el panel.', v_serial;
  END IF;
  -- Con una persona del escalafon, el reparto sale de ella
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
                       directorio_activo)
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
          v_conexion, v_da)
  RETURNING id INTO v_id;

  PERFORM poner_custodio(v_id, p_custodio);
  -- El reparto, la directoria y la seccion elegidos mandan sobre los de la persona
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

-- 5. Corregir: sin exigir codigo ni serie; con conexion y Directorio Activo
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

REVOKE ALL ON FUNCTION valor_de_lista(TEXT, TEXT[], TEXT) FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('043_codigo_tic');

COMMIT;
