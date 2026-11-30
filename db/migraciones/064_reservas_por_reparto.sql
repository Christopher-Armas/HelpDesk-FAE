-- Complemento de la 063 (2026-11-30): las reservas de N.o tambien tenian un unico por ano
-- (ticket_reservas_anio_numero). Con un contador por reparto, el mismo N.o se repite entre
-- repartos: el unico pasa a ser por reparto y ano. Lo encontro la prueba de la 063.
BEGIN;

ALTER TABLE ticket_reservas DROP CONSTRAINT ticket_reservas_anio_numero;
ALTER TABLE ticket_reservas
  ADD CONSTRAINT ticket_reservas_reparto_anio_numero UNIQUE (reparto_id, anio, numero_anual);

INSERT INTO migraciones(version) VALUES ('064_reservas_por_reparto');
COMMIT;
