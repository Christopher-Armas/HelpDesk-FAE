-- Numeracion por reparto (2026-11-30, pedido del ingeniero de TICs): cada reparto lleva su propio
-- contador por ano. Manta empieza en 001, Comando General en 001, y cada uno suma por su cuenta. El
-- N.o se muestra con las siglas del reparto: "BAMAS-001/2026". Cada ano todos vuelven a 001.
-- - tickets.reparto_id: el reparto del que salio el N.o (foto al generar: si la persona cambia de
--   reparto, sus tickets no se mueven). Al generar se propone el reparto de la persona y se puede
--   elegir otro.
-- - numeracion_anual pasa a (reparto, ano).
-- - Los tickets que ya habia toman el reparto actual de su solicitante; los contadores siguen desde
--   el mayor N.o de cada reparto, asi no se repite ninguno.
-- Solo la numeracion: los tecnicos siguen viendo todos los tickets (manual tecnico, capitulo 16).
BEGIN;

ALTER TABLE ticket_reservas ADD COLUMN reparto_id INT REFERENCES repartos(id);
ALTER TABLE tickets ADD COLUMN reparto_id INT REFERENCES repartos(id);

-- Completar lo que ya habia, sin pasar por las reglas de cambio de estado (cerrados incluidos)
ALTER TABLE tickets DISABLE TRIGGER USER;
UPDATE tickets t SET reparto_id = p.reparto_id FROM personal p WHERE p.cedula = t.cedula;
UPDATE tickets SET reparto_id = (SELECT min(id) FROM repartos WHERE nombre = 'COMG')
WHERE reparto_id IS NULL;
ALTER TABLE tickets ENABLE TRIGGER USER;
UPDATE ticket_reservas r SET reparto_id = t.reparto_id FROM tickets t WHERE t.id = r.numero;
-- Reservas sin usar (se generaron y no se registraron): al reparto del Comando General
UPDATE ticket_reservas SET reparto_id = coalesce(
  (SELECT min(id) FROM repartos WHERE nombre = 'COMG'), (SELECT min(id) FROM repartos))
WHERE reparto_id IS NULL;
ALTER TABLE tickets ALTER COLUMN reparto_id SET NOT NULL;
ALTER TABLE ticket_reservas ALTER COLUMN reparto_id SET NOT NULL;

-- El N.o se repite entre repartos, no dentro del mismo reparto y ano
ALTER TABLE tickets DROP CONSTRAINT tickets_anio_numero;
ALTER TABLE tickets ADD CONSTRAINT tickets_reparto_anio_numero UNIQUE (reparto_id, anio, numero);

-- Contadores por reparto y ano, desde el mayor N.o ya usado o reservado
ALTER TABLE numeracion_anual DROP CONSTRAINT numeracion_anual_pkey;
DELETE FROM numeracion_anual;
ALTER TABLE numeracion_anual ADD COLUMN reparto_id INT NOT NULL REFERENCES repartos(id);
ALTER TABLE numeracion_anual ADD PRIMARY KEY (reparto_id, anio);
INSERT INTO numeracion_anual (reparto_id, anio, ultimo)
SELECT reparto_id, anio, max(n) FROM (
  SELECT reparto_id, anio, numero AS n FROM tickets
  UNION ALL
  SELECT reparto_id, anio, numero_anual FROM ticket_reservas
) x
GROUP BY reparto_id, anio;

-- Siguiente N.o del reparto en ese ano
DROP FUNCTION siguiente_numero_anual(SMALLINT);
CREATE FUNCTION siguiente_numero_anual(p_reparto INT, p_anio SMALLINT) RETURNS INT
LANGUAGE sql
SET search_path FROM CURRENT
AS $$
  INSERT INTO numeracion_anual (reparto_id, anio, ultimo) VALUES (p_reparto, p_anio, 1)
  ON CONFLICT (reparto_id, anio) DO UPDATE SET ultimo = numeracion_anual.ultimo + 1
  RETURNING ultimo
$$;

-- Al insertar: el N.o y el reparto de la reserva. Sin reserva (no deberia pasar), el reparto de
-- la persona y el siguiente N.o de ese reparto.
CREATE OR REPLACE FUNCTION tickets_numero_anual() RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
BEGIN
  IF NEW.anio IS NULL OR NEW.numero IS NULL THEN
    SELECT r.anio, r.numero_anual, r.reparto_id INTO NEW.anio, NEW.numero, NEW.reparto_id
    FROM ticket_reservas r WHERE r.numero = NEW.id;
    IF NOT FOUND THEN
      NEW.reparto_id := coalesce(NEW.reparto_id,
        (SELECT reparto_id FROM personal WHERE cedula = NEW.cedula));
      NEW.anio := extract(year FROM coalesce(NEW.creado_en, now()) AT TIME ZONE 'America/Guayaquil');
      NEW.numero := siguiente_numero_anual(NEW.reparto_id, NEW.anio);
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- El reparto del ticket tampoco se cambia despues (como su N.o)
CREATE FUNCTION tickets_reparto_fijo() RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
BEGIN
  IF NEW.reparto_id IS DISTINCT FROM OLD.reparto_id THEN
    RAISE EXCEPTION 'El reparto del ticket no se puede cambiar.';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER tickets_reparto_fijo BEFORE UPDATE OF reparto_id ON tickets
  FOR EACH ROW EXECUTE FUNCTION tickets_reparto_fijo();

-- Reservar el N.o al pulsar "Generar ticket": ahora del reparto elegido
DROP FUNCTION reservar_ticket_del_anio(TEXT);
DROP FUNCTION reservar_numero_ticket(TEXT);

CREATE FUNCTION reservar_numero_ticket(p_pc TEXT, p_reparto INT) RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_id   INT := nextval(pg_get_serial_sequence('tickets', 'id'));
  v_anio SMALLINT := extract(year FROM hoy_ecuador());
BEGIN
  IF NOT EXISTS (SELECT 1 FROM repartos WHERE id = p_reparto) THEN
    RAISE EXCEPTION 'Elija el reparto del ticket.';
  END IF;
  INSERT INTO ticket_reservas (numero, pc, anio, numero_anual, reparto_id)
  VALUES (v_id, coalesce(nullif(btrim(p_pc), ''), 'SIN NOMBRE'), v_anio,
          siguiente_numero_anual(p_reparto, v_anio), p_reparto);
  RETURN v_id;
END;
$$;

CREATE FUNCTION reservar_ticket_del_anio(p_pc TEXT, p_reparto INT, OUT id INT, OUT anio SMALLINT,
  OUT numero INT, OUT sigla TEXT) RETURNS RECORD
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
BEGIN
  id := reservar_numero_ticket(p_pc, p_reparto);
  SELECT r.anio, r.numero_anual, rp.nombre INTO anio, numero, sigla
  FROM ticket_reservas r JOIN repartos rp ON rp.id = r.reparto_id WHERE r.numero = id;
END;
$$;

REVOKE ALL ON FUNCTION reservar_numero_ticket(TEXT, INT) FROM PUBLIC;
REVOKE ALL ON FUNCTION reservar_ticket_del_anio(TEXT, INT) FROM PUBLIC;
REVOKE ALL ON FUNCTION siguiente_numero_anual(INT, SMALLINT) FROM PUBLIC;
INSERT INTO migraciones(version) VALUES ('063_numeracion_por_reparto');
COMMIT;
