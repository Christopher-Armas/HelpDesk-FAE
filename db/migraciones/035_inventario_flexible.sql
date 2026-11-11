-- Migración 035: cargar el inventario desde cualquier Excel (pedido de Christopher, 2026-11-10).
-- El inventario llega de muchas formas (OCS Inventory, la matriz del COSIBER, la de activos de
-- información, una hecha a mano) y no siempre trae el código del bien: OCS no lo conoce y en los
-- equipos viejos muchas veces tampoco hay serie. Por eso:
-- - equipos: cada equipo tiene su número (id). El código del bien (sticker) pasa a ser opcional,
--   pero sigue siendo único y sigue uniendo los tickets con su equipo (tickets.equipo_codigo, 022).
-- - Un equipo del archivo se reconoce con lo que traiga, en este orden: el código del bien, la
--   serie, la MAC y el nombre del equipo (este último solo dentro del mismo reparto).
-- - Lo que el archivo no trae no borra lo que ya estaba: una carga de OCS no quita la ubicación que
--   vino en la matriz, ni el código del bien que se puso a mano.
-- - equipos.otros: las columnas del archivo que no se relacionaron con ningún dato.
-- - formatos_inventario: cómo se relacionan las columnas de cada tipo de archivo, con un nombre.
-- - asignar_responsable recibe el número del equipo y no su código.
-- Requiere 001 a 034. Ejecutar una sola vez, como postgres, y después usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/035_inventario_flexible.sql

BEGIN;

-- Las cargas que se prepararon y nunca se aplicaron ya no sirven (la tabla de paso cambia)
DELETE FROM cargas_inventario WHERE aplicada_en IS NULL;

DROP FUNCTION preparar_inventario(TEXT, INT, JSONB, INT, TEXT, TEXT);
DROP FUNCTION aplicar_inventario(INT);
DROP FUNCTION vista_previa_inventario(INT);
DROP FUNCTION clasificar_inventario(INT);
DROP FUNCTION descartar_inventario(INT);
DROP FUNCTION asignar_responsable(TEXT, TEXT, TEXT);
DROP FUNCTION datos_equipo(inventario_nuevo);
DROP FUNCTION datos_equipo(equipos);
DROP TABLE inventario_nuevo;

-- 1. Cada equipo con su número; el código del bien, opcional y único
ALTER TABLE equipos ADD COLUMN id INT GENERATED ALWAYS AS IDENTITY;
ALTER TABLE equipos ADD COLUMN otros JSONB;

ALTER TABLE equipos_historial ADD COLUMN equipo_id INT;
UPDATE equipos_historial h SET equipo_id = e.id FROM equipos e WHERE e.codigo = h.codigo;
-- Al quitar la columna se va también su clave foránea al código
ALTER TABLE equipos_historial DROP COLUMN codigo;

ALTER TABLE equipos DROP CONSTRAINT equipos_pkey;
ALTER TABLE equipos ADD PRIMARY KEY (id);
ALTER TABLE equipos ALTER COLUMN codigo DROP NOT NULL;
ALTER TABLE equipos ADD CONSTRAINT equipos_codigo_unico UNIQUE (codigo);
-- equipo_codigo_formato sigue: con el código vacío (NULL) se cumple sola

ALTER TABLE equipos_historial ALTER COLUMN equipo_id SET NOT NULL;
ALTER TABLE equipos_historial ADD FOREIGN KEY (equipo_id) REFERENCES equipos (id);
CREATE INDEX ON equipos_historial (equipo_id);
CREATE INDEX equipos_nombre ON equipos (upper(nombre));

