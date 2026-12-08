-- 074 (2026-12-07, pedido de Christopher): deshacer una carga del parque informatico.
-- - Cada carga guarda como estaba y como quedo cada equipo que toca (cargas_inventario_detalle).
-- - Deshacer quita los equipos que la carga agrego y devuelve los datos de los que cambio. Un equipo
--   que cambio despues de la carga, o que ya tiene un ticket, no se toca.
-- - Solo sirve para las cargas hechas desde esta migracion: de las anteriores no hay detalle.
-- Despues de aplicarla, correr db/usuario_app.sql.
BEGIN;

-- personas: a quienes la carga les completo la directoria. NULL: carga anterior a la 074.
ALTER TABLE cargas_inventario
  ADD COLUMN personas jsonb,
  ADD COLUMN deshecha_en timestamp with time zone,
  ADD COLUMN deshecha_por text,
  ADD COLUMN deshecha_motivo text;

-- equipo_id sin llave foranea: el registro queda aunque el equipo se quite al deshacer
CREATE TABLE public.cargas_inventario_detalle (
  carga_id integer NOT NULL REFERENCES public.cargas_inventario(id) ON DELETE CASCADE,
  equipo_id integer NOT NULL,
  nuevo boolean NOT NULL,
  antes jsonb,
  despues jsonb,
  resultado character varying(10),
  PRIMARY KEY (carga_id, equipo_id)
);

-- La fila entera del equipo. Siempre en UTC: si no, la misma fecha sale distinta en otra PC.
CREATE FUNCTION public.foto_equipo(e equipos) RETURNS jsonb
 LANGUAGE sql STABLE
 SET search_path TO 'public'
 SET timezone TO 'UTC'
AS $$ SELECT to_jsonb(e) $$;

-- Igual que en la 071, y ademas guarda el detalle
CREATE OR REPLACE FUNCTION public.aplicar_inventario(p_carga integer, p_mover boolean DEFAULT false)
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
  v_personas JSONB;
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

  -- Como estaba cada equipo, para poder deshacer la carga (074)
  INSERT INTO cargas_inventario_detalle (carga_id, equipo_id, nuevo, antes)
  SELECT p_carga, e.id, false, foto_equipo(e)
  FROM inventario_nuevo n JOIN equipos e ON e.id = n.equipo_id
  WHERE n.carga_id = p_carga AND n.fila = ANY (v_cambian);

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

  INSERT INTO cargas_inventario_detalle (carga_id, equipo_id, nuevo)
  SELECT p_carga, id, true FROM unnest(v_nuevos) AS id;
  UPDATE cargas_inventario_detalle d SET despues = foto_equipo(e)
  FROM equipos e WHERE d.carga_id = p_carga AND e.id = d.equipo_id;

  -- Completa la directoria y la seccion de los responsables que no la tienen en el escalafon,
  -- con la de su equipo. Nunca cambia una directoria que ya estaba.
  WITH completadas AS (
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
  WHERE p.cedula = n.cedula AND p.directoria_id IS NULL
  RETURNING p.cedula, p.directoria_id, p.seccion_id
  )
  SELECT coalesce(jsonb_agg(to_jsonb(c)), '[]') INTO v_personas FROM completadas c;

  -- Con los que solo cambiaron de reparto
  v_resumen := v_resumen || jsonb_build_object(
    'actualizados', cardinality(v_cambian),
    'sinCambios', (v_resumen ->> 'filasValidas')::INT - (v_resumen ->> 'nuevos')::INT
                  - cardinality(v_cambian));
  UPDATE cargas_inventario
  SET aplicada_en = now(),
      personas = v_personas,
      nuevos = (v_resumen ->> 'nuevos')::INT,
      actualizados = (v_resumen ->> 'actualizados')::INT,
      sin_cambios = (v_resumen ->> 'sinCambios')::INT,
      sin_responsable = (v_resumen ->> 'sinResponsable')::INT
  WHERE id = p_carga;
  DELETE FROM inventario_nuevo WHERE carga_id = p_carga;
  RETURN v_resumen;
END;
$$;

