-- Nombres que salen impresos bajo "FIRMA DEL SUPERVISOR" y "FIRMA JEFE DE DEPARTAMENTO" en la orden
-- de trabajo. Cambian cada varios meses: el administrador los escribe una vez en Actualizar la base
-- > Firmas de la orden y quedan para todas las ordenes. Vacio los quita (la hoja queda para escribir
-- a mano). Se guardan en configuracion, que la app ya puede leer.
BEGIN;

CREATE FUNCTION guardar_firma_orden(p_clave TEXT, p_nombre TEXT) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_nombre TEXT := nullif(btrim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g')), '');
BEGIN
  IF p_clave NOT IN ('firma_supervisor', 'firma_jefe') THEN
    RAISE EXCEPTION 'Solo se guardan las firmas del supervisor y del jefe de departamento.';
  END IF;
  IF length(v_nombre) > 150 THEN
    RAISE EXCEPTION 'El nombre admite hasta 150 caracteres.';
  END IF;
  IF v_nombre IS NULL THEN
    DELETE FROM configuracion WHERE clave = p_clave;
  ELSE
    INSERT INTO configuracion (clave, valor, descripcion)
    VALUES (p_clave, upper(v_nombre),
      CASE p_clave WHEN 'firma_supervisor' THEN 'Grado y nombre del supervisor en la orden de trabajo'
                   ELSE 'Grado y nombre del jefe de departamento en la orden de trabajo' END)
    ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION guardar_firma_orden(TEXT, TEXT) FROM PUBLIC;
INSERT INTO migraciones(version) VALUES ('059_firmas_de_la_orden');
COMMIT;
