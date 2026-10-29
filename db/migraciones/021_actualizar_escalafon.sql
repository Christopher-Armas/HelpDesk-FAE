-- Migración 021: actualizar el escalafón con un Excel nuevo (pedido del ingeniero, 2026-10-28).
-- El escalafón lo maneja Desarrollo de Software; nosotros solo validamos contra el Excel que entreguen
-- (unas 2 veces al año). Ver BITACORA.md, "Diseño propuesto: actualizar escalafón y código del equipo".
-- - personal.vigente: quien ya no consta en el Excel y tiene historia (tickets, es técnico o tiene
--   cambios en personal_historial) no se borra: queda NO vigente y ya no puede generar tickets.
--   Quien no consta y no tiene nada se elimina. Si vuelve a aparecer en otro Excel, se reactiva.
-- - personal.origen: escalafon / externo (constante del 2026-10-16). La actualización solo toca a los
--   del escalafón; un externo que aparece en el Excel pasa a ser del escalafón con sus mismos tickets.
-- - Patrón de tabla de paso: el Excel se carga en escalafon_nuevo (preparar_escalafon), se revisa
--   (clasificar_escalafon, la misma regla para la vista previa y para aplicar) y se aplica todo en
--   una transacción (aplicar_escalafon). Cada carga queda en cargas_escalafon con su detalle.
-- - Freno: si el Excel trae menos del 80 % del personal vigente, se pide una confirmación extra.
-- Requiere 001 a 020. Ejecutar una sola vez, como postgres, y después usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/021_actualizar_escalafon.sql

BEGIN;

ALTER TABLE personal
  ADD COLUMN origen VARCHAR(10) NOT NULL DEFAULT 'escalafon'
    CHECK (origen IN ('escalafon', 'externo')),
  ADD COLUMN vigente BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN no_vigente_desde TIMESTAMPTZ,
  ADD CONSTRAINT no_vigente_con_fecha CHECK (vigente = (no_vigente_desde IS NULL));

INSERT INTO configuracion (clave, valor, descripcion) VALUES
  ('meses_actualizar_escalafon', '6',
   'Meses desde la última actualización del escalafón para avisar al administrador'),
  ('minimo_escalafon_pct', '80',
   'Si el Excel nuevo trae menos de este porcentaje del personal vigente, se pide confirmar');

-- Cada carga de un Excel. Mientras aplicada_en es NULL, solo está preparada (en revisión).
CREATE TABLE cargas_escalafon (
  id              INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  archivo         TEXT NOT NULL,
  administrador   TEXT NOT NULL,
  pc              TEXT,
  preparada_en    TIMESTAMPTZ NOT NULL DEFAULT now(),
  aplicada_en     TIMESTAMPTZ,
  filas_validas   INT NOT NULL,
  filas_con_error INT NOT NULL DEFAULT 0,
  nuevos          INT,
  actualizados    INT,
  reactivados     INT,
  sin_cambios     INT,
  pasivos         INT,
  eliminados      INT
);

-- Tabla de paso (la "auxiliar" del ingeniero): el Excel tal como llegó, ya revisado por la app.
-- Se vacía al aplicar o al descartar la carga.
CREATE TABLE escalafon_nuevo (
  carga_id INT NOT NULL REFERENCES cargas_escalafon(id) ON DELETE CASCADE,
  cedula   VARCHAR(13) NOT NULL,
  nombres  VARCHAR(200) NOT NULL,
  sexo     VARCHAR(10) NOT NULL,
  telefono VARCHAR(20),
  grado    VARCHAR(80) NOT NULL,
  reparto  VARCHAR(150) NOT NULL,
  PRIMARY KEY (carga_id, cedula)
);

-- Quién entró, cambió, se reactivó, pasó a no vigente o se eliminó en cada carga.
-- Sin llave foránea a personal: los eliminados ya no están ahí.
CREATE TABLE cargas_escalafon_detalle (
  carga_id INT NOT NULL REFERENCES cargas_escalafon(id),
  cedula   VARCHAR(13) NOT NULL,
  nombres  VARCHAR(200) NOT NULL,
  accion   VARCHAR(12) NOT NULL
    CHECK (accion IN ('NUEVO', 'ACTUALIZADO', 'REACTIVADO', 'NO VIGENTE', 'ELIMINADO')),
  detalle  TEXT,
  PRIMARY KEY (carga_id, cedula)
);

