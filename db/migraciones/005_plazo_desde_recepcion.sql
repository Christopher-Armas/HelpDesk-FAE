-- Migracion 005: el plazo de 7 dias corre desde que TICs recibe el equipo.
-- Mientras el equipo esta en TICs el ticket esta "en proceso de solucion", tambien si pasa a
-- EN ESPERA por un repuesto (la espera no reinicia ni detiene el reloj). Si a los 7 dias no se
-- soluciono, se archiva solo y queda en "Equipos por devolver".
-- Sin equipo en TICs (por ejemplo, una clave de correo) no hay plazo.
-- Requiere 001 a 004. Ejecutar una sola vez, como postgres:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/005_plazo_desde_recepcion.sql

BEGIN;

-- Ahora tambien se archiva desde EN PROCESO (antes solo desde EN ESPERA)
INSERT INTO transiciones (desde, hacia) VALUES (2, 4);

UPDATE configuracion
SET descripcion = 'Días desde que TICs recibe el equipo para solucionarlo; si no, se archiva y se devuelve'
WHERE clave = 'dias_espera';

-- Igual que en la 001, pero el archivado cuenta desde equipo_recibido_en (antes, en_espera_desde)
CREATE OR REPLACE FUNCTION tickets_antes() RETURNS trigger
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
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
      -- Solo se archiva si el equipo esta en TICs y vencio el plazo; la fecha es la del vencimiento real
      IF OLD.equipo_recibido_en IS NULL THEN
        RAISE EXCEPTION 'Solo se archiva un ticket con el equipo en TICs.';
      END IF;
      IF OLD.equipo_recibido_en + make_interval(days => dias_espera()) > now() THEN
        RAISE EXCEPTION 'El equipo todavía no cumple % días en TICs.', dias_espera();
      END IF;
      NEW.archivado_en := OLD.equipo_recibido_en + make_interval(days => dias_espera());
    ELSIF NEW.estado_id = 2 AND OLD.estado_id IN (3, 4) THEN
      -- Se retoma: si fue un reabrir, el equipo se vuelve a recibir (y el plazo empieza de nuevo)
      NEW.en_espera_desde := NULL;
      IF OLD.estado_id = 4 THEN
        NEW.archivado_en := NULL;
        NEW.equipo_recibido_en := NULL;
        NEW.equipo_devuelto_en := NULL;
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
  IF OLD.equipo_recibido_en IS NULL AND NEW.equipo_recibido_en IS NOT NULL THEN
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

-- Archiva los tickets EN PROCESO o EN ESPERA cuyo equipo cumplio el plazo en TICs sin solucion.
-- Se puede llamar muchas veces sin dano. Devuelve cuantos archivo.
CREATE OR REPLACE FUNCTION archivar_vencidos() RETURNS INT
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
DECLARE
  v_total INT;
BEGIN
  UPDATE tickets SET estado_id = 4
  WHERE estado_id IN (2, 3)
    AND equipo_recibido_en IS NOT NULL
    AND equipo_recibido_en + make_interval(days => dias_espera()) <= now();
  GET DIAGNOSTICS v_total = ROW_COUNT;
  RETURN v_total;
END;
$$;

INSERT INTO migraciones (version) VALUES ('005_plazo_desde_recepcion');

COMMIT;
