-- Migracion 033: control de equipos, fase 1 (pedido del ingeniero, 2026-11-06). Es el comienzo
-- del parque informatico: cada equipo, de que reparto es y quien es su responsable.
-- - equipos: uno por ID EQUIPO (codigo del bien, el sticker). Es el mismo codigo que se anota en los
--   tickets (tickets.equipo_codigo, 022), asi los tickets se unen solos con su equipo.
-- - El responsable va por cedula (personal). El nombre como vino en el archivo se guarda aparte
--   (responsable_texto): si no se encontro en el escalafon, el administrador lo asigna a mano.
-- - Cargar inventario: el archivo (la hoja "Equipos Informaticos" de la plantilla de activos, o lo
--   que exporte OCS Inventory) se carga en inventario_nuevo, se revisa con una vista previa y se
--   aplica en una sola transaccion, como el escalafon (021). Se elige el reparto de todos sus
--   equipos. Los equipos del reparto que no vienen en el archivo no se tocan: solo se informan.
-- - equipos_historial: que cambio de cada equipo, cuando y desde que PC.
-- Requiere 001 a 032. Ejecutar una sola vez, como postgres, y despues usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/033_equipos.sql

BEGIN;

CREATE TABLE equipos (
  codigo             VARCHAR(30) PRIMARY KEY
    CONSTRAINT equipo_codigo_formato
    CHECK (codigo = upper(regexp_replace(btrim(codigo), '\s+', ' ', 'g')) AND codigo <> ''),
  reparto_id         INT NOT NULL REFERENCES repartos (id),
  responsable_cedula VARCHAR(10) REFERENCES personal (cedula),
  responsable_texto  VARCHAR(150),
  serial             VARCHAR(80),
  marca              VARCHAR(80),
  modelo             VARCHAR(120),
  nombre             VARCHAR(120),
  mac                VARCHAR(30),
  ip                 VARCHAR(45),
  sistema            VARCHAR(120),
  almacenamiento     VARCHAR(60),
  procesador         VARCHAR(120),
  memoria            VARCHAR(60),
  ubicacion          VARCHAR(100),
  area               VARCHAR(100),
  estado             VARCHAR(10) NOT NULL DEFAULT 'ACTIVO' CHECK (estado IN ('ACTIVO', 'BAJA')),
  creado_en          TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizado_en     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX equipos_responsable ON equipos (responsable_cedula);
CREATE INDEX equipos_reparto ON equipos (reparto_id);
CREATE INDEX equipos_serial ON equipos (serial);
CREATE INDEX equipos_mac ON equipos (mac);

CREATE TABLE equipos_historial (
  id      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  codigo  VARCHAR(30) NOT NULL REFERENCES equipos (codigo),
  fecha   TIMESTAMPTZ NOT NULL DEFAULT now(),
  nota    TEXT NOT NULL,
  -- {"dato": {"antes": ..., "despues": ...}} de lo que cambio
  cambios JSONB,
  pc      VARCHAR(100)
);

CREATE INDEX ON equipos_historial (codigo);

-- Cada archivo cargado. Mientras aplicada_en es NULL, solo esta preparado (en revision).
CREATE TABLE cargas_inventario (
  id              INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  archivo         TEXT NOT NULL,
  reparto_id      INT NOT NULL REFERENCES repartos (id),
  administrador   TEXT NOT NULL,
  pc              TEXT,
  preparada_en    TIMESTAMPTZ NOT NULL DEFAULT now(),
  aplicada_en     TIMESTAMPTZ,
  filas_validas   INT NOT NULL,
  filas_con_error INT NOT NULL,
  nuevos          INT,
  actualizados    INT,
  sin_cambios     INT,
  sin_responsable INT
);

-- Tabla de paso: los equipos del archivo mientras se revisan
CREATE TABLE inventario_nuevo (
  carga_id           INT NOT NULL REFERENCES cargas_inventario (id) ON DELETE CASCADE,
  codigo             VARCHAR(30) NOT NULL,
  responsable_cedula VARCHAR(10),
  responsable_texto  VARCHAR(150),
  serial             VARCHAR(80),
  marca              VARCHAR(80),
  modelo             VARCHAR(120),
  nombre             VARCHAR(120),
  mac                VARCHAR(30),
  ip                 VARCHAR(45),
  sistema            VARCHAR(120),
  almacenamiento     VARCHAR(60),
  procesador         VARCHAR(120),
  memoria            VARCHAR(60),
  ubicacion          VARCHAR(100),
  area               VARCHAR(100),
  PRIMARY KEY (carga_id, codigo)
);

-- Los datos que trae el archivo y que se comparan con el equipo guardado
CREATE FUNCTION datos_equipo(e inventario_nuevo) RETURNS JSONB
LANGUAGE sql IMMUTABLE
AS $$
  SELECT jsonb_build_object('serial', e.serial, 'marca', e.marca, 'modelo', e.modelo,
    'nombre', e.nombre, 'mac', e.mac, 'ip', e.ip, 'sistema', e.sistema,
    'almacenamiento', e.almacenamiento, 'procesador', e.procesador, 'memoria', e.memoria,
    'ubicacion', e.ubicacion, 'area', e.area, 'responsable_texto', e.responsable_texto)
$$;

CREATE FUNCTION datos_equipo(e equipos) RETURNS JSONB
LANGUAGE sql IMMUTABLE
AS $$
  SELECT jsonb_build_object('serial', e.serial, 'marca', e.marca, 'modelo', e.modelo,
    'nombre', e.nombre, 'mac', e.mac, 'ip', e.ip, 'sistema', e.sistema,
    'almacenamiento', e.almacenamiento, 'procesador', e.procesador, 'memoria', e.memoria,
    'ubicacion', e.ubicacion, 'area', e.area, 'responsable_texto', e.responsable_texto)
$$;

-- Lo que cambia entre dos juegos de datos: {"dato": {"antes": ..., "despues": ...}}
CREATE FUNCTION cambios_entre(p_antes JSONB, p_despues JSONB) RETURNS JSONB
LANGUAGE sql IMMUTABLE
AS $$
  SELECT jsonb_object_agg(d.key, jsonb_build_object('antes', p_antes -> d.key, 'despues', d.value))
  FROM jsonb_each(p_despues) d
  WHERE d.value IS DISTINCT FROM p_antes -> d.key
$$;

-- Carga las filas del archivo (ya revisadas por la app) en la tabla de paso. p_filas:
-- [{codigo, responsable_cedula, responsable_texto, serial, marca, modelo, nombre, mac, ip, sistema,
--   almacenamiento, procesador, memoria, ubicacion, area}, ...]. Devuelve el numero de la carga.
CREATE FUNCTION preparar_inventario(p_archivo TEXT, p_reparto INT, p_filas JSONB,
  p_errores INT, p_admin TEXT, p_pc TEXT) RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_carga INT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM repartos WHERE id = p_reparto) THEN
    RAISE EXCEPTION 'Elija el reparto de los equipos.';
  END IF;
  IF jsonb_array_length(coalesce(p_filas, '[]')) = 0 THEN
    RAISE EXCEPTION 'El archivo no tiene ningún equipo válido.';
  END IF;
  -- Las cargas que se prepararon y nunca se aplicaron ya no sirven
  DELETE FROM cargas_inventario WHERE aplicada_en IS NULL;

  INSERT INTO cargas_inventario (archivo, reparto_id, administrador, pc, filas_validas, filas_con_error)
  VALUES (btrim(p_archivo), p_reparto, btrim(p_admin), p_pc, jsonb_array_length(p_filas), p_errores)
  RETURNING id INTO v_carga;

  INSERT INTO inventario_nuevo
  SELECT v_carga, upper(regexp_replace(btrim(f.codigo), '\s+', ' ', 'g')),
         -- La cedula solo si es de alguien del escalafon
         (SELECT p.cedula FROM personal p WHERE p.cedula = btrim(f.responsable_cedula)),
         nullif(btrim(f.responsable_texto), ''), nullif(btrim(f.serial), ''),
         nullif(btrim(f.marca), ''), nullif(btrim(f.modelo), ''), nullif(btrim(f.nombre), ''),
         nullif(btrim(f.mac), ''), nullif(btrim(f.ip), ''), nullif(btrim(f.sistema), ''),
         nullif(btrim(f.almacenamiento), ''), nullif(btrim(f.procesador), ''),
         nullif(btrim(f.memoria), ''), nullif(btrim(f.ubicacion), ''), nullif(btrim(f.area), '')
  FROM jsonb_to_recordset(p_filas) AS f(codigo TEXT, responsable_cedula TEXT,
    responsable_texto TEXT, serial TEXT, marca TEXT, modelo TEXT, nombre TEXT, mac TEXT, ip TEXT,
    sistema TEXT, almacenamiento TEXT, procesador TEXT, memoria TEXT, ubicacion TEXT, area TEXT);
  RETURN v_carga;
