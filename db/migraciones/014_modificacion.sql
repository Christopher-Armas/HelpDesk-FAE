-- Migración 014: lo que necesita Modificación (decisiones de Christopher, 2026-10-23).
-- 1. Corregir el "Trabajo realizado" (la solución) de un ticket SOLUCIONADO. Es lo único que se
--    corrige de un ticket cerrado; queda en el historial con el texto anterior y el nuevo.
-- 2. Reactivar un SOLUCIONADO (el problema volvió a aparecer): pasa a EN PROCESO con el mismo
--    número y el motivo es obligatorio. Se borran la categoría, la falla y la solución (quedan en el
--    historial) para que se vuelvan a escribir al solucionar de nuevo.
--    Los ARCHIVADOS se reactivan como en el Reabrir de la 011; el motivo es opcional.
-- 3. El equipo, igual que en la 011: si seguía en TICs, el plazo empieza de nuevo solo; si ya salió
--    (devuelto o entregado), la persona lo trae de nuevo y hay que indicar quién y el modelo.
-- Los ANULADOS no se reactivan.
-- Requiere 001 a 008 y 010 a 013 (no depende de la 009). Ejecutar una sola vez, como postgres:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/014_modificacion.sql

BEGIN;

-- De SOLUCIONADO a EN PROCESO (reactivar)
INSERT INTO transiciones (desde, hacia) VALUES (5, 2);

-- Por qué se reactivó (el de la última vez; todas quedan en el historial)
ALTER TABLE tickets ADD COLUMN motivo_reactivacion TEXT;

-- Igual que en la 013, con la corrección del trabajo realizado y el reactivar de un solucionado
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
    ELSIF NEW.estado_id = 4 THEN
      -- Solo se archiva si el equipo está en TICs y venció el plazo; la fecha es la del vencimiento real
      IF OLD.equipo_recibido_en IS NULL THEN
        RAISE EXCEPTION 'Solo se archiva un ticket con el equipo en TICs.';
      END IF;
      IF OLD.equipo_recibido_en + make_interval(days => dias_espera()) > now() THEN
        RAISE EXCEPTION 'El equipo todavía no cumple % días en TICs.', dias_espera();
      END IF;
      NEW.archivado_en := OLD.equipo_recibido_en + make_interval(days => dias_espera());
    ELSIF NEW.estado_id = 2 AND OLD.estado_id IN (3, 4, 5) THEN
      NEW.en_espera_desde := NULL;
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
            -- El equipo ya salió de TICs: la persona lo trae de nuevo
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
          -- En los dos casos el equipo está en TICs y el plazo empieza de nuevo
          v_recibir_de_nuevo := true;
        END IF;
      END IF;
    END IF;
  ELSE
    IF (SELECT final FROM estados WHERE id = OLD.estado_id) THEN
      -- De un SOLUCIONADO solo se puede corregir el trabajo realizado (Modificación)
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
  -- Quién se lleva el equipo: en mayúsculas y sin espacios de más
  NEW.equipo_retirado_por := upper(nullif(btrim(NEW.equipo_retirado_por), ''));

  NEW.actualizado_en := now();
  RETURN NEW;
END;
$$;

-- Igual que en la 013, con las notas de reactivar y de la corrección del trabajo realizado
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

    -- Si el escalafón no tiene un teléfono válido, se guarda el que dio la persona
    UPDATE personal SET telefono = NEW.telefono
    WHERE cedula = NEW.cedula
      AND (telefono IS NULL OR telefono !~ '^(09[0-9]{8}|0[2-7][0-9]{7})$');
  ELSIF NEW.estado_id <> OLD.estado_id THEN
    v_nota := CASE NEW.estado_id
      WHEN 2 THEN CASE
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
      WHEN 4 THEN 'Archivado automáticamente: se cumplió el plazo con el equipo en TICs'
      WHEN 5 THEN NEW.solucion
                  || coalesce(' · Equipo entregado a ' || NEW.equipo_retirado_por, '')
      WHEN 6 THEN NEW.motivo_anulacion
    END;
    IF NEW.estado_id = 4 THEN
      v_fecha := NEW.archivado_en;
    END IF;
    INSERT INTO ticket_historial (ticket_id, fecha, estado_anterior, estado_nuevo, tecnico_id, nota, pc)
    VALUES (NEW.id, v_fecha, OLD.estado_id, NEW.estado_id, NEW.tecnico_id, v_nota, v_pc);
  ELSE
    -- Corrección de datos (Modificación) o equipo recibido/devuelto: se guarda qué cambió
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

INSERT INTO migraciones (version) VALUES ('014_modificacion');

COMMIT;
