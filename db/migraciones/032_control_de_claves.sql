-- Migracion 032: control de claves (pedido de Christopher, 2026-11-06).
-- 1. Reglas de clave segura para todos: al menos 8 caracteres, una mayuscula, una minuscula y un
--    numero, sin espacios, y distinta de la anterior. Las revisa la base (revisar_clave_segura),
--    asi valen para cambiar, recuperar, crear y restablecer.
-- 2. Los tecnicos entran con clave. La primera vez (o despues de que el administrador se la
--    restablezca) crean la suya. Tienen el mismo bloqueo que el administrador: 5 intentos fallidos
--    bloquean 5 minutos.
-- 3. Pantalla "Usuarios y claves" del administrador: crear administradores (con una clave temporal
--    que la base genera y que hay que cambiar al entrar), restablecer la clave, activar o
--    desactivar y desbloquear, para administradores y tecnicos. Ya no hace falta el script
--    crear_admin.mjs para el uso diario.
-- La app sigue sin leer las claves: solo ve si hay clave, si esta bloqueado y el ultimo ingreso.
-- Requiere 001 a 031. Ejecutar una sola vez, como postgres, y despues usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/032_control_de_claves.sql

BEGIN;

-- 1. Reglas de clave segura. p_anterior: la clave cifrada de antes, para no repetirla.
CREATE FUNCTION revisar_clave_segura(p_clave TEXT, p_anterior TEXT DEFAULT NULL) RETURNS VOID
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
BEGIN
  IF length(coalesce(p_clave, '')) < 8 THEN
    RAISE EXCEPTION 'La clave debe tener al menos 8 caracteres.';
  END IF;
  IF p_clave ~ '\s' THEN
    RAISE EXCEPTION 'La clave no puede tener espacios.';
  END IF;
  IF p_clave !~ '[A-ZÁÉÍÓÚÜÑ]' THEN
    RAISE EXCEPTION 'La clave debe tener al menos una letra mayúscula.';
  END IF;
  IF p_clave !~ '[a-záéíóúüñ]' THEN
    RAISE EXCEPTION 'La clave debe tener al menos una letra minúscula.';
  END IF;
  IF p_clave !~ '[0-9]' THEN
    RAISE EXCEPTION 'La clave debe tener al menos un número.';
  END IF;
  IF nullif(p_anterior, '') IS NOT NULL AND crypt(p_clave, p_anterior) = p_anterior THEN
    RAISE EXCEPTION 'La clave nueva tiene que ser distinta de la anterior.';
  END IF;
END;
$$;

-- Clave temporal que genera la base para un administrador nuevo o restablecido: 4 mayusculas,
-- 3 minusculas y 3 numeros al azar, sin los que se confunden (0/O, 1/I/l). Cumple las reglas.
CREATE FUNCTION nueva_clave_temporal() RETURNS TEXT
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
DECLARE
  v_grupos CONSTANT TEXT[] := ARRAY['ABCDEFGHJKMNPQRSTUVWXYZ', 'ABCDEFGHJKMNPQRSTUVWXYZ',
    'ABCDEFGHJKMNPQRSTUVWXYZ', 'ABCDEFGHJKMNPQRSTUVWXYZ', 'abcdefghjkmnpqrstuvwxyz',
    'abcdefghjkmnpqrstuvwxyz', 'abcdefghjkmnpqrstuvwxyz', '23456789', '23456789', '23456789'];
  v_bytes BYTEA := gen_random_bytes(10);
  v_clave TEXT := '';
BEGIN
  FOR i IN 1..10 LOOP
    v_clave := v_clave
      || substr(v_grupos[i], get_byte(v_bytes, i - 1) % length(v_grupos[i]) + 1, 1);
  END LOOP;
  RETURN v_clave;
END;
$$;

-- Igual que en la 018, con las reglas de clave segura
CREATE OR REPLACE FUNCTION poner_clave(p_id INT, p_clave TEXT) RETURNS TEXT
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
DECLARE
  v_codigo TEXT := nuevo_codigo_recuperacion();
BEGIN
  PERFORM revisar_clave_segura(p_clave, (SELECT clave_cifrada FROM administradores WHERE id = p_id));
  UPDATE administradores
  SET clave_cifrada = crypt(p_clave, gen_salt('bf', 10)),
      codigo_cifrado = crypt(limpiar_codigo(v_codigo), gen_salt('bf', 10)),
      clave_temporal = false, intentos_fallidos = 0, bloqueado_hasta = NULL
  WHERE id = p_id;
  RETURN v_codigo;
END;
$$;

-- 3. Administradores desde la pantalla "Usuarios y claves"
CREATE FUNCTION usuarios_administradores()
RETURNS TABLE (id INT, usuario TEXT, nombre TEXT, activo BOOLEAN, bloqueado BOOLEAN,
               clave_temporal BOOLEAN, ultimo_ingreso TIMESTAMPTZ)
