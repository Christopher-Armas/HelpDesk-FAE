-- 071 (2026-12-07): cargar el parque informatico de cualquier reparto desde OCS Inventory o Excel.
-- - crear_reparto: un reparto que todavia no esta, desde la pantalla de la carga.
-- - La carga guarda tambien el TAG de OCS, el usuario de Windows, el correo, el tipo, la propiedad,
--   la conexion y el Directorio Activo.
-- - La carga ya no cambia el custodio que un equipo tiene (persona o lugar, como la bodega) ni
--   reactiva uno dado de baja: la vista previa muestra la diferencia. Solo pone custodio al que no
--   tiene ninguno. Antes, con un equipo en la bodega, fallaba toda la carga (equipo_un_custodio).
-- - Un equipo que esta en otro reparto solo se mueve si el administrador lo confirma.
-- - El nombre y la IP no unen dos equipos con distinta serie, MAC o codigo del bien: una IP que pasa
--   a otra PC no pisa la ficha de la primera.
-- - Los equipos nuevos quedan con su movimiento de INGRESO.
-- - Corregir la ficha de un equipo ya no le borra el TAG.
-- Despues de aplicarla, correr db/usuario_app.sql.
BEGIN;

-- La MAC sin separadores ni diferencia de mayusculas, para comparar la escrita a mano con la de OCS
CREATE FUNCTION public.mac_limpia(p_mac text) RETURNS text
 LANGUAGE sql IMMUTABLE
AS $$ SELECT nullif(translate(upper(p_mac), ':-. ', ''), '') $$;

CREATE INDEX equipos_mac_limpia ON equipos (public.mac_limpia(mac));

CREATE FUNCTION public.crear_reparto(p_nombre text) RETURNS integer
 LANGUAGE plpgsql SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  v_nombre TEXT := upper(regexp_replace(btrim(coalesce(p_nombre, '')), '\s+', ' ', 'g'));
  v_id     INT;
BEGIN
  IF v_nombre = '' THEN
    RAISE EXCEPTION 'Escriba las siglas del reparto.';
  END IF;
  IF length(v_nombre) > 150 THEN
    RAISE EXCEPTION 'El nombre del reparto es muy largo (máximo 150 letras).';
  END IF;
  -- Si ya existe, es el mismo: no se repite
  SELECT id INTO v_id FROM repartos WHERE nombre = v_nombre;
  IF FOUND THEN
    RETURN v_id;
  END IF;
  INSERT INTO repartos (nombre) VALUES (v_nombre)
  ON CONFLICT (nombre) DO UPDATE SET nombre = EXCLUDED.nombre
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

ALTER TABLE inventario_nuevo
  ADD COLUMN usuario character varying(100),
  ADD COLUMN correo character varying(150),
  ADD COLUMN tipo character varying(30),
  ADD COLUMN propiedad character varying(13),
  ADD COLUMN conexion character varying(7),
  ADD COLUMN directorio_activo character varying(9),
  ADD COLUMN tag_ocs character varying(10);

-- Los datos que la carga compara y cambia. El responsable no esta: tiene sus propias reglas.
CREATE OR REPLACE FUNCTION public.datos_equipo(e equipos) RETURNS jsonb
 LANGUAGE sql IMMUTABLE
AS $$
  SELECT jsonb_build_object('codigo', e.codigo, 'serial', e.serial, 'marca', e.marca,
    'modelo', e.modelo, 'nombre', e.nombre, 'usuario', e.usuario, 'correo', e.correo,
    'tipo', e.tipo, 'propiedad', e.propiedad, 'mac', e.mac, 'ip', e.ip, 'sistema', e.sistema,
    'almacenamiento', e.almacenamiento, 'procesador', e.procesador, 'memoria', e.memoria,
    'conexion', e.conexion, 'directorio_activo', e.directorio_activo, 'tag', e.tag_ocs,
    'ubicacion', e.ubicacion, 'area', e.area)
$$;

CREATE OR REPLACE FUNCTION public.datos_equipo(e inventario_nuevo) RETURNS jsonb
 LANGUAGE sql IMMUTABLE
