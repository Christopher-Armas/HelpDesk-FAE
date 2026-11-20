-- Migracion 009: en Altas se pueden corregir el grado, el reparto y el telefono de la persona
-- (por ejemplo, si ascendio o cambio de reparto). El cambio se guarda en el escalafon y queda en
-- personal_historial con el antes y el despues, la PC y el ticket donde se hizo.
-- Los nombres y la cedula no se cambian desde la app.
-- Requiere 001 a 008. Ejecutar una sola vez, como postgres, y despues usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/009_actualizar_personal.sql

BEGIN;

CREATE TABLE personal_historial (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  fecha      TIMESTAMPTZ NOT NULL DEFAULT now(),
  cedula     VARCHAR(13) NOT NULL REFERENCES personal(cedula),
  dato       TEXT NOT NULL CHECK (dato IN ('grado', 'reparto', 'telefono')),
  antes      TEXT,
  despues    TEXT,
  pc         TEXT,
  ticket_id  INT REFERENCES tickets(id)
);

CREATE INDEX ON personal_historial (cedula);

-- Actualiza el grado, el reparto y el telefono de una persona y anota cada dato que cambio.
-- Devuelve cuantos datos cambiaron (0 si todo era igual). Se puede llamar sin dano aunque no cambie nada.
CREATE FUNCTION actualizar_personal(
  p_cedula TEXT, p_grado_id INT, p_reparto_id INT, p_telefono TEXT, p_pc TEXT,
  p_ticket_id INT DEFAULT NULL)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_grado_id   INT;
  v_reparto_id INT;
  v_telefono   TEXT;
  v_cambios    INT := 0;
BEGIN
  SELECT grado_id, reparto_id, telefono INTO v_grado_id, v_reparto_id, v_telefono
  FROM personal WHERE cedula = p_cedula FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La cédula % no consta en el escalafón.', p_cedula;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM grados WHERE id = p_grado_id) THEN
    RAISE EXCEPTION 'El grado elegido no existe.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM repartos WHERE id = p_reparto_id) THEN
    RAISE EXCEPTION 'El reparto elegido no existe.';
  END IF;
  IF coalesce(p_telefono, '') !~ '^(09[0-9]{8}|0[2-7][0-9]{7})$' THEN
    RAISE EXCEPTION 'El teléfono % no es válido.', p_telefono;
  END IF;

  IF p_grado_id <> v_grado_id THEN
    INSERT INTO personal_historial (cedula, dato, antes, despues, pc, ticket_id)
    SELECT p_cedula, 'grado', a.nombre, d.nombre, p_pc, p_ticket_id
    FROM grados a, grados d WHERE a.id = v_grado_id AND d.id = p_grado_id;
    v_cambios := v_cambios + 1;
  END IF;

  IF p_reparto_id <> v_reparto_id THEN
    INSERT INTO personal_historial (cedula, dato, antes, despues, pc, ticket_id)
    SELECT p_cedula, 'reparto', a.nombre, d.nombre, p_pc, p_ticket_id
    FROM repartos a, repartos d WHERE a.id = v_reparto_id AND d.id = p_reparto_id;
    v_cambios := v_cambios + 1;
  END IF;

  IF p_telefono IS DISTINCT FROM v_telefono THEN
    INSERT INTO personal_historial (cedula, dato, antes, despues, pc, ticket_id)
    VALUES (p_cedula, 'telefono', v_telefono, p_telefono, p_pc, p_ticket_id);
    v_cambios := v_cambios + 1;
  END IF;

  IF v_cambios > 0 THEN
    UPDATE personal SET grado_id = p_grado_id, reparto_id = p_reparto_id, telefono = p_telefono
    WHERE cedula = p_cedula;
  END IF;
  RETURN v_cambios;
END;
$$;

INSERT INTO migraciones (version) VALUES ('009_actualizar_personal');

COMMIT;