-- 2. Tabla de paso: los equipos del archivo mientras se revisan, uno por fila del archivo
CREATE TABLE inventario_nuevo (
  carga_id           INT NOT NULL REFERENCES cargas_inventario (id) ON DELETE CASCADE,
  fila               INT NOT NULL,
  -- El equipo que ya existe y que corresponde a esta fila; NULL si es nuevo
  equipo_id          INT REFERENCES equipos (id),
  codigo             VARCHAR(30),
  responsable_cedula VARCHAR(10),
  responsable_texto  VARCHAR(150),
  serial             VARCHAR(80),
  marca              VARCHAR(80),
  modelo             VARCHAR(120),
  nombre             VARCHAR(120),
  mac                VARCHAR(30),
  ip                 VARCHAR(45),
  sistema            VARCHAR(120),
  almacenamiento     VARCHAR(60),
  procesador         VARCHAR(120),
  memoria            VARCHAR(60),
  ubicacion          VARCHAR(100),
  area               VARCHAR(100),
  otros              JSONB,
  PRIMARY KEY (carga_id, fila)
);

-- 3. Formatos de archivo: a qué título va cada dato ({"serial": "NUMERODESERIE"}). Los títulos van
-- sin tildes, espacios ni signos, como los compara la app.
CREATE TABLE formatos_inventario (
  id             INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre         VARCHAR(80) NOT NULL UNIQUE CHECK (btrim(nombre) <> ''),
  mapeo          JSONB NOT NULL,
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Guarda un formato o, si ya hay uno con ese nombre, lo reemplaza
CREATE FUNCTION guardar_formato_inventario(p_nombre TEXT, p_mapeo JSONB) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
BEGIN
  IF btrim(coalesce(p_nombre, '')) = '' THEN
    RAISE EXCEPTION 'Póngale un nombre al formato.';
  END IF;
  IF jsonb_typeof(p_mapeo) IS DISTINCT FROM 'object' OR p_mapeo = '{}'::JSONB THEN
    RAISE EXCEPTION 'El formato no relaciona ninguna columna.';
  END IF;
  INSERT INTO formatos_inventario (nombre, mapeo)
  VALUES (left(btrim(p_nombre), 80), p_mapeo)
  ON CONFLICT (nombre) DO UPDATE SET mapeo = EXCLUDED.mapeo, actualizado_en = now();
END;
$$;

-- Los datos que se comparan. Del archivo se quitan los vacíos (jsonb_strip_nulls al usarlos): lo
-- que el archivo no trae no cambia nada.
CREATE FUNCTION datos_equipo(e inventario_nuevo) RETURNS JSONB
LANGUAGE sql IMMUTABLE
AS $$
  SELECT jsonb_build_object('codigo', e.codigo, 'serial', e.serial, 'marca', e.marca,
    'modelo', e.modelo, 'nombre', e.nombre, 'mac', e.mac, 'ip', e.ip, 'sistema', e.sistema,
    'almacenamiento', e.almacenamiento, 'procesador', e.procesador, 'memoria', e.memoria,
    'ubicacion', e.ubicacion, 'area', e.area, 'responsable_texto', e.responsable_texto)
$$;

CREATE FUNCTION datos_equipo(e equipos) RETURNS JSONB
LANGUAGE sql IMMUTABLE
AS $$
  SELECT jsonb_build_object('codigo', e.codigo, 'serial', e.serial, 'marca', e.marca,
    'modelo', e.modelo, 'nombre', e.nombre, 'mac', e.mac, 'ip', e.ip, 'sistema', e.sistema,
    'almacenamiento', e.almacenamiento, 'procesador', e.procesador, 'memoria', e.memoria,
    'ubicacion', e.ubicacion, 'area', e.area, 'responsable_texto', e.responsable_texto)
$$;

-- Los otros datos del equipo después de la carga: los de antes con los del archivo encima
CREATE FUNCTION otros_despues(p_antes JSONB, p_archivo JSONB) RETURNS JSONB
LANGUAGE sql IMMUTABLE
AS $$ SELECT nullif(coalesce(p_antes, '{}'::JSONB) || coalesce(p_archivo, '{}'::JSONB), '{}'::JSONB) $$;

-- Carga las filas del archivo (ya revisadas por la app) en la tabla de paso y busca qué equipo ya
-- existente es cada una. p_filas: [{fila, codigo, responsable_cedula, responsable_texto, serial,
-- marca, modelo, nombre, mac, ip, sistema, almacenamiento, procesador, memoria, ubicacion, area,
-- otros}, ...]. Devuelve el número de la carga.
CREATE FUNCTION preparar_inventario(p_archivo TEXT, p_reparto INT, p_filas JSONB,
  p_errores INT, p_admin TEXT, p_pc TEXT) RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_carga INT;
  v_repetidas INT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM repartos WHERE id = p_reparto) THEN
    RAISE EXCEPTION 'Elija el reparto de los equipos.';
  END IF;
  IF jsonb_array_length(coalesce(p_filas, '[]')) = 0 THEN
    RAISE EXCEPTION 'El archivo no tiene ningún equipo válido.';
  END IF;
  DELETE FROM cargas_inventario WHERE aplicada_en IS NULL;

  INSERT INTO cargas_inventario (archivo, reparto_id, administrador, pc, filas_validas, filas_con_error)
  VALUES (btrim(p_archivo), p_reparto, btrim(p_admin), p_pc, jsonb_array_length(p_filas), p_errores)
  RETURNING id INTO v_carga;

  INSERT INTO inventario_nuevo (carga_id, fila, codigo, responsable_cedula, responsable_texto,
    serial, marca, modelo, nombre, mac, ip, sistema, almacenamiento, procesador, memoria,
    ubicacion, area, otros)
  SELECT v_carga, f.fila,
         nullif(upper(regexp_replace(btrim(f.codigo), '\s+', ' ', 'g')), ''),
         -- La cédula solo si es de alguien del escalafón
         (SELECT p.cedula FROM personal p WHERE p.cedula = btrim(f.responsable_cedula)),
         nullif(btrim(f.responsable_texto), ''), nullif(btrim(f.serial), ''),
         nullif(btrim(f.marca), ''), nullif(btrim(f.modelo), ''), nullif(btrim(f.nombre), ''),
         nullif(btrim(f.mac), ''), nullif(btrim(f.ip), ''), nullif(btrim(f.sistema), ''),
         nullif(btrim(f.almacenamiento), ''), nullif(btrim(f.procesador), ''),
         nullif(btrim(f.memoria), ''), nullif(btrim(f.ubicacion), ''), nullif(btrim(f.area), ''),
         nullif(f.otros, '{}'::JSONB)
  FROM jsonb_to_recordset(p_filas) AS f(fila INT, codigo TEXT, responsable_cedula TEXT,
    responsable_texto TEXT, serial TEXT, marca TEXT, modelo TEXT, nombre TEXT, mac TEXT, ip TEXT,
    sistema TEXT, almacenamiento TEXT, procesador TEXT, memoria TEXT, ubicacion TEXT, area TEXT,
    otros JSONB);

  -- Qué equipo ya existente es cada fila: por código del bien, serie, MAC o nombre (en el reparto)
  UPDATE inventario_nuevo n
  SET equipo_id = coalesce(
    (SELECT e.id FROM equipos e WHERE e.codigo = n.codigo),
    (SELECT e.id FROM equipos e WHERE e.serial = n.serial ORDER BY e.id LIMIT 1),
    (SELECT e.id FROM equipos e WHERE e.mac = n.mac ORDER BY e.id LIMIT 1),
    (SELECT e.id FROM equipos e
     WHERE upper(e.nombre) = upper(n.nombre) AND e.reparto_id = p_reparto ORDER BY e.id LIMIT 1))
  WHERE n.carga_id = v_carga;

  -- Si dos filas resultan ser el mismo equipo (una por código y otra por serie, por ejemplo), vale
  -- la primera y las otras cuentan como filas con error
  DELETE FROM inventario_nuevo n
  WHERE n.carga_id = v_carga AND n.equipo_id IS NOT NULL
    AND EXISTS (SELECT 1 FROM inventario_nuevo m
                WHERE m.carga_id = v_carga AND m.equipo_id = n.equipo_id AND m.fila < n.fila);
  GET DIAGNOSTICS v_repetidas = ROW_COUNT;
  -- Lo mismo con un código del bien que aparece en dos filas
  DELETE FROM inventario_nuevo n
  WHERE n.carga_id = v_carga AND n.codigo IS NOT NULL
    AND EXISTS (SELECT 1 FROM inventario_nuevo m
                WHERE m.carga_id = v_carga AND m.codigo = n.codigo AND m.fila < n.fila);
  IF v_repetidas > 0 OR FOUND THEN
    UPDATE cargas_inventario
    SET filas_validas = (SELECT count(*) FROM inventario_nuevo WHERE carga_id = v_carga),
        filas_con_error = p_errores + jsonb_array_length(p_filas)
                          - (SELECT count(*) FROM inventario_nuevo WHERE carga_id = v_carga)
    WHERE id = v_carga;
  END IF;
  RETURN v_carga;
