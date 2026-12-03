-- Migracion 067: niveles de prioridad (2026-11-30, pedido de Christopher).
-- - Cada grado tiene una prioridad (1 Baja, 2 Media, 3 Alta, 4 Critica). Al registrar un ticket,
--   la prioridad sale sola del grado del solicitante; el tecnico puede cambiarla en Altas y en
--   Modificacion. El administrador ajusta la prioridad de cada grado en Administracion.
-- - "Caso prioritario": marca para lo urgente. Pone el ticket en Critica y lo lleva primero en
--   Atencion tecnica.
-- - Los tickets anteriores toman la prioridad del grado de su solicitante (sin historial).
-- - El historial anota si el alta fue caso prioritario y cada cambio de prioridad.
-- Compatible con las PCs que todavia tienen la version anterior: registrar_ticket de 10 datos
-- sigue; sus tickets toman la prioridad del grado.
-- Requiere 001 a 066. Ejecutar una sola vez, como postgres, y despues usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/067_prioridad.sql

BEGIN;

-- Nombre de cada nivel, para el historial
CREATE FUNCTION nombre_prioridad(p_nivel SMALLINT) RETURNS TEXT
LANGUAGE sql IMMUTABLE
AS $$
  SELECT CASE p_nivel WHEN 1 THEN 'Baja' WHEN 2 THEN 'Media' WHEN 3 THEN 'Alta'
                      WHEN 4 THEN 'Crítica' END
$$;

-- Prioridad de cada grado (por escalafon, decision de Christopher del 2026-11-30)
ALTER TABLE grados
  ADD COLUMN prioridad SMALLINT NOT NULL DEFAULT 1 CHECK (prioridad BETWEEN 1 AND 4);
UPDATE grados SET prioridad = CASE
  WHEN nombre IN ('TGRL', 'BGRL') THEN 4
  WHEN nombre IN ('CRNL', 'TCRN', 'MAYO') THEN 3
  WHEN nombre IN ('CAPT', 'TNTE', 'SUBT', 'SUBM', 'SUBP', 'SUBS') THEN 2
  ELSE 1 END;

-- Prioridad y marca de cada ticket. Los anteriores toman la de su grado sin pasar por los
-- disparadores (no es un cambio del tecnico: no va al historial ni avisa a las PCs).
ALTER TABLE tickets
  ADD COLUMN prioridad SMALLINT CHECK (prioridad BETWEEN 1 AND 4),
  ADD COLUMN caso_prioritario BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE tickets DISABLE TRIGGER USER;
UPDATE tickets t SET prioridad = coalesce(
  (SELECT g.prioridad FROM personal p JOIN grados g ON g.id = p.grado_id WHERE p.cedula = t.cedula),
  1);
ALTER TABLE tickets ENABLE TRIGGER USER;
ALTER TABLE tickets ALTER COLUMN prioridad SET NOT NULL;

-- Sin prioridad al registrar: la del grado del solicitante. Caso prioritario: siempre Critica.
CREATE FUNCTION tickets_prioridad() RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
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

CREATE TRIGGER tickets_prioridad
  BEFORE INSERT OR UPDATE OF prioridad, caso_prioritario ON tickets
  FOR EACH ROW EXECUTE FUNCTION tickets_prioridad();

-- Igual que en la 025, con la prioridad (null: la del grado) y la marca de caso prioritario al
-- final. La de 10 datos sigue para las PCs con la version anterior.
CREATE FUNCTION registrar_ticket(
  p_numero INT, p_cedula TEXT, p_telefono TEXT, p_descripcion TEXT, p_pc TEXT,
  p_equipo_en_tics BOOLEAN,
  p_entregado_por TEXT,
  p_modelo TEXT,
  p_equipo_codigo TEXT,
  p_entregado_cedula TEXT,
  p_prioridad SMALLINT,
  p_caso_prioritario BOOLEAN,
  OUT numero INT, OUT creado TIMESTAMPTZ)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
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

-- Administracion: cambia la prioridad de un grado. Vale para los tickets que se registren
-- desde ahora; los anteriores conservan la suya.
CREATE FUNCTION cambiar_prioridad_grado(p_grado_id INT, p_prioridad SMALLINT) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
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

-- Igual que en la 039, con la prioridad en el alta y las notas de sus cambios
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
$$;

INSERT INTO migraciones (version) VALUES ('067_prioridad');

COMMIT;