-- Que pasaria con cada equipo al deshacer: QUITAR, DEVOLVER o CONSERVAR (con el motivo)
CREATE FUNCTION public.revisar_deshacer_carga(p_carga integer)
 RETURNS TABLE(equipo_id integer, equipo text, accion text, motivo text)
 LANGUAGE sql STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
  SELECT d.equipo_id,
         concat_ws(' · ', d.despues ->> 'codigo_tic',
                   coalesce(d.despues ->> 'nombre', d.despues ->> 'serial', d.despues ->> 'codigo')),
         CASE WHEN m.motivo IS NOT NULL THEN 'CONSERVAR' WHEN d.nuevo THEN 'QUITAR' ELSE 'DEVOLVER' END,
         m.motivo
  FROM cargas_inventario_detalle d
  JOIN cargas_inventario c ON c.id = d.carga_id
  LEFT JOIN equipos e ON e.id = d.equipo_id
  CROSS JOIN LATERAL (SELECT CASE
    WHEN e.id IS NULL THEN 'ya no está en el inventario'
    WHEN EXISTS (SELECT 1 FROM tickets t
                 WHERE (t.equipo_codigo = e.codigo_tic AND (d.nuevo OR t.creado_en >= c.aplicada_en))
                    OR (t.equipo_codigo = e.codigo AND t.creado_en >= c.aplicada_en))
      THEN 'ya tiene un ticket'
    WHEN foto_equipo(e) IS DISTINCT FROM d.despues THEN 'cambió después de la carga'
  END AS motivo) m
  WHERE d.carga_id = p_carga
$$;

CREATE FUNCTION public.deshacer_carga(p_carga integer, p_motivo text, p_usuario text, p_pc text)
 RETURNS jsonb
 LANGUAGE plpgsql SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  v_carga  cargas_inventario%ROWTYPE;
  v_fila   RECORD;
  v_e      equipos%ROWTYPE;
  v_a      equipos%ROWTYPE;
  v_nota   TEXT;
  v_hecho  TEXT;
  v_quien  TEXT := coalesce(nullif(btrim(p_usuario), ''), 'ADMINISTRADOR');