END;
$$;

-- Qué le pasa a cada fila de la carga: NUEVO, ACTUALIZADO o SIN CAMBIOS, con el detalle
CREATE FUNCTION clasificar_inventario(p_carga INT)
RETURNS TABLE (fila INT, equipo_id INT, codigo VARCHAR, serial VARCHAR, mac VARCHAR,
               nombre VARCHAR, accion TEXT, detalle TEXT, responsable_cedula VARCHAR,
               responsable_texto VARCHAR)
LANGUAGE sql STABLE
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
  SELECT n.fila, e.id, coalesce(n.codigo, e.codigo), coalesce(n.serial, e.serial),
         coalesce(n.mac, e.mac), coalesce(n.nombre, e.nombre),
         CASE WHEN e.id IS NULL THEN 'NUEVO'
              WHEN e.reparto_id <> c.reparto_id
                OR cambios_entre(datos_equipo(e), jsonb_strip_nulls(datos_equipo(n))) IS NOT NULL
                OR otros_despues(e.otros, n.otros) IS DISTINCT FROM e.otros
                OR (n.responsable_cedula IS NOT NULL
                    AND n.responsable_cedula IS DISTINCT FROM e.responsable_cedula)
                OR e.estado = 'BAJA'
                THEN 'ACTUALIZADO'
              ELSE 'SIN CAMBIOS' END,
         CASE WHEN e.id IS NOT NULL THEN nullif(concat_ws('; ',
           CASE WHEN e.reparto_id <> c.reparto_id
                THEN 'pasa del reparto ' || (SELECT nombre FROM repartos WHERE id = e.reparto_id) END,
           CASE WHEN e.estado = 'BAJA' THEN 'estaba dado de baja' END,
           (SELECT string_agg(k, ', ' ORDER BY k)
            FROM jsonb_object_keys(cambios_entre(datos_equipo(e),
                                                 jsonb_strip_nulls(datos_equipo(n)))) k),
           CASE WHEN otros_despues(e.otros, n.otros) IS DISTINCT FROM e.otros
                THEN 'otros datos' END,
           CASE WHEN n.responsable_cedula IS NOT NULL
                 AND n.responsable_cedula IS DISTINCT FROM e.responsable_cedula
                THEN 'responsable' END), '') END,
         coalesce(n.responsable_cedula, e.responsable_cedula), n.responsable_texto
  FROM inventario_nuevo n
  JOIN cargas_inventario c ON c.id = n.carga_id
  LEFT JOIN equipos e ON e.id = n.equipo_id
  WHERE n.carga_id = p_carga
