-- Migracion 010: al registrar un ticket con el equipo en TICs se anota quien deja el equipo
-- (puede ser el solicitante u otra persona) y el modelo del equipo (columna equipo_marca_modelo
-- de la 001). Los dos son obligatorios cuando la persona deja el equipo.
-- Requiere 001 a 008 (no depende de la 009). Ejecutar una sola vez, como postgres, y despues
-- usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/010_quien_deja_equipo.sql

BEGIN;

ALTER TABLE tickets ADD COLUMN equipo_entregado_por VARCHAR(150);

DROP FUNCTION registrar_ticket(INT, TEXT, TEXT, TEXT, TEXT, BOOLEAN);

CREATE FUNCTION registrar_ticket(
  p_numero INT, p_cedula TEXT, p_telefono TEXT, p_descripcion TEXT, p_pc TEXT,
  p_equipo_en_tics BOOLEAN DEFAULT false,
  p_entregado_por TEXT DEFAULT NULL,
  p_modelo TEXT DEFAULT NULL,
  OUT numero INT, OUT creado TIMESTAMPTZ)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
BEGIN
  IF p_equipo_en_tics AND nullif(btrim(p_entregado_por), '') IS NULL THEN
    RAISE EXCEPTION 'Escriba quién deja el equipo.';
  END IF;
  IF p_equipo_en_tics AND nullif(btrim(p_modelo), '') IS NULL THEN
    RAISE EXCEPTION 'Escriba el modelo del equipo.';
  END IF;

  UPDATE ticket_reservas SET usado = true WHERE ticket_reservas.numero = p_numero AND NOT usado;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El número de ticket % no está reservado o ya se usó.', p_numero;
  END IF;

  INSERT INTO tickets (id, cedula, telefono, descripcion, pc_registro, equipo_recibido_en,
                       equipo_entregado_por, equipo_marca_modelo)
  OVERRIDING SYSTEM VALUE
  VALUES (p_numero, p_cedula, p_telefono, p_descripcion, p_pc,
          CASE WHEN p_equipo_en_tics THEN now() END,
          CASE WHEN p_equipo_en_tics THEN upper(btrim(p_entregado_por)) END,
          CASE WHEN p_equipo_en_tics THEN btrim(p_modelo) END)
  RETURNING id, creado_en INTO numero, creado;
END;
$$;

INSERT INTO migraciones (version) VALUES ('010_quien_deja_equipo');

COMMIT;
