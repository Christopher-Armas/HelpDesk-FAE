BEGIN;
CREATE SCHEMA IF NOT EXISTS prueba2;
CREATE TABLE prueba2.migraciones (
  version     VARCHAR(100) PRIMARY KEY,
  aplicada_en TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE prueba2.estados (
  id     SMALLINT PRIMARY KEY,
  nombre VARCHAR(30) NOT NULL UNIQUE
);
INSERT INTO prueba2.estados (id, nombre) VALUES
  (1, 'PENDIENTE'),
  (2, 'EN ATENCIÓN'),
  (3, 'SOLUCIONADO'),
  (4, 'ANULADO');
CREATE TABLE prueba2.tecnicos (
  id        INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cedula    VARCHAR(13) UNIQUE REFERENCES public.personal(cedula),
  nombres   VARCHAR(200) NOT NULL,
  activo    BOOLEAN NOT NULL DEFAULT true,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE prueba2.tickets (
  id               INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cedula           VARCHAR(13) NOT NULL REFERENCES public.personal(cedula),
  descripcion      TEXT NOT NULL CHECK (btrim(descripcion) <> ''),
  estado_id        SMALLINT NOT NULL DEFAULT 1 REFERENCES prueba2.estados(id),
  tecnico_id       INT REFERENCES prueba2.tecnicos(id),
  falla_encontrada TEXT,
  observaciones    TEXT,
  solucion         TEXT,
  motivo_anulacion TEXT,
  creado_en        TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizado_en   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (estado_id <> 4 OR btrim(coalesce(motivo_anulacion, '')) <> ''),
  CHECK (estado_id <> 3 OR (tecnico_id IS NOT NULL AND btrim(coalesce(solucion, '')) <> ''))
);
CREATE INDEX ON prueba2.tickets (estado_id);
CREATE INDEX ON prueba2.tickets (cedula);
CREATE INDEX ON prueba2.tickets (creado_en);
INSERT INTO prueba2.migraciones (version) VALUES ('001_tablas_iniciales');
COMMIT;
