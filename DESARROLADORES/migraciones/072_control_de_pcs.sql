-- 072 (2026-12-07, pedido de Christopher): bloquear desde Conexiones en red la PC que no debe entrar y
-- cerrar una sesion a distancia. Solo el administrador maestro, con motivo y registro.
-- - El bloqueo se revisa en las funciones de ingreso: vale tambien para versiones anteriores de la app.
-- - La app nueva dice que PC es en cada conexion (helpdesk.cliente; helpdesk.pc es el nombre que va al
--   historial de tickets). A las anteriores se las reconoce por la ultima PC que informo su
--   presencia desde esa IP.
-- - Se bloquea la PC por su identificador y por su nombre: otro usuario de Windows en la misma PC
--   tiene otro identificador.
-- - La PC servidor nunca queda bloqueada: desde ella siempre se puede volver a permitir una PC.
-- - Todas las PCs usan la misma cuenta de la base: esto no reemplaza al firewall del servidor.
-- Despues de aplicarla, correr db/usuario_app.sql.
BEGIN;

-- admite_control: la app de esa PC obedece el cierre a distancia. cerrar_usuario: a quien hay que cerrarle.
ALTER TABLE presencia_clientes
  ADD COLUMN admite_control boolean NOT NULL DEFAULT false,
  ADD COLUMN cerrar_usuario character varying(150);

-- Cada bloqueo es una fila que no se borra: al permitir la PC se anota quien y cuando
CREATE TABLE pcs_bloqueadas (
  id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cliente_id    character varying(64) NOT NULL REFERENCES presencia_clientes (cliente_id),
  nombre        character varying(100) NOT NULL,
  motivo        character varying(300) NOT NULL CHECK (btrim(motivo) <> ''),
  bloqueada_por character varying(200) NOT NULL,
  bloqueada_en  timestamp with time zone NOT NULL DEFAULT clock_timestamp(),
  permitida_por character varying(200),
  permitida_en  timestamp with time zone
);
CREATE UNIQUE INDEX pcs_bloqueadas_vigente ON pcs_bloqueadas (upper(nombre)) WHERE permitida_en IS NULL;

CREATE FUNCTION public.ip_del_servidor(p_ip inet) RETURNS boolean
 LANGUAGE sql STABLE
 SET search_path TO 'public'
AS $$
  SELECT p_ip IS NULL OR p_ip <<= '127.0.0.0/8'::inet OR p_ip = '::1'::inet
    OR coalesce(host(p_ip) = host(inet_server_addr()), false);
$$;

-- El bloqueo vigente de una PC, o NULL
CREATE FUNCTION public.bloqueo_de_pc(p_id text, p_nombre text) RETURNS integer
 STABLE LANGUAGE sql SECURITY DEFINER
 SET search_path TO 'public'
AS $$
  SELECT id FROM pcs_bloqueadas
  WHERE permitida_en IS NULL AND (cliente_id = p_id OR upper(nombre) = upper(p_nombre))
  ORDER BY id LIMIT 1;
$$;

-- Si una conexion viene de una PC bloqueada. Sin identificador (app anterior o PC nueva que usa el
-- ingreso automatico) se busca por la IP.
CREATE FUNCTION public.conexion_bloqueada(p_id text, p_ip inet) RETURNS boolean
 STABLE LANGUAGE plpgsql SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  v_id     TEXT := nullif(p_id, '');
  v_nombre TEXT;
BEGIN
  IF ip_del_servidor(p_ip) THEN
    RETURN false;
  END IF;
  IF v_id IS NULL THEN
    SELECT cliente_id, nombre INTO v_id, v_nombre FROM presencia_clientes
    WHERE ip = p_ip ORDER BY ultimo_contacto DESC LIMIT 1;
  ELSE
    SELECT nombre INTO v_nombre FROM presencia_clientes WHERE cliente_id = v_id;
  END IF;
  RETURN bloqueo_de_pc(v_id, v_nombre) IS NOT NULL;
END;
$$;

CREATE FUNCTION public.exigir_pc_permitida() RETURNS void
 STABLE LANGUAGE plpgsql SECURITY DEFINER
 SET search_path TO 'public'
AS $$
BEGIN
  IF conexion_bloqueada(current_setting('helpdesk.cliente', true), inet_client_addr()) THEN
    RAISE EXCEPTION 'Esta PC fue bloqueada por TICs. Comuníquese con TICs para volver a entrar.';
  END IF;