-- El escalafón con el que se empezó (Excel del 22-dic-2025), para que el aviso de los 6 meses
-- tenga desde cuándo contar
INSERT INTO cargas_escalafon (archivo, administrador, preparada_en, aplicada_en, filas_validas,
                              nuevos, actualizados, reactivados, sin_cambios, pasivos, eliminados)
SELECT 'escalafonPersonal 22-DIC-2025 (carga inicial)', 'inicial',
       '2025-12-22 00:00-05', '2025-12-22 00:00-05', count(*), count(*), 0, 0, 0, 0, 0
FROM personal;

-- Cédula ecuatoriana: provincia 01 a 24 y dígito verificador módulo 10 (igual que shared/cedula.ts)
CREATE FUNCTION cedula_valida(p_cedula TEXT) RETURNS BOOLEAN
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_suma  INT := 0;
  v_valor INT;
BEGIN
  IF p_cedula IS NULL OR p_cedula !~ '^[0-9]{10}$' THEN
    RETURN false;
  END IF;
  IF substr(p_cedula, 1, 2)::INT NOT BETWEEN 1 AND 24 THEN
    RETURN false;
  END IF;
  FOR i IN 1..9 LOOP
    v_valor := substr(p_cedula, i, 1)::INT * CASE WHEN i % 2 = 1 THEN 2 ELSE 1 END;
    IF v_valor > 9 THEN
      v_valor := v_valor - 9;
    END IF;
    v_suma := v_suma + v_valor;
  END LOOP;
  RETURN (10 - v_suma % 10) % 10 = substr(p_cedula, 10, 1)::INT;
END;
$$;

-- Tiene historia que no se puede perder: tickets, es técnico o tiene cambios anotados.
-- Si algún día otra tabla apunta a personal y no se agrega aquí, la llave foránea impide borrar y la
-- carga entera se deshace: nunca queda a medias.
CREATE FUNCTION persona_con_historia(p_cedula TEXT) RETURNS BOOLEAN
LANGUAGE sql
STABLE
SET search_path FROM CURRENT
AS $$
  SELECT EXISTS (SELECT 1 FROM tickets WHERE cedula = p_cedula)
      OR EXISTS (SELECT 1 FROM tecnicos WHERE cedula = p_cedula)
      OR EXISTS (SELECT 1 FROM personal_historial WHERE cedula = p_cedula);
$$;

-- Carga el Excel (ya leído y revisado por la app) en la tabla de paso y devuelve el número de la
-- carga. No toca personal. Una carga anterior sin aplicar se descarta.
-- p_filas: [{cedula, nombres, sexo, telefono, grado, reparto}, ...]
CREATE FUNCTION preparar_escalafon(
  p_archivo TEXT, p_filas JSONB, p_filas_con_error INT, p_administrador TEXT, p_pc TEXT)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_carga INT;
  v_mala  TEXT;
