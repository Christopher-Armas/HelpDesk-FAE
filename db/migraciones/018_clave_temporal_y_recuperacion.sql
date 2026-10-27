-- Migración 018: administrador GENERAL con clave temporal y recuperación de la clave
-- (decisiones de Christopher, 2026-10-27).
-- - Administrador "general" con la clave temporal "GENERAL". Se puede usar mientras se desarrolla;
--   la app avisa que es temporal hasta que se cambie. CAMBIARLA antes del uso real: es de prueba
--   y está escrita en este archivo.
-- - Al cambiar la clave se entrega UNA sola vez un código de recuperación (ej. K7M2-PQ9X-4TRB)
--   para anotarlo en papel. Se guarda cifrado (bcrypt), como la clave.
-- - "¿Olvidó su clave?": usuario + código + clave nueva. El código sirve una sola vez: al usarlo se
--   entrega uno nuevo. Los intentos fallidos cuentan para el bloqueo de 5 intentos / 5 minutos (017).
-- Requiere 017. Ejecutar una sola vez, como postgres, y después usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/018_clave_temporal_y_recuperacion.sql

BEGIN;

ALTER TABLE administradores
  ADD COLUMN clave_temporal BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN codigo_cifrado TEXT;

-- Código de recuperación: 12 caracteres sin los que se confunden (0/O, 1/I/L), en 3 grupos
CREATE FUNCTION nuevo_codigo_recuperacion() RETURNS TEXT
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
DECLARE
  v_letras CONSTANT TEXT := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_bytes  BYTEA := gen_random_bytes(12);
  v_codigo TEXT := '';
BEGIN
  FOR i IN 0..11 LOOP
    v_codigo := v_codigo || substr(v_letras, get_byte(v_bytes, i) % length(v_letras) + 1, 1);
    IF i IN (3, 7) THEN
      v_codigo := v_codigo || '-';
    END IF;
  END LOOP;
  RETURN v_codigo;
END;
$$;

-- Lo que escribe la persona: sin guiones ni espacios y en mayúsculas
CREATE FUNCTION limpiar_codigo(p_codigo TEXT) RETURNS TEXT
LANGUAGE sql IMMUTABLE
AS $$ SELECT upper(regexp_replace(coalesce(p_codigo, ''), '[^A-Za-z0-9]', '', 'g')) $$;

-- Pone una clave nueva y un código nuevo; devuelve el código (para mostrarlo una sola vez)
CREATE FUNCTION poner_clave(p_id INT, p_clave TEXT) RETURNS TEXT
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
DECLARE
  v_codigo TEXT := nuevo_codigo_recuperacion();
BEGIN
  IF length(coalesce(p_clave, '')) < 8 THEN
    RAISE EXCEPTION 'La clave debe tener al menos 8 caracteres.';
  END IF;
  UPDATE administradores
  SET clave_cifrada = crypt(p_clave, gen_salt('bf', 10)),
      codigo_cifrado = crypt(limpiar_codigo(v_codigo), gen_salt('bf', 10)),
      clave_temporal = false, intentos_fallidos = 0, bloqueado_hasta = NULL
  WHERE id = p_id;
  RETURN v_codigo;
END;
$$;

-- Cuenta un intento fallido (5 seguidos bloquean 5 minutos), igual que en la 017
CREATE FUNCTION contar_intento_fallido(p_id INT) RETURNS VOID
LANGUAGE sql
SET search_path FROM CURRENT
AS $$
  UPDATE administradores
  SET intentos_fallidos = intentos_fallidos + 1,
      bloqueado_hasta = CASE WHEN intentos_fallidos + 1 >= 5 THEN now() + interval '5 minutes' END
  WHERE id = p_id;
$$;

-- El script (crear_admin.mjs) ahora también entrega el código de recuperación
DROP FUNCTION guardar_administrador(TEXT, TEXT, TEXT);
CREATE FUNCTION guardar_administrador(p_usuario TEXT, p_nombre TEXT, p_clave TEXT) RETURNS TEXT
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
DECLARE
  v_id INT;
BEGIN
  IF nullif(btrim(p_nombre), '') IS NULL THEN
    RAISE EXCEPTION 'Escriba el nombre del administrador.';
  END IF;
  IF length(coalesce(p_clave, '')) < 8 THEN
    RAISE EXCEPTION 'La clave debe tener al menos 8 caracteres.';
  END IF;
  INSERT INTO administradores (usuario, nombre, clave_cifrada)
  VALUES (lower(btrim(p_usuario)), upper(btrim(p_nombre)), '')
  ON CONFLICT (usuario) DO UPDATE SET nombre = EXCLUDED.nombre, activo = true
  RETURNING id INTO v_id;
  RETURN poner_clave(v_id, p_clave);
