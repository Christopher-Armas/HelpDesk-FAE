-- Migración 002: teléfono de contacto obligatorio en cada ticket
-- Requiere 001_tickets.sql. Ejecutar una sola vez:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/002_telefono_ticket.sql

BEGIN;

ALTER TABLE tickets ADD COLUMN telefono VARCHAR(20);

-- Tickets ya registrados: se toma el teléfono del escalafón
UPDATE tickets t SET telefono = p.telefono FROM personal p WHERE p.cedula = t.cedula;

-- Celular 09 + 8 dígitos, o fijo 0X + 7 dígitos (mismo formato que el escalafón)
ALTER TABLE tickets
  ALTER COLUMN telefono SET NOT NULL,
  ADD CHECK (telefono ~ '^(09[0-9]{8}|0[2-7][0-9]{7})$');

INSERT INTO migraciones (version) VALUES ('002_telefono_ticket');

COMMIT;
