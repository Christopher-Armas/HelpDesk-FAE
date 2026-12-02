-- Firmas de la orden de trabajo con cedula (union con lo de Rosa, 2026-11-27): ademas del nombre
-- (059), la C.I. del supervisor y del jefe de departamento, que salen bajo el nombre en la hoja. Se
-- guardan una vez en Firmas de la orden; en la hoja se pueden cambiar solo para esa impresion.
-- La app revisa el digito verificador (como en Altas); aqui se exige que sean 10 cifras.
BEGIN;

CREATE OR REPLACE FUNCTION guardar_firma_orden(p_clave TEXT, p_nombre TEXT) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_valor TEXT := nullif(btrim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g')), '');
BEGIN
  IF p_clave NOT IN ('firma_supervisor', 'firma_jefe', 'firma_supervisor_ci', 'firma_jefe_ci') THEN
    RAISE EXCEPTION 'Solo se guardan las firmas del supervisor y del jefe de departamento.';
  END IF;
  IF p_clave LIKE '%\_ci' AND v_valor IS NOT NULL AND v_valor !~ '^\d{10}$' THEN
    RAISE EXCEPTION 'La cédula debe tener 10 números.';
  END IF;
  IF length(v_valor) > 150 THEN
    RAISE EXCEPTION 'El nombre admite hasta 150 caracteres.';
  END IF;
  IF v_valor IS NULL THEN
    DELETE FROM configuracion WHERE clave = p_clave;
  ELSE
    INSERT INTO configuracion (clave, valor, descripcion)
    VALUES (p_clave, upper(v_valor),
      CASE p_clave
        WHEN 'firma_supervisor' THEN 'Grado y nombre del supervisor en la orden de trabajo'
        WHEN 'firma_jefe' THEN 'Grado y nombre del jefe de departamento en la orden de trabajo'
        WHEN 'firma_supervisor_ci' THEN 'Cédula del supervisor en la orden de trabajo'
        ELSE 'Cédula del jefe de departamento en la orden de trabajo' END)
    ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor;
  END IF;
END;
$$;

INSERT INTO migraciones(version) VALUES ('060_cedula_en_firmas_de_la_orden');
COMMIT;
