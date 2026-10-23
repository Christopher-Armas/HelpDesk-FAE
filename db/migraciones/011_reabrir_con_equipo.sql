-- Migración 011: el equipo se recibe solo en Altas (Atención ya no tiene "Recibir equipo") y
-- Reabrir queda coherente con eso:
-- 1. Si el equipo sigue en TICs (no se devolvió), al reabrir el plazo de 7 días empieza de nuevo
--    solo. Antes la base creía que el equipo ya no estaba y el ticket quedaba sin plazo.
-- 2. Si el equipo ya se devolvió, la persona tiene que traerlo de nuevo: hay que indicar quién lo
--    trae y el modelo (igual que en Altas, migración 010), y el plazo empieza de nuevo.
-- El historial dice cuál de los dos casos fue.
-- Requiere 001 a 008 y 010 (no depende de la 009). Ejecutar una sola vez, como postgres:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/011_reabrir_con_equipo.sql

BEGIN;

-- Igual que en la 005, con el reabrir nuevo
CREATE OR REPLACE FUNCTION tickets_antes() RETURNS trigger
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
DECLARE
  -- Reabrir: el plazo empieza de nuevo desde ahora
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
    NEW.en_espera_desde := NULL;
    NEW.archivado_en := NULL;
    NEW.equipo_devuelto_en := NULL;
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
    ELSIF NEW.estado_id = 4 THEN
      -- Solo se archiva si el equipo está en TICs y venció el plazo; la fecha es la del vencimiento real
      IF OLD.equipo_recibido_en IS NULL THEN
        RAISE EXCEPTION 'Solo se archiva un ticket con el equipo en TICs.';
      END IF;
      IF OLD.equipo_recibido_en + make_interval(days => dias_espera()) > now() THEN
        RAISE EXCEPTION 'El equipo todavía no cumple % días en TICs.', dias_espera();
      END IF;
      NEW.archivado_en := OLD.equipo_recibido_en + make_interval(days => dias_espera());
    ELSIF NEW.estado_id = 2 AND OLD.estado_id IN (3, 4) THEN
      NEW.en_espera_desde := NULL;
      IF OLD.estado_id = 4 THEN
        -- Reabrir
        NEW.archivado_en := NULL;
        IF OLD.equipo_devuelto_en IS NOT NULL THEN
          -- Ya se devolvió: la persona lo trae de nuevo
          IF nullif(btrim(NEW.equipo_entregado_por), '') IS NULL
             OR nullif(btrim(NEW.equipo_marca_modelo), '') IS NULL THEN
            RAISE EXCEPTION 'El equipo ya se devolvió: para reabrir, la persona debe traerlo de nuevo. Indique quién trae el equipo y el modelo.';
          END IF;
          NEW.equipo_entregado_por := upper(btrim(NEW.equipo_entregado_por));
          NEW.equipo_marca_modelo := btrim(NEW.equipo_marca_modelo);
          NEW.equipo_devuelto_en := NULL;
          NEW.motivo_devolucion := NULL;
        END IF;
        -- En los dos casos el equipo está en TICs y el plazo empieza de nuevo
        v_recibir_de_nuevo := true;
      END IF;
    END IF;
  ELSE
    IF (SELECT final FROM estados WHERE id = OLD.estado_id) THEN
      RAISE EXCEPTION 'El ticket ya está cerrado (%): no se puede modificar.',
        (SELECT nombre FROM estados WHERE id = OLD.estado_id);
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

  NEW.actualizado_en := now();
  RETURN NEW;
END;
$$;

-- Igual que en la 008, con la nota del reabrir según el caso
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
        WHEN OLD.estado_id <> 4 THEN 'Tomado por el técnico'
        WHEN OLD.equipo_devuelto_en IS NULL
          THEN 'Reabierto: el equipo seguía en TICs, el plazo empieza de nuevo'
        ELSE 'Reabierto: ' || NEW.equipo_entregado_por || ' trajo de nuevo el equipo, el plazo empieza de nuevo'
      END
      WHEN 3 THEN NEW.motivo_espera
      WHEN 4 THEN 'Archivado automáticamente: se cumplió el plazo con el equipo en TICs'
      WHEN 5 THEN NEW.solucion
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

INSERT INTO migraciones (version) VALUES ('011_reabrir_con_equipo');

COMMIT;
