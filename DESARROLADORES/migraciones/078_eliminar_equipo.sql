-- 078 (2026-12-09): eliminar del parque informatico un equipo metido por error. Solo el
-- administrador maestro, con motivo, y solo si el equipo no tiene tickets (si tiene historia real se
-- da de baja). No queda rastro en el parque, pero si en equipos_eliminados: la fila entera del
-- equipo, sus movimientos y su historial, con el motivo, quien y cuando.
-- Despues de aplicarla, correr db/usuario_app.sql.
BEGIN;

CREATE TABLE public.equipos_eliminados (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  equipo_id integer NOT NULL,
  codigo_tic character varying(20),
  datos jsonb NOT NULL,
  movimientos jsonb NOT NULL,
  historial jsonb NOT NULL,
  motivo character varying(300) NOT NULL,
  eliminado_por character varying(200),
  eliminado_en timestamp with time zone NOT NULL DEFAULT now()
);

CREATE FUNCTION public.eliminar_equipo(p_equipo integer, p_motivo text, p_quien integer)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_e      equipos%ROWTYPE;
  v_motivo TEXT := nullif(btrim(p_motivo), '');
  v_quien  TEXT;
BEGIN
  IF NOT coalesce(administrador_es_maestro(p_quien), false) THEN
    RAISE EXCEPTION 'Solo el administrador maestro puede eliminar un equipo del parque.';
  END IF;
  IF v_motivo IS NULL THEN
    RAISE EXCEPTION 'Escriba el motivo para eliminar el equipo.';
  END IF;
  SELECT * INTO v_e FROM equipos WHERE id = p_equipo FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe ese equipo.';
  END IF;
  IF EXISTS (SELECT 1 FROM tickets t WHERE t.equipo_codigo IN (v_e.codigo, v_e.codigo_tic)) THEN
    RAISE EXCEPTION 'El equipo tiene tickets: no se puede eliminar. Si ya no se usa, dele de baja.';
  END IF;
  SELECT a.nombre INTO v_quien FROM administradores a WHERE a.id = p_quien;

  INSERT INTO equipos_eliminados (equipo_id, codigo_tic, datos, movimientos, historial, motivo,
    eliminado_por)
  VALUES (v_e.id, v_e.codigo_tic, to_jsonb(v_e),
    (SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY m.fecha), '[]'::jsonb)
       FROM equipos_movimientos m WHERE m.equipo_id = p_equipo),
    (SELECT coalesce(jsonb_agg(to_jsonb(h)), '[]'::jsonb)
       FROM equipos_historial h WHERE h.equipo_id = p_equipo),
    left(v_motivo, 300), v_quien);

  UPDATE inventario_nuevo SET equipo_id = NULL WHERE equipo_id = p_equipo;
  DELETE FROM equipos_historial WHERE equipo_id = p_equipo;
  DELETE FROM equipos_movimientos WHERE equipo_id = p_equipo;
  DELETE FROM equipos WHERE id = p_equipo;
  RETURN v_e.codigo_tic;
END
$function$;

REVOKE ALL ON FUNCTION eliminar_equipo(integer, text, integer) FROM PUBLIC;
REVOKE ALL ON equipos_eliminados FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('078_eliminar_equipo');

COMMIT;
