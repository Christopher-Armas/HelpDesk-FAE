-- 082 (2026-12-09): el codigo del numero y PARA (grado y nombre, y cargo) del informe tecnico se
-- guardan una vez en la base, como la firma (080), y salen solos en cada informe de cualquier PC.
-- Antes se recordaban solo en la PC donde se escribieron. El numero del informe no cambia (046).
-- Despues de aplicarla, correr db/usuario_app.sql.
BEGIN;

CREATE OR REPLACE FUNCTION public.guardar_firma_informe(p_clave text, p_valor text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_valor TEXT := nullif(btrim(regexp_replace(coalesce(p_valor, ''), '\s+', ' ', 'g')), '');
BEGIN
  IF p_clave NOT IN ('informe_firma_nombre', 'informe_firma_grado', 'informe_firma_cargo',
                     'informe_codigo', 'informe_para_nombre', 'informe_para_cargo') THEN
    RAISE EXCEPTION 'Solo se guardan la firma, el codigo y el destinatario del informe tecnico.';
  END IF;
  IF length(coalesce(v_valor, '')) > 150 THEN
    RAISE EXCEPTION 'Cada dato del informe admite hasta 150 caracteres.';
  END IF;
  IF p_clave = 'informe_codigo' AND v_valor IS NOT NULL THEN
    v_valor := upper(v_valor);
    IF v_valor !~ '^[A-Z0-9]+(-[A-Z0-9]+)*$' OR length(v_valor) > 30 THEN
      RAISE EXCEPTION 'El codigo del informe solo lleva letras, numeros y guiones (por ejemplo FA-JI-H).';
    END IF;
  END IF;
  IF v_valor IS NULL THEN
    DELETE FROM configuracion WHERE clave = p_clave;
  ELSE
    INSERT INTO configuracion (clave, valor, descripcion)
    VALUES (p_clave, v_valor,
      CASE p_clave
        WHEN 'informe_firma_nombre' THEN 'Nombre de quien firma el informe tecnico'
        WHEN 'informe_firma_grado' THEN 'Grado de quien firma el informe tecnico'
        WHEN 'informe_firma_cargo' THEN 'Cargo de quien firma el informe tecnico'
        WHEN 'informe_codigo' THEN 'Codigo del numero del informe tecnico'
        WHEN 'informe_para_nombre' THEN 'Grado y nombre de a quien va dirigido el informe tecnico'
        ELSE 'Cargo de a quien va dirigido el informe tecnico'
      END)
    ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor;
  END IF;
END
$function$;

INSERT INTO migraciones (version) VALUES ('082_datos_fijos_del_informe');

COMMIT;