LANGUAGE sql STABLE
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
  SELECT a.id, a.usuario, a.nombre, a.activo, coalesce(a.bloqueado_hasta > now(), false),
         a.clave_temporal, a.ultimo_ingreso
  FROM administradores a
  ORDER BY a.activo DESC, a.nombre
$$;

-- Crea un administrador con una clave temporal y la devuelve (para mostrarla una sola vez). Al
-- entrar, la app le obliga a cambiarla.
CREATE FUNCTION crear_administrador(p_usuario TEXT, p_nombre TEXT) RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_usuario TEXT := lower(btrim(coalesce(p_usuario, '')));
  v_clave   TEXT := nueva_clave_temporal();
BEGIN
  IF v_usuario !~ '^[a-z0-9._-]{3,30}$' THEN
    RAISE EXCEPTION 'El usuario debe tener de 3 a 30 letras, números, punto, guion o guion bajo, sin espacios.';
  END IF;
  IF nullif(btrim(p_nombre), '') IS NULL THEN
    RAISE EXCEPTION 'Escriba el nombre del administrador.';
  END IF;
  IF EXISTS (SELECT 1 FROM administradores WHERE usuario = v_usuario) THEN
    RAISE EXCEPTION 'Ya existe el usuario %.', v_usuario;
  END IF;
  INSERT INTO administradores (usuario, nombre, clave_cifrada, clave_temporal)
  VALUES (v_usuario, upper(btrim(p_nombre)), crypt(v_clave, gen_salt('bf', 10)), true);
  RETURN v_clave;
END;
$$;

-- Pone una clave temporal nueva (el que la olvido y no tiene codigo) y lo desbloquea
CREATE FUNCTION restablecer_clave_administrador(p_id INT) RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_clave TEXT := nueva_clave_temporal();
BEGIN
  UPDATE administradores
  SET clave_cifrada = crypt(v_clave, gen_salt('bf', 10)), clave_temporal = true,
      intentos_fallidos = 0, bloqueado_hasta = NULL
  WHERE id = p_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe ese administrador.';
  END IF;
  RETURN v_clave;
END;
$$;

-- Activa o desactiva un administrador. p_quien: el administrador que lo hace. Nadie se desactiva a
-- si mismo y siempre queda al menos un administrador activo.
CREATE FUNCTION activar_administrador(p_id INT, p_activo BOOLEAN, p_quien INT) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
BEGIN
  IF NOT p_activo THEN
    IF p_id = p_quien THEN
      RAISE EXCEPTION 'No puede desactivarse a sí mismo.';
    END IF;
    IF (SELECT count(*) FROM administradores WHERE activo AND id <> p_id) = 0 THEN
      RAISE EXCEPTION 'Tiene que quedar al menos un administrador activo.';
    END IF;
  END IF;
  UPDATE administradores SET activo = p_activo WHERE id = p_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe ese administrador.';
  END IF;
END;
$$;

CREATE FUNCTION desbloquear_administrador(p_id INT) RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$ UPDATE administradores SET intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id = p_id $$;

-- 2. Tecnicos con clave
ALTER TABLE tecnicos
  ADD COLUMN clave_cifrada     TEXT,
  ADD COLUMN intentos_fallidos INT NOT NULL DEFAULT 0,
  ADD COLUMN bloqueado_hasta   TIMESTAMPTZ,
  ADD COLUMN ultimo_ingreso    TIMESTAMPTZ;

-- Entrar como tecnico. sin_clave: todavia no tiene clave (primera vez o restablecida) y tiene que
-- crearla; id vacio si la clave no es correcta (el intento fallido queda contado).
CREATE FUNCTION verificar_tecnico(p_id INT, p_clave TEXT,
  OUT id INT, OUT nombre TEXT, OUT sin_clave BOOLEAN)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_tec tecnicos%ROWTYPE;
BEGIN
  SELECT * INTO v_tec FROM tecnicos t WHERE t.id = p_id AND t.activo FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ese técnico ya no está activo.';
  END IF;
  IF v_tec.clave_cifrada IS NULL THEN
    id := v_tec.id;
    nombre := v_tec.nombres;
    sin_clave := true;
    RETURN;
  END IF;
  IF v_tec.bloqueado_hasta > now() THEN
    RAISE EXCEPTION 'Demasiados intentos fallidos. Espere % minutos e intente de nuevo.',
      ceil(extract(epoch FROM v_tec.bloqueado_hasta - now()) / 60)::int;
  END IF;
  IF v_tec.clave_cifrada <> crypt(coalesce(p_clave, ''), v_tec.clave_cifrada) THEN
    UPDATE tecnicos t
    SET intentos_fallidos = t.intentos_fallidos + 1,
        bloqueado_hasta = CASE WHEN t.intentos_fallidos + 1 >= 5 THEN now() + interval '5 minutes' END
    WHERE t.id = v_tec.id;
    RETURN;
  END IF;
  UPDATE tecnicos t
  SET intentos_fallidos = 0, bloqueado_hasta = NULL, ultimo_ingreso = now()
  WHERE t.id = v_tec.id;
  id := v_tec.id;
  nombre := v_tec.nombres;
  sin_clave := false;
