-- 081 (2026-12-09, pedido del ingeniero): al actualizar el escalafon, los equipos de quien ya no
-- consta o cambia de reparto quedan sin responsable, y se ven antes de aplicar.
-- - Arregla el error de la oficina: una persona sin tickets que ya no constaba se iba a eliminar,
--   pero seguia como responsable de un equipo (equipos_responsable_cedula_fkey) y no se aplicaba nada.
--   Ahora quien tuvo equipos a su cargo se conserva como NO VIGENTE, como quien tiene tickets.
-- - Cambio de reparto: solo se liberan los equipos que estan en otro reparto que el nuevo.
-- - Los dados de baja no se tocan. Cada equipo liberado queda con su movimiento (pc ESCALAFON n).
-- Despues de aplicarla, correr db/usuario_app.sql.
BEGIN;

CREATE OR REPLACE FUNCTION public.persona_con_historia(p_cedula text) RETURNS boolean
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$
  SELECT EXISTS (SELECT 1 FROM tickets WHERE cedula = p_cedula)
      OR EXISTS (SELECT 1 FROM tecnicos WHERE cedula = p_cedula)
      OR EXISTS (SELECT 1 FROM personal_historial WHERE cedula = p_cedula)
      OR EXISTS (SELECT 1 FROM equipos WHERE responsable_cedula = p_cedula)
      OR EXISTS (SELECT 1 FROM equipos_movimientos WHERE p_cedula IN (de_cedula, a_cedula));
$$;