AS $$
  SELECT jsonb_build_object('codigo', e.codigo, 'serial', e.serial, 'marca', e.marca,
    'modelo', e.modelo, 'nombre', e.nombre, 'usuario', e.usuario, 'correo', e.correo,
    'tipo', e.tipo, 'propiedad', e.propiedad, 'mac', e.mac, 'ip', e.ip, 'sistema', e.sistema,
    'almacenamiento', e.almacenamiento, 'procesador', e.procesador, 'memoria', e.memoria,
    'conexion', e.conexion, 'directorio_activo', e.directorio_activo, 'tag', e.tag_ocs,
    'ubicacion', e.ubicacion, 'area', e.area)
$$;

-- Si una fila y un equipo no pueden ser el mismo: los dos tienen codigo del bien, serie o MAC y no
-- son iguales
CREATE FUNCTION public.equipo_distinto(n inventario_nuevo, e equipos) RETURNS boolean
 LANGUAGE sql IMMUTABLE
 SET search_path TO 'public'
AS $$
  SELECT coalesce(n.codigo <> e.codigo, false)
      OR coalesce(upper(n.serial) <> upper(e.serial), false)
      OR coalesce(mac_limpia(n.mac) <> mac_limpia(e.mac), false)
$$;

CREATE OR REPLACE FUNCTION public.preparar_inventario(p_archivo text, p_reparto integer, p_filas jsonb, p_errores integer, p_admin text, p_pc text)
 RETURNS integer
 LANGUAGE plpgsql SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  v_carga  INT;
  -- Las filas reconocidas solo por el nombre o la IP
  v_dudosas INT[];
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
    ubicacion, area, otros, directoria_id, seccion_id, usuario, correo, tipo, propiedad, conexion,
    directorio_activo, tag_ocs)
  SELECT v_carga, f.fila,
         nullif(upper(regexp_replace(btrim(f.codigo), '\s+', ' ', 'g')), ''),
         -- La cedula solo si es de alguien vigente en el escalafon
         (SELECT p.cedula FROM personal p WHERE p.cedula = btrim(f.responsable_cedula) AND p.vigente),
         nullif(btrim(f.responsable_texto), ''), nullif(btrim(f.serial), ''),
         nullif(btrim(f.marca), ''), nullif(btrim(f.modelo), ''), nullif(btrim(f.nombre), ''),
         nullif(btrim(f.mac), ''), nullif(btrim(f.ip), ''), nullif(btrim(f.sistema), ''),
         nullif(btrim(f.almacenamiento), ''), nullif(btrim(f.procesador), ''),
         nullif(btrim(f.memoria), ''), nullif(btrim(f.ubicacion), ''), nullif(btrim(f.area), ''),
         nullif(f.otros, '{}'::JSONB),
         (SELECT d.id FROM directorias d WHERE d.id = f.directoria_id),
         -- La seccion solo si es de esa directoria
         (SELECT s.id FROM secciones s WHERE s.id = f.seccion_id AND s.directoria_id = f.directoria_id),
         nullif(btrim(f.usuario), ''),
         -- Un dato que la tabla equipos no aceptaria queda vacio, sin parar toda la carga
         CASE WHEN f.correo ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN lower(f.correo) END,
         nullif(upper(btrim(f.tipo)), ''),
         CASE WHEN f.propiedad IN ('INSTITUCIONAL', 'PERSONAL') THEN f.propiedad END,
         CASE WHEN f.conexion IN ('CABLE', 'WIFI', 'SIN RED') THEN f.conexion END,
         CASE WHEN f.directorio_activo IN ('AGREGADO', 'PENDIENTE') THEN f.directorio_activo END,
         CASE WHEN f.tag_ocs ~ '^[0-9]{10}$' THEN f.tag_ocs END
  FROM jsonb_to_recordset(p_filas) AS f(fila INT, codigo TEXT, responsable_cedula TEXT,
    responsable_texto TEXT, serial TEXT, marca TEXT, modelo TEXT, nombre TEXT, mac TEXT, ip TEXT,
    sistema TEXT, almacenamiento TEXT, procesador TEXT, memoria TEXT, ubicacion TEXT, area TEXT,
    otros JSONB, directoria_id INT, seccion_id INT, usuario TEXT, correo TEXT, tipo TEXT,
    propiedad TEXT, conexion TEXT, directorio_activo TEXT, tag_ocs TEXT);

  -- Que equipo ya existente es cada fila. Primero lo seguro: el codigo del bien, la serie y la MAC
  -- (la MAC no si la serie es otra: un adaptador de red pasa de una laptop a otra).
  UPDATE inventario_nuevo n
  SET equipo_id = coalesce(
    (SELECT e.id FROM equipos e WHERE e.codigo = n.codigo),
    (SELECT e.id FROM equipos e WHERE e.serial = n.serial ORDER BY e.id LIMIT 1),
    (SELECT e.id FROM equipos e
     WHERE mac_limpia(e.mac) = mac_limpia(n.mac)
       AND NOT coalesce(upper(e.serial) <> upper(n.serial), false)
     ORDER BY e.id LIMIT 1))
  WHERE n.carga_id = v_carga;

  -- Despues el nombre y, como ultimo recurso, la IP: solo dentro del mismo reparto, si nada dice que
  -- es otro equipo y si otra fila del archivo con su propia serie o MAC no es ya ese equipo
  v_dudosas := ARRAY(SELECT n.fila FROM inventario_nuevo n
                     WHERE n.carga_id = v_carga AND n.equipo_id IS NULL);
  UPDATE inventario_nuevo n
  SET equipo_id = coalesce(
    (SELECT e.id FROM equipos e
     WHERE upper(e.nombre) = upper(n.nombre) AND e.reparto_id = p_reparto
       AND NOT equipo_distinto(n, e)
       AND NOT ((n.serial IS NOT NULL OR n.mac IS NOT NULL) AND EXISTS (
         SELECT 1 FROM inventario_nuevo m WHERE m.carga_id = v_carga AND m.equipo_id = e.id))
     ORDER BY e.id LIMIT 1),
    (SELECT e.id FROM equipos e
     WHERE e.ip = n.ip AND e.reparto_id = p_reparto
       AND NOT equipo_distinto(n, e)
       AND NOT ((n.serial IS NOT NULL OR n.mac IS NOT NULL) AND EXISTS (
         SELECT 1 FROM inventario_nuevo m WHERE m.carga_id = v_carga AND m.equipo_id = e.id))
     ORDER BY e.id LIMIT 1))
  WHERE n.carga_id = v_carga AND n.equipo_id IS NULL;
  -- Dos PCs distintas con la misma IP o nombre: el equipo es la primera y la otra es nueva
  UPDATE inventario_nuevo n SET equipo_id = NULL
  WHERE n.carga_id = v_carga AND n.fila = ANY (v_dudosas) AND n.equipo_id IS NOT NULL
    AND EXISTS (SELECT 1 FROM inventario_nuevo m
                WHERE m.carga_id = v_carga AND m.equipo_id = n.equipo_id AND m.fila < n.fila
                  AND (m.serial <> n.serial OR mac_limpia(m.mac) <> mac_limpia(n.mac)));

  -- Si dos filas resultan ser el mismo equipo (una por codigo y otra por serie, por ejemplo), vale
  -- la primera y las otras cuentan como filas con error. Lo mismo con un codigo del bien repetido.
  DELETE FROM inventario_nuevo n
  WHERE n.carga_id = v_carga
    AND EXISTS (SELECT 1 FROM inventario_nuevo m
                WHERE m.carga_id = v_carga AND m.fila < n.fila
                  AND (m.equipo_id = n.equipo_id OR m.codigo = n.codigo));
  IF FOUND THEN
    UPDATE cargas_inventario
    SET filas_validas = (SELECT count(*) FROM inventario_nuevo WHERE carga_id = v_carga),
        filas_con_error = p_errores + jsonb_array_length(p_filas)
                          - (SELECT count(*) FROM inventario_nuevo WHERE carga_id = v_carga)
    WHERE id = v_carga;
  END IF;
  RETURN v_carga;
