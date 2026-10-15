-- Usuario limitado con el que se conecta la app (nunca con postgres).
-- Se corre después de cada migración (se puede repetir sin daño), como postgres:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -v clave='...' -f db/migraciones/usuario_app.sql
-- Si helpdesk_app ya existe, conserva su clave.

\set ON_ERROR_STOP 1

SELECT NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'helpdesk_app') AS crear_rol \gset
\if :crear_rol
CREATE ROLE helpdesk_app LOGIN PASSWORD :'clave';
\endif

BEGIN;

GRANT CONNECT ON DATABASE "HelpDesk" TO helpdesk_app;
GRANT USAGE ON SCHEMA public TO helpdesk_app;

-- Escalafón: solo lectura y sin columnas de más
GRANT SELECT (cedula, nombres, telefono, grado_id, reparto_id) ON personal TO helpdesk_app;
GRANT SELECT ON grados, repartos TO helpdesk_app;

-- Catálogos: solo lectura (se editan como postgres; pantalla en la Fase 2)
GRANT SELECT ON configuracion, estados, transiciones, categorias, tecnicos TO helpdesk_app;

-- Tickets: leer, crear y actualizar. Nunca borrar.
GRANT SELECT, INSERT, UPDATE ON tickets TO helpdesk_app;

-- Historial: solo lectura (lo escribe la base)
GRANT SELECT ON ticket_historial TO helpdesk_app;

GRANT EXECUTE ON FUNCTION archivar_vencidos(), dias_espera() TO helpdesk_app;

COMMIT;
