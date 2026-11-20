-- Migracion 042: la ficha del equipo con los datos que pide TICs (lista de Christopher,
-- 2026-11-16): nombre del dispositivo, usuario y correo de quien lo usa, marca, MAC, IP, disco,
-- RAM, procesador, y reparto, directoria y seccion.
-- - equipos.usuario y equipos.correo: el usuario con el que se entra a Windows en ese equipo y su
--   correo institucional. Son de quien lo usa, que puede no ser el custodio.
-- - Disco es almacenamiento y RAM es memoria (columnas de la 033).
-- - ingresar_equipo (041) guarda tambien el usuario y el correo.
-- - editar_equipo: corrige los datos de la ficha (por ejemplo, cambio la IP o le subieron la RAM)
--   y anota en el historial que cambio, con el antes y el despues. El custodio no se cambia aqui:
--   eso es un movimiento (mover_equipo, 041).
-- Requiere 001 a 041. Ejecutar una sola vez, como postgres, y despues usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/042_ficha_del_equipo.sql

BEGIN;

ALTER TABLE equipos ADD COLUMN usuario VARCHAR(100);
ALTER TABLE equipos ADD COLUMN correo VARCHAR(150)
  CONSTRAINT equipo_correo_formato CHECK (correo ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$');

-- Revisa el correo antes de guardarlo, con un mensaje claro (uso interno)
CREATE FUNCTION correo_equipo(p_correo TEXT) RETURNS TEXT
LANGUAGE plpgsql IMMUTABLE
AS $$
DECLARE
  v TEXT := nullif(lower(btrim(p_correo)), '');
BEGIN
  IF v IS NOT NULL AND v !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
    RAISE EXCEPTION 'El correo % no es válido (debe ser como nombre@dominio.gob.ec).', v;
  END IF;
  IF length(v) > 150 THEN
    RAISE EXCEPTION 'El correo es muy largo (máximo 150 letras).';
  END IF;
  RETURN v;
END;
$$;

-- Los datos de la ficha, para comparar antes y despues
CREATE FUNCTION ficha_equipo(e equipos) RETURNS JSONB
LANGUAGE sql STABLE
SET search_path FROM CURRENT
AS $$
  SELECT jsonb_build_object('codigo', e.codigo, 'serial', e.serial, 'nombre', e.nombre,
    'usuario', e.usuario, 'correo', e.correo, 'tipo', e.tipo, 'propiedad', e.propiedad,
    'marca', e.marca, 'modelo', e.modelo, 'mac', e.mac, 'ip', e.ip,
    'almacenamiento', e.almacenamiento, 'memoria', e.memoria, 'procesador', e.procesador,
    'sistema', e.sistema,
    'reparto', (SELECT nombre FROM repartos WHERE id = e.reparto_id),
    'directoria', (SELECT nombre FROM directorias WHERE id = e.directoria_id),
    'seccion', (SELECT nombre FROM secciones WHERE id = e.seccion_id))
$$;

-- Ingresar (041) con el usuario y el correo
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
                       modelo, procesador, memoria, almacenamiento, sistema, ip, mac)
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
          left(nullif(upper(btrim(p_datos ->> 'mac')), ''), 30))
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

-- Corrige los datos de la ficha. p_datos trae la ficha completa, como en ingresar_equipo: lo que
-- viene vacio queda vacio. Si nada cambio, no anota nada.
CREATE FUNCTION editar_equipo(p_equipo INT, p_datos JSONB, p_usuario TEXT, p_pc TEXT) RETURNS VOID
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
  IF v_codigo IS NULL AND v_serial IS NULL THEN
    RAISE EXCEPTION 'Deje el código del bien o la serie: sin ninguno de los dos no se puede reconocer el equipo.';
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

REVOKE ALL ON FUNCTION correo_equipo(TEXT), editar_equipo(INT, JSONB, TEXT, TEXT) FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('042_ficha_del_equipo');

COMMIT;