$$;

CREATE FUNCTION vista_previa_inventario(p_carga INT) RETURNS JSONB
LANGUAGE plpgsql STABLE
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_carga cargas_inventario%ROWTYPE;
BEGIN
  SELECT * INTO v_carga FROM cargas_inventario WHERE id = p_carga AND aplicada_en IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Esa carga no existe o ya se aplicó. Vuelva a elegir el archivo.';
  END IF;
  RETURN (
    SELECT jsonb_build_object(
      'carga', p_carga,
      'filasValidas', v_carga.filas_validas,
      'filasConError', v_carga.filas_con_error,
      'nuevos', count(*) FILTER (WHERE accion = 'NUEVO'),
      'actualizados', count(*) FILTER (WHERE accion = 'ACTUALIZADO'),
      'sinCambios', count(*) FILTER (WHERE accion = 'SIN CAMBIOS'),
      'sinResponsable', count(*) FILTER (WHERE responsable_cedula IS NULL),
      'sinSerie', count(*) FILTER (WHERE serial IS NULL),
      -- Equipos del reparto que ya estaban y no vienen en el archivo (no se tocan)
      'noAparecen', (SELECT count(*) FROM equipos e
                     WHERE e.reparto_id = v_carga.reparto_id AND e.estado = 'ACTIVO'
                       AND NOT EXISTS (SELECT 1 FROM inventario_nuevo n
                                       WHERE n.carga_id = p_carga AND n.equipo_id = e.id)))
    FROM clasificar_inventario(p_carga));
