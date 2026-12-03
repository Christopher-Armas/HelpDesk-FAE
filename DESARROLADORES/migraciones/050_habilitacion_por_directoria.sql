-- Crea solo cuentas nuevas; conserva claves y estados de todas las cuentas existentes.
BEGIN;
CREATE FUNCTION habilitar_solicitantes_nuevos(p_cedulas TEXT[])
RETURNS TABLE (cedula TEXT, creada BOOLEAN)
LANGUAGE plpgsql SECURITY DEFINER SET search_path FROM CURRENT AS $$
DECLARE v_cedula TEXT; v_creada BOOLEAN;
BEGIN
  IF coalesce(cardinality(p_cedulas), 0) NOT BETWEEN 1 AND 25 THEN
    RAISE EXCEPTION 'Seleccione entre 1 y 25 personas por lote.';
  END IF;
  IF EXISTS (SELECT 1 FROM unnest(p_cedulas) AS x(c) WHERE c IS NULL OR c !~ '^[0-9]{10}$') THEN
    RAISE EXCEPTION 'La selección contiene una cédula inválida.';
  END IF;
  FOR v_cedula IN SELECT DISTINCT p.cedula::text FROM personal p
    WHERE p.cedula = ANY(p_cedulas) AND p.vigente ORDER BY p.cedula::text
  LOOP
    IF EXISTS (SELECT 1 FROM usuarios_solicitantes u WHERE u.cedula = v_cedula) THEN
      RETURN QUERY SELECT v_cedula, false;
    ELSE
      INSERT INTO usuarios_solicitantes (cedula, clave_cifrada)
      VALUES (v_cedula, crypt(v_cedula, gen_salt('bf', 10)))
      ON CONFLICT ON CONSTRAINT usuarios_solicitantes_cedula_key DO NOTHING;
      v_creada := FOUND;
      RETURN QUERY SELECT v_cedula, v_creada;
    END IF;
  END LOOP;
END;
$$;
REVOKE ALL ON FUNCTION habilitar_solicitantes_nuevos(TEXT[]) FROM PUBLIC;
INSERT INTO migraciones (version) VALUES ('050_habilitacion_por_directoria');
COMMIT;
