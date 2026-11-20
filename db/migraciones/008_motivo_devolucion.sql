-- Migracion 008: al devolver el equipo se anota el motivo (pedido del ingeniero).
-- Por ejemplo: "No tiene solucion, se da de baja" o "Falta repuesto, la persona lo necesita".
-- La base no deja marcar el equipo como devuelto sin un motivo, y el motivo queda en el historial.
-- Requiere 001 a 007. Ejecutar una sola vez, como postgres:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/008_motivo_devolucion.sql

BEGIN;

ALTER TABLE tickets ADD COLUMN motivo_devolucion TEXT;

-- Los equipos devueltos antes de esta migracion no tienen motivo: se marca asi para que se note
UPDATE tickets SET motivo_devolucion = 'Sin motivo: devuelto antes de la migración 008'
WHERE equipo_devuelto_en IS NOT NULL;

ALTER TABLE tickets ADD CONSTRAINT motivo_devolucion_obligatorio
  CHECK (equipo_devuelto_en IS NULL OR nullif(btrim(motivo_devolucion), '') IS NOT NULL);

-- Igual que en la 006, con el motivo en la nota de "Equipo devuelto"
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

INSERT INTO migraciones (version) VALUES ('008_motivo_devolucion');

COMMIT;
