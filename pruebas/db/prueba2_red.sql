\set ON_ERROR_STOP 1
SELECT NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'helpdesk_app') AS crear_rol \gset
\if :crear_rol
CREATE ROLE helpdesk_app LOGIN PASSWORD :'clave';
\endif
BEGIN;
GRANT CONNECT ON DATABASE "HelpDesk" TO helpdesk_app;
GRANT USAGE ON SCHEMA prueba2, public TO helpdesk_app;
GRANT SELECT ON prueba2.estados, prueba2.tecnicos TO helpdesk_app;
GRANT SELECT, INSERT, UPDATE ON prueba2.tickets TO helpdesk_app;
GRANT SELECT (cedula, nombres, grado_id, reparto_id) ON public.personal TO helpdesk_app;
GRANT SELECT ON public.grados, public.repartos TO helpdesk_app;
CREATE OR REPLACE FUNCTION prueba2.marcar_actualizado() RETURNS trigger AS $$
BEGIN
  NEW.actualizado_en := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE OR REPLACE TRIGGER tickets_actualizado
  BEFORE UPDATE ON prueba2.tickets
  FOR EACH ROW EXECUTE FUNCTION prueba2.marcar_actualizado();
CREATE OR REPLACE FUNCTION prueba2.avisar_cambio() RETURNS trigger AS $$
BEGIN
  PERFORM pg_notify('prueba2_tickets',
    json_build_object('id', NEW.id, 'accion', TG_OP, 'estado_id', NEW.estado_id)::text);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE OR REPLACE TRIGGER tickets_aviso
  AFTER INSERT OR UPDATE ON prueba2.tickets
  FOR EACH ROW EXECUTE FUNCTION prueba2.avisar_cambio();
INSERT INTO prueba2.tecnicos (nombres)
SELECT 'TÉCNICO DE PRUEBA'
WHERE NOT EXISTS (SELECT 1 FROM prueba2.tecnicos);
CREATE TABLE IF NOT EXISTS prueba2.red_prueba (
  id        INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  problema  TEXT NOT NULL CHECK (btrim(problema) <> ''),
  equipo    VARCHAR(100) NOT NULL,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE prueba2.red_prueba
  ADD COLUMN IF NOT EXISTS estado VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE'
    CHECK (estado IN ('PENDIENTE', 'EN PROCESO', 'ARCHIVADO')),
  ADD COLUMN IF NOT EXISTS actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now();
GRANT SELECT, INSERT ON prueba2.red_prueba TO helpdesk_app;
GRANT UPDATE (estado) ON prueba2.red_prueba TO helpdesk_app;
CREATE OR REPLACE TRIGGER red_prueba_actualizado
  BEFORE UPDATE ON prueba2.red_prueba
  FOR EACH ROW EXECUTE FUNCTION prueba2.marcar_actualizado();
CREATE OR REPLACE FUNCTION prueba2.avisar_red_prueba() RETURNS trigger AS $$
BEGIN
  PERFORM pg_notify('prueba2_red', json_build_object(
    'id', NEW.id, 'accion', TG_OP, 'equipo', NEW.equipo, 'estado', NEW.estado)::text);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE OR REPLACE TRIGGER red_prueba_aviso
  AFTER INSERT OR UPDATE ON prueba2.red_prueba
  FOR EACH ROW EXECUTE FUNCTION prueba2.avisar_red_prueba();
INSERT INTO prueba2.migraciones (version) VALUES ('002_red_y_avisos')
ON CONFLICT (version) DO NOTHING;
COMMIT;
