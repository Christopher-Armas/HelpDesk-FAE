-- Migracion 031: cierre de ano (regla del ingeniero, 2026-11-06). Al terminar el ano el sistema se
-- cierra y el ano nuevo empieza de cero:
-- 1. Los ultimos 7 dias del ano (dias_sin_recibir_fin_anio) no se reciben equipos: su plazo de 7
--    dias pasaria al ano siguiente. Desde el 25 de diciembre no se registra un ticket con el equipo
--    en TICs ni se vuelve a recibir uno (reabrir, retomar o reactivar con el equipo).
-- 2. Cierre automatico: los tickets que siguen abiertos (PENDIENTE, EN PROCESO, EN ESPERA y
--    ARCHIVADO) pasan a NO SOLUCIONADO con la nota del cierre. No se borran: quedan para consultar.
--    Quien siga con el problema genera un ticket nuevo en el ano nuevo.
-- 3. Decision de Christopher: si el equipo sigue en TICs, el ticket queda NO SOLUCIONADO pero el
--    equipo sigue "por devolver" hasta marcar "Equipo devuelto" con quien lo retira.
-- 4. Un ano cerrado no se reabre: sus tickets ya no se reactivan (hay que generar uno nuevo).
-- El cierre lo hace cerrar_anios_pendientes(), que llama archivar_vencidos() (las apps lo llaman al
-- abrir y cada 2 minutos): la primera vez que se abre la app en el ano nuevo se cierra el anterior.
-- Las fechas se toman en la hora de Ecuador (America/Guayaquil).
-- Requiere 001 a 030. Ejecutar una sola vez, como postgres, y despues usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/031_cierre_de_anio.sql

BEGIN;

INSERT INTO configuracion (clave, valor, descripcion) VALUES
  ('dias_sin_recibir_fin_anio', '7',
   'Últimos días del año en los que no se reciben equipos (su plazo pasaría al año siguiente)');

-- Ano en que se cerro cada ticket por fin de ano (NULL si no se cerro asi)
ALTER TABLE tickets ADD COLUMN cierre_anio SMALLINT;

-- Cada ano cerrado, con cuantos tickets se cerraron
CREATE TABLE cierres_anio (
  anio             SMALLINT PRIMARY KEY,
  cerrado_en       TIMESTAMPTZ NOT NULL DEFAULT now(),
  tickets_cerrados INT NOT NULL
);

-- Del estado abierto a NO SOLUCIONADO solo por el cierre de ano (lo revisa tickets_antes)
INSERT INTO transiciones (desde, hacia) VALUES (1, 7), (2, 7), (3, 7);

-- Fecha de hoy en Ecuador
CREATE FUNCTION hoy_ecuador() RETURNS DATE
LANGUAGE sql STABLE
AS $$ SELECT (now() AT TIME ZONE 'America/Guayaquil')::date $$;

-- Si en esa fecha se reciben equipos: no en los ultimos dias_sin_recibir_fin_anio dias del ano
-- (con 7: hasta el 24 de diciembre si, del 25 al 31 no)
CREATE FUNCTION recibe_equipos(p_fecha DATE DEFAULT NULL) RETURNS BOOLEAN
LANGUAGE sql STABLE
SET search_path FROM CURRENT
AS $$
  SELECT f <= make_date(extract(year FROM f)::int, 12, 31)
              - (SELECT valor::int FROM configuracion WHERE clave = 'dias_sin_recibir_fin_anio')
  FROM (SELECT coalesce(p_fecha, hoy_ecuador()) AS f) x
$$;

CREATE FUNCTION tickets_fin_de_anio() RETURNS trigger
LANGUAGE plpgsql
SET search_path FROM CURRENT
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

-- Corre despues de tickets_antes (orden alfabetico), que es el que pone la fecha de recibido
CREATE TRIGGER tickets_fin_de_anio
  BEFORE INSERT OR UPDATE ON tickets
  FOR EACH ROW EXECUTE FUNCTION tickets_fin_de_anio();

-- Igual que en la 029, con el cierre de ano:
-- - a NO SOLUCIONADO desde un estado abierto solo con el cierre (helpdesk.cierre_anio);
-- - un NO SOLUCIONADO con el equipo en TICs todavia acepta "Equipo devuelto";
-- - un ticket de un ano cerrado no se reabre ni se reactiva.
CREATE OR REPLACE FUNCTION tickets_antes() RETURNS trigger
LANGUAGE plpgsql
SET search_path FROM CURRENT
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
         AND (to_jsonb(NEW) - 'solucion' - 'actualizado_en')
           = (to_jsonb(OLD) - 'solucion' - 'actualizado_en') THEN
        -- De un SOLUCIONADO solo se puede corregir el trabajo realizado (Modificacion)
        IF nullif(btrim(NEW.solucion), '') IS NULL THEN
          RAISE EXCEPTION 'El trabajo realizado no puede quedar vacío.';
        END IF;
        NEW.solucion := btrim(NEW.solucion);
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

-- Igual que en la 029, con la nota y la fecha del cierre de ano
CREATE OR REPLACE FUNCTION tickets_despues() RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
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
                 THEN 'Alta del ticket con el equipo en TICs' ELSE 'Alta del ticket' END,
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
                   WHEN v_cambios ? 'equipo_recibido_en' THEN 'Equipo recibido en TICs'
                   WHEN v_cambios ? 'solucion' THEN 'Trabajo realizado corregido'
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
$$;

-- Cierra un ano que ya termino: sus tickets abiertos pasan a NO SOLUCIONADO. Una sola vez por ano.
-- Devuelve cuantos tickets cerro.
CREATE FUNCTION cerrar_anio(p_anio INT) RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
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

-- Cierra el ano anterior (y cualquier ano viejo con tickets abiertos) si todavia no se cerro
CREATE FUNCTION cerrar_anios_pendientes() RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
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

-- Igual que en la 029, con el cierre de ano primero
CREATE OR REPLACE FUNCTION archivar_vencidos() RETURNS INT
LANGUAGE plpgsql
SET search_path FROM CURRENT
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

REVOKE ALL ON FUNCTION cerrar_anio(INT), cerrar_anios_pendientes() FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('031_cierre_de_anio');

COMMIT;