BEGIN
  -- Dos administradores no pueden cargar a la vez
  PERFORM pg_advisory_xact_lock(727021);

  IF p_filas IS NULL OR jsonb_typeof(p_filas) <> 'array' OR jsonb_array_length(p_filas) = 0 THEN
    RAISE EXCEPTION 'El archivo no tiene personal válido.';
  END IF;

  DELETE FROM cargas_escalafon WHERE aplicada_en IS NULL;

  INSERT INTO cargas_escalafon (archivo, administrador, pc, filas_validas, filas_con_error)
  VALUES (btrim(p_archivo), lower(btrim(p_administrador)), p_pc, jsonb_array_length(p_filas),
          coalesce(p_filas_con_error, 0))
  RETURNING id INTO v_carga;

  BEGIN
    INSERT INTO escalafon_nuevo (carga_id, cedula, nombres, sexo, telefono, grado, reparto)
    SELECT v_carga, btrim(f.cedula),
           upper(regexp_replace(btrim(f.nombres), '\s+', ' ', 'g')),
           upper(btrim(f.sexo)),
           nullif(btrim(f.telefono), ''),
           upper(btrim(f.grado)),
           upper(btrim(f.reparto))
    FROM jsonb_to_recordset(p_filas)
      AS f(cedula TEXT, nombres TEXT, sexo TEXT, telefono TEXT, grado TEXT, reparto TEXT);
  EXCEPTION
    WHEN unique_violation THEN
      RAISE EXCEPTION 'El archivo tiene cédulas repetidas.';
    WHEN not_null_violation THEN
      RAISE EXCEPTION 'El archivo tiene filas sin cédula, nombres, sexo, grado o reparto.';
  END;

  -- La app ya revisó todo; la base lo vuelve a revisar por si acaso
  SELECT cedula INTO v_mala FROM escalafon_nuevo
  WHERE carga_id = v_carga
    AND (NOT cedula_valida(cedula) OR nombres = '' OR grado = '' OR reparto = ''
         OR sexo NOT IN ('M', 'F'))
  LIMIT 1;
  IF FOUND THEN
    RAISE EXCEPTION 'El archivo tiene una fila inválida (cédula %).', v_mala;
  END IF;

  -- Sin estadísticas de la tabla recién llenada, la comparación con personal tarda 6 s en vez de
  -- 70 ms (medido con las 8.113 personas)
  ANALYZE escalafon_nuevo;

  RETURN v_carga;
END;
$$;

-- Qué le pasará a cada persona con esta carga. La misma regla sirve para la vista previa y para
-- aplicar, así lo que se ve antes es exactamente lo que se hace.
-- accion: NUEVO, ACTUALIZADO, REACTIVADO, SIN CAMBIOS, NO VIGENTE o ELIMINADO.
CREATE FUNCTION clasificar_escalafon(p_carga INT)
RETURNS TABLE (cedula VARCHAR, nombres VARCHAR, accion TEXT, detalle TEXT)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
  WITH comparacion AS (
    SELECT n.cedula, n.nombres, p.cedula AS en_base, p.vigente, p.origen,
           concat_ws('; ',
             CASE WHEN p.nombres IS DISTINCT FROM n.nombres
                  THEN 'nombres de ' || p.nombres || ' a ' || n.nombres END,
             CASE WHEN p.sexo IS DISTINCT FROM n.sexo
                  THEN 'sexo de ' || p.sexo || ' a ' || n.sexo END,
             CASE WHEN g.nombre IS DISTINCT FROM n.grado
                  THEN 'grado de ' || g.nombre || ' a ' || n.grado END,
             CASE WHEN r.nombre IS DISTINCT FROM n.reparto
                  THEN 'reparto de ' || r.nombre || ' a ' || n.reparto END,
             -- El teléfono solo cambia si el del Excel es válido: si no, se conserva el de la base
             CASE WHEN n.telefono ~ '^(09[0-9]{8}|0[2-7][0-9]{7})$'
                   AND p.telefono IS DISTINCT FROM n.telefono
                  THEN 'teléfono de ' || coalesce(p.telefono, 'ninguno') || ' a ' || n.telefono END
           ) AS cambios
    FROM escalafon_nuevo n
    LEFT JOIN personal p ON p.cedula = n.cedula
    LEFT JOIN grados g ON g.id = p.grado_id
    LEFT JOIN repartos r ON r.id = p.reparto_id
    WHERE n.carga_id = p_carga
  )
  SELECT c.cedula, c.nombres,
         CASE
           WHEN c.en_base IS NULL THEN 'NUEVO'
           WHEN NOT c.vigente THEN 'REACTIVADO'
           WHEN c.origen = 'externo' THEN 'REACTIVADO'
           WHEN c.cambios <> '' THEN 'ACTUALIZADO'
           ELSE 'SIN CAMBIOS'
         END,
         CASE
           WHEN c.en_base IS NULL THEN NULL
           WHEN NOT c.vigente THEN concat_ws('; ', 'vuelve a constar en el escalafón', nullif(c.cambios, ''))
           WHEN c.origen = 'externo' THEN concat_ws('; ', 'era externo', nullif(c.cambios, ''))
           ELSE nullif(c.cambios, '')
         END
  FROM comparacion c
  UNION ALL
  -- Del escalafón, vigentes y que ya no constan en el Excel
  SELECT p.cedula, p.nombres,
         CASE WHEN persona_con_historia(p.cedula) THEN 'NO VIGENTE' ELSE 'ELIMINADO' END,
         CASE WHEN persona_con_historia(p.cedula)
              THEN 'ya no consta; se conserva porque tiene tickets o historial'
              ELSE 'ya no consta y no tiene tickets' END
  FROM personal p
  WHERE p.origen = 'escalafon' AND p.vigente
    AND NOT EXISTS (SELECT 1 FROM escalafon_nuevo n WHERE n.carga_id = p_carga AND n.cedula = p.cedula);
