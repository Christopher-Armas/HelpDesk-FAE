-- Migracion 029: un plazo para cada estado (explicacion de Christopher, 2026-11-02, segun se
-- manejaban las hojas fisicas):
-- 1. PENDIENTE y EN PROCESO con el equipo en TICs: 7 dias (dias_espera). Si no se soluciona, se
--    archiva y se devuelve el equipo, como antes.
-- 2. EN ESPERA (falta el repuesto): 30 dias desde que entra en espera (dias_repuesto), haya o no
--    equipo. Si no llega, se archiva. Si el equipo esta en TICs, a los 7 dias se devuelve igual
--    aunque el ticket siga EN ESPERA; cuando llega el repuesto, la persona lo trae de nuevo.
-- 3. ARCHIVADO: 3 meses (meses_archivado) en los que se puede reabrir si llega la pieza.
-- 4. Al cumplir los 3 meses, la base lo cierra sola como NO SOLUCIONADO, un estado final como
--    SOLUCIONADO y ANULADO. Si el equipo sigue en TICs, se cierra cuando se devuelva.
-- Sin equipo, PENDIENTE y EN PROCESO tienen 7 dias para atenderse (dias_atencion), contados desde
-- que se registro: solo avisa que esta atrasado, no se archiva (los 7 dias del equipo son para
-- devolverlo). Un cable o un router si esperan repuesto, por eso EN ESPERA cuenta con o sin equipo.
-- Requiere 001 a 028. Ejecutar una sola vez, como postgres, y despues usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/029_plazo_por_estado.sql

BEGIN;

-- Estado final nuevo; solo se llega desde ARCHIVADO
INSERT INTO estados (id, nombre, final) VALUES (7, 'NO SOLUCIONADO', true);
INSERT INTO transiciones (desde, hacia) VALUES (4, 7);

-- Plazos ajustables, como dias_espera
INSERT INTO configuracion (clave, valor, descripcion) VALUES
  ('dias_repuesto', '30', 'Días en EN ESPERA esperando el repuesto antes de archivar el ticket'),
  ('meses_archivado', '3', 'Meses archivado, en los que se puede reabrir, antes de cerrarlo como NO SOLUCIONADO'),
  ('dias_atencion', '7', 'Días para atender un ticket PENDIENTE o EN PROCESO sin equipo en TICs; después sale como atrasado');

CREATE FUNCTION dias_atencion() RETURNS INT
LANGUAGE sql STABLE
SET search_path FROM CURRENT
AS $$ SELECT valor::int FROM configuracion WHERE clave = 'dias_atencion' $$;

CREATE FUNCTION dias_repuesto() RETURNS INT
LANGUAGE sql STABLE
SET search_path FROM CURRENT
AS $$ SELECT valor::int FROM configuracion WHERE clave = 'dias_repuesto' $$;

CREATE FUNCTION meses_archivado() RETURNS INT
LANGUAGE sql STABLE
SET search_path FROM CURRENT
AS $$ SELECT valor::int FROM configuracion WHERE clave = 'meses_archivado' $$;

-- Hasta cuando espera el repuesto un ticket EN ESPERA
CREATE FUNCTION fin_espera_repuesto(p_en_espera_desde TIMESTAMPTZ) RETURNS TIMESTAMPTZ
LANGUAGE sql STABLE
SET search_path FROM CURRENT
AS $$ SELECT p_en_espera_desde + make_interval(days => dias_repuesto()) $$;

-- Hasta cuando se puede reabrir un ARCHIVADO; despues, NO SOLUCIONADO
CREATE FUNCTION fin_archivado(p_archivado_en TIMESTAMPTZ) RETURNS TIMESTAMPTZ
LANGUAGE sql STABLE
SET search_path FROM CURRENT
AS $$ SELECT p_archivado_en + make_interval(months => meses_archivado()) $$;

-- El equipo se puede devolver tambien con el ticket EN ESPERA, y queda devuelto en un
-- NO SOLUCIONADO; en los dos casos con su motivo
ALTER TABLE tickets DROP CONSTRAINT devolucion_de_equipo_recibido;
ALTER TABLE tickets ADD CONSTRAINT devolucion_de_equipo_recibido CHECK (
  equipo_devuelto_en IS NULL OR (equipo_recibido_en IS NOT NULL AND estado_id IN (3, 4, 5, 7)));
ALTER TABLE tickets DROP CONSTRAINT motivo_devolucion_obligatorio;
ALTER TABLE tickets ADD CONSTRAINT motivo_devolucion_obligatorio CHECK (
  equipo_devuelto_en IS NULL OR estado_id NOT IN (3, 4, 7)
  OR nullif(btrim(motivo_devolucion), '') IS NOT NULL);

-- Igual que en la 014, con el archivo desde EN ESPERA, el NO SOLUCIONADO y el equipo que se trae
-- de nuevo al llegar el repuesto
CREATE OR REPLACE FUNCTION tickets_antes() RETURNS trigger
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
DECLARE
  -- Reabrir o reactivar con el equipo en TICs: el plazo empieza de nuevo desde ahora
  v_recibir_de_nuevo BOOLEAN := false;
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

  IF NEW.estado_id <> OLD.estado_id THEN
    IF NOT EXISTS (SELECT 1 FROM transiciones WHERE desde = OLD.estado_id AND hacia = NEW.estado_id) THEN
      RAISE EXCEPTION 'No se puede pasar de % a %.',
        (SELECT nombre FROM estados WHERE id = OLD.estado_id),
        (SELECT nombre FROM estados WHERE id = NEW.estado_id);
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
    ELSIF NEW.estado_id = 7 THEN
      -- NO SOLUCIONADO (029): un archivado que cumplio los meses sin solucion, con el equipo fuera
      -- de TICs (si lo dejaron)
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
      -- De un SOLUCIONADO solo se puede corregir el trabajo realizado (Modificacion)
      IF OLD.estado_id = 5
         AND (to_jsonb(NEW) - 'solucion' - 'actualizado_en')
           = (to_jsonb(OLD) - 'solucion' - 'actualizado_en') THEN
        IF nullif(btrim(NEW.solucion), '') IS NULL THEN
          RAISE EXCEPTION 'El trabajo realizado no puede quedar vacío.';
        END IF;
        NEW.solucion := btrim(NEW.solucion);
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

-- Igual que en la 014, con las notas y fechas nuevas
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
      WHEN 7 THEN 'Cerrado automáticamente como NO SOLUCIONADO: pasaron ' || meses_archivado()
                  || ' meses archivado sin solución'
    END;
    IF NEW.estado_id = 4 THEN
      v_fecha := NEW.archivado_en;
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

-- Cada vez que se llama (las apps lo hacen al abrir y cada pocos minutos):
-- 1. PENDIENTE y EN PROCESO con el equipo en TICs que cumplio los 7 dias: ARCHIVADO (como antes).
--    EN ESPERA ya no se archiva por los 7 dias: solo se devuelve el equipo.
-- 2. EN ESPERA que cumplio los 30 dias sin el repuesto: ARCHIVADO.
-- 3. ARCHIVADO que cumplio los 3 meses, sin equipo o con el equipo devuelto: NO SOLUCIONADO.
CREATE OR REPLACE FUNCTION archivar_vencidos() RETURNS INT
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
DECLARE
  v_total INT := 0;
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

INSERT INTO migraciones (version) VALUES ('029_plazo_por_estado');

COMMIT;
