-- Migracion 030: se quitan el correo y las hojas firmadas (pedido de Christopher, 2026-11-05).
-- En TICs dijeron que no se usara el correo y que ellos mismos veran como firman: la orden de
-- trabajo se sigue imprimiendo igual y la firman como decidan. Se deshace lo de la 027 y la 028:
-- - personal.correo y guardar_correo(); los cambios de correo anotados en personal_historial.
-- - hojas_firmadas, adjuntar_hoja_firmada() y "Hojas por firmar" (hojas_firmadas_desde).
-- - notificaciones, el disparador tickets_notificar y marcar_aviso_enviado().
-- Las notas "Hoja firmada adjuntada" que hubiera en ticket_historial se quedan: son historia.
-- Las migraciones 027 y 028 no se borran: ya estan aplicadas en la oficina y en casa.
-- Requiere 001 a 029. Ejecutar una sola vez, como postgres, y despues usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/030_quitar_correo_y_hojas_firmadas.sql

BEGIN;

-- Avisos por correo
DROP TRIGGER tickets_notificar ON tickets;
DROP FUNCTION tickets_notificar();
DROP FUNCTION marcar_aviso_enviado(INT, TEXT, TEXT, TEXT);
DROP TABLE notificaciones;

-- Hojas firmadas
DROP FUNCTION adjuntar_hoja_firmada(INT, TEXT, BYTEA, INT, TEXT, TEXT, TEXT, TEXT);
DROP TABLE hojas_firmadas;
DELETE FROM configuracion WHERE clave = 'hojas_firmadas_desde';

-- Correo de la persona
DROP FUNCTION guardar_correo(TEXT, TEXT, TEXT, INT);
DELETE FROM personal_historial WHERE dato = 'correo';
ALTER TABLE personal_historial DROP CONSTRAINT personal_historial_dato_check;
ALTER TABLE personal_historial ADD CONSTRAINT personal_historial_dato_check
  CHECK (dato IN ('grado', 'reparto', 'telefono', 'directoria', 'seccion', 'subseccion'));
ALTER TABLE personal DROP COLUMN correo;

INSERT INTO migraciones (version) VALUES ('030_quitar_correo_y_hojas_firmadas');

COMMIT;
