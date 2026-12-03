-- 070 (2026-12-02, pedido de Christopher): el administrador maestro puede eliminar un tecnico
-- dejando registro. No se borra la fila: sus tickets e historial siguen con su nombre. Queda
-- inactivo, sin clave, fuera de las listas y con fecha, quien lo elimino y el motivo. No se
-- puede eliminar si tiene tickets abiertos (esperando, siendo atendido o en espera).
BEGIN;

ALTER TABLE tecnicos
  ADD COLUMN IF NOT EXISTS eliminado_en timestamp with time zone,
  ADD COLUMN IF NOT EXISTS eliminado_por character varying(200),
  ADD COLUMN IF NOT EXISTS eliminado_motivo character varying(300);

CREATE OR REPLACE FUNCTION public.eliminar_tecnico(p_id integer, p_quien integer, p_motivo text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_abiertos INT;
  v_quien    TEXT;
BEGIN
  IF NOT administrador_es_maestro(p_quien) THEN
    RAISE EXCEPTION 'Solo el administrador maestro puede eliminar un técnico.';
  END IF;
  IF btrim(coalesce(p_motivo, '')) = '' THEN
    RAISE EXCEPTION 'Escriba el motivo para eliminar al técnico.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM tecnicos WHERE id = p_id AND eliminado_en IS NULL) THEN
    RAISE EXCEPTION 'El técnico no existe o ya fue eliminado.';
  END IF;
  SELECT count(*) INTO v_abiertos FROM tickets WHERE tecnico_id = p_id AND estado_id IN (1, 2, 3);
  IF v_abiertos > 0 THEN
    RAISE EXCEPTION 'El técnico tiene % ticket(s) abierto(s). Asígnelos a otro técnico antes de eliminarlo.', v_abiertos;
  END IF;
  SELECT nombre INTO v_quien FROM administradores WHERE id = p_quien;
  UPDATE tecnicos
  SET activo = false, clave_cifrada = NULL, bloqueado_hasta = NULL,
      eliminado_en = now(), eliminado_por = v_quien, eliminado_motivo = left(btrim(p_motivo), 300)
  WHERE id = p_id;
END;
$function$;

-- Los eliminados no se reactivan
CREATE OR REPLACE FUNCTION public.activar_tecnico(p_id integer, p_activo boolean)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ UPDATE tecnicos SET activo = p_activo WHERE id = p_id AND eliminado_en IS NULL $function$;

-- La lista de Cuentas de TICs ya no los muestra
CREATE OR REPLACE FUNCTION public.usuarios_tecnicos()
 RETURNS TABLE(id integer, nombres text, activo boolean, tiene_clave boolean, bloqueado boolean, ultimo_ingreso timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT t.id, t.nombres, t.activo, t.clave_cifrada IS NOT NULL,
         coalesce(t.bloqueado_hasta > now(), false), t.ultimo_ingreso
  FROM tecnicos t
  WHERE t.eliminado_en IS NULL
  ORDER BY t.activo DESC, t.nombres
$function$;

-- El registro de los eliminados, con cuantos tickets atendieron
CREATE OR REPLACE FUNCTION public.tecnicos_eliminados()
 RETURNS TABLE(id integer, nombres text, eliminado_en timestamp with time zone, eliminado_por text, motivo text, tickets integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT t.id, t.nombres::text, t.eliminado_en, t.eliminado_por::text, t.eliminado_motivo::text,
         (SELECT count(*)::int FROM tickets k WHERE k.tecnico_id = t.id)
  FROM tecnicos t
  WHERE t.eliminado_en IS NOT NULL
  ORDER BY t.eliminado_en DESC
$function$;

REVOKE ALL ON FUNCTION eliminar_tecnico(integer, integer, text), tecnicos_eliminados() FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('070_eliminar_tecnico');

COMMIT;
