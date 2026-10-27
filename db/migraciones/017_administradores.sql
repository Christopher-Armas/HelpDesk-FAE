-- Migración 017: ingreso a la app (decisiones de Christopher, 2026-10-27).
-- - Técnicos: entran eligiendo su nombre, sin clave por ahora (usan la tabla tecnicos).
-- - Administradores: usuario y clave. La clave se guarda cifrada con bcrypt (pgcrypto), nunca como
--   texto. El usuario de la app no puede leer la tabla: solo verifica con verificar_administrador().
-- - Después de 5 intentos fallidos, ese usuario queda bloqueado 5 minutos.
-- - Los administradores se crean o se les cambia la clave con: node db/admin/crear_admin.mjs
-- Requiere 001 a 016. Ejecutar una sola vez, como postgres, y después usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/017_administradores.sql

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;

CREATE TABLE administradores (
  id                INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- Usuario para entrar: minúsculas, letras, números, punto o guion bajo
  usuario           VARCHAR(30) NOT NULL UNIQUE CHECK (usuario ~ '^[a-z0-9._]{3,30}$'),
  nombre            VARCHAR(150) NOT NULL,
  -- bcrypt: incluye la sal; nunca se guarda la clave
  clave_cifrada     TEXT NOT NULL,
  activo            BOOLEAN NOT NULL DEFAULT true,
  intentos_fallidos INT NOT NULL DEFAULT 0,
  bloqueado_hasta   TIMESTAMPTZ,
  ultimo_ingreso    TIMESTAMPTZ,
  creado_en         TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Crea un administrador o le cambia la clave (y lo desbloquea). Solo como postgres (script).
CREATE FUNCTION guardar_administrador(p_usuario TEXT, p_nombre TEXT, p_clave TEXT) RETURNS INT
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
DECLARE
  v_usuario TEXT := lower(btrim(p_usuario));
  v_id      INT;
BEGIN
  IF length(coalesce(p_clave, '')) < 8 THEN
    RAISE EXCEPTION 'La clave debe tener al menos 8 caracteres.';
  END IF;
  IF nullif(btrim(p_nombre), '') IS NULL THEN
    RAISE EXCEPTION 'Escriba el nombre del administrador.';
  END IF;
  INSERT INTO administradores (usuario, nombre, clave_cifrada)
  VALUES (v_usuario, upper(btrim(p_nombre)), crypt(p_clave, gen_salt('bf', 10)))
  ON CONFLICT (usuario) DO UPDATE
    SET nombre = EXCLUDED.nombre, clave_cifrada = EXCLUDED.clave_cifrada, activo = true,
        intentos_fallidos = 0, bloqueado_hasta = NULL
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

-- Verifica usuario y clave. Devuelve el id y el nombre si son correctos; si no, da error.
-- El mensaje no dice si falló el usuario o la clave (para no dar pistas).
CREATE FUNCTION verificar_administrador(p_usuario TEXT, p_clave TEXT,
  OUT id INT, OUT nombre TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_admin administradores%ROWTYPE;
BEGIN
  SELECT * INTO v_admin FROM administradores a
  WHERE a.usuario = lower(btrim(p_usuario)) AND a.activo
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Usuario o clave incorrectos.';
  END IF;
  IF v_admin.bloqueado_hasta > now() THEN
    RAISE EXCEPTION 'Demasiados intentos fallidos. Espere % minutos e intente de nuevo.',
      ceil(extract(epoch FROM v_admin.bloqueado_hasta - now()) / 60)::int;
  END IF;
  IF v_admin.clave_cifrada <> crypt(coalesce(p_clave, ''), v_admin.clave_cifrada) THEN
    UPDATE administradores a
    SET intentos_fallidos = a.intentos_fallidos + 1,
        bloqueado_hasta = CASE WHEN a.intentos_fallidos + 1 >= 5
                               THEN now() + interval '5 minutes' END
    WHERE a.id = v_admin.id;
    -- El intento fallido tiene que quedar guardado: no se lanza error, se devuelve vacío
    id := NULL;
    nombre := NULL;
    RETURN;
  END IF;
  UPDATE administradores a
  SET intentos_fallidos = 0, bloqueado_hasta = NULL, ultimo_ingreso = now()
  WHERE a.id = v_admin.id;
  id := v_admin.id;
  nombre := v_admin.nombre;
END;
$$;

-- PostgreSQL deja ejecutar toda función nueva a cualquiera: crear administradores, solo postgres
REVOKE EXECUTE ON FUNCTION guardar_administrador(TEXT, TEXT, TEXT) FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('017_administradores');

COMMIT;
