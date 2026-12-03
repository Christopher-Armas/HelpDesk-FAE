-- 068 (2026-12-02, pedido de Christopher): "Ninguna" en directoria, seccion y subseccion.
-- actualizar_personal tomaba NULL como "dejar lo que tenia", asi que no habia forma de vaciarlas.
-- Ahora 0 las deja vacias (los id reales empiezan en 1); NULL sigue igual. Misma firma: los
-- permisos de helpdesk_app no cambian.
BEGIN;

CREATE OR REPLACE FUNCTION public.actualizar_personal(p_cedula text, p_grado_id integer, p_reparto_id integer, p_telefono text, p_pc text, p_ticket_id integer DEFAULT NULL::integer, p_directoria_id integer DEFAULT NULL::integer, p_seccion_id integer DEFAULT NULL::integer, p_subseccion_id integer DEFAULT NULL::integer) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $_$
DECLARE
  v_grado_id      INT;
  v_reparto_id    INT;
  v_telefono      TEXT;
  v_directoria_id INT;
  v_seccion_id    INT;
  v_subseccion_id INT;
  v_nueva_dir     INT;
  v_nueva_sec     INT;
  v_nueva_sub     INT;
  v_cambios       INT := 0;
BEGIN
  SELECT grado_id, reparto_id, telefono, directoria_id, seccion_id, subseccion_id
  INTO v_grado_id, v_reparto_id, v_telefono, v_directoria_id, v_seccion_id, v_subseccion_id
  FROM personal WHERE cedula = p_cedula FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La cédula % no consta en el escalafón.', p_cedula;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM grados WHERE id = p_grado_id) THEN
    RAISE EXCEPTION 'El grado elegido no existe.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM repartos WHERE id = p_reparto_id) THEN
    RAISE EXCEPTION 'El reparto elegido no existe.';
  END IF;
  IF coalesce(p_telefono, '') !~ '^(09[0-9]{8}|0[2-7][0-9]{7})$' THEN
    RAISE EXCEPTION 'El teléfono % no es válido.', p_telefono;
  END IF;

  -- NULL deja lo que tenia; 0 la deja vacia ("Ninguna", 068)
  v_nueva_dir := CASE
    WHEN p_directoria_id = 0 THEN NULL
    ELSE coalesce(p_directoria_id, v_directoria_id)
  END;
  v_nueva_sec := CASE
    WHEN p_seccion_id = 0 THEN NULL
    WHEN p_seccion_id IS NOT NULL THEN p_seccion_id
    WHEN v_nueva_dir IS DISTINCT FROM v_directoria_id THEN NULL
    ELSE v_seccion_id
  END;
  v_nueva_sub := CASE
    WHEN p_subseccion_id = 0 THEN NULL
    WHEN p_subseccion_id IS NOT NULL THEN p_subseccion_id
    WHEN v_nueva_sec IS DISTINCT FROM v_seccion_id THEN NULL
    ELSE v_subseccion_id
  END;
  IF v_nueva_dir IS NOT NULL AND NOT EXISTS (SELECT 1 FROM directorias WHERE id = v_nueva_dir) THEN
    RAISE EXCEPTION 'La directoría elegida no existe.';
  END IF;
  IF v_nueva_sec IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM secciones WHERE id = v_nueva_sec AND directoria_id = v_nueva_dir) THEN
    RAISE EXCEPTION 'La sección elegida no es de esa directoría.';
  END IF;
  IF v_nueva_sub IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM subsecciones WHERE id = v_nueva_sub AND seccion_id = v_nueva_sec) THEN
    RAISE EXCEPTION 'La subsección elegida no es de esa sección.';
  END IF;

  IF p_grado_id <> v_grado_id THEN
    INSERT INTO personal_historial (cedula, dato, antes, despues, pc, ticket_id)
    SELECT p_cedula, 'grado', a.nombre, d.nombre, p_pc, p_ticket_id
    FROM grados a, grados d WHERE a.id = v_grado_id AND d.id = p_grado_id;
    v_cambios := v_cambios + 1;
  END IF;

  IF p_reparto_id <> v_reparto_id THEN
    INSERT INTO personal_historial (cedula, dato, antes, despues, pc, ticket_id)
    SELECT p_cedula, 'reparto', a.nombre, d.nombre, p_pc, p_ticket_id
    FROM repartos a, repartos d WHERE a.id = v_reparto_id AND d.id = p_reparto_id;
    v_cambios := v_cambios + 1;
  END IF;

  IF p_telefono IS DISTINCT FROM v_telefono THEN
    INSERT INTO personal_historial (cedula, dato, antes, despues, pc, ticket_id)
    VALUES (p_cedula, 'telefono', v_telefono, p_telefono, p_pc, p_ticket_id);
    v_cambios := v_cambios + 1;
  END IF;

  IF v_nueva_dir IS DISTINCT FROM v_directoria_id THEN
    INSERT INTO personal_historial (cedula, dato, antes, despues, pc, ticket_id)
    VALUES (p_cedula, 'directoria',
            (SELECT nombre FROM directorias WHERE id = v_directoria_id),
            (SELECT nombre FROM directorias WHERE id = v_nueva_dir), p_pc, p_ticket_id);
    v_cambios := v_cambios + 1;
  END IF;

  IF v_nueva_sec IS DISTINCT FROM v_seccion_id THEN
    INSERT INTO personal_historial (cedula, dato, antes, despues, pc, ticket_id)
    VALUES (p_cedula, 'seccion',
            (SELECT nombre FROM secciones WHERE id = v_seccion_id),
            (SELECT nombre FROM secciones WHERE id = v_nueva_sec), p_pc, p_ticket_id);
    v_cambios := v_cambios + 1;
  END IF;

  IF v_nueva_sub IS DISTINCT FROM v_subseccion_id THEN
    INSERT INTO personal_historial (cedula, dato, antes, despues, pc, ticket_id)
    VALUES (p_cedula, 'subseccion',
            (SELECT nombre FROM subsecciones WHERE id = v_subseccion_id),
            (SELECT nombre FROM subsecciones WHERE id = v_nueva_sub), p_pc, p_ticket_id);
    v_cambios := v_cambios + 1;
  END IF;

  IF v_cambios > 0 THEN
    UPDATE personal
    SET grado_id = p_grado_id, reparto_id = p_reparto_id, telefono = p_telefono,
        directoria_id = v_nueva_dir, seccion_id = v_nueva_sec, subseccion_id = v_nueva_sub
    WHERE cedula = p_cedula;
  END IF;
  RETURN v_cambios;
END;
$_$;

INSERT INTO migraciones (version) VALUES ('068_ubicacion_ninguna');

COMMIT;
