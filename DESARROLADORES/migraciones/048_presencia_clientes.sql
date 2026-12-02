-- Presencia de las instalaciones del HelpDesk. No modifica tickets ni inventario.
-- Ejecutar como propietario de la base, despues de la 047, y aplicar usuario_app.sql.
BEGIN;
CREATE TABLE presencia_clientes (
  cliente_id VARCHAR(64) PRIMARY KEY CHECK (cliente_id ~ '^[0-9a-f]{64}$'),
  nombre VARCHAR(100) NOT NULL,
  ip INET,
  usuario VARCHAR(150) NOT NULL,
  rol VARCHAR(20) NOT NULL CHECK (rol IN ('admin', 'tecnico', '')),
  version VARCHAR(30) NOT NULL,
  ultimo_contacto TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);
CREATE FUNCTION registrar_presencia(p_id TEXT, p_nombre TEXT, p_usuario TEXT, p_rol TEXT, p_version TEXT)
RETURNS VOID LANGUAGE sql SECURITY DEFINER SET search_path FROM CURRENT AS $$
  INSERT INTO presencia_clientes (cliente_id, nombre, ip, usuario, rol, version)
  VALUES (p_id, left(p_nombre, 100), inet_client_addr(), left(p_usuario, 150), p_rol, left(p_version, 30))
  ON CONFLICT (cliente_id) DO UPDATE SET nombre = EXCLUDED.nombre, ip = EXCLUDED.ip,
    usuario = EXCLUDED.usuario, rol = EXCLUDED.rol, version = EXCLUDED.version,
    ultimo_contacto = clock_timestamp();
$$;
CREATE FUNCTION listar_conexiones()
RETURNS TABLE (cliente_id VARCHAR, nombre VARCHAR, ip TEXT, usuario VARCHAR, rol VARCHAR,
  version VARCHAR, ultimo_contacto TIMESTAMPTZ, conectada BOOLEAN)
LANGUAGE sql SECURITY DEFINER SET search_path FROM CURRENT AS $$
  SELECT p.cliente_id, p.nombre, coalesce(host(p.ip), 'Local'), p.usuario, p.rol, p.version,
    p.ultimo_contacto, p.ultimo_contacto >= clock_timestamp() - interval '3 minutes'
  FROM presencia_clientes p
  WHERE p.ultimo_contacto >= clock_timestamp() - interval '30 days'
  ORDER BY p.ultimo_contacto DESC LIMIT 500;
$$;
REVOKE ALL ON presencia_clientes FROM PUBLIC;
REVOKE ALL ON FUNCTION registrar_presencia(TEXT, TEXT, TEXT, TEXT, TEXT), listar_conexiones() FROM PUBLIC;
INSERT INTO migraciones (version) VALUES ('048_presencia_clientes');
COMMIT;
