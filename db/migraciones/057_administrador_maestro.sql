-- Dos tipos de administrador. El maestro puede todo. El administrador normal no maneja otros
-- administradores ni usa Backup y restauracion (eso lo controla la app con exigirMaestro).
-- Los administradores que ya existen pasan a maestros: siguen pudiendo lo mismo que antes.
BEGIN;

ALTER TABLE administradores ADD COLUMN maestro BOOLEAN NOT NULL DEFAULT false;
UPDATE administradores SET maestro = true;

-- Siempre tiene que quedar un maestro activo: sin el nadie podria crear ni recuperar
-- administradores desde la app. Se revisa al final de cada cambio.
CREATE FUNCTION revisar_queda_maestro() RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM administradores WHERE maestro AND activo) THEN
    RAISE EXCEPTION 'Tiene que quedar al menos un administrador maestro activo.';
  END IF;
  RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER queda_un_maestro
  AFTER UPDATE OF maestro, activo OR DELETE ON administradores
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION revisar_queda_maestro();

-- La app pregunta el tipo al entrar (no puede leer la tabla administradores)
CREATE FUNCTION administrador_es_maestro(p_id INT) RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
  SELECT coalesce((SELECT maestro FROM administradores WHERE id = p_id AND activo), false);
$$;

-- Lista para Usuarios y claves: que administradores son maestros
CREATE FUNCTION administradores_maestros() RETURNS SETOF INT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
  SELECT id FROM administradores WHERE maestro;
$$;

-- Cambiar el tipo. Solo un maestro activo (p_quien) y no a si mismo, para no quedarse sin
-- permiso por error.
CREATE FUNCTION cambiar_tipo_administrador(p_id INT, p_maestro BOOLEAN, p_quien INT) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
BEGIN
  IF NOT administrador_es_maestro(p_quien) THEN
    RAISE EXCEPTION 'Solo un administrador maestro puede cambiar el tipo.';
  END IF;
  IF p_id = p_quien THEN
    RAISE EXCEPTION 'No puede cambiar su propio tipo.';
  END IF;
  UPDATE administradores SET maestro = p_maestro WHERE id = p_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe ese administrador.';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION revisar_queda_maestro() FROM PUBLIC;
REVOKE ALL ON FUNCTION administrador_es_maestro(INT) FROM PUBLIC;
REVOKE ALL ON FUNCTION administradores_maestros() FROM PUBLIC;
REVOKE ALL ON FUNCTION cambiar_tipo_administrador(INT, BOOLEAN, INT) FROM PUBLIC;
INSERT INTO migraciones(version) VALUES ('057_administrador_maestro');
COMMIT;