$$;

-- Resumen para revisar antes de aplicar
CREATE FUNCTION vista_previa_escalafon(p_carga INT) RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_resultado JSONB;
  v_vigentes  INT;
  v_validas   INT;
BEGIN
  SELECT filas_validas INTO v_validas FROM cargas_escalafon WHERE id = p_carga AND aplicada_en IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Esa carga no existe o ya se aplicó. Vuelva a elegir el archivo.';
  END IF;
  SELECT count(*) INTO v_vigentes FROM personal WHERE origen = 'escalafon' AND vigente;

  SELECT jsonb_build_object(
    'carga', p_carga,
    'filasValidas', v_validas,
    'vigentesActuales', v_vigentes,
    'pocos', v_validas < v_vigentes * (SELECT valor::NUMERIC FROM configuracion
                                       WHERE clave = 'minimo_escalafon_pct') / 100,
    'nuevos', count(*) FILTER (WHERE accion = 'NUEVO'),
    'actualizados', count(*) FILTER (WHERE accion = 'ACTUALIZADO'),
    'reactivados', count(*) FILTER (WHERE accion = 'REACTIVADO'),
    'sinCambios', count(*) FILTER (WHERE accion = 'SIN CAMBIOS'),
    'noVigentes', count(*) FILTER (WHERE accion = 'NO VIGENTE'),
    'eliminados', count(*) FILTER (WHERE accion = 'ELIMINADO'),
    'gradosNuevos', (SELECT coalesce(jsonb_agg(DISTINCT n.grado), '[]') FROM escalafon_nuevo n
                     WHERE n.carga_id = p_carga
                       AND NOT EXISTS (SELECT 1 FROM grados g WHERE g.nombre = n.grado)),
    'repartosNuevos', (SELECT coalesce(jsonb_agg(DISTINCT n.reparto), '[]') FROM escalafon_nuevo n
                       WHERE n.carga_id = p_carga
                         AND NOT EXISTS (SELECT 1 FROM repartos r WHERE r.nombre = n.reparto)))
  INTO v_resultado
  FROM clasificar_escalafon(p_carga);
  RETURN v_resultado;
END;
$$;

