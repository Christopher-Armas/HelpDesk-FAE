-- 077 (2026-12-09): quitar de la lista una cuenta del portal de usuarios sin borrarla. La cuenta
-- queda desactivada y oculta en "Cuentas del portal", con fecha y quien la quito. Si despues se
-- vuelve a habilitar a esa persona (habilitar_solicitante), la cuenta reaparece. La habilitacion por
-- grupos no reactiva las cuentas quitadas.
-- Despues de aplicarla, correr db/usuario_app.sql.
BEGIN;

ALTER TABLE usuarios_solicitantes
  ADD COLUMN quitada_en timestamp with time zone,
  ADD COLUMN quitada_por character varying(200);

-- Igual que antes, sin las cuentas quitadas
CREATE OR REPLACE FUNCTION public.listar_solicitantes()
 RETURNS TABLE(id integer, cedula text, nombre text, activo boolean, clave_temporal boolean, bloqueado boolean)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT u.id, u.cedula, p.nombres::text, u.activo, u.clave_temporal,
    coalesce(u.bloqueado_hasta > clock_timestamp(), false)
  FROM usuarios_solicitantes u JOIN personal p ON p.cedula = u.cedula
  WHERE u.quitada_en IS NULL
  ORDER BY p.nombres;
$function$;

-- Igual que antes; ademas, una cuenta quitada vuelve a la lista
CREATE OR REPLACE FUNCTION public.habilitar_solicitante(p_cedula text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_clave TEXT := p_cedula;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM personal WHERE cedula = p_cedula AND vigente) THEN
    RAISE EXCEPTION 'La persona debe constar vigente en el escalafón.';
  END IF;
  IF EXISTS (SELECT 1 FROM usuarios_solicitantes WHERE cedula = p_cedula) THEN
    v_clave := nueva_clave_temporal();
  END IF;
  INSERT INTO usuarios_solicitantes (cedula, clave_cifrada)
  VALUES (p_cedula, crypt(v_clave, gen_salt('bf', 10)))
  ON CONFLICT (cedula) DO UPDATE SET clave_cifrada = EXCLUDED.clave_cifrada,
    activo = true, clave_temporal = true, intentos = 0, bloqueado_hasta = NULL,
    quitada_en = NULL, quitada_por = NULL;
  RETURN v_clave;
END;
$function$;

CREATE FUNCTION public.quitar_solicitante(p_id integer, p_quien text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE usuarios_solicitantes
  SET activo = false, quitada_en = now(), quitada_por = left(coalesce(p_quien, ''), 200)
  WHERE id = p_id AND quitada_en IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe esa cuenta o ya se quito de la lista.';
  END IF;
END
$function$;

REVOKE ALL ON FUNCTION quitar_solicitante(integer, text) FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('077_quitar_cuenta_del_portal');

COMMIT;
