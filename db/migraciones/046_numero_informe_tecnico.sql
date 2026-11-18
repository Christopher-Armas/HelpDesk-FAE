-- Migración 046: número automático de los informes técnicos (pedido del ingeniero por Rosa,
-- 2026-11-18). El número de un informe, como FA-JI-H-2026-0001-O, tiene:
-- - el código de antes (FA-JI-H): lo escribe el técnico;
-- - el año: el de la fecha del informe;
-- - el número: lo pone la base, seguido y sin repetirse entre PCs, desde 0001 cada año;
-- - "-O" al final.
-- El número es solo de los informes técnicos (no lo comparten otros documentos). Se aparta al
-- guardar el PDF; si se cancela antes, no se gasta. Cada informe queda anotado en
-- informes_tecnicos (qué número se usó, con qué código y asunto, desde qué PC y cuándo).
-- Requiere 001 a 045. Ejecutar una sola vez, como postgres (con PGCLIENTENCODING=UTF8 en Windows),
-- y después usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/046_numero_informe_tecnico.sql

BEGIN;

-- El último número usado de cada año. Se bloquea la fila del año al apartar: dos PCs que guardan a
-- la vez nunca reciben el mismo número (como numeracion_anual de los tickets, 034).
CREATE TABLE numeracion_informes (
  anio   SMALLINT PRIMARY KEY CHECK (anio BETWEEN 2000 AND 2999),
  ultimo INT NOT NULL CHECK (ultimo >= 0)
);

CREATE TABLE informes_tecnicos (
  id        INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  anio      SMALLINT NOT NULL CHECK (anio BETWEEN 2000 AND 2999),
  numero    INT NOT NULL CHECK (numero > 0),
  -- El código que escribe el técnico, en mayúsculas: letras, cifras y guiones
  codigo    VARCHAR(30) NOT NULL CHECK (codigo ~ '^[A-Z0-9]+(-[A-Z0-9]+)*$'),
  asunto    VARCHAR(300) NOT NULL,
  pc        VARCHAR(100) NOT NULL,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (anio, numero)
);

-- Aparta el siguiente número del año y anota el informe. Devuelve el número (1, 2, 3...).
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

-- El número que tendría el próximo informe del año, solo para mostrarlo en la pantalla (no aparta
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