END;
$$;
REVOKE EXECUTE ON FUNCTION guardar_administrador(TEXT, TEXT, TEXT) FROM PUBLIC;

-- Igual que en la 017, y además dice si la clave es la temporal (para el aviso)
DROP FUNCTION verificar_administrador(TEXT, TEXT);
CREATE FUNCTION verificar_administrador(p_usuario TEXT, p_clave TEXT,
  OUT id INT, OUT nombre TEXT, OUT clave_temporal BOOLEAN)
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
    -- El intento fallido tiene que quedar guardado: no se lanza error, se devuelve vacío
    PERFORM contar_intento_fallido(v_admin.id);
    RETURN;
  END IF;
  UPDATE administradores a
  SET intentos_fallidos = 0, bloqueado_hasta = NULL, ultimo_ingreso = now()
  WHERE a.id = v_admin.id;
  id := v_admin.id;
  nombre := v_admin.nombre;
  clave_temporal := v_admin.clave_temporal;
END;
$$;

-- Cambiar la clave (con la actual). Devuelve el código de recuperación nuevo, o NULL si la clave
-- actual no es correcta (el intento fallido queda contado).
CREATE FUNCTION cambiar_clave(p_usuario TEXT, p_clave_actual TEXT, p_clave_nueva TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_admin administradores%ROWTYPE;
BEGIN
  IF length(coalesce(p_clave_nueva, '')) < 8 THEN
    RAISE EXCEPTION 'La clave nueva debe tener al menos 8 caracteres.';
  END IF;
  SELECT * INTO v_admin FROM administradores
  WHERE usuario = lower(btrim(p_usuario)) AND activo FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Usuario o clave incorrectos.';
  END IF;
  IF v_admin.bloqueado_hasta > now() THEN
    RAISE EXCEPTION 'Demasiados intentos fallidos. Espere % minutos e intente de nuevo.',
      ceil(extract(epoch FROM v_admin.bloqueado_hasta - now()) / 60)::int;
  END IF;
  IF v_admin.clave_cifrada <> crypt(coalesce(p_clave_actual, ''), v_admin.clave_cifrada) THEN
    PERFORM contar_intento_fallido(v_admin.id);
    RETURN NULL;
  END IF;
  IF p_clave_nueva = p_clave_actual THEN
    RAISE EXCEPTION 'La clave nueva tiene que ser distinta de la actual.';
  END IF;
  RETURN poner_clave(v_admin.id, p_clave_nueva);
END;
$$;

-- "¿Olvidó su clave?": usuario + código de recuperación + clave nueva. Devuelve el código NUEVO
-- (el usado ya no sirve), o NULL si el código no es correcto (el intento fallido queda contado).
CREATE FUNCTION recuperar_clave(p_usuario TEXT, p_codigo TEXT, p_clave_nueva TEXT) RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_admin administradores%ROWTYPE;
BEGIN
  IF length(coalesce(p_clave_nueva, '')) < 8 THEN
    RAISE EXCEPTION 'La clave nueva debe tener al menos 8 caracteres.';
  END IF;
  SELECT * INTO v_admin FROM administradores
  WHERE usuario = lower(btrim(p_usuario)) AND activo FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Usuario o código incorrectos.';
  END IF;
  IF v_admin.bloqueado_hasta > now() THEN
    RAISE EXCEPTION 'Demasiados intentos fallidos. Espere % minutos e intente de nuevo.',
      ceil(extract(epoch FROM v_admin.bloqueado_hasta - now()) / 60)::int;
  END IF;
  IF v_admin.codigo_cifrado IS NULL THEN
    RAISE EXCEPTION 'Este usuario todavía no tiene código de recuperación: la clave se cambia en la PC servidor con crear_admin.mjs.';
  END IF;
  IF v_admin.codigo_cifrado <> crypt(limpiar_codigo(p_codigo), v_admin.codigo_cifrado) THEN
    PERFORM contar_intento_fallido(v_admin.id);
    RETURN NULL;
  END IF;
  RETURN poner_clave(v_admin.id, p_clave_nueva);
END;
$$;

-- Funciones internas: solo las usan las de arriba
REVOKE EXECUTE ON FUNCTION poner_clave(INT, TEXT), contar_intento_fallido(INT),
  nuevo_codigo_recuperacion() FROM PUBLIC;

-- Administrador GENERAL con clave temporal GENERAL (sin código: se crea al cambiar la clave)
INSERT INTO administradores (usuario, nombre, clave_cifrada, clave_temporal)
VALUES ('general', 'ADMINISTRADOR GENERAL', crypt('GENERAL', gen_salt('bf', 10)), true)
ON CONFLICT (usuario) DO NOTHING;

INSERT INTO migraciones (version) VALUES ('018_clave_temporal_y_recuperacion');

COMMIT;