END;
$$;

-- Aplica la carga en una sola transacción: actualiza los que cambiaron y crea los nuevos. Lo que el
-- archivo no trae se conserva (también el responsable asignado a mano).
CREATE FUNCTION aplicar_inventario(p_carga INT) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_resumen JSONB := vista_previa_inventario(p_carga);
  v_carga   cargas_inventario%ROWTYPE;
  -- Qué cambia se decide antes de tocar nada
  v_cambian INT[] := ARRAY(SELECT fila FROM clasificar_inventario(p_carga) WHERE accion = 'ACTUALIZADO');
BEGIN
  SELECT * INTO v_carga FROM cargas_inventario WHERE id = p_carga FOR UPDATE;

  -- Historial de lo que cambia, antes de cambiarlo
  INSERT INTO equipos_historial (equipo_id, nota, cambios, pc)
  SELECT e.id, 'Carga de inventario: ' || v_carga.archivo,
         coalesce(cambios_entre(datos_equipo(e), jsonb_strip_nulls(datos_equipo(n))), '{}'::JSONB)
           || CASE WHEN e.reparto_id <> v_carga.reparto_id
                   THEN jsonb_build_object('reparto', jsonb_build_object(
                          'antes', (SELECT nombre FROM repartos WHERE id = e.reparto_id),
                          'despues', (SELECT nombre FROM repartos WHERE id = v_carga.reparto_id)))
                   ELSE '{}'::JSONB END
           || CASE WHEN n.responsable_cedula IS NOT NULL
                    AND n.responsable_cedula IS DISTINCT FROM e.responsable_cedula
                   THEN jsonb_build_object('responsable_cedula', jsonb_build_object(
                          'antes', e.responsable_cedula, 'despues', n.responsable_cedula))
                   ELSE '{}'::JSONB END
           || CASE WHEN otros_despues(e.otros, n.otros) IS DISTINCT FROM e.otros
                   THEN jsonb_build_object('otros', jsonb_build_object(
                          'antes', e.otros, 'despues', otros_despues(e.otros, n.otros)))
                   ELSE '{}'::JSONB END
           || CASE WHEN e.estado = 'BAJA'
                   THEN '{"estado": {"antes": "BAJA", "despues": "ACTIVO"}}'::JSONB
                   ELSE '{}'::JSONB END,
         v_carga.pc
  FROM inventario_nuevo n
  JOIN equipos e ON e.id = n.equipo_id
  WHERE n.carga_id = p_carga AND n.fila = ANY (v_cambian);

  UPDATE equipos e
  SET reparto_id = v_carga.reparto_id,
      responsable_cedula = coalesce(n.responsable_cedula, e.responsable_cedula),
      responsable_texto = coalesce(n.responsable_texto, e.responsable_texto),
      codigo = coalesce(n.codigo, e.codigo), serial = coalesce(n.serial, e.serial),
      marca = coalesce(n.marca, e.marca), modelo = coalesce(n.modelo, e.modelo),
      nombre = coalesce(n.nombre, e.nombre), mac = coalesce(n.mac, e.mac),
      ip = coalesce(n.ip, e.ip), sistema = coalesce(n.sistema, e.sistema),
      almacenamiento = coalesce(n.almacenamiento, e.almacenamiento),
      procesador = coalesce(n.procesador, e.procesador), memoria = coalesce(n.memoria, e.memoria),
      ubicacion = coalesce(n.ubicacion, e.ubicacion), area = coalesce(n.area, e.area),
      otros = otros_despues(e.otros, n.otros), estado = 'ACTIVO', actualizado_en = now()
  FROM inventario_nuevo n
  WHERE n.carga_id = p_carga AND e.id = n.equipo_id AND n.fila = ANY (v_cambian);

  WITH nuevos AS (
    INSERT INTO equipos (codigo, reparto_id, responsable_cedula, responsable_texto, serial, marca,
                         modelo, nombre, mac, ip, sistema, almacenamiento, procesador, memoria,
                         ubicacion, area, otros)
    SELECT n.codigo, v_carga.reparto_id, n.responsable_cedula, n.responsable_texto, n.serial,
           n.marca, n.modelo, n.nombre, n.mac, n.ip, n.sistema, n.almacenamiento, n.procesador,
           n.memoria, n.ubicacion, n.area, n.otros
    FROM inventario_nuevo n
    WHERE n.carga_id = p_carga AND n.equipo_id IS NULL
    ORDER BY n.fila
    RETURNING id
  )
  INSERT INTO equipos_historial (equipo_id, nota, pc)
  SELECT id, 'Alta por carga de inventario: ' || v_carga.archivo, v_carga.pc FROM nuevos;

  UPDATE cargas_inventario
  SET aplicada_en = now(),
      nuevos = (v_resumen ->> 'nuevos')::INT,
      actualizados = (v_resumen ->> 'actualizados')::INT,
      sin_cambios = (v_resumen ->> 'sinCambios')::INT,
      sin_responsable = (v_resumen ->> 'sinResponsable')::INT
  WHERE id = p_carga;
  DELETE FROM inventario_nuevo WHERE carga_id = p_carga;
  RETURN v_resumen;
