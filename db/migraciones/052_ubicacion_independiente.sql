-- El equipo y la persona se manejan por separado, como en la gestion de activos y en el
-- reglamento de bienes: el reparto del equipo es el inventario al que pertenece, su directoria y
-- seccion son donde esta, y el responsable es su custodio. Asignar un equipo a una persona ya no
-- copia el reparto ni la ubicacion de la persona; solo se llenan los datos vacios del equipo.
-- Tambien corrige los equipos de la matriz de la JECIB (Comando General) que quedaron con el
-- reparto del escalafon de su responsable al preparar la plantilla.
BEGIN;

CREATE OR REPLACE FUNCTION poner_custodio(p_equipo INT, p_custodio JSONB) RETURNS VOID
LANGUAGE plpgsql SET search_path FROM CURRENT AS $$
DECLARE
  v_cedula TEXT := nullif(btrim(p_custodio ->> 'cedula'), '');
  v_nombre TEXT := nullif(upper(regexp_replace(btrim(p_custodio ->> 'nombre'), '\s+', ' ', 'g')), '');
  v_lugar INT := (p_custodio ->> 'ubicacion_id')::INT;
  v_reparto INT := (p_custodio ->> 'reparto_id')::INT;
  v_persona personal%ROWTYPE;
BEGIN
  IF (v_cedula IS NOT NULL)::INT + (v_nombre IS NOT NULL)::INT + (v_lugar IS NOT NULL)::INT <> 1 THEN
    RAISE EXCEPTION 'Elija un solo custodio: una persona del escalafón, una persona escrita a mano o un lugar.';
  END IF;
  IF v_cedula IS NOT NULL THEN
    SELECT * INTO v_persona FROM personal WHERE cedula = v_cedula AND vigente;
    IF NOT FOUND THEN RAISE EXCEPTION 'La persona debe constar vigente en el escalafón.'; END IF;
    -- El reparto del equipo no cambia. La directoria y la seccion de la persona solo se usan si al
    -- equipo le faltan; la seccion, solo si es de la misma directoria del equipo.
    UPDATE equipos SET responsable_cedula = v_cedula, responsable_texto = NULL, ubicacion_id = NULL,
      seccion_id = CASE
        WHEN seccion_id IS NOT NULL THEN seccion_id
        WHEN coalesce(directoria_id, v_persona.directoria_id) = v_persona.directoria_id
          THEN v_persona.seccion_id
      END,
      directoria_id = coalesce(directoria_id, v_persona.directoria_id),
      actualizado_en = now() WHERE id = p_equipo;
  ELSIF v_nombre IS NOT NULL THEN
    IF length(v_nombre) > 150 THEN RAISE EXCEPTION 'El nombre del custodio es muy largo (máximo 150 letras).'; END IF;
    IF v_reparto IS NOT NULL AND NOT EXISTS (SELECT 1 FROM repartos WHERE id = v_reparto) THEN
      RAISE EXCEPTION 'No existe ese reparto.';
    END IF;
    -- Una persona escrita a mano tampoco mueve el equipo de su directoria y seccion
    UPDATE equipos SET responsable_cedula = NULL, responsable_texto = v_nombre, ubicacion_id = NULL,
      reparto_id = coalesce(v_reparto, reparto_id), actualizado_en = now() WHERE id = p_equipo;
  ELSE
    IF NOT EXISTS (SELECT 1 FROM ubicaciones WHERE id = v_lugar AND activa) THEN
      RAISE EXCEPTION 'No existe ese lugar.';
    END IF;
    -- Un lugar (la bodega, por ejemplo) si es la ubicacion: se quitan la directoria y la seccion
    UPDATE equipos SET responsable_cedula = NULL, responsable_texto = NULL, ubicacion_id = v_lugar,
      directoria_id = NULL, seccion_id = NULL, actualizado_en = now() WHERE id = p_equipo;
  END IF;
END;
$$;

-- Correccion de datos. Solo equipos que cumplen todo esto:
-- 1. Se cargaron de la plantilla hecha desde la matriz de la JECIB (inventario del Comando General).
-- 2. Su reparto no es COMG y es el mismo del escalafon de su responsable.
-- 3. No tuvieron ningun cambio despues de la carga (un solo historial y un solo movimiento).
-- Asi no se toca nada que alguien ya haya corregido a mano. Cada uno queda en su historial.
DO $$
DECLARE
  v_comg INT := (SELECT id FROM repartos WHERE nombre = 'COMG');
  v_e equipos%ROWTYPE;
  v_n INT := 0;
BEGIN
  IF v_comg IS NULL THEN
    RAISE NOTICE 'No existe el reparto COMG: no se corrige ningún equipo.';
    RETURN;
  END IF;
  FOR v_e IN
    SELECT e.* FROM equipos e JOIN personal p ON p.cedula = e.responsable_cedula
    WHERE e.reparto_id <> v_comg AND e.reparto_id = p.reparto_id
      AND EXISTS (SELECT 1 FROM equipos_historial h WHERE h.equipo_id = e.id
        AND h.nota LIKE '%Cargado con la plantilla Plantilla equipos - desde la matriz.xlsx')
      AND (SELECT count(*) FROM equipos_historial h WHERE h.equipo_id = e.id) = 1
      AND (SELECT count(*) FROM equipos_movimientos m WHERE m.equipo_id = e.id) = 1
    ORDER BY e.id FOR UPDATE OF e
  LOOP
    UPDATE equipos SET reparto_id = v_comg, actualizado_en = now() WHERE id = v_e.id;
    INSERT INTO equipos_historial (equipo_id, nota, cambios, pc)
    SELECT v_e.id,
      'Reparto corregido a COMG: es de la matriz del Comando General y se había copiado del escalafón del responsable',
      cambios_entre(ficha_equipo(v_e), ficha_equipo(e)), 'MIGRACION 052'
    FROM equipos e WHERE e.id = v_e.id;
    v_n := v_n + 1;
  END LOOP;
  RAISE NOTICE 'Equipos corregidos a COMG: %', v_n;
END;
$$;

INSERT INTO migraciones(version) VALUES ('052_ubicacion_independiente');
COMMIT;
