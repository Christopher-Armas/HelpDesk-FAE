-- Completar ubicacion revisada y reemplazar equipos sin dejar entregas parciales.
BEGIN;

-- Al cambiar de persona no heredar la oficina del custodio anterior si faltan sus datos.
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
    UPDATE equipos SET responsable_cedula = v_cedula, responsable_texto = NULL, ubicacion_id = NULL,
      reparto_id = v_persona.reparto_id, directoria_id = v_persona.directoria_id,
      seccion_id = v_persona.seccion_id, actualizado_en = now() WHERE id = p_equipo;
  ELSIF v_nombre IS NOT NULL THEN
    IF length(v_nombre) > 150 THEN RAISE EXCEPTION 'El nombre del custodio es muy largo (máximo 150 letras).'; END IF;
    IF v_reparto IS NOT NULL AND NOT EXISTS (SELECT 1 FROM repartos WHERE id = v_reparto) THEN
      RAISE EXCEPTION 'No existe ese reparto.';
    END IF;
    UPDATE equipos SET responsable_cedula = NULL, responsable_texto = v_nombre, ubicacion_id = NULL,
      reparto_id = coalesce(v_reparto, reparto_id), directoria_id = NULL, seccion_id = NULL,
      actualizado_en = now() WHERE id = p_equipo;
  ELSE
    IF NOT EXISTS (SELECT 1 FROM ubicaciones WHERE id = v_lugar AND activa) THEN
      RAISE EXCEPTION 'No existe ese lugar.';
    END IF;
    UPDATE equipos SET responsable_cedula = NULL, responsable_texto = NULL, ubicacion_id = v_lugar,
      directoria_id = NULL, seccion_id = NULL, actualizado_en = now() WHERE id = p_equipo;
  END IF;
END;
$$;

CREATE FUNCTION completar_ubicacion_personal(p_cedula TEXT, p_reparto INT, p_directoria INT,
  p_seccion INT, p_equipos JSONB, p_pc TEXT) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path FROM CURRENT AS $$
DECLARE v_p personal%ROWTYPE; v_actual JSONB;
BEGIN
  SELECT * INTO v_p FROM personal WHERE cedula = p_cedula FOR UPDATE;
  IF NOT FOUND OR NOT v_p.vigente OR p_directoria IS NULL OR v_p.reparto_id <> p_reparto THEN
    RAISE EXCEPTION 'Los datos del personal cambiaron. Actualice la consulta.';
  END IF;
  PERFORM id FROM equipos WHERE responsable_cedula = p_cedula AND estado = 'ACTIVO' ORDER BY id FOR UPDATE;
  SELECT jsonb_agg(jsonb_build_object('id', id, 'version', actualizado_en::text) ORDER BY id)
    INTO v_actual FROM equipos WHERE responsable_cedula = p_cedula AND estado = 'ACTIVO';
  IF v_actual IS NULL OR v_actual IS DISTINCT FROM p_equipos OR EXISTS (
    SELECT 1 FROM equipos WHERE responsable_cedula = p_cedula AND estado = 'ACTIVO'
      AND (en_reparacion OR reparto_id <> p_reparto OR directoria_id IS DISTINCT FROM p_directoria
        OR seccion_id IS DISTINCT FROM p_seccion)) THEN
    RAISE EXCEPTION 'El inventario cambió o sus ubicaciones no coinciden. Actualice la consulta.';
  END IF;
  IF (v_p.directoria_id IS NOT NULL AND v_p.directoria_id <> p_directoria)
    OR (v_p.seccion_id IS NOT NULL AND v_p.seccion_id IS DISTINCT FROM p_seccion) THEN
    RAISE EXCEPTION 'La ubicación del personal ya tiene otro dato. Revíselo manualmente.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM directorias WHERE id = p_directoria)
    OR (p_seccion IS NOT NULL AND NOT EXISTS (SELECT 1 FROM secciones
      WHERE id = p_seccion AND directoria_id = p_directoria)) THEN
    RAISE EXCEPTION 'La directoría o la sección propuesta no es válida.';
  END IF;
  IF v_p.directoria_id IS NULL THEN
    INSERT INTO personal_historial(cedula, dato, antes, despues, pc)
    SELECT p_cedula, 'directoria', NULL, nombre, p_pc FROM directorias WHERE id = p_directoria;
  END IF;
  IF v_p.seccion_id IS NULL AND p_seccion IS NOT NULL THEN
    INSERT INTO personal_historial(cedula, dato, antes, despues, pc)
    SELECT p_cedula, 'seccion', NULL, nombre, p_pc FROM secciones WHERE id = p_seccion;
  END IF;
  UPDATE personal SET directoria_id = coalesce(directoria_id, p_directoria),
    seccion_id = coalesce(seccion_id, p_seccion) WHERE cedula = p_cedula;
