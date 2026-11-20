-- Migracion 034: numeracion de los tickets por ano (pedido del ingeniero con el cierre de ano, 031).
-- Cada ano la numeracion empieza en 001: el ticket se nombra "001/2027", como la hoja impresa
-- ("TICKET N.º 001 / 2027").
-- - tickets.anio y tickets.numero: el ano y el numero dentro de ese ano (unicos juntos).
-- - El id interno NO se reinicia: sigue uniendo el historial, las reservas y todo lo demas.
-- - El numero del ano se aparta al presionar "Generar ticket" (como en la 003), asi que se ve desde
--   el principio. El ticket queda en el ano en que se genero, aunque se registre pasada la
--   medianoche del 31 de diciembre. Si se cancela, ese numero se salta (igual que antes).
-- - Los tickets de antes conservan su numero (numero = id), para que las hojas ya impresas sigan
--   valiendo.
-- Requiere 001 a 033. Ejecutar una sola vez, como postgres, y despues usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/034_numeracion_por_anio.sql

BEGIN;

-- El ultimo numero usado de cada ano. Se bloquea la fila del ano al apartar: dos PCs que generan
-- a la vez nunca reciben el mismo numero.
CREATE TABLE numeracion_anual (
  anio   SMALLINT PRIMARY KEY CHECK (anio BETWEEN 2000 AND 2999),
  ultimo INT NOT NULL CHECK (ultimo >= 0)
);

ALTER TABLE ticket_reservas
  ADD COLUMN anio SMALLINT,
  ADD COLUMN numero_anual INT;
UPDATE ticket_reservas
SET anio = extract(year FROM reservado_en AT TIME ZONE 'America/Guayaquil'), numero_anual = numero;
ALTER TABLE ticket_reservas
  ALTER COLUMN anio SET NOT NULL,
  ALTER COLUMN numero_anual SET NOT NULL,
  ADD CONSTRAINT ticket_reservas_anio_numero UNIQUE (anio, numero_anual);

ALTER TABLE tickets
  ADD COLUMN anio SMALLINT,
  ADD COLUMN numero INT;
-- Los de antes: el mismo numero de siempre, en el ano de su reserva (o de su fecha si no tiene).
-- Sin los disparadores: no es una correccion del ticket y no debe ir a su historial.
ALTER TABLE tickets DISABLE TRIGGER USER;
UPDATE tickets t
SET numero = t.id,
    anio = coalesce((SELECT r.anio FROM ticket_reservas r WHERE r.numero = t.id),
                    extract(year FROM t.creado_en AT TIME ZONE 'America/Guayaquil'));
ALTER TABLE tickets ENABLE TRIGGER USER;
ALTER TABLE tickets
  ALTER COLUMN anio SET NOT NULL,
  ALTER COLUMN numero SET NOT NULL,
  ADD CONSTRAINT tickets_anio_numero UNIQUE (anio, numero);

-- Arranca cada ano con lo que ya se uso (en 2026, la numeracion sigue donde iba)
INSERT INTO numeracion_anual (anio, ultimo)
SELECT anio, max(n)
FROM (SELECT anio, numero_anual AS n FROM ticket_reservas
      UNION ALL SELECT anio, numero FROM tickets) u
GROUP BY anio;

-- Aparta el siguiente numero del ano (bloquea la fila de ese ano hasta terminar)
CREATE FUNCTION siguiente_numero_anual(p_anio SMALLINT) RETURNS INT
LANGUAGE sql
SET search_path FROM CURRENT
AS $$
  INSERT INTO numeracion_anual (anio, ultimo) VALUES (p_anio, 1)
  ON CONFLICT (anio) DO UPDATE SET ultimo = numeracion_anual.ultimo + 1
  RETURNING ultimo
$$;

-- Igual que en la 003 (devuelve el id interno), y ademas aparta el numero del ano
CREATE OR REPLACE FUNCTION reservar_numero_ticket(p_pc TEXT) RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_id   INT := nextval(pg_get_serial_sequence('tickets', 'id'));
  v_anio SMALLINT := extract(year FROM hoy_ecuador());
BEGIN
  INSERT INTO ticket_reservas (numero, pc, anio, numero_anual)
  VALUES (v_id, coalesce(nullif(btrim(p_pc), ''), 'SIN NOMBRE'), v_anio,
          siguiente_numero_anual(v_anio));
  RETURN v_id;
END;
$$;

-- La que usa la app: aparta el numero y lo devuelve con su ano, para mostrar "001/2027"
CREATE FUNCTION reservar_ticket_del_anio(p_pc TEXT, OUT id INT, OUT anio SMALLINT, OUT numero INT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
BEGIN
  id := reservar_numero_ticket(p_pc);
  SELECT r.anio, r.numero_anual INTO anio, numero FROM ticket_reservas r WHERE r.numero = id;
END;
$$;

-- Al guardar un ticket se le pone el ano y el numero de su reserva. Sin reserva (los que se
-- insertan directo, por ejemplo en las pruebas), el siguiente del ano en que se crea.
CREATE FUNCTION tickets_numero_anual() RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
BEGIN
  IF NEW.anio IS NULL OR NEW.numero IS NULL THEN
    SELECT r.anio, r.numero_anual INTO NEW.anio, NEW.numero
    FROM ticket_reservas r WHERE r.numero = NEW.id;
    IF NOT FOUND THEN
      NEW.anio := extract(year FROM coalesce(NEW.creado_en, now()) AT TIME ZONE 'America/Guayaquil');
      NEW.numero := siguiente_numero_anual(NEW.anio);
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER tickets_numero_anual
BEFORE INSERT ON tickets
FOR EACH ROW EXECUTE FUNCTION tickets_numero_anual();

-- El ano y el numero no se cambian despues
CREATE FUNCTION tickets_numero_fijo() RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.anio IS DISTINCT FROM OLD.anio OR NEW.numero IS DISTINCT FROM OLD.numero THEN
    RAISE EXCEPTION 'El número del ticket no se puede cambiar.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER tickets_numero_fijo
BEFORE UPDATE OF anio, numero ON tickets
FOR EACH ROW EXECUTE FUNCTION tickets_numero_fijo();

REVOKE ALL ON FUNCTION reservar_ticket_del_anio(TEXT), siguiente_numero_anual(SMALLINT) FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('034_numeracion_por_anio');

COMMIT;
