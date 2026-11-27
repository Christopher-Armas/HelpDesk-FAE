-- Encerar el sistema (2026-11-27): deja en cero lo de prueba antes del uso real, desde la app.
-- Borra los tickets (con su historial, reservas y numeracion), los tecnicos y los informes tecnicos
-- con su numeracion, y los contadores internos vuelven a 1. El proximo ticket es 001 del ano.
-- Conserva administradores, escalafon, equipos, cuentas de usuarios, imagenes, configuracion,
-- firmas de la orden, ingresos y el registro de actividad. Es lo mismo que
-- DESARROLADORES/limpiar_datos_de_prueba.sql.
-- Solo un administrador maestro; la app saca un respaldo antes y pide escribir ENCERAR.
-- Cuando empieza el uso real, el maestro lo bloquea (bloquear_encerado); desde ahi la app ya no
-- puede encerar. Solo TICs lo desbloquea en la base:
--   DELETE FROM configuracion WHERE clave = 'encerado_bloqueado';
BEGIN;

CREATE FUNCTION estado_encerado()
RETURNS TABLE (tickets BIGINT, tecnicos BIGINT, informes BIGINT, bloqueado BOOLEAN)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
  SELECT (SELECT count(*) FROM tickets), (SELECT count(*) FROM tecnicos),
    (SELECT count(*) FROM informes_tecnicos),
    EXISTS (SELECT 1 FROM configuracion WHERE clave = 'encerado_bloqueado');
$$;

CREATE FUNCTION encerar_sistema(p_quien INT) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
BEGIN
  IF NOT administrador_es_maestro(p_quien) THEN
    RAISE EXCEPTION 'Solo un administrador maestro puede encerar el sistema.';
  END IF;
  IF EXISTS (SELECT 1 FROM configuracion WHERE clave = 'encerado_bloqueado') THEN
    RAISE EXCEPTION 'El sistema ya está en uso real: encerar está bloqueado. Solo TICs puede desbloquearlo.';
  END IF;
  DELETE FROM ticket_historial;
  UPDATE personal_historial SET ticket_id = NULL WHERE ticket_id IS NOT NULL;
  DELETE FROM tickets;
  DELETE FROM ticket_reservas;
  DELETE FROM numeracion_anual;
  DELETE FROM informes_tecnicos;
  DELETE FROM numeracion_informes;
  DELETE FROM tecnicos;
  -- Los contadores internos vuelven a empezar
  PERFORM setval(pg_get_serial_sequence('tickets', 'id'), 1, false);
  PERFORM setval(pg_get_serial_sequence('ticket_historial', 'id'), 1, false);
  PERFORM setval(pg_get_serial_sequence('tecnicos', 'id'), 1, false);
  PERFORM setval(pg_get_serial_sequence('informes_tecnicos', 'id'), 1, false);
END;
$$;

-- Empezo el uso real: desde ahora no se puede encerar desde la app
CREATE FUNCTION bloquear_encerado(p_quien INT) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
BEGIN
  IF NOT administrador_es_maestro(p_quien) THEN
    RAISE EXCEPTION 'Solo un administrador maestro puede hacer esto.';
  END IF;
  INSERT INTO configuracion (clave, valor, descripcion)
  VALUES ('encerado_bloqueado', to_char(now(), 'YYYY-MM-DD HH24:MI'),
    'Inicio del uso real: encerar el sistema esta bloqueado desde la app')
  ON CONFLICT (clave) DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION estado_encerado() FROM PUBLIC;
REVOKE ALL ON FUNCTION encerar_sistema(INT) FROM PUBLIC;
REVOKE ALL ON FUNCTION bloquear_encerado(INT) FROM PUBLIC;
INSERT INTO migraciones(version) VALUES ('061_encerar_sistema');
COMMIT;
