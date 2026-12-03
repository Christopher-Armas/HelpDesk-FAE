-- 071 (2026-12-03, pedido de Christopher): cada cuenta trabaja en un reparto. El tecnico solo ve
-- y atiende los tickets de su reparto; el administrador normal abre en el suyo y puede ver todos;
-- el maestro abre en todos. El reparto del tecnico sale del escalafon por su cedula, salvo que el
-- maestro le ponga otro (agregado en otro reparto, o sin cedula). El administrador no tiene cedula:
-- su reparto lo pone el maestro. Sin reparto, el tecnico no ve tickets hasta que se lo asignen.
BEGIN;

ALTER TABLE tecnicos ADD COLUMN IF NOT EXISTS reparto_id integer REFERENCES repartos(id);
ALTER TABLE administradores ADD COLUMN IF NOT EXISTS reparto_id integer REFERENCES repartos(id);

-- El reparto de trabajo de una cuenta ('tecnico' o 'admin'); sin filas si no tiene
CREATE OR REPLACE FUNCTION public.reparto_de_trabajo(p_rol text, p_id integer)
 RETURNS TABLE(id integer, sigla text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT r.id, r.nombre::text
  FROM repartos r
  WHERE r.id = CASE p_rol
    WHEN 'tecnico' THEN (SELECT coalesce(t.reparto_id, p.reparto_id)
                         FROM tecnicos t LEFT JOIN personal p ON p.cedula = t.cedula
                         WHERE t.id = p_id)
    WHEN 'admin' THEN (SELECT a.reparto_id FROM administradores a WHERE a.id = p_id)
  END
$function$;

-- Para "Usuarios y claves": el reparto de cada cuenta y si sale del escalafon (no lo puso el maestro)
CREATE OR REPLACE FUNCTION public.repartos_de_trabajo()
 RETURNS TABLE(rol text, id integer, reparto_id integer, sigla text, del_escalafon boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT 'tecnico', t.id, coalesce(t.reparto_id, p.reparto_id), r.nombre::text,
         t.reparto_id IS NULL AND p.reparto_id IS NOT NULL
  FROM tecnicos t
  LEFT JOIN personal p ON p.cedula = t.cedula
  LEFT JOIN repartos r ON r.id = coalesce(t.reparto_id, p.reparto_id)
  UNION ALL
  SELECT 'admin', a.id, a.reparto_id, r.nombre::text, false
  FROM administradores a
  LEFT JOIN repartos r ON r.id = a.reparto_id
$function$;

-- Solo el maestro cambia el reparto de trabajo. p_reparto NULL: el tecnico vuelve al de su cedula
-- y el administrador queda sin reparto.
CREATE OR REPLACE FUNCTION public.cambiar_reparto_trabajo(p_rol text, p_id integer, p_reparto integer, p_quien integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT coalesce(administrador_es_maestro(p_quien), false) THEN
    RAISE EXCEPTION 'Solo el administrador maestro puede cambiar el reparto de trabajo.';
  END IF;
  IF p_reparto IS NOT NULL AND NOT EXISTS (SELECT 1 FROM repartos WHERE id = p_reparto) THEN
    RAISE EXCEPTION 'Ese reparto no existe.';
  END IF;
  IF p_rol = 'tecnico' THEN
    UPDATE tecnicos SET reparto_id = p_reparto WHERE id = p_id AND eliminado_en IS NULL;
  ELSIF p_rol = 'admin' THEN
    UPDATE administradores SET reparto_id = p_reparto WHERE id = p_id;
  ELSE
    RAISE EXCEPTION 'Tipo de cuenta no valido.';
  END IF;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe esa cuenta.';
  END IF;
END
$function$;

REVOKE ALL ON FUNCTION reparto_de_trabajo(text, integer), repartos_de_trabajo(),
  cambiar_reparto_trabajo(text, integer, integer, integer) FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('071_reparto_de_trabajo');

COMMIT;
