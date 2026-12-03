-- Migracion 007: las imagenes que usa la app (sello de la FAE, icono) se guardan en la base,
-- en binario (BYTEA). No van cifradas, pero si protegidas:
-- 1. La base revisa que cada imagen sea de verdad un PNG o un SVG, y que el SVG no traiga codigo
--    (script, eventos como onload, enlaces externos). Asi nadie puede colar algo peligroso.
-- 2. Se guarda la huella SHA-256 de la imagen: la app la vuelve a calcular al leerla y, si no
--    coincide, no la usa (imagen danada en el camino).
-- 3. El usuario de la app (helpdesk_app) solo puede leerlas, no cambiarlas (usuario_app.sql).
-- Las imagenes se cargan con: node db/imagenes/cargar_imagenes.mjs --cargar
-- Requiere 001 a 006. Ejecutar una sola vez, como postgres:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/007_imagenes.sql

BEGIN;

CREATE TABLE imagenes (
  clave          TEXT PRIMARY KEY CHECK (clave ~ '^[a-z0-9_]+$'),
  descripcion    TEXT NOT NULL,
  tipo           TEXT NOT NULL CHECK (tipo IN ('image/png', 'image/svg+xml')),
  datos          BYTEA NOT NULL,
  tamano         INT GENERATED ALWAYS AS (octet_length(datos)) STORED,
  sha256         TEXT GENERATED ALWAYS AS (encode(sha256(datos), 'hex')) STORED,
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Hasta 2 MB por imagen
  CONSTRAINT imagen_tamano CHECK (octet_length(datos) BETWEEN 1 AND 2097152)
);

-- Revisa que el contenido sea de verdad del tipo que dice y que un SVG no traiga codigo
CREATE FUNCTION imagenes_validar() RETURNS trigger
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
DECLARE
  texto TEXT;
BEGIN
  IF NEW.tipo = 'image/png' THEN
    IF substring(NEW.datos FROM 1 FOR 8) <> '\x89504e470d0a1a0a'::bytea THEN
      RAISE EXCEPTION 'La imagen "%" no es un PNG válido.', NEW.clave;
    END IF;
  ELSE
    BEGIN
      texto := convert_from(NEW.datos, 'UTF8');
    EXCEPTION WHEN OTHERS THEN
      RAISE EXCEPTION 'La imagen "%" no es un SVG válido (no es texto UTF-8).', NEW.clave;
    END;
    IF texto !~* '<svg[\s>]' THEN
      RAISE EXCEPTION 'La imagen "%" no es un SVG válido.', NEW.clave;
    END IF;
    IF texto ~* '<script|<foreignobject|javascript:|\son[a-z]+\s*=|href\s*=\s*["'']\s*(https?:|//)' THEN
      RAISE EXCEPTION 'La imagen "%" trae código o enlaces externos: no se acepta.', NEW.clave;
    END IF;
  END IF;
  NEW.actualizado_en := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER imagenes_validar
BEFORE INSERT OR UPDATE ON imagenes
FOR EACH ROW EXECUTE FUNCTION imagenes_validar();

INSERT INTO migraciones (version) VALUES ('007_imagenes');

COMMIT;
