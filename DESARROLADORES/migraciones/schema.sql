-- Estructura de la base de datos HelpDesk

-- Catalogo de repartos (38 en el Excel)
CREATE TABLE repartos (
  id     SERIAL PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL UNIQUE
);

-- Catalogo de grados (24 en el Excel)
CREATE TABLE grados (
  id     SERIAL PRIMARY KEY,
  nombre VARCHAR(80) NOT NULL UNIQUE
);

-- Personal del escalafon
CREATE TABLE personal (
  cedula      VARCHAR(13)  PRIMARY KEY,
  nombres     VARCHAR(200) NOT NULL,
  sexo        VARCHAR(10)  NOT NULL,
  telefono    VARCHAR(20),
  reparto_id  INT NOT NULL REFERENCES repartos(id),
  grado_id    INT NOT NULL REFERENCES grados(id)
);

-- Tickets, estados, tecnicos, categorias e historial: db/migraciones/ (en orden: 001, 002...)
-- Despues de cada migracion: db/migraciones/usuario_app.sql
