-- Migracion 039: en Modificacion se corrige si la persona dejo o no el equipo en TICs (pedido de
-- Rosa, 2026-11-11).
-- - Solo en tickets PENDIENTE o EN PROCESO. Marcarlo como dejado empieza el plazo de 7 dias en ese
--   momento (la fecha la pone la base, como en Altas); quitarlo borra quien lo dejo, su cedula y el
--   modelo. Lo hace la app con un UPDATE normal: las reglas de las fechas ya estan en tickets_antes.
-- - Esta migracion solo cambia la nota del historial: al quitar el equipo decia "Equipo recibido en
--   TICs"; ahora dice "Corregido: no dejo el equipo en TICs" (con lo anterior en cambios).
-- Requiere 001 a 038. Ejecutar una sola vez, como postgres, y despues usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/039_corregir_equipo_en_tics.sql

BEGIN;

-- Igual que en la 038, con la nota de quitar el equipo en TICs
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
                   WHEN v_cambios ? 'equipo_recibido_en' AND NEW.equipo_recibido_en IS NULL
                     THEN 'Corregido: no dejó el equipo en TICs'
                   WHEN v_cambios ? 'equipo_recibido_en' THEN 'Equipo recibido en TICs'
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
$$;

INSERT INTO migraciones (version) VALUES ('039_corregir_equipo_en_tics');

COMMIT;