END;
$$;

CREATE FUNCTION descartar_inventario(p_carga INT) RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$ DELETE FROM cargas_inventario WHERE id = p_carga AND aplicada_en IS NULL $$;

-- Asigna (o cambia) el responsable de un equipo y lo anota en su historial
CREATE FUNCTION asignar_responsable(p_equipo INT, p_cedula TEXT, p_pc TEXT) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_antes TEXT;
  v_nombre TEXT;
BEGIN
  SELECT responsable_cedula INTO v_antes FROM equipos WHERE id = p_equipo FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe ese equipo.';
  END IF;
  SELECT g.nombre || ' ' || p.nombres INTO v_nombre
  FROM personal p JOIN grados g ON g.id = p.grado_id WHERE p.cedula = p_cedula;
  IF v_nombre IS NULL THEN
    RAISE EXCEPTION 'Esa cédula no consta en el escalafón.';
  END IF;
  IF v_antes IS NOT DISTINCT FROM p_cedula THEN
    RETURN;
  END IF;
  UPDATE equipos SET responsable_cedula = p_cedula, actualizado_en = now() WHERE id = p_equipo;
  INSERT INTO equipos_historial (equipo_id, nota, cambios, pc)
  VALUES (p_equipo, 'Responsable asignado: ' || v_nombre,
          jsonb_build_object('responsable_cedula',
            jsonb_build_object('antes', v_antes, 'despues', p_cedula)),
          p_pc);
END;
$$;

REVOKE ALL ON FUNCTION preparar_inventario(TEXT, INT, JSONB, INT, TEXT, TEXT),
  clasificar_inventario(INT), vista_previa_inventario(INT), aplicar_inventario(INT),
  descartar_inventario(INT), asignar_responsable(INT, TEXT, TEXT),
  guardar_formato_inventario(TEXT, JSONB)
  FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('035_inventario_flexible');

COMMIT;
