-- Migracion 038: categorias nuevas y corregir la categoria en Modificacion (pedido de Rosa, 2026-11-09).
-- 1. Las categorias del problema pasan a ser 4: Red, Soporte y Mantenimiento, Electronica y Modems.
--    "Soporte" cambia de nombre a "Soporte y Mantenimiento" (sus tickets la conservan). "Mantenimiento"
--    se desactiva y no se borra, como en la 012: los tickets que ya la usan la conservan, y en
--    Modificacion se les puede cambiar. "Electronica" y "Modems" son nuevas.
-- 2. De un SOLUCIONADO se puede corregir el trabajo realizado y tambien la categoria (Modificacion).
--    A un ticket abierto (PENDIENTE, EN PROCESO, EN ESPERA) se le puede poner o cambiar la categoria
--    antes de solucionarlo. La categoria nueva tiene que estar activa. Queda en el historial con la
--    anterior y la nueva.
-- Requiere 001 a 037. Ejecutar una sola vez, como postgres, y despues usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/038_categorias_y_corregir_categoria.sql

BEGIN;

-- En este orden salen en la lista (por id): Red, Soporte y Mantenimiento, Electronica, Modems
UPDATE categorias SET nombre = 'Soporte y Mantenimiento', activa = true WHERE nombre = 'Soporte';
UPDATE categorias SET activa = false WHERE nombre = 'Mantenimiento';
UPDATE categorias SET activa = true WHERE nombre = 'Red';
INSERT INTO categorias (nombre) VALUES ('Electrónica'), ('Módems')
ON CONFLICT (nombre) DO UPDATE SET activa = true;

-- Igual que en la 031: de un SOLUCIONADO se corrigen el trabajo realizado y la categoria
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

-- Igual que en la 031, con la nota de la categoria corregida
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

INSERT INTO migraciones (version) VALUES ('038_categorias_y_corregir_categoria');

COMMIT;