END;
$$;

-- Que pasa con cada fila. otro_reparto: el reparto donde esta el equipo si no es el de la carga.
-- custodio_distinto: el archivo dice otra persona; se conserva la que el equipo tiene.
DROP FUNCTION public.clasificar_inventario(integer);
CREATE FUNCTION public.clasificar_inventario(p_carga integer)
 RETURNS TABLE(fila integer, equipo_id integer, codigo character varying, serial character varying, mac character varying, nombre character varying, accion text, detalle text, responsable_cedula character varying, responsable_texto character varying, otro_reparto text, custodio_distinto text, de_baja boolean)
 LANGUAGE sql STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
  SELECT n.fila, e.id, coalesce(n.codigo, e.codigo), coalesce(n.serial, e.serial),
         coalesce(n.mac, e.mac), coalesce(n.nombre, e.nombre),
         CASE WHEN e.id IS NULL THEN 'NUEVO'
              WHEN e.estado = 'BAJA' OR d.cambia IS NULL THEN 'SIN CAMBIOS'
              ELSE 'ACTUALIZADO' END,
         CASE WHEN e.estado = 'BAJA' THEN 'está dado de baja: no se cambia'
              WHEN e.id IS NOT NULL THEN d.cambia END,
         CASE WHEN e.id IS NULL OR x.libre THEN n.responsable_cedula ELSE e.responsable_cedula END,
         CASE WHEN e.id IS NULL OR x.libre THEN n.responsable_texto
              ELSE custodio_equipo(e)::VARCHAR END,
         CASE WHEN e.estado = 'ACTIVO' AND e.reparto_id <> c.reparto_id
              THEN (SELECT r.nombre FROM repartos r WHERE r.id = e.reparto_id) END,
         CASE WHEN e.estado = 'ACTIVO' AND NOT x.libre
               AND n.responsable_cedula IS DISTINCT FROM e.responsable_cedula
              THEN (SELECT g.nombre || ' ' || p.nombres FROM personal p JOIN grados g ON g.id = p.grado_id
                    WHERE p.cedula = n.responsable_cedula) END,
         coalesce(e.estado = 'BAJA', false)
  FROM inventario_nuevo n
  JOIN cargas_inventario c ON c.id = n.carga_id
  LEFT JOIN equipos e ON e.id = n.equipo_id
  -- libre: el equipo no tiene custodio, la carga le puede poner uno
  CROSS JOIN LATERAL (SELECT e.responsable_cedula IS NULL AND e.responsable_texto IS NULL
                             AND e.ubicacion_id IS NULL AS libre) x
  CROSS JOIN LATERAL (SELECT nullif(concat_ws('; ',
    (SELECT string_agg(k, ', ' ORDER BY k)
     FROM jsonb_object_keys(cambios_entre(datos_equipo(e), jsonb_strip_nulls(datos_equipo(n)))) k),
    CASE WHEN otros_despues(e.otros, n.otros) IS DISTINCT FROM e.otros THEN 'otros datos' END,
    -- El equipo de un lugar (la bodega) no tiene directoria
    CASE WHEN n.directoria_id IS NOT NULL AND e.ubicacion_id IS NULL
          AND (n.directoria_id, n.seccion_id) IS DISTINCT FROM (e.directoria_id, e.seccion_id)
         THEN 'directoría' END,
    CASE WHEN x.libre AND (n.responsable_cedula IS NOT NULL OR n.responsable_texto IS NOT NULL)
         THEN 'responsable' END), '') AS cambia) d
  WHERE n.carga_id = p_carga
