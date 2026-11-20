-- Migracion 003: el numero del ticket se ve desde el principio (pedido del ingeniero).
-- Al presionar "Generar ticket" la base RESERVA un numero que nadie mas puede usar; al registrar,
-- el ticket se guarda con ese numero. Si se cancela, el numero se salta y queda constancia aqui.
-- Requiere 001 y 002. Ejecutar una sola vez, como postgres:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/003_reservar_numero.sql

BEGIN;

-- Numeros reservados. Los que quedan sin usar son tickets cancelados antes de registrarse.
CREATE TABLE ticket_reservas (
  numero       INT PRIMARY KEY,
  reservado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  pc           VARCHAR(100) NOT NULL,
  usado        BOOLEAN NOT NULL DEFAULT false
);

-- Aparta el siguiente numero. Sale de la misma secuencia de los tickets, asi que nunca se repite,
-- aunque varias PCs generen a la vez.
CREATE FUNCTION reservar_numero_ticket(p_pc TEXT) RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_numero INT := nextval(pg_get_serial_sequence('tickets', 'id'));
BEGIN
  INSERT INTO ticket_reservas (numero, pc) VALUES (v_numero, coalesce(nullif(btrim(p_pc), ''), 'SIN NOMBRE'));
  RETURN v_numero;
END;
$$;

-- Registra el ticket con un numero reservado. Cada numero reservado se usa una sola vez.
CREATE FUNCTION registrar_ticket(
  p_numero INT, p_cedula TEXT, p_telefono TEXT, p_descripcion TEXT, p_pc TEXT,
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

  INSERT INTO tickets (id, cedula, telefono, descripcion, pc_registro)
  OVERRIDING SYSTEM VALUE
  VALUES (p_numero, p_cedula, p_telefono, p_descripcion, p_pc)
  RETURNING id, creado_en INTO numero, creado;
END;
$$;

INSERT INTO migraciones (version) VALUES ('003_reservar_numero');

COMMIT;
