-- Migración 047: actualizaciones del programa por la base de datos (decisión de Christopher,
-- 2026-11-19; idea tomada de otro programa que guarda en su base la versión del cliente, su huella y
-- si es obligatoria).
-- El administrador sube desde la app el instalador nuevo (helpdesk-ti-X.Y.Z-setup.exe); se guarda
-- aquí en partes de hasta 1 MB. Cada PC, al abrir, ve si hay una versión más nueva que la suya,
-- la baja por la misma conexión que ya usa (sin carpetas compartidas ni puertos), comprueba que
-- llegó entera (SHA-256) y firmada con la clave de TICs (Ed25519), y pregunta si actualizar.
-- - La firma la revisa la app; la base solo guarda. Así, aunque alguien escribiera aquí un
--   instalador falso, ninguna PC lo instalaría.
-- - Una versión se ve recién cuando llegaron todas sus partes (lista = true).
-- - Se guardan las 2 últimas versiones; las anteriores se borran al publicar (cada una pesa
--   unos 120 MB).
-- - El respaldo diario no copia las partes (respaldo.ps1, --exclude-table-data): pesaría 100 veces
--   más. Después de restaurar, se vuelve a subir la versión.
-- Requiere 001 a 046. Ejecutar una sola vez, como postgres (con PGCLIENTENCODING=UTF8 en Windows),
-- y después usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/047_actualizaciones.sql

BEGIN;

CREATE TABLE versiones_app (
  id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- 1.0.0, 1.2.10...
  version     VARCHAR(20) NOT NULL UNIQUE CHECK (version ~ '^\d{1,4}\.\d{1,4}\.\d{1,4}$'),
  obligatoria BOOLEAN NOT NULL DEFAULT false,
  notas       VARCHAR(2000) NOT NULL DEFAULT '',
  -- Huella del instalador (SHA-256 en hexadecimal) y firma de TICs de "helpdesk-ti|version|huella"
  sha256      CHAR(64) NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'),
  firma       TEXT NOT NULL CHECK (length(firma) BETWEEN 40 AND 200),
  tamano      BIGINT NOT NULL CHECK (tamano > 0 AND tamano <= 1073741824),
  partes      INT NOT NULL CHECK (partes > 0),
  lista       BOOLEAN NOT NULL DEFAULT false,
  subida_por  VARCHAR(100) NOT NULL,
  subida_en   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE versiones_app_partes (
  version_id INT NOT NULL REFERENCES versiones_app(id) ON DELETE CASCADE,
  n          INT NOT NULL CHECK (n >= 0),
  datos      BYTEA NOT NULL CHECK (length(datos) BETWEEN 1 AND 1048576),
  PRIMARY KEY (version_id, n)
);

-- Empieza a publicar una versión: la anota sin las partes (todavía no se ve). Si ya había una
-- subida a medias de esa misma versión (se cortó la luz o la red), la reemplaza.
CREATE FUNCTION iniciar_version(p_version TEXT, p_obligatoria BOOLEAN, p_notas TEXT,
                                p_sha256 TEXT, p_firma TEXT, p_tamano BIGINT, p_partes INT,
                                p_usuario TEXT)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_id INT;
BEGIN
  IF EXISTS (SELECT 1 FROM versiones_app WHERE version = p_version AND lista) THEN
    RAISE EXCEPTION 'La versión % ya está publicada. Suba una versión más nueva.', p_version;
  END IF;
  DELETE FROM versiones_app WHERE version = p_version;
  INSERT INTO versiones_app (version, obligatoria, notas, sha256, firma, tamano, partes, subida_por)
  VALUES (p_version, coalesce(p_obligatoria, false), coalesce(btrim(p_notas), ''), lower(p_sha256),
          p_firma, p_tamano, p_partes, coalesce(nullif(btrim(p_usuario), ''), 'SIN NOMBRE'))
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

-- Una parte del instalador (n desde 0). Solo en una versión que todavía no está lista.
CREATE FUNCTION guardar_parte_version(p_id INT, p_n INT, p_datos BYTEA)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM versiones_app WHERE id = p_id AND NOT lista AND p_n < partes) THEN
    RAISE EXCEPTION 'Esa parte no corresponde a una versión que se esté subiendo.';
  END IF;
  INSERT INTO versiones_app_partes (version_id, n, datos) VALUES (p_id, p_n, p_datos)
  ON CONFLICT (version_id, n) DO UPDATE SET datos = EXCLUDED.datos;
END;
$$;

-- Termina de publicar: revisa que estén todas las partes y que sumen el tamaño anotado, la deja
-- lista y borra las versiones viejas (se quedan las 2 últimas).
CREATE FUNCTION terminar_version(p_id INT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v versiones_app%ROWTYPE;
  v_partes INT;
  v_bytes BIGINT;
BEGIN
  SELECT * INTO v FROM versiones_app WHERE id = p_id AND NOT lista FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Esa versión no se está subiendo.';
  END IF;
  SELECT count(*), coalesce(sum(length(datos)), 0) INTO v_partes, v_bytes
  FROM versiones_app_partes WHERE version_id = p_id;
  IF v_partes <> v.partes OR v_bytes <> v.tamano THEN
    RAISE EXCEPTION 'La subida quedó incompleta (% de % partes). Vuelva a publicar.', v_partes, v.partes;
  END IF;
  UPDATE versiones_app SET lista = true, subida_en = clock_timestamp() WHERE id = p_id;
  DELETE FROM versiones_app
  WHERE id NOT IN (SELECT id FROM versiones_app WHERE lista ORDER BY subida_en DESC, id DESC LIMIT 2);
END;
$$;

REVOKE ALL ON FUNCTION iniciar_version(TEXT, BOOLEAN, TEXT, TEXT, TEXT, BIGINT, INT, TEXT),
  guardar_parte_version(INT, INT, BYTEA), terminar_version(INT) FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('047_actualizaciones');

COMMIT;
