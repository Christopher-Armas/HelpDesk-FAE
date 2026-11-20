-- Migracion 036: la directoria y la seccion de cada equipo, y completar las del escalafon
-- (pedido de Christopher, 2026-11-10). En el escalafon casi nadie tiene directoria; los inventarios
-- si la traen (UBICACION y AREA ASIGNADA de la plantilla de activos), aunque escrita de muchas
-- formas. La app la reconoce contra el catalogo (024) y la manda con cada fila.
-- - equipos.directoria_id y seccion_id: para las estadisticas del parque por directoria.
-- - Un equipo tambien se reconoce por su IP, como ultimo recurso y solo dentro del mismo reparto.
-- - Al aplicar una carga, a cada responsable encontrado que no tiene directoria en el escalafon se
--   le pone la de su equipo. Nunca se cambia una directoria que ya estaba.
-- Requiere 001 a 035. Ejecutar una sola vez, como postgres, y despues usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/036_directoria_del_equipo.sql

BEGIN;

ALTER TABLE equipos ADD COLUMN directoria_id INT REFERENCES directorias (id);
ALTER TABLE equipos ADD COLUMN seccion_id INT;
ALTER TABLE equipos ADD CONSTRAINT equipo_seccion_de_su_directoria
  FOREIGN KEY (seccion_id, directoria_id) REFERENCES secciones (id, directoria_id);
CREATE INDEX equipos_directoria ON equipos (directoria_id);

ALTER TABLE inventario_nuevo ADD COLUMN directoria_id INT;
ALTER TABLE inventario_nuevo ADD COLUMN seccion_id INT;

-- Lo mismo que en la 035, mas la directoria y la seccion de cada fila
CREATE OR REPLACE FUNCTION preparar_inventario(p_archivo TEXT, p_reparto INT, p_filas JSONB,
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
    ubicacion, area, otros, directoria_id, seccion_id)
  SELECT v_carga, f.fila,
         nullif(upper(regexp_replace(btrim(f.codigo), '\s+', ' ', 'g')), ''),
         -- La cedula solo si es de alguien del escalafon
         (SELECT p.cedula FROM personal p WHERE p.cedula = btrim(f.responsable_cedula)),
         nullif(btrim(f.responsable_texto), ''), nullif(btrim(f.serial), ''),
         nullif(btrim(f.marca), ''), nullif(btrim(f.modelo), ''), nullif(btrim(f.nombre), ''),
         nullif(btrim(f.mac), ''), nullif(btrim(f.ip), ''), nullif(btrim(f.sistema), ''),
         nullif(btrim(f.almacenamiento), ''), nullif(btrim(f.procesador), ''),
         nullif(btrim(f.memoria), ''), nullif(btrim(f.ubicacion), ''), nullif(btrim(f.area), ''),
         nullif(f.otros, '{}'::JSONB),
         (SELECT d.id FROM directorias d WHERE d.id = f.directoria_id),
         -- La seccion solo si es de esa directoria
         (SELECT s.id FROM secciones s WHERE s.id = f.seccion_id AND s.directoria_id = f.directoria_id)
  FROM jsonb_to_recordset(p_filas) AS f(fila INT, codigo TEXT, responsable_cedula TEXT,
    responsable_texto TEXT, serial TEXT, marca TEXT, modelo TEXT, nombre TEXT, mac TEXT, ip TEXT,
    sistema TEXT, almacenamiento TEXT, procesador TEXT, memoria TEXT, ubicacion TEXT, area TEXT,
    otros JSONB, directoria_id INT, seccion_id INT);

  -- Que equipo ya existente es cada fila: por codigo del bien, serie, MAC o nombre (en el reparto)
  UPDATE inventario_nuevo n
  SET equipo_id = coalesce(
    (SELECT e.id FROM equipos e WHERE e.codigo = n.codigo),
    (SELECT e.id FROM equipos e WHERE e.serial = n.serial ORDER BY e.id LIMIT 1),
    (SELECT e.id FROM equipos e WHERE e.mac = n.mac ORDER BY e.id LIMIT 1),
    (SELECT e.id FROM equipos e
     WHERE upper(e.nombre) = upper(n.nombre) AND e.reparto_id = p_reparto ORDER BY e.id LIMIT 1),
    -- Desde la 036, la IP como ultimo recurso, tambien solo dentro del mismo reparto
    (SELECT e.id FROM equipos e
     WHERE e.ip = n.ip AND e.reparto_id = p_reparto ORDER BY e.id LIMIT 1))
  WHERE n.carga_id = v_carga;

  -- Si dos filas resultan ser el mismo equipo (una por codigo y otra por serie, por ejemplo), vale
  -- la primera y las otras cuentan como filas con error
  DELETE FROM inventario_nuevo n
  WHERE n.carga_id = v_carga AND n.equipo_id IS NOT NULL
    AND EXISTS (SELECT 1 FROM inventario_nuevo m
                WHERE m.carga_id = v_carga AND m.equipo_id = n.equipo_id AND m.fila < n.fila);
  GET DIAGNOSTICS v_repetidas = ROW_COUNT;
  -- Lo mismo con un codigo del bien que aparece en dos filas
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


