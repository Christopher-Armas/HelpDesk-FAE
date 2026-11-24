-- Escalafon a nivel Fuerza: cuando el escalafon nuevo cambia a una persona de reparto, su
-- directoria, su seccion y su subseccion eran de su reparto anterior. Antes se conservaban y
-- quedaban datos falsos sin aviso; ahora se vacian al aplicar, se anotan en su historial y la
-- vista previa lo dice antes de aplicar. Las funciones son las de la 021 con ese cambio.
BEGIN;

CREATE OR REPLACE FUNCTION clasificar_escalafon(p_carga INT)
RETURNS TABLE (cedula VARCHAR, nombres VARCHAR, accion TEXT, detalle TEXT)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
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
              THEN 'ya no consta; se conserva porque tiene tickets o historial'
              ELSE 'ya no consta y no tiene tickets' END
  FROM personal p
  WHERE p.origen = 'escalafon' AND p.vigente
    AND NOT EXISTS (SELECT 1 FROM escalafon_nuevo n WHERE n.carga_id = p_carga AND n.cedula = p.cedula);
$$;

CREATE OR REPLACE FUNCTION aplicar_escalafon(p_carga INT, p_confirmar_pocos BOOLEAN) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_resumen JSONB;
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

  INSERT INTO cargas_escalafon_detalle (carga_id, cedula, nombres, accion, detalle)
  SELECT p_carga, cedula, nombres, accion, detalle FROM clasificacion WHERE accion <> 'SIN CAMBIOS';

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
$$;

INSERT INTO migraciones(version) VALUES ('053_pase_de_reparto');
COMMIT;
