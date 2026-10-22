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

-- Tickets: leer y actualizar. Nunca borrar. Se crean solo con registrar_ticket()
-- (exige un número reservado), no con un INSERT directo (003).
GRANT SELECT, UPDATE ON tickets TO helpdesk_app;
REVOKE INSERT ON tickets FROM helpdesk_app;

-- Historial y reservas: solo lectura (los escribe la base)
GRANT SELECT ON ticket_historial, ticket_reservas TO helpdesk_app;

-- Imágenes de la app (007): solo lectura. Se cargan como postgres con db/imagenes/cargar_imagenes.mjs
GRANT SELECT ON imagenes TO helpdesk_app;

GRANT EXECUTE ON FUNCTION archivar_vencidos(), dias_espera(),
  reservar_numero_ticket(TEXT), registrar_ticket(INT, TEXT, TEXT, TEXT, TEXT, BOOLEAN),
  agregar_tecnico(TEXT) TO helpdesk_app;

COMMIT;
