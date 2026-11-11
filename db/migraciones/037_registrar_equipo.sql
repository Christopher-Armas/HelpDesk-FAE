-- Migración 037: registrar un equipo desde Altas (pedido de Christopher, 2026-11-10).
-- Cuando el equipo del problema no está en el inventario, el técnico lo registra ahí mismo con un
-- formulario rápido (tipo, propiedad, procesador, memoria, disco, sistema, marca, modelo, código del
-- bien y serie). Queda a nombre del solicitante, en su reparto y su directoría.
-- - equipos.tipo: ESCRITORIO, LAPTOP, TODO EN UNO o SERVIDOR, o lo que se escriba en "Otro"
--   (NULL si no se sabe).
-- - equipos.propiedad: INSTITUCIONAL o PERSONAL (pedido del ingeniero: cuántos trabajan con equipo
--   propio). Los que la carga de inventario marcó "Equipo: PERSONAL" en otros datos pasan al campo.
-- - registrar_equipo: lo puede usar cualquier técnico (Altas), no solo el administrador.
-- Requiere 001 a 036. Ejecutar una sola vez, como postgres, y después usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/037_registrar_equipo.sql

BEGIN;

ALTER TABLE equipos ADD COLUMN tipo VARCHAR(30);
ALTER TABLE equipos ADD COLUMN propiedad VARCHAR(13) NOT NULL DEFAULT 'INSTITUCIONAL'
  CHECK (propiedad IN ('INSTITUCIONAL', 'PERSONAL'));

UPDATE equipos
SET propiedad = 'PERSONAL', otros = nullif(otros - 'Equipo', '{}'::JSONB)
WHERE otros ->> 'Equipo' = 'PERSONAL';

-- Registra un equipo para el solicitante y devuelve su número. p_datos: {codigo, serial, nombre,
-- tipo, propiedad, marca, modelo, procesador, memoria, almacenamiento, sistema, ip, mac}; todo
-- opcional. El nombre del equipo (el de la red, como lo trae OCS) sirve para reconocerlo después.
CREATE FUNCTION registrar_equipo(p_cedula TEXT, p_datos JSONB, p_pc TEXT) RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_persona personal%ROWTYPE;
  v_codigo  TEXT := nullif(upper(regexp_replace(btrim(p_datos ->> 'codigo'), '\s+', ' ', 'g')), '');
  v_id      INT;
BEGIN
  SELECT * INTO v_persona FROM personal WHERE cedula = btrim(p_cedula);
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Esa cédula no consta en el escalafón.';
  END IF;
  IF v_codigo IS NOT NULL AND EXISTS (SELECT 1 FROM equipos WHERE codigo = v_codigo) THEN
    RAISE EXCEPTION 'El código del bien % ya es de otro equipo del inventario: elíjalo con "Otro equipo".', v_codigo;
  END IF;

  INSERT INTO equipos (codigo, reparto_id, directoria_id, seccion_id, responsable_cedula, serial,
                       nombre, tipo, propiedad, marca, modelo, procesador, memoria, almacenamiento,
                       sistema, ip, mac)
  VALUES (v_codigo, v_persona.reparto_id, v_persona.directoria_id, v_persona.seccion_id,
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

  INSERT INTO equipos_historial (equipo_id, nota, pc)
  VALUES (v_id, 'Registrado desde Altas: no estaba en el inventario', p_pc);
  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION registrar_equipo(TEXT, JSONB, TEXT) FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('037_registrar_equipo');

COMMIT;