CREATE OR REPLACE FUNCTION public.clasificar_escalafon(p_carga integer) RETURNS TABLE(cedula character varying, nombres character varying, accion text, detalle text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $_$
  WITH comparacion AS (
    SELECT n.cedula, n.nombres, p.cedula AS en_base, p.vigente, p.origen,
           concat_ws('; ',
             CASE WHEN p.nombres IS DISTINCT FROM n.nombres
                  THEN 'nombres de ' || p.nombres || ' a ' || n.nombres END,
             CASE WHEN p.sexo IS DISTINCT FROM n.sexo
                  THEN 'sexo de ' || p.sexo || ' a ' || n.sexo END,
             CASE WHEN g.nombre IS DISTINCT FROM n.grado
                  THEN 'grado de ' || g.nombre || ' a ' || n.grado END,
             CASE WHEN r.nombre IS DISTINCT FROM n.reparto
                  THEN 'reparto de ' || r.nombre || ' a ' || n.reparto
                       || CASE WHEN p.directoria_id IS NOT NULL OR p.seccion_id IS NOT NULL
                               THEN ' (se vacían su directoría y su sección)' ELSE '' END END,
             -- El telefono solo cambia si el del Excel es valido: si no, se conserva el de la base
             CASE WHEN n.telefono ~ '^(09[0-9]{8}|0[2-7][0-9]{7})$'
                   AND p.telefono IS DISTINCT FROM n.telefono
                  THEN 'teléfono de ' || coalesce(p.telefono, 'ninguno') || ' a ' || n.telefono END
           ) AS cambios
    FROM escalafon_nuevo n
    LEFT JOIN personal p ON p.cedula = n.cedula
    LEFT JOIN grados g ON g.id = p.grado_id
    LEFT JOIN repartos r ON r.id = p.reparto_id
    WHERE n.carga_id = p_carga
  )
  SELECT c.cedula, c.nombres,
         CASE
           WHEN c.en_base IS NULL THEN 'NUEVO'
           WHEN NOT c.vigente THEN 'REACTIVADO'
           WHEN c.origen = 'externo' THEN 'REACTIVADO'
           WHEN c.cambios <> '' THEN 'ACTUALIZADO'
           ELSE 'SIN CAMBIOS'
         END,
         CASE
           WHEN c.en_base IS NULL THEN NULL
           WHEN NOT c.vigente THEN concat_ws('; ', 'vuelve a constar en el escalafón', nullif(c.cambios, ''))
           WHEN c.origen = 'externo' THEN concat_ws('; ', 'era externo', nullif(c.cambios, ''))
           ELSE nullif(c.cambios, '')
         END
  FROM comparacion c
  UNION ALL
  -- Del escalafon, vigentes y que ya no constan en el Excel
  SELECT p.cedula, p.nombres,
         CASE WHEN persona_con_historia(p.cedula) THEN 'NO VIGENTE' ELSE 'ELIMINADO' END,
         CASE WHEN persona_con_historia(p.cedula)
              THEN 'ya no consta; se conserva porque tiene tickets, equipos o historial'
              ELSE 'ya no consta y no tiene tickets' END
  FROM personal p
  WHERE p.origen = 'escalafon' AND p.vigente
    AND NOT EXISTS (SELECT 1 FROM escalafon_nuevo n WHERE n.carga_id = p_carga AND n.cedula = p.cedula);
$_$;

-- Equipos que quedan sin responsable con una carga: antes de aplicarla, los que va a liberar;
-- despues, los que libero.
CREATE FUNCTION public.equipos_que_quedan_libres(p_carga integer)
 RETURNS TABLE(equipo_id integer, equipo text, tipo text, reparto text, cedula text, persona text,
               motivo text)
 LANGUAGE sql STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
  WITH aplicada AS (
    SELECT aplicada_en IS NOT NULL AS si FROM cargas_escalafon WHERE id = p_carga
  ),
  antes AS (
    SELECT e.id, coalesce(e.codigo_tic, e.codigo)::text, e.tipo::text, r.nombre::text,
           e.responsable_cedula::text, custodio_equipo(e),
           CASE WHEN c.accion IN ('NO VIGENTE', 'ELIMINADO')
                THEN 'ya no consta en el escalafón'
                ELSE 'pasa a ' || n.reparto END
    FROM clasificar_escalafon(p_carga) c
    JOIN equipos e ON e.responsable_cedula = c.cedula AND e.estado = 'ACTIVO'
    JOIN repartos r ON r.id = e.reparto_id
    LEFT JOIN escalafon_nuevo n ON n.carga_id = p_carga AND n.cedula = c.cedula
    WHERE NOT (SELECT si FROM aplicada)
      AND (c.accion IN ('NO VIGENTE', 'ELIMINADO')
           OR (c.accion IN ('ACTUALIZADO', 'REACTIVADO') AND r.nombre IS DISTINCT FROM n.reparto))
  ),
  despues AS (
    SELECT e.id, coalesce(e.codigo_tic, e.codigo)::text, e.tipo::text, r.nombre::text,
           m.de_cedula::text, m.de_custodio, regexp_replace(m.motivo, '^Escalafón: ', '')
    FROM equipos_movimientos m
    JOIN equipos e ON e.id = m.equipo_id
    JOIN repartos r ON r.id = e.reparto_id
    WHERE (SELECT si FROM aplicada) AND m.pc = 'ESCALAFON ' || p_carga
  )
  SELECT * FROM antes UNION ALL SELECT * FROM despues
  ORDER BY 6, 2;
$$;

CREATE OR REPLACE FUNCTION public.vista_previa_escalafon(p_carga integer) RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_resultado JSONB;
  v_vigentes  INT;
  v_validas   INT;
BEGIN
  SELECT filas_validas INTO v_validas FROM cargas_escalafon WHERE id = p_carga AND aplicada_en IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Esa carga no existe o ya se aplicó. Vuelva a elegir el archivo.';
  END IF;
  SELECT count(*) INTO v_vigentes FROM personal WHERE origen = 'escalafon' AND vigente;

  SELECT jsonb_build_object(
    'carga', p_carga,
    'filasValidas', v_validas,
    'vigentesActuales', v_vigentes,
    'pocos', v_validas < v_vigentes * (SELECT valor::NUMERIC FROM configuracion
                                       WHERE clave = 'minimo_escalafon_pct') / 100,
    'nuevos', count(*) FILTER (WHERE accion = 'NUEVO'),
    'actualizados', count(*) FILTER (WHERE accion = 'ACTUALIZADO'),
    'reactivados', count(*) FILTER (WHERE accion = 'REACTIVADO'),
    'sinCambios', count(*) FILTER (WHERE accion = 'SIN CAMBIOS'),
    'noVigentes', count(*) FILTER (WHERE accion = 'NO VIGENTE'),
    'eliminados', count(*) FILTER (WHERE accion = 'ELIMINADO'),
    'equiposLibres', (SELECT count(*) FROM equipos_que_quedan_libres(p_carga)),
    'gradosNuevos', (SELECT coalesce(jsonb_agg(DISTINCT n.grado), '[]') FROM escalafon_nuevo n
                     WHERE n.carga_id = p_carga
                       AND NOT EXISTS (SELECT 1 FROM grados g WHERE g.nombre = n.grado)),
    'repartosNuevos', (SELECT coalesce(jsonb_agg(DISTINCT n.reparto), '[]') FROM escalafon_nuevo n
                       WHERE n.carga_id = p_carga
                         AND NOT EXISTS (SELECT 1 FROM repartos r WHERE r.nombre = n.reparto)))
  INTO v_resultado
  FROM clasificar_escalafon(p_carga);
  RETURN v_resultado;
END;
$$;

CREATE OR REPLACE FUNCTION public.aplicar_escalafon(p_carga integer, p_confirmar_pocos boolean) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $_$
DECLARE
  v_resumen JSONB;
  v_admin   TEXT;
  v_libre   RECORD;
BEGIN
  PERFORM pg_advisory_xact_lock(727021);

  -- Tambien revisa que la carga exista y no este aplicada
  v_resumen := vista_previa_escalafon(p_carga);
  IF (v_resumen ->> 'pocos')::BOOLEAN AND NOT coalesce(p_confirmar_pocos, false) THEN
    RAISE EXCEPTION 'El archivo trae % personas y hay % vigentes. Confirme que el archivo está completo.',
      v_resumen ->> 'filasValidas', v_resumen ->> 'vigentesActuales';
  END IF;

  IF to_regclass('pg_temp.clasificacion') IS NOT NULL THEN
    DROP TABLE pg_temp.clasificacion;
  END IF;
  CREATE TEMP TABLE clasificacion ON COMMIT DROP AS SELECT * FROM clasificar_escalafon(p_carga);
  ANALYZE clasificacion;

  INSERT INTO grados (nombre)
  SELECT DISTINCT grado FROM escalafon_nuevo WHERE carga_id = p_carga
  ON CONFLICT (nombre) DO NOTHING;
  INSERT INTO repartos (nombre)
  SELECT DISTINCT reparto FROM escalafon_nuevo WHERE carga_id = p_carga
  ON CONFLICT (nombre) DO NOTHING;

  -- 081: los equipos de quien ya no consta o cambia de reparto quedan sin responsable, con su
  -- movimiento. En el detalle de la persona queda cuales dejo.
  IF to_regclass('pg_temp.libres') IS NOT NULL THEN
    DROP TABLE pg_temp.libres;
  END IF;
  CREATE TEMP TABLE libres ON COMMIT DROP AS SELECT * FROM equipos_que_quedan_libres(p_carga);

  INSERT INTO cargas_escalafon_detalle (carga_id, cedula, nombres, accion, detalle)
  SELECT p_carga, c.cedula, c.nombres, c.accion,
         nullif(concat_ws('; ', c.detalle,
           (SELECT 'deja sin responsable: ' || string_agg(l.equipo, ', ' ORDER BY l.equipo)
            FROM libres l WHERE l.cedula = c.cedula)), '')
  FROM clasificacion c WHERE c.accion <> 'SIN CAMBIOS';

  SELECT administrador INTO v_admin FROM cargas_escalafon WHERE id = p_carga;
  FOR v_libre IN SELECT * FROM libres ORDER BY equipo_id LOOP
    UPDATE equipos SET responsable_cedula = NULL, actualizado_en = now() WHERE id = v_libre.equipo_id;
    PERFORM anotar_movimiento(v_libre.equipo_id, 'CAMBIO DE CUSTODIO', v_libre.persona,
      v_libre.cedula, 'Escalafón: ' || v_libre.motivo, v_admin, 'ESCALAFON ' || p_carga);
  END LOOP;
  v_resumen := v_resumen || jsonb_build_object('equiposLibres', (SELECT count(*) FROM libres));

  INSERT INTO personal (cedula, nombres, sexo, telefono, grado_id, reparto_id)
  SELECT n.cedula, n.nombres, n.sexo,
         CASE WHEN n.telefono ~ '^(09[0-9]{8}|0[2-7][0-9]{7})$' THEN n.telefono END,
         g.id, r.id
  FROM escalafon_nuevo n
  JOIN clasificacion c ON c.cedula = n.cedula AND c.accion = 'NUEVO'
  JOIN grados g ON g.nombre = n.grado
  JOIN repartos r ON r.nombre = n.reparto
  WHERE n.carga_id = p_carga;

  -- La directoria, la seccion y la subseccion no vienen en el Excel: se conservan, salvo que la
  -- persona cambie de reparto (052 y 053): las de su reparto anterior ya no le corresponden y se
  -- vacian, con su nota en el historial. Altas las vuelve a completar desde su equipo o a mano.
  INSERT INTO personal_historial (cedula, dato, antes, despues, pc)
  SELECT p.cedula, x.dato, x.antes, NULL, 'ESCALAFON ' || p_carga
  FROM personal p
  JOIN escalafon_nuevo n ON n.carga_id = p_carga AND n.cedula = p.cedula
  JOIN clasificacion c ON c.cedula = n.cedula AND c.accion IN ('ACTUALIZADO', 'REACTIVADO')
  JOIN repartos r ON r.nombre = n.reparto
  CROSS JOIN LATERAL (VALUES
    ('directoria', (SELECT nombre FROM directorias WHERE id = p.directoria_id)),
    ('seccion', (SELECT nombre FROM secciones WHERE id = p.seccion_id)),
    ('subseccion', (SELECT nombre FROM subsecciones WHERE id = p.subseccion_id))
  ) AS x(dato, antes)
  WHERE p.reparto_id IS DISTINCT FROM r.id AND x.antes IS NOT NULL;

  UPDATE personal p
  SET nombres = n.nombres,
      sexo = n.sexo,
      grado_id = g.id,
      directoria_id = CASE WHEN p.reparto_id IS DISTINCT FROM r.id THEN NULL ELSE p.directoria_id END,
      seccion_id = CASE WHEN p.reparto_id IS DISTINCT FROM r.id THEN NULL ELSE p.seccion_id END,
      subseccion_id = CASE WHEN p.reparto_id IS DISTINCT FROM r.id THEN NULL ELSE p.subseccion_id END,
      reparto_id = r.id,
      telefono = CASE WHEN n.telefono ~ '^(09[0-9]{8}|0[2-7][0-9]{7})$' THEN n.telefono
                      ELSE p.telefono END,
      origen = 'escalafon',
      vigente = true,
      no_vigente_desde = NULL
  FROM escalafon_nuevo n
  JOIN clasificacion c ON c.cedula = n.cedula AND c.accion IN ('ACTUALIZADO', 'REACTIVADO')
  JOIN grados g ON g.nombre = n.grado
  JOIN repartos r ON r.nombre = n.reparto
  WHERE n.carga_id = p_carga AND p.cedula = n.cedula;

  UPDATE personal p SET vigente = false, no_vigente_desde = now()
  FROM clasificacion c
  WHERE c.cedula = p.cedula AND c.accion = 'NO VIGENTE';

  DELETE FROM personal p
  USING clasificacion c
  WHERE c.cedula = p.cedula AND c.accion = 'ELIMINADO';

  UPDATE cargas_escalafon
  SET aplicada_en = now(),
      nuevos = (v_resumen ->> 'nuevos')::INT,
      actualizados = (v_resumen ->> 'actualizados')::INT,
      reactivados = (v_resumen ->> 'reactivados')::INT,
      sin_cambios = (v_resumen ->> 'sinCambios')::INT,
      pasivos = (v_resumen ->> 'noVigentes')::INT,
      eliminados = (v_resumen ->> 'eliminados')::INT
  WHERE id = p_carga;

  -- La tabla de paso se vacia: el detalle ya quedo guardado
  DELETE FROM escalafon_nuevo WHERE carga_id = p_carga;

  RETURN v_resumen;
END;
$_$;

REVOKE ALL ON FUNCTION equipos_que_quedan_libres(integer) FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('081_equipos_libres_escalafon');

COMMIT;
