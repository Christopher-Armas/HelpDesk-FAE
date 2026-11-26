-- Borra los tickets, los tecnicos y los informes tecnicos de prueba y reinicia la numeracion.
-- Conserva administradores, escalafon, equipos, cuentas de usuarios, imagenes y configuracion.
-- Solo antes del uso real y con respaldo verificado antes. Ejecutar como postgres:
--   psql -U postgres -d HelpDesk -f DESARROLADORES/limpiar_datos_de_prueba.sql
\set ON_ERROR_STOP 1
BEGIN;
DELETE FROM ticket_historial;
UPDATE personal_historial SET ticket_id = NULL WHERE ticket_id IS NOT NULL;
DELETE FROM tickets;
DELETE FROM ticket_reservas;
DELETE FROM numeracion_anual;
DELETE FROM informes_tecnicos;
DELETE FROM numeracion_informes;
DELETE FROM tecnicos;
-- Los contadores internos vuelven a empezar
SELECT setval(pg_get_serial_sequence('tickets', 'id'), 1, false);
SELECT setval(pg_get_serial_sequence('ticket_historial', 'id'), 1, false);
SELECT setval(pg_get_serial_sequence('tecnicos', 'id'), 1, false);
SELECT setval(pg_get_serial_sequence('informes_tecnicos', 'id'), 1, false);
COMMIT;
SELECT (SELECT count(*) FROM tickets) tickets, (SELECT count(*) FROM ticket_historial) historial,
  (SELECT count(*) FROM ticket_reservas) reservas, (SELECT count(*) FROM tecnicos) tecnicos,
  (SELECT count(*) FROM informes_tecnicos) informes, (SELECT count(*) FROM administradores) admins,
  (SELECT count(*) FROM personal WHERE vigente) personal, (SELECT count(*) FROM equipos) equipos;
