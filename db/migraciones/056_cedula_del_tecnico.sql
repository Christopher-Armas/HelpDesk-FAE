-- Vincula a cada tecnico con su cedula del escalafon. La columna existe desde la 001, pero ninguna
-- pantalla la llenaba, y en la orden de trabajo salian vacios la cedula y el correo del tecnico.
-- El correo no se duplica: es el de su ficha de persona (045), uno solo por persona.
BEGIN;

CREATE FUNCTION vincular_cedula_tecnico(p_id INT, p_cedula TEXT) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_cedula TEXT := nullif(btrim(p_cedula), '');
BEGIN
  PERFORM 1 FROM tecnicos WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe ese técnico.';
  END IF;
  IF v_cedula IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM personal WHERE cedula = v_cedula AND vigente) THEN
      RAISE EXCEPTION 'La cédula % no consta vigente en el escalafón.', v_cedula;
    END IF;
    IF EXISTS (SELECT 1 FROM tecnicos WHERE cedula = v_cedula AND id <> p_id) THEN
      RAISE EXCEPTION 'Esa cédula ya está vinculada a otro técnico.';
    END IF;
  END IF;
  -- Vacia la desvincula
  UPDATE tecnicos SET cedula = v_cedula WHERE id = p_id;
END;
$$;

REVOKE ALL ON FUNCTION vincular_cedula_tecnico(INT, TEXT) FROM PUBLIC;
INSERT INTO migraciones(version) VALUES ('056_cedula_del_tecnico');
COMMIT;
