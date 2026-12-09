-- 080 (2026-12-09): la firma del informe tecnico (nombre, grado y cargo de quien firma) se guarda una
-- vez en la base, como los pies de firma de la orden (059), y sale sola en cada informe. Antes se
-- escribia en cada informe y se recordaba solo en esa PC. El numero del informe no cambia (046).
-- Despues de aplicarla, correr db/usuario_app.sql.
BEGIN;

CREATE FUNCTION public.guardar_firma_informe(p_clave text, p_valor text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_valor TEXT := nullif(btrim(regexp_replace(coalesce(p_valor, ''), '\s+', ' ', 'g')), '');
BEGIN
  IF p_clave NOT IN ('informe_firma_nombre', 'informe_firma_grado', 'informe_firma_cargo') THEN
    RAISE EXCEPTION 'Solo se guarda el nombre, el grado y el cargo de quien firma el informe tecnico.';
  END IF;
  IF length(coalesce(v_valor, '')) > 150 THEN
    RAISE EXCEPTION 'Cada dato de la firma admite hasta 150 caracteres.';
  END IF;
  IF v_valor IS NULL THEN
    DELETE FROM configuracion WHERE clave = p_clave;
  ELSE
    INSERT INTO configuracion (clave, valor, descripcion)
    VALUES (p_clave, v_valor,
      CASE p_clave
        WHEN 'informe_firma_nombre' THEN 'Nombre de quien firma el informe tecnico'
        WHEN 'informe_firma_grado' THEN 'Grado de quien firma el informe tecnico'
        ELSE 'Cargo de quien firma el informe tecnico'
      END)
    ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor;
  END IF;
END
$function$;

REVOKE ALL ON FUNCTION guardar_firma_informe(text, text) FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('080_firma_del_informe_tecnico');

COMMIT;