BEGIN
  IF length(btrim(coalesce(p_motivo, ''))) NOT BETWEEN 1 AND 300 THEN
    RAISE EXCEPTION 'Escriba el motivo para deshacer la carga.';
  END IF;
  SELECT * INTO v_carga FROM cargas_inventario WHERE id = p_carga FOR UPDATE;
  IF NOT FOUND OR v_carga.aplicada_en IS NULL THEN
    RAISE EXCEPTION 'Esa carga no existe o no se aplicó.';
  END IF;
  IF v_carga.deshecha_en IS NOT NULL THEN
    RAISE EXCEPTION 'Esa carga ya se deshizo.';
  END IF;
  IF v_carga.personas IS NULL THEN
    RAISE EXCEPTION 'Esa carga es anterior a esta opción y no se puede deshacer.';
  END IF;
  v_nota := 'Carga deshecha: ' || v_carga.archivo || '. ' || btrim(p_motivo);
  -- Una carga a medio revisar puede apuntar a un equipo que se va a quitar
  DELETE FROM cargas_inventario WHERE aplicada_en IS NULL;
  PERFORM 1 FROM equipos e JOIN cargas_inventario_detalle d ON d.equipo_id = e.id
  WHERE d.carga_id = p_carga ORDER BY e.id FOR UPDATE OF e;

  -- Primero se quitan los nuevos: asi queda libre su codigo del bien
  FOR v_fila IN
    SELECT r.equipo_id, r.accion, d.antes
    FROM revisar_deshacer_carga(p_carga) r
    JOIN cargas_inventario_detalle d ON d.carga_id = p_carga AND d.equipo_id = r.equipo_id
    ORDER BY d.nuevo DESC, r.equipo_id
  LOOP
    v_hecho := 'CONSERVADO';
    IF v_fila.accion = 'QUITAR' THEN
      DELETE FROM equipos_movimientos WHERE equipo_id = v_fila.equipo_id;
      DELETE FROM equipos_historial WHERE equipo_id = v_fila.equipo_id;
      DELETE FROM equipos WHERE id = v_fila.equipo_id;
      v_hecho := 'QUITADO';
    ELSIF v_fila.accion = 'DEVOLVER' THEN
      SELECT * INTO v_e FROM equipos WHERE id = v_fila.equipo_id;
      SELECT * INTO v_a FROM jsonb_populate_record(NULL::equipos, v_fila.antes);
      BEGIN
        UPDATE equipos SET reparto_id = v_a.reparto_id, codigo = v_a.codigo, serial = v_a.serial,
          marca = v_a.marca, modelo = v_a.modelo, nombre = v_a.nombre, usuario = v_a.usuario,
          correo = v_a.correo, tipo = v_a.tipo, propiedad = v_a.propiedad, mac = v_a.mac, ip = v_a.ip,
          sistema = v_a.sistema, almacenamiento = v_a.almacenamiento, procesador = v_a.procesador,
          memoria = v_a.memoria, conexion = v_a.conexion, directorio_activo = v_a.directorio_activo,
          tag_ocs = v_a.tag_ocs, ubicacion = v_a.ubicacion, area = v_a.area, otros = v_a.otros,
          directoria_id = v_a.directoria_id, seccion_id = v_a.seccion_id,
          responsable_cedula = v_a.responsable_cedula, responsable_texto = v_a.responsable_texto,
          ubicacion_id = v_a.ubicacion_id, actualizado_en = now()
        WHERE id = v_fila.equipo_id;
        INSERT INTO equipos_historial (equipo_id, nota, cambios, pc)
        VALUES (v_fila.equipo_id, v_nota,
                cambios_entre(datos_equipo(v_e) || ficha_equipo(v_e), datos_equipo(v_a) || ficha_equipo(v_a)),
                p_pc);
        IF custodio_equipo(v_a) IS DISTINCT FROM custodio_equipo(v_e) THEN
          PERFORM anotar_movimiento(v_fila.equipo_id, 'CAMBIO DE CUSTODIO', custodio_equipo(v_e),
                                    v_e.responsable_cedula, v_nota, v_quien, p_pc);
        END IF;
        v_hecho := 'DEVUELTO';
      EXCEPTION WHEN unique_violation OR foreign_key_violation THEN
        -- Su codigo anterior ya es de otro equipo, o su directoria ya no existe
        v_hecho := 'CONSERVADO';
      END;
    END IF;
    UPDATE cargas_inventario_detalle SET resultado = v_hecho
    WHERE carga_id = p_carga AND equipo_id = v_fila.equipo_id;
  END LOOP;

  -- La directoria que la carga completo en el escalafon, si nadie la cambio y ningun equipo de la
  -- persona sigue ahi
  UPDATE personal p SET directoria_id = NULL, seccion_id = NULL
  FROM jsonb_to_recordset(v_carga.personas) AS x(cedula text, directoria_id int, seccion_id int)
  WHERE p.cedula = x.cedula AND p.directoria_id = x.directoria_id
    AND p.seccion_id IS NOT DISTINCT FROM x.seccion_id AND p.subseccion_id IS NULL
    AND NOT EXISTS (SELECT 1 FROM equipos e WHERE e.responsable_cedula = p.cedula
                    AND e.estado = 'ACTIVO' AND e.directoria_id = x.directoria_id);

  UPDATE cargas_inventario
  SET deshecha_en = now(), deshecha_por = v_quien, deshecha_motivo = btrim(p_motivo)
  WHERE id = p_carga;
  RETURN (SELECT jsonb_build_object(
    'quitados', count(*) FILTER (WHERE resultado = 'QUITADO'),
    'devueltos', count(*) FILTER (WHERE resultado = 'DEVUELTO'),
    'conservados', count(*) FILTER (WHERE resultado = 'CONSERVADO'))
    FROM cargas_inventario_detalle WHERE carga_id = p_carga);
END;
$$;

REVOKE ALL ON FUNCTION revisar_deshacer_carga(integer), deshacer_carga(integer, text, text, text)
  FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('074_deshacer_carga');

COMMIT;