$$;

CREATE OR REPLACE FUNCTION public.vista_previa_inventario(p_carga integer)
 RETURNS jsonb
 LANGUAGE plpgsql STABLE SECURITY DEFINER
 SET search_path TO 'public'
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
      'nuevos', count(*) FILTER (WHERE q.accion = 'NUEVO'),
      'actualizados', count(*) FILTER (WHERE q.accion = 'ACTUALIZADO'),
      'sinCambios', count(*) FILTER (WHERE q.accion = 'SIN CAMBIOS'),
      'sinResponsable', count(*) FILTER (WHERE q.responsable_cedula IS NULL),
      'sinSerie', count(*) FILTER (WHERE q.serial IS NULL),
      -- Lo que el administrador tiene que mirar (071)
      'deOtroReparto', count(*) FILTER (WHERE q.otro_reparto IS NOT NULL),
      'custodioDistinto', count(*) FILTER (WHERE q.custodio_distinto IS NOT NULL),
      'deBaja', count(*) FILTER (WHERE q.de_baja),
      -- Equipos con su directoria reconocida, y personas del escalafon sin directoria a las que
      -- se les completa con la de su equipo (036)
      'conDirectoria', (SELECT count(*) FROM inventario_nuevo n
                        WHERE n.carga_id = p_carga AND n.directoria_id IS NOT NULL),
      'completanDirectoria', count(DISTINCT q.responsable_cedula) FILTER (
        WHERE NOT q.de_baja
          AND EXISTS (SELECT 1 FROM inventario_nuevo n WHERE n.carga_id = p_carga
                      AND n.fila = q.fila AND n.directoria_id IS NOT NULL)
          AND EXISTS (SELECT 1 FROM personal p
                      WHERE p.cedula = q.responsable_cedula AND p.directoria_id IS NULL)),
      -- Equipos del reparto que ya estaban y no vienen en el archivo (no se tocan)
      'noAparecen', (SELECT count(*) FROM equipos e
                     WHERE e.reparto_id = v_carga.reparto_id AND e.estado = 'ACTIVO'
                       AND NOT EXISTS (SELECT 1 FROM inventario_nuevo n
                                       WHERE n.carga_id = p_carga AND n.equipo_id = e.id)))
    FROM clasificar_inventario(p_carga) q);
