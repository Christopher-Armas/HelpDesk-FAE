-- Desbloquear "Encerar el sistema" desde la app (2026-11-27, pedido de Christopher): el
-- administrador maestro lo vuelve a habilitar escribiendo su propia clave. La app la verifica con
-- verificar_administrador (cuenta los intentos fallidos y bloquea como al entrar) y despues llama a
-- esta funcion, que exige un maestro activo.
BEGIN;

CREATE FUNCTION desbloquear_encerado(p_quien INT) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
BEGIN
  IF NOT administrador_es_maestro(p_quien) THEN
    RAISE EXCEPTION 'Solo un administrador maestro puede hacer esto.';
  END IF;
  DELETE FROM configuracion WHERE clave = 'encerado_bloqueado';
END;
$$;

REVOKE ALL ON FUNCTION desbloquear_encerado(INT) FROM PUBLIC;
INSERT INTO migraciones(version) VALUES ('062_desbloquear_encerado');
COMMIT;
