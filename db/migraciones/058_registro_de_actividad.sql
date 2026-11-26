-- Registro de actividad: quien hizo cada cambio (registrar, atender, solucionar, anular, cuentas,
-- equipos, escalafon, reportes descargados...), desde que PC y cuando. Junto con los ingresos (023)
-- permite saber quien entro, quien fue el ultimo y que hizo. Lo ve solo el administrador maestro.
-- La app solo agrega filas con registrar_actividad(): no las cambia ni las borra. Se conservan
-- 12 meses, como los ingresos (LOPDP).
BEGIN;

CREATE TABLE actividad (
  id      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  fecha   TIMESTAMPTZ NOT NULL DEFAULT now(),
  rol     VARCHAR(10) NOT NULL CHECK (rol IN ('admin', 'tecnico', 'usuario')),
  -- Administrador: su usuario. Tecnico: su nombre. Solicitante: su cedula
  usuario VARCHAR(150) NOT NULL,
  pc      VARCHAR(100),
  accion  VARCHAR(120) NOT NULL,
  detalle VARCHAR(300)
);
CREATE INDEX actividad_fecha ON actividad (fecha);

CREATE FUNCTION registrar_actividad(p_rol TEXT, p_usuario TEXT, p_pc TEXT, p_accion TEXT,
  p_detalle TEXT) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
BEGIN
  INSERT INTO actividad (rol, usuario, pc, accion, detalle)
  VALUES (p_rol, left(p_usuario, 150), left(p_pc, 100), left(p_accion, 120), left(p_detalle, 300));
  -- Conservacion de 12 meses: lo vencido se borra al anotar (con el indice por fecha es rapido)
  DELETE FROM actividad WHERE fecha < now() - INTERVAL '12 months';
END;
$$;

-- Ingresos y actividad juntos, lo mas nuevo primero. p_texto busca en la persona, la PC, la
-- accion y el detalle.
CREATE FUNCTION ver_actividad(p_desde DATE, p_hasta DATE, p_texto TEXT, p_limite INT)
RETURNS TABLE (fecha TIMESTAMPTZ, rol TEXT, usuario TEXT, pc TEXT, accion TEXT, detalle TEXT)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
  SELECT * FROM (
    SELECT i.fecha, i.rol::TEXT AS rol, i.usuario::TEXT AS usuario, i.pc::TEXT AS pc,
      CASE i.evento WHEN 'ENTRADA' THEN 'Entró al HelpDesk'
                    WHEN 'SALIDA' THEN 'Salió del HelpDesk'
                    ELSE 'Clave equivocada al entrar' END AS accion,
      NULL::TEXT AS detalle
    FROM ingresos i
    UNION ALL
    SELECT a.fecha, a.rol::TEXT, a.usuario::TEXT, a.pc::TEXT, a.accion::TEXT, a.detalle::TEXT
    FROM actividad a
  ) t
  WHERE t.fecha >= p_desde AND t.fecha < p_hasta + 1
    AND (coalesce(btrim(p_texto), '') = ''
         OR concat_ws(' ', t.usuario, t.pc, t.accion, t.detalle) ILIKE '%' || btrim(p_texto) || '%')
  ORDER BY t.fecha DESC
  LIMIT least(greatest(coalesce(p_limite, 500), 1), 2000);
$$;

REVOKE ALL ON actividad FROM PUBLIC;
REVOKE ALL ON FUNCTION registrar_actividad(TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION ver_actividad(DATE, DATE, TEXT, INT) FROM PUBLIC;
INSERT INTO migraciones(version) VALUES ('058_registro_de_actividad');
COMMIT;