END;
$$;

-- Lo que debe hacer la PC que pregunta: BLOQUEADA, CERRAR o nada. La orden de cerrar vale una vez y
-- solo para la persona que estaba cuando se dio.
CREATE FUNCTION public.orden_para_pc(p_id text, p_usuario text) RETURNS text
 LANGUAGE plpgsql SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  v_cerrar TEXT;
BEGIN
  SELECT cerrar_usuario INTO v_cerrar FROM presencia_clientes WHERE cliente_id = p_id FOR UPDATE;
  UPDATE presencia_clientes SET admite_control = true, cerrar_usuario = NULL WHERE cliente_id = p_id;
  IF conexion_bloqueada(p_id, inet_client_addr()) THEN
    RETURN 'BLOQUEADA';
  END IF;
  RETURN CASE WHEN v_cerrar = left(p_usuario, 150) THEN 'CERRAR' ELSE '' END;
END;
$$;

-- Revisa quien da la orden y sobre que PC: nunca el servidor ni la PC desde la que se da
CREATE FUNCTION public.pc_para_controlar(p_id text, p_quien integer, p_esta_pc text)
 RETURNS presencia_clientes
 LANGUAGE plpgsql SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  v_pc presencia_clientes%ROWTYPE;
BEGIN
  IF NOT administrador_es_maestro(p_quien) THEN
    RAISE EXCEPTION 'Solo el administrador maestro puede hacer esto.';
  END IF;
  SELECT * INTO v_pc FROM presencia_clientes WHERE cliente_id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Esa PC ya no está en la lista.';
  END IF;
  IF EXISTS (SELECT 1 FROM presencia_clientes
             WHERE upper(nombre) = upper(v_pc.nombre) AND ip_del_servidor(ip)) THEN
    RAISE EXCEPTION 'Esa PC es el servidor: no se puede bloquear ni cerrar su sesión desde aquí.';
  END IF;
  IF EXISTS (SELECT 1 FROM presencia_clientes
             WHERE cliente_id = p_esta_pc
               AND (cliente_id = p_id OR upper(nombre) = upper(v_pc.nombre))) THEN
    RAISE EXCEPTION 'Es la PC que está usando: no se puede bloquear ni cerrar su sesión desde aquí.';
  END IF;
  RETURN v_pc;
END;
$$;

CREATE FUNCTION public.bloquear_pc(p_id text, p_quien integer, p_motivo text, p_esta_pc text)
 RETURNS text
 LANGUAGE plpgsql SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  v_pc presencia_clientes%ROWTYPE;
BEGIN
  v_pc := pc_para_controlar(p_id, p_quien, p_esta_pc);
  IF btrim(coalesce(p_motivo, '')) = '' THEN
    RAISE EXCEPTION 'Escriba el motivo para bloquear la PC.';
  END IF;
  IF bloqueo_de_pc(p_id, v_pc.nombre) IS NOT NULL THEN
    RAISE EXCEPTION 'Esa PC ya está bloqueada.';
  END IF;
  INSERT INTO pcs_bloqueadas (cliente_id, nombre, motivo, bloqueada_por)
  SELECT p_id, v_pc.nombre, left(btrim(p_motivo), 300), a.nombre FROM administradores a WHERE a.id = p_quien;
  RETURN v_pc.nombre;
END;
$$;

CREATE FUNCTION public.permitir_pc(p_id text, p_quien integer) RETURNS text
 LANGUAGE plpgsql SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  v_nombre TEXT;
BEGIN
  IF NOT administrador_es_maestro(p_quien) THEN
    RAISE EXCEPTION 'Solo el administrador maestro puede hacer esto.';
  END IF;
  SELECT nombre INTO v_nombre FROM presencia_clientes WHERE cliente_id = p_id;
  UPDATE pcs_bloqueadas
  SET permitida_en = clock_timestamp(),
      permitida_por = (SELECT nombre FROM administradores WHERE id = p_quien)
  WHERE permitida_en IS NULL AND (cliente_id = p_id OR upper(nombre) = upper(v_nombre));
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Esa PC no está bloqueada.';
  END IF;
  RETURN v_nombre;
END;
$$;

