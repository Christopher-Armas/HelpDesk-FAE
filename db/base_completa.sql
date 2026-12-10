-- Base completa del HelpDesk: estructura, funciones, permisos internos y catalogos iniciales.
-- Equivale a las migraciones 001 a 083 aplicadas en orden. Para actualizar una base que ya existe se
-- usan las de DESARROLADORES/migraciones. No trae personas, tickets ni equipos: el escalafon se carga
-- desde la app y los datos reales vuelven con un respaldo (db/respaldos).
--
-- Crear una base nueva y vacia (como postgres, en la PC servidor):
--   createdb -U postgres -E UTF8 -T template0 HelpDesk
--   psql -U postgres -d HelpDesk -X -v ON_ERROR_STOP=1 --single-transaction -f db/base_completa.sql
--   psql -U postgres -d HelpDesk -X -v ON_ERROR_STOP=1 -v clave='...' -f db/usuario_app.sql
--
-- Administrador inicial: usuario general, clave temporal GENERAL (pide cambiarla al entrar).
-- Generada con pg_dump 18.6 el 2026-12-09 (base_completa 001-082 mas la 083).

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


--
-- Name: nombre_abreviado; Type: DOMAIN; Schema: public; Owner: -
--

CREATE DOMAIN public.nombre_abreviado AS character varying(30)
	CONSTRAINT maximo_10 CHECK ((length((VALUE)::text) <= 10))
	CONSTRAINT nombre_abreviado_check CHECK (((VALUE)::text ~ '^[A-ZÁÉÍÓÚÜÑ]{2,}( [A-ZÁÉÍÓÚÜÑ]+)*$'::text));


