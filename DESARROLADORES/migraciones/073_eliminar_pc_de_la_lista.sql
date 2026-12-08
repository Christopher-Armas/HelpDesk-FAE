-- 073 (2026-12-07, pedido de Christopher): eliminar de Conexiones en red una PC que ya no se usa.
-- La fila no se borra: sus bloqueos anteriores siguen en el registro. Deja de salir en la lista y
-- vuelve sola si esa PC abre HelpDesk otra vez; para impedirlo esta el bloqueo (072).
-- Despues de aplicarla, correr db/usuario_app.sql.
BEGIN;

ALTER TABLE presencia_clientes ADD COLUMN eliminada_en timestamp with time zone;

CREATE FUNCTION public.eliminar_pc(p_id text, p_quien integer) RETURNS text
 LANGUAGE plpgsql SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  v_pc presencia_clientes%ROWTYPE;
BEGIN
  IF NOT administrador_es_maestro(p_quien) THEN
    RAISE EXCEPTION 'Solo el administrador maestro puede hacer esto.';
  END IF;
  SELECT * INTO v_pc FROM presencia_clientes WHERE cliente_id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Esa PC ya no está en la lista.';
  END IF;
  IF bloqueo_de_pc(p_id, v_pc.nombre) IS NOT NULL THEN
    RAISE EXCEPTION 'Esa PC está bloqueada: permítala antes de eliminarla de la lista.';
  END IF;
  IF v_pc.ultimo_contacto >= clock_timestamp() - interval '3 minutes' THEN
    RAISE EXCEPTION 'Esa PC está conectada: solo se eliminan las que están sin contacto.';
  END IF;
  UPDATE presencia_clientes SET eliminada_en = clock_timestamp() WHERE cliente_id = p_id;
  RETURN v_pc.nombre;
END;
$$;

-- Igual que en la 072, sin las eliminadas
CREATE OR REPLACE FUNCTION public.listar_pcs()
 RETURNS TABLE(cliente_id text, nombre text, ip text, usuario text, rol text, version text,
   ultimo_contacto timestamp with time zone, conectada boolean, es_servidor boolean,
   admite_control boolean, cerrando boolean, bloqueo_motivo text, bloqueo_por text,
   bloqueo_en timestamp with time zone)
 STABLE LANGUAGE sql SECURITY DEFINER
 SET search_path TO 'public'
AS $$
  SELECT p.cliente_id::text, p.nombre::text, coalesce(host(p.ip), 'Local'), p.usuario::text,
    p.rol::text, p.version::text, p.ultimo_contacto,
    p.ultimo_contacto >= clock_timestamp() - interval '3 minutes',
    ip_del_servidor(p.ip), p.admite_control,
    p.cerrar_usuario IS NOT NULL AND p.cerrar_usuario = p.usuario,
    b.motivo::text, b.bloqueada_por::text, b.bloqueada_en
  FROM presencia_clientes p
  LEFT JOIN pcs_bloqueadas b ON b.id = bloqueo_de_pc(p.cliente_id, p.nombre)
  WHERE b.id IS NOT NULL
    OR (p.ultimo_contacto >= clock_timestamp() - interval '30 days'
      AND (p.eliminada_en IS NULL OR p.ultimo_contacto > p.eliminada_en))
  ORDER BY (b.id IS NOT NULL) DESC, p.ultimo_contacto DESC LIMIT 500;
$$;

REVOKE ALL ON FUNCTION eliminar_pc(text, integer) FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('073_eliminar_pc_de_la_lista');

COMMIT;
