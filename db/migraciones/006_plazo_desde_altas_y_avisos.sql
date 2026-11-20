-- Migracion 006: el equipo se recibe en Altas y el sistema avisa solo.
-- 1. Quien registra marca "La persona deja el equipo en TICs" y el plazo de 7 dias empieza ahi.
--    El tecnico no tiene que marcar nada (si lo traen despues, "Recibir equipo").
-- 2. Si nadie lo tomo (sigue PENDIENTE) y se cumple el plazo, tambien se archiva para devolver el equipo.
-- 3. El aviso en tiempo real lleva el estado anterior, para que la app sepa cuando notificar
--    "devolver el equipo" (al archivarse) sin repetirlo al marcar "Equipo devuelto".
-- Requiere 001 a 005. Ejecutar una sola vez, como postgres:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/006_plazo_desde_altas_y_avisos.sql

BEGIN;

-- De PENDIENTE a ARCHIVADO (automatico, al vencer el plazo sin que nadie lo haya tomado)
INSERT INTO transiciones (desde, hacia) VALUES (1, 4);

-- El tecnico es obligatorio en proceso, en espera y solucionado; ya no en archivado
-- (un pendiente con el equipo en TICs se puede archivar sin tecnico)
ALTER TABLE tickets DROP CONSTRAINT tecnico_obligatorio;
ALTER TABLE tickets ADD CONSTRAINT tecnico_obligatorio
  CHECK (estado_id NOT IN (2, 3, 5) OR tecnico_id IS NOT NULL);

-- Registrar con o sin el equipo en TICs (antes, siempre sin)
DROP FUNCTION registrar_ticket(INT, TEXT, TEXT, TEXT, TEXT);

CREATE FUNCTION registrar_ticket(
  p_numero INT, p_cedula TEXT, p_telefono TEXT, p_descripcion TEXT, p_pc TEXT,
  p_equipo_en_tics BOOLEAN DEFAULT false,
  OUT numero INT, OUT creado TIMESTAMPTZ)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
BEGIN
  UPDATE ticket_reservas SET usado = true WHERE ticket_reservas.numero = p_numero AND NOT usado;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El número de ticket % no está reservado o ya se usó.', p_numero;
  END IF;

  INSERT INTO tickets (id, cedula, telefono, descripcion, pc_registro, equipo_recibido_en)
  OVERRIDING SYSTEM VALUE
  VALUES (p_numero, p_cedula, p_telefono, p_descripcion, p_pc,
          CASE WHEN p_equipo_en_tics THEN now() END)
  RETURNING id, creado_en INTO numero, creado;
END;
$$;

-- Archiva PENDIENTE, EN PROCESO y EN ESPERA cuyo equipo cumplio el plazo en TICs sin solucion
CREATE OR REPLACE FUNCTION archivar_vencidos() RETURNS INT
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
DECLARE
  v_total INT;
BEGIN
  UPDATE tickets SET estado_id = 4
  WHERE estado_id IN (1, 2, 3)
    AND equipo_recibido_en IS NOT NULL
    AND equipo_recibido_en + make_interval(days => dias_espera()) <= now();
  GET DIAGNOSTICS v_total = ROW_COUNT;
  RETURN v_total;
END;
$$;

-- Igual que en la 001, con: nota "Equipo recibido en TICs", nota del archivado segun el plazo nuevo
-- y el estado anterior en el aviso en tiempo real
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
      WHEN 2 THEN CASE WHEN OLD.estado_id = 4 THEN 'Reabierto' ELSE 'Tomado por el técnico' END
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
    -- Correccion de datos (Modificacion) o equipo recibido/devuelto: se guarda que cambio
    SELECT jsonb_object_agg(n.key, jsonb_build_object('antes', o.value, 'despues', n.value))
    INTO v_cambios
    FROM jsonb_each(to_jsonb(NEW)) n
    JOIN jsonb_each(to_jsonb(OLD)) o USING (key)
    WHERE n.value IS DISTINCT FROM o.value AND n.key <> 'actualizado_en';
    IF v_cambios IS NOT NULL THEN
      INSERT INTO ticket_historial (ticket_id, estado_anterior, estado_nuevo, tecnico_id, nota, cambios, pc)
      VALUES (NEW.id, OLD.estado_id, NEW.estado_id, NEW.tecnico_id,
              CASE WHEN v_cambios ? 'equipo_devuelto_en' THEN 'Equipo devuelto'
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

INSERT INTO migraciones (version) VALUES ('006_plazo_desde_altas_y_avisos');

COMMIT;
