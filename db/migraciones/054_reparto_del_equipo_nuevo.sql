-- Altas: al registrar un equipo nuevo se elige de que reparto (inventario) es. Antes siempre tomaba
-- el de la persona, y el PC de un agregado quedaba en el inventario de su reparto de origen.
-- p_datos.reparto_id es opcional: sin el, sigue como antes. La directoria y la seccion siguen
-- saliendo de la persona: es donde trabaja y donde queda el equipo.
BEGIN;

CREATE OR REPLACE FUNCTION registrar_equipo(p_cedula TEXT, p_datos JSONB, p_pc TEXT) RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_persona personal%ROWTYPE;
  v_codigo  TEXT := nullif(upper(regexp_replace(btrim(p_datos ->> 'codigo'), '\s+', ' ', 'g')), '');
  v_reparto INT := (nullif(btrim(p_datos ->> 'reparto_id'), ''))::INT;
  v_id      INT;
BEGIN
  SELECT * INTO v_persona FROM personal WHERE cedula = btrim(p_cedula);
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Esa cédula no consta en el escalafón.';
  END IF;
  -- El reparto del equipo es el inventario al que pertenece (052). Si no se elige, el de la persona.
  v_reparto := coalesce(v_reparto, v_persona.reparto_id);
  IF NOT EXISTS (SELECT 1 FROM repartos WHERE id = v_reparto) THEN
    RAISE EXCEPTION 'No existe ese reparto.';
  END IF;
  IF v_codigo IS NOT NULL AND EXISTS (SELECT 1 FROM equipos WHERE codigo = v_codigo) THEN
    RAISE EXCEPTION 'El código del bien % ya es de otro equipo del inventario: elíjalo con "Otro equipo".', v_codigo;
  END IF;

  INSERT INTO equipos (codigo, reparto_id, directoria_id, seccion_id, responsable_cedula, serial,
                       nombre, tipo, propiedad, marca, modelo, procesador, memoria, almacenamiento,
                       sistema, ip, mac)
  VALUES (v_codigo, v_reparto, v_persona.directoria_id, v_persona.seccion_id,
          v_persona.cedula,
          nullif(upper(btrim(p_datos ->> 'serial')), ''),
          left(nullif(upper(btrim(p_datos ->> 'nombre')), ''), 120),
          left(nullif(upper(btrim(p_datos ->> 'tipo')), ''), 30),
          coalesce(nullif(upper(btrim(p_datos ->> 'propiedad')), ''), 'INSTITUCIONAL'),
          nullif(upper(btrim(p_datos ->> 'marca')), ''),
          left(nullif(btrim(p_datos ->> 'modelo'), ''), 120),
          left(nullif(btrim(p_datos ->> 'procesador'), ''), 120),
          left(nullif(btrim(p_datos ->> 'memoria'), ''), 60),
          left(nullif(btrim(p_datos ->> 'almacenamiento'), ''), 60),
          left(nullif(btrim(p_datos ->> 'sistema'), ''), 120),
          left(nullif(btrim(p_datos ->> 'ip'), ''), 45),
          left(nullif(upper(btrim(p_datos ->> 'mac')), ''), 30))
  RETURNING id INTO v_id;

  -- El movimiento deja tambien la nota del historial
  INSERT INTO equipos_movimientos (equipo_id, tipo, a_custodio, a_cedula, motivo, usuario, pc)
  VALUES (v_id, 'INGRESO', (SELECT custodio_equipo(e) FROM equipos e WHERE e.id = v_id),
          v_persona.cedula, 'Registrado desde Altas: no estaba en el inventario', 'ALTAS', p_pc);
  INSERT INTO equipos_historial (equipo_id, nota, pc)
  VALUES (v_id, 'Registrado desde Altas: no estaba en el inventario', p_pc);
  RETURN v_id;
END;
$$;

INSERT INTO migraciones(version) VALUES ('054_reparto_del_equipo_nuevo');
COMMIT;
