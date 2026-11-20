-- Migracion 046: numero automatico de los informes tecnicos (pedido del ingeniero por Rosa,
-- 2026-11-18). El numero de un informe, como FA-JI-H-2026-0001-O, tiene:
-- - el codigo de antes (FA-JI-H): lo escribe el tecnico;
-- - el ano: el de la fecha del informe;
-- - el numero: lo pone la base, seguido y sin repetirse entre PCs, desde 0001 cada ano;
-- - "-O" al final.
-- El numero es solo de los informes tecnicos (no lo comparten otros documentos). Se aparta al
-- guardar el PDF; si se cancela antes, no se gasta. Cada informe queda anotado en
-- informes_tecnicos (que numero se uso, con que codigo y asunto, desde que PC y cuando).
-- Requiere 001 a 045. Ejecutar una sola vez, como postgres (con PGCLIENTENCODING=UTF8 en Windows),
-- y despues usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/046_numero_informe_tecnico.sql

BEGIN;

-- El ultimo numero usado de cada ano. Se bloquea la fila del ano al apartar: dos PCs que guardan a
-- la vez nunca reciben el mismo numero (como numeracion_anual de los tickets, 034).
CREATE TABLE numeracion_informes (
  anio   SMALLINT PRIMARY KEY CHECK (anio BETWEEN 2000 AND 2999),
  ultimo INT NOT NULL CHECK (ultimo >= 0)
);

CREATE TABLE informes_tecnicos (
  id        INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  anio      SMALLINT NOT NULL CHECK (anio BETWEEN 2000 AND 2999),
  numero    INT NOT NULL CHECK (numero > 0),
  -- El codigo que escribe el tecnico, en mayusculas: letras, cifras y guiones
  codigo    VARCHAR(30) NOT NULL CHECK (codigo ~ '^[A-Z0-9]+(-[A-Z0-9]+)*$'),
  asunto    VARCHAR(300) NOT NULL,
  pc        VARCHAR(100) NOT NULL,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (anio, numero)
);

-- Aparta el siguiente numero del ano y anota el informe. Devuelve el numero (1, 2, 3...).
CREATE FUNCTION emitir_informe_tecnico(p_anio SMALLINT, p_codigo TEXT, p_asunto TEXT, p_pc TEXT)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_numero INT;
BEGIN
  INSERT INTO numeracion_informes (anio, ultimo) VALUES (p_anio, 1)
  ON CONFLICT (anio) DO UPDATE SET ultimo = numeracion_informes.ultimo + 1
  RETURNING ultimo INTO v_numero;
  INSERT INTO informes_tecnicos (anio, numero, codigo, asunto, pc)
  VALUES (p_anio, v_numero, upper(btrim(p_codigo)), btrim(p_asunto),
          coalesce(nullif(btrim(p_pc), ''), 'SIN NOMBRE'));
  RETURN v_numero;
END;
$$;

-- El numero que tendria el proximo informe del ano, solo para mostrarlo en la pantalla (no aparta
-- nada: si otra PC guarda antes, el informe recibe el siguiente).
CREATE FUNCTION proximo_informe_tecnico(p_anio SMALLINT) RETURNS INT
LANGUAGE sql STABLE
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
  SELECT coalesce((SELECT ultimo FROM numeracion_informes WHERE anio = p_anio), 0) + 1
$$;

REVOKE ALL ON FUNCTION emitir_informe_tecnico(SMALLINT, TEXT, TEXT, TEXT),
  proximo_informe_tecnico(SMALLINT) FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('046_numero_informe_tecnico');

COMMIT;
