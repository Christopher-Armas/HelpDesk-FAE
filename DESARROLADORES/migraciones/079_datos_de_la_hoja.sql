-- 079 (2026-12-09): guardar lo que se escribe sobre la hoja de trabajo y que no tiene columna en
-- tickets (repuestos, estado final, tipo de equipo, detalles, oficina, serie, correo del tecnico...).
-- Antes solo salia en el PDF de ese momento. Va por ticket, como {campo: valor}; se lee al abrir la
-- orden en Modificacion y al imprimir desde cualquier pantalla.
-- Despues de aplicarla, correr db/usuario_app.sql.
BEGIN;

CREATE TABLE public.hoja_orden_datos (
  ticket_id integer PRIMARY KEY REFERENCES tickets(id) ON DELETE CASCADE,
  datos jsonb NOT NULL DEFAULT '{}'::jsonb,
  actualizado_en timestamp with time zone NOT NULL DEFAULT now(),
  actualizado_por character varying(200)
);

-- Guarda todo lo de la hoja de un ticket (reemplaza lo anterior). Los vacios no se guardan.
CREATE FUNCTION public.guardar_hoja_orden(p_ticket integer, p_datos jsonb, p_quien text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_datos jsonb;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM tickets WHERE id = p_ticket) THEN
    RAISE EXCEPTION 'No existe ese ticket.';
  END IF;
  IF p_datos IS NULL OR jsonb_typeof(p_datos) <> 'object' THEN
    RAISE EXCEPTION 'Datos de la hoja no validos.';
  END IF;
  SELECT coalesce(jsonb_object_agg(k, left(btrim(v), 500)), '{}'::jsonb) INTO v_datos
  FROM jsonb_each_text(p_datos) AS x(k, v)
  WHERE k ~ '^[a-zA-Z0-9]{1,40}$' AND btrim(coalesce(v, '')) <> '';
  INSERT INTO hoja_orden_datos (ticket_id, datos, actualizado_en, actualizado_por)
  VALUES (p_ticket, v_datos, now(), left(coalesce(p_quien, ''), 200))
  ON CONFLICT (ticket_id) DO UPDATE
    SET datos = EXCLUDED.datos, actualizado_en = now(), actualizado_por = EXCLUDED.actualizado_por;
END
$function$;

REVOKE ALL ON FUNCTION guardar_hoja_orden(integer, jsonb, text) FROM PUBLIC;
REVOKE ALL ON hoja_orden_datos FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('079_datos_de_la_hoja');

COMMIT;