CREATE FUNCTION public.cerrar_sesion_pc(p_id text, p_quien integer, p_esta_pc text) RETURNS text
 LANGUAGE plpgsql SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  v_pc presencia_clientes%ROWTYPE;
BEGIN
  v_pc := pc_para_controlar(p_id, p_quien, p_esta_pc);
  IF v_pc.usuario = '' THEN
    RAISE EXCEPTION 'Esa PC no tiene una sesión iniciada.';
  END IF;
  IF NOT v_pc.admite_control THEN
    RAISE EXCEPTION 'Esa PC tiene una versión anterior de HelpDesk, que no permite cerrar la sesión a distancia.';
  END IF;
  UPDATE presencia_clientes SET cerrar_usuario = v_pc.usuario WHERE cliente_id = p_id;
  RETURN v_pc.nombre;
END;
$$;

-- La lista del panel. Las bloqueadas salen siempre, aunque lleven mas de 30 dias sin contacto.
-- listar_conexiones queda para las versiones anteriores.
CREATE FUNCTION public.listar_pcs()
 RETURNS TABLE(cliente_id text, nombre text, ip text, usuario text, rol text, version text,
   ultimo_contacto timestamp with time zone, conectada boolean, es_servidor boolean,
   admite_control boolean, cerrando boolean, bloqueo_motivo text, bloqueo_por text,
   bloqueo_en timestamp with time zone)
 STABLE LANGUAGE sql SECURITY DEFINER
 SET search_path TO 'public'
AS $$
  SELECT p.cliente_id::text, p.nombre::text, coalesce(host(p.ip), 'Local'), p.usuario::text,
    p.rol::text, p.version::text, p.ultimo_contacto,
    p.ultimo_contacto >= clock_timestamp() - interval '3 minutes',
    ip_del_servidor(p.ip), p.admite_control,
    p.cerrar_usuario IS NOT NULL AND p.cerrar_usuario = p.usuario,
    b.motivo::text, b.bloqueada_por::text, b.bloqueada_en
  FROM presencia_clientes p
  LEFT JOIN pcs_bloqueadas b ON b.id = bloqueo_de_pc(p.cliente_id, p.nombre)
  WHERE p.ultimo_contacto >= clock_timestamp() - interval '30 days' OR b.id IS NOT NULL
  ORDER BY (b.id IS NOT NULL) DESC, p.ultimo_contacto DESC LIMIT 500;
$$;

-- Las funciones de ingreso, iguales, con la revision de la PC al comienzo
CREATE OR REPLACE FUNCTION public.verificar_administrador(p_usuario text, p_clave text, OUT id integer, OUT nombre text, OUT clave_temporal boolean) RETURNS record
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_admin administradores%ROWTYPE;
BEGIN
  PERFORM exigir_pc_permitida();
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
    -- El intento fallido tiene que quedar guardado: no se lanza error, se devuelve vacio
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

CREATE OR REPLACE FUNCTION public.verificar_tecnico(p_id integer, p_clave text, OUT id integer, OUT nombre text, OUT sin_clave boolean) RETURNS record
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_tec tecnicos%ROWTYPE;
BEGIN
  PERFORM exigir_pc_permitida();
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

CREATE OR REPLACE FUNCTION public.verificar_solicitante(p_cedula text, p_clave text) RETURNS TABLE(id integer, nombre text, clave_temporal boolean)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE v usuarios_solicitantes%ROWTYPE;
BEGIN
  PERFORM exigir_pc_permitida();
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

CREATE OR REPLACE FUNCTION public.crear_clave_tecnico(p_id integer, p_clave text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  PERFORM exigir_pc_permitida();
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

CREATE OR REPLACE FUNCTION public.recuperar_clave(p_usuario text, p_codigo text, p_clave_nueva text) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_admin administradores%ROWTYPE;
BEGIN
  PERFORM exigir_pc_permitida();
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

REVOKE ALL ON pcs_bloqueadas FROM PUBLIC;
REVOKE ALL ON FUNCTION ip_del_servidor(inet), bloqueo_de_pc(text, text),
  conexion_bloqueada(text, inet), exigir_pc_permitida(), orden_para_pc(text, text),
  pc_para_controlar(text, integer, text), bloquear_pc(text, integer, text, text),
  permitir_pc(text, integer), cerrar_sesion_pc(text, integer, text), listar_pcs() FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('072_control_de_pcs');

COMMIT;
