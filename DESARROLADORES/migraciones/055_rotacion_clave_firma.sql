-- Migracion 055: cambiar la clave de firma de las actualizaciones desde la app (rotacion de clave).
-- El administrador, en Actualizaciones del programa, crea una clave nueva y la firma con la clave
-- vigente; aqui se guarda la clave publica nueva con esa firma. Cada PC empieza por la clave que trae
-- el programa y sigue la cadena: acepta una clave nueva solo si la firmo la vigente, y desde ahi
-- revisa las versiones con la ultima clave valida. La base solo guarda: una fila escrita por quien
-- no tiene la clave vigente no pasa la revision de las PCs y se ignora.
-- Requiere 001 a 054. Ejecutar una sola vez, como postgres (con PGCLIENTENCODING=UTF8 en Windows),
-- y despues usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/055_rotacion_clave_firma.sql

BEGIN;

CREATE TABLE claves_firma (
  id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- Clave publica nueva (Ed25519, PEM)
  clave_publica TEXT NOT NULL UNIQUE
                CHECK (clave_publica LIKE '-----BEGIN PUBLIC KEY-----%' AND length(clave_publica) < 1000),
  -- Firma de la clave vigente sobre "helpdesk-ti|clave|<clave publica nueva>"
  firma         TEXT NOT NULL CHECK (length(firma) BETWEEN 40 AND 200),
  creada_por    VARCHAR(100) NOT NULL,
  creada_en     TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);

CREATE FUNCTION registrar_clave_firma(p_clave_publica TEXT, p_firma TEXT, p_usuario TEXT)
RETURNS INT
LANGUAGE sql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
  INSERT INTO claves_firma (clave_publica, firma, creada_por)
  VALUES (btrim(p_clave_publica), p_firma, coalesce(nullif(btrim(p_usuario), ''), 'SIN NOMBRE'))
  RETURNING id
$$;

REVOKE ALL ON FUNCTION registrar_clave_firma(TEXT, TEXT, TEXT) FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('055_rotacion_clave_firma');

COMMIT;