END;
$$;

-- Que le pasa a cada equipo de la carga: NUEVO, ACTUALIZADO o SIN CAMBIOS, con el detalle
CREATE FUNCTION clasificar_inventario(p_carga INT)
RETURNS TABLE (codigo VARCHAR, accion TEXT, detalle TEXT, responsable_cedula VARCHAR,
               responsable_texto VARCHAR)
LANGUAGE sql STABLE
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
  SELECT n.codigo,
         CASE WHEN e.codigo IS NULL THEN 'NUEVO'
              WHEN e.reparto_id <> c.reparto_id
                OR datos_equipo(n) IS DISTINCT FROM datos_equipo(e)
                OR (n.responsable_cedula IS NOT NULL
                    AND n.responsable_cedula IS DISTINCT FROM e.responsable_cedula)
                OR e.estado = 'BAJA'
                THEN 'ACTUALIZADO'
              ELSE 'SIN CAMBIOS' END,
         CASE WHEN e.codigo IS NOT NULL THEN concat_ws('; ',
           CASE WHEN e.reparto_id <> c.reparto_id
                THEN 'pasa del reparto ' || (SELECT nombre FROM repartos WHERE id = e.reparto_id) END,
           CASE WHEN e.estado = 'BAJA' THEN 'estaba dado de baja' END,
           (SELECT string_agg(k, ', ' ORDER BY k)
            FROM jsonb_object_keys(cambios_entre(datos_equipo(e), datos_equipo(n))) k)) END,
         coalesce(n.responsable_cedula, e.responsable_cedula), n.responsable_texto
  FROM inventario_nuevo n
  JOIN cargas_inventario c ON c.id = n.carga_id
  LEFT JOIN equipos e ON e.codigo = n.codigo
  WHERE n.carga_id = p_carga
