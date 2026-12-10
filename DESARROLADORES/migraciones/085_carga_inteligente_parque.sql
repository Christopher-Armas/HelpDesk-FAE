-- 085 (2026-12-10): carga inteligente del parque informatico (pedido de Christopher, con el Excel de
-- COEDMA que llega sin cedulas ni directorias).
-- - Cada directoria puede ser de un reparto (reparto_id). Las de antes quedan generales (las de la
--   sede). El nombre no se repite dentro del mismo reparto, ni entre las generales.
-- - La carga guarda, por fila, las personas posibles cuando el responsable no es seguro
--   (candidatos) y el administrador elige una antes de aplicar (elegir_responsable_inventario).
-- - Un equipo sin codigo, serie, MAC, nombre ni IP entra igual y queda sin identificar. En otra carga
--   se reconoce dentro del mismo reparto por su responsable, marca y procesador.
-- - Al aplicar se crean las directorias del reparto que el administrador confirmo y se ponen en sus
--   equipos (aplicar_inventario de 3 datos).
-- Despues de aplicarla, correr db/usuario_app.sql.
BEGIN;

-- Directorias por reparto
ALTER TABLE public.directorias
  ADD COLUMN reparto_id integer REFERENCES public.repartos(id),
  DROP CONSTRAINT directorias_nombre_key,
  ADD CONSTRAINT directorias_reparto_nombre_key UNIQUE NULLS NOT DISTINCT (reparto_id, nombre);

