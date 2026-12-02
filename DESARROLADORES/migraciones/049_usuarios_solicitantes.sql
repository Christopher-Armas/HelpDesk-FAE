-- Acceso personal para generar solicitudes. Aplicar con respaldo previo y usuario_app.sql.
BEGIN;
CREATE TABLE usuarios_solicitantes (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cedula TEXT NOT NULL UNIQUE REFERENCES personal(cedula) ON DELETE CASCADE,
  clave_cifrada TEXT NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT true,
  clave_temporal BOOLEAN NOT NULL DEFAULT true,
  intentos INTEGER NOT NULL DEFAULT 0,
  bloqueado_hasta TIMESTAMPTZ
);
CREATE FUNCTION habilitar_solicitante(p_cedula TEXT) RETURNS TEXT
LANGUAGE plpgsql SECURITY DEFINER SET search_path FROM CURRENT AS $$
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
    activo = true, clave_temporal = true, intentos = 0, bloqueado_hasta = NULL;
  RETURN v_clave;
END;
$$;
CREATE FUNCTION listar_solicitantes()
RETURNS TABLE (id INTEGER, cedula TEXT, nombre TEXT, activo BOOLEAN,
  clave_temporal BOOLEAN, bloqueado BOOLEAN)
LANGUAGE sql SECURITY DEFINER SET search_path FROM CURRENT AS $$
  SELECT u.id, u.cedula, p.nombres::text, u.activo, u.clave_temporal,
    coalesce(u.bloqueado_hasta > clock_timestamp(), false)
  FROM usuarios_solicitantes u JOIN personal p ON p.cedula = u.cedula ORDER BY p.nombres;
$$;
CREATE FUNCTION verificar_solicitante(p_cedula TEXT, p_clave TEXT)
RETURNS TABLE (id INTEGER, nombre TEXT, clave_temporal BOOLEAN)
LANGUAGE plpgsql SECURITY DEFINER SET search_path FROM CURRENT AS $$
DECLARE v usuarios_solicitantes%ROWTYPE;
BEGIN
  SELECT * INTO v FROM usuarios_solicitantes WHERE cedula = p_cedula FOR UPDATE;
  IF NOT FOUND OR NOT v.activo OR v.bloqueado_hasta > clock_timestamp() THEN RETURN; END IF;
  IF NOT EXISTS (SELECT 1 FROM personal WHERE cedula = p_cedula AND vigente) THEN RETURN; END IF;
  IF v.clave_cifrada <> crypt(coalesce(p_clave, ''), v.clave_cifrada) THEN
    UPDATE usuarios_solicitantes SET intentos = CASE WHEN v.bloqueado_hasta IS NOT NULL THEN 1 ELSE intentos + 1 END,
      bloqueado_hasta = CASE WHEN v.bloqueado_hasta IS NULL AND intentos + 1 >= 5
        THEN clock_timestamp() + interval '5 minutes' ELSE NULL END WHERE usuarios_solicitantes.id = v.id;
    RETURN;
  END IF;
  UPDATE usuarios_solicitantes SET intentos = 0, bloqueado_hasta = NULL WHERE usuarios_solicitantes.id = v.id;
  RETURN QUERY SELECT v.id, p.nombres::text, v.clave_temporal FROM personal p WHERE p.cedula = p_cedula;
END;
$$;
CREATE FUNCTION cambiar_clave_solicitante(p_id INTEGER, p_actual TEXT, p_nueva TEXT) RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path FROM CURRENT AS $$
DECLARE v usuarios_solicitantes%ROWTYPE;
BEGIN
  SELECT * INTO v FROM usuarios_solicitantes WHERE id = p_id FOR UPDATE;
  IF NOT FOUND OR NOT v.activo OR v.bloqueado_hasta > clock_timestamp() THEN RETURN false; END IF;
  IF v.clave_cifrada <> crypt(coalesce(p_actual, ''), v.clave_cifrada) THEN
    UPDATE usuarios_solicitantes SET intentos = intentos + 1,
      bloqueado_hasta = CASE WHEN intentos + 1 >= 5 THEN clock_timestamp() + interval '5 minutes' ELSE NULL END
    WHERE id = p_id;
    RETURN false;
  END IF;
  IF octet_length(p_nueva) > 72 THEN RAISE EXCEPTION 'La clave admite hasta 72 bytes.'; END IF;
  PERFORM revisar_clave_segura(p_nueva, v.clave_cifrada);
  UPDATE usuarios_solicitantes SET clave_cifrada = crypt(p_nueva, gen_salt('bf', 10)),
    clave_temporal = false, intentos = 0, bloqueado_hasta = NULL WHERE id = p_id;
  RETURN true;
END;
$$;
CREATE FUNCTION estado_solicitante(p_id INTEGER)
RETURNS TABLE (cedula TEXT, clave_temporal BOOLEAN)
LANGUAGE sql SECURITY DEFINER SET search_path FROM CURRENT AS $$
  SELECT u.cedula, u.clave_temporal FROM usuarios_solicitantes u
  JOIN personal p ON p.cedula = u.cedula
  WHERE u.id = p_id AND u.activo AND p.vigente;
$$;
CREATE FUNCTION activar_solicitante(p_id INTEGER, p_activo BOOLEAN) RETURNS VOID
LANGUAGE sql SECURITY DEFINER SET search_path FROM CURRENT AS $$
  UPDATE usuarios_solicitantes SET activo = p_activo WHERE id = p_id;
$$;
ALTER TABLE presencia_clientes DROP CONSTRAINT presencia_clientes_rol_check;
ALTER TABLE presencia_clientes ADD CONSTRAINT presencia_clientes_rol_check CHECK (rol IN ('admin', 'tecnico', 'usuario', ''));
ALTER TABLE ingresos DROP CONSTRAINT ingresos_rol_check;
ALTER TABLE ingresos ADD CONSTRAINT ingresos_rol_check CHECK (rol IN ('admin', 'tecnico', 'usuario'));
REVOKE ALL ON usuarios_solicitantes FROM PUBLIC;
REVOKE ALL ON FUNCTION habilitar_solicitante(TEXT), listar_solicitantes(),
  verificar_solicitante(TEXT, TEXT), cambiar_clave_solicitante(INTEGER, TEXT, TEXT),
  estado_solicitante(INTEGER), activar_solicitante(INTEGER, BOOLEAN) FROM PUBLIC;
INSERT INTO migraciones (version) VALUES ('049_usuarios_solicitantes');
COMMIT;