-- Aplica la carga: todo o nada. Devuelve el mismo resumen de la vista previa.
-- p_confirmar_pocos: el administrador confirmó que el archivo está completo aunque traiga menos del
-- 80 % del personal vigente.
CREATE FUNCTION aplicar_escalafon(p_carga INT, p_confirmar_pocos BOOLEAN) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_resumen JSONB;
BEGIN
  PERFORM pg_advisory_xact_lock(727021);

  -- También revisa que la carga exista y no esté aplicada
  v_resumen := vista_previa_escalafon(p_carga);
  IF (v_resumen ->> 'pocos')::BOOLEAN AND NOT coalesce(p_confirmar_pocos, false) THEN
    RAISE EXCEPTION 'El archivo trae % personas y hay % vigentes. Confirme que el archivo está completo.',
      v_resumen ->> 'filasValidas', v_resumen ->> 'vigentesActuales';
  END IF;

  IF to_regclass('pg_temp.clasificacion') IS NOT NULL THEN
    DROP TABLE pg_temp.clasificacion;
  END IF;
  CREATE TEMP TABLE clasificacion ON COMMIT DROP AS SELECT * FROM clasificar_escalafon(p_carga);
  ANALYZE clasificacion;

  INSERT INTO grados (nombre)
  SELECT DISTINCT grado FROM escalafon_nuevo WHERE carga_id = p_carga
  ON CONFLICT (nombre) DO NOTHING;
  INSERT INTO repartos (nombre)
  SELECT DISTINCT reparto FROM escalafon_nuevo WHERE carga_id = p_carga
  ON CONFLICT (nombre) DO NOTHING;

  INSERT INTO cargas_escalafon_detalle (carga_id, cedula, nombres, accion, detalle)
  SELECT p_carga, cedula, nombres, accion, detalle FROM clasificacion WHERE accion <> 'SIN CAMBIOS';

  INSERT INTO personal (cedula, nombres, sexo, telefono, grado_id, reparto_id)
  SELECT n.cedula, n.nombres, n.sexo,
         CASE WHEN n.telefono ~ '^(09[0-9]{8}|0[2-7][0-9]{7})$' THEN n.telefono END,
         g.id, r.id
  FROM escalafon_nuevo n
  JOIN clasificacion c ON c.cedula = n.cedula AND c.accion = 'NUEVO'
  JOIN grados g ON g.nombre = n.grado
  JOIN repartos r ON r.nombre = n.reparto
  WHERE n.carga_id = p_carga;

  -- La directoría, la sección y la subsección no vienen en el Excel: se conservan
  UPDATE personal p
  SET nombres = n.nombres,
      sexo = n.sexo,
      grado_id = g.id,
      reparto_id = r.id,
      telefono = CASE WHEN n.telefono ~ '^(09[0-9]{8}|0[2-7][0-9]{7})$' THEN n.telefono
                      ELSE p.telefono END,
      origen = 'escalafon',
      vigente = true,
      no_vigente_desde = NULL
  FROM escalafon_nuevo n
  JOIN clasificacion c ON c.cedula = n.cedula AND c.accion IN ('ACTUALIZADO', 'REACTIVADO')
  JOIN grados g ON g.nombre = n.grado
  JOIN repartos r ON r.nombre = n.reparto
  WHERE n.carga_id = p_carga AND p.cedula = n.cedula;

  UPDATE personal p SET vigente = false, no_vigente_desde = now()
  FROM clasificacion c
  WHERE c.cedula = p.cedula AND c.accion = 'NO VIGENTE';

  DELETE FROM personal p
  USING clasificacion c
  WHERE c.cedula = p.cedula AND c.accion = 'ELIMINADO';

  UPDATE cargas_escalafon
  SET aplicada_en = now(),
      nuevos = (v_resumen ->> 'nuevos')::INT,
      actualizados = (v_resumen ->> 'actualizados')::INT,
      reactivados = (v_resumen ->> 'reactivados')::INT,
      sin_cambios = (v_resumen ->> 'sinCambios')::INT,
      pasivos = (v_resumen ->> 'noVigentes')::INT,
      eliminados = (v_resumen ->> 'eliminados')::INT
  WHERE id = p_carga;

  -- La tabla de paso se vacía: el detalle ya quedó guardado
  DELETE FROM escalafon_nuevo WHERE carga_id = p_carga;

  RETURN v_resumen;
END;
$$;

-- Cancelar una carga preparada sin aplicarla
CREATE FUNCTION descartar_escalafon(p_carga INT) RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
  DELETE FROM cargas_escalafon WHERE id = p_carga AND aplicada_en IS NULL;
$$;

-- Quien no está vigente no puede generar tickets, aunque la pantalla falle. Sus tickets viejos se
-- siguen atendiendo (solo se revisa al registrar uno nuevo).
CREATE FUNCTION exigir_persona_vigente() RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM personal WHERE cedula = NEW.cedula AND vigente) THEN
    RAISE EXCEPTION 'Esta persona ya no consta en el escalafón y no puede generar tickets.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER tickets_persona_vigente BEFORE INSERT ON tickets
FOR EACH ROW EXECUTE FUNCTION exigir_persona_vigente();

-- Solo postgres y, por medio de los GRANT de usuario_app.sql, la app
REVOKE ALL ON FUNCTION preparar_escalafon(TEXT, JSONB, INT, TEXT, TEXT), clasificar_escalafon(INT),
  vista_previa_escalafon(INT), aplicar_escalafon(INT, BOOLEAN), descartar_escalafon(INT)
  FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('021_actualizar_escalafon');

COMMIT;
