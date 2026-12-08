-- 075 (2026-12-07, pedido de Christopher): pases del personal a otro reparto.
-- - El pase demora: la persona sigue en su reparto, con su cuenta, hasta que se completa.
-- - Sus equipos no esperan: se entregan a otra persona o a la bodega al registrar el pase o despues.
-- - Se completa solo cuando la persona pasa al reparto de destino (el escalafon nuevo o Altas), o
--   cuando el administrador lo completa.
-- Despues de aplicarla, correr db/usuario_app.sql.
BEGIN;

-- cedula sin llave foranea: el escalafon puede quitar a una persona sin tickets y el pase queda
CREATE TABLE public.pases (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cedula character varying(13) NOT NULL,
  persona text NOT NULL,
  origen_id integer NOT NULL REFERENCES public.repartos(id),
  destino_id integer NOT NULL REFERENCES public.repartos(id),
  fecha date NOT NULL,
  documento character varying(100),
  observacion character varying(500),
  estado character varying(12) DEFAULT 'EN TRÁMITE' NOT NULL,
  registrado_por text NOT NULL,
  pc text,
  creado_en timestamp with time zone DEFAULT now() NOT NULL,
  cerrado_en timestamp with time zone,
  cerrado_por text,
  motivo_cierre character varying(300),
  CONSTRAINT pase_estado CHECK (estado IN ('EN TRÁMITE', 'COMPLETADO', 'ANULADO')),
  CONSTRAINT pase_a_otro_reparto CHECK (origen_id <> destino_id),
  CONSTRAINT pase_cerrado_con_fecha CHECK ((estado = 'EN TRÁMITE') = (cerrado_en IS NULL))
);
CREATE UNIQUE INDEX pase_en_tramite_unico ON public.pases (cedula) WHERE estado = 'EN TRÁMITE';

-- p_equipos: [{"id": 1, "cedula": "..."}] lo recibe esa persona; sin cedula, va a la bodega.
-- Devuelve los numeros de los movimientos (los de las actas).
CREATE FUNCTION public.entregar_equipos_pase(p_pase integer, p_equipos jsonb, p_usuario text, p_pc text)
 RETURNS integer[]
 LANGUAGE plpgsql SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  v_pase   pases%ROWTYPE;
  v_fila   RECORD;
  v_motivo TEXT;
  v_movs   INT[] := '{}';
BEGIN
  SELECT * INTO v_pase FROM pases WHERE id = p_pase FOR UPDATE;
  IF NOT FOUND OR v_pase.estado = 'ANULADO' THEN
    RAISE EXCEPTION 'Ese pase no existe o está anulado.';
  END IF;
  v_motivo := 'Pase de ' || v_pase.persona || ' a '
    || (SELECT nombre FROM repartos WHERE id = v_pase.destino_id)
    || coalesce(' (' || v_pase.documento || ')', '');
  FOR v_fila IN
    SELECT x.id, nullif(btrim(x.cedula), '') AS cedula
    FROM jsonb_to_recordset(coalesce(p_equipos, '[]')) AS x(id int, cedula text) ORDER BY x.id
  LOOP
    PERFORM 1 FROM equipos WHERE id = v_fila.id AND responsable_cedula = v_pase.cedula FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Uno de los equipos ya no está a nombre de esa persona. Actualice la pantalla.';
    END IF;
    v_movs := v_movs || CASE WHEN v_fila.cedula IS NULL
      THEN mover_equipo(v_fila.id, 'A BODEGA', NULL, v_motivo, p_usuario, p_pc)
      ELSE mover_equipo(v_fila.id, 'CAMBIO DE CUSTODIO', jsonb_build_object('cedula', v_fila.cedula),
                        v_motivo, p_usuario, p_pc) END;
  END LOOP;
  RETURN v_movs;
END;
$$;

CREATE FUNCTION public.registrar_pase(p_cedula text, p_destino integer, p_fecha date, p_documento text, p_observacion text, p_equipos jsonb, p_usuario text, p_pc text)
 RETURNS jsonb
 LANGUAGE plpgsql SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  v_p    personal%ROWTYPE;
  v_pase INT;
BEGIN
  SELECT * INTO v_p FROM personal WHERE cedula = p_cedula AND vigente FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La persona debe constar vigente en el escalafón.';
  END IF;
  IF p_fecha IS NULL THEN
    RAISE EXCEPTION 'Elija la fecha del pase.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM repartos WHERE id = p_destino) THEN
    RAISE EXCEPTION 'Elija el reparto de destino.';
  END IF;
  IF v_p.reparto_id = p_destino THEN
    RAISE EXCEPTION 'La persona ya está en ese reparto.';
  END IF;
  IF EXISTS (SELECT 1 FROM pases WHERE cedula = p_cedula AND estado = 'EN TRÁMITE') THEN
    RAISE EXCEPTION 'Esa persona ya tiene un pase en trámite.';
  END IF;
  INSERT INTO pases (cedula, persona, origen_id, destino_id, fecha, documento, observacion,
                     registrado_por, pc)
  SELECT p_cedula, g.nombre || ' ' || v_p.nombres, v_p.reparto_id, p_destino, p_fecha,
         nullif(btrim(p_documento), ''), nullif(btrim(p_observacion), ''),
         coalesce(nullif(btrim(p_usuario), ''), 'SIN NOMBRE'), p_pc
  FROM grados g WHERE g.id = v_p.grado_id
  RETURNING id INTO v_pase;
  RETURN jsonb_build_object('pase', v_pase,
    'movimientos', to_jsonb(entregar_equipos_pase(v_pase, p_equipos, p_usuario, p_pc)));
