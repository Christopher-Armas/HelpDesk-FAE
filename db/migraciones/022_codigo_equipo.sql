-- Migración 022: código del equipo en el ticket (pedido del ingeniero, 2026-10-28).
-- Es el sticker con código de barras que cada CPU tiene a un lado (código del bien). Es opcional: a
-- veces traen un monitor o el problema es de red o cableado. Si el equipo no tiene sticker, se deja
-- vacío o se escribe S/N.
-- Un lector de código de barras escribe como un teclado: sirve el mismo campo.
-- Se guarda en MAYÚSCULAS y sin espacios de más, para que el módulo 2 (control de bienes) una los
-- tickets con sus equipos por este código sin cambiar nada.
-- Requiere 001 a 021. Ejecutar una sola vez, como postgres, y después usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/022_codigo_equipo.sql

BEGIN;

ALTER TABLE tickets ADD COLUMN equipo_codigo VARCHAR(30)
  CONSTRAINT equipo_codigo_formato
  CHECK (equipo_codigo = upper(regexp_replace(btrim(equipo_codigo), '\s+', ' ', 'g'))
         AND equipo_codigo <> '');

-- Para buscar los tickets de un equipo (y unirlos con el módulo 2)
CREATE INDEX tickets_equipo_codigo ON tickets (equipo_codigo) WHERE equipo_codigo IS NOT NULL;

-- Igual que en la 010, con el código del equipo al final
DROP FUNCTION registrar_ticket(INT, TEXT, TEXT, TEXT, TEXT, BOOLEAN, TEXT, TEXT);

CREATE FUNCTION registrar_ticket(
  p_numero INT, p_cedula TEXT, p_telefono TEXT, p_descripcion TEXT, p_pc TEXT,
  p_equipo_en_tics BOOLEAN DEFAULT false,
  p_entregado_por TEXT DEFAULT NULL,
  p_modelo TEXT DEFAULT NULL,
  p_equipo_codigo TEXT DEFAULT NULL,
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

  UPDATE ticket_reservas SET usado = true WHERE ticket_reservas.numero = p_numero AND NOT usado;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El número de ticket % no está reservado o ya se usó.', p_numero;
  END IF;

  INSERT INTO tickets (id, cedula, telefono, descripcion, pc_registro, equipo_recibido_en,
                       equipo_entregado_por, equipo_marca_modelo, equipo_codigo)
  OVERRIDING SYSTEM VALUE
  VALUES (p_numero, p_cedula, p_telefono, p_descripcion, p_pc,
          CASE WHEN p_equipo_en_tics THEN now() END,
          CASE WHEN p_equipo_en_tics THEN upper(btrim(p_entregado_por)) END,
          CASE WHEN p_equipo_en_tics THEN btrim(p_modelo) END,
          v_codigo)
  RETURNING id, creado_en INTO numero, creado;
END;
$$;

INSERT INTO migraciones (version) VALUES ('022_codigo_equipo');

COMMIT;