--
-- Name: activar_administrador(integer, boolean, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.activar_administrador(p_id integer, p_activo boolean, p_quien integer) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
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


--
-- Name: activar_solicitante(integer, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.activar_solicitante(p_id integer, p_activo boolean) RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  UPDATE usuarios_solicitantes SET activo = p_activo WHERE id = p_id;
$$;


--
-- Name: activar_tecnico(integer, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.activar_tecnico(p_id integer, p_activo boolean) RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$ UPDATE tecnicos SET activo = p_activo WHERE id = p_id AND eliminado_en IS NULL $$;


--
-- Name: actualizar_personal(text, integer, integer, text, text, integer, integer, integer, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.actualizar_personal(p_cedula text, p_grado_id integer, p_reparto_id integer, p_telefono text, p_pc text, p_ticket_id integer DEFAULT NULL::integer, p_directoria_id integer DEFAULT NULL::integer, p_seccion_id integer DEFAULT NULL::integer, p_subseccion_id integer DEFAULT NULL::integer) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $_$
DECLARE
  v_grado_id      INT;
  v_reparto_id    INT;
  v_telefono      TEXT;
  v_directoria_id INT;
  v_seccion_id    INT;
  v_subseccion_id INT;
  v_nueva_dir     INT;
  v_nueva_sec     INT;
  v_nueva_sub     INT;
  v_cambios       INT := 0;
BEGIN
  SELECT grado_id, reparto_id, telefono, directoria_id, seccion_id, subseccion_id
  INTO v_grado_id, v_reparto_id, v_telefono, v_directoria_id, v_seccion_id, v_subseccion_id
  FROM personal WHERE cedula = p_cedula FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La cédula % no consta en el escalafón.', p_cedula;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM grados WHERE id = p_grado_id) THEN
    RAISE EXCEPTION 'El grado elegido no existe.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM repartos WHERE id = p_reparto_id) THEN
    RAISE EXCEPTION 'El reparto elegido no existe.';
  END IF;
  IF coalesce(p_telefono, '') !~ '^(09[0-9]{8}|0[2-7][0-9]{7})$' THEN
    RAISE EXCEPTION 'El teléfono % no es válido.', p_telefono;
  END IF;

  -- NULL deja lo que tenia; 0 la deja vacia ("Ninguna", 068)
  v_nueva_dir := CASE
    WHEN p_directoria_id = 0 THEN NULL
    ELSE coalesce(p_directoria_id, v_directoria_id)
  END;
  v_nueva_sec := CASE
    WHEN p_seccion_id = 0 THEN NULL
    WHEN p_seccion_id IS NOT NULL THEN p_seccion_id
    WHEN v_nueva_dir IS DISTINCT FROM v_directoria_id THEN NULL
    ELSE v_seccion_id
  END;
  v_nueva_sub := CASE
    WHEN p_subseccion_id = 0 THEN NULL
    WHEN p_subseccion_id IS NOT NULL THEN p_subseccion_id
    WHEN v_nueva_sec IS DISTINCT FROM v_seccion_id THEN NULL
    ELSE v_subseccion_id
  END;
  IF v_nueva_dir IS NOT NULL AND NOT EXISTS (SELECT 1 FROM directorias WHERE id = v_nueva_dir) THEN
    RAISE EXCEPTION 'La directoría elegida no existe.';
  END IF;
  IF v_nueva_sec IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM secciones WHERE id = v_nueva_sec AND directoria_id = v_nueva_dir) THEN
    RAISE EXCEPTION 'La sección elegida no es de esa directoría.';
  END IF;
  IF v_nueva_sub IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM subsecciones WHERE id = v_nueva_sub AND seccion_id = v_nueva_sec) THEN
    RAISE EXCEPTION 'La subsección elegida no es de esa sección.';
  END IF;

  IF p_grado_id <> v_grado_id THEN
    INSERT INTO personal_historial (cedula, dato, antes, despues, pc, ticket_id)
    SELECT p_cedula, 'grado', a.nombre, d.nombre, p_pc, p_ticket_id
    FROM grados a, grados d WHERE a.id = v_grado_id AND d.id = p_grado_id;
    v_cambios := v_cambios + 1;
  END IF;

  IF p_reparto_id <> v_reparto_id THEN
    INSERT INTO personal_historial (cedula, dato, antes, despues, pc, ticket_id)
    SELECT p_cedula, 'reparto', a.nombre, d.nombre, p_pc, p_ticket_id
    FROM repartos a, repartos d WHERE a.id = v_reparto_id AND d.id = p_reparto_id;
    v_cambios := v_cambios + 1;
  END IF;

  IF p_telefono IS DISTINCT FROM v_telefono THEN
    INSERT INTO personal_historial (cedula, dato, antes, despues, pc, ticket_id)
    VALUES (p_cedula, 'telefono', v_telefono, p_telefono, p_pc, p_ticket_id);
    v_cambios := v_cambios + 1;
  END IF;

  IF v_nueva_dir IS DISTINCT FROM v_directoria_id THEN
    INSERT INTO personal_historial (cedula, dato, antes, despues, pc, ticket_id)
    VALUES (p_cedula, 'directoria',
            (SELECT nombre FROM directorias WHERE id = v_directoria_id),
            (SELECT nombre FROM directorias WHERE id = v_nueva_dir), p_pc, p_ticket_id);
    v_cambios := v_cambios + 1;
  END IF;

  IF v_nueva_sec IS DISTINCT FROM v_seccion_id THEN
    INSERT INTO personal_historial (cedula, dato, antes, despues, pc, ticket_id)
    VALUES (p_cedula, 'seccion',
            (SELECT nombre FROM secciones WHERE id = v_seccion_id),
            (SELECT nombre FROM secciones WHERE id = v_nueva_sec), p_pc, p_ticket_id);
    v_cambios := v_cambios + 1;
  END IF;

  IF v_nueva_sub IS DISTINCT FROM v_subseccion_id THEN
    INSERT INTO personal_historial (cedula, dato, antes, despues, pc, ticket_id)
    VALUES (p_cedula, 'subseccion',
            (SELECT nombre FROM subsecciones WHERE id = v_subseccion_id),
            (SELECT nombre FROM subsecciones WHERE id = v_nueva_sub), p_pc, p_ticket_id);
    v_cambios := v_cambios + 1;
  END IF;

  IF v_cambios > 0 THEN
    UPDATE personal
    SET grado_id = p_grado_id, reparto_id = p_reparto_id, telefono = p_telefono,
        directoria_id = v_nueva_dir, seccion_id = v_nueva_sec, subseccion_id = v_nueva_sub
    WHERE cedula = p_cedula;
  END IF;
  RETURN v_cambios;
END;
$_$;


--
-- Name: administrador_es_maestro(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.administrador_es_maestro(p_id integer) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT coalesce((SELECT maestro FROM administradores WHERE id = p_id AND activo), false);
$$;


--
-- Name: administradores_maestros(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.administradores_maestros() RETURNS SETOF integer
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT id FROM administradores WHERE maestro;
$$;


--
-- Name: agregar_directoria(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.agregar_directoria(p_nombre text) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $_$
DECLARE
  v_nombre TEXT := normalizar_abreviado(p_nombre);
  v_id     INT;
BEGIN
  IF v_nombre !~ '^[A-ZÁÉÍÓÚÜÑ]{2,}( [A-ZÁÉÍÓÚÜÑ]+)*$' OR length(v_nombre) > 10 THEN
    RAISE EXCEPTION 'La directoría va abreviada: solo letras, sin números y máximo 10 (por ejemplo DIGTIC).';
  END IF;
  INSERT INTO directorias (nombre) VALUES (v_nombre) ON CONFLICT (nombre) DO NOTHING;
  SELECT id INTO v_id FROM directorias WHERE nombre = v_nombre;
  RETURN v_id;
END;
$_$;


--
-- Name: agregar_seccion(integer, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.agregar_seccion(p_directoria_id integer, p_nombre text) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $_$
DECLARE
  v_nombre TEXT := normalizar_abreviado(p_nombre);
  v_id     INT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM directorias WHERE id = p_directoria_id) THEN
    RAISE EXCEPTION 'Primero elija la directoría.';
  END IF;
  IF v_nombre !~ '^[A-ZÁÉÍÓÚÜÑ]{2,}( [A-ZÁÉÍÓÚÜÑ]+)*$' OR length(v_nombre) > 10 THEN
    RAISE EXCEPTION 'La sección va abreviada: solo letras, sin números y máximo 10 (por ejemplo SOPORTE).';
  END IF;
  INSERT INTO secciones (directoria_id, nombre) VALUES (p_directoria_id, v_nombre)
  ON CONFLICT (directoria_id, nombre) DO NOTHING;
  SELECT id INTO v_id FROM secciones WHERE directoria_id = p_directoria_id AND nombre = v_nombre;
  RETURN v_id;
END;
$_$;


--
-- Name: agregar_subseccion(integer, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.agregar_subseccion(p_seccion_id integer, p_nombre text) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_nombre TEXT;
  v_id     INT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM secciones WHERE id = p_seccion_id) THEN
    RAISE EXCEPTION 'Primero elija la sección.';
  END IF;
  v_nombre := validar_abreviado(p_nombre, 'subsección');
  INSERT INTO subsecciones (seccion_id, nombre) VALUES (p_seccion_id, v_nombre)
  ON CONFLICT (seccion_id, nombre) DO NOTHING;
  SELECT id INTO v_id FROM subsecciones WHERE seccion_id = p_seccion_id AND nombre = v_nombre;
  RETURN v_id;
END;
$$;


--
-- Name: agregar_tecnico(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.agregar_tecnico(p_nombres text) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_nombres TEXT := upper(regexp_replace(btrim(coalesce(p_nombres, '')), '\s+', ' ', 'g'));
  v_id INT;
BEGIN
  IF length(v_nombres) < 3 THEN
    RAISE EXCEPTION 'Escriba el nombre del técnico (al menos 3 letras).';
  END IF;
  INSERT INTO tecnicos (nombres) VALUES (v_nombres)
  ON CONFLICT (nombres) DO UPDATE SET activo = true
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;


--
-- Name: agregar_ubicacion(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.agregar_ubicacion(p_nombre text) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_nombre TEXT := upper(regexp_replace(btrim(coalesce(p_nombre, '')), '\s+', ' ', 'g'));
  v_id     INT;
BEGIN
  IF v_nombre = '' THEN
    RAISE EXCEPTION 'Escriba el nombre del lugar.';
  END IF;
  IF length(v_nombre) > 80 THEN
    RAISE EXCEPTION 'El nombre del lugar es muy largo (máximo 80 letras).';
  END IF;
  SELECT id INTO v_id FROM ubicaciones WHERE nombre = v_nombre;
  IF FOUND THEN
    UPDATE ubicaciones SET activa = true WHERE id = v_id;
    RETURN v_id;
  END IF;
  INSERT INTO ubicaciones (nombre) VALUES (v_nombre) RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;


--
-- Name: anotar_movimiento(integer, text, text, text, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.anotar_movimiento(p_equipo integer, p_tipo text, p_de text, p_de_cedula text, p_motivo text, p_usuario text, p_pc text) RETURNS integer
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
DECLARE
  v_e  equipos%ROWTYPE;
  v_a  TEXT;
  v_id INT;
BEGIN
  SELECT * INTO v_e FROM equipos WHERE id = p_equipo;
  v_a := custodio_equipo(v_e);
  INSERT INTO equipos_movimientos (equipo_id, tipo, de_custodio, de_cedula, a_custodio, a_cedula,
                                   motivo, usuario, pc)
  VALUES (p_equipo, p_tipo, p_de, p_de_cedula, v_a, v_e.responsable_cedula,
          nullif(btrim(p_motivo), ''), coalesce(nullif(btrim(p_usuario), ''), 'SIN NOMBRE'), p_pc)
  RETURNING id INTO v_id;

  INSERT INTO equipos_historial (equipo_id, nota, pc)
  VALUES (p_equipo,
          CASE p_tipo
            WHEN 'INGRESO' THEN 'Ingresado a cargo de ' || coalesce(v_a, 'nadie')
            WHEN 'CAMBIO DE CUSTODIO' THEN 'Custodio cambiado: de ' || coalesce(p_de, 'nadie')
                                           || ' a ' || coalesce(v_a, 'nadie')
            WHEN 'A BODEGA' THEN 'Enviado a ' || v_a || ' (lo tenía ' || coalesce(p_de, 'nadie') || ')'
            WHEN 'A REPARACIÓN' THEN 'Enviado a reparación'
            WHEN 'REPARADO' THEN 'Reparado'
            WHEN 'BAJA' THEN 'Dado de baja'
          END || coalesce(': ' || nullif(btrim(p_motivo), ''), ''),
          p_pc);
  RETURN v_id;
END;
$$;


--
-- Name: anular_pase(integer, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.anular_pase(p_pase integer, p_motivo text, p_usuario text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF length(btrim(coalesce(p_motivo, ''))) NOT BETWEEN 1 AND 300 THEN
    RAISE EXCEPTION 'Escriba el motivo para anular el pase.';
  END IF;
  UPDATE pases SET estado = 'ANULADO', cerrado_en = now(), motivo_cierre = btrim(p_motivo),
    cerrado_por = coalesce(nullif(btrim(p_usuario), ''), 'ADMINISTRADOR')
  WHERE id = p_pase AND estado = 'EN TRÁMITE';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ese pase ya no está en trámite.';
  END IF;
END;
$$;


--
-- Name: aplicar_escalafon(integer, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.aplicar_escalafon(p_carga integer, p_confirmar_pocos boolean) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $_$
DECLARE
  v_resumen JSONB;
  v_admin   TEXT;
  v_libre   RECORD;
BEGIN
  PERFORM pg_advisory_xact_lock(727021);

  -- Tambien revisa que la carga exista y no este aplicada
  v_resumen := vista_previa_escalafon(p_carga);
  IF (v_resumen ->> 'pocos')::BOOLEAN AND NOT coalesce(p_confirmar_pocos, false) THEN
    RAISE EXCEPTION 'El archivo trae % personas y hay % vigentes. Confirme que el archivo está completo.',
      v_resumen ->> 'filasValidas', v_resumen ->> 'vigentesActuales';
  END IF;

  IF to_regclass('pg_temp.clasificacion') IS NOT NULL THEN
    DROP TABLE pg_temp.clasificacion;
  END IF;
  CREATE TEMP TABLE clasificacion ON COMMIT DROP AS SELECT * FROM clasificar_escalafon(p_carga);
  ANALYZE clasificacion;

  INSERT INTO grados (nombre)
  SELECT DISTINCT grado FROM escalafon_nuevo WHERE carga_id = p_carga
  ON CONFLICT (nombre) DO NOTHING;
  INSERT INTO repartos (nombre)
  SELECT DISTINCT reparto FROM escalafon_nuevo WHERE carga_id = p_carga
  ON CONFLICT (nombre) DO NOTHING;

  -- 081: los equipos de quien ya no consta o cambia de reparto quedan sin responsable, con su
  -- movimiento. En el detalle de la persona queda cuales dejo.
  IF to_regclass('pg_temp.libres') IS NOT NULL THEN
    DROP TABLE pg_temp.libres;
  END IF;
  CREATE TEMP TABLE libres ON COMMIT DROP AS SELECT * FROM equipos_que_quedan_libres(p_carga);

  INSERT INTO cargas_escalafon_detalle (carga_id, cedula, nombres, accion, detalle)
  SELECT p_carga, c.cedula, c.nombres, c.accion,
         nullif(concat_ws('; ', c.detalle,
           (SELECT 'deja sin responsable: ' || string_agg(l.equipo, ', ' ORDER BY l.equipo)
            FROM libres l WHERE l.cedula = c.cedula)), '')
  FROM clasificacion c WHERE c.accion <> 'SIN CAMBIOS';

  SELECT administrador INTO v_admin FROM cargas_escalafon WHERE id = p_carga;
  FOR v_libre IN SELECT * FROM libres ORDER BY equipo_id LOOP
    UPDATE equipos SET responsable_cedula = NULL, actualizado_en = now() WHERE id = v_libre.equipo_id;
    PERFORM anotar_movimiento(v_libre.equipo_id, 'CAMBIO DE CUSTODIO', v_libre.persona,
      v_libre.cedula, 'Escalafón: ' || v_libre.motivo, v_admin, 'ESCALAFON ' || p_carga);
  END LOOP;
  v_resumen := v_resumen || jsonb_build_object('equiposLibres', (SELECT count(*) FROM libres));

  INSERT INTO personal (cedula, nombres, sexo, telefono, grado_id, reparto_id)
  SELECT n.cedula, n.nombres, n.sexo,
         CASE WHEN n.telefono ~ '^(09[0-9]{8}|0[2-7][0-9]{7})$' THEN n.telefono END,
         g.id, r.id
  FROM escalafon_nuevo n
  JOIN clasificacion c ON c.cedula = n.cedula AND c.accion = 'NUEVO'
  JOIN grados g ON g.nombre = n.grado
  JOIN repartos r ON r.nombre = n.reparto
  WHERE n.carga_id = p_carga;

  -- La directoria, la seccion y la subseccion no vienen en el Excel: se conservan, salvo que la
  -- persona cambie de reparto (052 y 053): las de su reparto anterior ya no le corresponden y se
  -- vacian, con su nota en el historial. Altas las vuelve a completar desde su equipo o a mano.
  INSERT INTO personal_historial (cedula, dato, antes, despues, pc)
  SELECT p.cedula, x.dato, x.antes, NULL, 'ESCALAFON ' || p_carga
  FROM personal p
  JOIN escalafon_nuevo n ON n.carga_id = p_carga AND n.cedula = p.cedula
  JOIN clasificacion c ON c.cedula = n.cedula AND c.accion IN ('ACTUALIZADO', 'REACTIVADO')
  JOIN repartos r ON r.nombre = n.reparto
  CROSS JOIN LATERAL (VALUES
    ('directoria', (SELECT nombre FROM directorias WHERE id = p.directoria_id)),
    ('seccion', (SELECT nombre FROM secciones WHERE id = p.seccion_id)),
    ('subseccion', (SELECT nombre FROM subsecciones WHERE id = p.subseccion_id))
  ) AS x(dato, antes)
  WHERE p.reparto_id IS DISTINCT FROM r.id AND x.antes IS NOT NULL;

  UPDATE personal p
  SET nombres = n.nombres,
      sexo = n.sexo,
      grado_id = g.id,
      directoria_id = CASE WHEN p.reparto_id IS DISTINCT FROM r.id THEN NULL ELSE p.directoria_id END,
      seccion_id = CASE WHEN p.reparto_id IS DISTINCT FROM r.id THEN NULL ELSE p.seccion_id END,
      subseccion_id = CASE WHEN p.reparto_id IS DISTINCT FROM r.id THEN NULL ELSE p.subseccion_id END,
      reparto_id = r.id,
      telefono = CASE WHEN n.telefono ~ '^(09[0-9]{8}|0[2-7][0-9]{7})$' THEN n.telefono
                      ELSE p.telefono END,
      origen = 'escalafon',
      vigente = true,
      no_vigente_desde = NULL
  FROM escalafon_nuevo n
  JOIN clasificacion c ON c.cedula = n.cedula AND c.accion IN ('ACTUALIZADO', 'REACTIVADO')
  JOIN grados g ON g.nombre = n.grado
  JOIN repartos r ON r.nombre = n.reparto
  WHERE n.carga_id = p_carga AND p.cedula = n.cedula;

  UPDATE personal p SET vigente = false, no_vigente_desde = now()
  FROM clasificacion c
  WHERE c.cedula = p.cedula AND c.accion = 'NO VIGENTE';

  DELETE FROM personal p
  USING clasificacion c
  WHERE c.cedula = p.cedula AND c.accion = 'ELIMINADO';

  UPDATE cargas_escalafon
  SET aplicada_en = now(),
      nuevos = (v_resumen ->> 'nuevos')::INT,
      actualizados = (v_resumen ->> 'actualizados')::INT,
      reactivados = (v_resumen ->> 'reactivados')::INT,
      sin_cambios = (v_resumen ->> 'sinCambios')::INT,
      pasivos = (v_resumen ->> 'noVigentes')::INT,
      eliminados = (v_resumen ->> 'eliminados')::INT
  WHERE id = p_carga;

  -- La tabla de paso se vacia: el detalle ya quedo guardado
  DELETE FROM escalafon_nuevo WHERE carga_id = p_carga;

  RETURN v_resumen;
END;
$_$;


--
-- Name: aplicar_inventario(integer, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.aplicar_inventario(p_carga integer, p_mover boolean DEFAULT false) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_resumen JSONB := vista_previa_inventario(p_carga);
  v_carga   cargas_inventario%ROWTYPE;
  v_mover   BOOLEAN := coalesce(p_mover, false);
  v_motivo  TEXT;
  v_quien   TEXT;
  v_cambian INT[];
  v_nuevos  INT[];
  v_fila    RECORD;
  v_personas JSONB;
BEGIN
  SELECT * INTO v_carga FROM cargas_inventario WHERE id = p_carga FOR UPDATE;
  v_motivo := 'Carga de inventario: ' || v_carga.archivo;
  v_quien := coalesce(nullif(btrim(v_carga.administrador), ''), 'ADMINISTRADOR');
  -- Los equipos quedan quietos mientras se decide y se aplica
  PERFORM 1 FROM equipos e JOIN inventario_nuevo n ON n.equipo_id = e.id
  WHERE n.carga_id = p_carga ORDER BY e.id FOR UPDATE OF e;
  -- Que cambia se decide antes de tocar nada
  v_cambian := ARRAY(SELECT q.fila FROM clasificar_inventario(p_carga) q
                     WHERE q.accion = 'ACTUALIZADO' OR (v_mover AND q.otro_reparto IS NOT NULL));

  -- Como estaba cada equipo, para poder deshacer la carga (074)
  INSERT INTO cargas_inventario_detalle (carga_id, equipo_id, nuevo, antes)
  SELECT p_carga, e.id, false, foto_equipo(e)
  FROM inventario_nuevo n JOIN equipos e ON e.id = n.equipo_id
  WHERE n.carga_id = p_carga AND n.fila = ANY (v_cambian);

  -- Historial de lo que cambia, antes de cambiarlo
  INSERT INTO equipos_historial (equipo_id, nota, cambios, pc)
  SELECT e.id, v_motivo,
         coalesce(cambios_entre(datos_equipo(e), jsonb_strip_nulls(datos_equipo(n))), '{}'::JSONB)
           || CASE WHEN v_mover AND e.reparto_id <> v_carga.reparto_id
                   THEN jsonb_build_object('reparto', jsonb_build_object(
                          'antes', (SELECT nombre FROM repartos WHERE id = e.reparto_id),
                          'despues', (SELECT nombre FROM repartos WHERE id = v_carga.reparto_id)))
                   ELSE '{}'::JSONB END
           || CASE WHEN otros_despues(e.otros, n.otros) IS DISTINCT FROM e.otros
                   THEN jsonb_build_object('otros', jsonb_build_object(
                          'antes', e.otros, 'despues', otros_despues(e.otros, n.otros)))
                   ELSE '{}'::JSONB END,
         v_carga.pc
  FROM inventario_nuevo n
  JOIN equipos e ON e.id = n.equipo_id
  WHERE n.carga_id = p_carga AND n.fila = ANY (v_cambian);

  -- Lo que el archivo no trae se conserva
  UPDATE equipos e
  SET reparto_id = CASE WHEN v_mover THEN v_carga.reparto_id ELSE e.reparto_id END,
      codigo = coalesce(n.codigo, e.codigo), serial = coalesce(n.serial, e.serial),
      marca = coalesce(n.marca, e.marca), modelo = coalesce(n.modelo, e.modelo),
      nombre = coalesce(n.nombre, e.nombre), usuario = coalesce(n.usuario, e.usuario),
      correo = coalesce(n.correo, e.correo), tipo = coalesce(n.tipo, e.tipo),
      propiedad = coalesce(n.propiedad, e.propiedad), mac = coalesce(n.mac, e.mac),
      ip = coalesce(n.ip, e.ip), sistema = coalesce(n.sistema, e.sistema),
      almacenamiento = coalesce(n.almacenamiento, e.almacenamiento),
      procesador = coalesce(n.procesador, e.procesador), memoria = coalesce(n.memoria, e.memoria),
      conexion = coalesce(n.conexion, e.conexion),
      directorio_activo = coalesce(n.directorio_activo, e.directorio_activo),
      tag_ocs = coalesce(n.tag_ocs, e.tag_ocs),
      ubicacion = coalesce(n.ubicacion, e.ubicacion), area = coalesce(n.area, e.area),
      otros = otros_despues(e.otros, n.otros),
      directoria_id = CASE WHEN n.directoria_id IS NOT NULL AND e.ubicacion_id IS NULL
                           THEN n.directoria_id ELSE e.directoria_id END,
      seccion_id = CASE WHEN n.directoria_id IS NOT NULL AND e.ubicacion_id IS NULL
                        THEN n.seccion_id ELSE e.seccion_id END,
      actualizado_en = now()
  FROM inventario_nuevo n
  WHERE n.carga_id = p_carga AND e.id = n.equipo_id AND n.fila = ANY (v_cambian);

  -- El custodio, solo a los que no tienen ninguno, con su movimiento
  FOR v_fila IN
    SELECT e.id, n.responsable_cedula, n.responsable_texto
    FROM inventario_nuevo n JOIN equipos e ON e.id = n.equipo_id
    WHERE n.carga_id = p_carga AND n.fila = ANY (v_cambian)
      AND e.responsable_cedula IS NULL AND e.responsable_texto IS NULL AND e.ubicacion_id IS NULL
      AND (n.responsable_cedula IS NOT NULL OR n.responsable_texto IS NOT NULL)
    ORDER BY n.fila
  LOOP
    PERFORM poner_custodio(v_fila.id, CASE WHEN v_fila.responsable_cedula IS NOT NULL
      THEN jsonb_build_object('cedula', v_fila.responsable_cedula)
      ELSE jsonb_build_object('nombre', v_fila.responsable_texto) END);
    PERFORM anotar_movimiento(v_fila.id, 'CAMBIO DE CUSTODIO', NULL, NULL, v_motivo, v_quien, v_carga.pc);
  END LOOP;

  -- Equipos nuevos. Sin directoria en el archivo, la de su responsable.
  WITH nuevos AS (
    INSERT INTO equipos (codigo, reparto_id, responsable_cedula, responsable_texto, serial, marca,
                         modelo, nombre, usuario, correo, tipo, propiedad, mac, ip, sistema,
                         almacenamiento, procesador, memoria, conexion, directorio_activo, tag_ocs,
                         ubicacion, area, otros, directoria_id, seccion_id)
    SELECT n.codigo, v_carga.reparto_id, n.responsable_cedula, n.responsable_texto, n.serial,
           n.marca, n.modelo, n.nombre, n.usuario, n.correo, n.tipo,
           coalesce(n.propiedad, 'INSTITUCIONAL'), n.mac, n.ip, n.sistema, n.almacenamiento,
           n.procesador, n.memoria, n.conexion, n.directorio_activo, n.tag_ocs, n.ubicacion, n.area,
           n.otros, coalesce(n.directoria_id, p.directoria_id),
           CASE WHEN n.directoria_id IS NOT NULL THEN n.seccion_id ELSE p.seccion_id END
    FROM inventario_nuevo n
    LEFT JOIN personal p ON p.cedula = n.responsable_cedula
    WHERE n.carga_id = p_carga AND n.equipo_id IS NULL
    ORDER BY n.fila
    RETURNING id
  )
  SELECT coalesce(array_agg(id ORDER BY id), '{}') INTO v_nuevos FROM nuevos;

  INSERT INTO equipos_historial (equipo_id, nota, pc)
  SELECT id, 'Alta por carga de inventario: ' || v_carga.archivo, v_carga.pc
  FROM unnest(v_nuevos) AS id ORDER BY id;
  INSERT INTO equipos_movimientos (equipo_id, tipo, a_custodio, a_cedula, motivo, usuario, pc)
  SELECT e.id, 'INGRESO', custodio_equipo(e), e.responsable_cedula, v_motivo, v_quien, v_carga.pc
  FROM equipos e WHERE e.id = ANY (v_nuevos) ORDER BY e.id;

  INSERT INTO cargas_inventario_detalle (carga_id, equipo_id, nuevo)
  SELECT p_carga, id, true FROM unnest(v_nuevos) AS id;
  UPDATE cargas_inventario_detalle d SET despues = foto_equipo(e)
  FROM equipos e WHERE d.carga_id = p_carga AND e.id = d.equipo_id;

  -- Completa la directoria y la seccion de los responsables que no la tienen en el escalafon,
  -- con la de su equipo. Nunca cambia una directoria que ya estaba.
  WITH completadas AS (
  UPDATE personal p
  SET directoria_id = n.directoria_id, seccion_id = n.seccion_id
  -- El responsable es el que el equipo tiene o, si es nuevo, el del archivo
  FROM (SELECT DISTINCT ON (r.cedula) r.cedula, n.directoria_id, n.seccion_id
        FROM inventario_nuevo n
        LEFT JOIN equipos e ON e.id = n.equipo_id
        CROSS JOIN LATERAL (SELECT CASE WHEN e.id IS NULL THEN n.responsable_cedula
                                        ELSE e.responsable_cedula END AS cedula) r
        WHERE n.carga_id = p_carga AND n.directoria_id IS NOT NULL AND r.cedula IS NOT NULL
          AND e.estado IS DISTINCT FROM 'BAJA'
        ORDER BY r.cedula, n.fila) n
  WHERE p.cedula = n.cedula AND p.directoria_id IS NULL
  RETURNING p.cedula, p.directoria_id, p.seccion_id
  )
  SELECT coalesce(jsonb_agg(to_jsonb(c)), '[]') INTO v_personas FROM completadas c;

  -- Con los que solo cambiaron de reparto
  v_resumen := v_resumen || jsonb_build_object(
    'actualizados', cardinality(v_cambian),
    'sinCambios', (v_resumen ->> 'filasValidas')::INT - (v_resumen ->> 'nuevos')::INT
                  - cardinality(v_cambian));
  UPDATE cargas_inventario
  SET aplicada_en = now(),
      personas = v_personas,
      nuevos = (v_resumen ->> 'nuevos')::INT,
      actualizados = (v_resumen ->> 'actualizados')::INT,
      sin_cambios = (v_resumen ->> 'sinCambios')::INT,
      sin_responsable = (v_resumen ->> 'sinResponsable')::INT
  WHERE id = p_carga;
  DELETE FROM inventario_nuevo WHERE carga_id = p_carga;
  RETURN v_resumen;
END;
$$;


--
-- Name: archivar_vencidos(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.archivar_vencidos() RETURNS integer
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
DECLARE
  v_total INT := cerrar_anios_pendientes();
  v_filas INT;
BEGIN
  UPDATE tickets SET estado_id = 4
  WHERE estado_id IN (1, 2)
    AND equipo_recibido_en IS NOT NULL
    AND equipo_recibido_en + make_interval(days => dias_espera()) <= now();
  GET DIAGNOSTICS v_filas = ROW_COUNT;
  v_total := v_total + v_filas;

  UPDATE tickets SET estado_id = 4
  WHERE estado_id = 3 AND fin_espera_repuesto(en_espera_desde) <= now();
  GET DIAGNOSTICS v_filas = ROW_COUNT;
  v_total := v_total + v_filas;

  UPDATE tickets SET estado_id = 7
  WHERE estado_id = 4
    AND (equipo_recibido_en IS NULL OR equipo_devuelto_en IS NOT NULL)
    AND fin_archivado(archivado_en) <= now();
  GET DIAGNOSTICS v_filas = ROW_COUNT;
  RETURN v_total + v_filas;
END;
$$;


--
-- Name: asignar_responsable(integer, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.asignar_responsable(p_equipo integer, p_cedula text, p_pc text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_e  equipos%ROWTYPE;
  v_de TEXT;
BEGIN
  SELECT * INTO v_e FROM equipos WHERE id = p_equipo FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe ese equipo.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM personal WHERE cedula = p_cedula) THEN
    RAISE EXCEPTION 'Esa cédula no consta en el escalafón.';
  END IF;
  IF v_e.responsable_cedula IS NOT DISTINCT FROM p_cedula THEN
    RETURN;
  END IF;
  v_de := custodio_equipo(v_e);
  PERFORM poner_custodio(p_equipo, jsonb_build_object('cedula', p_cedula));
  PERFORM anotar_movimiento(p_equipo, 'CAMBIO DE CUSTODIO', v_de, v_e.responsable_cedula,
                            'Asignado en Equipos sin responsable', 'ADMINISTRADOR', p_pc);
END;
$$;


--
-- Name: bloquear_encerado(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.bloquear_encerado(p_quien integer) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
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


--
-- Name: bloquear_pc(text, integer, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.bloquear_pc(p_id text, p_quien integer, p_motivo text, p_esta_pc text) RETURNS text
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


--
-- Name: bloqueo_de_pc(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.bloqueo_de_pc(p_id text, p_nombre text) RETURNS integer
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT id FROM pcs_bloqueadas
  WHERE permitida_en IS NULL AND (cliente_id = p_id OR upper(nombre) = upper(p_nombre))
  ORDER BY id LIMIT 1;
$$;


--
-- Name: cambiar_clave(text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cambiar_clave(p_usuario text, p_clave_actual text, p_clave_nueva text) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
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


--
-- Name: cambiar_clave_solicitante(integer, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cambiar_clave_solicitante(p_id integer, p_actual text, p_nueva text) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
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


--
-- Name: cambiar_clave_tecnico(integer, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cambiar_clave_tecnico(p_id integer, p_actual text, p_nueva text) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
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


--
-- Name: cambiar_prioridad_grado(integer, smallint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cambiar_prioridad_grado(p_grado_id integer, p_prioridad smallint) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF p_prioridad IS NULL OR p_prioridad NOT BETWEEN 1 AND 4 THEN
    RAISE EXCEPTION 'La prioridad no es válida.';
  END IF;
  UPDATE grados SET prioridad = p_prioridad WHERE id = p_grado_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El grado no existe.';
  END IF;
END;
$$;


--
-- Name: cambiar_reparto_trabajo(text, integer, integer, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cambiar_reparto_trabajo(p_rol text, p_id integer, p_reparto integer, p_quien integer) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF NOT coalesce(administrador_es_maestro(p_quien), false) THEN
    RAISE EXCEPTION 'Solo el administrador maestro puede cambiar el reparto de trabajo.';
  END IF;
  IF p_reparto IS NOT NULL AND NOT EXISTS (SELECT 1 FROM repartos WHERE id = p_reparto) THEN
    RAISE EXCEPTION 'Ese reparto no existe.';
  END IF;
  IF p_rol = 'tecnico' THEN
    UPDATE tecnicos SET reparto_id = p_reparto WHERE id = p_id AND eliminado_en IS NULL;
  ELSIF p_rol = 'admin' THEN
    UPDATE administradores SET reparto_id = p_reparto WHERE id = p_id;
  ELSE
    RAISE EXCEPTION 'Tipo de cuenta no valido.';
  END IF;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe esa cuenta.';
  END IF;
END
$$;


--
-- Name: cambiar_tipo_administrador(integer, boolean, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cambiar_tipo_administrador(p_id integer, p_maestro boolean, p_quien integer) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF NOT administrador_es_maestro(p_quien) THEN
    RAISE EXCEPTION 'Solo un administrador maestro puede cambiar el tipo.';
  END IF;
  IF p_id = p_quien THEN
    RAISE EXCEPTION 'No puede cambiar su propio tipo.';
  END IF;
  UPDATE administradores SET maestro = p_maestro WHERE id = p_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe ese administrador.';
  END IF;
END;
$$;


--
-- Name: cambios_entre(jsonb, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cambios_entre(p_antes jsonb, p_despues jsonb) RETURNS jsonb
    LANGUAGE sql IMMUTABLE
    AS $$
  SELECT jsonb_object_agg(d.key, jsonb_build_object('antes', p_antes -> d.key, 'despues', d.value))
  FROM jsonb_each(p_despues) d
  WHERE d.value IS DISTINCT FROM p_antes -> d.key
$$;


--
-- Name: cedula_valida(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cedula_valida(p_cedula text) RETURNS boolean
    LANGUAGE plpgsql IMMUTABLE
    AS $_$
DECLARE
  v_suma  INT := 0;
  v_valor INT;
BEGIN
  IF p_cedula IS NULL OR p_cedula !~ '^[0-9]{10}$' THEN
    RETURN false;
  END IF;
  IF substr(p_cedula, 1, 2)::INT NOT BETWEEN 1 AND 24 THEN
    RETURN false;
  END IF;
  FOR i IN 1..9 LOOP
    v_valor := substr(p_cedula, i, 1)::INT * CASE WHEN i % 2 = 1 THEN 2 ELSE 1 END;
    IF v_valor > 9 THEN
      v_valor := v_valor - 9;
    END IF;
    v_suma := v_suma + v_valor;
  END LOOP;
  RETURN (10 - v_suma % 10) % 10 = substr(p_cedula, 10, 1)::INT;
END;
$_$;


--
-- Name: cerrar_anio(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cerrar_anio(p_anio integer) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_cerrados INT;
BEGIN
  IF p_anio >= extract(year FROM hoy_ecuador()) THEN
    RAISE EXCEPTION 'El año % todavía no termina.', p_anio;
  END IF;
  IF EXISTS (SELECT 1 FROM cierres_anio WHERE anio = p_anio) THEN
    RETURN 0;
  END IF;
  PERFORM set_config('helpdesk.cierre_anio', p_anio::TEXT, true);
  UPDATE tickets SET estado_id = 7
  WHERE estado_id IN (1, 2, 3, 4)
    AND creado_en < make_timestamptz(p_anio + 1, 1, 1, 0, 0, 0, 'America/Guayaquil');
  GET DIAGNOSTICS v_cerrados = ROW_COUNT;
  PERFORM set_config('helpdesk.cierre_anio', '', true);
  INSERT INTO cierres_anio (anio, tickets_cerrados) VALUES (p_anio, v_cerrados);
  RETURN v_cerrados;
END;
$$;


--
-- Name: cerrar_anios_pendientes(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cerrar_anios_pendientes() RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_actual INT := extract(year FROM hoy_ecuador());
  v_anio   INT;
  v_total  INT := 0;
BEGIN
  FOR v_anio IN
    SELECT DISTINCT extract(year FROM creado_en AT TIME ZONE 'America/Guayaquil')::INT
    FROM tickets
    WHERE estado_id IN (1, 2, 3, 4)
      AND creado_en < make_timestamptz(v_actual, 1, 1, 0, 0, 0, 'America/Guayaquil')
    UNION
    SELECT v_actual - 1
    ORDER BY 1
  LOOP
    v_total := v_total + cerrar_anio(v_anio);
  END LOOP;
  RETURN v_total;
END;
$$;


--
-- Name: cerrar_pase_al_llegar(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cerrar_pase_al_llegar() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  UPDATE pases SET estado = 'COMPLETADO', cerrado_en = now(), cerrado_por = 'ESCALAFÓN'
  WHERE cedula = NEW.cedula AND destino_id = NEW.reparto_id AND estado = 'EN TRÁMITE';
  RETURN NULL;
END;
$$;


--
-- Name: cerrar_sesion_pc(text, integer, text); Type: FUNCTION; Schema: public; Owner: -
--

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


--
-- Name: clasificar_escalafon(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.clasificar_escalafon(p_carga integer) RETURNS TABLE(cedula character varying, nombres character varying, accion text, detalle text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $_$
  WITH comparacion AS (
    SELECT n.cedula, n.nombres, p.cedula AS en_base, p.vigente, p.origen,
           concat_ws('; ',
             CASE WHEN p.nombres IS DISTINCT FROM n.nombres
                  THEN 'nombres de ' || p.nombres || ' a ' || n.nombres END,
             CASE WHEN p.sexo IS DISTINCT FROM n.sexo
                  THEN 'sexo de ' || p.sexo || ' a ' || n.sexo END,
             CASE WHEN g.nombre IS DISTINCT FROM n.grado
                  THEN 'grado de ' || g.nombre || ' a ' || n.grado END,
             CASE WHEN r.nombre IS DISTINCT FROM n.reparto
                  THEN 'reparto de ' || r.nombre || ' a ' || n.reparto
                       || CASE WHEN p.directoria_id IS NOT NULL OR p.seccion_id IS NOT NULL
                               THEN ' (se vacían su directoría y su sección)' ELSE '' END END,
             -- El telefono solo cambia si el del Excel es valido: si no, se conserva el de la base
             CASE WHEN n.telefono ~ '^(09[0-9]{8}|0[2-7][0-9]{7})$'
                   AND p.telefono IS DISTINCT FROM n.telefono
                  THEN 'teléfono de ' || coalesce(p.telefono, 'ninguno') || ' a ' || n.telefono END
           ) AS cambios
    FROM escalafon_nuevo n
    LEFT JOIN personal p ON p.cedula = n.cedula
    LEFT JOIN grados g ON g.id = p.grado_id
    LEFT JOIN repartos r ON r.id = p.reparto_id
    WHERE n.carga_id = p_carga
  )
  SELECT c.cedula, c.nombres,
         CASE
           WHEN c.en_base IS NULL THEN 'NUEVO'
           WHEN NOT c.vigente THEN 'REACTIVADO'
           WHEN c.origen = 'externo' THEN 'REACTIVADO'
           WHEN c.cambios <> '' THEN 'ACTUALIZADO'
           ELSE 'SIN CAMBIOS'
         END,
         CASE
           WHEN c.en_base IS NULL THEN NULL
           WHEN NOT c.vigente THEN concat_ws('; ', 'vuelve a constar en el escalafón', nullif(c.cambios, ''))
           WHEN c.origen = 'externo' THEN concat_ws('; ', 'era externo', nullif(c.cambios, ''))
           ELSE nullif(c.cambios, '')
         END
  FROM comparacion c
  UNION ALL
  -- Del escalafon, vigentes y que ya no constan en el Excel
  SELECT p.cedula, p.nombres,
         CASE WHEN persona_con_historia(p.cedula) THEN 'NO VIGENTE' ELSE 'ELIMINADO' END,
         CASE WHEN persona_con_historia(p.cedula)
              THEN 'ya no consta; se conserva porque tiene tickets, equipos o historial'
              ELSE 'ya no consta y no tiene tickets' END
  FROM personal p
  WHERE p.origen = 'escalafon' AND p.vigente
    AND NOT EXISTS (SELECT 1 FROM escalafon_nuevo n WHERE n.carga_id = p_carga AND n.cedula = p.cedula);
$_$;


--
-- Name: clasificar_inventario(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.clasificar_inventario(p_carga integer) RETURNS TABLE(fila integer, equipo_id integer, codigo character varying, serial character varying, mac character varying, nombre character varying, accion text, detalle text, responsable_cedula character varying, responsable_texto character varying, otro_reparto text, custodio_distinto text, de_baja boolean)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT n.fila, e.id, coalesce(n.codigo, e.codigo), coalesce(n.serial, e.serial),
         coalesce(n.mac, e.mac), coalesce(n.nombre, e.nombre),
         CASE WHEN e.id IS NULL THEN 'NUEVO'
              WHEN e.estado = 'BAJA' OR d.cambia IS NULL THEN 'SIN CAMBIOS'
              ELSE 'ACTUALIZADO' END,
         CASE WHEN e.estado = 'BAJA' THEN 'está dado de baja: no se cambia'
              WHEN e.id IS NOT NULL THEN d.cambia END,
         CASE WHEN e.id IS NULL OR x.libre THEN n.responsable_cedula ELSE e.responsable_cedula END,
         CASE WHEN e.id IS NULL OR x.libre THEN n.responsable_texto
              ELSE custodio_equipo(e)::VARCHAR END,
         CASE WHEN e.estado = 'ACTIVO' AND e.reparto_id <> c.reparto_id
              THEN (SELECT r.nombre FROM repartos r WHERE r.id = e.reparto_id) END,
         CASE WHEN e.estado = 'ACTIVO' AND NOT x.libre
               AND n.responsable_cedula IS DISTINCT FROM e.responsable_cedula
              THEN (SELECT g.nombre || ' ' || p.nombres FROM personal p JOIN grados g ON g.id = p.grado_id
                    WHERE p.cedula = n.responsable_cedula) END,
         coalesce(e.estado = 'BAJA', false)
  FROM inventario_nuevo n
  JOIN cargas_inventario c ON c.id = n.carga_id
  LEFT JOIN equipos e ON e.id = n.equipo_id
  -- libre: el equipo no tiene custodio, la carga le puede poner uno
  CROSS JOIN LATERAL (SELECT e.responsable_cedula IS NULL AND e.responsable_texto IS NULL
                             AND e.ubicacion_id IS NULL AS libre) x
  CROSS JOIN LATERAL (SELECT nullif(concat_ws('; ',
    (SELECT string_agg(k, ', ' ORDER BY k)
     FROM jsonb_object_keys(cambios_entre(datos_equipo(e), jsonb_strip_nulls(datos_equipo(n)))) k),
    CASE WHEN otros_despues(e.otros, n.otros) IS DISTINCT FROM e.otros THEN 'otros datos' END,
    -- El equipo de un lugar (la bodega) no tiene directoria
    CASE WHEN n.directoria_id IS NOT NULL AND e.ubicacion_id IS NULL
          AND (n.directoria_id, n.seccion_id) IS DISTINCT FROM (e.directoria_id, e.seccion_id)
         THEN 'directoría' END,
    CASE WHEN x.libre AND (n.responsable_cedula IS NOT NULL OR n.responsable_texto IS NOT NULL)
         THEN 'responsable' END), '') AS cambia) d
  WHERE n.carga_id = p_carga
$$;


--
-- Name: codigo_tic_fijo(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.codigo_tic_fijo() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  IF NEW.codigo_tic IS DISTINCT FROM OLD.codigo_tic THEN
    RAISE EXCEPTION 'El código TIC de un equipo no se puede cambiar.';
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: completar_pase(integer, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.completar_pase(p_pase integer, p_usuario text, p_pc text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_cedula TEXT;
  v_pase   pases%ROWTYPE;
  v_p      personal%ROWTYPE;
BEGIN
  -- La persona primero, en el mismo orden que el escalafon
  SELECT cedula INTO v_cedula FROM pases WHERE id = p_pase;
  SELECT * INTO v_p FROM personal WHERE cedula = v_cedula FOR UPDATE;
  SELECT * INTO v_pase FROM pases WHERE id = p_pase FOR UPDATE;
  IF v_pase.id IS NULL OR v_pase.estado <> 'EN TRÁMITE' THEN
    RAISE EXCEPTION 'Ese pase ya no está en trámite.';
  END IF;
  IF v_p.cedula IS NULL OR NOT v_p.vigente THEN
    RAISE EXCEPTION 'La persona ya no consta vigente en el escalafón: anule el pase.';
  END IF;
  UPDATE pases SET estado = 'COMPLETADO', cerrado_en = now(),
    cerrado_por = coalesce(nullif(btrim(p_usuario), ''), 'ADMINISTRADOR')
  WHERE id = p_pase;
  IF v_p.reparto_id = v_pase.destino_id THEN
    RETURN;
  END IF;
  INSERT INTO personal_historial (cedula, dato, antes, despues, pc)
  SELECT v_cedula, x.dato, x.antes, x.despues, p_pc
  FROM (VALUES
    ('reparto', (SELECT nombre FROM repartos WHERE id = v_p.reparto_id)::text,
                (SELECT nombre FROM repartos WHERE id = v_pase.destino_id)::text),
    ('directoria', (SELECT nombre FROM directorias WHERE id = v_p.directoria_id)::text, NULL),
    ('seccion', (SELECT nombre FROM secciones WHERE id = v_p.seccion_id)::text, NULL),
    ('subseccion', (SELECT nombre FROM subsecciones WHERE id = v_p.subseccion_id)::text, NULL)
  ) AS x(dato, antes, despues)
  WHERE x.antes IS NOT NULL;
  UPDATE personal SET reparto_id = v_pase.destino_id, directoria_id = NULL, seccion_id = NULL,
    subseccion_id = NULL
  WHERE cedula = v_cedula;
END;
$$;


--
-- Name: completar_ubicacion_personal(text, integer, integer, integer, jsonb, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.completar_ubicacion_personal(p_cedula text, p_reparto integer, p_directoria integer, p_seccion integer, p_equipos jsonb, p_pc text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE v_p personal%ROWTYPE; v_actual JSONB;
BEGIN
  SELECT * INTO v_p FROM personal WHERE cedula = p_cedula FOR UPDATE;
  IF NOT FOUND OR NOT v_p.vigente OR p_directoria IS NULL OR v_p.reparto_id <> p_reparto THEN
    RAISE EXCEPTION 'Los datos del personal cambiaron. Actualice la consulta.';
  END IF;
  PERFORM id FROM equipos WHERE responsable_cedula = p_cedula AND estado = 'ACTIVO' ORDER BY id FOR UPDATE;
  SELECT jsonb_agg(jsonb_build_object('id', id, 'version', actualizado_en::text) ORDER BY id)
    INTO v_actual FROM equipos WHERE responsable_cedula = p_cedula AND estado = 'ACTIVO';
  IF v_actual IS NULL OR v_actual IS DISTINCT FROM p_equipos OR EXISTS (
    SELECT 1 FROM equipos WHERE responsable_cedula = p_cedula AND estado = 'ACTIVO'
      AND (en_reparacion OR reparto_id <> p_reparto OR directoria_id IS DISTINCT FROM p_directoria
        OR seccion_id IS DISTINCT FROM p_seccion)) THEN
    RAISE EXCEPTION 'El inventario cambió o sus ubicaciones no coinciden. Actualice la consulta.';
  END IF;
  IF (v_p.directoria_id IS NOT NULL AND v_p.directoria_id <> p_directoria)
    OR (v_p.seccion_id IS NOT NULL AND v_p.seccion_id IS DISTINCT FROM p_seccion) THEN
    RAISE EXCEPTION 'La ubicación del personal ya tiene otro dato. Revíselo manualmente.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM directorias WHERE id = p_directoria)
    OR (p_seccion IS NOT NULL AND NOT EXISTS (SELECT 1 FROM secciones
      WHERE id = p_seccion AND directoria_id = p_directoria)) THEN
    RAISE EXCEPTION 'La directoría o la sección propuesta no es válida.';
  END IF;
  IF v_p.directoria_id IS NULL THEN
    INSERT INTO personal_historial(cedula, dato, antes, despues, pc)
    SELECT p_cedula, 'directoria', NULL, nombre, p_pc FROM directorias WHERE id = p_directoria;
  END IF;
  IF v_p.seccion_id IS NULL AND p_seccion IS NOT NULL THEN
    INSERT INTO personal_historial(cedula, dato, antes, despues, pc)
    SELECT p_cedula, 'seccion', NULL, nombre, p_pc FROM secciones WHERE id = p_seccion;
  END IF;
  UPDATE personal SET directoria_id = coalesce(directoria_id, p_directoria),
    seccion_id = coalesce(seccion_id, p_seccion) WHERE cedula = p_cedula;
END;
$$;


--
-- Name: conexion_bloqueada(text, inet); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.conexion_bloqueada(p_id text, p_ip inet) RETURNS boolean
    LANGUAGE plpgsql STABLE SECURITY DEFINER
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


--
-- Name: contar_intento_fallido(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.contar_intento_fallido(p_id integer) RETURNS void
    LANGUAGE sql
    SET search_path TO 'public'
    AS $$
  UPDATE administradores
  SET intentos_fallidos = intentos_fallidos + 1,
      bloqueado_hasta = CASE WHEN intentos_fallidos + 1 >= 5 THEN now() + interval '5 minutes' END
  WHERE id = p_id;
$$;


--
-- Name: correo_equipo(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.correo_equipo(p_correo text) RETURNS text
    LANGUAGE plpgsql IMMUTABLE
    AS $_$
DECLARE
  v TEXT := nullif(lower(btrim(p_correo)), '');
BEGIN
  IF v IS NOT NULL AND v !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
    RAISE EXCEPTION 'El correo % no es válido (debe ser como nombre@dominio.gob.ec).', v;
  END IF;
  IF length(v) > 150 THEN
    RAISE EXCEPTION 'El correo es muy largo (máximo 150 letras).';
  END IF;
  RETURN v;
END;
$_$;


--
-- Name: crear_administrador(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.crear_administrador(p_usuario text, p_nombre text) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $_$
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
$_$;


--
-- Name: crear_clave_tecnico(integer, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.crear_clave_tecnico(p_id integer, p_clave text) RETURNS void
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


--
-- Name: crear_reparto(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.crear_reparto(p_nombre text) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_nombre TEXT := upper(regexp_replace(btrim(coalesce(p_nombre, '')), '\s+', ' ', 'g'));
  v_id     INT;
BEGIN
  IF v_nombre = '' THEN
    RAISE EXCEPTION 'Escriba las siglas del reparto.';
  END IF;
  IF length(v_nombre) > 150 THEN
    RAISE EXCEPTION 'El nombre del reparto es muy largo (máximo 150 letras).';
  END IF;
  -- Si ya existe, es el mismo: no se repite
  SELECT id INTO v_id FROM repartos WHERE nombre = v_nombre;
  IF FOUND THEN
    RETURN v_id;
  END IF;
  INSERT INTO repartos (nombre) VALUES (v_nombre)
  ON CONFLICT (nombre) DO UPDATE SET nombre = EXCLUDED.nombre
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: equipos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.equipos (
    codigo character varying(30),
    reparto_id integer NOT NULL,
    responsable_cedula character varying(10),
    responsable_texto character varying(150),
    serial character varying(80),
    marca character varying(80),
    modelo character varying(120),
    nombre character varying(120),
    mac character varying(30),
    ip character varying(45),
    sistema character varying(120),
    almacenamiento character varying(60),
    procesador character varying(120),
    memoria character varying(60),
    ubicacion character varying(100),
    area character varying(100),
    estado character varying(10) DEFAULT 'ACTIVO'::character varying NOT NULL,
    creado_en timestamp with time zone DEFAULT now() NOT NULL,
    actualizado_en timestamp with time zone DEFAULT now() NOT NULL,
    id integer NOT NULL,
    otros jsonb,
    directoria_id integer,
    seccion_id integer,
    tipo character varying(30),
    propiedad character varying(13) DEFAULT 'INSTITUCIONAL'::character varying NOT NULL,
    ubicacion_id integer,
    en_reparacion boolean DEFAULT false NOT NULL,
    usuario character varying(100),
    correo character varying(150),
    codigo_tic character varying(9) NOT NULL,
    conexion character varying(7),
    directorio_activo character varying(9),
    tag_ocs character varying(10),
    CONSTRAINT equipo_codigo_formato CHECK ((((codigo)::text = upper(regexp_replace(btrim((codigo)::text), '\s+'::text, ' '::text, 'g'::text))) AND ((codigo)::text <> ''::text))),
    CONSTRAINT equipo_conexion CHECK (((conexion)::text = ANY (ARRAY[('CABLE'::character varying)::text, ('WIFI'::character varying)::text, ('SIN RED'::character varying)::text]))),
    CONSTRAINT equipo_correo_formato CHECK (((correo)::text ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'::text)),
    CONSTRAINT equipo_directorio_activo CHECK (((directorio_activo)::text = ANY (ARRAY[('AGREGADO'::character varying)::text, ('PENDIENTE'::character varying)::text]))),
    CONSTRAINT equipo_tag_cedula CHECK (((tag_ocs)::text ~ '^[0-9]{10}$'::text)),
    CONSTRAINT equipo_un_custodio CHECK (((ubicacion_id IS NULL) OR ((responsable_cedula IS NULL) AND (responsable_texto IS NULL)))),
    CONSTRAINT equipos_estado_check CHECK (((estado)::text = ANY (ARRAY[('ACTIVO'::character varying)::text, ('BAJA'::character varying)::text]))),
    CONSTRAINT equipos_propiedad_check CHECK (((propiedad)::text = ANY (ARRAY[('INSTITUCIONAL'::character varying)::text, ('PERSONAL'::character varying)::text])))
);


--
-- Name: custodio_equipo(public.equipos); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.custodio_equipo(e public.equipos) RETURNS text
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$
  SELECT CASE
    WHEN e.responsable_cedula IS NOT NULL THEN
      (SELECT g.nombre || ' ' || p.nombres
       FROM personal p JOIN grados g ON g.id = p.grado_id WHERE p.cedula = e.responsable_cedula)
    WHEN e.responsable_texto IS NOT NULL THEN e.responsable_texto
    WHEN e.ubicacion_id IS NOT NULL THEN (SELECT nombre FROM ubicaciones WHERE id = e.ubicacion_id)
  END
$$;


--
-- Name: datos_equipo(public.equipos); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.datos_equipo(e public.equipos) RETURNS jsonb
    LANGUAGE sql IMMUTABLE
    AS $$
  SELECT jsonb_build_object('codigo', e.codigo, 'serial', e.serial, 'marca', e.marca,
    'modelo', e.modelo, 'nombre', e.nombre, 'usuario', e.usuario, 'correo', e.correo,
    'tipo', e.tipo, 'propiedad', e.propiedad, 'mac', e.mac, 'ip', e.ip, 'sistema', e.sistema,
    'almacenamiento', e.almacenamiento, 'procesador', e.procesador, 'memoria', e.memoria,
    'conexion', e.conexion, 'directorio_activo', e.directorio_activo, 'tag', e.tag_ocs,
    'ubicacion', e.ubicacion, 'area', e.area)
$$;


--
-- Name: inventario_nuevo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.inventario_nuevo (
    carga_id integer NOT NULL,
    fila integer NOT NULL,
    equipo_id integer,
    codigo character varying(30),
    responsable_cedula character varying(10),
    responsable_texto character varying(150),
    serial character varying(80),
    marca character varying(80),
    modelo character varying(120),
    nombre character varying(120),
    mac character varying(30),
    ip character varying(45),
    sistema character varying(120),
    almacenamiento character varying(60),
    procesador character varying(120),
    memoria character varying(60),
    ubicacion character varying(100),
    area character varying(100),
    otros jsonb,
    directoria_id integer,
    seccion_id integer,
    usuario character varying(100),
    correo character varying(150),
    tipo character varying(30),
    propiedad character varying(13),
    conexion character varying(7),
    directorio_activo character varying(9),
    tag_ocs character varying(10)
);


--
-- Name: datos_equipo(public.inventario_nuevo); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.datos_equipo(e public.inventario_nuevo) RETURNS jsonb
    LANGUAGE sql IMMUTABLE
    AS $$
  SELECT jsonb_build_object('codigo', e.codigo, 'serial', e.serial, 'marca', e.marca,
    'modelo', e.modelo, 'nombre', e.nombre, 'usuario', e.usuario, 'correo', e.correo,
    'tipo', e.tipo, 'propiedad', e.propiedad, 'mac', e.mac, 'ip', e.ip, 'sistema', e.sistema,
    'almacenamiento', e.almacenamiento, 'procesador', e.procesador, 'memoria', e.memoria,
    'conexion', e.conexion, 'directorio_activo', e.directorio_activo, 'tag', e.tag_ocs,
    'ubicacion', e.ubicacion, 'area', e.area)
$$;


--
-- Name: depurar_datos_vencidos(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.depurar_datos_vencidos(OUT ingresos_borrados integer, OUT detalle_borrado integer, OUT cargas_sin_aplicar integer) RETURNS record
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_meses_ingresos INT := (SELECT valor::INT FROM configuracion
                           WHERE clave = 'meses_registro_ingresos');
  v_meses_detalle  INT := (SELECT valor::INT FROM configuracion
                           WHERE clave = 'meses_detalle_escalafon');
BEGIN
  DELETE FROM ingresos WHERE fecha < now() - make_interval(months => v_meses_ingresos);
  GET DIAGNOSTICS ingresos_borrados = ROW_COUNT;

  DELETE FROM cargas_escalafon_detalle d
  USING cargas_escalafon c
  WHERE c.id = d.carga_id AND c.aplicada_en < now() - make_interval(months => v_meses_detalle);
  GET DIAGNOSTICS detalle_borrado = ROW_COUNT;

  -- Con su tabla de paso (ON DELETE CASCADE)
  DELETE FROM cargas_escalafon
  WHERE aplicada_en IS NULL AND preparada_en < now() - interval '1 day';
  GET DIAGNOSTICS cargas_sin_aplicar = ROW_COUNT;
END;
$$;


--
-- Name: desbloquear_administrador(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.desbloquear_administrador(p_id integer) RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$ UPDATE administradores SET intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id = p_id $$;


--
-- Name: desbloquear_encerado(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.desbloquear_encerado(p_quien integer) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF NOT administrador_es_maestro(p_quien) THEN
    RAISE EXCEPTION 'Solo un administrador maestro puede hacer esto.';
  END IF;
  DELETE FROM configuracion WHERE clave = 'encerado_bloqueado';
END;
$$;


--
-- Name: desbloquear_tecnico(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.desbloquear_tecnico(p_id integer) RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$ UPDATE tecnicos SET intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id = p_id $$;


--
-- Name: descartar_escalafon(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.descartar_escalafon(p_carga integer) RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  DELETE FROM cargas_escalafon WHERE id = p_carga AND aplicada_en IS NULL;
$$;


--
-- Name: descartar_inventario(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.descartar_inventario(p_carga integer) RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$ DELETE FROM cargas_inventario WHERE id = p_carga AND aplicada_en IS NULL $$;


--
-- Name: deshacer_carga(integer, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.deshacer_carga(p_carga integer, p_motivo text, p_usuario text, p_pc text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_carga  cargas_inventario%ROWTYPE;
  v_fila   RECORD;
  v_e      equipos%ROWTYPE;
  v_a      equipos%ROWTYPE;
  v_nota   TEXT;
  v_hecho  TEXT;
  v_quien  TEXT := coalesce(nullif(btrim(p_usuario), ''), 'ADMINISTRADOR');
BEGIN
  IF length(btrim(coalesce(p_motivo, ''))) NOT BETWEEN 1 AND 300 THEN
    RAISE EXCEPTION 'Escriba el motivo para deshacer la carga.';
  END IF;
  SELECT * INTO v_carga FROM cargas_inventario WHERE id = p_carga FOR UPDATE;
  IF NOT FOUND OR v_carga.aplicada_en IS NULL THEN
    RAISE EXCEPTION 'Esa carga no existe o no se aplicó.';
  END IF;
  IF v_carga.deshecha_en IS NOT NULL THEN
    RAISE EXCEPTION 'Esa carga ya se deshizo.';
  END IF;
  IF v_carga.personas IS NULL THEN
    RAISE EXCEPTION 'Esa carga es anterior a esta opción y no se puede deshacer.';
  END IF;
  v_nota := 'Carga deshecha: ' || v_carga.archivo || '. ' || btrim(p_motivo);
  -- Una carga a medio revisar puede apuntar a un equipo que se va a quitar
  DELETE FROM cargas_inventario WHERE aplicada_en IS NULL;
  PERFORM 1 FROM equipos e JOIN cargas_inventario_detalle d ON d.equipo_id = e.id
  WHERE d.carga_id = p_carga ORDER BY e.id FOR UPDATE OF e;

  -- Primero se quitan los nuevos: asi queda libre su codigo del bien
  FOR v_fila IN
    SELECT r.equipo_id, r.accion, d.antes
    FROM revisar_deshacer_carga(p_carga) r
    JOIN cargas_inventario_detalle d ON d.carga_id = p_carga AND d.equipo_id = r.equipo_id
    ORDER BY d.nuevo DESC, r.equipo_id
  LOOP
    v_hecho := 'CONSERVADO';
    IF v_fila.accion = 'QUITAR' THEN
      DELETE FROM equipos_movimientos WHERE equipo_id = v_fila.equipo_id;
      DELETE FROM equipos_historial WHERE equipo_id = v_fila.equipo_id;
      DELETE FROM equipos WHERE id = v_fila.equipo_id;
      v_hecho := 'QUITADO';
    ELSIF v_fila.accion = 'DEVOLVER' THEN
      SELECT * INTO v_e FROM equipos WHERE id = v_fila.equipo_id;
      SELECT * INTO v_a FROM jsonb_populate_record(NULL::equipos, v_fila.antes);
      BEGIN
        UPDATE equipos SET reparto_id = v_a.reparto_id, codigo = v_a.codigo, serial = v_a.serial,
          marca = v_a.marca, modelo = v_a.modelo, nombre = v_a.nombre, usuario = v_a.usuario,
          correo = v_a.correo, tipo = v_a.tipo, propiedad = v_a.propiedad, mac = v_a.mac, ip = v_a.ip,
          sistema = v_a.sistema, almacenamiento = v_a.almacenamiento, procesador = v_a.procesador,
          memoria = v_a.memoria, conexion = v_a.conexion, directorio_activo = v_a.directorio_activo,
          tag_ocs = v_a.tag_ocs, ubicacion = v_a.ubicacion, area = v_a.area, otros = v_a.otros,
          directoria_id = v_a.directoria_id, seccion_id = v_a.seccion_id,
          responsable_cedula = v_a.responsable_cedula, responsable_texto = v_a.responsable_texto,
          ubicacion_id = v_a.ubicacion_id, actualizado_en = now()
        WHERE id = v_fila.equipo_id;
        INSERT INTO equipos_historial (equipo_id, nota, cambios, pc)
        VALUES (v_fila.equipo_id, v_nota,
                cambios_entre(datos_equipo(v_e) || ficha_equipo(v_e), datos_equipo(v_a) || ficha_equipo(v_a)),
                p_pc);
        IF custodio_equipo(v_a) IS DISTINCT FROM custodio_equipo(v_e) THEN
          PERFORM anotar_movimiento(v_fila.equipo_id, 'CAMBIO DE CUSTODIO', custodio_equipo(v_e),
                                    v_e.responsable_cedula, v_nota, v_quien, p_pc);
        END IF;
        v_hecho := 'DEVUELTO';
      EXCEPTION WHEN unique_violation OR foreign_key_violation THEN
        -- Su codigo anterior ya es de otro equipo, o su directoria ya no existe
        v_hecho := 'CONSERVADO';
      END;
    END IF;
    UPDATE cargas_inventario_detalle SET resultado = v_hecho
    WHERE carga_id = p_carga AND equipo_id = v_fila.equipo_id;
  END LOOP;

  -- La directoria que la carga completo en el escalafon, si nadie la cambio y ningun equipo de la
  -- persona sigue ahi
  UPDATE personal p SET directoria_id = NULL, seccion_id = NULL
  FROM jsonb_to_recordset(v_carga.personas) AS x(cedula text, directoria_id int, seccion_id int)
  WHERE p.cedula = x.cedula AND p.directoria_id = x.directoria_id
    AND p.seccion_id IS NOT DISTINCT FROM x.seccion_id AND p.subseccion_id IS NULL
    AND NOT EXISTS (SELECT 1 FROM equipos e WHERE e.responsable_cedula = p.cedula
                    AND e.estado = 'ACTIVO' AND e.directoria_id = x.directoria_id);

  UPDATE cargas_inventario
  SET deshecha_en = now(), deshecha_por = v_quien, deshecha_motivo = btrim(p_motivo)
  WHERE id = p_carga;
  RETURN (SELECT jsonb_build_object(
    'quitados', count(*) FILTER (WHERE resultado = 'QUITADO'),
    'devueltos', count(*) FILTER (WHERE resultado = 'DEVUELTO'),
    'conservados', count(*) FILTER (WHERE resultado = 'CONSERVADO'))
    FROM cargas_inventario_detalle WHERE carga_id = p_carga);
END;
$$;


--
-- Name: dias_atencion(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.dias_atencion() RETURNS integer
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$ SELECT valor::int FROM configuracion WHERE clave = 'dias_atencion' $$;


--
-- Name: dias_espera(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.dias_espera() RETURNS integer
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$ SELECT valor::int FROM configuracion WHERE clave = 'dias_espera' $$;


--
-- Name: dias_repuesto(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.dias_repuesto() RETURNS integer
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$ SELECT valor::int FROM configuracion WHERE clave = 'dias_repuesto' $$;


--
-- Name: editar_equipo(integer, jsonb, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.editar_equipo(p_equipo integer, p_datos jsonb, p_usuario text, p_pc text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_e       equipos%ROWTYPE;
  v_antes   JSONB;
  v_cambios JSONB;
  v_codigo  TEXT := nullif(upper(regexp_replace(btrim(p_datos ->> 'codigo'), '\s+', ' ', 'g')), '');
  v_serial  TEXT := nullif(upper(btrim(p_datos ->> 'serial')), '');
  v_reparto INT := (p_datos ->> 'reparto_id')::INT;
BEGIN
  SELECT * INTO v_e FROM equipos WHERE id = p_equipo FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe ese equipo.';
  END IF;
  IF v_e.estado = 'BAJA' THEN
    RAISE EXCEPTION 'El equipo está dado de baja: ya no se puede corregir.';
  END IF;
  IF v_codigo IS NOT NULL AND EXISTS (SELECT 1 FROM equipos WHERE codigo = v_codigo AND id <> p_equipo) THEN
    RAISE EXCEPTION 'El código del bien % ya es de otro equipo.', v_codigo;
  END IF;
  IF v_serial IS NOT NULL AND EXISTS (SELECT 1 FROM equipos WHERE serial = v_serial AND id <> p_equipo) THEN
    RAISE EXCEPTION 'La serie % ya es de otro equipo.', v_serial;
  END IF;
  IF v_reparto IS NULL OR NOT EXISTS (SELECT 1 FROM repartos WHERE id = v_reparto) THEN
    RAISE EXCEPTION 'Elija el reparto del equipo.';
  END IF;

  v_antes := ficha_equipo(v_e);
  UPDATE equipos
  SET codigo = v_codigo, serial = v_serial,
      nombre = left(nullif(upper(btrim(p_datos ->> 'nombre')), ''), 120),
      usuario = left(nullif(btrim(p_datos ->> 'usuario'), ''), 100),
      correo = correo_equipo(p_datos ->> 'correo'),
      tipo = left(nullif(upper(btrim(p_datos ->> 'tipo')), ''), 30),
      propiedad = coalesce(nullif(upper(btrim(p_datos ->> 'propiedad')), ''), 'INSTITUCIONAL'),
      marca = nullif(upper(btrim(p_datos ->> 'marca')), ''),
      modelo = left(nullif(btrim(p_datos ->> 'modelo'), ''), 120),
      procesador = left(nullif(btrim(p_datos ->> 'procesador'), ''), 120),
      memoria = left(nullif(btrim(p_datos ->> 'memoria'), ''), 60),
      almacenamiento = left(nullif(btrim(p_datos ->> 'almacenamiento'), ''), 60),
      sistema = left(nullif(btrim(p_datos ->> 'sistema'), ''), 120),
      ip = left(nullif(btrim(p_datos ->> 'ip'), ''), 45),
      mac = left(nullif(upper(btrim(p_datos ->> 'mac')), ''), 30),
      conexion = valor_de_lista(p_datos ->> 'conexion', ARRAY['CABLE', 'WIFI', 'SIN RED'],
                                'La conexión'),
      directorio_activo = valor_de_lista(p_datos ->> 'directorio_activo',
                                         ARRAY['AGREGADO', 'PENDIENTE'], 'El Directorio Activo'),
      tag_ocs = CASE WHEN p_datos ? 'tag' THEN tag_de_equipo(p_datos ->> 'tag') ELSE tag_ocs END,
      reparto_id = v_reparto,
      directoria_id = (p_datos ->> 'directoria_id')::INT,
      seccion_id = (p_datos ->> 'seccion_id')::INT
  WHERE id = p_equipo;

  SELECT cambios_entre(v_antes, ficha_equipo(e)) INTO v_cambios FROM equipos e WHERE e.id = p_equipo;
  IF v_cambios IS NULL THEN
    RETURN;
  END IF;
  UPDATE equipos SET actualizado_en = now() WHERE id = p_equipo;
  INSERT INTO equipos_historial (equipo_id, nota, cambios, pc)
  VALUES (p_equipo,
          'Datos corregidos por ' || coalesce(nullif(btrim(p_usuario), ''), 'SIN NOMBRE') || ': '
            || (SELECT string_agg(k, ', ' ORDER BY k) FROM jsonb_object_keys(v_cambios) k),
          v_cambios, p_pc);
END;
$$;


--
-- Name: eliminar_equipo(integer, text, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.eliminar_equipo(p_equipo integer, p_motivo text, p_quien integer) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_e      equipos%ROWTYPE;
  v_motivo TEXT := nullif(btrim(p_motivo), '');
  v_quien  TEXT;
BEGIN
  IF NOT coalesce(administrador_es_maestro(p_quien), false) THEN
    RAISE EXCEPTION 'Solo el administrador maestro puede eliminar un equipo del parque.';
  END IF;
  IF v_motivo IS NULL THEN
    RAISE EXCEPTION 'Escriba el motivo para eliminar el equipo.';
  END IF;
  SELECT * INTO v_e FROM equipos WHERE id = p_equipo FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe ese equipo.';
  END IF;
  IF EXISTS (SELECT 1 FROM tickets t WHERE t.equipo_codigo IN (v_e.codigo, v_e.codigo_tic)) THEN
    RAISE EXCEPTION 'El equipo tiene tickets: no se puede eliminar. Si ya no se usa, dele de baja.';
  END IF;
  SELECT a.nombre INTO v_quien FROM administradores a WHERE a.id = p_quien;

  INSERT INTO equipos_eliminados (equipo_id, codigo_tic, datos, movimientos, historial, motivo,
    eliminado_por)
  VALUES (v_e.id, v_e.codigo_tic, to_jsonb(v_e),
    (SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY m.fecha), '[]'::jsonb)
       FROM equipos_movimientos m WHERE m.equipo_id = p_equipo),
    (SELECT coalesce(jsonb_agg(to_jsonb(h)), '[]'::jsonb)
       FROM equipos_historial h WHERE h.equipo_id = p_equipo),
    left(v_motivo, 300), v_quien);

  UPDATE inventario_nuevo SET equipo_id = NULL WHERE equipo_id = p_equipo;
  DELETE FROM equipos_historial WHERE equipo_id = p_equipo;
  DELETE FROM equipos_movimientos WHERE equipo_id = p_equipo;
  DELETE FROM equipos WHERE id = p_equipo;
  RETURN v_e.codigo_tic;
END
$$;


--
-- Name: eliminar_pc(text, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.eliminar_pc(p_id text, p_quien integer) RETURNS text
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
  IF bloqueo_de_pc(p_id, v_pc.nombre) IS NOT NULL THEN
    RAISE EXCEPTION 'Esa PC está bloqueada: permítala antes de eliminarla de la lista.';
  END IF;
  IF v_pc.ultimo_contacto >= clock_timestamp() - interval '3 minutes' THEN
    RAISE EXCEPTION 'Esa PC está conectada: solo se eliminan las que están sin contacto.';
  END IF;
  UPDATE presencia_clientes SET eliminada_en = clock_timestamp() WHERE cliente_id = p_id;
  RETURN v_pc.nombre;
END;
$$;


--
-- Name: eliminar_tecnico(integer, integer, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.eliminar_tecnico(p_id integer, p_quien integer, p_motivo text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_abiertos INT;
  v_quien    TEXT;
BEGIN
  IF NOT administrador_es_maestro(p_quien) THEN
    RAISE EXCEPTION 'Solo el administrador maestro puede eliminar un técnico.';
  END IF;
  IF btrim(coalesce(p_motivo, '')) = '' THEN
    RAISE EXCEPTION 'Escriba el motivo para eliminar al técnico.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM tecnicos WHERE id = p_id AND eliminado_en IS NULL) THEN
    RAISE EXCEPTION 'El técnico no existe o ya fue eliminado.';
  END IF;
  SELECT count(*) INTO v_abiertos FROM tickets WHERE tecnico_id = p_id AND estado_id IN (1, 2, 3);
  IF v_abiertos > 0 THEN
    RAISE EXCEPTION 'El técnico tiene % ticket(s) abierto(s). Asígnelos a otro técnico antes de eliminarlo.', v_abiertos;
  END IF;
  SELECT nombre INTO v_quien FROM administradores WHERE id = p_quien;
  UPDATE tecnicos
  SET activo = false, clave_cifrada = NULL, bloqueado_hasta = NULL,
      eliminado_en = now(), eliminado_por = v_quien, eliminado_motivo = left(btrim(p_motivo), 300)
  WHERE id = p_id;
END;
$$;


--
-- Name: emitir_informe_tecnico(smallint, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.emitir_informe_tecnico(p_anio smallint, p_codigo text, p_asunto text, p_pc text) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_numero INT;
BEGIN
  INSERT INTO numeracion_informes (anio, ultimo) VALUES (p_anio, 1)
  ON CONFLICT (anio) DO UPDATE SET ultimo = numeracion_informes.ultimo + 1
  RETURNING ultimo INTO v_numero;
  INSERT INTO informes_tecnicos (anio, numero, codigo, asunto, pc)
  VALUES (p_anio, v_numero, upper(btrim(p_codigo)), btrim(p_asunto),
          coalesce(nullif(btrim(p_pc), ''), 'SIN NOMBRE'));
  RETURN v_numero;
END;
$$;


--
-- Name: emitir_informe_tecnico(smallint, text, text, text, text, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.emitir_informe_tecnico(p_anio smallint, p_codigo text, p_asunto text, p_pc text, p_para text, p_firma text, p_equipos text, p_usuario text) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_numero INT;
BEGIN
  v_numero := emitir_informe_tecnico(p_anio, p_codigo, p_asunto, p_pc);
  UPDATE informes_tecnicos
  SET para = left(nullif(btrim(p_para), ''), 300),
      firma = left(nullif(btrim(p_firma), ''), 300),
      equipos = left(nullif(btrim(p_equipos), ''), 2000),
      usuario = left(nullif(btrim(p_usuario), ''), 200)
  WHERE anio = p_anio AND numero = v_numero;
  RETURN v_numero;
END;
$$;


--
-- Name: encerar_sistema(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.encerar_sistema(p_quien integer) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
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


--
-- Name: entregar_equipos_pase(integer, jsonb, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.entregar_equipos_pase(p_pase integer, p_equipos jsonb, p_usuario text, p_pc text) RETURNS integer[]
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_pase   pases%ROWTYPE;
  v_fila   RECORD;
  v_motivo TEXT;
  v_movs   INT[] := '{}';
BEGIN
  SELECT * INTO v_pase FROM pases WHERE id = p_pase FOR UPDATE;
  IF NOT FOUND OR v_pase.estado = 'ANULADO' THEN
    RAISE EXCEPTION 'Ese pase no existe o está anulado.';
  END IF;
  v_motivo := 'Pase de ' || v_pase.persona || ' a '
    || (SELECT nombre FROM repartos WHERE id = v_pase.destino_id)
    || coalesce(' (' || v_pase.documento || ')', '');
  FOR v_fila IN
    SELECT x.id, nullif(btrim(x.cedula), '') AS cedula
    FROM jsonb_to_recordset(coalesce(p_equipos, '[]')) AS x(id int, cedula text) ORDER BY x.id
  LOOP
    PERFORM 1 FROM equipos WHERE id = v_fila.id AND responsable_cedula = v_pase.cedula FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Uno de los equipos ya no está a nombre de esa persona. Actualice la pantalla.';
    END IF;
    v_movs := v_movs || CASE WHEN v_fila.cedula IS NULL
      THEN mover_equipo(v_fila.id, 'A BODEGA', NULL, v_motivo, p_usuario, p_pc)
      ELSE mover_equipo(v_fila.id, 'CAMBIO DE CUSTODIO', jsonb_build_object('cedula', v_fila.cedula),
                        v_motivo, p_usuario, p_pc) END;
  END LOOP;
  RETURN v_movs;
END;
$$;


--
-- Name: equipo_distinto(public.inventario_nuevo, public.equipos); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.equipo_distinto(n public.inventario_nuevo, e public.equipos) RETURNS boolean
    LANGUAGE sql IMMUTABLE
    SET search_path TO 'public'
    AS $$
  SELECT coalesce(n.codigo <> e.codigo, false)
      OR coalesce(upper(n.serial) <> upper(e.serial), false)
      OR coalesce(mac_limpia(n.mac) <> mac_limpia(e.mac), false)
$$;


--
-- Name: equipos_que_quedan_libres(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.equipos_que_quedan_libres(p_carga integer) RETURNS TABLE(equipo_id integer, equipo text, tipo text, reparto text, cedula text, persona text, motivo text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  WITH aplicada AS (
    SELECT aplicada_en IS NOT NULL AS si FROM cargas_escalafon WHERE id = p_carga
  ),
  antes AS (
    SELECT e.id, coalesce(e.codigo_tic, e.codigo)::text, e.tipo::text, r.nombre::text,
           e.responsable_cedula::text, custodio_equipo(e),
           CASE WHEN c.accion IN ('NO VIGENTE', 'ELIMINADO')
                THEN 'ya no consta en el escalafón'
                ELSE 'pasa a ' || n.reparto END
    FROM clasificar_escalafon(p_carga) c
    JOIN equipos e ON e.responsable_cedula = c.cedula AND e.estado = 'ACTIVO'
    JOIN repartos r ON r.id = e.reparto_id
    LEFT JOIN escalafon_nuevo n ON n.carga_id = p_carga AND n.cedula = c.cedula
    WHERE NOT (SELECT si FROM aplicada)
      AND (c.accion IN ('NO VIGENTE', 'ELIMINADO')
           OR (c.accion IN ('ACTUALIZADO', 'REACTIVADO') AND r.nombre IS DISTINCT FROM n.reparto))
  ),
  despues AS (
    SELECT e.id, coalesce(e.codigo_tic, e.codigo)::text, e.tipo::text, r.nombre::text,
           m.de_cedula::text, m.de_custodio, regexp_replace(m.motivo, '^Escalafón: ', '')
    FROM equipos_movimientos m
    JOIN equipos e ON e.id = m.equipo_id
    JOIN repartos r ON r.id = e.reparto_id
    WHERE (SELECT si FROM aplicada) AND m.pc = 'ESCALAFON ' || p_carga
  )
  SELECT * FROM antes UNION ALL SELECT * FROM despues
  ORDER BY 6, 2;
$$;


--
-- Name: estado_encerado(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.estado_encerado() RETURNS TABLE(tickets bigint, tecnicos bigint, informes bigint, bloqueado boolean)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT (SELECT count(*) FROM tickets), (SELECT count(*) FROM tecnicos),
    (SELECT count(*) FROM informes_tecnicos),
    EXISTS (SELECT 1 FROM configuracion WHERE clave = 'encerado_bloqueado');
$$;


--
-- Name: estado_solicitante(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.estado_solicitante(p_id integer) RETURNS TABLE(cedula text, clave_temporal boolean)
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT u.cedula, u.clave_temporal FROM usuarios_solicitantes u
  JOIN personal p ON p.cedula = u.cedula
  WHERE u.id = p_id AND u.activo AND p.vigente;
$$;


--
-- Name: exigir_pc_permitida(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.exigir_pc_permitida() RETURNS void
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF conexion_bloqueada(current_setting('helpdesk.cliente', true), inet_client_addr()) THEN
    RAISE EXCEPTION 'Esta PC fue bloqueada por TICs. Comuníquese con TICs para volver a entrar.';
  END IF;
END;
$$;


--
-- Name: exigir_persona_vigente(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.exigir_persona_vigente() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM personal WHERE cedula = NEW.cedula AND vigente) THEN
    RAISE EXCEPTION 'Esta persona ya no consta en el escalafón y no puede generar tickets.';
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: ficha_equipo(public.equipos); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.ficha_equipo(e public.equipos) RETURNS jsonb
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$
  SELECT jsonb_build_object('codigo', e.codigo, 'serial', e.serial, 'nombre', e.nombre,
    'usuario', e.usuario, 'correo', e.correo, 'tipo', e.tipo, 'propiedad', e.propiedad,
    'marca', e.marca, 'modelo', e.modelo, 'mac', e.mac, 'ip', e.ip,
    'almacenamiento', e.almacenamiento, 'memoria', e.memoria, 'procesador', e.procesador,
    'sistema', e.sistema, 'conexion', e.conexion, 'directorio_activo', e.directorio_activo,
    'tag', e.tag_ocs,
    'reparto', (SELECT nombre FROM repartos WHERE id = e.reparto_id),
    'directoria', (SELECT nombre FROM directorias WHERE id = e.directoria_id),
    'seccion', (SELECT nombre FROM secciones WHERE id = e.seccion_id))
$$;


--
-- Name: fin_archivado(timestamp with time zone); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fin_archivado(p_archivado_en timestamp with time zone) RETURNS timestamp with time zone
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$ SELECT p_archivado_en + make_interval(months => meses_archivado()) $$;


--
-- Name: fin_espera_repuesto(timestamp with time zone); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fin_espera_repuesto(p_en_espera_desde timestamp with time zone) RETURNS timestamp with time zone
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$ SELECT p_en_espera_desde + make_interval(days => dias_repuesto()) $$;


--
-- Name: foto_equipo(public.equipos); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.foto_equipo(e public.equipos) RETURNS jsonb
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    SET "TimeZone" TO 'UTC'
    AS $$ SELECT to_jsonb(e) $$;


--
-- Name: guardar_administrador(text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guardar_administrador(p_usuario text, p_nombre text, p_clave text) RETURNS text
    LANGUAGE plpgsql
    SET search_path TO 'public'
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


--
-- Name: guardar_correo(text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guardar_correo(p_cedula text, p_correo text, p_pc text) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $_$
DECLARE
  v_antes TEXT;
  v_nuevo TEXT := nullif(lower(btrim(p_correo)), '');
BEGIN
  SELECT correo INTO v_antes FROM personal WHERE cedula = p_cedula FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe la persona con esa cédula.';
  END IF;
  IF v_nuevo IS NOT NULL AND v_nuevo !~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$' THEN
    RAISE EXCEPTION 'El correo % no es válido (debe ser como nombre@fae.mil.ec).', v_nuevo;
  END IF;
  IF v_nuevo IS NOT DISTINCT FROM v_antes THEN
    RETURN false;
  END IF;
  UPDATE personal SET correo = v_nuevo WHERE cedula = p_cedula;
  INSERT INTO personal_historial (cedula, dato, antes, despues, pc)
  VALUES (p_cedula, 'correo', v_antes, v_nuevo, p_pc);
  RETURN true;
END
$_$;


--
-- Name: guardar_firma_informe(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guardar_firma_informe(p_clave text, p_valor text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $_$
DECLARE
  v_valor TEXT := nullif(btrim(regexp_replace(coalesce(p_valor, ''), '\s+', ' ', 'g')), '');
BEGIN
  IF p_clave NOT IN ('informe_firma_nombre', 'informe_firma_grado', 'informe_firma_cargo',
                     'informe_codigo', 'informe_para_nombre', 'informe_para_cargo') THEN
    RAISE EXCEPTION 'Solo se guardan la firma, el codigo y el destinatario del informe tecnico.';
  END IF;
  IF length(coalesce(v_valor, '')) > 150 THEN
    RAISE EXCEPTION 'Cada dato del informe admite hasta 150 caracteres.';
  END IF;
  IF p_clave = 'informe_codigo' AND v_valor IS NOT NULL THEN
    v_valor := upper(v_valor);
    IF v_valor !~ '^[A-Z0-9]+(-[A-Z0-9]+)*$' OR length(v_valor) > 30 THEN
      RAISE EXCEPTION 'El codigo del informe solo lleva letras, numeros y guiones (por ejemplo FA-JI-H).';
    END IF;
  END IF;
  IF v_valor IS NULL THEN
    DELETE FROM configuracion WHERE clave = p_clave;
  ELSE
    INSERT INTO configuracion (clave, valor, descripcion)
    VALUES (p_clave, v_valor,
      CASE p_clave
        WHEN 'informe_firma_nombre' THEN 'Nombre de quien firma el informe tecnico'
        WHEN 'informe_firma_grado' THEN 'Grado de quien firma el informe tecnico'
        WHEN 'informe_firma_cargo' THEN 'Cargo de quien firma el informe tecnico'
        WHEN 'informe_codigo' THEN 'Codigo del numero del informe tecnico'
        WHEN 'informe_para_nombre' THEN 'Grado y nombre de a quien va dirigido el informe tecnico'
        ELSE 'Cargo de a quien va dirigido el informe tecnico'
      END)
    ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor;
  END IF;
END
$_$;


--
-- Name: guardar_firma_orden(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guardar_firma_orden(p_clave text, p_nombre text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $_$
DECLARE
  v_valor TEXT := nullif(btrim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g')), '');
BEGIN
  IF p_clave NOT IN ('firma_supervisor', 'firma_jefe', 'firma_supervisor_ci', 'firma_jefe_ci') THEN
    RAISE EXCEPTION 'Solo se guardan las firmas del supervisor y del jefe de departamento.';
  END IF;
  IF p_clave LIKE '%\_ci' AND v_valor IS NOT NULL AND v_valor !~ '^\d{10}$' THEN
    RAISE EXCEPTION 'La cédula debe tener 10 números.';
  END IF;
  IF length(v_valor) > 150 THEN
    RAISE EXCEPTION 'El nombre admite hasta 150 caracteres.';
  END IF;
  IF v_valor IS NULL THEN
    DELETE FROM configuracion WHERE clave = p_clave;
  ELSE
    INSERT INTO configuracion (clave, valor, descripcion)
    VALUES (p_clave, upper(v_valor),
      CASE p_clave
        WHEN 'firma_supervisor' THEN 'Grado y nombre del supervisor en la orden de trabajo'
        WHEN 'firma_jefe' THEN 'Grado y nombre del jefe de departamento en la orden de trabajo'
        WHEN 'firma_supervisor_ci' THEN 'Cédula del supervisor en la orden de trabajo'
        ELSE 'Cédula del jefe de departamento en la orden de trabajo' END)
    ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor;
  END IF;
END;
$_$;


--
-- Name: guardar_formato_inventario(text, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guardar_formato_inventario(p_nombre text, p_mapeo jsonb) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF btrim(coalesce(p_nombre, '')) = '' THEN
    RAISE EXCEPTION 'Póngale un nombre al formato.';
  END IF;
  IF jsonb_typeof(p_mapeo) IS DISTINCT FROM 'object' OR p_mapeo = '{}'::JSONB THEN
    RAISE EXCEPTION 'El formato no relaciona ninguna columna.';
  END IF;
  INSERT INTO formatos_inventario (nombre, mapeo)
  VALUES (left(btrim(p_nombre), 80), p_mapeo)
  ON CONFLICT (nombre) DO UPDATE SET mapeo = EXCLUDED.mapeo, actualizado_en = now();
END;
$$;


--
-- Name: guardar_hoja_orden(integer, jsonb, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guardar_hoja_orden(p_ticket integer, p_datos jsonb, p_quien text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $_$
DECLARE
  v_datos jsonb;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM tickets WHERE id = p_ticket) THEN
    RAISE EXCEPTION 'No existe ese ticket.';
  END IF;
  IF p_datos IS NULL OR jsonb_typeof(p_datos) <> 'object' THEN
    RAISE EXCEPTION 'Datos de la hoja no validos.';
  END IF;
  SELECT coalesce(jsonb_object_agg(k, left(btrim(v), 500)), '{}'::jsonb) INTO v_datos
  FROM jsonb_each_text(p_datos) AS x(k, v)
  WHERE k ~ '^[a-zA-Z0-9]{1,40}$' AND btrim(coalesce(v, '')) <> '';
  INSERT INTO hoja_orden_datos (ticket_id, datos, actualizado_en, actualizado_por)
  VALUES (p_ticket, v_datos, now(), left(coalesce(p_quien, ''), 200))
  ON CONFLICT (ticket_id) DO UPDATE
    SET datos = EXCLUDED.datos, actualizado_en = now(), actualizado_por = EXCLUDED.actualizado_por;
END
$_$;


--
-- Name: guardar_parte_version(integer, integer, bytea); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guardar_parte_version(p_id integer, p_n integer, p_datos bytea) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM versiones_app WHERE id = p_id AND NOT lista AND p_n < partes) THEN
    RAISE EXCEPTION 'Esa parte no corresponde a una versión que se esté subiendo.';
  END IF;
  INSERT INTO versiones_app_partes (version_id, n, datos) VALUES (p_id, p_n, p_datos)
  ON CONFLICT (version_id, n) DO UPDATE SET datos = EXCLUDED.datos;
END;
$$;


--
-- Name: habilitar_solicitante(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.habilitar_solicitante(p_cedula text) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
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
    activo = true, clave_temporal = true, intentos = 0, bloqueado_hasta = NULL,
    quitada_en = NULL, quitada_por = NULL;
  RETURN v_clave;
END;
$$;


--
-- Name: habilitar_solicitantes_nuevos(text[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.habilitar_solicitantes_nuevos(p_cedulas text[]) RETURNS TABLE(cedula text, creada boolean)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $_$
DECLARE v_cedula TEXT; v_creada BOOLEAN;
BEGIN
  IF coalesce(cardinality(p_cedulas), 0) NOT BETWEEN 1 AND 25 THEN
    RAISE EXCEPTION 'Seleccione entre 1 y 25 personas por lote.';
  END IF;
  IF EXISTS (SELECT 1 FROM unnest(p_cedulas) AS x(c) WHERE c IS NULL OR c !~ '^[0-9]{10}$') THEN
    RAISE EXCEPTION 'La selección contiene una cédula inválida.';
  END IF;
  FOR v_cedula IN SELECT DISTINCT p.cedula::text FROM personal p
    WHERE p.cedula = ANY(p_cedulas) AND p.vigente ORDER BY p.cedula::text
  LOOP
    IF EXISTS (SELECT 1 FROM usuarios_solicitantes u WHERE u.cedula = v_cedula) THEN
      RETURN QUERY SELECT v_cedula, false;
    ELSE
      INSERT INTO usuarios_solicitantes (cedula, clave_cifrada)
      VALUES (v_cedula, crypt(v_cedula, gen_salt('bf', 10)))
      ON CONFLICT ON CONSTRAINT usuarios_solicitantes_cedula_key DO NOTHING;
      v_creada := FOUND;
      RETURN QUERY SELECT v_cedula, v_creada;
    END IF;
  END LOOP;
END;
$_$;


--
-- Name: hoy_ecuador(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.hoy_ecuador() RETURNS date
    LANGUAGE sql STABLE
    AS $$ SELECT (now() AT TIME ZONE 'America/Guayaquil')::date $$;


--
-- Name: imagenes_validar(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.imagenes_validar() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
DECLARE
  texto TEXT;
BEGIN
  IF NEW.tipo = 'image/png' THEN
    IF substring(NEW.datos FROM 1 FOR 8) <> '\x89504e470d0a1a0a'::bytea THEN
      RAISE EXCEPTION 'La imagen "%" no es un PNG válido.', NEW.clave;
    END IF;
  ELSE
    BEGIN
      texto := convert_from(NEW.datos, 'UTF8');
    EXCEPTION WHEN OTHERS THEN
      RAISE EXCEPTION 'La imagen "%" no es un SVG válido (no es texto UTF-8).', NEW.clave;
    END;
    IF texto !~* '<svg[\s>]' THEN
      RAISE EXCEPTION 'La imagen "%" no es un SVG válido.', NEW.clave;
    END IF;
    IF texto ~* '<script|<foreignobject|javascript:|\son[a-z]+\s*=|href\s*=\s*["'']\s*(https?:|//)' THEN
      RAISE EXCEPTION 'La imagen "%" trae código o enlaces externos: no se acepta.', NEW.clave;
    END IF;
  END IF;
  NEW.actualizado_en := now();
  RETURN NEW;
END;
$$;


--
-- Name: ingresar_equipo(jsonb, jsonb, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.ingresar_equipo(p_datos jsonb, p_custodio jsonb, p_motivo text, p_usuario text, p_pc text) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_codigo  TEXT := nullif(upper(regexp_replace(btrim(p_datos ->> 'codigo'), '\s+', ' ', 'g')), '');
  v_serial  TEXT := nullif(upper(btrim(p_datos ->> 'serial')), '');
  v_reparto INT := (p_datos ->> 'reparto_id')::INT;
  v_correo  TEXT := correo_equipo(p_datos ->> 'correo');
  v_conexion TEXT := valor_de_lista(p_datos ->> 'conexion', ARRAY['CABLE', 'WIFI', 'SIN RED'],
                                    'La conexión');
  v_da      TEXT := valor_de_lista(p_datos ->> 'directorio_activo', ARRAY['AGREGADO', 'PENDIENTE'],
                                   'El Directorio Activo');
  v_tag     TEXT := tag_de_equipo(p_datos ->> 'tag');
  v_id      INT;
BEGIN
  IF v_codigo IS NOT NULL AND EXISTS (SELECT 1 FROM equipos WHERE codigo = v_codigo) THEN
    RAISE EXCEPTION 'El código del bien % ya es de otro equipo: búsquelo en el panel.', v_codigo;
  END IF;
  IF v_serial IS NOT NULL AND EXISTS (SELECT 1 FROM equipos WHERE serial = v_serial) THEN
    RAISE EXCEPTION 'La serie % ya es de otro equipo: búsquelo en el panel.', v_serial;
  END IF;
  -- Con una persona del escalafon, el reparto sale de ella
  IF v_reparto IS NULL AND nullif(btrim(p_custodio ->> 'cedula'), '') IS NOT NULL THEN
    SELECT reparto_id INTO v_reparto FROM personal WHERE cedula = btrim(p_custodio ->> 'cedula');
  END IF;
  IF v_reparto IS NULL THEN
    RAISE EXCEPTION 'Elija el reparto del equipo.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM repartos WHERE id = v_reparto) THEN
    RAISE EXCEPTION 'No existe ese reparto.';
  END IF;

  INSERT INTO equipos (codigo, reparto_id, serial, nombre, usuario, correo, tipo, propiedad, marca,
                       modelo, procesador, memoria, almacenamiento, sistema, ip, mac, conexion,
                       directorio_activo, tag_ocs)
  VALUES (v_codigo, v_reparto, v_serial,
          left(nullif(upper(btrim(p_datos ->> 'nombre')), ''), 120),
          left(nullif(btrim(p_datos ->> 'usuario'), ''), 100),
          v_correo,
          left(nullif(upper(btrim(p_datos ->> 'tipo')), ''), 30),
          coalesce(nullif(upper(btrim(p_datos ->> 'propiedad')), ''), 'INSTITUCIONAL'),
          nullif(upper(btrim(p_datos ->> 'marca')), ''),
          left(nullif(btrim(p_datos ->> 'modelo'), ''), 120),
          left(nullif(btrim(p_datos ->> 'procesador'), ''), 120),
          left(nullif(btrim(p_datos ->> 'memoria'), ''), 60),
          left(nullif(btrim(p_datos ->> 'almacenamiento'), ''), 60),
          left(nullif(btrim(p_datos ->> 'sistema'), ''), 120),
          left(nullif(btrim(p_datos ->> 'ip'), ''), 45),
          left(nullif(upper(btrim(p_datos ->> 'mac')), ''), 30),
          v_conexion, v_da, v_tag)
  RETURNING id INTO v_id;

  PERFORM poner_custodio(v_id, p_custodio);
  -- El reparto, la directoria y la seccion elegidos mandan sobre los de la persona
  UPDATE equipos
  SET reparto_id = v_reparto,
      directoria_id = coalesce((p_datos ->> 'directoria_id')::INT, directoria_id),
      seccion_id = CASE WHEN (p_datos ->> 'directoria_id') IS NOT NULL
                        THEN (p_datos ->> 'seccion_id')::INT ELSE seccion_id END
  WHERE id = v_id;
  PERFORM anotar_movimiento(v_id, 'INGRESO', NULL, NULL, p_motivo, p_usuario, p_pc);
  RETURN v_id;
END;
$$;


--
-- Name: iniciar_version(text, boolean, text, text, text, bigint, integer, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.iniciar_version(p_version text, p_obligatoria boolean, p_notas text, p_sha256 text, p_firma text, p_tamano bigint, p_partes integer, p_usuario text) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_id INT;
BEGIN
  IF EXISTS (SELECT 1 FROM versiones_app WHERE version = p_version AND lista) THEN
    RAISE EXCEPTION 'La versión % ya está publicada. Suba una versión más nueva.', p_version;
  END IF;
  DELETE FROM versiones_app WHERE version = p_version;
  INSERT INTO versiones_app (version, obligatoria, notas, sha256, firma, tamano, partes, subida_por)
  VALUES (p_version, coalesce(p_obligatoria, false), coalesce(btrim(p_notas), ''), lower(p_sha256),
          p_firma, p_tamano, p_partes, coalesce(nullif(btrim(p_usuario), ''), 'SIN NOMBRE'))
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;


--
-- Name: ip_del_servidor(inet); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.ip_del_servidor(p_ip inet) RETURNS boolean
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$
  SELECT p_ip IS NULL OR p_ip <<= '127.0.0.0/8'::inet OR p_ip = '::1'::inet
    OR coalesce(host(p_ip) = host(inet_server_addr()), false);
$$;


--
-- Name: limpiar_codigo(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.limpiar_codigo(p_codigo text) RETURNS text
    LANGUAGE sql IMMUTABLE
    AS $$ SELECT upper(regexp_replace(coalesce(p_codigo, ''), '[^A-Za-z0-9]', '', 'g')) $$;


--
-- Name: listar_conexiones(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.listar_conexiones() RETURNS TABLE(cliente_id character varying, nombre character varying, ip text, usuario character varying, rol character varying, version character varying, ultimo_contacto timestamp with time zone, conectada boolean)
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT p.cliente_id, p.nombre, coalesce(host(p.ip), 'Local'), p.usuario, p.rol, p.version,
    p.ultimo_contacto, p.ultimo_contacto >= clock_timestamp() - interval '3 minutes'
  FROM presencia_clientes p
  WHERE p.ultimo_contacto >= clock_timestamp() - interval '30 days'
  ORDER BY p.ultimo_contacto DESC LIMIT 500;
$$;


--
-- Name: listar_pcs(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.listar_pcs() RETURNS TABLE(cliente_id text, nombre text, ip text, usuario text, rol text, version text, ultimo_contacto timestamp with time zone, conectada boolean, es_servidor boolean, admite_control boolean, cerrando boolean, bloqueo_motivo text, bloqueo_por text, bloqueo_en timestamp with time zone)
    LANGUAGE sql STABLE SECURITY DEFINER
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
  WHERE b.id IS NOT NULL
    OR (p.ultimo_contacto >= clock_timestamp() - interval '30 days'
      AND (p.eliminada_en IS NULL OR p.ultimo_contacto > p.eliminada_en))
  ORDER BY (b.id IS NOT NULL) DESC, p.ultimo_contacto DESC LIMIT 500;
$$;


--
-- Name: listar_solicitantes(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.listar_solicitantes() RETURNS TABLE(id integer, cedula text, nombre text, activo boolean, clave_temporal boolean, bloqueado boolean)
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT u.id, u.cedula, p.nombres::text, u.activo, u.clave_temporal,
    coalesce(u.bloqueado_hasta > clock_timestamp(), false)
  FROM usuarios_solicitantes u JOIN personal p ON p.cedula = u.cedula
  WHERE u.quitada_en IS NULL
  ORDER BY p.nombres;
$$;


--
-- Name: mac_limpia(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.mac_limpia(p_mac text) RETURNS text
    LANGUAGE sql IMMUTABLE
    AS $$ SELECT nullif(translate(upper(p_mac), ':-. ', ''), '') $$;


--
-- Name: meses_archivado(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.meses_archivado() RETURNS integer
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$ SELECT valor::int FROM configuracion WHERE clave = 'meses_archivado' $$;


--
-- Name: mover_equipo(integer, text, jsonb, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.mover_equipo(p_equipo integer, p_tipo text, p_custodio jsonb, p_motivo text, p_usuario text, p_pc text) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_e      equipos%ROWTYPE;
  v_de     TEXT;
  v_de_ced TEXT;
  v_motivo TEXT := nullif(btrim(p_motivo), '');
BEGIN
  SELECT * INTO v_e FROM equipos WHERE id = p_equipo FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe ese equipo.';
  END IF;
  IF v_e.estado = 'BAJA' THEN
    RAISE EXCEPTION 'El equipo está dado de baja: ya no se puede mover.';
  END IF;
  v_de := custodio_equipo(v_e);
  v_de_ced := v_e.responsable_cedula;

  CASE p_tipo
    WHEN 'CAMBIO DE CUSTODIO' THEN
      IF v_e.en_reparacion THEN
        RAISE EXCEPTION 'El equipo está en reparación: primero márquelo como reparado.';
      END IF;
      IF v_motivo IS NULL THEN
        RAISE EXCEPTION 'Escriba el motivo del cambio de custodio.';
      END IF;
      PERFORM poner_custodio(p_equipo, coalesce(p_custodio, '{}'::JSONB));
      SELECT * INTO v_e FROM equipos WHERE id = p_equipo;
      IF custodio_equipo(v_e) IS NOT DISTINCT FROM v_de THEN
        RAISE EXCEPTION 'Ese ya es el custodio del equipo.';
      END IF;
    WHEN 'A BODEGA' THEN
      IF v_e.en_reparacion THEN
        RAISE EXCEPTION 'El equipo está en reparación: primero márquelo como reparado.';
      END IF;
      IF situacion_equipo(v_e) = 'EN BODEGA' THEN
        RAISE EXCEPTION 'El equipo ya está en la bodega.';
      END IF;
      PERFORM poner_custodio(p_equipo,
        jsonb_build_object('ubicacion_id', (SELECT id FROM ubicaciones WHERE nombre = 'BODEGA TICS')));
    WHEN 'A REPARACIÓN' THEN
      IF v_e.en_reparacion THEN
        RAISE EXCEPTION 'El equipo ya está en reparación.';
      END IF;
      UPDATE equipos SET en_reparacion = true, actualizado_en = now() WHERE id = p_equipo;
    WHEN 'REPARADO' THEN
      IF NOT v_e.en_reparacion THEN
        RAISE EXCEPTION 'El equipo no está en reparación.';
      END IF;
      UPDATE equipos SET en_reparacion = false, actualizado_en = now() WHERE id = p_equipo;
    WHEN 'BAJA' THEN
      IF v_motivo IS NULL THEN
        RAISE EXCEPTION 'Escriba el motivo de la baja.';
      END IF;
      UPDATE equipos SET estado = 'BAJA', en_reparacion = false, actualizado_en = now()
      WHERE id = p_equipo;
    ELSE
      RAISE EXCEPTION 'Movimiento desconocido: %.', p_tipo;
  END CASE;

  RETURN anotar_movimiento(p_equipo, p_tipo, v_de, v_de_ced, v_motivo, p_usuario, p_pc);
END;
$$;


--
-- Name: mover_subsecciones(integer, integer, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.mover_subsecciones(p_de integer, p_a integer, p_directoria integer) RETURNS void
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
DECLARE
  v_sub   RECORD;
  v_nueva INT;
BEGIN
  FOR v_sub IN SELECT id, nombre FROM subsecciones WHERE seccion_id = p_de LOOP
    SELECT id INTO v_nueva FROM subsecciones WHERE seccion_id = p_a AND nombre = v_sub.nombre;
    IF v_nueva IS NULL THEN
      INSERT INTO subsecciones (seccion_id, nombre) VALUES (p_a, v_sub.nombre)
      RETURNING id INTO v_nueva;
    END IF;
    UPDATE personal SET directoria_id = p_directoria, seccion_id = p_a, subseccion_id = v_nueva
    WHERE subseccion_id = v_sub.id;
    DELETE FROM subsecciones WHERE id = v_sub.id;
    v_nueva := NULL;
  END LOOP;
END;
$$;


--
-- Name: nombre_prioridad(smallint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.nombre_prioridad(p_nivel smallint) RETURNS text
    LANGUAGE sql IMMUTABLE
    AS $$
  SELECT CASE p_nivel WHEN 1 THEN 'Baja' WHEN 2 THEN 'Media' WHEN 3 THEN 'Alta'
                      WHEN 4 THEN 'Crítica' END
$$;


--
-- Name: normalizar_abreviado(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.normalizar_abreviado(p_nombre text) RETURNS text
    LANGUAGE sql IMMUTABLE
    AS $$ SELECT upper(regexp_replace(btrim(p_nombre), '\s+', ' ', 'g')) $$;


--
-- Name: nueva_clave_temporal(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.nueva_clave_temporal() RETURNS text
    LANGUAGE plpgsql
    SET search_path TO 'public'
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


--
-- Name: nuevo_codigo_recuperacion(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.nuevo_codigo_recuperacion() RETURNS text
    LANGUAGE plpgsql
    SET search_path TO 'public'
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


--
-- Name: orden_para_pc(text, text); Type: FUNCTION; Schema: public; Owner: -
--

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


--
-- Name: otros_despues(jsonb, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.otros_despues(p_antes jsonb, p_archivo jsonb) RETURNS jsonb
    LANGUAGE sql IMMUTABLE
    AS $$ SELECT nullif(coalesce(p_antes, '{}'::JSONB) || coalesce(p_archivo, '{}'::JSONB), '{}'::JSONB) $$;


--
-- Name: presencia_clientes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.presencia_clientes (
    cliente_id character varying(64) NOT NULL,
    nombre character varying(100) NOT NULL,
    ip inet,
    usuario character varying(150) NOT NULL,
    rol character varying(20) NOT NULL,
    version character varying(30) NOT NULL,
    ultimo_contacto timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    admite_control boolean DEFAULT false NOT NULL,
    cerrar_usuario character varying(150),
    eliminada_en timestamp with time zone,
    CONSTRAINT presencia_clientes_cliente_id_check CHECK (((cliente_id)::text ~ '^[0-9a-f]{64}$'::text)),
    CONSTRAINT presencia_clientes_rol_check CHECK (((rol)::text = ANY (ARRAY[('admin'::character varying)::text, ('tecnico'::character varying)::text, ('usuario'::character varying)::text, (''::character varying)::text])))
);


--
-- Name: pc_para_controlar(text, integer, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.pc_para_controlar(p_id text, p_quien integer, p_esta_pc text) RETURNS public.presencia_clientes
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


--
-- Name: permitir_pc(text, integer); Type: FUNCTION; Schema: public; Owner: -
--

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


--
-- Name: persona_con_historia(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.persona_con_historia(p_cedula text) RETURNS boolean
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$
  SELECT EXISTS (SELECT 1 FROM tickets WHERE cedula = p_cedula)
      OR EXISTS (SELECT 1 FROM tecnicos WHERE cedula = p_cedula)
      OR EXISTS (SELECT 1 FROM personal_historial WHERE cedula = p_cedula)
      OR EXISTS (SELECT 1 FROM equipos WHERE responsable_cedula = p_cedula)
      OR EXISTS (SELECT 1 FROM equipos_movimientos WHERE p_cedula IN (de_cedula, a_cedula));
$$;


--
-- Name: poner_clave(integer, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.poner_clave(p_id integer, p_clave text) RETURNS text
    LANGUAGE plpgsql
    SET search_path TO 'public'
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


--
-- Name: poner_custodio(integer, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.poner_custodio(p_equipo integer, p_custodio jsonb) RETURNS void
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
DECLARE
  v_cedula TEXT := nullif(btrim(p_custodio ->> 'cedula'), '');
  v_nombre TEXT := nullif(upper(regexp_replace(btrim(p_custodio ->> 'nombre'), '\s+', ' ', 'g')), '');
  v_lugar INT := (p_custodio ->> 'ubicacion_id')::INT;
  v_reparto INT := (p_custodio ->> 'reparto_id')::INT;
  v_persona personal%ROWTYPE;
BEGIN
  IF (v_cedula IS NOT NULL)::INT + (v_nombre IS NOT NULL)::INT + (v_lugar IS NOT NULL)::INT <> 1 THEN
    RAISE EXCEPTION 'Elija un solo custodio: una persona del escalafón, una persona escrita a mano o un lugar.';
  END IF;
  IF v_cedula IS NOT NULL THEN
    SELECT * INTO v_persona FROM personal WHERE cedula = v_cedula AND vigente;
    IF NOT FOUND THEN RAISE EXCEPTION 'La persona debe constar vigente en el escalafón.'; END IF;
    -- El reparto del equipo no cambia. La directoria y la seccion de la persona solo se usan si al
    -- equipo le faltan; la seccion, solo si es de la misma directoria del equipo.
    UPDATE equipos SET responsable_cedula = v_cedula, responsable_texto = NULL, ubicacion_id = NULL,
      seccion_id = CASE
        WHEN seccion_id IS NOT NULL THEN seccion_id
        WHEN coalesce(directoria_id, v_persona.directoria_id) = v_persona.directoria_id
          THEN v_persona.seccion_id
      END,
      directoria_id = coalesce(directoria_id, v_persona.directoria_id),
      actualizado_en = now() WHERE id = p_equipo;
  ELSIF v_nombre IS NOT NULL THEN
    IF length(v_nombre) > 150 THEN RAISE EXCEPTION 'El nombre del custodio es muy largo (máximo 150 letras).'; END IF;
    IF v_reparto IS NOT NULL AND NOT EXISTS (SELECT 1 FROM repartos WHERE id = v_reparto) THEN
      RAISE EXCEPTION 'No existe ese reparto.';
    END IF;
    -- Una persona escrita a mano tampoco mueve el equipo de su directoria y seccion
    UPDATE equipos SET responsable_cedula = NULL, responsable_texto = v_nombre, ubicacion_id = NULL,
      reparto_id = coalesce(v_reparto, reparto_id), actualizado_en = now() WHERE id = p_equipo;
  ELSE
    IF NOT EXISTS (SELECT 1 FROM ubicaciones WHERE id = v_lugar AND activa) THEN
      RAISE EXCEPTION 'No existe ese lugar.';
    END IF;
    -- Un lugar (la bodega, por ejemplo) si es la ubicacion: se quitan la directoria y la seccion
    UPDATE equipos SET responsable_cedula = NULL, responsable_texto = NULL, ubicacion_id = v_lugar,
      directoria_id = NULL, seccion_id = NULL, actualizado_en = now() WHERE id = p_equipo;
  END IF;
END;
$$;


--
-- Name: preparar_escalafon(text, jsonb, integer, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.preparar_escalafon(p_archivo text, p_filas jsonb, p_filas_con_error integer, p_administrador text, p_pc text) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_carga INT;
  v_mala  TEXT;
BEGIN
  -- Dos administradores no pueden cargar a la vez
  PERFORM pg_advisory_xact_lock(727021);

  IF p_filas IS NULL OR jsonb_typeof(p_filas) <> 'array' OR jsonb_array_length(p_filas) = 0 THEN
    RAISE EXCEPTION 'El archivo no tiene personal válido.';
  END IF;

  DELETE FROM cargas_escalafon WHERE aplicada_en IS NULL;

  INSERT INTO cargas_escalafon (archivo, administrador, pc, filas_validas, filas_con_error)
  VALUES (btrim(p_archivo), lower(btrim(p_administrador)), p_pc, jsonb_array_length(p_filas),
          coalesce(p_filas_con_error, 0))
  RETURNING id INTO v_carga;

  BEGIN
    INSERT INTO escalafon_nuevo (carga_id, cedula, nombres, sexo, telefono, grado, reparto)
    SELECT v_carga, btrim(f.cedula),
           upper(regexp_replace(btrim(f.nombres), '\s+', ' ', 'g')),
           upper(btrim(f.sexo)),
           nullif(btrim(f.telefono), ''),
           upper(btrim(f.grado)),
           upper(btrim(f.reparto))
    FROM jsonb_to_recordset(p_filas)
      AS f(cedula TEXT, nombres TEXT, sexo TEXT, telefono TEXT, grado TEXT, reparto TEXT);
  EXCEPTION
    WHEN unique_violation THEN
      RAISE EXCEPTION 'El archivo tiene cédulas repetidas.';
    WHEN not_null_violation THEN
      RAISE EXCEPTION 'El archivo tiene filas sin cédula, nombres, sexo, grado o reparto.';
  END;

  -- La app ya reviso todo; la base lo vuelve a revisar por si acaso
  SELECT cedula INTO v_mala FROM escalafon_nuevo
  WHERE carga_id = v_carga
    AND (NOT cedula_valida(cedula) OR nombres = '' OR grado = '' OR reparto = ''
         OR sexo NOT IN ('M', 'F'))
  LIMIT 1;
  IF FOUND THEN
    RAISE EXCEPTION 'El archivo tiene una fila inválida (cédula %).', v_mala;
  END IF;

  -- Sin estadisticas de la tabla recien llenada, la comparacion con personal tarda 6 s en vez de
  -- 70 ms (medido con las 8.113 personas)
  ANALYZE escalafon_nuevo;

  RETURN v_carga;
END;
$$;


--
-- Name: preparar_inventario(text, integer, jsonb, integer, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.preparar_inventario(p_archivo text, p_reparto integer, p_filas jsonb, p_errores integer, p_admin text, p_pc text) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $_$
DECLARE
  v_carga  INT;
  -- Las filas reconocidas solo por el nombre o la IP
  v_dudosas INT[];
BEGIN
  IF NOT EXISTS (SELECT 1 FROM repartos WHERE id = p_reparto) THEN
    RAISE EXCEPTION 'Elija el reparto de los equipos.';
  END IF;
  IF jsonb_array_length(coalesce(p_filas, '[]')) = 0 THEN
    RAISE EXCEPTION 'El archivo no tiene ningún equipo válido.';
  END IF;
  DELETE FROM cargas_inventario WHERE aplicada_en IS NULL;

  INSERT INTO cargas_inventario (archivo, reparto_id, administrador, pc, filas_validas, filas_con_error)
  VALUES (btrim(p_archivo), p_reparto, btrim(p_admin), p_pc, jsonb_array_length(p_filas), p_errores)
  RETURNING id INTO v_carga;

  INSERT INTO inventario_nuevo (carga_id, fila, codigo, responsable_cedula, responsable_texto,
    serial, marca, modelo, nombre, mac, ip, sistema, almacenamiento, procesador, memoria,
    ubicacion, area, otros, directoria_id, seccion_id, usuario, correo, tipo, propiedad, conexion,
    directorio_activo, tag_ocs)
  SELECT v_carga, f.fila,
         nullif(upper(regexp_replace(btrim(f.codigo), '\s+', ' ', 'g')), ''),
         -- La cedula solo si es de alguien vigente en el escalafon
         (SELECT p.cedula FROM personal p WHERE p.cedula = btrim(f.responsable_cedula) AND p.vigente),
         nullif(btrim(f.responsable_texto), ''), nullif(btrim(f.serial), ''),
         nullif(btrim(f.marca), ''), nullif(btrim(f.modelo), ''), nullif(btrim(f.nombre), ''),
         nullif(btrim(f.mac), ''), nullif(btrim(f.ip), ''), nullif(btrim(f.sistema), ''),
         nullif(btrim(f.almacenamiento), ''), nullif(btrim(f.procesador), ''),
         nullif(btrim(f.memoria), ''), nullif(btrim(f.ubicacion), ''), nullif(btrim(f.area), ''),
         nullif(f.otros, '{}'::JSONB),
         (SELECT d.id FROM directorias d WHERE d.id = f.directoria_id),
         -- La seccion solo si es de esa directoria
         (SELECT s.id FROM secciones s WHERE s.id = f.seccion_id AND s.directoria_id = f.directoria_id),
         nullif(btrim(f.usuario), ''),
         -- Un dato que la tabla equipos no aceptaria queda vacio, sin parar toda la carga
         CASE WHEN f.correo ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN lower(f.correo) END,
         nullif(upper(btrim(f.tipo)), ''),
         CASE WHEN f.propiedad IN ('INSTITUCIONAL', 'PERSONAL') THEN f.propiedad END,
         CASE WHEN f.conexion IN ('CABLE', 'WIFI', 'SIN RED') THEN f.conexion END,
         CASE WHEN f.directorio_activo IN ('AGREGADO', 'PENDIENTE') THEN f.directorio_activo END,
         CASE WHEN f.tag_ocs ~ '^[0-9]{10}$' THEN f.tag_ocs END
  FROM jsonb_to_recordset(p_filas) AS f(fila INT, codigo TEXT, responsable_cedula TEXT,
    responsable_texto TEXT, serial TEXT, marca TEXT, modelo TEXT, nombre TEXT, mac TEXT, ip TEXT,
    sistema TEXT, almacenamiento TEXT, procesador TEXT, memoria TEXT, ubicacion TEXT, area TEXT,
    otros JSONB, directoria_id INT, seccion_id INT, usuario TEXT, correo TEXT, tipo TEXT,
    propiedad TEXT, conexion TEXT, directorio_activo TEXT, tag_ocs TEXT);

  -- Que equipo ya existente es cada fila. Primero lo seguro: el codigo del bien, la serie y la MAC
  -- (la MAC no si la serie es otra: un adaptador de red pasa de una laptop a otra).
  UPDATE inventario_nuevo n
  SET equipo_id = coalesce(
    (SELECT e.id FROM equipos e WHERE e.codigo = n.codigo),
    (SELECT e.id FROM equipos e WHERE e.serial = n.serial ORDER BY e.id LIMIT 1),
    (SELECT e.id FROM equipos e
     WHERE mac_limpia(e.mac) = mac_limpia(n.mac)
       AND NOT coalesce(upper(e.serial) <> upper(n.serial), false)
     ORDER BY e.id LIMIT 1))
  WHERE n.carga_id = v_carga;

  -- Despues el nombre y, como ultimo recurso, la IP: solo dentro del mismo reparto, si nada dice que
  -- es otro equipo y si otra fila del archivo con su propia serie o MAC no es ya ese equipo
  v_dudosas := ARRAY(SELECT n.fila FROM inventario_nuevo n
                     WHERE n.carga_id = v_carga AND n.equipo_id IS NULL);
  UPDATE inventario_nuevo n
  SET equipo_id = coalesce(
    (SELECT e.id FROM equipos e
     WHERE upper(e.nombre) = upper(n.nombre) AND e.reparto_id = p_reparto
       AND NOT equipo_distinto(n, e)
       AND NOT ((n.serial IS NOT NULL OR n.mac IS NOT NULL) AND EXISTS (
         SELECT 1 FROM inventario_nuevo m WHERE m.carga_id = v_carga AND m.equipo_id = e.id))
     ORDER BY e.id LIMIT 1),
    (SELECT e.id FROM equipos e
     WHERE e.ip = n.ip AND e.reparto_id = p_reparto
       AND NOT equipo_distinto(n, e)
       AND NOT ((n.serial IS NOT NULL OR n.mac IS NOT NULL) AND EXISTS (
         SELECT 1 FROM inventario_nuevo m WHERE m.carga_id = v_carga AND m.equipo_id = e.id))
     ORDER BY e.id LIMIT 1))
  WHERE n.carga_id = v_carga AND n.equipo_id IS NULL;
  -- Dos PCs distintas con la misma IP o nombre: el equipo es la primera y la otra es nueva
  UPDATE inventario_nuevo n SET equipo_id = NULL
  WHERE n.carga_id = v_carga AND n.fila = ANY (v_dudosas) AND n.equipo_id IS NOT NULL
    AND EXISTS (SELECT 1 FROM inventario_nuevo m
                WHERE m.carga_id = v_carga AND m.equipo_id = n.equipo_id AND m.fila < n.fila
                  AND (m.serial <> n.serial OR mac_limpia(m.mac) <> mac_limpia(n.mac)));

  -- Si dos filas resultan ser el mismo equipo (una por codigo y otra por serie, por ejemplo), vale
  -- la primera y las otras cuentan como filas con error. Lo mismo con un codigo del bien repetido.
  DELETE FROM inventario_nuevo n
  WHERE n.carga_id = v_carga
    AND EXISTS (SELECT 1 FROM inventario_nuevo m
                WHERE m.carga_id = v_carga AND m.fila < n.fila
                  AND (m.equipo_id = n.equipo_id OR m.codigo = n.codigo));
  IF FOUND THEN
    UPDATE cargas_inventario
    SET filas_validas = (SELECT count(*) FROM inventario_nuevo WHERE carga_id = v_carga),
        filas_con_error = p_errores + jsonb_array_length(p_filas)
                          - (SELECT count(*) FROM inventario_nuevo WHERE carga_id = v_carga)
    WHERE id = v_carga;
  END IF;
  RETURN v_carga;
END;
$_$;


--
-- Name: proximo_informe_tecnico(smallint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.proximo_informe_tecnico(p_anio smallint) RETURNS integer
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT coalesce((SELECT ultimo FROM numeracion_informes WHERE anio = p_anio), 0) + 1
$$;


--
-- Name: quitar_solicitante(integer, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.quitar_solicitante(p_id integer, p_quien text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  UPDATE usuarios_solicitantes
  SET activo = false, quitada_en = now(), quitada_por = left(coalesce(p_quien, ''), 200)
  WHERE id = p_id AND quitada_en IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe esa cuenta o ya se quito de la lista.';
  END IF;
END
$$;


--
-- Name: recibe_equipos(date); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.recibe_equipos(p_fecha date DEFAULT NULL::date) RETURNS boolean
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$
  SELECT f <= make_date(extract(year FROM f)::int, 12, 31)
              - (SELECT valor::int FROM configuracion WHERE clave = 'dias_sin_recibir_fin_anio')
  FROM (SELECT coalesce(p_fecha, hoy_ecuador()) AS f) x
$$;


--
-- Name: recuperar_clave(text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.recuperar_clave(p_usuario text, p_codigo text, p_clave_nueva text) RETURNS text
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


--
-- Name: reemplazar_equipo(integer, integer, text, timestamp with time zone, timestamp with time zone, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.reemplazar_equipo(p_anterior integer, p_nuevo integer, p_cedula text, p_version_anterior timestamp with time zone, p_version_nuevo timestamp with time zone, p_motivo text, p_usuario text, p_pc text) RETURNS integer[]
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE v_a equipos%ROWTYPE; v_n equipos%ROWTYPE; v_mov_a INT; v_mov_n INT; v_lugar TEXT;
BEGIN
  IF p_anterior = p_nuevo OR length(btrim(coalesce(p_motivo,''))) NOT BETWEEN 1 AND 500 THEN
    RAISE EXCEPTION 'Elija dos equipos distintos y escriba el motivo del reemplazo.';
  END IF;
  PERFORM cedula FROM personal WHERE cedula = p_cedula AND vigente FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'La persona ya no consta vigente.'; END IF;
  PERFORM id FROM equipos WHERE id IN (p_anterior, p_nuevo) ORDER BY id FOR UPDATE;
  SELECT * INTO v_a FROM equipos WHERE id = p_anterior;
  SELECT * INTO v_n FROM equipos WHERE id = p_nuevo;
  IF v_a.id IS NULL OR v_n.id IS NULL OR v_a.actualizado_en IS DISTINCT FROM p_version_anterior
    OR v_n.actualizado_en IS DISTINCT FROM p_version_nuevo THEN
    RAISE EXCEPTION 'Los equipos cambiaron. Actualice la consulta antes de continuar.';
  END IF;
  IF v_a.estado <> 'ACTIVO' OR v_a.en_reparacion OR v_a.responsable_cedula IS DISTINCT FROM p_cedula THEN
    RAISE EXCEPTION 'El equipo anterior ya no está disponible a nombre de esa persona.';
  END IF;
  IF v_n.estado <> 'ACTIVO' OR v_n.en_reparacion OR situacion_equipo(v_n) NOT IN ('EN BODEGA','SIN CUSTODIO') THEN
    RAISE EXCEPTION 'El reemplazo debe estar en bodega o sin custodio. Primero registre su devolución.';
  END IF;
  SELECT concat_ws(' / ', r.nombre, coalesce(d.nombre,'Directoría sin asignar'),
    coalesce(s.nombre,'Sección sin asignar')) INTO v_lugar
    FROM repartos r LEFT JOIN directorias d ON d.id = v_a.directoria_id
    LEFT JOIN secciones s ON s.id = v_a.seccion_id WHERE r.id = v_a.reparto_id;
  v_mov_a := mover_equipo(p_anterior, 'A BODEGA', NULL,
    'Reemplazo por ' || v_n.codigo_tic || '. Retirado de ' || v_lugar || '. ' || p_motivo, p_usuario, p_pc);
  UPDATE equipos SET directoria_id = NULL, seccion_id = NULL WHERE id = p_anterior;
  v_mov_n := mover_equipo(p_nuevo, 'CAMBIO DE CUSTODIO', jsonb_build_object('cedula', p_cedula),
    'Reemplaza a ' || v_a.codigo_tic || '. Entregado en ' || v_lugar || '. ' || p_motivo, p_usuario, p_pc);
  -- La entrega se confirma en la ubicacion registrada del equipo retirado.
  UPDATE equipos SET reparto_id = v_a.reparto_id, directoria_id = v_a.directoria_id,
    seccion_id = v_a.seccion_id, actualizado_en = now() WHERE id = p_nuevo;
  INSERT INTO equipos_historial(equipo_id, nota, cambios, pc)
    SELECT p_anterior, 'Ubicación retirada al devolver a bodega. Reemplazo registrado por ' || p_usuario,
      cambios_entre(ficha_equipo(v_a), ficha_equipo(e)), p_pc FROM equipos e WHERE id = p_anterior;
  INSERT INTO equipos_historial(equipo_id, nota, cambios, pc)
    SELECT p_nuevo, 'Ubicación confirmada al entregar reemplazo. Registrado por ' || p_usuario,
      cambios_entre(ficha_equipo(v_n), ficha_equipo(e)), p_pc FROM equipos e WHERE id = p_nuevo;
  RETURN ARRAY[v_mov_a, v_mov_n];
END;
$$;


--
-- Name: registrar_actividad(text, text, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.registrar_actividad(p_rol text, p_usuario text, p_pc text, p_accion text, p_detalle text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  INSERT INTO actividad (rol, usuario, pc, accion, detalle)
  VALUES (p_rol, left(p_usuario, 150), left(p_pc, 100), left(p_accion, 120), left(p_detalle, 300));
  -- Conservacion de 12 meses: lo vencido se borra al anotar (con el indice por fecha es rapido)
  DELETE FROM actividad WHERE fecha < now() - INTERVAL '12 months';
END;
$$;


--
-- Name: registrar_actividad(text, text, text, text, text, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.registrar_actividad(p_rol text, p_usuario text, p_pc text, p_accion text, p_detalle text, p_nombre text, p_cedula text, p_ip text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  INSERT INTO actividad (rol, usuario, pc, accion, detalle, nombre, cedula, ip)
  VALUES (p_rol, left(p_usuario, 150), left(p_pc, 100), left(p_accion, 120), left(p_detalle, 300),
          left(nullif(btrim(p_nombre), ''), 150), left(nullif(btrim(p_cedula), ''), 30),
          left(nullif(btrim(p_ip), ''), 45));
  DELETE FROM actividad WHERE fecha < now() - INTERVAL '12 months';
END;
$$;


--
-- Name: registrar_clave_firma(text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.registrar_clave_firma(p_clave_publica text, p_firma text, p_usuario text) RETURNS integer
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  INSERT INTO claves_firma (clave_publica, firma, creada_por)
  VALUES (btrim(p_clave_publica), p_firma, coalesce(nullif(btrim(p_usuario), ''), 'SIN NOMBRE'))
  RETURNING id
$$;


--
-- Name: registrar_equipo(text, jsonb, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.registrar_equipo(p_cedula text, p_datos jsonb, p_pc text) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_persona personal%ROWTYPE;
  v_codigo  TEXT := nullif(upper(regexp_replace(btrim(p_datos ->> 'codigo'), '\s+', ' ', 'g')), '');
  v_reparto INT := (nullif(btrim(p_datos ->> 'reparto_id'), ''))::INT;
  v_id      INT;
BEGIN
  SELECT * INTO v_persona FROM personal WHERE cedula = btrim(p_cedula);
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Esa cédula no consta en el escalafón.';
  END IF;
  -- El reparto del equipo es el inventario al que pertenece (052). Si no se elige, el de la persona.
  v_reparto := coalesce(v_reparto, v_persona.reparto_id);
  IF NOT EXISTS (SELECT 1 FROM repartos WHERE id = v_reparto) THEN
    RAISE EXCEPTION 'No existe ese reparto.';
  END IF;
  IF v_codigo IS NOT NULL AND EXISTS (SELECT 1 FROM equipos WHERE codigo = v_codigo) THEN
    RAISE EXCEPTION 'El código del bien % ya es de otro equipo del inventario: elíjalo con "Otro equipo".', v_codigo;
  END IF;

  INSERT INTO equipos (codigo, reparto_id, directoria_id, seccion_id, responsable_cedula, serial,
                       nombre, tipo, propiedad, marca, modelo, procesador, memoria, almacenamiento,
                       sistema, ip, mac)
  VALUES (v_codigo, v_reparto, v_persona.directoria_id, v_persona.seccion_id,
          v_persona.cedula,
          nullif(upper(btrim(p_datos ->> 'serial')), ''),
          left(nullif(upper(btrim(p_datos ->> 'nombre')), ''), 120),
          left(nullif(upper(btrim(p_datos ->> 'tipo')), ''), 30),
          coalesce(nullif(upper(btrim(p_datos ->> 'propiedad')), ''), 'INSTITUCIONAL'),
          nullif(upper(btrim(p_datos ->> 'marca')), ''),
          left(nullif(btrim(p_datos ->> 'modelo'), ''), 120),
          left(nullif(btrim(p_datos ->> 'procesador'), ''), 120),
          left(nullif(btrim(p_datos ->> 'memoria'), ''), 60),
          left(nullif(btrim(p_datos ->> 'almacenamiento'), ''), 60),
          left(nullif(btrim(p_datos ->> 'sistema'), ''), 120),
          left(nullif(btrim(p_datos ->> 'ip'), ''), 45),
          left(nullif(upper(btrim(p_datos ->> 'mac')), ''), 30))
  RETURNING id INTO v_id;

  -- El movimiento deja tambien la nota del historial
  INSERT INTO equipos_movimientos (equipo_id, tipo, a_custodio, a_cedula, motivo, usuario, pc)
  VALUES (v_id, 'INGRESO', (SELECT custodio_equipo(e) FROM equipos e WHERE e.id = v_id),
          v_persona.cedula, 'Registrado desde Altas: no estaba en el inventario', 'ALTAS', p_pc);
  INSERT INTO equipos_historial (equipo_id, nota, pc)
  VALUES (v_id, 'Registrado desde Altas: no estaba en el inventario', p_pc);
  RETURN v_id;
END;
$$;


--
-- Name: registrar_ingreso(text, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.registrar_ingreso(p_rol text, p_usuario text, p_evento text, p_pc text) RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  INSERT INTO ingresos (rol, usuario, evento, pc)
  VALUES (p_rol, left(coalesce(nullif(btrim(p_usuario), ''), '(vacío)'), 150), p_evento,
          left(p_pc, 100));
$$;


--
-- Name: registrar_ingreso(text, text, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.registrar_ingreso(p_rol text, p_usuario text, p_evento text, p_pc text, p_ip text) RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  INSERT INTO ingresos (rol, usuario, evento, pc, ip)
  VALUES (p_rol, left(coalesce(nullif(btrim(p_usuario), ''), '(vacío)'), 150), p_evento,
          left(p_pc, 100), left(nullif(btrim(p_ip), ''), 45));
$$;


--
-- Name: registrar_pase(text, integer, date, text, text, jsonb, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.registrar_pase(p_cedula text, p_destino integer, p_fecha date, p_documento text, p_observacion text, p_equipos jsonb, p_usuario text, p_pc text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_p    personal%ROWTYPE;
  v_pase INT;
BEGIN
  SELECT * INTO v_p FROM personal WHERE cedula = p_cedula AND vigente FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La persona debe constar vigente en el escalafón.';
  END IF;
  IF p_fecha IS NULL THEN
    RAISE EXCEPTION 'Elija la fecha del pase.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM repartos WHERE id = p_destino) THEN
    RAISE EXCEPTION 'Elija el reparto de destino.';
  END IF;
  IF v_p.reparto_id = p_destino THEN
    RAISE EXCEPTION 'La persona ya está en ese reparto.';
  END IF;
  IF EXISTS (SELECT 1 FROM pases WHERE cedula = p_cedula AND estado = 'EN TRÁMITE') THEN
    RAISE EXCEPTION 'Esa persona ya tiene un pase en trámite.';
  END IF;
  INSERT INTO pases (cedula, persona, origen_id, destino_id, fecha, documento, observacion,
                     registrado_por, pc)
  SELECT p_cedula, g.nombre || ' ' || v_p.nombres, v_p.reparto_id, p_destino, p_fecha,
         nullif(btrim(p_documento), ''), nullif(btrim(p_observacion), ''),
         coalesce(nullif(btrim(p_usuario), ''), 'SIN NOMBRE'), p_pc
  FROM grados g WHERE g.id = v_p.grado_id
  RETURNING id INTO v_pase;
  RETURN jsonb_build_object('pase', v_pase,
    'movimientos', to_jsonb(entregar_equipos_pase(v_pase, p_equipos, p_usuario, p_pc)));
END;
$$;


--
-- Name: registrar_presencia(text, text, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.registrar_presencia(p_id text, p_nombre text, p_usuario text, p_rol text, p_version text) RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  INSERT INTO presencia_clientes (cliente_id, nombre, ip, usuario, rol, version)
  VALUES (p_id, left(p_nombre, 100), inet_client_addr(), left(p_usuario, 150), p_rol, left(p_version, 30))
  ON CONFLICT (cliente_id) DO UPDATE SET nombre = EXCLUDED.nombre, ip = EXCLUDED.ip,
    usuario = EXCLUDED.usuario, rol = EXCLUDED.rol, version = EXCLUDED.version,
    ultimo_contacto = clock_timestamp();
$$;


--
-- Name: registrar_ticket(integer, text, text, text, text, boolean, text, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.registrar_ticket(p_numero integer, p_cedula text, p_telefono text, p_descripcion text, p_pc text, p_equipo_en_tics boolean DEFAULT false, p_entregado_por text DEFAULT NULL::text, p_modelo text DEFAULT NULL::text, p_equipo_codigo text DEFAULT NULL::text, p_entregado_cedula text DEFAULT NULL::text, OUT numero integer, OUT creado timestamp with time zone) RETURNS record
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_codigo TEXT := nullif(upper(regexp_replace(btrim(p_equipo_codigo), '\s+', ' ', 'g')), '');
BEGIN
  IF p_equipo_en_tics AND nullif(btrim(p_entregado_por), '') IS NULL THEN
    RAISE EXCEPTION 'Escriba quién deja el equipo.';
  END IF;
  IF p_equipo_en_tics AND nullif(btrim(p_modelo), '') IS NULL THEN
    RAISE EXCEPTION 'Escriba el modelo del equipo.';
  END IF;
  IF length(v_codigo) > 30 THEN
    RAISE EXCEPTION 'El código del equipo tiene más de 30 caracteres.';
  END IF;

  UPDATE ticket_reservas SET usado = true WHERE ticket_reservas.numero = p_numero AND NOT usado;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El número de ticket % no está reservado o ya se usó.', p_numero;
  END IF;

  INSERT INTO tickets (id, cedula, telefono, descripcion, pc_registro, equipo_recibido_en,
                       equipo_entregado_por, equipo_marca_modelo, equipo_codigo,
                       equipo_entregado_cedula)
  OVERRIDING SYSTEM VALUE
  VALUES (p_numero, p_cedula, p_telefono, p_descripcion, p_pc,
          CASE WHEN p_equipo_en_tics THEN now() END,
          CASE WHEN p_equipo_en_tics THEN upper(btrim(p_entregado_por)) END,
          CASE WHEN p_equipo_en_tics THEN btrim(p_modelo) END,
          v_codigo,
          CASE WHEN p_equipo_en_tics THEN nullif(btrim(p_entregado_cedula), '') END)
  RETURNING id, creado_en INTO numero, creado;
END;
$$;


--
-- Name: registrar_ticket(integer, text, text, text, text, boolean, text, text, text, text, smallint, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.registrar_ticket(p_numero integer, p_cedula text, p_telefono text, p_descripcion text, p_pc text, p_equipo_en_tics boolean, p_entregado_por text, p_modelo text, p_equipo_codigo text, p_entregado_cedula text, p_prioridad smallint, p_caso_prioritario boolean, OUT numero integer, OUT creado timestamp with time zone) RETURNS record
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_codigo TEXT := nullif(upper(regexp_replace(btrim(p_equipo_codigo), '\s+', ' ', 'g')), '');
BEGIN
  IF p_equipo_en_tics AND nullif(btrim(p_entregado_por), '') IS NULL THEN
    RAISE EXCEPTION 'Escriba quién deja el equipo.';
  END IF;
  IF p_equipo_en_tics AND nullif(btrim(p_modelo), '') IS NULL THEN
    RAISE EXCEPTION 'Escriba el modelo del equipo.';
  END IF;
  IF length(v_codigo) > 30 THEN
    RAISE EXCEPTION 'El código del equipo tiene más de 30 caracteres.';
  END IF;
  IF p_prioridad IS NOT NULL AND p_prioridad NOT BETWEEN 1 AND 4 THEN
    RAISE EXCEPTION 'La prioridad no es válida.';
  END IF;

  UPDATE ticket_reservas SET usado = true WHERE ticket_reservas.numero = p_numero AND NOT usado;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El número de ticket % no está reservado o ya se usó.', p_numero;
  END IF;

  INSERT INTO tickets (id, cedula, telefono, descripcion, pc_registro, equipo_recibido_en,
                       equipo_entregado_por, equipo_marca_modelo, equipo_codigo,
                       equipo_entregado_cedula, prioridad, caso_prioritario)
  OVERRIDING SYSTEM VALUE
  VALUES (p_numero, p_cedula, p_telefono, p_descripcion, p_pc,
          CASE WHEN p_equipo_en_tics THEN now() END,
          CASE WHEN p_equipo_en_tics THEN upper(btrim(p_entregado_por)) END,
          CASE WHEN p_equipo_en_tics THEN btrim(p_modelo) END,
          v_codigo,
          CASE WHEN p_equipo_en_tics THEN nullif(btrim(p_entregado_cedula), '') END,
          p_prioridad,
          coalesce(p_caso_prioritario, false))
  RETURNING id, creado_en INTO numero, creado;
END;
$$;


--
-- Name: renombrar_directoria(integer, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.renombrar_directoria(p_id integer, p_nombre text, p_admin text, p_pc text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_antes TEXT;
  v_nuevo TEXT := validar_abreviado(p_nombre, 'directoría');
BEGIN
  SELECT nombre INTO v_antes FROM directorias WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La directoría ya no existe.';
  END IF;
  IF v_nuevo = v_antes THEN
    RETURN;
  END IF;
  IF EXISTS (SELECT 1 FROM directorias WHERE nombre = v_nuevo) THEN
    RAISE EXCEPTION 'Ya existe la directoría %: use "Unir" para juntarlas.', v_nuevo;
  END IF;
  UPDATE directorias SET nombre = v_nuevo WHERE id = p_id;
  INSERT INTO catalogo_historial (que, accion, antes, despues, admin, pc)
  VALUES ('directoria', 'renombrar', v_antes, v_nuevo, p_admin, p_pc);
END;
$$;


--
-- Name: renombrar_seccion(integer, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.renombrar_seccion(p_id integer, p_nombre text, p_admin text, p_pc text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_antes TEXT;
  v_dir   INT;
  v_nuevo TEXT := validar_abreviado(p_nombre, 'sección');
BEGIN
  SELECT nombre, directoria_id INTO v_antes, v_dir FROM secciones WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La sección ya no existe.';
  END IF;
  IF v_nuevo = v_antes THEN
    RETURN;
  END IF;
  IF EXISTS (SELECT 1 FROM secciones WHERE directoria_id = v_dir AND nombre = v_nuevo) THEN
    RAISE EXCEPTION 'Ya existe la sección % en esa directoría: use "Unir" para juntarlas.', v_nuevo;
  END IF;
  UPDATE secciones SET nombre = v_nuevo WHERE id = p_id;
  INSERT INTO catalogo_historial (que, accion, antes, despues, admin, pc)
  VALUES ('seccion', 'renombrar', v_antes, v_nuevo, p_admin, p_pc);
END;
$$;


--
-- Name: renombrar_subseccion(integer, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.renombrar_subseccion(p_id integer, p_nombre text, p_admin text, p_pc text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_antes TEXT;
  v_sec   INT;
  v_nuevo TEXT := validar_abreviado(p_nombre, 'subsección');
BEGIN
  SELECT nombre, seccion_id INTO v_antes, v_sec FROM subsecciones WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La subsección ya no existe.';
  END IF;
  IF v_nuevo = v_antes THEN
    RETURN;
  END IF;
  IF EXISTS (SELECT 1 FROM subsecciones WHERE seccion_id = v_sec AND nombre = v_nuevo) THEN
    RAISE EXCEPTION 'Ya existe la subsección % en esa sección: use "Unir" para juntarlas.', v_nuevo;
  END IF;
  UPDATE subsecciones SET nombre = v_nuevo WHERE id = p_id;
  INSERT INTO catalogo_historial (que, accion, antes, despues, admin, pc)
  VALUES ('subseccion', 'renombrar', v_antes, v_nuevo, p_admin, p_pc);
END;
$$;


--
-- Name: reparto_de_trabajo(text, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.reparto_de_trabajo(p_rol text, p_id integer) RETURNS TABLE(id integer, sigla text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT r.id, r.nombre::text
  FROM repartos r
  WHERE r.id = CASE p_rol
    WHEN 'tecnico' THEN (SELECT coalesce(t.reparto_id, p.reparto_id)
                         FROM tecnicos t LEFT JOIN personal p ON p.cedula = t.cedula
                         WHERE t.id = p_id)
    WHEN 'admin' THEN (SELECT a.reparto_id FROM administradores a WHERE a.id = p_id)
  END
$$;


--
-- Name: repartos_de_trabajo(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.repartos_de_trabajo() RETURNS TABLE(rol text, id integer, reparto_id integer, sigla text, del_escalafon boolean)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT 'tecnico', t.id, coalesce(t.reparto_id, p.reparto_id), r.nombre::text,
         t.reparto_id IS NULL AND p.reparto_id IS NOT NULL
  FROM tecnicos t
  LEFT JOIN personal p ON p.cedula = t.cedula
  LEFT JOIN repartos r ON r.id = coalesce(t.reparto_id, p.reparto_id)
  UNION ALL
  SELECT 'admin', a.id, a.reparto_id, r.nombre::text, false
  FROM administradores a
  LEFT JOIN repartos r ON r.id = a.reparto_id
$$;


--
-- Name: reservar_numero_ticket(text, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.reservar_numero_ticket(p_pc text, p_reparto integer) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_id   INT := nextval(pg_get_serial_sequence('tickets', 'id'));
  v_anio SMALLINT := extract(year FROM hoy_ecuador());
BEGIN
  IF NOT EXISTS (SELECT 1 FROM repartos WHERE id = p_reparto) THEN
    RAISE EXCEPTION 'Elija el reparto del ticket.';
  END IF;
  INSERT INTO ticket_reservas (numero, pc, anio, numero_anual, reparto_id)
  VALUES (v_id, coalesce(nullif(btrim(p_pc), ''), 'SIN NOMBRE'), v_anio,
          siguiente_numero_anual(p_reparto, v_anio), p_reparto);
  RETURN v_id;
END;
$$;


--
-- Name: reservar_ticket_del_anio(text, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.reservar_ticket_del_anio(p_pc text, p_reparto integer, OUT id integer, OUT anio smallint, OUT numero integer, OUT sigla text) RETURNS record
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_reserva INT := reservar_numero_ticket(p_pc, p_reparto);
BEGIN
  id := v_reserva;
  SELECT r.anio, r.numero_anual, rp.nombre INTO anio, numero, sigla
  FROM ticket_reservas r JOIN repartos rp ON rp.id = r.reparto_id WHERE r.numero = v_reserva;
END;
$$;


--
-- Name: restablecer_clave_administrador(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.restablecer_clave_administrador(p_id integer) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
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


--
-- Name: restablecer_clave_tecnico(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.restablecer_clave_tecnico(p_id integer) RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  UPDATE tecnicos SET clave_cifrada = NULL, intentos_fallidos = 0, bloqueado_hasta = NULL
  WHERE id = p_id
$$;


--
-- Name: revisar_clave_segura(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.revisar_clave_segura(p_clave text, p_anterior text DEFAULT NULL::text) RETURNS void
    LANGUAGE plpgsql
    SET search_path TO 'public'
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


--
-- Name: revisar_deshacer_carga(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.revisar_deshacer_carga(p_carga integer) RETURNS TABLE(equipo_id integer, equipo text, accion text, motivo text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT d.equipo_id,
         concat_ws(' · ', d.despues ->> 'codigo_tic',
                   coalesce(d.despues ->> 'nombre', d.despues ->> 'serial', d.despues ->> 'codigo')),
         CASE WHEN m.motivo IS NOT NULL THEN 'CONSERVAR' WHEN d.nuevo THEN 'QUITAR' ELSE 'DEVOLVER' END,
         m.motivo
  FROM cargas_inventario_detalle d
  JOIN cargas_inventario c ON c.id = d.carga_id
  LEFT JOIN equipos e ON e.id = d.equipo_id
  CROSS JOIN LATERAL (SELECT CASE
    WHEN e.id IS NULL THEN 'ya no está en el inventario'
    WHEN EXISTS (SELECT 1 FROM tickets t
                 WHERE (t.equipo_codigo = e.codigo_tic AND (d.nuevo OR t.creado_en >= c.aplicada_en))
                    OR (t.equipo_codigo = e.codigo AND t.creado_en >= c.aplicada_en))
      THEN 'ya tiene un ticket'
    WHEN foto_equipo(e) IS DISTINCT FROM d.despues THEN 'cambió después de la carga'
  END AS motivo) m
  WHERE d.carga_id = p_carga
$$;


--
-- Name: revisar_queda_maestro(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.revisar_queda_maestro() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM administradores WHERE maestro AND activo) THEN
    RAISE EXCEPTION 'Tiene que quedar al menos un administrador maestro activo.';
  END IF;
  RETURN NULL;
END;
$$;


--
-- Name: siguiente_numero_anual(integer, smallint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.siguiente_numero_anual(p_reparto integer, p_anio smallint) RETURNS integer
    LANGUAGE sql
    SET search_path TO 'public'
    AS $$
  INSERT INTO numeracion_anual (reparto_id, anio, ultimo) VALUES (p_reparto, p_anio, 1)
  ON CONFLICT (reparto_id, anio) DO UPDATE SET ultimo = numeracion_anual.ultimo + 1
  RETURNING ultimo
$$;


--
-- Name: situacion_equipo(public.equipos); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.situacion_equipo(e public.equipos) RETURNS text
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$
  SELECT CASE
    WHEN e.estado = 'BAJA' THEN 'BAJA'
    WHEN e.en_reparacion THEN 'EN REPARACIÓN'
    WHEN e.ubicacion_id = (SELECT id FROM ubicaciones WHERE nombre = 'BODEGA TICS') THEN 'EN BODEGA'
    WHEN e.responsable_cedula IS NOT NULL OR e.responsable_texto IS NOT NULL
      OR e.ubicacion_id IS NOT NULL THEN 'CON RESPONSABLE'
    ELSE 'SIN CUSTODIO'
  END
$$;


--
-- Name: tag_de_equipo(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.tag_de_equipo(p_tag text) RETURNS text
    LANGUAGE plpgsql IMMUTABLE
    AS $_$
DECLARE
  v TEXT := nullif(regexp_replace(coalesce(p_tag, ''), '\s', '', 'g'), '');
BEGIN
  -- Excel y algunos programas le quitan el cero de adelante a la cedula
  IF v ~ '^[0-9]{9}$' THEN
    v := '0' || v;
  END IF;
  IF v IS NOT NULL AND v !~ '^[0-9]{10}$' THEN
    RAISE EXCEPTION 'El TAG % no es una cédula: deben ser 10 cifras.', v;
  END IF;
  RETURN v;
END;
$_$;


--
-- Name: tecnicos_eliminados(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.tecnicos_eliminados() RETURNS TABLE(id integer, nombres text, eliminado_en timestamp with time zone, eliminado_por text, motivo text, tickets integer)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT t.id, t.nombres::text, t.eliminado_en, t.eliminado_por::text, t.eliminado_motivo::text,
         (SELECT count(*)::int FROM tickets k WHERE k.tecnico_id = t.id)
  FROM tecnicos t
  WHERE t.eliminado_en IS NOT NULL
  ORDER BY t.eliminado_en DESC
$$;


--
-- Name: terminar_version(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.terminar_version(p_id integer) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v versiones_app%ROWTYPE;
  v_partes INT;
  v_bytes BIGINT;
BEGIN
  SELECT * INTO v FROM versiones_app WHERE id = p_id AND NOT lista FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Esa versión no se está subiendo.';
  END IF;
  SELECT count(*), coalesce(sum(length(datos)), 0) INTO v_partes, v_bytes
  FROM versiones_app_partes WHERE version_id = p_id;
  IF v_partes <> v.partes OR v_bytes <> v.tamano THEN
    RAISE EXCEPTION 'La subida quedó incompleta (% de % partes). Vuelva a publicar.', v_partes, v.partes;
  END IF;
  UPDATE versiones_app SET lista = true, subida_en = clock_timestamp() WHERE id = p_id;
  DELETE FROM versiones_app
  WHERE id NOT IN (SELECT id FROM versiones_app WHERE lista ORDER BY subida_en DESC, id DESC LIMIT 2);
END;
$$;


--
-- Name: tickets_antes(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.tickets_antes() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
DECLARE
  -- Reabrir o reactivar con el equipo en TICs: el plazo empieza de nuevo desde ahora
  v_recibir_de_nuevo BOOLEAN := false;
  v_cierre TEXT := nullif(current_setting('helpdesk.cierre_anio', true), '');
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Todo ticket nace PENDIENTE, con fecha del servidor
    NEW.estado_id := 1;
    NEW.tecnico_id := NULL;
    NEW.falla_encontrada := NULL;
    NEW.solucion := NULL;
    NEW.motivo_espera := NULL;
    NEW.motivo_anulacion := NULL;
    NEW.motivo_reactivacion := NULL;
    NEW.en_espera_desde := NULL;
    NEW.archivado_en := NULL;
    NEW.equipo_devuelto_en := NULL;
    NEW.equipo_retirado_por := NULL;
    NEW.cierre_anio := NULL;
    NEW.equipo_recibido_en := CASE WHEN NEW.equipo_recibido_en IS NOT NULL THEN now() END;
    NEW.creado_en := now();
    NEW.actualizado_en := now();
    RETURN NEW;
  END IF;

  -- Datos que no se corrigen nunca
  IF NEW.id <> OLD.id OR NEW.cedula <> OLD.cedula OR NEW.pc_registro <> OLD.pc_registro
     OR NEW.creado_en <> OLD.creado_en THEN
    RAISE EXCEPTION 'No se puede cambiar el número, la cédula, la PC ni la fecha de registro del ticket.';
  END IF;
  -- El ano del cierre solo lo pone cerrar_anio()
  IF v_cierre IS NULL THEN
    NEW.cierre_anio := OLD.cierre_anio;
  END IF;

  IF NEW.estado_id <> OLD.estado_id THEN
    IF NOT EXISTS (SELECT 1 FROM transiciones WHERE desde = OLD.estado_id AND hacia = NEW.estado_id) THEN
      RAISE EXCEPTION 'No se puede pasar de % a %.',
        (SELECT nombre FROM estados WHERE id = OLD.estado_id),
        (SELECT nombre FROM estados WHERE id = NEW.estado_id);
    END IF;

    -- Un ano cerrado no se reabre (031): hay que generar un ticket nuevo
    IF NEW.estado_id = 2 AND OLD.estado_id IN (4, 5) AND EXISTS (
         SELECT 1 FROM cierres_anio
         WHERE anio = extract(year FROM OLD.creado_en AT TIME ZONE 'America/Guayaquil')) THEN
      RAISE EXCEPTION 'El año % ya se cerró: este ticket no se puede reabrir. Genere un ticket nuevo.',
        extract(year FROM OLD.creado_en AT TIME ZONE 'America/Guayaquil');
    END IF;

    IF NEW.estado_id = 3 THEN
      NEW.en_espera_desde := now();
    ELSIF NEW.estado_id = 5 AND OLD.equipo_recibido_en IS NOT NULL THEN
      -- Se soluciona con el equipo en TICs: se entrega en ese momento (013)
      IF nullif(btrim(NEW.equipo_retirado_por), '') IS NULL THEN
        RAISE EXCEPTION 'Anote quién se lleva el equipo.';
      END IF;
      NEW.equipo_devuelto_en := now();
    ELSIF NEW.estado_id = 4 AND OLD.estado_id = 3 THEN
      -- EN ESPERA (029): se archiva al cumplir los dias esperando el repuesto, haya o no equipo.
      -- La fecha es la del vencimiento real
      IF fin_espera_repuesto(OLD.en_espera_desde) > now() THEN
        RAISE EXCEPTION 'El ticket todavía no cumple % días en espera.', dias_repuesto();
      END IF;
      NEW.archivado_en := fin_espera_repuesto(OLD.en_espera_desde);
    ELSIF NEW.estado_id = 4 THEN
      -- Solo se archiva si el equipo esta en TICs y vencio el plazo; la fecha es la del vencimiento real
      IF OLD.equipo_recibido_en IS NULL THEN
        RAISE EXCEPTION 'Solo se archiva un ticket con el equipo en TICs.';
      END IF;
      IF OLD.equipo_recibido_en + make_interval(days => dias_espera()) > now() THEN
        RAISE EXCEPTION 'El equipo todavía no cumple % días en TICs.', dias_espera();
      END IF;
      NEW.archivado_en := OLD.equipo_recibido_en + make_interval(days => dias_espera());
    ELSIF NEW.estado_id = 7 AND v_cierre IS NOT NULL THEN
      -- Cierre de ano (031): desde cualquier estado abierto; el equipo puede seguir en TICs
      NEW.cierre_anio := v_cierre::SMALLINT;
    ELSIF NEW.estado_id = 7 THEN
      -- NO SOLUCIONADO (029): un archivado que cumplio los meses sin solucion, con el equipo fuera
      -- de TICs (si lo dejaron)
      IF OLD.estado_id <> 4 THEN
        RAISE EXCEPTION 'Solo un ticket archivado pasa a NO SOLUCIONADO (o todos al cerrar el año).';
      END IF;
      IF OLD.equipo_recibido_en IS NOT NULL AND OLD.equipo_devuelto_en IS NULL THEN
        RAISE EXCEPTION 'Primero hay que devolver el equipo.';
      END IF;
      IF fin_archivado(OLD.archivado_en) > now() THEN
        RAISE EXCEPTION 'Todavía no se cumplen los % meses archivado.', meses_archivado();
      END IF;
    ELSIF NEW.estado_id = 2 AND OLD.estado_id IN (3, 4, 5) THEN
      NEW.en_espera_desde := NULL;
      -- Llego el repuesto (029): si el equipo se devolvio mientras esperaba, la persona lo trae de
      -- nuevo y el plazo de los dias en TICs empieza otra vez
      IF OLD.estado_id = 3 AND OLD.equipo_devuelto_en IS NOT NULL THEN
        IF nullif(btrim(NEW.equipo_entregado_por), '') IS NULL
           OR nullif(btrim(NEW.equipo_marca_modelo), '') IS NULL THEN
          RAISE EXCEPTION 'El equipo ya salió de TICs: la persona debe traerlo de nuevo. Indique quién trae el equipo y el modelo.';
        END IF;
        NEW.equipo_entregado_por := upper(btrim(NEW.equipo_entregado_por));
        NEW.equipo_marca_modelo := btrim(NEW.equipo_marca_modelo);
        NEW.equipo_devuelto_en := NULL;
        NEW.motivo_devolucion := NULL;
        NEW.equipo_retirado_por := NULL;
        v_recibir_de_nuevo := true;
      END IF;
      IF OLD.estado_id IN (4, 5) THEN
        -- Reabrir un archivado o reactivar un solucionado
        IF OLD.estado_id = 5 AND nullif(btrim(NEW.motivo_reactivacion), '') IS NULL THEN
          RAISE EXCEPTION 'Escriba por qué se reactiva el ticket.';
        END IF;
        NEW.motivo_reactivacion := nullif(btrim(NEW.motivo_reactivacion), '');
        NEW.archivado_en := NULL;
        IF OLD.estado_id = 5 THEN
          -- Se vuelven a escribir al solucionar de nuevo; los anteriores quedan en el historial
          NEW.categoria_id := NULL;
          NEW.falla_encontrada := NULL;
          NEW.solucion := NULL;
        END IF;
        IF OLD.equipo_recibido_en IS NOT NULL THEN
          IF OLD.equipo_devuelto_en IS NOT NULL THEN
            -- El equipo ya salio de TICs: la persona lo trae de nuevo
            IF nullif(btrim(NEW.equipo_entregado_por), '') IS NULL
               OR nullif(btrim(NEW.equipo_marca_modelo), '') IS NULL THEN
              RAISE EXCEPTION 'El equipo ya salió de TICs: para reactivar, la persona debe traerlo de nuevo. Indique quién trae el equipo y el modelo.';
            END IF;
            NEW.equipo_entregado_por := upper(btrim(NEW.equipo_entregado_por));
            NEW.equipo_marca_modelo := btrim(NEW.equipo_marca_modelo);
            NEW.equipo_devuelto_en := NULL;
            NEW.motivo_devolucion := NULL;
            NEW.equipo_retirado_por := NULL;
          END IF;
          -- En los dos casos el equipo esta en TICs y el plazo empieza de nuevo
          v_recibir_de_nuevo := true;
        END IF;
      END IF;
    END IF;
  ELSE
    IF (SELECT final FROM estados WHERE id = OLD.estado_id) THEN
      IF OLD.estado_id = 5
         AND (to_jsonb(NEW) - 'solucion' - 'categoria_id' - 'actualizado_en')
           = (to_jsonb(OLD) - 'solucion' - 'categoria_id' - 'actualizado_en') THEN
        -- De un SOLUCIONADO solo se corrigen el trabajo realizado y la categoria (Modificacion, 038)
        IF nullif(btrim(NEW.solucion), '') IS NULL THEN
          RAISE EXCEPTION 'El trabajo realizado no puede quedar vacío.';
        END IF;
        NEW.solucion := btrim(NEW.solucion);
        IF NEW.categoria_id IS DISTINCT FROM OLD.categoria_id
           AND NOT EXISTS (SELECT 1 FROM categorias WHERE id = NEW.categoria_id AND activa) THEN
          RAISE EXCEPTION 'Elija una de las categorías vigentes.';
        END IF;
      ELSIF OLD.estado_id = 7 AND OLD.equipo_recibido_en IS NOT NULL
            AND OLD.equipo_devuelto_en IS NULL AND NEW.equipo_devuelto_en IS NOT NULL
            AND (to_jsonb(NEW) - 'equipo_devuelto_en' - 'motivo_devolucion' - 'equipo_retirado_por'
                 - 'equipo_retirado_cedula' - 'actualizado_en')
              = (to_jsonb(OLD) - 'equipo_devuelto_en' - 'motivo_devolucion' - 'equipo_retirado_por'
                 - 'equipo_retirado_cedula' - 'actualizado_en') THEN
        -- Cerrado por fin de ano con el equipo en TICs (031): todavia se marca "Equipo devuelto"
        NULL;
      ELSE
        RAISE EXCEPTION 'El ticket ya está cerrado (%): no se puede modificar.',
          (SELECT nombre FROM estados WHERE id = OLD.estado_id);
      END IF;
    ELSIF NEW.categoria_id IS DISTINCT FROM OLD.categoria_id AND NEW.categoria_id IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM categorias WHERE id = NEW.categoria_id AND activa) THEN
      -- A un ticket abierto se le pone o cambia la categoria en Modificacion (038): solo las vigentes
      RAISE EXCEPTION 'Elija una de las categorías vigentes.';
    END IF;
    NEW.en_espera_desde := OLD.en_espera_desde;
    NEW.archivado_en := OLD.archivado_en;
  END IF;

  -- Las fechas del equipo las pone la base, nunca la PC
  IF v_recibir_de_nuevo THEN
    NEW.equipo_recibido_en := now();
  ELSIF OLD.equipo_recibido_en IS NULL AND NEW.equipo_recibido_en IS NOT NULL THEN
    NEW.equipo_recibido_en := now();
  ELSIF OLD.equipo_recibido_en IS NOT NULL AND NEW.equipo_recibido_en IS NOT NULL THEN
    NEW.equipo_recibido_en := OLD.equipo_recibido_en;
  END IF;
  IF OLD.equipo_devuelto_en IS NULL AND NEW.equipo_devuelto_en IS NOT NULL THEN
    NEW.equipo_devuelto_en := now();
  ELSIF OLD.equipo_devuelto_en IS NOT NULL AND NEW.equipo_devuelto_en IS NOT NULL THEN
    NEW.equipo_devuelto_en := OLD.equipo_devuelto_en;
  END IF;
  -- Quien se lleva el equipo: en mayusculas y sin espacios de mas
  NEW.equipo_retirado_por := upper(nullif(btrim(NEW.equipo_retirado_por), ''));

  NEW.actualizado_en := now();
  RETURN NEW;
END;
$$;


--
-- Name: tickets_cedulas_equipo(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.tickets_cedulas_equipo() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
BEGIN
  NEW.equipo_entregado_cedula := nullif(btrim(NEW.equipo_entregado_cedula), '');
  NEW.equipo_retirado_cedula := nullif(btrim(NEW.equipo_retirado_cedula), '');
  IF TG_OP = 'UPDATE' THEN
    IF NEW.equipo_entregado_por IS DISTINCT FROM OLD.equipo_entregado_por
       AND NEW.equipo_entregado_cedula IS NOT DISTINCT FROM OLD.equipo_entregado_cedula THEN
      NEW.equipo_entregado_cedula := NULL;
    END IF;
    IF NEW.equipo_retirado_por IS DISTINCT FROM OLD.equipo_retirado_por
       AND NEW.equipo_retirado_cedula IS NOT DISTINCT FROM OLD.equipo_retirado_cedula THEN
      NEW.equipo_retirado_cedula := NULL;
    END IF;
  END IF;
  IF NEW.equipo_entregado_por IS NULL THEN
    NEW.equipo_entregado_cedula := NULL;
  END IF;
  IF NEW.equipo_retirado_por IS NULL THEN
    NEW.equipo_retirado_cedula := NULL;
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: tickets_despues(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.tickets_despues() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $_$
DECLARE
  -- La app indica su PC con: SET LOCAL helpdesk.pc = '...'
  v_pc     TEXT := coalesce(nullif(current_setting('helpdesk.pc', true), ''), NEW.pc_registro);
  v_nota   TEXT;
  v_fecha  TIMESTAMPTZ := now();
  v_cambios JSONB;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO ticket_historial (ticket_id, estado_anterior, estado_nuevo, nota, pc)
    VALUES (NEW.id, NULL, NEW.estado_id,
            CASE WHEN NEW.equipo_recibido_en IS NOT NULL
                 THEN 'Alta del ticket con el equipo en TICs' ELSE 'Alta del ticket' END
            || CASE WHEN NEW.caso_prioritario THEN ' · Caso prioritario' ELSE '' END,
            NEW.pc_registro);

    -- Si el escalafon no tiene un telefono valido, se guarda el que dio la persona
    UPDATE personal SET telefono = NEW.telefono
    WHERE cedula = NEW.cedula
      AND (telefono IS NULL OR telefono !~ '^(09[0-9]{8}|0[2-7][0-9]{7})$');
  ELSIF NEW.estado_id <> OLD.estado_id THEN
    v_nota := CASE NEW.estado_id
      WHEN 2 THEN CASE
        WHEN OLD.estado_id = 3 AND OLD.equipo_devuelto_en IS NOT NULL
          THEN 'Llegó el repuesto: ' || NEW.equipo_entregado_por || ' trajo de nuevo el equipo, el plazo empieza de nuevo'
        WHEN OLD.estado_id NOT IN (4, 5) THEN 'Tomado por el técnico'
        -- "Reabierto: <motivo> · <equipo>" o "Reactivado: <motivo> · <equipo>"
        ELSE CASE WHEN OLD.estado_id = 5 THEN 'Reactivado: ' ELSE 'Reabierto: ' END
          || concat_ws(' · ',
               NEW.motivo_reactivacion,
               CASE
                 WHEN OLD.equipo_recibido_en IS NULL THEN NULL
                 WHEN OLD.equipo_devuelto_en IS NULL
                   THEN 'el equipo seguía en TICs, el plazo empieza de nuevo'
                 ELSE NEW.equipo_entregado_por || ' trajo de nuevo el equipo, el plazo empieza de nuevo'
               END)
      END
      WHEN 3 THEN NEW.motivo_espera
      WHEN 4 THEN CASE WHEN OLD.estado_id = 3
        THEN 'Archivado automáticamente: pasaron ' || dias_repuesto() || ' días en espera sin el repuesto'
        ELSE 'Archivado automáticamente: se cumplió el plazo con el equipo en TICs' END
      WHEN 5 THEN NEW.solucion
                  || coalesce(' · Equipo entregado a ' || NEW.equipo_retirado_por, '')
      WHEN 6 THEN NEW.motivo_anulacion
      WHEN 7 THEN CASE WHEN NEW.cierre_anio IS NOT NULL
        THEN 'Cerrado por fin del año ' || NEW.cierre_anio
             || ': no se solucionó hasta el 31 de diciembre. Si el problema sigue, debe generar un ticket nuevo'
             || CASE WHEN NEW.equipo_recibido_en IS NOT NULL AND NEW.equipo_devuelto_en IS NULL
                     THEN ' · El equipo sigue en TICs: hay que devolverlo' ELSE '' END
        ELSE 'Cerrado automáticamente como NO SOLUCIONADO: pasaron ' || meses_archivado()
             || ' meses archivado sin solución' END
    END;
    IF NEW.estado_id = 4 THEN
      v_fecha := NEW.archivado_en;
    ELSIF NEW.estado_id = 7 AND NEW.cierre_anio IS NOT NULL THEN
      -- El ultimo momento del ano que se cerro
      v_fecha := make_timestamptz(NEW.cierre_anio, 12, 31, 23, 59, 59, 'America/Guayaquil');
    ELSIF NEW.estado_id = 7 THEN
      -- La fecha real del cierre: al cumplir los meses, o al devolver el equipo si fue despues
      v_fecha := greatest(fin_archivado(NEW.archivado_en), NEW.equipo_devuelto_en);
    END IF;
    INSERT INTO ticket_historial (ticket_id, fecha, estado_anterior, estado_nuevo, tecnico_id, nota, pc)
    VALUES (NEW.id, v_fecha, OLD.estado_id, NEW.estado_id, NEW.tecnico_id, v_nota, v_pc);
  ELSE
    -- Correccion de datos (Modificacion) o equipo recibido/devuelto: se guarda que cambio
    SELECT jsonb_object_agg(n.key, jsonb_build_object('antes', o.value, 'despues', n.value))
    INTO v_cambios
    FROM jsonb_each(to_jsonb(NEW)) n
    JOIN jsonb_each(to_jsonb(OLD)) o USING (key)
    WHERE n.value IS DISTINCT FROM o.value AND n.key <> 'actualizado_en';
    IF v_cambios IS NOT NULL THEN
      INSERT INTO ticket_historial (ticket_id, estado_anterior, estado_nuevo, tecnico_id, nota, cambios, pc)
      VALUES (NEW.id, OLD.estado_id, NEW.estado_id, NEW.tecnico_id,
              CASE WHEN v_cambios ? 'equipo_devuelto_en' THEN 'Equipo devuelto: ' || NEW.motivo_devolucion
                   WHEN v_cambios ? 'equipo_recibido_en' AND NEW.equipo_recibido_en IS NULL
                     THEN 'Corregido: no dejó el equipo en TICs'
                   WHEN v_cambios ? 'equipo_recibido_en' THEN 'Equipo recibido en TICs'
                   WHEN v_cambios ? 'caso_prioritario' AND NEW.caso_prioritario
                     THEN 'Marcado como caso prioritario'
                   WHEN v_cambios ? 'caso_prioritario'
                     THEN 'Quitada la marca de caso prioritario · Prioridad ' || nombre_prioridad(NEW.prioridad)
                   WHEN v_cambios ? 'prioridad'
                     THEN 'Prioridad cambiada a ' || nombre_prioridad(NEW.prioridad)
                   WHEN v_cambios ? 'solucion' AND v_cambios ? 'categoria_id'
                     THEN 'Trabajo realizado y categoría corregidos'
                   WHEN v_cambios ? 'solucion' THEN 'Trabajo realizado corregido'
                   WHEN v_cambios ? 'categoria_id' THEN 'Categoría corregida'
                   ELSE 'Corrección de datos' END,
              v_cambios, v_pc);
    END IF;
  END IF;

  PERFORM pg_notify('tickets_cambios',
    json_build_object(
      'id', NEW.id,
      'accion', TG_OP,
      'estado_id', NEW.estado_id,
      'estado_anterior', CASE WHEN TG_OP = 'UPDATE' THEN OLD.estado_id END)::text);
  RETURN NEW;
END;
$_$;


--
-- Name: tickets_fin_de_anio(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.tickets_fin_de_anio() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
BEGIN
  IF NEW.equipo_recibido_en IS NOT NULL
     AND (TG_OP = 'INSERT' OR NEW.equipo_recibido_en IS DISTINCT FROM OLD.equipo_recibido_en)
     AND NOT recibe_equipos() THEN
    RAISE EXCEPTION 'En los últimos % días del año no se reciben equipos: su plazo pasaría al año siguiente. Registre el ticket sin dejar el equipo.',
      (SELECT valor FROM configuracion WHERE clave = 'dias_sin_recibir_fin_anio');
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: tickets_numero_anual(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.tickets_numero_anual() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
BEGIN
  IF NEW.anio IS NULL OR NEW.numero IS NULL THEN
    SELECT r.anio, r.numero_anual, r.reparto_id INTO NEW.anio, NEW.numero, NEW.reparto_id
    FROM ticket_reservas r WHERE r.numero = NEW.id;
    IF NOT FOUND THEN
      NEW.reparto_id := coalesce(NEW.reparto_id,
        (SELECT reparto_id FROM personal WHERE cedula = NEW.cedula));
      NEW.anio := extract(year FROM coalesce(NEW.creado_en, now()) AT TIME ZONE 'America/Guayaquil');
      NEW.numero := siguiente_numero_anual(NEW.reparto_id, NEW.anio);
    END IF;
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: tickets_numero_fijo(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.tickets_numero_fijo() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  IF NEW.anio IS DISTINCT FROM OLD.anio OR NEW.numero IS DISTINCT FROM OLD.numero THEN
    RAISE EXCEPTION 'El número del ticket no se puede cambiar.';
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: tickets_prioridad(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.tickets_prioridad() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.prioridad IS NULL THEN
    SELECT g.prioridad INTO NEW.prioridad
    FROM personal p JOIN grados g ON g.id = p.grado_id
    WHERE p.cedula = NEW.cedula;
    NEW.prioridad := coalesce(NEW.prioridad, 1);
  END IF;
  IF NEW.caso_prioritario THEN
    NEW.prioridad := 4;
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: tickets_reparto_fijo(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.tickets_reparto_fijo() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
BEGIN
  IF NEW.reparto_id IS DISTINCT FROM OLD.reparto_id THEN
    RAISE EXCEPTION 'El reparto del ticket no se puede cambiar.';
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: unir_directorias(integer, integer, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.unir_directorias(p_origen integer, p_destino integer, p_admin text, p_pc text) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_antes   TEXT;
  v_despues TEXT;
  v_seccion RECORD;
  v_nueva   INT;
  v_total   INT;
BEGIN
  IF p_origen = p_destino THEN
    RAISE EXCEPTION 'Elija dos directorías distintas.';
  END IF;
  SELECT nombre INTO v_antes FROM directorias WHERE id = p_origen FOR UPDATE;
  SELECT nombre INTO v_despues FROM directorias WHERE id = p_destino FOR UPDATE;
  IF v_antes IS NULL OR v_despues IS NULL THEN
    RAISE EXCEPTION 'Alguna de las directorías ya no existe.';
  END IF;

  SELECT count(*) INTO v_total FROM personal WHERE directoria_id = p_origen;
  INSERT INTO personal_historial (cedula, dato, antes, despues, pc)
  SELECT cedula, 'directoria', v_antes, v_despues, p_pc
  FROM personal WHERE directoria_id = p_origen;

  FOR v_seccion IN SELECT id, nombre FROM secciones WHERE directoria_id = p_origen LOOP
    SELECT id INTO v_nueva FROM secciones
    WHERE directoria_id = p_destino AND nombre = v_seccion.nombre;
    IF v_nueva IS NULL THEN
      INSERT INTO secciones (directoria_id, nombre) VALUES (p_destino, v_seccion.nombre)
      RETURNING id INTO v_nueva;
    END IF;
    PERFORM mover_subsecciones(v_seccion.id, v_nueva, p_destino);
    UPDATE personal SET directoria_id = p_destino, seccion_id = v_nueva
    WHERE seccion_id = v_seccion.id;
    DELETE FROM secciones WHERE id = v_seccion.id;
    v_nueva := NULL;
  END LOOP;

  UPDATE personal SET directoria_id = p_destino WHERE directoria_id = p_origen;
  DELETE FROM directorias WHERE id = p_origen;

  INSERT INTO catalogo_historial (que, accion, antes, despues, personas, admin, pc)
  VALUES ('directoria', 'unir', v_antes, v_despues, v_total, p_admin, p_pc);
  RETURN v_total;
END;
$$;


--
-- Name: unir_secciones(integer, integer, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.unir_secciones(p_origen integer, p_destino integer, p_admin text, p_pc text) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_origen  secciones%ROWTYPE;
  v_destino secciones%ROWTYPE;
  v_total   INT;
BEGIN
  IF p_origen = p_destino THEN
    RAISE EXCEPTION 'Elija dos secciones distintas.';
  END IF;
  SELECT * INTO v_origen FROM secciones WHERE id = p_origen FOR UPDATE;
  SELECT * INTO v_destino FROM secciones WHERE id = p_destino FOR UPDATE;
  IF v_origen.id IS NULL OR v_destino.id IS NULL THEN
    RAISE EXCEPTION 'Alguna de las secciones ya no existe.';
  END IF;
  IF v_origen.directoria_id <> v_destino.directoria_id THEN
    RAISE EXCEPTION 'Solo se unen secciones de la misma directoría.';
  END IF;

  SELECT count(*) INTO v_total FROM personal WHERE seccion_id = p_origen;
  INSERT INTO personal_historial (cedula, dato, antes, despues, pc)
  SELECT cedula, 'seccion', v_origen.nombre, v_destino.nombre, p_pc
  FROM personal WHERE seccion_id = p_origen;

  PERFORM mover_subsecciones(p_origen, p_destino, v_destino.directoria_id);
  UPDATE personal SET seccion_id = p_destino WHERE seccion_id = p_origen;

  DELETE FROM secciones WHERE id = p_origen;
  INSERT INTO catalogo_historial (que, accion, antes, despues, personas, admin, pc)
  VALUES ('seccion', 'unir', v_origen.nombre, v_destino.nombre, v_total, p_admin, p_pc);
  RETURN v_total;
END;
$$;


--
-- Name: unir_subsecciones(integer, integer, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.unir_subsecciones(p_origen integer, p_destino integer, p_admin text, p_pc text) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_origen  subsecciones%ROWTYPE;
  v_destino subsecciones%ROWTYPE;
  v_total   INT;
BEGIN
  IF p_origen = p_destino THEN
    RAISE EXCEPTION 'Elija dos subsecciones distintas.';
  END IF;
  SELECT * INTO v_origen FROM subsecciones WHERE id = p_origen FOR UPDATE;
  SELECT * INTO v_destino FROM subsecciones WHERE id = p_destino FOR UPDATE;
  IF v_origen.id IS NULL OR v_destino.id IS NULL THEN
    RAISE EXCEPTION 'Alguna de las subsecciones ya no existe.';
  END IF;
  IF v_origen.seccion_id <> v_destino.seccion_id THEN
    RAISE EXCEPTION 'Solo se unen subsecciones de la misma sección.';
  END IF;

  INSERT INTO personal_historial (cedula, dato, antes, despues, pc)
  SELECT cedula, 'subseccion', v_origen.nombre, v_destino.nombre, p_pc
  FROM personal WHERE subseccion_id = p_origen;
  UPDATE personal SET subseccion_id = p_destino WHERE subseccion_id = p_origen;
  GET DIAGNOSTICS v_total = ROW_COUNT;

  DELETE FROM subsecciones WHERE id = p_origen;
  INSERT INTO catalogo_historial (que, accion, antes, despues, personas, admin, pc)
  VALUES ('subseccion', 'unir', v_origen.nombre, v_destino.nombre, v_total, p_admin, p_pc);
  RETURN v_total;
END;
$$;


--
-- Name: usuarios_administradores(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.usuarios_administradores() RETURNS TABLE(id integer, usuario text, nombre text, activo boolean, bloqueado boolean, clave_temporal boolean, ultimo_ingreso timestamp with time zone)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT a.id, a.usuario, a.nombre, a.activo, coalesce(a.bloqueado_hasta > now(), false),
         a.clave_temporal, a.ultimo_ingreso
  FROM administradores a
  ORDER BY a.activo DESC, a.nombre
$$;


--
-- Name: usuarios_tecnicos(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.usuarios_tecnicos() RETURNS TABLE(id integer, nombres text, activo boolean, tiene_clave boolean, bloqueado boolean, ultimo_ingreso timestamp with time zone)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT t.id, t.nombres, t.activo, t.clave_cifrada IS NOT NULL,
         coalesce(t.bloqueado_hasta > now(), false), t.ultimo_ingreso
  FROM tecnicos t
  WHERE t.eliminado_en IS NULL
  ORDER BY t.activo DESC, t.nombres
$$;


--
-- Name: validar_abreviado(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.validar_abreviado(p_nombre text, p_que text) RETURNS text
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $_$
DECLARE
  v_nombre TEXT := normalizar_abreviado(p_nombre);
BEGIN
  IF v_nombre !~ '^[A-ZÁÉÍÓÚÜÑ]{2,}( [A-ZÁÉÍÓÚÜÑ]+)*$' OR length(v_nombre) > 10 THEN
    RAISE EXCEPTION 'La % va abreviada: solo letras, sin números y máximo 10.', p_que;
  END IF;
  RETURN v_nombre;
END;
$_$;


--
-- Name: valor_de_lista(text, text[], text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.valor_de_lista(p_valor text, p_lista text[], p_que text) RETURNS text
    LANGUAGE plpgsql IMMUTABLE
    AS $$
DECLARE
  v TEXT := nullif(upper(btrim(p_valor)), '');
BEGIN
  IF v IS NOT NULL AND NOT v = ANY (p_lista) THEN
    RAISE EXCEPTION '% debe ser %.', p_que, array_to_string(p_lista, ', ');
  END IF;
  RETURN v;
END;
$$;


--
-- Name: ver_actividad(date, date, text, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.ver_actividad(p_desde date, p_hasta date, p_texto text, p_limite integer) RETURNS TABLE(fecha timestamp with time zone, rol text, usuario text, pc text, accion text, detalle text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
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


--
-- Name: ver_actividad_completa(date, date, text, text, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.ver_actividad_completa(p_desde date, p_hasta date, p_texto text, p_rol text, p_limite integer) RETURNS TABLE(fecha timestamp with time zone, rol text, usuario text, nombre text, cedula text, pc text, ip text, accion text, detalle text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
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


--
-- Name: verificar_administrador(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.verificar_administrador(p_usuario text, p_clave text, OUT id integer, OUT nombre text, OUT clave_temporal boolean) RETURNS record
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


--
-- Name: verificar_solicitante(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.verificar_solicitante(p_cedula text, p_clave text) RETURNS TABLE(id integer, nombre text, clave_temporal boolean)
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


--
-- Name: verificar_tecnico(integer, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.verificar_tecnico(p_id integer, p_clave text, OUT id integer, OUT nombre text, OUT sin_clave boolean) RETURNS record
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


--
-- Name: vincular_cedula_tecnico(integer, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.vincular_cedula_tecnico(p_id integer, p_cedula text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_cedula TEXT := nullif(btrim(p_cedula), '');
BEGIN
  PERFORM 1 FROM tecnicos WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe ese técnico.';
  END IF;
  IF v_cedula IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM personal WHERE cedula = v_cedula AND vigente) THEN
      RAISE EXCEPTION 'La cédula % no consta vigente en el escalafón.', v_cedula;
    END IF;
    IF EXISTS (SELECT 1 FROM tecnicos WHERE cedula = v_cedula AND id <> p_id) THEN
      RAISE EXCEPTION 'Esa cédula ya está vinculada a otro técnico.';
    END IF;
  END IF;
  -- Vacia la desvincula
  UPDATE tecnicos SET cedula = v_cedula WHERE id = p_id;
END;
$$;


--
-- Name: vista_previa_escalafon(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.vista_previa_escalafon(p_carga integer) RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_resultado JSONB;
  v_vigentes  INT;
  v_validas   INT;
BEGIN
  SELECT filas_validas INTO v_validas FROM cargas_escalafon WHERE id = p_carga AND aplicada_en IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Esa carga no existe o ya se aplicó. Vuelva a elegir el archivo.';
  END IF;
  SELECT count(*) INTO v_vigentes FROM personal WHERE origen = 'escalafon' AND vigente;

  SELECT jsonb_build_object(
    'carga', p_carga,
    'filasValidas', v_validas,
    'vigentesActuales', v_vigentes,
    'pocos', v_validas < v_vigentes * (SELECT valor::NUMERIC FROM configuracion
                                       WHERE clave = 'minimo_escalafon_pct') / 100,
    'nuevos', count(*) FILTER (WHERE accion = 'NUEVO'),
    'actualizados', count(*) FILTER (WHERE accion = 'ACTUALIZADO'),
    'reactivados', count(*) FILTER (WHERE accion = 'REACTIVADO'),
    'sinCambios', count(*) FILTER (WHERE accion = 'SIN CAMBIOS'),
    'noVigentes', count(*) FILTER (WHERE accion = 'NO VIGENTE'),
    'eliminados', count(*) FILTER (WHERE accion = 'ELIMINADO'),
    'equiposLibres', (SELECT count(*) FROM equipos_que_quedan_libres(p_carga)),
    'gradosNuevos', (SELECT coalesce(jsonb_agg(DISTINCT n.grado), '[]') FROM escalafon_nuevo n
                     WHERE n.carga_id = p_carga
                       AND NOT EXISTS (SELECT 1 FROM grados g WHERE g.nombre = n.grado)),
    'repartosNuevos', (SELECT coalesce(jsonb_agg(DISTINCT n.reparto), '[]') FROM escalafon_nuevo n
                       WHERE n.carga_id = p_carga
                         AND NOT EXISTS (SELECT 1 FROM repartos r WHERE r.nombre = n.reparto)))
  INTO v_resultado
  FROM clasificar_escalafon(p_carga);
  RETURN v_resultado;
END;
$$;


--
-- Name: vista_previa_inventario(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.vista_previa_inventario(p_carga integer) RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_carga cargas_inventario%ROWTYPE;
BEGIN
  SELECT * INTO v_carga FROM cargas_inventario WHERE id = p_carga AND aplicada_en IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Esa carga no existe o ya se aplicó. Vuelva a elegir el archivo.';
  END IF;
  RETURN (
    SELECT jsonb_build_object(
      'carga', p_carga,
      'filasValidas', v_carga.filas_validas,
      'filasConError', v_carga.filas_con_error,
      'nuevos', count(*) FILTER (WHERE q.accion = 'NUEVO'),
      'actualizados', count(*) FILTER (WHERE q.accion = 'ACTUALIZADO'),
      'sinCambios', count(*) FILTER (WHERE q.accion = 'SIN CAMBIOS'),
      'sinResponsable', count(*) FILTER (WHERE q.responsable_cedula IS NULL),
      'sinSerie', count(*) FILTER (WHERE q.serial IS NULL),
      -- Lo que el administrador tiene que mirar (071)
      'deOtroReparto', count(*) FILTER (WHERE q.otro_reparto IS NOT NULL),
      'custodioDistinto', count(*) FILTER (WHERE q.custodio_distinto IS NOT NULL),
      'deBaja', count(*) FILTER (WHERE q.de_baja),
      -- Equipos con su directoria reconocida, y personas del escalafon sin directoria a las que
      -- se les completa con la de su equipo (036)
      'conDirectoria', (SELECT count(*) FROM inventario_nuevo n
                        WHERE n.carga_id = p_carga AND n.directoria_id IS NOT NULL),
      'completanDirectoria', count(DISTINCT q.responsable_cedula) FILTER (
        WHERE NOT q.de_baja
          AND EXISTS (SELECT 1 FROM inventario_nuevo n WHERE n.carga_id = p_carga
                      AND n.fila = q.fila AND n.directoria_id IS NOT NULL)
          AND EXISTS (SELECT 1 FROM personal p
                      WHERE p.cedula = q.responsable_cedula AND p.directoria_id IS NULL)),
      -- Equipos del reparto que ya estaban y no vienen en el archivo (no se tocan)
      'noAparecen', (SELECT count(*) FROM equipos e
                     WHERE e.reparto_id = v_carga.reparto_id AND e.estado = 'ACTIVO'
                       AND NOT EXISTS (SELECT 1 FROM inventario_nuevo n
                                       WHERE n.carga_id = p_carga AND n.equipo_id = e.id)))
    FROM clasificar_inventario(p_carga) q);
END;
$$;


--
-- Name: actividad; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.actividad (
    id bigint NOT NULL,
    fecha timestamp with time zone DEFAULT now() NOT NULL,
    rol character varying(10) NOT NULL,
    usuario character varying(150) NOT NULL,
    pc character varying(100),
    accion character varying(120) NOT NULL,
    detalle character varying(300),
    nombre character varying(150),
    cedula character varying(30),
    ip character varying(45),
    CONSTRAINT actividad_rol_check CHECK (((rol)::text = ANY (ARRAY[('admin'::character varying)::text, ('tecnico'::character varying)::text, ('usuario'::character varying)::text])))
);


--
-- Name: actividad_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.actividad ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.actividad_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: administradores; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.administradores (
    id integer NOT NULL,
    usuario character varying(30) NOT NULL,
    nombre character varying(150) NOT NULL,
    clave_cifrada text NOT NULL,
    activo boolean DEFAULT true NOT NULL,
    intentos_fallidos integer DEFAULT 0 NOT NULL,
    bloqueado_hasta timestamp with time zone,
    ultimo_ingreso timestamp with time zone,
    creado_en timestamp with time zone DEFAULT now() NOT NULL,
    clave_temporal boolean DEFAULT false NOT NULL,
    codigo_cifrado text,
    maestro boolean DEFAULT false NOT NULL,
    reparto_id integer,
    CONSTRAINT administradores_usuario_check CHECK (((usuario)::text ~ '^[a-z0-9._]{3,30}$'::text))
);


--
-- Name: administradores_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.administradores ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.administradores_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: cargas_escalafon; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cargas_escalafon (
    id integer NOT NULL,
    archivo text NOT NULL,
    administrador text NOT NULL,
    pc text,
    preparada_en timestamp with time zone DEFAULT now() NOT NULL,
    aplicada_en timestamp with time zone,
    filas_validas integer NOT NULL,
    filas_con_error integer DEFAULT 0 NOT NULL,
    nuevos integer,
    actualizados integer,
    reactivados integer,
    sin_cambios integer,
    pasivos integer,
    eliminados integer
);


--
-- Name: cargas_escalafon_detalle; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cargas_escalafon_detalle (
    carga_id integer NOT NULL,
    cedula character varying(13) NOT NULL,
    nombres character varying(200) NOT NULL,
    accion character varying(12) NOT NULL,
    detalle text,
    CONSTRAINT cargas_escalafon_detalle_accion_check CHECK (((accion)::text = ANY (ARRAY[('NUEVO'::character varying)::text, ('ACTUALIZADO'::character varying)::text, ('REACTIVADO'::character varying)::text, ('NO VIGENTE'::character varying)::text, ('ELIMINADO'::character varying)::text])))
);


--
-- Name: cargas_escalafon_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.cargas_escalafon ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.cargas_escalafon_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: cargas_inventario; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cargas_inventario (
    id integer NOT NULL,
    archivo text NOT NULL,
    reparto_id integer NOT NULL,
    administrador text NOT NULL,
    pc text,
    preparada_en timestamp with time zone DEFAULT now() NOT NULL,
    aplicada_en timestamp with time zone,
    filas_validas integer NOT NULL,
    filas_con_error integer NOT NULL,
    nuevos integer,
    actualizados integer,
    sin_cambios integer,
    sin_responsable integer,
    personas jsonb,
    deshecha_en timestamp with time zone,
    deshecha_por text,
    deshecha_motivo text
);


--
-- Name: cargas_inventario_detalle; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cargas_inventario_detalle (
    carga_id integer NOT NULL,
    equipo_id integer NOT NULL,
    nuevo boolean NOT NULL,
    antes jsonb,
    despues jsonb,
    resultado character varying(10)
);


--
-- Name: cargas_inventario_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.cargas_inventario ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.cargas_inventario_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: catalogo_historial; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.catalogo_historial (
    id bigint NOT NULL,
    fecha timestamp with time zone DEFAULT now() NOT NULL,
    que text NOT NULL,
    accion text NOT NULL,
    antes text NOT NULL,
    despues text NOT NULL,
    personas integer DEFAULT 0 NOT NULL,
    admin text,
    pc text,
    CONSTRAINT catalogo_historial_accion_check CHECK ((accion = ANY (ARRAY['renombrar'::text, 'unir'::text]))),
    CONSTRAINT catalogo_historial_que_check CHECK ((que = ANY (ARRAY['directoria'::text, 'seccion'::text, 'subseccion'::text])))
);


--
-- Name: catalogo_historial_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.catalogo_historial ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.catalogo_historial_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: categorias; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.categorias (
    id integer NOT NULL,
    nombre character varying(60) NOT NULL,
    activa boolean DEFAULT true NOT NULL,
    alcance character varying(200)
);


--
-- Name: categorias_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.categorias ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.categorias_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: cierres_anio; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cierres_anio (
    anio smallint NOT NULL,
    cerrado_en timestamp with time zone DEFAULT now() NOT NULL,
    tickets_cerrados integer NOT NULL
);


--
-- Name: claves_firma; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.claves_firma (
    id integer NOT NULL,
    clave_publica text NOT NULL,
    firma text NOT NULL,
    creada_por character varying(100) NOT NULL,
    creada_en timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    CONSTRAINT claves_firma_clave_publica_check CHECK (((clave_publica ~~ '-----BEGIN PUBLIC KEY-----%'::text) AND (length(clave_publica) < 1000))),
    CONSTRAINT claves_firma_firma_check CHECK (((length(firma) >= 40) AND (length(firma) <= 200)))
);


--
-- Name: claves_firma_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.claves_firma ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.claves_firma_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: configuracion; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.configuracion (
    clave character varying(50) NOT NULL,
    valor text NOT NULL,
    descripcion text
);


--
-- Name: directorias; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.directorias (
    id integer NOT NULL,
    nombre public.nombre_abreviado NOT NULL
);


--
-- Name: directorias_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.directorias ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.directorias_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: equipos_codigo_tic_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.equipos_codigo_tic_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: equipos_codigo_tic_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.equipos_codigo_tic_seq OWNED BY public.equipos.codigo_tic;


--
-- Name: equipos_eliminados; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.equipos_eliminados (
    id integer NOT NULL,
    equipo_id integer NOT NULL,
    codigo_tic character varying(20),
    datos jsonb NOT NULL,
    movimientos jsonb NOT NULL,
    historial jsonb NOT NULL,
    motivo character varying(300) NOT NULL,
    eliminado_por character varying(200),
    eliminado_en timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: equipos_eliminados_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.equipos_eliminados ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.equipos_eliminados_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: equipos_historial; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.equipos_historial (
    id bigint NOT NULL,
    fecha timestamp with time zone DEFAULT now() NOT NULL,
    nota text NOT NULL,
    cambios jsonb,
    pc character varying(100),
    equipo_id integer NOT NULL
);


--
-- Name: equipos_historial_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.equipos_historial ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.equipos_historial_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: equipos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.equipos ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.equipos_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: equipos_movimientos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.equipos_movimientos (
    id integer NOT NULL,
    equipo_id integer NOT NULL,
    fecha timestamp with time zone DEFAULT now() NOT NULL,
    tipo character varying(20) NOT NULL,
    de_custodio text,
    de_cedula character varying(10),
    a_custodio text,
    a_cedula character varying(10),
    motivo text,
    usuario text NOT NULL,
    pc text,
    CONSTRAINT equipos_movimientos_tipo_check CHECK (((tipo)::text = ANY (ARRAY[('INGRESO'::character varying)::text, ('CAMBIO DE CUSTODIO'::character varying)::text, ('A BODEGA'::character varying)::text, ('A REPARACIÓN'::character varying)::text, ('REPARADO'::character varying)::text, ('BAJA'::character varying)::text])))
);


--
-- Name: equipos_movimientos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.equipos_movimientos ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.equipos_movimientos_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: escalafon_nuevo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.escalafon_nuevo (
    carga_id integer NOT NULL,
    cedula character varying(13) NOT NULL,
    nombres character varying(200) NOT NULL,
    sexo character varying(10) NOT NULL,
    telefono character varying(20),
    grado character varying(80) NOT NULL,
    reparto character varying(150) NOT NULL
);


--
-- Name: estados; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.estados (
    id smallint NOT NULL,
    nombre character varying(30) NOT NULL,
    final boolean DEFAULT false NOT NULL
);


--
-- Name: formatos_inventario; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.formatos_inventario (
    id integer NOT NULL,
    nombre character varying(80) NOT NULL,
    mapeo jsonb NOT NULL,
    actualizado_en timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT formatos_inventario_nombre_check CHECK ((btrim((nombre)::text) <> ''::text))
);


--
-- Name: formatos_inventario_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.formatos_inventario ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.formatos_inventario_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: grados; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.grados (
    id integer NOT NULL,
    nombre character varying(80) NOT NULL,
    prioridad smallint DEFAULT 1 NOT NULL,
    CONSTRAINT grados_prioridad_check CHECK (((prioridad >= 1) AND (prioridad <= 4)))
);


--
-- Name: grados_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.grados_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: grados_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.grados_id_seq OWNED BY public.grados.id;


--
-- Name: hoja_orden_datos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.hoja_orden_datos (
    ticket_id integer NOT NULL,
    datos jsonb DEFAULT '{}'::jsonb NOT NULL,
    actualizado_en timestamp with time zone DEFAULT now() NOT NULL,
    actualizado_por character varying(200)
);


--
-- Name: imagenes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.imagenes (
    clave text NOT NULL,
    descripcion text NOT NULL,
    tipo text NOT NULL,
    datos bytea NOT NULL,
    tamano integer GENERATED ALWAYS AS (octet_length(datos)) STORED,
    sha256 text GENERATED ALWAYS AS (encode(sha256(datos), 'hex'::text)) STORED,
    actualizado_en timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT imagen_tamano CHECK (((octet_length(datos) >= 1) AND (octet_length(datos) <= 2097152))),
    CONSTRAINT imagenes_clave_check CHECK ((clave ~ '^[a-z0-9_]+$'::text)),
    CONSTRAINT imagenes_tipo_check CHECK ((tipo = ANY (ARRAY['image/png'::text, 'image/svg+xml'::text])))
);


--
-- Name: informes_tecnicos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.informes_tecnicos (
    id integer NOT NULL,
    anio smallint NOT NULL,
    numero integer NOT NULL,
    codigo character varying(30) NOT NULL,
    asunto character varying(300) NOT NULL,
    pc character varying(100) NOT NULL,
    creado_en timestamp with time zone DEFAULT now() NOT NULL,
    para character varying(300),
    firma character varying(300),
    equipos text,
    usuario character varying(200),
    CONSTRAINT informes_tecnicos_anio_check CHECK (((anio >= 2000) AND (anio <= 2999))),
    CONSTRAINT informes_tecnicos_codigo_check CHECK (((codigo)::text ~ '^[A-Z0-9]+(-[A-Z0-9]+)*$'::text)),
    CONSTRAINT informes_tecnicos_numero_check CHECK ((numero > 0))
);


--
-- Name: informes_tecnicos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.informes_tecnicos ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.informes_tecnicos_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: ingresos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ingresos (
    id bigint NOT NULL,
    fecha timestamp with time zone DEFAULT now() NOT NULL,
    rol character varying(10) NOT NULL,
    usuario character varying(150) NOT NULL,
    evento character varying(10) NOT NULL,
    pc character varying(100),
    ip character varying(45),
    CONSTRAINT ingresos_evento_check CHECK (((evento)::text = ANY (ARRAY[('ENTRADA'::character varying)::text, ('FALLIDO'::character varying)::text, ('SALIDA'::character varying)::text]))),
    CONSTRAINT ingresos_rol_check CHECK (((rol)::text = ANY (ARRAY[('admin'::character varying)::text, ('tecnico'::character varying)::text, ('usuario'::character varying)::text])))
);


--
-- Name: ingresos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.ingresos ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.ingresos_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: migraciones; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.migraciones (
    version character varying(100) NOT NULL,
    aplicada_en timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: numeracion_anual; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.numeracion_anual (
    anio smallint NOT NULL,
    ultimo integer NOT NULL,
    reparto_id integer NOT NULL,
    CONSTRAINT numeracion_anual_anio_check CHECK (((anio >= 2000) AND (anio <= 2999))),
    CONSTRAINT numeracion_anual_ultimo_check CHECK ((ultimo >= 0))
);


--
-- Name: numeracion_informes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.numeracion_informes (
    anio smallint NOT NULL,
    ultimo integer NOT NULL,
    CONSTRAINT numeracion_informes_anio_check CHECK (((anio >= 2000) AND (anio <= 2999))),
    CONSTRAINT numeracion_informes_ultimo_check CHECK ((ultimo >= 0))
);


--
-- Name: pases; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pases (
    id integer NOT NULL,
    cedula character varying(13) NOT NULL,
    persona text NOT NULL,
    origen_id integer NOT NULL,
    destino_id integer NOT NULL,
    fecha date NOT NULL,
    documento character varying(100),
    observacion character varying(500),
    estado character varying(12) DEFAULT 'EN TRÁMITE'::character varying NOT NULL,
    registrado_por text NOT NULL,
    pc text,
    creado_en timestamp with time zone DEFAULT now() NOT NULL,
    cerrado_en timestamp with time zone,
    cerrado_por text,
    motivo_cierre character varying(300),
    CONSTRAINT pase_a_otro_reparto CHECK ((origen_id <> destino_id)),
    CONSTRAINT pase_cerrado_con_fecha CHECK ((((estado)::text = 'EN TRÁMITE'::text) = (cerrado_en IS NULL))),
    CONSTRAINT pase_estado CHECK (((estado)::text = ANY (ARRAY[('EN TRÁMITE'::character varying)::text, ('COMPLETADO'::character varying)::text, ('ANULADO'::character varying)::text])))
);


--
-- Name: pases_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.pases ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.pases_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: pcs_bloqueadas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pcs_bloqueadas (
    id integer NOT NULL,
    cliente_id character varying(64) NOT NULL,
    nombre character varying(100) NOT NULL,
    motivo character varying(300) NOT NULL,
    bloqueada_por character varying(200) NOT NULL,
    bloqueada_en timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    permitida_por character varying(200),
    permitida_en timestamp with time zone,
    CONSTRAINT pcs_bloqueadas_motivo_check CHECK ((btrim((motivo)::text) <> ''::text))
);


--
-- Name: pcs_bloqueadas_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.pcs_bloqueadas ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.pcs_bloqueadas_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: personal; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.personal (
    cedula character varying(13) NOT NULL,
    nombres character varying(200) NOT NULL,
    sexo character varying(10) NOT NULL,
    telefono character varying(20),
    reparto_id integer NOT NULL,
    grado_id integer NOT NULL,
    directoria_id integer,
    seccion_id integer,
    subseccion_id integer,
    origen character varying(10) DEFAULT 'escalafon'::character varying NOT NULL,
    vigente boolean DEFAULT true NOT NULL,
    no_vigente_desde timestamp with time zone,
    correo character varying(150),
    CONSTRAINT correo_formato CHECK (((correo IS NULL) OR (((correo)::text = lower(btrim((correo)::text))) AND ((correo)::text ~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$'::text)))),
    CONSTRAINT no_vigente_con_fecha CHECK ((vigente = (no_vigente_desde IS NULL))),
    CONSTRAINT personal_origen_check CHECK (((origen)::text = ANY (ARRAY[('escalafon'::character varying)::text, ('externo'::character varying)::text]))),
    CONSTRAINT seccion_con_directoria CHECK (((seccion_id IS NULL) OR (directoria_id IS NOT NULL))),
    CONSTRAINT subseccion_con_seccion CHECK (((subseccion_id IS NULL) OR (seccion_id IS NOT NULL)))
);


--
-- Name: personal_historial; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.personal_historial (
    id bigint NOT NULL,
    fecha timestamp with time zone DEFAULT now() NOT NULL,
    cedula character varying(13) NOT NULL,
    dato text NOT NULL,
    antes text,
    despues text,
    pc text,
    ticket_id integer,
    CONSTRAINT personal_historial_dato_check CHECK ((dato = ANY (ARRAY['grado'::text, 'reparto'::text, 'telefono'::text, 'directoria'::text, 'seccion'::text, 'subseccion'::text, 'correo'::text])))
);


--
-- Name: personal_historial_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.personal_historial ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.personal_historial_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: repartos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.repartos (
    id integer NOT NULL,
    nombre character varying(150) NOT NULL
);


--
-- Name: repartos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.repartos_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: repartos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.repartos_id_seq OWNED BY public.repartos.id;


--
-- Name: secciones; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.secciones (
    id integer NOT NULL,
    directoria_id integer NOT NULL,
    nombre public.nombre_abreviado NOT NULL
);


--
-- Name: secciones_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.secciones ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.secciones_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: subsecciones; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subsecciones (
    id integer NOT NULL,
    seccion_id integer NOT NULL,
    nombre public.nombre_abreviado NOT NULL
);


--
-- Name: subsecciones_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.subsecciones ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.subsecciones_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: tecnicos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tecnicos (
    id integer NOT NULL,
    cedula character varying(13),
    nombres character varying(200) NOT NULL,
    activo boolean DEFAULT true NOT NULL,
    creado_en timestamp with time zone DEFAULT now() NOT NULL,
    clave_cifrada text,
    intentos_fallidos integer DEFAULT 0 NOT NULL,
    bloqueado_hasta timestamp with time zone,
    ultimo_ingreso timestamp with time zone,
    eliminado_en timestamp with time zone,
    eliminado_por character varying(200),
    eliminado_motivo character varying(300),
    reparto_id integer
);


--
-- Name: tecnicos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.tecnicos ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.tecnicos_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: ticket_historial; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ticket_historial (
    id bigint NOT NULL,
    ticket_id integer NOT NULL,
    fecha timestamp with time zone DEFAULT now() NOT NULL,
    estado_anterior smallint,
    estado_nuevo smallint NOT NULL,
    tecnico_id integer,
    nota text,
    cambios jsonb,
    pc character varying(100)
);


--
-- Name: ticket_historial_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.ticket_historial ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.ticket_historial_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: ticket_reservas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ticket_reservas (
    numero integer NOT NULL,
    reservado_en timestamp with time zone DEFAULT now() NOT NULL,
    pc character varying(100) NOT NULL,
    usado boolean DEFAULT false NOT NULL,
    anio smallint NOT NULL,
    numero_anual integer NOT NULL,
    reparto_id integer NOT NULL
);


--
-- Name: tickets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tickets (
    id integer NOT NULL,
    cedula character varying(13) NOT NULL,
    telefono character varying(20) NOT NULL,
    categoria_id integer,
    descripcion text NOT NULL,
    equipo_tipo character varying(60),
    equipo_marca_modelo character varying(120),
    equipo_serie character varying(60),
    equipo_recibido_en timestamp with time zone,
    equipo_devuelto_en timestamp with time zone,
    estado_id smallint DEFAULT 1 NOT NULL,
    tecnico_id integer,
    falla_encontrada text,
    solucion text,
    motivo_espera text,
    motivo_anulacion text,
    en_espera_desde timestamp with time zone,
    archivado_en timestamp with time zone,
    pc_registro character varying(100) NOT NULL,
    creado_en timestamp with time zone DEFAULT now() NOT NULL,
    actualizado_en timestamp with time zone DEFAULT now() NOT NULL,
    motivo_devolucion text,
    equipo_entregado_por character varying(150),
    equipo_retirado_por character varying(150),
    motivo_reactivacion text,
    equipo_codigo character varying(30),
    equipo_entregado_cedula character varying(10),
    equipo_retirado_cedula character varying(10),
    cierre_anio smallint,
    anio smallint NOT NULL,
    numero integer NOT NULL,
    reparto_id integer NOT NULL,
    prioridad smallint NOT NULL,
    caso_prioritario boolean DEFAULT false NOT NULL,
    CONSTRAINT baja_con_motivo CHECK (((estado_id <> 6) OR (btrim(COALESCE(motivo_anulacion, ''::text)) <> ''::text))),
    CONSTRAINT devolucion_de_equipo_recibido CHECK (((equipo_devuelto_en IS NULL) OR ((equipo_recibido_en IS NOT NULL) AND (estado_id = ANY (ARRAY[3, 4, 5, 7]))))),
    CONSTRAINT entregado_cedula_con_nombre CHECK (((equipo_entregado_cedula IS NULL) OR (equipo_entregado_por IS NOT NULL))),
    CONSTRAINT equipo_codigo_formato CHECK ((((equipo_codigo)::text = upper(regexp_replace(btrim((equipo_codigo)::text), '\s+'::text, ' '::text, 'g'::text))) AND ((equipo_codigo)::text <> ''::text))),
    CONSTRAINT equipo_entregado_cedula_valida CHECK (((equipo_entregado_cedula IS NULL) OR public.cedula_valida((equipo_entregado_cedula)::text))),
    CONSTRAINT equipo_retirado_cedula_valida CHECK (((equipo_retirado_cedula IS NULL) OR public.cedula_valida((equipo_retirado_cedula)::text))),
    CONSTRAINT espera_con_motivo CHECK (((estado_id <> 3) OR ((btrim(COALESCE(motivo_espera, ''::text)) <> ''::text) AND (en_espera_desde IS NOT NULL)))),
    CONSTRAINT motivo_devolucion_obligatorio CHECK (((equipo_devuelto_en IS NULL) OR (estado_id <> ALL (ARRAY[3, 4, 7])) OR (NULLIF(btrim(motivo_devolucion), ''::text) IS NOT NULL))),
    CONSTRAINT retirado_cedula_con_nombre CHECK (((equipo_retirado_cedula IS NULL) OR (equipo_retirado_por IS NOT NULL))),
    CONSTRAINT retirado_por_obligatorio CHECK (((equipo_devuelto_en IS NULL) OR (estado_id <> 5) OR (NULLIF(btrim((equipo_retirado_por)::text), ''::text) IS NOT NULL))),
    CONSTRAINT solucion_completa CHECK (((estado_id <> 5) OR ((btrim(COALESCE(falla_encontrada, ''::text)) <> ''::text) AND (btrim(COALESCE(solucion, ''::text)) <> ''::text) AND (categoria_id IS NOT NULL)))),
    CONSTRAINT tecnico_obligatorio CHECK (((estado_id <> ALL (ARRAY[2, 3, 5])) OR (tecnico_id IS NOT NULL))),
    CONSTRAINT tickets_descripcion_check CHECK ((btrim(descripcion) <> ''::text)),
    CONSTRAINT tickets_prioridad_check CHECK (((prioridad >= 1) AND (prioridad <= 4))),
    CONSTRAINT tickets_telefono_check CHECK (((telefono)::text ~ '^(09[0-9]{8}|0[2-7][0-9]{7})$'::text))
);


--
-- Name: tickets_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.tickets ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.tickets_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: transiciones; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.transiciones (
    desde smallint NOT NULL,
    hacia smallint NOT NULL
);


--
-- Name: ubicaciones; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ubicaciones (
    id integer NOT NULL,
    nombre character varying(80) NOT NULL,
    activa boolean DEFAULT true NOT NULL,
    creado_en timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ubicacion_nombre_formato CHECK ((((nombre)::text = upper(regexp_replace(btrim((nombre)::text), '\s+'::text, ' '::text, 'g'::text))) AND ((nombre)::text <> ''::text)))
);


--
-- Name: ubicaciones_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.ubicaciones ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.ubicaciones_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: usuarios_solicitantes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.usuarios_solicitantes (
    id integer NOT NULL,
    cedula text NOT NULL,
    clave_cifrada text NOT NULL,
    activo boolean DEFAULT true NOT NULL,
    clave_temporal boolean DEFAULT true NOT NULL,
    intentos integer DEFAULT 0 NOT NULL,
    bloqueado_hasta timestamp with time zone,
    quitada_en timestamp with time zone,
    quitada_por character varying(200)
);


--
-- Name: usuarios_solicitantes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.usuarios_solicitantes ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.usuarios_solicitantes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: versiones_app; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.versiones_app (
    id integer NOT NULL,
    version character varying(20) NOT NULL,
    obligatoria boolean DEFAULT false NOT NULL,
    notas character varying(2000) DEFAULT ''::character varying NOT NULL,
    sha256 character(64) NOT NULL,
    firma text NOT NULL,
    tamano bigint NOT NULL,
    partes integer NOT NULL,
    lista boolean DEFAULT false NOT NULL,
    subida_por character varying(100) NOT NULL,
    subida_en timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT versiones_app_firma_check CHECK (((length(firma) >= 40) AND (length(firma) <= 200))),
    CONSTRAINT versiones_app_partes_check CHECK ((partes > 0)),
    CONSTRAINT versiones_app_sha256_check CHECK ((sha256 ~ '^[0-9a-f]{64}$'::text)),
    CONSTRAINT versiones_app_tamano_check CHECK (((tamano > 0) AND (tamano <= 1073741824))),
    CONSTRAINT versiones_app_version_check CHECK (((version)::text ~ '^\d{1,4}\.\d{1,4}\.\d{1,4}$'::text))
);


--
-- Name: versiones_app_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.versiones_app ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.versiones_app_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: versiones_app_partes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.versiones_app_partes (
    version_id integer NOT NULL,
    n integer NOT NULL,
    datos bytea NOT NULL,
    CONSTRAINT versiones_app_partes_datos_check CHECK (((length(datos) >= 1) AND (length(datos) <= 1048576))),
    CONSTRAINT versiones_app_partes_n_check CHECK ((n >= 0))
);


--
-- Name: equipos codigo_tic; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipos ALTER COLUMN codigo_tic SET DEFAULT ('TIC-'::text || lpad((nextval('public.equipos_codigo_tic_seq'::regclass))::text, 5, '0'::text));


--
-- Name: grados id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.grados ALTER COLUMN id SET DEFAULT nextval('public.grados_id_seq'::regclass);


--
-- Name: repartos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.repartos ALTER COLUMN id SET DEFAULT nextval('public.repartos_id_seq'::regclass);


--
-- Data for Name: actividad; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: administradores; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.administradores (id, usuario, nombre, clave_cifrada, activo, intentos_fallidos, bloqueado_hasta, ultimo_ingreso, creado_en, clave_temporal, codigo_cifrado, maestro, reparto_id) OVERRIDING SYSTEM VALUE VALUES (1, 'general', 'ADMINISTRADOR GENERAL', '$2a$10$w32cJke92aDYqb2oc6BXnu.qhA11diMXmNe7kPnLN7kHcfIWTA7zS', true, 0, NULL, NULL, '2026-12-01 22:41:27.63034-05', true, NULL, true, NULL);


--
-- Data for Name: cargas_escalafon; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.cargas_escalafon (id, archivo, administrador, pc, preparada_en, aplicada_en, filas_validas, filas_con_error, nuevos, actualizados, reactivados, sin_cambios, pasivos, eliminados) OVERRIDING SYSTEM VALUE VALUES (1, 'escalafonPersonal 22-DIC-2025 (carga inicial)', 'inicial', NULL, '2025-12-22 00:00:00-05', '2025-12-22 00:00:00-05', 0, 0, 0, 0, 0, 0, 0, 0);


--
-- Data for Name: cargas_escalafon_detalle; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: cargas_inventario; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: cargas_inventario_detalle; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: catalogo_historial; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: categorias; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.categorias (id, nombre, activa, alcance) OVERRIDING SYSTEM VALUE VALUES (1, 'Hardware', false, NULL);
INSERT INTO public.categorias (id, nombre, activa, alcance) OVERRIDING SYSTEM VALUE VALUES (2, 'Software', false, NULL);
INSERT INTO public.categorias (id, nombre, activa, alcance) OVERRIDING SYSTEM VALUE VALUES (3, 'Red/Internet', false, NULL);
INSERT INTO public.categorias (id, nombre, activa, alcance) OVERRIDING SYSTEM VALUE VALUES (4, 'Impresora', false, NULL);
INSERT INTO public.categorias (id, nombre, activa, alcance) OVERRIDING SYSTEM VALUE VALUES (5, 'Correo', false, NULL);
INSERT INTO public.categorias (id, nombre, activa, alcance) OVERRIDING SYSTEM VALUE VALUES (6, 'Otro', false, NULL);
INSERT INTO public.categorias (id, nombre, activa, alcance) OVERRIDING SYSTEM VALUE VALUES (8, 'Soporte y Mantenimiento', false, NULL);
INSERT INTO public.categorias (id, nombre, activa, alcance) OVERRIDING SYSTEM VALUE VALUES (9, 'Mantenimiento', false, NULL);
INSERT INTO public.categorias (id, nombre, activa, alcance) OVERRIDING SYSTEM VALUE VALUES (7, 'Red', false, NULL);
INSERT INTO public.categorias (id, nombre, activa, alcance) OVERRIDING SYSTEM VALUE VALUES (10, 'Electrónica', false, NULL);
INSERT INTO public.categorias (id, nombre, activa, alcance) OVERRIDING SYSTEM VALUE VALUES (11, 'Módems', false, NULL);
INSERT INTO public.categorias (id, nombre, activa, alcance) OVERRIDING SYSTEM VALUE VALUES (12, 'Equipos de Cómputo', true, 'PC de escritorio, laptops, monitores, teclado, mouse y componentes internos; mantenimiento y reparación electrónica.');
INSERT INTO public.categorias (id, nombre, activa, alcance) OVERRIDING SYSTEM VALUE VALUES (13, 'Impresoras y Escáneres', true, 'Impresoras locales o en red, multifuncionales, atascos, tóner, drivers y escáner.');
INSERT INTO public.categorias (id, nombre, activa, alcance) OVERRIDING SYSTEM VALUE VALUES (14, 'Red y Conectividad', true, 'Internet, Wi-Fi, cableado estructurado, puntos de red, switches, routers y módems.');
INSERT INTO public.categorias (id, nombre, activa, alcance) OVERRIDING SYSTEM VALUE VALUES (15, 'Software y Sistemas', true, 'Sistema operativo, Office, aplicaciones internas, correo, antivirus, cuentas, contraseñas y permisos.');
INSERT INTO public.categorias (id, nombre, activa, alcance) OVERRIDING SYSTEM VALUE VALUES (16, 'Otros', true, 'Lo que no entra en las demás: teléfonos, proyectores, UPS o reguladores.');


--
-- Data for Name: cierres_anio; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: claves_firma; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: configuracion; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.configuracion (clave, valor, descripcion) VALUES ('servidor_id', gen_random_uuid()::text, 'Código único de este servidor (candado contra 2 servidores)');
INSERT INTO public.configuracion (clave, valor, descripcion) VALUES ('dias_espera', '7', 'Días desde que TICs recibe el equipo para solucionarlo; si no, se archiva y se devuelve');
INSERT INTO public.configuracion (clave, valor, descripcion) VALUES ('meses_actualizar_escalafon', '6', 'Meses desde la última actualización del escalafón para avisar al administrador');
INSERT INTO public.configuracion (clave, valor, descripcion) VALUES ('minimo_escalafon_pct', '80', 'Si el Excel nuevo trae menos de este porcentaje del personal vigente, se pide confirmar');
INSERT INTO public.configuracion (clave, valor, descripcion) VALUES ('meses_registro_ingresos', '12', 'Meses que se guarda el registro de ingresos a la app');
INSERT INTO public.configuracion (clave, valor, descripcion) VALUES ('meses_detalle_escalafon', '24', 'Meses que se guarda el detalle (nombres y cédulas) de cada actualización del escalafón');
INSERT INTO public.configuracion (clave, valor, descripcion) VALUES ('dias_repuesto', '30', 'Días en EN ESPERA esperando el repuesto antes de archivar el ticket');
INSERT INTO public.configuracion (clave, valor, descripcion) VALUES ('meses_archivado', '3', 'Meses archivado, en los que se puede reabrir, antes de cerrarlo como NO SOLUCIONADO');
INSERT INTO public.configuracion (clave, valor, descripcion) VALUES ('dias_atencion', '7', 'Días para atender un ticket PENDIENTE o EN PROCESO sin equipo en TICs; después sale como atrasado');
INSERT INTO public.configuracion (clave, valor, descripcion) VALUES ('dias_sin_recibir_fin_anio', '7', 'Últimos días del año en los que no se reciben equipos (su plazo pasaría al año siguiente)');


--
-- Data for Name: directorias; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.directorias (id, nombre) OVERRIDING SYSTEM VALUE VALUES (1, 'INFRA');
INSERT INTO public.directorias (id, nombre) OVERRIDING SYSTEM VALUE VALUES (2, 'RELINTER');
INSERT INTO public.directorias (id, nombre) OVERRIDING SYSTEM VALUE VALUES (3, 'LOGISTICA');
INSERT INTO public.directorias (id, nombre) OVERRIDING SYSTEM VALUE VALUES (4, 'DIRABA');
INSERT INTO public.directorias (id, nombre) OVERRIDING SYSTEM VALUE VALUES (5, 'DIPLAN');
INSERT INTO public.directorias (id, nombre) OVERRIDING SYSTEM VALUE VALUES (6, 'RRHH');
INSERT INTO public.directorias (id, nombre) OVERRIDING SYSTEM VALUE VALUES (7, 'DIRTIC');
INSERT INTO public.directorias (id, nombre) OVERRIDING SYSTEM VALUE VALUES (8, 'DIRACE');
INSERT INTO public.directorias (id, nombre) OVERRIDING SYSTEM VALUE VALUES (9, 'DIRSIS');
INSERT INTO public.directorias (id, nombre) OVERRIDING SYSTEM VALUE VALUES (10, 'SEGRAL');
INSERT INTO public.directorias (id, nombre) OVERRIDING SYSTEM VALUE VALUES (11, 'MANTO');
INSERT INTO public.directorias (id, nombre) OVERRIDING SYSTEM VALUE VALUES (12, 'ESTMAYOR');
INSERT INTO public.directorias (id, nombre) OVERRIDING SYSTEM VALUE VALUES (13, 'CONTRATOS');
INSERT INTO public.directorias (id, nombre) OVERRIDING SYSTEM VALUE VALUES (14, 'COMSOC');
INSERT INTO public.directorias (id, nombre) OVERRIDING SYSTEM VALUE VALUES (15, 'DIRSIN');
INSERT INTO public.directorias (id, nombre) OVERRIDING SYSTEM VALUE VALUES (16, 'SANIDAD');
INSERT INTO public.directorias (id, nombre) OVERRIDING SYSTEM VALUE VALUES (17, 'DEFAEREA');
INSERT INTO public.directorias (id, nombre) OVERRIDING SYSTEM VALUE VALUES (18, 'COMGRAL');
INSERT INTO public.directorias (id, nombre) OVERRIDING SYSTEM VALUE VALUES (19, 'FINANZAS');
INSERT INTO public.directorias (id, nombre) OVERRIDING SYSTEM VALUE VALUES (20, 'JURIDICO');
INSERT INTO public.directorias (id, nombre) OVERRIDING SYSTEM VALUE VALUES (21, 'INTELIG');
INSERT INTO public.directorias (id, nombre) OVERRIDING SYSTEM VALUE VALUES (22, 'INSPEC');


--
-- Data for Name: equipos; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: equipos_eliminados; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: equipos_historial; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: equipos_movimientos; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: escalafon_nuevo; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: estados; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.estados (id, nombre, final) VALUES (3, 'EN ESPERA', false);
INSERT INTO public.estados (id, nombre, final) VALUES (4, 'ARCHIVADO', false);
INSERT INTO public.estados (id, nombre, final) VALUES (5, 'SOLUCIONADO', true);
INSERT INTO public.estados (id, nombre, final) VALUES (6, 'ANULADO', true);
INSERT INTO public.estados (id, nombre, final) VALUES (7, 'NO SOLUCIONADO', true);
INSERT INTO public.estados (id, nombre, final) VALUES (1, 'ESPERANDO ATENCIÓN', false);
INSERT INTO public.estados (id, nombre, final) VALUES (2, 'SIENDO ATENDIDO', false);


--
-- Data for Name: formatos_inventario; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.formatos_inventario (id, nombre, mapeo, actualizado_en) OVERRIDING SYSTEM VALUE VALUES (1, 'OCS Inventory', '{"ip": "IPADDR", "mac": "MACADDR", "tag": "TAG", "marca": "SMANUFACTURER", "modelo": "SMODEL", "nombre": "NAME", "serial": "SSN", "memoria": "MEMORY", "sistema": "OSNAME", "usuario": "USERID", "procesador": "PROCESSORT", "almacenamiento": "DISKSIZE"}', '2026-12-07 14:00:07.043151-05');


--
-- Data for Name: grados; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: hoja_orden_datos; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: imagenes; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: informes_tecnicos; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: ingresos; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: inventario_nuevo; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: migraciones; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.migraciones (version, aplicada_en) VALUES ('001_tablas_iniciales', '2026-12-01 22:41:23.586227-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('002_categoria_al_solucionar', '2026-12-01 22:41:23.920985-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('003_reservar_numero', '2026-12-01 22:41:24.135989-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('004_agregar_tecnico', '2026-12-01 22:41:24.373949-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('005_plazo_desde_recepcion', '2026-12-01 22:41:24.584069-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('006_plazo_desde_altas_y_avisos', '2026-12-01 22:41:24.801671-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('007_imagenes', '2026-12-01 22:41:25.024288-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('008_motivo_devolucion', '2026-12-01 22:41:25.270334-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('009_actualizar_personal', '2026-12-01 22:41:25.49189-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('010_quien_deja_equipo', '2026-12-01 22:41:25.714384-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('011_reabrir_con_equipo', '2026-12-01 22:41:26.027523-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('012_categorias_red_soporte_mantenimiento', '2026-12-01 22:41:26.232723-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('013_entrega_equipo_solucionado', '2026-12-01 22:41:26.44288-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('014_modificacion', '2026-12-01 22:41:26.666084-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('015_directoria_seccion', '2026-12-01 22:41:26.899381-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('016_abreviado_maximo_10', '2026-12-01 22:41:27.151512-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('017_administradores', '2026-12-01 22:41:27.362657-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('018_clave_temporal_y_recuperacion', '2026-12-01 22:41:27.63034-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('019_corregir_directorias', '2026-12-01 22:41:27.997517-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('020_subseccion', '2026-12-01 22:41:28.237468-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('021_actualizar_escalafon', '2026-12-01 22:41:28.591685-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('022_codigo_equipo', '2026-12-01 22:41:28.849906-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('023_ingresos_y_conservacion', '2026-12-01 22:41:29.067631-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('024_catalogo_directorias', '2026-12-01 22:41:29.292518-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('025_cedula_quien_deja_y_retira', '2026-12-01 22:41:29.554211-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('026_quitar_dirlog', '2026-12-01 22:41:29.762947-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('027_correo_y_hojas_firmadas', '2026-12-01 22:41:29.963328-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('028_hoja_escaneada_y_correo_del_tecnico', '2026-12-01 22:41:30.210231-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('029_plazo_por_estado', '2026-12-01 22:41:30.546588-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('030_quitar_correo_y_hojas_firmadas', '2026-12-01 22:41:30.74872-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('031_cierre_de_anio', '2026-12-01 22:41:30.967093-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('032_control_de_claves', '2026-12-01 22:41:31.316325-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('033_equipos', '2026-12-01 22:41:31.528001-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('034_numeracion_por_anio', '2026-12-01 22:41:31.775557-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('035_inventario_flexible', '2026-12-01 22:41:32.026436-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('036_directoria_del_equipo', '2026-12-01 22:41:32.332714-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('037_registrar_equipo', '2026-12-01 22:41:32.562111-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('038_categorias_y_corregir_categoria', '2026-12-01 22:41:32.78788-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('039_corregir_equipo_en_tics', '2026-12-01 22:41:33.006391-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('040_nombres_de_estados', '2026-12-01 22:41:33.199114-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('041_panel_de_equipos', '2026-12-01 22:41:33.391342-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('042_ficha_del_equipo', '2026-12-01 22:41:33.622499-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('043_codigo_tic', '2026-12-01 22:41:33.838728-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('044_con_responsable', '2026-12-01 22:41:34.149908-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('045_tag_y_correo', '2026-12-01 22:41:34.348707-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('046_numero_informe_tecnico', '2026-12-01 22:41:34.573888-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('047_actualizaciones', '2026-12-01 22:41:34.787183-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('048_presencia_clientes', '2026-12-01 22:41:35.011926-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('049_usuarios_solicitantes', '2026-12-01 22:41:35.236573-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('050_habilitacion_por_directoria', '2026-12-01 22:41:35.465449-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('051_rastreo_y_reemplazo', '2026-12-01 22:41:35.650974-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('052_ubicacion_independiente', '2026-12-01 22:41:35.844915-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('053_pase_de_reparto', '2026-12-01 22:41:36.181734-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('054_reparto_del_equipo_nuevo', '2026-12-01 22:41:36.382568-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('055_rotacion_clave_firma', '2026-12-01 22:41:36.57299-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('056_cedula_del_tecnico', '2026-12-01 22:41:36.784267-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('057_administrador_maestro', '2026-12-01 22:41:36.976643-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('058_registro_de_actividad', '2026-12-01 22:41:37.185436-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('059_firmas_de_la_orden', '2026-12-01 22:41:37.397726-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('060_cedula_en_firmas_de_la_orden', '2026-12-01 22:41:37.594565-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('061_encerar_sistema', '2026-12-01 22:41:37.791132-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('062_desbloquear_encerado', '2026-12-01 22:41:38.112254-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('063_numeracion_por_reparto', '2026-12-01 22:41:38.309376-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('064_reservas_por_reparto', '2026-12-01 22:41:38.542148-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('065_reserva_con_siglas', '2026-12-01 22:41:38.74437-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('066_actividad_con_identidad', '2026-12-01 22:41:38.933475-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('067_prioridad', '2026-12-01 22:41:39.131467-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('068_ubicacion_ninguna', '2026-12-02 23:00:00-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('069_categorias_por_tipo_de_problema', '2026-12-02 23:30:00-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('070_eliminar_tecnico', '2026-12-03 00:01:58.964963-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('071_parque_por_reparto', '2026-12-07 14:00:07.043151-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('072_control_de_pcs', '2026-12-07 17:11:34.407247-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('073_eliminar_pc_de_la_lista', '2026-12-07 17:18:49.178739-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('074_deshacer_carga', '2026-12-07 21:15:24.837491-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('075_pases', '2026-12-07 21:15:24.967375-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('076_reparto_de_trabajo', '2026-12-08 09:04:18.336763-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('077_quitar_cuenta_del_portal', '2026-12-09 09:02:30.62263-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('078_eliminar_equipo', '2026-12-09 09:49:36.87916-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('079_datos_de_la_hoja', '2026-12-09 10:59:15.775666-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('080_firma_del_informe_tecnico', '2026-12-09 11:28:58.636984-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('081_equipos_libres_escalafon', '2026-12-09 22:44:04.067475-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('082_datos_fijos_del_informe', '2026-12-09 23:36:02.778972-05');
INSERT INTO public.migraciones (version, aplicada_en) VALUES ('083_registro_de_informes', '2026-12-10 00:01:27.979986-05');


--
-- Data for Name: numeracion_anual; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: numeracion_informes; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: pases; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: pcs_bloqueadas; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: personal; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: personal_historial; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: presencia_clientes; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: repartos; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: secciones; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (1, 8, 'ABASTEC');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (2, 22, 'ASUNINTERN');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (3, 14, 'ESTRATEG');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (4, 19, 'CONTABILID');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (5, 10, 'ARCHIVO');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (6, 1, 'CONTABILID');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (7, 22, 'CONTROL');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (8, 8, 'FINANZAS');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (9, 6, 'EMPLEO');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (10, 20, 'PATROCINIO');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (11, 8, 'SEGMILITAR');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (12, 3, 'COMPRAS');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (13, 9, 'AMBIENTAL');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (14, 20, 'ASESLEGAL');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (15, 6, 'ARCHIVO');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (16, 19, 'CONTBIENES');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (17, 2, 'ASISTENCIA');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (18, 6, 'DDHH');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (19, 6, 'REGISTROS');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (20, 16, 'CONTABILID');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (21, 19, 'GESTION');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (22, 11, 'SUPERV');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (23, 6, 'UATH');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (24, 15, 'SALUDOCUP');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (25, 13, 'SEGUROS');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (26, 8, 'INFRA');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (27, 16, 'ESTADISTIC');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (28, 8, 'COMPRAS');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (29, 21, 'CONTRAINT');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (30, 5, 'PLANIF');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (31, 21, 'ALISTAM');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (32, 8, 'PERSONAL');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (33, 19, 'PRESUPUEST');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (34, 11, 'EJECUCION');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (35, 11, 'ARMAMENTO');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (36, 16, 'GESTION');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (37, 7, 'DESARROLLO');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (38, 19, 'TESORERIA');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (39, 3, 'UCP');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (40, 6, 'GESTION');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (41, 21, 'PRODUCCION');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (42, 3, 'GESTION');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (43, 15, 'DESARROLLO');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (44, 8, 'GESTION');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (45, 14, 'GESTION');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (46, 22, 'SEGUIM');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (47, 9, 'INVESTIGAC');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (48, 14, 'PROTOCOLO');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (49, 5, 'EVALUACION');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (50, 8, 'TICS');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (51, 11, 'SOPORTE');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (52, 19, 'EVALUACION');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (53, 6, 'USSO');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (54, 1, 'FISCALIZAC');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (55, 16, 'MEDICINA');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (56, 8, 'TRANSPORTE');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (57, 9, 'SEGOPERAC');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (58, 6, 'EVALUACION');
INSERT INTO public.secciones (id, directoria_id, nombre) OVERRIDING SYSTEM VALUE VALUES (59, 5, 'SEGUIM');


--
-- Data for Name: subsecciones; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.subsecciones (id, seccion_id, nombre) OVERRIDING SYSTEM VALUE VALUES (1, 12, 'EVALUACION');
INSERT INTO public.subsecciones (id, seccion_id, nombre) OVERRIDING SYSTEM VALUE VALUES (2, 12, 'PLANIF');
INSERT INTO public.subsecciones (id, seccion_id, nombre) OVERRIDING SYSTEM VALUE VALUES (3, 12, 'PRECONTRAC');
INSERT INTO public.subsecciones (id, seccion_id, nombre) OVERRIDING SYSTEM VALUE VALUES (4, 12, 'SEGUIM');
INSERT INTO public.subsecciones (id, seccion_id, nombre) OVERRIDING SYSTEM VALUE VALUES (5, 28, 'CONTRACT');
INSERT INTO public.subsecciones (id, seccion_id, nombre) OVERRIDING SYSTEM VALUE VALUES (6, 28, 'PLANIF');
INSERT INTO public.subsecciones (id, seccion_id, nombre) OVERRIDING SYSTEM VALUE VALUES (7, 28, 'PRECONTRAC');
INSERT INTO public.subsecciones (id, seccion_id, nombre) OVERRIDING SYSTEM VALUE VALUES (8, 28, 'SEGUIM');


--
-- Data for Name: tecnicos; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: ticket_historial; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: ticket_reservas; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: tickets; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: transiciones; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.transiciones (desde, hacia) VALUES (1, 2);
INSERT INTO public.transiciones (desde, hacia) VALUES (1, 5);
INSERT INTO public.transiciones (desde, hacia) VALUES (1, 6);
INSERT INTO public.transiciones (desde, hacia) VALUES (2, 3);
INSERT INTO public.transiciones (desde, hacia) VALUES (2, 5);
INSERT INTO public.transiciones (desde, hacia) VALUES (2, 6);
INSERT INTO public.transiciones (desde, hacia) VALUES (3, 2);
INSERT INTO public.transiciones (desde, hacia) VALUES (3, 4);
INSERT INTO public.transiciones (desde, hacia) VALUES (4, 2);
INSERT INTO public.transiciones (desde, hacia) VALUES (2, 4);
INSERT INTO public.transiciones (desde, hacia) VALUES (1, 4);
INSERT INTO public.transiciones (desde, hacia) VALUES (5, 2);
INSERT INTO public.transiciones (desde, hacia) VALUES (4, 7);
INSERT INTO public.transiciones (desde, hacia) VALUES (1, 7);
INSERT INTO public.transiciones (desde, hacia) VALUES (2, 7);
INSERT INTO public.transiciones (desde, hacia) VALUES (3, 7);


--
-- Data for Name: ubicaciones; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.ubicaciones (id, nombre, activa, creado_en) OVERRIDING SYSTEM VALUE VALUES (1, 'BODEGA TICS', true, '2026-12-01 22:41:33.391342-05');


--
-- Data for Name: usuarios_solicitantes; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: versiones_app; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: versiones_app_partes; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Name: actividad_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.actividad_id_seq', 1, false);


--
-- Name: administradores_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.administradores_id_seq', 1, true);


--
-- Name: cargas_escalafon_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.cargas_escalafon_id_seq', 1, true);


--
-- Name: cargas_inventario_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.cargas_inventario_id_seq', 1, false);


--
-- Name: catalogo_historial_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.catalogo_historial_id_seq', 1, false);


--
-- Name: categorias_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.categorias_id_seq', 16, true);


--
-- Name: claves_firma_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.claves_firma_id_seq', 1, false);


--
-- Name: directorias_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.directorias_id_seq', 22, true);


--
-- Name: equipos_codigo_tic_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.equipos_codigo_tic_seq', 1, false);


--
-- Name: equipos_eliminados_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.equipos_eliminados_id_seq', 1, false);


--
-- Name: equipos_historial_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.equipos_historial_id_seq', 1, false);


--
-- Name: equipos_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.equipos_id_seq', 1, false);


--
-- Name: equipos_movimientos_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.equipos_movimientos_id_seq', 1, false);


--
-- Name: formatos_inventario_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.formatos_inventario_id_seq', 1, true);


--
-- Name: grados_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.grados_id_seq', 1, false);


--
-- Name: informes_tecnicos_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.informes_tecnicos_id_seq', 2, true);


--
-- Name: ingresos_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.ingresos_id_seq', 1, false);


--
-- Name: pases_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.pases_id_seq', 1, false);


--
-- Name: pcs_bloqueadas_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.pcs_bloqueadas_id_seq', 1, false);


--
-- Name: personal_historial_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.personal_historial_id_seq', 1, false);


--
-- Name: repartos_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.repartos_id_seq', 1, false);


--
-- Name: secciones_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.secciones_id_seq', 59, true);


--
-- Name: subsecciones_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.subsecciones_id_seq', 8, true);


--
-- Name: tecnicos_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.tecnicos_id_seq', 1, false);


--
-- Name: ticket_historial_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.ticket_historial_id_seq', 1, false);


--
-- Name: tickets_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.tickets_id_seq', 1, false);


--
-- Name: ubicaciones_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.ubicaciones_id_seq', 1, true);


--
-- Name: usuarios_solicitantes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.usuarios_solicitantes_id_seq', 1, false);


--
-- Name: versiones_app_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.versiones_app_id_seq', 1, false);


--
-- Name: actividad actividad_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.actividad
    ADD CONSTRAINT actividad_pkey PRIMARY KEY (id);


--
-- Name: administradores administradores_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.administradores
    ADD CONSTRAINT administradores_pkey PRIMARY KEY (id);


--
-- Name: administradores administradores_usuario_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.administradores
    ADD CONSTRAINT administradores_usuario_key UNIQUE (usuario);


--
-- Name: cargas_escalafon_detalle cargas_escalafon_detalle_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cargas_escalafon_detalle
    ADD CONSTRAINT cargas_escalafon_detalle_pkey PRIMARY KEY (carga_id, cedula);


--
-- Name: cargas_escalafon cargas_escalafon_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cargas_escalafon
    ADD CONSTRAINT cargas_escalafon_pkey PRIMARY KEY (id);


--
-- Name: cargas_inventario_detalle cargas_inventario_detalle_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cargas_inventario_detalle
    ADD CONSTRAINT cargas_inventario_detalle_pkey PRIMARY KEY (carga_id, equipo_id);


--
-- Name: cargas_inventario cargas_inventario_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cargas_inventario
    ADD CONSTRAINT cargas_inventario_pkey PRIMARY KEY (id);


--
-- Name: catalogo_historial catalogo_historial_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.catalogo_historial
    ADD CONSTRAINT catalogo_historial_pkey PRIMARY KEY (id);


--
-- Name: categorias categorias_nombre_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categorias
    ADD CONSTRAINT categorias_nombre_key UNIQUE (nombre);


--
-- Name: categorias categorias_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categorias
    ADD CONSTRAINT categorias_pkey PRIMARY KEY (id);


--
-- Name: cierres_anio cierres_anio_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cierres_anio
    ADD CONSTRAINT cierres_anio_pkey PRIMARY KEY (anio);


--
-- Name: claves_firma claves_firma_clave_publica_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.claves_firma
    ADD CONSTRAINT claves_firma_clave_publica_key UNIQUE (clave_publica);


--
-- Name: claves_firma claves_firma_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.claves_firma
    ADD CONSTRAINT claves_firma_pkey PRIMARY KEY (id);


--
-- Name: configuracion configuracion_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.configuracion
    ADD CONSTRAINT configuracion_pkey PRIMARY KEY (clave);


--
-- Name: directorias directorias_nombre_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.directorias
    ADD CONSTRAINT directorias_nombre_key UNIQUE (nombre);


--
-- Name: directorias directorias_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.directorias
    ADD CONSTRAINT directorias_pkey PRIMARY KEY (id);


--
-- Name: equipos equipos_codigo_tic_unico; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipos
    ADD CONSTRAINT equipos_codigo_tic_unico UNIQUE (codigo_tic);


--
-- Name: equipos equipos_codigo_unico; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipos
    ADD CONSTRAINT equipos_codigo_unico UNIQUE (codigo);


--
-- Name: equipos_eliminados equipos_eliminados_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipos_eliminados
    ADD CONSTRAINT equipos_eliminados_pkey PRIMARY KEY (id);


--
-- Name: equipos_historial equipos_historial_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipos_historial
    ADD CONSTRAINT equipos_historial_pkey PRIMARY KEY (id);


--
-- Name: equipos_movimientos equipos_movimientos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipos_movimientos
    ADD CONSTRAINT equipos_movimientos_pkey PRIMARY KEY (id);


--
-- Name: equipos equipos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipos
    ADD CONSTRAINT equipos_pkey PRIMARY KEY (id);


--
-- Name: escalafon_nuevo escalafon_nuevo_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.escalafon_nuevo
    ADD CONSTRAINT escalafon_nuevo_pkey PRIMARY KEY (carga_id, cedula);


--
-- Name: estados estados_nombre_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.estados
    ADD CONSTRAINT estados_nombre_key UNIQUE (nombre);


--
-- Name: estados estados_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.estados
    ADD CONSTRAINT estados_pkey PRIMARY KEY (id);


--
-- Name: formatos_inventario formatos_inventario_nombre_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.formatos_inventario
    ADD CONSTRAINT formatos_inventario_nombre_key UNIQUE (nombre);


--
-- Name: formatos_inventario formatos_inventario_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.formatos_inventario
    ADD CONSTRAINT formatos_inventario_pkey PRIMARY KEY (id);


--
-- Name: grados grados_nombre_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.grados
    ADD CONSTRAINT grados_nombre_key UNIQUE (nombre);


--
-- Name: grados grados_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.grados
    ADD CONSTRAINT grados_pkey PRIMARY KEY (id);


--
-- Name: hoja_orden_datos hoja_orden_datos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hoja_orden_datos
    ADD CONSTRAINT hoja_orden_datos_pkey PRIMARY KEY (ticket_id);


--
-- Name: imagenes imagenes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.imagenes
    ADD CONSTRAINT imagenes_pkey PRIMARY KEY (clave);


--
-- Name: informes_tecnicos informes_tecnicos_anio_numero_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.informes_tecnicos
    ADD CONSTRAINT informes_tecnicos_anio_numero_key UNIQUE (anio, numero);


--
-- Name: informes_tecnicos informes_tecnicos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.informes_tecnicos
    ADD CONSTRAINT informes_tecnicos_pkey PRIMARY KEY (id);


--
-- Name: ingresos ingresos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ingresos
    ADD CONSTRAINT ingresos_pkey PRIMARY KEY (id);


--
-- Name: inventario_nuevo inventario_nuevo_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inventario_nuevo
    ADD CONSTRAINT inventario_nuevo_pkey PRIMARY KEY (carga_id, fila);


--
-- Name: migraciones migraciones_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.migraciones
    ADD CONSTRAINT migraciones_pkey PRIMARY KEY (version);


--
-- Name: numeracion_anual numeracion_anual_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.numeracion_anual
    ADD CONSTRAINT numeracion_anual_pkey PRIMARY KEY (reparto_id, anio);


--
-- Name: numeracion_informes numeracion_informes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.numeracion_informes
    ADD CONSTRAINT numeracion_informes_pkey PRIMARY KEY (anio);


--
-- Name: pases pases_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pases
    ADD CONSTRAINT pases_pkey PRIMARY KEY (id);


--
-- Name: pcs_bloqueadas pcs_bloqueadas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pcs_bloqueadas
    ADD CONSTRAINT pcs_bloqueadas_pkey PRIMARY KEY (id);


--
-- Name: personal_historial personal_historial_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personal_historial
    ADD CONSTRAINT personal_historial_pkey PRIMARY KEY (id);


--
-- Name: personal personal_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personal
    ADD CONSTRAINT personal_pkey PRIMARY KEY (cedula);


--
-- Name: presencia_clientes presencia_clientes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.presencia_clientes
    ADD CONSTRAINT presencia_clientes_pkey PRIMARY KEY (cliente_id);


--
-- Name: repartos repartos_nombre_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.repartos
    ADD CONSTRAINT repartos_nombre_key UNIQUE (nombre);


--
-- Name: repartos repartos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.repartos
    ADD CONSTRAINT repartos_pkey PRIMARY KEY (id);


--
-- Name: secciones secciones_directoria_id_nombre_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.secciones
    ADD CONSTRAINT secciones_directoria_id_nombre_key UNIQUE (directoria_id, nombre);


--
-- Name: secciones secciones_id_directoria_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.secciones
    ADD CONSTRAINT secciones_id_directoria_id_key UNIQUE (id, directoria_id);


--
-- Name: secciones secciones_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.secciones
    ADD CONSTRAINT secciones_pkey PRIMARY KEY (id);


--
-- Name: subsecciones subsecciones_id_seccion_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subsecciones
    ADD CONSTRAINT subsecciones_id_seccion_id_key UNIQUE (id, seccion_id);


--
-- Name: subsecciones subsecciones_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subsecciones
    ADD CONSTRAINT subsecciones_pkey PRIMARY KEY (id);


--
-- Name: subsecciones subsecciones_seccion_id_nombre_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subsecciones
    ADD CONSTRAINT subsecciones_seccion_id_nombre_key UNIQUE (seccion_id, nombre);


--
-- Name: tecnicos tecnicos_cedula_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tecnicos
    ADD CONSTRAINT tecnicos_cedula_key UNIQUE (cedula);


--
-- Name: tecnicos tecnicos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tecnicos
    ADD CONSTRAINT tecnicos_pkey PRIMARY KEY (id);


--
-- Name: ticket_historial ticket_historial_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ticket_historial
    ADD CONSTRAINT ticket_historial_pkey PRIMARY KEY (id);


--
-- Name: ticket_reservas ticket_reservas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ticket_reservas
    ADD CONSTRAINT ticket_reservas_pkey PRIMARY KEY (numero);


--
-- Name: ticket_reservas ticket_reservas_reparto_anio_numero; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ticket_reservas
    ADD CONSTRAINT ticket_reservas_reparto_anio_numero UNIQUE (reparto_id, anio, numero_anual);


--
-- Name: tickets tickets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_pkey PRIMARY KEY (id);


--
-- Name: tickets tickets_reparto_anio_numero; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_reparto_anio_numero UNIQUE (reparto_id, anio, numero);


--
-- Name: transiciones transiciones_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.transiciones
    ADD CONSTRAINT transiciones_pkey PRIMARY KEY (desde, hacia);


--
-- Name: ubicaciones ubicaciones_nombre_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ubicaciones
    ADD CONSTRAINT ubicaciones_nombre_key UNIQUE (nombre);


--
-- Name: ubicaciones ubicaciones_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ubicaciones
    ADD CONSTRAINT ubicaciones_pkey PRIMARY KEY (id);


--
-- Name: usuarios_solicitantes usuarios_solicitantes_cedula_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios_solicitantes
    ADD CONSTRAINT usuarios_solicitantes_cedula_key UNIQUE (cedula);


--
-- Name: usuarios_solicitantes usuarios_solicitantes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios_solicitantes
    ADD CONSTRAINT usuarios_solicitantes_pkey PRIMARY KEY (id);


--
-- Name: versiones_app_partes versiones_app_partes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.versiones_app_partes
    ADD CONSTRAINT versiones_app_partes_pkey PRIMARY KEY (version_id, n);


--
-- Name: versiones_app versiones_app_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.versiones_app
    ADD CONSTRAINT versiones_app_pkey PRIMARY KEY (id);


--
-- Name: versiones_app versiones_app_version_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.versiones_app
    ADD CONSTRAINT versiones_app_version_key UNIQUE (version);


--
-- Name: actividad_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX actividad_fecha ON public.actividad USING btree (fecha);


--
-- Name: equipos_directoria; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX equipos_directoria ON public.equipos USING btree (directoria_id);


--
-- Name: equipos_historial_equipo_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX equipos_historial_equipo_id_idx ON public.equipos_historial USING btree (equipo_id);


--
-- Name: equipos_mac; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX equipos_mac ON public.equipos USING btree (mac);


--
-- Name: equipos_mac_limpia; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX equipos_mac_limpia ON public.equipos USING btree (public.mac_limpia((mac)::text));


--
-- Name: equipos_movimientos_equipo_id_fecha_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX equipos_movimientos_equipo_id_fecha_idx ON public.equipos_movimientos USING btree (equipo_id, fecha);


--
-- Name: equipos_nombre; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX equipos_nombre ON public.equipos USING btree (upper((nombre)::text));


--
-- Name: equipos_reparto; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX equipos_reparto ON public.equipos USING btree (reparto_id);


--
-- Name: equipos_responsable; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX equipos_responsable ON public.equipos USING btree (responsable_cedula);


--
-- Name: equipos_serial; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX equipos_serial ON public.equipos USING btree (serial);


--
-- Name: equipos_ubicacion; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX equipos_ubicacion ON public.equipos USING btree (ubicacion_id);


--
-- Name: ingresos_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ingresos_fecha ON public.ingresos USING btree (fecha);


--
-- Name: pase_en_tramite_unico; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX pase_en_tramite_unico ON public.pases USING btree (cedula) WHERE ((estado)::text = 'EN TRÁMITE'::text);


--
-- Name: pcs_bloqueadas_vigente; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX pcs_bloqueadas_vigente ON public.pcs_bloqueadas USING btree (upper((nombre)::text)) WHERE (permitida_en IS NULL);


--
-- Name: personal_historial_cedula_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX personal_historial_cedula_idx ON public.personal_historial USING btree (cedula);


--
-- Name: tecnicos_nombre_unico; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX tecnicos_nombre_unico ON public.tecnicos USING btree (nombres);


--
-- Name: ticket_historial_ticket_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ticket_historial_ticket_id_idx ON public.ticket_historial USING btree (ticket_id);


--
-- Name: tickets_categoria_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX tickets_categoria_id_idx ON public.tickets USING btree (categoria_id);


--
-- Name: tickets_cedula_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX tickets_cedula_idx ON public.tickets USING btree (cedula);


--
-- Name: tickets_creado_en_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX tickets_creado_en_idx ON public.tickets USING btree (creado_en);


--
-- Name: tickets_equipo_codigo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX tickets_equipo_codigo ON public.tickets USING btree (equipo_codigo) WHERE (equipo_codigo IS NOT NULL);


--
-- Name: tickets_estado_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX tickets_estado_id_idx ON public.tickets USING btree (estado_id);


--
-- Name: equipos equipos_codigo_tic_fijo; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER equipos_codigo_tic_fijo BEFORE UPDATE OF codigo_tic ON public.equipos FOR EACH ROW EXECUTE FUNCTION public.codigo_tic_fijo();


--
-- Name: imagenes imagenes_validar; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER imagenes_validar BEFORE INSERT OR UPDATE ON public.imagenes FOR EACH ROW EXECUTE FUNCTION public.imagenes_validar();


--
-- Name: personal personal_cierra_pase; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER personal_cierra_pase AFTER UPDATE OF reparto_id ON public.personal FOR EACH ROW WHEN ((old.reparto_id IS DISTINCT FROM new.reparto_id)) EXECUTE FUNCTION public.cerrar_pase_al_llegar();


--
-- Name: administradores queda_un_maestro; Type: TRIGGER; Schema: public; Owner: -
--

CREATE CONSTRAINT TRIGGER queda_un_maestro AFTER DELETE OR UPDATE OF maestro, activo ON public.administradores DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.revisar_queda_maestro();


--
-- Name: tickets tickets_antes; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER tickets_antes BEFORE INSERT OR UPDATE ON public.tickets FOR EACH ROW EXECUTE FUNCTION public.tickets_antes();


--
-- Name: tickets tickets_cedulas_equipo; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER tickets_cedulas_equipo BEFORE INSERT OR UPDATE ON public.tickets FOR EACH ROW EXECUTE FUNCTION public.tickets_cedulas_equipo();


--
-- Name: tickets tickets_despues; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER tickets_despues AFTER INSERT OR UPDATE ON public.tickets FOR EACH ROW EXECUTE FUNCTION public.tickets_despues();


--
-- Name: tickets tickets_fin_de_anio; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER tickets_fin_de_anio BEFORE INSERT OR UPDATE ON public.tickets FOR EACH ROW EXECUTE FUNCTION public.tickets_fin_de_anio();


--
-- Name: tickets tickets_numero_anual; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER tickets_numero_anual BEFORE INSERT ON public.tickets FOR EACH ROW EXECUTE FUNCTION public.tickets_numero_anual();


--
-- Name: tickets tickets_numero_fijo; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER tickets_numero_fijo BEFORE UPDATE OF anio, numero ON public.tickets FOR EACH ROW EXECUTE FUNCTION public.tickets_numero_fijo();


--
-- Name: tickets tickets_persona_vigente; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER tickets_persona_vigente BEFORE INSERT ON public.tickets FOR EACH ROW EXECUTE FUNCTION public.exigir_persona_vigente();


--
-- Name: tickets tickets_prioridad; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER tickets_prioridad BEFORE INSERT OR UPDATE OF prioridad, caso_prioritario ON public.tickets FOR EACH ROW EXECUTE FUNCTION public.tickets_prioridad();


--
-- Name: tickets tickets_reparto_fijo; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER tickets_reparto_fijo BEFORE UPDATE OF reparto_id ON public.tickets FOR EACH ROW EXECUTE FUNCTION public.tickets_reparto_fijo();


--
-- Name: administradores administradores_reparto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.administradores
    ADD CONSTRAINT administradores_reparto_id_fkey FOREIGN KEY (reparto_id) REFERENCES public.repartos(id);


--
-- Name: cargas_escalafon_detalle cargas_escalafon_detalle_carga_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cargas_escalafon_detalle
    ADD CONSTRAINT cargas_escalafon_detalle_carga_id_fkey FOREIGN KEY (carga_id) REFERENCES public.cargas_escalafon(id);


--
-- Name: cargas_inventario_detalle cargas_inventario_detalle_carga_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cargas_inventario_detalle
    ADD CONSTRAINT cargas_inventario_detalle_carga_id_fkey FOREIGN KEY (carga_id) REFERENCES public.cargas_inventario(id) ON DELETE CASCADE;


--
-- Name: cargas_inventario cargas_inventario_reparto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cargas_inventario
    ADD CONSTRAINT cargas_inventario_reparto_id_fkey FOREIGN KEY (reparto_id) REFERENCES public.repartos(id);


--
-- Name: equipos equipo_seccion_de_su_directoria; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipos
    ADD CONSTRAINT equipo_seccion_de_su_directoria FOREIGN KEY (seccion_id, directoria_id) REFERENCES public.secciones(id, directoria_id);


--
-- Name: equipos equipos_directoria_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipos
    ADD CONSTRAINT equipos_directoria_id_fkey FOREIGN KEY (directoria_id) REFERENCES public.directorias(id);


--
-- Name: equipos_historial equipos_historial_equipo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipos_historial
    ADD CONSTRAINT equipos_historial_equipo_id_fkey FOREIGN KEY (equipo_id) REFERENCES public.equipos(id);


--
-- Name: equipos_movimientos equipos_movimientos_equipo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipos_movimientos
    ADD CONSTRAINT equipos_movimientos_equipo_id_fkey FOREIGN KEY (equipo_id) REFERENCES public.equipos(id);


--
-- Name: equipos equipos_reparto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipos
    ADD CONSTRAINT equipos_reparto_id_fkey FOREIGN KEY (reparto_id) REFERENCES public.repartos(id);


--
-- Name: equipos equipos_responsable_cedula_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipos
    ADD CONSTRAINT equipos_responsable_cedula_fkey FOREIGN KEY (responsable_cedula) REFERENCES public.personal(cedula);


--
-- Name: equipos equipos_ubicacion_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipos
    ADD CONSTRAINT equipos_ubicacion_id_fkey FOREIGN KEY (ubicacion_id) REFERENCES public.ubicaciones(id);


--
-- Name: escalafon_nuevo escalafon_nuevo_carga_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.escalafon_nuevo
    ADD CONSTRAINT escalafon_nuevo_carga_id_fkey FOREIGN KEY (carga_id) REFERENCES public.cargas_escalafon(id) ON DELETE CASCADE;


--
-- Name: hoja_orden_datos hoja_orden_datos_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hoja_orden_datos
    ADD CONSTRAINT hoja_orden_datos_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id) ON DELETE CASCADE;


--
-- Name: inventario_nuevo inventario_nuevo_carga_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inventario_nuevo
    ADD CONSTRAINT inventario_nuevo_carga_id_fkey FOREIGN KEY (carga_id) REFERENCES public.cargas_inventario(id) ON DELETE CASCADE;


--
-- Name: inventario_nuevo inventario_nuevo_equipo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inventario_nuevo
    ADD CONSTRAINT inventario_nuevo_equipo_id_fkey FOREIGN KEY (equipo_id) REFERENCES public.equipos(id);


--
-- Name: numeracion_anual numeracion_anual_reparto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.numeracion_anual
    ADD CONSTRAINT numeracion_anual_reparto_id_fkey FOREIGN KEY (reparto_id) REFERENCES public.repartos(id);


--
-- Name: pases pases_destino_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pases
    ADD CONSTRAINT pases_destino_id_fkey FOREIGN KEY (destino_id) REFERENCES public.repartos(id);


--
-- Name: pases pases_origen_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pases
    ADD CONSTRAINT pases_origen_id_fkey FOREIGN KEY (origen_id) REFERENCES public.repartos(id);


--
-- Name: pcs_bloqueadas pcs_bloqueadas_cliente_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pcs_bloqueadas
    ADD CONSTRAINT pcs_bloqueadas_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES public.presencia_clientes(cliente_id);


--
-- Name: personal personal_directoria_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personal
    ADD CONSTRAINT personal_directoria_id_fkey FOREIGN KEY (directoria_id) REFERENCES public.directorias(id);


--
-- Name: personal personal_grado_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personal
    ADD CONSTRAINT personal_grado_id_fkey FOREIGN KEY (grado_id) REFERENCES public.grados(id);


--
-- Name: personal_historial personal_historial_cedula_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personal_historial
    ADD CONSTRAINT personal_historial_cedula_fkey FOREIGN KEY (cedula) REFERENCES public.personal(cedula);


--
-- Name: personal_historial personal_historial_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personal_historial
    ADD CONSTRAINT personal_historial_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id);


--
-- Name: personal personal_reparto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personal
    ADD CONSTRAINT personal_reparto_id_fkey FOREIGN KEY (reparto_id) REFERENCES public.repartos(id);


--
-- Name: personal seccion_de_su_directoria; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personal
    ADD CONSTRAINT seccion_de_su_directoria FOREIGN KEY (seccion_id, directoria_id) REFERENCES public.secciones(id, directoria_id);


--
-- Name: secciones secciones_directoria_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.secciones
    ADD CONSTRAINT secciones_directoria_id_fkey FOREIGN KEY (directoria_id) REFERENCES public.directorias(id);


--
-- Name: personal subseccion_de_su_seccion; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personal
    ADD CONSTRAINT subseccion_de_su_seccion FOREIGN KEY (subseccion_id, seccion_id) REFERENCES public.subsecciones(id, seccion_id);


--
-- Name: subsecciones subsecciones_seccion_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subsecciones
    ADD CONSTRAINT subsecciones_seccion_id_fkey FOREIGN KEY (seccion_id) REFERENCES public.secciones(id);


--
-- Name: tecnicos tecnicos_cedula_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tecnicos
    ADD CONSTRAINT tecnicos_cedula_fkey FOREIGN KEY (cedula) REFERENCES public.personal(cedula);


--
-- Name: tecnicos tecnicos_reparto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tecnicos
    ADD CONSTRAINT tecnicos_reparto_id_fkey FOREIGN KEY (reparto_id) REFERENCES public.repartos(id);


--
-- Name: ticket_historial ticket_historial_estado_anterior_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ticket_historial
    ADD CONSTRAINT ticket_historial_estado_anterior_fkey FOREIGN KEY (estado_anterior) REFERENCES public.estados(id);


--
-- Name: ticket_historial ticket_historial_estado_nuevo_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ticket_historial
    ADD CONSTRAINT ticket_historial_estado_nuevo_fkey FOREIGN KEY (estado_nuevo) REFERENCES public.estados(id);


--
-- Name: ticket_historial ticket_historial_tecnico_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ticket_historial
    ADD CONSTRAINT ticket_historial_tecnico_id_fkey FOREIGN KEY (tecnico_id) REFERENCES public.tecnicos(id);


--
-- Name: ticket_historial ticket_historial_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ticket_historial
    ADD CONSTRAINT ticket_historial_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id);


--
-- Name: ticket_reservas ticket_reservas_reparto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ticket_reservas
    ADD CONSTRAINT ticket_reservas_reparto_id_fkey FOREIGN KEY (reparto_id) REFERENCES public.repartos(id);


--
-- Name: tickets tickets_categoria_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_categoria_id_fkey FOREIGN KEY (categoria_id) REFERENCES public.categorias(id);


--
-- Name: tickets tickets_cedula_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_cedula_fkey FOREIGN KEY (cedula) REFERENCES public.personal(cedula);


--
-- Name: tickets tickets_estado_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_estado_id_fkey FOREIGN KEY (estado_id) REFERENCES public.estados(id);


--
-- Name: tickets tickets_reparto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_reparto_id_fkey FOREIGN KEY (reparto_id) REFERENCES public.repartos(id);


--
-- Name: tickets tickets_tecnico_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_tecnico_id_fkey FOREIGN KEY (tecnico_id) REFERENCES public.tecnicos(id);


--
-- Name: transiciones transiciones_desde_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.transiciones
    ADD CONSTRAINT transiciones_desde_fkey FOREIGN KEY (desde) REFERENCES public.estados(id);


--
-- Name: transiciones transiciones_hacia_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.transiciones
    ADD CONSTRAINT transiciones_hacia_fkey FOREIGN KEY (hacia) REFERENCES public.estados(id);


--
-- Name: usuarios_solicitantes usuarios_solicitantes_cedula_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios_solicitantes
    ADD CONSTRAINT usuarios_solicitantes_cedula_fkey FOREIGN KEY (cedula) REFERENCES public.personal(cedula) ON DELETE CASCADE;


--
-- Name: versiones_app_partes versiones_app_partes_version_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.versiones_app_partes
    ADD CONSTRAINT versiones_app_partes_version_id_fkey FOREIGN KEY (version_id) REFERENCES public.versiones_app(id) ON DELETE CASCADE;


--
-- Name: FUNCTION activar_administrador(p_id integer, p_activo boolean, p_quien integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.activar_administrador(p_id integer, p_activo boolean, p_quien integer) FROM PUBLIC;


--
-- Name: FUNCTION activar_solicitante(p_id integer, p_activo boolean); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.activar_solicitante(p_id integer, p_activo boolean) FROM PUBLIC;


--
-- Name: FUNCTION activar_tecnico(p_id integer, p_activo boolean); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.activar_tecnico(p_id integer, p_activo boolean) FROM PUBLIC;


--
-- Name: FUNCTION administrador_es_maestro(p_id integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.administrador_es_maestro(p_id integer) FROM PUBLIC;


--
-- Name: FUNCTION administradores_maestros(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.administradores_maestros() FROM PUBLIC;


--
-- Name: FUNCTION agregar_ubicacion(p_nombre text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.agregar_ubicacion(p_nombre text) FROM PUBLIC;


--
-- Name: FUNCTION anotar_movimiento(p_equipo integer, p_tipo text, p_de text, p_de_cedula text, p_motivo text, p_usuario text, p_pc text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.anotar_movimiento(p_equipo integer, p_tipo text, p_de text, p_de_cedula text, p_motivo text, p_usuario text, p_pc text) FROM PUBLIC;


--
-- Name: FUNCTION anular_pase(p_pase integer, p_motivo text, p_usuario text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.anular_pase(p_pase integer, p_motivo text, p_usuario text) FROM PUBLIC;


--
-- Name: FUNCTION aplicar_escalafon(p_carga integer, p_confirmar_pocos boolean); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.aplicar_escalafon(p_carga integer, p_confirmar_pocos boolean) FROM PUBLIC;


--
-- Name: FUNCTION aplicar_inventario(p_carga integer, p_mover boolean); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.aplicar_inventario(p_carga integer, p_mover boolean) FROM PUBLIC;


--
-- Name: FUNCTION asignar_responsable(p_equipo integer, p_cedula text, p_pc text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.asignar_responsable(p_equipo integer, p_cedula text, p_pc text) FROM PUBLIC;


--
-- Name: FUNCTION bloquear_encerado(p_quien integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.bloquear_encerado(p_quien integer) FROM PUBLIC;


--
-- Name: FUNCTION bloquear_pc(p_id text, p_quien integer, p_motivo text, p_esta_pc text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.bloquear_pc(p_id text, p_quien integer, p_motivo text, p_esta_pc text) FROM PUBLIC;


--
-- Name: FUNCTION bloqueo_de_pc(p_id text, p_nombre text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.bloqueo_de_pc(p_id text, p_nombre text) FROM PUBLIC;


--
-- Name: FUNCTION cambiar_clave_solicitante(p_id integer, p_actual text, p_nueva text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.cambiar_clave_solicitante(p_id integer, p_actual text, p_nueva text) FROM PUBLIC;


--
-- Name: FUNCTION cambiar_clave_tecnico(p_id integer, p_actual text, p_nueva text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.cambiar_clave_tecnico(p_id integer, p_actual text, p_nueva text) FROM PUBLIC;


--
-- Name: FUNCTION cambiar_reparto_trabajo(p_rol text, p_id integer, p_reparto integer, p_quien integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.cambiar_reparto_trabajo(p_rol text, p_id integer, p_reparto integer, p_quien integer) FROM PUBLIC;


--
-- Name: FUNCTION cambiar_tipo_administrador(p_id integer, p_maestro boolean, p_quien integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.cambiar_tipo_administrador(p_id integer, p_maestro boolean, p_quien integer) FROM PUBLIC;


--
-- Name: FUNCTION cerrar_anio(p_anio integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.cerrar_anio(p_anio integer) FROM PUBLIC;


--
-- Name: FUNCTION cerrar_anios_pendientes(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.cerrar_anios_pendientes() FROM PUBLIC;


--
-- Name: FUNCTION cerrar_pase_al_llegar(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.cerrar_pase_al_llegar() FROM PUBLIC;


--
-- Name: FUNCTION cerrar_sesion_pc(p_id text, p_quien integer, p_esta_pc text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.cerrar_sesion_pc(p_id text, p_quien integer, p_esta_pc text) FROM PUBLIC;


--
-- Name: FUNCTION clasificar_escalafon(p_carga integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.clasificar_escalafon(p_carga integer) FROM PUBLIC;


--
-- Name: FUNCTION clasificar_inventario(p_carga integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.clasificar_inventario(p_carga integer) FROM PUBLIC;


--
-- Name: FUNCTION completar_pase(p_pase integer, p_usuario text, p_pc text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.completar_pase(p_pase integer, p_usuario text, p_pc text) FROM PUBLIC;


--
-- Name: FUNCTION completar_ubicacion_personal(p_cedula text, p_reparto integer, p_directoria integer, p_seccion integer, p_equipos jsonb, p_pc text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.completar_ubicacion_personal(p_cedula text, p_reparto integer, p_directoria integer, p_seccion integer, p_equipos jsonb, p_pc text) FROM PUBLIC;


--
-- Name: FUNCTION conexion_bloqueada(p_id text, p_ip inet); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.conexion_bloqueada(p_id text, p_ip inet) FROM PUBLIC;


--
-- Name: FUNCTION contar_intento_fallido(p_id integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.contar_intento_fallido(p_id integer) FROM PUBLIC;


--
-- Name: FUNCTION correo_equipo(p_correo text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.correo_equipo(p_correo text) FROM PUBLIC;


--
-- Name: FUNCTION crear_administrador(p_usuario text, p_nombre text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.crear_administrador(p_usuario text, p_nombre text) FROM PUBLIC;


--
-- Name: FUNCTION crear_clave_tecnico(p_id integer, p_clave text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.crear_clave_tecnico(p_id integer, p_clave text) FROM PUBLIC;


--
-- Name: FUNCTION crear_reparto(p_nombre text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.crear_reparto(p_nombre text) FROM PUBLIC;


--
-- Name: FUNCTION depurar_datos_vencidos(OUT ingresos_borrados integer, OUT detalle_borrado integer, OUT cargas_sin_aplicar integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.depurar_datos_vencidos(OUT ingresos_borrados integer, OUT detalle_borrado integer, OUT cargas_sin_aplicar integer) FROM PUBLIC;


--
-- Name: FUNCTION desbloquear_administrador(p_id integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.desbloquear_administrador(p_id integer) FROM PUBLIC;


--
-- Name: FUNCTION desbloquear_encerado(p_quien integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.desbloquear_encerado(p_quien integer) FROM PUBLIC;


--
-- Name: FUNCTION desbloquear_tecnico(p_id integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.desbloquear_tecnico(p_id integer) FROM PUBLIC;


--
-- Name: FUNCTION descartar_escalafon(p_carga integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.descartar_escalafon(p_carga integer) FROM PUBLIC;


--
-- Name: FUNCTION descartar_inventario(p_carga integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.descartar_inventario(p_carga integer) FROM PUBLIC;


--
-- Name: FUNCTION deshacer_carga(p_carga integer, p_motivo text, p_usuario text, p_pc text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.deshacer_carga(p_carga integer, p_motivo text, p_usuario text, p_pc text) FROM PUBLIC;


--
-- Name: FUNCTION editar_equipo(p_equipo integer, p_datos jsonb, p_usuario text, p_pc text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.editar_equipo(p_equipo integer, p_datos jsonb, p_usuario text, p_pc text) FROM PUBLIC;


--
-- Name: FUNCTION eliminar_equipo(p_equipo integer, p_motivo text, p_quien integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.eliminar_equipo(p_equipo integer, p_motivo text, p_quien integer) FROM PUBLIC;


--
-- Name: FUNCTION eliminar_pc(p_id text, p_quien integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.eliminar_pc(p_id text, p_quien integer) FROM PUBLIC;


--
-- Name: FUNCTION eliminar_tecnico(p_id integer, p_quien integer, p_motivo text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.eliminar_tecnico(p_id integer, p_quien integer, p_motivo text) FROM PUBLIC;


--
-- Name: FUNCTION emitir_informe_tecnico(p_anio smallint, p_codigo text, p_asunto text, p_pc text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.emitir_informe_tecnico(p_anio smallint, p_codigo text, p_asunto text, p_pc text) FROM PUBLIC;


--
-- Name: FUNCTION emitir_informe_tecnico(p_anio smallint, p_codigo text, p_asunto text, p_pc text, p_para text, p_firma text, p_equipos text, p_usuario text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.emitir_informe_tecnico(p_anio smallint, p_codigo text, p_asunto text, p_pc text, p_para text, p_firma text, p_equipos text, p_usuario text) FROM PUBLIC;


--
-- Name: FUNCTION encerar_sistema(p_quien integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.encerar_sistema(p_quien integer) FROM PUBLIC;


--
-- Name: FUNCTION entregar_equipos_pase(p_pase integer, p_equipos jsonb, p_usuario text, p_pc text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.entregar_equipos_pase(p_pase integer, p_equipos jsonb, p_usuario text, p_pc text) FROM PUBLIC;


--
-- Name: FUNCTION equipos_que_quedan_libres(p_carga integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.equipos_que_quedan_libres(p_carga integer) FROM PUBLIC;


--
-- Name: FUNCTION estado_encerado(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.estado_encerado() FROM PUBLIC;


--
-- Name: FUNCTION estado_solicitante(p_id integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.estado_solicitante(p_id integer) FROM PUBLIC;


--
-- Name: FUNCTION exigir_pc_permitida(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.exigir_pc_permitida() FROM PUBLIC;


--
-- Name: FUNCTION guardar_administrador(p_usuario text, p_nombre text, p_clave text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.guardar_administrador(p_usuario text, p_nombre text, p_clave text) FROM PUBLIC;


--
-- Name: FUNCTION guardar_correo(p_cedula text, p_correo text, p_pc text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.guardar_correo(p_cedula text, p_correo text, p_pc text) FROM PUBLIC;


--
-- Name: FUNCTION guardar_firma_informe(p_clave text, p_valor text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.guardar_firma_informe(p_clave text, p_valor text) FROM PUBLIC;


--
-- Name: FUNCTION guardar_firma_orden(p_clave text, p_nombre text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.guardar_firma_orden(p_clave text, p_nombre text) FROM PUBLIC;


--
-- Name: FUNCTION guardar_formato_inventario(p_nombre text, p_mapeo jsonb); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.guardar_formato_inventario(p_nombre text, p_mapeo jsonb) FROM PUBLIC;


--
-- Name: FUNCTION guardar_hoja_orden(p_ticket integer, p_datos jsonb, p_quien text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.guardar_hoja_orden(p_ticket integer, p_datos jsonb, p_quien text) FROM PUBLIC;


--
-- Name: FUNCTION guardar_parte_version(p_id integer, p_n integer, p_datos bytea); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.guardar_parte_version(p_id integer, p_n integer, p_datos bytea) FROM PUBLIC;


--
-- Name: FUNCTION habilitar_solicitante(p_cedula text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.habilitar_solicitante(p_cedula text) FROM PUBLIC;


--
-- Name: FUNCTION habilitar_solicitantes_nuevos(p_cedulas text[]); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.habilitar_solicitantes_nuevos(p_cedulas text[]) FROM PUBLIC;


--
-- Name: FUNCTION ingresar_equipo(p_datos jsonb, p_custodio jsonb, p_motivo text, p_usuario text, p_pc text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.ingresar_equipo(p_datos jsonb, p_custodio jsonb, p_motivo text, p_usuario text, p_pc text) FROM PUBLIC;


--
-- Name: FUNCTION iniciar_version(p_version text, p_obligatoria boolean, p_notas text, p_sha256 text, p_firma text, p_tamano bigint, p_partes integer, p_usuario text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.iniciar_version(p_version text, p_obligatoria boolean, p_notas text, p_sha256 text, p_firma text, p_tamano bigint, p_partes integer, p_usuario text) FROM PUBLIC;


--
-- Name: FUNCTION ip_del_servidor(p_ip inet); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.ip_del_servidor(p_ip inet) FROM PUBLIC;


--
-- Name: FUNCTION listar_conexiones(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.listar_conexiones() FROM PUBLIC;


--
-- Name: FUNCTION listar_pcs(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.listar_pcs() FROM PUBLIC;


--
-- Name: FUNCTION listar_solicitantes(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.listar_solicitantes() FROM PUBLIC;


--
-- Name: FUNCTION mover_equipo(p_equipo integer, p_tipo text, p_custodio jsonb, p_motivo text, p_usuario text, p_pc text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.mover_equipo(p_equipo integer, p_tipo text, p_custodio jsonb, p_motivo text, p_usuario text, p_pc text) FROM PUBLIC;


--
-- Name: FUNCTION mover_subsecciones(p_de integer, p_a integer, p_directoria integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.mover_subsecciones(p_de integer, p_a integer, p_directoria integer) FROM PUBLIC;


--
-- Name: FUNCTION nueva_clave_temporal(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.nueva_clave_temporal() FROM PUBLIC;


--
-- Name: FUNCTION nuevo_codigo_recuperacion(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.nuevo_codigo_recuperacion() FROM PUBLIC;


--
-- Name: FUNCTION orden_para_pc(p_id text, p_usuario text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.orden_para_pc(p_id text, p_usuario text) FROM PUBLIC;


--
-- Name: FUNCTION pc_para_controlar(p_id text, p_quien integer, p_esta_pc text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.pc_para_controlar(p_id text, p_quien integer, p_esta_pc text) FROM PUBLIC;


--
-- Name: FUNCTION permitir_pc(p_id text, p_quien integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.permitir_pc(p_id text, p_quien integer) FROM PUBLIC;


--
-- Name: FUNCTION poner_clave(p_id integer, p_clave text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.poner_clave(p_id integer, p_clave text) FROM PUBLIC;


--
-- Name: FUNCTION poner_custodio(p_equipo integer, p_custodio jsonb); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.poner_custodio(p_equipo integer, p_custodio jsonb) FROM PUBLIC;


--
-- Name: FUNCTION preparar_escalafon(p_archivo text, p_filas jsonb, p_filas_con_error integer, p_administrador text, p_pc text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.preparar_escalafon(p_archivo text, p_filas jsonb, p_filas_con_error integer, p_administrador text, p_pc text) FROM PUBLIC;


--
-- Name: FUNCTION preparar_inventario(p_archivo text, p_reparto integer, p_filas jsonb, p_errores integer, p_admin text, p_pc text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.preparar_inventario(p_archivo text, p_reparto integer, p_filas jsonb, p_errores integer, p_admin text, p_pc text) FROM PUBLIC;


--
-- Name: FUNCTION proximo_informe_tecnico(p_anio smallint); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.proximo_informe_tecnico(p_anio smallint) FROM PUBLIC;


--
-- Name: FUNCTION quitar_solicitante(p_id integer, p_quien text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.quitar_solicitante(p_id integer, p_quien text) FROM PUBLIC;


--
-- Name: FUNCTION reemplazar_equipo(p_anterior integer, p_nuevo integer, p_cedula text, p_version_anterior timestamp with time zone, p_version_nuevo timestamp with time zone, p_motivo text, p_usuario text, p_pc text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.reemplazar_equipo(p_anterior integer, p_nuevo integer, p_cedula text, p_version_anterior timestamp with time zone, p_version_nuevo timestamp with time zone, p_motivo text, p_usuario text, p_pc text) FROM PUBLIC;


--
-- Name: FUNCTION registrar_actividad(p_rol text, p_usuario text, p_pc text, p_accion text, p_detalle text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.registrar_actividad(p_rol text, p_usuario text, p_pc text, p_accion text, p_detalle text) FROM PUBLIC;


--
-- Name: FUNCTION registrar_actividad(p_rol text, p_usuario text, p_pc text, p_accion text, p_detalle text, p_nombre text, p_cedula text, p_ip text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.registrar_actividad(p_rol text, p_usuario text, p_pc text, p_accion text, p_detalle text, p_nombre text, p_cedula text, p_ip text) FROM PUBLIC;


--
-- Name: FUNCTION registrar_clave_firma(p_clave_publica text, p_firma text, p_usuario text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.registrar_clave_firma(p_clave_publica text, p_firma text, p_usuario text) FROM PUBLIC;


--
-- Name: FUNCTION registrar_equipo(p_cedula text, p_datos jsonb, p_pc text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.registrar_equipo(p_cedula text, p_datos jsonb, p_pc text) FROM PUBLIC;


--
-- Name: FUNCTION registrar_ingreso(p_rol text, p_usuario text, p_evento text, p_pc text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.registrar_ingreso(p_rol text, p_usuario text, p_evento text, p_pc text) FROM PUBLIC;


--
-- Name: FUNCTION registrar_ingreso(p_rol text, p_usuario text, p_evento text, p_pc text, p_ip text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.registrar_ingreso(p_rol text, p_usuario text, p_evento text, p_pc text, p_ip text) FROM PUBLIC;


--
-- Name: FUNCTION registrar_pase(p_cedula text, p_destino integer, p_fecha date, p_documento text, p_observacion text, p_equipos jsonb, p_usuario text, p_pc text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.registrar_pase(p_cedula text, p_destino integer, p_fecha date, p_documento text, p_observacion text, p_equipos jsonb, p_usuario text, p_pc text) FROM PUBLIC;


--
-- Name: FUNCTION registrar_presencia(p_id text, p_nombre text, p_usuario text, p_rol text, p_version text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.registrar_presencia(p_id text, p_nombre text, p_usuario text, p_rol text, p_version text) FROM PUBLIC;


--
-- Name: FUNCTION reparto_de_trabajo(p_rol text, p_id integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.reparto_de_trabajo(p_rol text, p_id integer) FROM PUBLIC;


--
-- Name: FUNCTION repartos_de_trabajo(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.repartos_de_trabajo() FROM PUBLIC;


--
-- Name: FUNCTION reservar_numero_ticket(p_pc text, p_reparto integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.reservar_numero_ticket(p_pc text, p_reparto integer) FROM PUBLIC;


--
-- Name: FUNCTION reservar_ticket_del_anio(p_pc text, p_reparto integer, OUT id integer, OUT anio smallint, OUT numero integer, OUT sigla text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.reservar_ticket_del_anio(p_pc text, p_reparto integer, OUT id integer, OUT anio smallint, OUT numero integer, OUT sigla text) FROM PUBLIC;


--
-- Name: FUNCTION restablecer_clave_administrador(p_id integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.restablecer_clave_administrador(p_id integer) FROM PUBLIC;


--
-- Name: FUNCTION restablecer_clave_tecnico(p_id integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.restablecer_clave_tecnico(p_id integer) FROM PUBLIC;


--
-- Name: FUNCTION revisar_clave_segura(p_clave text, p_anterior text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.revisar_clave_segura(p_clave text, p_anterior text) FROM PUBLIC;


--
-- Name: FUNCTION revisar_deshacer_carga(p_carga integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.revisar_deshacer_carga(p_carga integer) FROM PUBLIC;


--
-- Name: FUNCTION revisar_queda_maestro(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.revisar_queda_maestro() FROM PUBLIC;


--
-- Name: FUNCTION siguiente_numero_anual(p_reparto integer, p_anio smallint); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.siguiente_numero_anual(p_reparto integer, p_anio smallint) FROM PUBLIC;


--
-- Name: FUNCTION tag_de_equipo(p_tag text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.tag_de_equipo(p_tag text) FROM PUBLIC;


--
-- Name: FUNCTION tecnicos_eliminados(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.tecnicos_eliminados() FROM PUBLIC;


--
-- Name: FUNCTION terminar_version(p_id integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.terminar_version(p_id integer) FROM PUBLIC;


--
-- Name: FUNCTION usuarios_administradores(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.usuarios_administradores() FROM PUBLIC;


--
-- Name: FUNCTION usuarios_tecnicos(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.usuarios_tecnicos() FROM PUBLIC;


--
-- Name: FUNCTION validar_abreviado(p_nombre text, p_que text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.validar_abreviado(p_nombre text, p_que text) FROM PUBLIC;


--
-- Name: FUNCTION valor_de_lista(p_valor text, p_lista text[], p_que text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.valor_de_lista(p_valor text, p_lista text[], p_que text) FROM PUBLIC;


--
-- Name: FUNCTION ver_actividad(p_desde date, p_hasta date, p_texto text, p_limite integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.ver_actividad(p_desde date, p_hasta date, p_texto text, p_limite integer) FROM PUBLIC;


--
-- Name: FUNCTION ver_actividad_completa(p_desde date, p_hasta date, p_texto text, p_rol text, p_limite integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.ver_actividad_completa(p_desde date, p_hasta date, p_texto text, p_rol text, p_limite integer) FROM PUBLIC;


--
-- Name: FUNCTION verificar_solicitante(p_cedula text, p_clave text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.verificar_solicitante(p_cedula text, p_clave text) FROM PUBLIC;


--
-- Name: FUNCTION verificar_tecnico(p_id integer, p_clave text, OUT id integer, OUT nombre text, OUT sin_clave boolean); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.verificar_tecnico(p_id integer, p_clave text, OUT id integer, OUT nombre text, OUT sin_clave boolean) FROM PUBLIC;


--
-- Name: FUNCTION vincular_cedula_tecnico(p_id integer, p_cedula text); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.vincular_cedula_tecnico(p_id integer, p_cedula text) FROM PUBLIC;


--
-- Name: FUNCTION vista_previa_escalafon(p_carga integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.vista_previa_escalafon(p_carga integer) FROM PUBLIC;


--
-- Name: FUNCTION vista_previa_inventario(p_carga integer); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.vista_previa_inventario(p_carga integer) FROM PUBLIC;


--
-- PostgreSQL database dump complete
--