$$;

CREATE FUNCTION vista_previa_inventario(p_carga INT) RETURNS JSONB
LANGUAGE plpgsql STABLE
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_carga cargas_inventario%ROWTYPE;
BEGIN
  SELECT * INTO v_carga FROM cargas_inventario WHERE id = p_carga AND aplicada_en IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Esa carga no existe o ya se aplicó. Vuelva a elegir el archivo.';
  END IF;
  RETURN (
    SELECT jsonb_build_object(
      'carga', p_carga,
      'filasValidas', v_carga.filas_validas,
      'nuevos', count(*) FILTER (WHERE accion = 'NUEVO'),
      'actualizados', count(*) FILTER (WHERE accion = 'ACTUALIZADO'),
      'sinCambios', count(*) FILTER (WHERE accion = 'SIN CAMBIOS'),
      'sinResponsable', count(*) FILTER (WHERE responsable_cedula IS NULL),
      -- Equipos del reparto que ya estaban y no vienen en el archivo (no se tocan)
      'noAparecen', (SELECT count(*) FROM equipos e
                     WHERE e.reparto_id = v_carga.reparto_id AND e.estado = 'ACTIVO'
                       AND NOT EXISTS (SELECT 1 FROM inventario_nuevo n
                                       WHERE n.carga_id = p_carga AND n.codigo = e.codigo)))
    FROM clasificar_inventario(p_carga));
END;
$$;

-- Aplica la carga: crea los nuevos y actualiza los que cambiaron, en una sola transaccion. Si el
-- archivo no trae el responsable de un equipo que ya lo tenia (asignado a mano), se conserva.
CREATE FUNCTION aplicar_inventario(p_carga INT) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_resumen  JSONB := vista_previa_inventario(p_carga);
  v_carga    cargas_inventario%ROWTYPE;
  -- Que es nuevo y que cambia se decide antes de tocar nada
  v_nuevos   TEXT[] := ARRAY(SELECT codigo FROM clasificar_inventario(p_carga) WHERE accion = 'NUEVO');
  v_cambian  TEXT[] := ARRAY(SELECT codigo FROM clasificar_inventario(p_carga) WHERE accion = 'ACTUALIZADO');