-- Una directoria o seccion distinta tambien es un cambio
CREATE OR REPLACE FUNCTION clasificar_inventario(p_carga INT)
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
                OR (n.directoria_id IS NOT NULL
                    AND (n.directoria_id, n.seccion_id) IS DISTINCT FROM (e.directoria_id, e.seccion_id))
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
           CASE WHEN n.directoria_id IS NOT NULL
                 AND (n.directoria_id, n.seccion_id) IS DISTINCT FROM (e.directoria_id, e.seccion_id)
                THEN 'directoría' END,
           CASE WHEN n.responsable_cedula IS NOT NULL
                 AND n.responsable_cedula IS DISTINCT FROM e.responsable_cedula
                THEN 'responsable' END), '') END,
         coalesce(n.responsable_cedula, e.responsable_cedula), n.responsable_texto
  FROM inventario_nuevo n
  JOIN cargas_inventario c ON c.id = n.carga_id
  LEFT JOIN equipos e ON e.id = n.equipo_id
  WHERE n.carga_id = p_carga
$$;

CREATE OR REPLACE FUNCTION vista_previa_inventario(p_carga INT) RETURNS JSONB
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
      -- Equipos con su directoria reconocida, y personas del escalafon sin directoria a las que
      -- se les completa con la de su equipo (036)
      'conDirectoria', (SELECT count(*) FROM inventario_nuevo n
                        WHERE n.carga_id = p_carga AND n.directoria_id IS NOT NULL),
      'completanDirectoria', (SELECT count(DISTINCT p.cedula)
                              FROM inventario_nuevo n
                              JOIN personal p ON p.cedula = coalesce(n.responsable_cedula,
                                (SELECT e.responsable_cedula FROM equipos e WHERE e.id = n.equipo_id))
                              WHERE n.carga_id = p_carga AND n.directoria_id IS NOT NULL
                                AND p.directoria_id IS NULL),
      -- Equipos del reparto que ya estaban y no vienen en el archivo (no se tocan)
      'noAparecen', (SELECT count(*) FROM equipos e
                     WHERE e.reparto_id = v_carga.reparto_id AND e.estado = 'ACTIVO'
                       AND NOT EXISTS (SELECT 1 FROM inventario_nuevo n
                                       WHERE n.carga_id = p_carga AND n.equipo_id = e.id)))
    FROM clasificar_inventario(p_carga));
END;
$$;


CREATE OR REPLACE FUNCTION aplicar_inventario(p_carga INT) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_resumen JSONB := vista_previa_inventario(p_carga);
  v_carga   cargas_inventario%ROWTYPE;
  -- Que cambia se decide antes de tocar nada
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
      otros = otros_despues(e.otros, n.otros),
      directoria_id = coalesce(n.directoria_id, e.directoria_id),
      seccion_id = CASE WHEN n.directoria_id IS NOT NULL THEN n.seccion_id ELSE e.seccion_id END,
      estado = 'ACTIVO', actualizado_en = now()
  FROM inventario_nuevo n
  WHERE n.carga_id = p_carga AND e.id = n.equipo_id AND n.fila = ANY (v_cambian);

  WITH nuevos AS (
    INSERT INTO equipos (codigo, reparto_id, responsable_cedula, responsable_texto, serial, marca,
                         modelo, nombre, mac, ip, sistema, almacenamiento, procesador, memoria,
                         ubicacion, area, otros, directoria_id, seccion_id)
    SELECT n.codigo, v_carga.reparto_id, n.responsable_cedula, n.responsable_texto, n.serial,
           n.marca, n.modelo, n.nombre, n.mac, n.ip, n.sistema, n.almacenamiento, n.procesador,
           n.memoria, n.ubicacion, n.area, n.otros, n.directoria_id, n.seccion_id
    FROM inventario_nuevo n
    WHERE n.carga_id = p_carga AND n.equipo_id IS NULL
    ORDER BY n.fila
    RETURNING id
  )
  INSERT INTO equipos_historial (equipo_id, nota, pc)
  SELECT id, 'Alta por carga de inventario: ' || v_carga.archivo, v_carga.pc FROM nuevos;

  -- Completa la directoria y la seccion de los responsables que no la tienen en el escalafon,
  -- con la de su equipo. Nunca cambia una directoria que ya estaba.
  UPDATE personal p
  SET directoria_id = n.directoria_id, seccion_id = n.seccion_id
  -- El responsable es el del archivo o, si no trae, el que el equipo ya tenia
  FROM (SELECT DISTINCT ON (r.cedula) r.cedula, n.directoria_id, n.seccion_id
        FROM inventario_nuevo n
        LEFT JOIN equipos e ON e.id = n.equipo_id
        CROSS JOIN LATERAL (SELECT coalesce(n.responsable_cedula, e.responsable_cedula) AS cedula) r
        WHERE n.carga_id = p_carga AND n.directoria_id IS NOT NULL AND r.cedula IS NOT NULL
        ORDER BY r.cedula, n.fila) n
  WHERE p.cedula = n.cedula AND p.directoria_id IS NULL;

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


INSERT INTO migraciones (version) VALUES ('036_directoria_del_equipo');

COMMIT;
