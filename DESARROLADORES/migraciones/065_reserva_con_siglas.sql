-- Complemento de la 063 (2026-11-30): en reservar_ticket_del_anio el "id" de la salida chocaba con
-- repartos.id al traer las siglas ("la referencia a la columna id es ambigua"). Se usa una
-- variable aparte. Lo encontro la prueba de la 063.
BEGIN;

CREATE OR REPLACE FUNCTION reservar_ticket_del_anio(p_pc TEXT, p_reparto INT, OUT id INT,
  OUT anio SMALLINT, OUT numero INT, OUT sigla TEXT) RETURNS RECORD
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_reserva INT := reservar_numero_ticket(p_pc, p_reparto);
BEGIN
  id := v_reserva;
  SELECT r.anio, r.numero_anual, rp.nombre INTO anio, numero, sigla
  FROM ticket_reservas r JOIN repartos rp ON rp.id = r.reparto_id WHERE r.numero = v_reserva;
END;
$$;

INSERT INTO migraciones(version) VALUES ('065_reserva_con_siglas');
COMMIT;
