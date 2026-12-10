-- 083 (2026-12-09): registro de los informes tecnicos emitidos. Ademas del numero, el codigo, el
-- asunto y la PC (046), cada informe guarda a quien iba dirigido, quien lo firmo, los equipos y
-- quien lo genero. Los informes de antes quedan con esos datos vacios.
-- Despues de aplicarla, correr db/usuario_app.sql.
BEGIN;

ALTER TABLE public.informes_tecnicos
  ADD COLUMN para character varying(300),
  ADD COLUMN firma character varying(300),
  ADD COLUMN equipos text,
  ADD COLUMN usuario character varying(200);

CREATE FUNCTION public.emitir_informe_tecnico(p_anio smallint, p_codigo text, p_asunto text,
  p_pc text, p_para text, p_firma text, p_equipos text, p_usuario text)
 RETURNS integer
 LANGUAGE plpgsql SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  v_numero INT;
BEGIN
  v_numero := emitir_informe_tecnico(p_anio, p_codigo, p_asunto, p_pc);
  UPDATE informes_tecnicos
  SET para = left(nullif(btrim(p_para), ''), 300),
      firma = left(nullif(btrim(p_firma), ''), 300),
      equipos = left(nullif(btrim(p_equipos), ''), 2000),
      usuario = left(nullif(btrim(p_usuario), ''), 200)
  WHERE anio = p_anio AND numero = v_numero;
  RETURN v_numero;
END;
$$;

REVOKE ALL ON FUNCTION emitir_informe_tecnico(smallint, text, text, text, text, text, text, text)
  FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('083_registro_de_informes');

COMMIT;