END;
$$;

-- Crea la clave de un tecnico que todavia no tiene (primera vez o restablecida)
CREATE FUNCTION crear_clave_tecnico(p_id INT, p_clave TEXT) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
BEGIN
  PERFORM revisar_clave_segura(p_clave);
  UPDATE tecnicos
  SET clave_cifrada = crypt(p_clave, gen_salt('bf', 10)), intentos_fallidos = 0,
      bloqueado_hasta = NULL, ultimo_ingreso = now()
  WHERE id = p_id AND activo AND clave_cifrada IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Este técnico ya tiene clave: entre con ella.';
  END IF;
END;
$$;

-- Cambiar la clave del tecnico (con la actual). false si la actual no es correcta (queda contado).
CREATE FUNCTION cambiar_clave_tecnico(p_id INT, p_actual TEXT, p_nueva TEXT) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_tec tecnicos%ROWTYPE;
BEGIN
  SELECT * INTO v_tec FROM tecnicos WHERE id = p_id AND activo FOR UPDATE;
  IF NOT FOUND OR v_tec.clave_cifrada IS NULL THEN
    RAISE EXCEPTION 'Este técnico no tiene clave todavía.';
  END IF;
  IF v_tec.bloqueado_hasta > now() THEN
    RAISE EXCEPTION 'Demasiados intentos fallidos. Espere % minutos e intente de nuevo.',
      ceil(extract(epoch FROM v_tec.bloqueado_hasta - now()) / 60)::int;
  END IF;
  IF v_tec.clave_cifrada <> crypt(coalesce(p_actual, ''), v_tec.clave_cifrada) THEN
    UPDATE tecnicos
    SET intentos_fallidos = intentos_fallidos + 1,
        bloqueado_hasta = CASE WHEN intentos_fallidos + 1 >= 5 THEN now() + interval '5 minutes' END
    WHERE id = p_id;
    RETURN false;
  END IF;
  PERFORM revisar_clave_segura(p_nueva, v_tec.clave_cifrada);
  UPDATE tecnicos
  SET clave_cifrada = crypt(p_nueva, gen_salt('bf', 10)), intentos_fallidos = 0,
      bloqueado_hasta = NULL
  WHERE id = p_id;
  RETURN true;
END;
$$;

CREATE FUNCTION usuarios_tecnicos()
RETURNS TABLE (id INT, nombres TEXT, activo BOOLEAN, tiene_clave BOOLEAN, bloqueado BOOLEAN,
               ultimo_ingreso TIMESTAMPTZ)
LANGUAGE sql STABLE
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
  SELECT t.id, t.nombres, t.activo, t.clave_cifrada IS NOT NULL,
         coalesce(t.bloqueado_hasta > now(), false), t.ultimo_ingreso
  FROM tecnicos t
  ORDER BY t.activo DESC, t.nombres
$$;

-- Restablecer: el tecnico crea una clave nueva la proxima vez que entre. Tambien lo desbloquea.
CREATE FUNCTION restablecer_clave_tecnico(p_id INT) RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
  UPDATE tecnicos SET clave_cifrada = NULL, intentos_fallidos = 0, bloqueado_hasta = NULL
  WHERE id = p_id
$$;

CREATE FUNCTION activar_tecnico(p_id INT, p_activo BOOLEAN) RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$ UPDATE tecnicos SET activo = p_activo WHERE id = p_id $$;

CREATE FUNCTION desbloquear_tecnico(p_id INT) RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$ UPDATE tecnicos SET intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id = p_id $$;

REVOKE ALL ON FUNCTION revisar_clave_segura(TEXT, TEXT), nueva_clave_temporal(),
  usuarios_administradores(), crear_administrador(TEXT, TEXT),
  restablecer_clave_administrador(INT), activar_administrador(INT, BOOLEAN, INT),
  desbloquear_administrador(INT), verificar_tecnico(INT, TEXT), crear_clave_tecnico(INT, TEXT),
  cambiar_clave_tecnico(INT, TEXT, TEXT), usuarios_tecnicos(), restablecer_clave_tecnico(INT),
  activar_tecnico(INT, BOOLEAN), desbloquear_tecnico(INT)
  FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('032_control_de_claves');

COMMIT;