CREATE OR REPLACE FUNCTION public.agregar_directoria(p_nombre text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_nombre TEXT := normalizar_abreviado(p_nombre);
  v_id     INT;
BEGIN
  IF v_nombre !~ '^[A-ZÁÉÍÓÚÜÑ]{2,}( [A-ZÁÉÍÓÚÜÑ]+)*$' OR length(v_nombre) > 10 THEN
    RAISE EXCEPTION 'La directoría va abreviada: solo letras, sin números y máximo 10 (por ejemplo DIGTIC).';
  END IF;
  INSERT INTO directorias (nombre) VALUES (v_nombre) ON CONFLICT (reparto_id, nombre) DO NOTHING;
  SELECT id INTO v_id FROM directorias WHERE nombre = v_nombre AND reparto_id IS NULL;
  RETURN v_id;
END;
$function$;

-- Una directoria propia de un reparto (la crea la carga del parque)
CREATE FUNCTION public.agregar_directoria_reparto(p_reparto integer, p_nombre text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_nombre TEXT := normalizar_abreviado(p_nombre);
  v_id     INT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM repartos WHERE id = p_reparto) THEN
    RAISE EXCEPTION 'Ese reparto no existe.';
  END IF;
  IF v_nombre !~ '^[A-ZÁÉÍÓÚÜÑ]{2,}( [A-ZÁÉÍÓÚÜÑ]+)*$' OR length(v_nombre) > 10 THEN
    RAISE EXCEPTION 'La directoría % va abreviada: solo letras, sin números y máximo 10.', p_nombre;
  END IF;
  INSERT INTO directorias (reparto_id, nombre) VALUES (p_reparto, v_nombre)
  ON CONFLICT (reparto_id, nombre) DO NOTHING;
  SELECT id INTO v_id FROM directorias WHERE nombre = v_nombre AND reparto_id = p_reparto;
  RETURN v_id;
END;
$function$;

-- Renombrar: el nombre nuevo no puede estar ya en el mismo reparto (o entre las generales)
CREATE OR REPLACE FUNCTION public.renombrar_directoria(p_id integer, p_nombre text, p_admin text, p_pc text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_antes   TEXT;
  v_reparto INT;
  v_nuevo   TEXT := validar_abreviado(p_nombre, 'directoría');
BEGIN
  SELECT nombre, reparto_id INTO v_antes, v_reparto FROM directorias WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La directoría ya no existe.';
  END IF;
  IF v_antes = v_nuevo THEN
    RETURN;
  END IF;
  IF EXISTS (SELECT 1 FROM directorias WHERE nombre = v_nuevo
             AND reparto_id IS NOT DISTINCT FROM v_reparto) THEN
    RAISE EXCEPTION 'Ya existe la directoría %: use "Unir" para juntarlas.', v_nuevo;
  END IF;
  UPDATE directorias SET nombre = v_nuevo WHERE id = p_id;
  INSERT INTO catalogo_historial (que, accion, antes, despues, admin, pc)
  VALUES ('directoria', 'renombrar', v_antes, v_nuevo, p_admin, p_pc);
END;
$function$;

-- Responsables por confirmar en la carga
ALTER TABLE public.inventario_nuevo
  ADD COLUMN candidatos jsonb,
  ADD COLUMN responsable_dudoso boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.preparar_inventario(p_archivo text, p_reparto integer, p_filas jsonb, p_errores integer, p_admin text, p_pc text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_carga  INT;
  -- Las filas reconocidas solo por el nombre o la IP
  v_dudosas INT[];
  v_fila   RECORD;
  v_equipo INT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM repartos WHERE id = p_reparto) THEN
    RAISE EXCEPTION 'Elija el reparto de los equipos.';
  END IF;
  IF jsonb_array_length(coalesce(p_filas, '[]')) = 0 THEN
    RAISE EXCEPTION 'El archivo no tiene ningún equipo válido.';
  END IF;
  DELETE FROM cargas_inventario WHERE aplicada_en IS NULL;

  INSERT INTO cargas_inventario (archivo, reparto_id, administrador, pc, filas_validas, filas_con_error)
  VALUES (btrim(p_archivo), p_reparto, btrim(p_admin), p_pc, jsonb_array_length(p_filas), p_errores)
  RETURNING id INTO v_carga;

  INSERT INTO inventario_nuevo (carga_id, fila, codigo, responsable_cedula, responsable_texto,
    serial, marca, modelo, nombre, mac, ip, sistema, almacenamiento, procesador, memoria,
    ubicacion, area, otros, directoria_id, seccion_id, usuario, correo, tipo, propiedad, conexion,
    directorio_activo, tag_ocs, candidatos, responsable_dudoso)
  SELECT v_carga, f.fila,
         nullif(upper(regexp_replace(btrim(f.codigo), '\s+', ' ', 'g')), ''),
         -- La cedula solo si es de alguien vigente en el escalafon
         (SELECT p.cedula FROM personal p WHERE p.cedula = btrim(f.responsable_cedula) AND p.vigente),
         nullif(btrim(f.responsable_texto), ''), nullif(btrim(f.serial), ''),
         nullif(btrim(f.marca), ''), nullif(btrim(f.modelo), ''), nullif(btrim(f.nombre), ''),
         nullif(btrim(f.mac), ''), nullif(btrim(f.ip), ''), nullif(btrim(f.sistema), ''),
         nullif(btrim(f.almacenamiento), ''), nullif(btrim(f.procesador), ''),
         nullif(btrim(f.memoria), ''), nullif(btrim(f.ubicacion), ''), nullif(btrim(f.area), ''),
         nullif(f.otros, '{}'::JSONB),
         -- La directoria solo si es general o de este reparto
         (SELECT d.id FROM directorias d WHERE d.id = f.directoria_id
            AND (d.reparto_id IS NULL OR d.reparto_id = p_reparto)),
         -- La seccion solo si es de esa directoria
         (SELECT s.id FROM secciones s WHERE s.id = f.seccion_id AND s.directoria_id = f.directoria_id),
         nullif(btrim(f.usuario), ''),
         -- Un dato que la tabla equipos no aceptaria queda vacio, sin parar toda la carga
         CASE WHEN f.correo ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN lower(f.correo) END,
         nullif(upper(btrim(f.tipo)), ''),
         CASE WHEN f.propiedad IN ('INSTITUCIONAL', 'PERSONAL') THEN f.propiedad END,
         CASE WHEN f.conexion IN ('CABLE', 'WIFI', 'SIN RED') THEN f.conexion END,
         CASE WHEN f.directorio_activo IN ('AGREGADO', 'PENDIENTE') THEN f.directorio_activo END,
         CASE WHEN f.tag_ocs ~ '^[0-9]{10}$' THEN f.tag_ocs END,
         -- Las personas posibles (solo las vigentes del escalafon)
         nullif((SELECT jsonb_agg(c) FROM jsonb_array_elements(coalesce(f.candidatos, '[]')) c
                 WHERE EXISTS (SELECT 1 FROM personal p
                               WHERE p.cedula = c ->> 'cedula' AND p.vigente)), '[]'::JSONB),
         coalesce(f.responsable_dudoso, false)
  FROM jsonb_to_recordset(p_filas) AS f(fila INT, codigo TEXT, responsable_cedula TEXT,
    responsable_texto TEXT, serial TEXT, marca TEXT, modelo TEXT, nombre TEXT, mac TEXT, ip TEXT,
    sistema TEXT, almacenamiento TEXT, procesador TEXT, memoria TEXT, ubicacion TEXT, area TEXT,
    otros JSONB, directoria_id INT, seccion_id INT, usuario TEXT, correo TEXT, tipo TEXT,
    propiedad TEXT, conexion TEXT, directorio_activo TEXT, tag_ocs TEXT, candidatos JSONB,
    responsable_dudoso BOOLEAN);

  -- Que equipo ya existente es cada fila. Primero lo seguro: el codigo del bien, la serie y la MAC
  -- (la MAC no si la serie es otra: un adaptador de red pasa de una laptop a otra).
  UPDATE inventario_nuevo n
  SET equipo_id = coalesce(
    (SELECT e.id FROM equipos e WHERE e.codigo = n.codigo),
    (SELECT e.id FROM equipos e WHERE e.serial = n.serial ORDER BY e.id LIMIT 1),
    (SELECT e.id FROM equipos e
     WHERE mac_limpia(e.mac) = mac_limpia(n.mac)
       AND NOT coalesce(upper(e.serial) <> upper(n.serial), false)
     ORDER BY e.id LIMIT 1))
  WHERE n.carga_id = v_carga;

  -- Despues el nombre y, como ultimo recurso, la IP: solo dentro del mismo reparto, si nada dice que
  -- es otro equipo y si otra fila del archivo con su propia serie o MAC no es ya ese equipo
  v_dudosas := ARRAY(SELECT n.fila FROM inventario_nuevo n
                     WHERE n.carga_id = v_carga AND n.equipo_id IS NULL);
  UPDATE inventario_nuevo n
  SET equipo_id = coalesce(
    (SELECT e.id FROM equipos e
     WHERE upper(e.nombre) = upper(n.nombre) AND e.reparto_id = p_reparto
       AND NOT equipo_distinto(n, e)
       AND NOT ((n.serial IS NOT NULL OR n.mac IS NOT NULL) AND EXISTS (
         SELECT 1 FROM inventario_nuevo m WHERE m.carga_id = v_carga AND m.equipo_id = e.id))
     ORDER BY e.id LIMIT 1),
    (SELECT e.id FROM equipos e
     WHERE e.ip = n.ip AND e.reparto_id = p_reparto
       AND NOT equipo_distinto(n, e)
       AND NOT ((n.serial IS NOT NULL OR n.mac IS NOT NULL) AND EXISTS (
         SELECT 1 FROM inventario_nuevo m WHERE m.carga_id = v_carga AND m.equipo_id = e.id))
     ORDER BY e.id LIMIT 1))
  WHERE n.carga_id = v_carga AND n.equipo_id IS NULL;
  -- Dos PCs distintas con la misma IP o nombre: el equipo es la primera y la otra es nueva
  UPDATE inventario_nuevo n SET equipo_id = NULL
  WHERE n.carga_id = v_carga AND n.fila = ANY (v_dudosas) AND n.equipo_id IS NOT NULL
    AND EXISTS (SELECT 1 FROM inventario_nuevo m
                WHERE m.carga_id = v_carga AND m.equipo_id = n.equipo_id AND m.fila < n.fila
                  AND (m.serial <> n.serial OR mac_limpia(m.mac) <> mac_limpia(n.mac)));

  -- Sin ningun dato que lo identifique (085): dentro del reparto, el equipo sin identificar del
  -- mismo responsable, marca y procesador, uno por fila y en orden
  FOR v_fila IN
    SELECT n.fila, n.responsable_cedula, n.responsable_texto, n.marca, n.procesador
    FROM inventario_nuevo n
    WHERE n.carga_id = v_carga AND n.equipo_id IS NULL AND n.codigo IS NULL AND n.serial IS NULL
      AND n.mac IS NULL AND n.nombre IS NULL AND n.ip IS NULL
    ORDER BY n.fila
  LOOP
    SELECT e.id INTO v_equipo FROM equipos e
    WHERE e.reparto_id = p_reparto AND e.estado = 'ACTIVO' AND e.codigo IS NULL
      AND e.serial IS NULL AND e.mac IS NULL AND e.nombre IS NULL AND e.ip IS NULL
      AND (e.responsable_cedula = v_fila.responsable_cedula
           OR upper(e.responsable_texto) = upper(v_fila.responsable_texto))
      AND upper(e.marca) IS NOT DISTINCT FROM upper(v_fila.marca)
      AND upper(e.procesador) IS NOT DISTINCT FROM upper(v_fila.procesador)
      AND NOT EXISTS (SELECT 1 FROM inventario_nuevo m WHERE m.carga_id = v_carga AND m.equipo_id = e.id)
    ORDER BY e.id LIMIT 1;
    IF FOUND THEN
      UPDATE inventario_nuevo SET equipo_id = v_equipo WHERE carga_id = v_carga AND fila = v_fila.fila;
    END IF;
  END LOOP;

  -- Si dos filas resultan ser el mismo equipo (una por codigo y otra por serie, por ejemplo), vale
  -- la primera y las otras cuentan como filas con error. Lo mismo con un codigo del bien repetido.
  DELETE FROM inventario_nuevo n
  WHERE n.carga_id = v_carga
    AND EXISTS (SELECT 1 FROM inventario_nuevo m
                WHERE m.carga_id = v_carga AND m.fila < n.fila
                  AND (m.equipo_id = n.equipo_id OR m.codigo = n.codigo));
  IF FOUND THEN
    UPDATE cargas_inventario
    SET filas_validas = (SELECT count(*) FROM inventario_nuevo WHERE carga_id = v_carga),
        filas_con_error = p_errores + jsonb_array_length(p_filas)
                          - (SELECT count(*) FROM inventario_nuevo WHERE carga_id = v_carga)
    WHERE id = v_carga;
  END IF;
  RETURN v_carga;
END;
$function$;

-- Lo que el administrador tiene que decidir antes de aplicar: los responsables por confirmar, las
-- unidades del archivo que no son directorias conocidas y cuantos equipos quedan sin identificar
CREATE FUNCTION public.revisar_carga_inventario(p_carga integer)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT jsonb_build_object(
    'dudosos', coalesce((
      SELECT jsonb_agg(jsonb_build_object('fila', n.fila, 'texto', n.responsable_texto,
               'candidatos', coalesce(n.candidatos, '[]'), 'elegida', n.responsable_cedula)
             ORDER BY n.fila)
      FROM inventario_nuevo n
      LEFT JOIN equipos e ON e.id = n.equipo_id
      WHERE n.carga_id = p_carga AND n.responsable_dudoso
        -- Un equipo que ya tiene custodio no lo cambia la carga
        AND (e.id IS NULL OR (e.responsable_cedula IS NULL AND e.responsable_texto IS NULL
                              AND e.ubicacion_id IS NULL))), '[]'),
    'unidades', coalesce((
      SELECT jsonb_agg(jsonb_build_object('texto', u.texto, 'filas', u.filas) ORDER BY u.texto)
      FROM (SELECT upper(coalesce(n.ubicacion, n.area)) AS texto, count(*) AS filas
            FROM inventario_nuevo n
            WHERE n.carga_id = p_carga AND n.directoria_id IS NULL
              AND coalesce(n.ubicacion, n.area) IS NOT NULL
            GROUP BY 1) u), '[]'),
    'sinIdentificar', (SELECT count(*) FROM inventario_nuevo n
                       WHERE n.carga_id = p_carga AND n.equipo_id IS NULL AND n.codigo IS NULL
                         AND n.serial IS NULL AND n.mac IS NULL AND n.nombre IS NULL AND n.ip IS NULL))
$function$;

-- Elige (o quita, con NULL) el responsable de una fila por confirmar: una de sus personas posibles
CREATE FUNCTION public.elegir_responsable_inventario(p_carga integer, p_fila integer, p_cedula text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM cargas_inventario WHERE id = p_carga AND aplicada_en IS NULL) THEN
    RAISE EXCEPTION 'Esa carga no existe o ya se aplicó. Vuelva a elegir el archivo.';
  END IF;
  IF p_cedula IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM inventario_nuevo n, jsonb_array_elements(coalesce(n.candidatos, '[]')) c
       WHERE n.carga_id = p_carga AND n.fila = p_fila AND c ->> 'cedula' = p_cedula) THEN
    RAISE EXCEPTION 'Esa persona no es de las posibles para el equipo.';
  END IF;
  UPDATE inventario_nuevo SET responsable_cedula = p_cedula
  WHERE carga_id = p_carga AND fila = p_fila AND responsable_dudoso;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Esa fila no tiene un responsable por confirmar.';
  END IF;
END;
$function$;

-- Aplicar con las directorias que decidio el administrador: [{texto, nombre}] crea la directoria
-- "nombre" del reparto, [{texto, directoriaId}] usa una que ya existe. Se ponen en los equipos de la
-- carga cuya directoria (o seccion, si la directoria vino vacia) dice ese texto. Despues, la
-- carga de siempre.
CREATE FUNCTION public.aplicar_inventario(p_carga integer, p_mover boolean, p_directorias jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_reparto INT;
  v_u       RECORD;
  v_id      INT;
BEGIN
  SELECT reparto_id INTO v_reparto FROM cargas_inventario
  WHERE id = p_carga AND aplicada_en IS NULL FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Esa carga no existe o ya se aplicó. Vuelva a elegir el archivo.';
  END IF;
  FOR v_u IN
    SELECT u.texto, u.nombre, u."directoriaId" AS directoria_id
    FROM jsonb_to_recordset(coalesce(p_directorias, '[]')) AS u(texto TEXT, nombre TEXT, "directoriaId" INT)
  LOOP
    IF v_u.directoria_id IS NOT NULL THEN
      SELECT id INTO v_id FROM directorias
      WHERE id = v_u.directoria_id AND (reparto_id IS NULL OR reparto_id = v_reparto);
      IF NOT FOUND THEN
        RAISE EXCEPTION 'La directoría elegida para % no es de este reparto.', v_u.texto;
      END IF;
    ELSIF nullif(btrim(v_u.nombre), '') IS NOT NULL THEN
      v_id := agregar_directoria_reparto(v_reparto, v_u.nombre);
    ELSE
      CONTINUE;
    END IF;
    UPDATE inventario_nuevo
    SET directoria_id = v_id, seccion_id = NULL
    WHERE carga_id = p_carga AND directoria_id IS NULL
      AND upper(coalesce(ubicacion, area)) = upper(btrim(v_u.texto));
  END LOOP;
  RETURN aplicar_inventario(p_carga, p_mover);
END;
$function$;

REVOKE ALL ON FUNCTION agregar_directoria_reparto(integer, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION revisar_carga_inventario(integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION elegir_responsable_inventario(integer, integer, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION aplicar_inventario(integer, boolean, jsonb) FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('085_carga_inteligente_parque');

COMMIT;