BEGIN
  SELECT * INTO v_carga FROM cargas_inventario WHERE id = p_carga FOR UPDATE;

  -- Historial de lo que cambia, antes de cambiarlo
  INSERT INTO equipos_historial (codigo, nota, cambios, pc)
  SELECT e.codigo, 'Carga de inventario: ' || v_carga.archivo,
         coalesce(cambios_entre(datos_equipo(e), datos_equipo(n)), '{}'::JSONB)
           || CASE WHEN e.reparto_id <> v_carga.reparto_id
                   THEN jsonb_build_object('reparto', jsonb_build_object(
                          'antes', (SELECT nombre FROM repartos WHERE id = e.reparto_id),
                          'despues', (SELECT nombre FROM repartos WHERE id = v_carga.reparto_id)))
                   ELSE '{}'::JSONB END
           || CASE WHEN n.responsable_cedula IS NOT NULL
                    AND n.responsable_cedula IS DISTINCT FROM e.responsable_cedula
                   THEN jsonb_build_object('responsable_cedula', jsonb_build_object(
                          'antes', e.responsable_cedula, 'despues', n.responsable_cedula))
                   ELSE '{}'::JSONB END
           || CASE WHEN e.estado = 'BAJA'
                   THEN '{"estado": {"antes": "BAJA", "despues": "ACTIVO"}}'::JSONB
                   ELSE '{}'::JSONB END,
         v_carga.pc
  FROM inventario_nuevo n
  JOIN equipos e ON e.codigo = n.codigo
  WHERE n.carga_id = p_carga AND n.codigo = ANY (v_cambian);

  UPDATE equipos e
  SET reparto_id = v_carga.reparto_id,
      responsable_cedula = coalesce(n.responsable_cedula, e.responsable_cedula),
      responsable_texto = n.responsable_texto, serial = n.serial, marca = n.marca,
      modelo = n.modelo, nombre = n.nombre, mac = n.mac, ip = n.ip, sistema = n.sistema,
      almacenamiento = n.almacenamiento, procesador = n.procesador, memoria = n.memoria,
      ubicacion = n.ubicacion, area = n.area, estado = 'ACTIVO', actualizado_en = now()
  FROM inventario_nuevo n
  WHERE n.carga_id = p_carga AND e.codigo = n.codigo AND n.codigo = ANY (v_cambian);

  INSERT INTO equipos (codigo, reparto_id, responsable_cedula, responsable_texto, serial, marca,
                       modelo, nombre, mac, ip, sistema, almacenamiento, procesador, memoria,
                       ubicacion, area)
  SELECT n.codigo, v_carga.reparto_id, n.responsable_cedula, n.responsable_texto, n.serial,
         n.marca, n.modelo, n.nombre, n.mac, n.ip, n.sistema, n.almacenamiento, n.procesador,
         n.memoria, n.ubicacion, n.area
  FROM inventario_nuevo n
  WHERE n.carga_id = p_carga AND n.codigo = ANY (v_nuevos);

  INSERT INTO equipos_historial (codigo, nota, pc)
  SELECT unnest(v_nuevos), 'Alta por carga de inventario: ' || v_carga.archivo, v_carga.pc;

  UPDATE cargas_inventario
  SET aplicada_en = now(),
      nuevos = (v_resumen ->> 'nuevos')::INT,
      actualizados = (v_resumen ->> 'actualizados')::INT,
      sin_cambios = (v_resumen ->> 'sinCambios')::INT,
      sin_responsable = (v_resumen ->> 'sinResponsable')::INT
  WHERE id = p_carga;
  DELETE FROM inventario_nuevo WHERE carga_id = p_carga;
  RETURN v_resumen;
END;
$$;

CREATE FUNCTION descartar_inventario(p_carga INT) RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$ DELETE FROM cargas_inventario WHERE id = p_carga AND aplicada_en IS NULL $$;

-- Asigna (o cambia) el responsable de un equipo y lo anota en su historial
CREATE FUNCTION asignar_responsable(p_codigo TEXT, p_cedula TEXT, p_pc TEXT) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_antes TEXT;
  v_nombre TEXT;
BEGIN
  SELECT responsable_cedula INTO v_antes FROM equipos WHERE codigo = p_codigo FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe el equipo %.', p_codigo;
  END IF;
  SELECT g.nombre || ' ' || p.nombres INTO v_nombre
  FROM personal p JOIN grados g ON g.id = p.grado_id WHERE p.cedula = p_cedula;
  IF v_nombre IS NULL THEN
    RAISE EXCEPTION 'Esa cédula no consta en el escalafón.';
  END IF;
  IF v_antes IS NOT DISTINCT FROM p_cedula THEN
    RETURN;
  END IF;
  UPDATE equipos SET responsable_cedula = p_cedula, actualizado_en = now() WHERE codigo = p_codigo;
  INSERT INTO equipos_historial (codigo, nota, cambios, pc)
  VALUES (p_codigo, 'Responsable asignado: ' || v_nombre,
          jsonb_build_object('responsable_cedula',
            jsonb_build_object('antes', v_antes, 'despues', p_cedula)),
          p_pc);
END;
$$;

REVOKE ALL ON FUNCTION preparar_inventario(TEXT, INT, JSONB, INT, TEXT, TEXT),
  clasificar_inventario(INT), vista_previa_inventario(INT), aplicar_inventario(INT),
  descartar_inventario(INT), asignar_responsable(TEXT, TEXT, TEXT)
  FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('033_equipos');

COMMIT;
