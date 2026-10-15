-- Migración 001: tablas de tickets
-- Requiere db/schema.sql (personal). Ejecutar una sola vez:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/001_tickets.sql

BEGIN;

-- Registro de migraciones aplicadas
CREATE TABLE migraciones (
  version     VARCHAR(100) PRIMARY KEY,
  aplicada_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Estados del ticket (fijos; ANULADO reemplaza al borrado)
CREATE TABLE estados (
  id     SMALLINT PRIMARY KEY,
  nombre VARCHAR(30) NOT NULL UNIQUE
);

INSERT INTO estados (id, nombre) VALUES
  (1, 'PENDIENTE'),
  (2, 'EN ATENCIÓN'),
  (3, 'SOLUCIONADO'),
  (4, 'ANULADO');

-- Técnicos que atienden (la cédula queda para el login de la Fase 2)
CREATE TABLE tecnicos (
  id        INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cedula    VARCHAR(13) UNIQUE REFERENCES personal(cedula),
  nombres   VARCHAR(200) NOT NULL,
  activo    BOOLEAN NOT NULL DEFAULT true,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tickets: el id es el número del ticket (se muestra como 001, 002...)
CREATE TABLE tickets (
  id               INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cedula           VARCHAR(13) NOT NULL REFERENCES personal(cedula),
  descripcion      TEXT NOT NULL CHECK (btrim(descripcion) <> ''),
  estado_id        SMALLINT NOT NULL DEFAULT 1 REFERENCES estados(id),
  tecnico_id       INT REFERENCES tecnicos(id),
  falla_encontrada TEXT,
  observaciones    TEXT,
  solucion         TEXT,
  motivo_anulacion TEXT,
  creado_en        TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizado_en   TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Anular exige motivo
  CHECK (estado_id <> 4 OR btrim(coalesce(motivo_anulacion, '')) <> ''),
  -- Solucionar exige técnico y solución
  CHECK (estado_id <> 3 OR (tecnico_id IS NOT NULL AND btrim(coalesce(solucion, '')) <> ''))
);

-- Índices para la pantalla Consulta (filtros por estado, cédula y fecha)
CREATE INDEX ON tickets (estado_id);
CREATE INDEX ON tickets (cedula);
CREATE INDEX ON tickets (creado_en);

INSERT INTO migraciones (version) VALUES ('001_tickets');

COMMIT;