END;
$$;

-- Completar a mano: la persona pasa ya al reparto de destino. Como en el escalafon (053), se vacian
-- la directoria y la seccion del reparto anterior.
CREATE FUNCTION public.completar_pase(p_pase integer, p_usuario text, p_pc text) RETURNS void
 LANGUAGE plpgsql SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  v_cedula TEXT;
  v_pase   pases%ROWTYPE;
  v_p      personal%ROWTYPE;
BEGIN
  -- La persona primero, en el mismo orden que el escalafon
  SELECT cedula INTO v_cedula FROM pases WHERE id = p_pase;
  SELECT * INTO v_p FROM personal WHERE cedula = v_cedula FOR UPDATE;
  SELECT * INTO v_pase FROM pases WHERE id = p_pase FOR UPDATE;
  IF v_pase.id IS NULL OR v_pase.estado <> 'EN TRÁMITE' THEN
    RAISE EXCEPTION 'Ese pase ya no está en trámite.';
  END IF;
  IF v_p.cedula IS NULL OR NOT v_p.vigente THEN
    RAISE EXCEPTION 'La persona ya no consta vigente en el escalafón: anule el pase.';
  END IF;
  UPDATE pases SET estado = 'COMPLETADO', cerrado_en = now(),
    cerrado_por = coalesce(nullif(btrim(p_usuario), ''), 'ADMINISTRADOR')
  WHERE id = p_pase;
  IF v_p.reparto_id = v_pase.destino_id THEN
    RETURN;
  END IF;
  INSERT INTO personal_historial (cedula, dato, antes, despues, pc)
  SELECT v_cedula, x.dato, x.antes, x.despues, p_pc
  FROM (VALUES
    ('reparto', (SELECT nombre FROM repartos WHERE id = v_p.reparto_id)::text,
                (SELECT nombre FROM repartos WHERE id = v_pase.destino_id)::text),
    ('directoria', (SELECT nombre FROM directorias WHERE id = v_p.directoria_id)::text, NULL),
    ('seccion', (SELECT nombre FROM secciones WHERE id = v_p.seccion_id)::text, NULL),
    ('subseccion', (SELECT nombre FROM subsecciones WHERE id = v_p.subseccion_id)::text, NULL)
  ) AS x(dato, antes, despues)
  WHERE x.antes IS NOT NULL;
  UPDATE personal SET reparto_id = v_pase.destino_id, directoria_id = NULL, seccion_id = NULL,
    subseccion_id = NULL
  WHERE cedula = v_cedula;
END;
$$;

CREATE FUNCTION public.anular_pase(p_pase integer, p_motivo text, p_usuario text) RETURNS void
 LANGUAGE plpgsql SECURITY DEFINER
 SET search_path TO 'public'
AS $$
BEGIN
  IF length(btrim(coalesce(p_motivo, ''))) NOT BETWEEN 1 AND 300 THEN
    RAISE EXCEPTION 'Escriba el motivo para anular el pase.';
  END IF;
  UPDATE pases SET estado = 'ANULADO', cerrado_en = now(), motivo_cierre = btrim(p_motivo),
    cerrado_por = coalesce(nullif(btrim(p_usuario), ''), 'ADMINISTRADOR')
  WHERE id = p_pase AND estado = 'EN TRÁMITE';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ese pase ya no está en trámite.';
  END IF;
END;
$$;

-- La persona llego al reparto de destino por el escalafon o por Altas
CREATE FUNCTION public.cerrar_pase_al_llegar() RETURNS trigger
 LANGUAGE plpgsql SECURITY DEFINER
 SET search_path TO 'public'
AS $$
BEGIN
  UPDATE pases SET estado = 'COMPLETADO', cerrado_en = now(), cerrado_por = 'ESCALAFÓN'
  WHERE cedula = NEW.cedula AND destino_id = NEW.reparto_id AND estado = 'EN TRÁMITE';
  RETURN NULL;
END;
$$;
CREATE TRIGGER personal_cierra_pase AFTER UPDATE OF reparto_id ON public.personal
  FOR EACH ROW WHEN (OLD.reparto_id IS DISTINCT FROM NEW.reparto_id)
  EXECUTE FUNCTION public.cerrar_pase_al_llegar();

REVOKE ALL ON FUNCTION entregar_equipos_pase(integer, jsonb, text, text),
  registrar_pase(text, integer, date, text, text, jsonb, text, text),
  completar_pase(integer, text, text), anular_pase(integer, text, text), cerrar_pase_al_llegar()
  FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('075_pases');

COMMIT;
