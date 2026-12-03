-- Registro de actividad con identidad (2026-11-30, especificacion UX "correciones 2"): cada fila
-- guarda, ademas del usuario y la PC, el nombre real, la credencial (cedula del tecnico o usuario
-- del administrador) y la IP de la PC. Tambien la IP de cada ingreso.
-- Compatible con las PCs que todavia tienen la version anterior: las funciones viejas
-- (registrar_actividad de 5 datos, registrar_ingreso de 4 y ver_actividad) siguen igual; las nuevas
-- son otras firmas. Las filas viejas quedan sin nombre, cedula ni IP ("No registrado" en pantalla).
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/066_actividad_con_identidad.sql
--   Despues, usuario_app.sql (permisos de la app).
BEGIN;

ALTER TABLE actividad
  ADD COLUMN nombre VARCHAR(150),
  ADD COLUMN cedula VARCHAR(30),
  ADD COLUMN ip     VARCHAR(45);
ALTER TABLE ingresos ADD COLUMN ip VARCHAR(45);

CREATE FUNCTION registrar_actividad(p_rol TEXT, p_usuario TEXT, p_pc TEXT, p_accion TEXT,
  p_detalle TEXT, p_nombre TEXT, p_cedula TEXT, p_ip TEXT) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
BEGIN
  INSERT INTO actividad (rol, usuario, pc, accion, detalle, nombre, cedula, ip)
  VALUES (p_rol, left(p_usuario, 150), left(p_pc, 100), left(p_accion, 120), left(p_detalle, 300),
          left(nullif(btrim(p_nombre), ''), 150), left(nullif(btrim(p_cedula), ''), 30),
          left(nullif(btrim(p_ip), ''), 45));
  DELETE FROM actividad WHERE fecha < now() - INTERVAL '12 months';
END;
$$;

CREATE FUNCTION registrar_ingreso(p_rol TEXT, p_usuario TEXT, p_evento TEXT, p_pc TEXT, p_ip TEXT)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
  INSERT INTO ingresos (rol, usuario, evento, pc, ip)
  VALUES (p_rol, left(coalesce(nullif(btrim(p_usuario), ''), '(vacío)'), 150), p_evento,
          left(p_pc, 100), left(nullif(btrim(p_ip), ''), 45));
$$;

-- Ingresos y actividad juntos, lo mas nuevo primero, con nombre, credencial e IP. En los ingresos
-- el nombre y la credencial salen de la cuenta: el administrador por su usuario y el tecnico por su
-- nombre. p_rol: 'todos', 'admin', 'tecnico' o 'fallidos' (claves equivocadas al entrar).
CREATE FUNCTION ver_actividad_completa(p_desde DATE, p_hasta DATE, p_texto TEXT, p_rol TEXT,
  p_limite INT)
RETURNS TABLE (fecha TIMESTAMPTZ, rol TEXT, usuario TEXT, nombre TEXT, cedula TEXT, pc TEXT,
  ip TEXT, accion TEXT, detalle TEXT)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
  SELECT * FROM (
    SELECT i.fecha, i.rol::TEXT AS rol, i.usuario::TEXT AS usuario,
      CASE i.rol WHEN 'admin' THEN (SELECT a.nombre FROM administradores a WHERE a.usuario = i.usuario)
                 ELSE i.usuario END::TEXT AS nombre,
      CASE i.rol WHEN 'admin' THEN (SELECT a.usuario FROM administradores a WHERE a.usuario = i.usuario)
                 ELSE (SELECT t.cedula FROM tecnicos t WHERE t.nombres = i.usuario LIMIT 1) END::TEXT
        AS cedula,
      i.pc::TEXT AS pc, i.ip::TEXT AS ip,
      CASE i.evento WHEN 'ENTRADA' THEN 'Entró al HelpDesk'
                    WHEN 'SALIDA' THEN 'Salió del HelpDesk'
                    ELSE 'Clave equivocada al entrar' END AS accion,
      NULL::TEXT AS detalle
    FROM ingresos i
    UNION ALL
    SELECT a.fecha, a.rol::TEXT, a.usuario::TEXT, a.nombre::TEXT, a.cedula::TEXT, a.pc::TEXT,
      a.ip::TEXT, a.accion::TEXT, a.detalle::TEXT
    FROM actividad a
  ) t
  WHERE t.fecha >= p_desde AND t.fecha < p_hasta + 1
    AND (coalesce(p_rol, 'todos') = 'todos'
         OR (p_rol = 'fallidos' AND t.accion = 'Clave equivocada al entrar')
         OR (p_rol IN ('admin', 'tecnico') AND t.rol = p_rol))
    AND (coalesce(btrim(p_texto), '') = ''
         OR concat_ws(' ', t.usuario, t.nombre, t.cedula, t.pc, t.ip, t.accion, t.detalle)
            ILIKE '%' || btrim(p_texto) || '%')
  ORDER BY t.fecha DESC
  LIMIT least(greatest(coalesce(p_limite, 500), 1), 2000);
$$;

REVOKE ALL ON FUNCTION registrar_actividad(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT),
  registrar_ingreso(TEXT, TEXT, TEXT, TEXT, TEXT),
  ver_actividad_completa(DATE, DATE, TEXT, TEXT, INT) FROM PUBLIC;
INSERT INTO migraciones(version) VALUES ('066_actividad_con_identidad');
COMMIT;