END;
$$;

-- p_mover: pasar al reparto de la carga los equipos que estan en otro. Si no, se actualizan sus
-- datos y siguen en su reparto.
DROP FUNCTION public.aplicar_inventario(integer);
CREATE FUNCTION public.aplicar_inventario(p_carga integer, p_mover boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  v_resumen JSONB := vista_previa_inventario(p_carga);
  v_carga   cargas_inventario%ROWTYPE;
  v_mover   BOOLEAN := coalesce(p_mover, false);
  v_motivo  TEXT;
  v_quien   TEXT;
  v_cambian INT[];
  v_nuevos  INT[];
  v_fila    RECORD;
BEGIN
  SELECT * INTO v_carga FROM cargas_inventario WHERE id = p_carga FOR UPDATE;
  v_motivo := 'Carga de inventario: ' || v_carga.archivo;
  v_quien := coalesce(nullif(btrim(v_carga.administrador), ''), 'ADMINISTRADOR');
  -- Los equipos quedan quietos mientras se decide y se aplica
  PERFORM 1 FROM equipos e JOIN inventario_nuevo n ON n.equipo_id = e.id
  WHERE n.carga_id = p_carga ORDER BY e.id FOR UPDATE OF e;
  -- Que cambia se decide antes de tocar nada
  v_cambian := ARRAY(SELECT q.fila FROM clasificar_inventario(p_carga) q
                     WHERE q.accion = 'ACTUALIZADO' OR (v_mover AND q.otro_reparto IS NOT NULL));

  -- Historial de lo que cambia, antes de cambiarlo
  INSERT INTO equipos_historial (equipo_id, nota, cambios, pc)
  SELECT e.id, v_motivo,
         coalesce(cambios_entre(datos_equipo(e), jsonb_strip_nulls(datos_equipo(n))), '{}'::JSONB)
           || CASE WHEN v_mover AND e.reparto_id <> v_carga.reparto_id
                   THEN jsonb_build_object('reparto', jsonb_build_object(
                          'antes', (SELECT nombre FROM repartos WHERE id = e.reparto_id),
                          'despues', (SELECT nombre FROM repartos WHERE id = v_carga.reparto_id)))
                   ELSE '{}'::JSONB END
           || CASE WHEN otros_despues(e.otros, n.otros) IS DISTINCT FROM e.otros
                   THEN jsonb_build_object('otros', jsonb_build_object(
                          'antes', e.otros, 'despues', otros_despues(e.otros, n.otros)))
                   ELSE '{}'::JSONB END,
         v_carga.pc
  FROM inventario_nuevo n
  JOIN equipos e ON e.id = n.equipo_id
  WHERE n.carga_id = p_carga AND n.fila = ANY (v_cambian);

  -- Lo que el archivo no trae se conserva
  UPDATE equipos e
  SET reparto_id = CASE WHEN v_mover THEN v_carga.reparto_id ELSE e.reparto_id END,
      codigo = coalesce(n.codigo, e.codigo), serial = coalesce(n.serial, e.serial),
      marca = coalesce(n.marca, e.marca), modelo = coalesce(n.modelo, e.modelo),
      nombre = coalesce(n.nombre, e.nombre), usuario = coalesce(n.usuario, e.usuario),
      correo = coalesce(n.correo, e.correo), tipo = coalesce(n.tipo, e.tipo),
      propiedad = coalesce(n.propiedad, e.propiedad), mac = coalesce(n.mac, e.mac),
      ip = coalesce(n.ip, e.ip), sistema = coalesce(n.sistema, e.sistema),
      almacenamiento = coalesce(n.almacenamiento, e.almacenamiento),
      procesador = coalesce(n.procesador, e.procesador), memoria = coalesce(n.memoria, e.memoria),
      conexion = coalesce(n.conexion, e.conexion),
      directorio_activo = coalesce(n.directorio_activo, e.directorio_activo),
      tag_ocs = coalesce(n.tag_ocs, e.tag_ocs),
      ubicacion = coalesce(n.ubicacion, e.ubicacion), area = coalesce(n.area, e.area),
      otros = otros_despues(e.otros, n.otros),
      directoria_id = CASE WHEN n.directoria_id IS NOT NULL AND e.ubicacion_id IS NULL
                           THEN n.directoria_id ELSE e.directoria_id END,
      seccion_id = CASE WHEN n.directoria_id IS NOT NULL AND e.ubicacion_id IS NULL
                        THEN n.seccion_id ELSE e.seccion_id END,
      actualizado_en = now()
  FROM inventario_nuevo n
  WHERE n.carga_id = p_carga AND e.id = n.equipo_id AND n.fila = ANY (v_cambian);

  -- El custodio, solo a los que no tienen ninguno, con su movimiento
  FOR v_fila IN
    SELECT e.id, n.responsable_cedula, n.responsable_texto
    FROM inventario_nuevo n JOIN equipos e ON e.id = n.equipo_id
    WHERE n.carga_id = p_carga AND n.fila = ANY (v_cambian)
      AND e.responsable_cedula IS NULL AND e.responsable_texto IS NULL AND e.ubicacion_id IS NULL
      AND (n.responsable_cedula IS NOT NULL OR n.responsable_texto IS NOT NULL)
    ORDER BY n.fila
  LOOP
    PERFORM poner_custodio(v_fila.id, CASE WHEN v_fila.responsable_cedula IS NOT NULL
      THEN jsonb_build_object('cedula', v_fila.responsable_cedula)
      ELSE jsonb_build_object('nombre', v_fila.responsable_texto) END);
    PERFORM anotar_movimiento(v_fila.id, 'CAMBIO DE CUSTODIO', NULL, NULL, v_motivo, v_quien, v_carga.pc);
  END LOOP;

  -- Equipos nuevos. Sin directoria en el archivo, la de su responsable.
  WITH nuevos AS (
    INSERT INTO equipos (codigo, reparto_id, responsable_cedula, responsable_texto, serial, marca,
                         modelo, nombre, usuario, correo, tipo, propiedad, mac, ip, sistema,
                         almacenamiento, procesador, memoria, conexion, directorio_activo, tag_ocs,
                         ubicacion, area, otros, directoria_id, seccion_id)
    SELECT n.codigo, v_carga.reparto_id, n.responsable_cedula, n.responsable_texto, n.serial,
           n.marca, n.modelo, n.nombre, n.usuario, n.correo, n.tipo,
           coalesce(n.propiedad, 'INSTITUCIONAL'), n.mac, n.ip, n.sistema, n.almacenamiento,
           n.procesador, n.memoria, n.conexion, n.directorio_activo, n.tag_ocs, n.ubicacion, n.area,
           n.otros, coalesce(n.directoria_id, p.directoria_id),
           CASE WHEN n.directoria_id IS NOT NULL THEN n.seccion_id ELSE p.seccion_id END
    FROM inventario_nuevo n
    LEFT JOIN personal p ON p.cedula = n.responsable_cedula
    WHERE n.carga_id = p_carga AND n.equipo_id IS NULL
    ORDER BY n.fila
    RETURNING id
  )
  SELECT coalesce(array_agg(id ORDER BY id), '{}') INTO v_nuevos FROM nuevos;

  INSERT INTO equipos_historial (equipo_id, nota, pc)
  SELECT id, 'Alta por carga de inventario: ' || v_carga.archivo, v_carga.pc
  FROM unnest(v_nuevos) AS id ORDER BY id;
  INSERT INTO equipos_movimientos (equipo_id, tipo, a_custodio, a_cedula, motivo, usuario, pc)
  SELECT e.id, 'INGRESO', custodio_equipo(e), e.responsable_cedula, v_motivo, v_quien, v_carga.pc
  FROM equipos e WHERE e.id = ANY (v_nuevos) ORDER BY e.id;

  -- Completa la directoria y la seccion de los responsables que no la tienen en el escalafon,
  -- con la de su equipo. Nunca cambia una directoria que ya estaba.
  UPDATE personal p
  SET directoria_id = n.directoria_id, seccion_id = n.seccion_id
  -- El responsable es el que el equipo tiene o, si es nuevo, el del archivo
  FROM (SELECT DISTINCT ON (r.cedula) r.cedula, n.directoria_id, n.seccion_id
        FROM inventario_nuevo n
        LEFT JOIN equipos e ON e.id = n.equipo_id
        CROSS JOIN LATERAL (SELECT CASE WHEN e.id IS NULL THEN n.responsable_cedula
                                        ELSE e.responsable_cedula END AS cedula) r
        WHERE n.carga_id = p_carga AND n.directoria_id IS NOT NULL AND r.cedula IS NOT NULL
          AND e.estado IS DISTINCT FROM 'BAJA'
        ORDER BY r.cedula, n.fila) n
  WHERE p.cedula = n.cedula AND p.directoria_id IS NULL;

  -- Con los que solo cambiaron de reparto
  v_resumen := v_resumen || jsonb_build_object(
    'actualizados', cardinality(v_cambian),
    'sinCambios', (v_resumen ->> 'filasValidas')::INT - (v_resumen ->> 'nuevos')::INT
                  - cardinality(v_cambian));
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

-- Corregir la ficha: el TAG solo cambia si la pantalla lo manda
CREATE OR REPLACE FUNCTION public.editar_equipo(p_equipo integer, p_datos jsonb, p_usuario text, p_pc text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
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
      tag_ocs = CASE WHEN p_datos ? 'tag' THEN tag_de_equipo(p_datos ->> 'tag') ELSE tag_ocs END,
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

-- Los titulos que trae la tabla de equipos de OCS, ya sin espacios ni signos
INSERT INTO formatos_inventario (nombre, mapeo) VALUES ('OCS Inventory', '{"tag": "TAG",
  "nombre": "NAME", "usuario": "USERID", "serial": "SSN", "mac": "MACADDR", "ip": "IPADDR",
  "marca": "SMANUFACTURER", "modelo": "SMODEL", "procesador": "PROCESSORT", "memoria": "MEMORY",
  "almacenamiento": "DISKSIZE", "sistema": "OSNAME"}')
ON CONFLICT (nombre) DO NOTHING;

REVOKE ALL ON FUNCTION crear_reparto(text), clasificar_inventario(integer),
  aplicar_inventario(integer, boolean) FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('071_parque_por_reparto');

COMMIT;