END;
$$;

CREATE FUNCTION reemplazar_equipo(p_anterior INT, p_nuevo INT, p_cedula TEXT,
  p_version_anterior TIMESTAMPTZ, p_version_nuevo TIMESTAMPTZ,
  p_motivo TEXT, p_usuario TEXT, p_pc TEXT) RETURNS INT[]
LANGUAGE plpgsql SECURITY DEFINER SET search_path FROM CURRENT AS $$
DECLARE v_a equipos%ROWTYPE; v_n equipos%ROWTYPE; v_mov_a INT; v_mov_n INT; v_lugar TEXT;
BEGIN
  IF p_anterior = p_nuevo OR length(btrim(coalesce(p_motivo,''))) NOT BETWEEN 1 AND 500 THEN
    RAISE EXCEPTION 'Elija dos equipos distintos y escriba el motivo del reemplazo.';
  END IF;
  PERFORM cedula FROM personal WHERE cedula = p_cedula AND vigente FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'La persona ya no consta vigente.'; END IF;
  PERFORM id FROM equipos WHERE id IN (p_anterior, p_nuevo) ORDER BY id FOR UPDATE;
  SELECT * INTO v_a FROM equipos WHERE id = p_anterior;
  SELECT * INTO v_n FROM equipos WHERE id = p_nuevo;
  IF v_a.id IS NULL OR v_n.id IS NULL OR v_a.actualizado_en IS DISTINCT FROM p_version_anterior
    OR v_n.actualizado_en IS DISTINCT FROM p_version_nuevo THEN
    RAISE EXCEPTION 'Los equipos cambiaron. Actualice la consulta antes de continuar.';
  END IF;
  IF v_a.estado <> 'ACTIVO' OR v_a.en_reparacion OR v_a.responsable_cedula IS DISTINCT FROM p_cedula THEN
    RAISE EXCEPTION 'El equipo anterior ya no está disponible a nombre de esa persona.';
  END IF;
  IF v_n.estado <> 'ACTIVO' OR v_n.en_reparacion OR situacion_equipo(v_n) NOT IN ('EN BODEGA','SIN CUSTODIO') THEN
    RAISE EXCEPTION 'El reemplazo debe estar en bodega o sin custodio. Primero registre su devolución.';
  END IF;
  SELECT concat_ws(' / ', r.nombre, coalesce(d.nombre,'Directoría sin asignar'),
    coalesce(s.nombre,'Sección sin asignar')) INTO v_lugar
    FROM repartos r LEFT JOIN directorias d ON d.id = v_a.directoria_id
    LEFT JOIN secciones s ON s.id = v_a.seccion_id WHERE r.id = v_a.reparto_id;
  v_mov_a := mover_equipo(p_anterior, 'A BODEGA', NULL,
    'Reemplazo por ' || v_n.codigo_tic || '. Retirado de ' || v_lugar || '. ' || p_motivo, p_usuario, p_pc);
  UPDATE equipos SET directoria_id = NULL, seccion_id = NULL WHERE id = p_anterior;
  v_mov_n := mover_equipo(p_nuevo, 'CAMBIO DE CUSTODIO', jsonb_build_object('cedula', p_cedula),
    'Reemplaza a ' || v_a.codigo_tic || '. Entregado en ' || v_lugar || '. ' || p_motivo, p_usuario, p_pc);
  -- La entrega se confirma en la ubicacion registrada del equipo retirado.
  UPDATE equipos SET reparto_id = v_a.reparto_id, directoria_id = v_a.directoria_id,
    seccion_id = v_a.seccion_id, actualizado_en = now() WHERE id = p_nuevo;
  INSERT INTO equipos_historial(equipo_id, nota, cambios, pc)
    SELECT p_anterior, 'Ubicación retirada al devolver a bodega. Reemplazo registrado por ' || p_usuario,
      cambios_entre(ficha_equipo(v_a), ficha_equipo(e)), p_pc FROM equipos e WHERE id = p_anterior;
  INSERT INTO equipos_historial(equipo_id, nota, cambios, pc)
    SELECT p_nuevo, 'Ubicación confirmada al entregar reemplazo. Registrado por ' || p_usuario,
      cambios_entre(ficha_equipo(v_n), ficha_equipo(e)), p_pc FROM equipos e WHERE id = p_nuevo;
  RETURN ARRAY[v_mov_a, v_mov_n];
END;
$$;

REVOKE ALL ON FUNCTION completar_ubicacion_personal(TEXT, INT, INT, INT, JSONB, TEXT),
  reemplazar_equipo(INT, INT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT, TEXT) FROM PUBLIC;
INSERT INTO migraciones(version) VALUES ('051_rastreo_y_reemplazo');
COMMIT;
