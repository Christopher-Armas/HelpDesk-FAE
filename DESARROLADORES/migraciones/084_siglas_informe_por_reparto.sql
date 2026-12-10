-- 084 (2026-12-10): las siglas del numero del informe tecnico (como FA-JI-H) se escriben en la hoja
-- y cada sigla lleva su numeracion desde 1 cada ano: si no hay informes con esas siglas en el ano
-- empieza en 1, si hay sigue la secuencia. Tecnicos y administradores emiten informes.
-- Cada reparto puede tener sus siglas guardadas (Administracion > Siglas del informe): salen solas
-- en la hoja de quien trabaja en ese reparto (076). Si el reparto no tiene, se guardan las primeras
-- que se usen. Los informes de antes conservan su numero. Las funciones de la 046 y la 083 siguen
-- para las PCs con la version anterior.
-- Despues de aplicarla, correr db/usuario_app.sql.
BEGIN;

ALTER TABLE public.repartos
  ADD COLUMN siglas_informe character varying(30)
    CHECK (siglas_informe ~ '^[A-Z0-9]+(-[A-Z0-9]+)*$');

-- El numero se repite entre siglas, no dentro de las mismas siglas en el ano. Cada informe guarda
-- el reparto de quien lo hizo.
ALTER TABLE public.informes_tecnicos
  ADD COLUMN reparto_id integer REFERENCES public.repartos(id),
  DROP CONSTRAINT informes_tecnicos_anio_numero_key,
  ADD CONSTRAINT informes_tecnicos_codigo_anio_numero_key UNIQUE (codigo, anio, numero);

-- Guarda o quita las siglas de un reparto
CREATE FUNCTION public.guardar_siglas_informe(p_reparto integer, p_siglas text)
 RETURNS text
 LANGUAGE plpgsql SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  v_siglas TEXT := nullif(upper(btrim(coalesce(p_siglas, ''))), '');
BEGIN
  IF v_siglas IS NOT NULL AND (v_siglas !~ '^[A-Z0-9]+(-[A-Z0-9]+)*$' OR length(v_siglas) > 30) THEN
    RAISE EXCEPTION 'Las siglas solo llevan letras, numeros y guiones (por ejemplo FA-JI-H).';
  END IF;
  UPDATE repartos SET siglas_informe = v_siglas WHERE id = p_reparto;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ese reparto no existe.';
  END IF;
  RETURN v_siglas;
END;
$$;

-- El numero que tendria el proximo informe con esas siglas en el ano (solo para mostrarlo)
CREATE FUNCTION public.proximo_informe_siglas(p_siglas text, p_anio smallint)
 RETURNS integer
 LANGUAGE sql STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
  SELECT coalesce(max(numero), 0) + 1 FROM informes_tecnicos
  WHERE codigo = upper(btrim(p_siglas)) AND anio = p_anio
$$;

-- Aparta el numero siguiente de esas siglas y anota el informe. Si el reparto de quien lo hace no
-- tiene siglas guardadas, quedan estas.
CREATE FUNCTION public.emitir_informe_siglas(p_siglas text, p_anio smallint, p_asunto text,
  p_pc text, p_para text, p_firma text, p_equipos text, p_usuario text, p_reparto integer)
 RETURNS integer
 LANGUAGE plpgsql SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  v_siglas TEXT := upper(btrim(coalesce(p_siglas, '')));
  v_numero INT;
BEGIN
  IF v_siglas !~ '^[A-Z0-9]+(-[A-Z0-9]+)*$' OR length(v_siglas) > 30 THEN
    RAISE EXCEPTION 'Escriba las siglas del informe: letras, numeros y guiones (por ejemplo FA-JI-H).';
  END IF;
  -- Dos PCs con las mismas siglas a la vez: la segunda espera y toma el numero siguiente
  PERFORM pg_advisory_xact_lock(hashtext('informe_tecnico ' || v_siglas || ' ' || p_anio));
  SELECT coalesce(max(numero), 0) + 1 INTO v_numero FROM informes_tecnicos
  WHERE codigo = v_siglas AND anio = p_anio;
  INSERT INTO informes_tecnicos (anio, numero, codigo, asunto, pc, para, firma, equipos, usuario,
                                 reparto_id)
  VALUES (p_anio, v_numero, v_siglas, btrim(p_asunto),
          coalesce(nullif(btrim(p_pc), ''), 'SIN NOMBRE'),
          left(nullif(btrim(p_para), ''), 300), left(nullif(btrim(p_firma), ''), 300),
          left(nullif(btrim(p_equipos), ''), 2000), left(nullif(btrim(p_usuario), ''), 200),
          p_reparto);
  IF p_reparto IS NOT NULL THEN
    UPDATE repartos SET siglas_informe = v_siglas WHERE id = p_reparto AND siglas_informe IS NULL;
  END IF;
  RETURN v_numero;
END;
$$;

REVOKE ALL ON FUNCTION guardar_siglas_informe(integer, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION proximo_informe_siglas(text, smallint) FROM PUBLIC;
REVOKE ALL ON FUNCTION emitir_informe_siglas(text, smallint, text, text, text, text, text, text,
  integer) FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('084_siglas_informe_por_reparto');

COMMIT;
