-- Migración 001: tablas de tickets según el diseño acordado (BITACORA.md, "Diseño acordado de tickets").
-- Requiere db/schema.sql (repartos, grados, personal). Ejecutar una sola vez, como postgres:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/001_tablas_iniciales.sql
-- Las reglas las hace cumplir la base: ninguna pantalla puede saltárselas.

BEGIN;

-- Scripts ya aplicados
CREATE TABLE migraciones (
  version     VARCHAR(100) PRIMARY KEY,
  aplicada_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Valores ajustables sin cambiar el programa
CREATE TABLE configuracion (
  clave       VARCHAR(50) PRIMARY KEY,
  valor       TEXT NOT NULL,
  descripcion TEXT
);

INSERT INTO configuracion (clave, valor, descripcion) VALUES
  ('dias_espera', '7', 'Días calendario en EN ESPERA antes de archivar el ticket'),
  ('servidor_id', gen_random_uuid()::text, 'Código único de este servidor (candado contra 2 servidores)');

-- Estados del ticket. Los finales ya no cambian.
CREATE TABLE estados (
  id     SMALLINT PRIMARY KEY,
  nombre VARCHAR(30) NOT NULL UNIQUE,
  final  BOOLEAN NOT NULL DEFAULT false
);

INSERT INTO estados (id, nombre, final) VALUES
  (1, 'PENDIENTE', false),
  (2, 'EN PROCESO', false),
  (3, 'EN ESPERA', false),
  (4, 'ARCHIVADO', false),
  (5, 'SOLUCIONADO', true),
  (6, 'ANULADO', true);

-- Pasos permitidos entre estados
CREATE TABLE transiciones (
  desde SMALLINT NOT NULL REFERENCES estados (id),
  hacia SMALLINT NOT NULL REFERENCES estados (id),
  PRIMARY KEY (desde, hacia)
);

INSERT INTO transiciones (desde, hacia) VALUES
  (1, 2),  -- tomar
  (1, 5),  -- arreglo rápido
  (1, 6),  -- dar de baja
  (2, 3),  -- falta repuesto
  (2, 5),  -- solucionar
  (2, 6),  -- dar de baja
  (3, 2),  -- llegó el repuesto antes del plazo
  (3, 4),  -- venció el plazo (automático)
  (4, 2);  -- reabrir

-- Categorías del problema (se editan en la base; pantalla en la Fase 2)
CREATE TABLE categorias (
  id     INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre VARCHAR(60) NOT NULL UNIQUE,
  activa BOOLEAN NOT NULL DEFAULT true
);

INSERT INTO categorias (nombre) VALUES
  ('Hardware'), ('Software'), ('Red/Internet'), ('Impresora'), ('Correo'), ('Otro');

-- Técnicos que atienden. La cédula queda lista para el login de la Fase 2.
CREATE TABLE tecnicos (
  id        INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cedula    VARCHAR(13) UNIQUE REFERENCES personal (cedula),
  nombres   VARCHAR(200) NOT NULL,
  activo    BOOLEAN NOT NULL DEFAULT true,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tickets. El id es el número que se muestra (001, 002...). Nunca se borran.
CREATE TABLE tickets (
  id                   INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cedula               VARCHAR(13) NOT NULL REFERENCES personal (cedula),
  telefono             VARCHAR(20) NOT NULL CHECK (telefono ~ '^(09[0-9]{8}|0[2-7][0-9]{7})$'),
  categoria_id         INT NOT NULL REFERENCES categorias (id),
  descripcion          TEXT NOT NULL CHECK (btrim(descripcion) <> ''),
  -- Equipo (opcional: no todo problema es de un equipo)
  equipo_tipo          VARCHAR(60),
  equipo_marca_modelo  VARCHAR(120),
  equipo_serie         VARCHAR(60),
  equipo_recibido_en   TIMESTAMPTZ,
  equipo_devuelto_en   TIMESTAMPTZ,
  -- Atención
  estado_id            SMALLINT NOT NULL DEFAULT 1 REFERENCES estados (id),
  tecnico_id           INT REFERENCES tecnicos (id),
  falla_encontrada     TEXT,
  solucion             TEXT,
  motivo_espera        TEXT,
  motivo_anulacion     TEXT,
  en_espera_desde      TIMESTAMPTZ,
  archivado_en         TIMESTAMPTZ,
  -- Registro
  pc_registro          VARCHAR(100) NOT NULL,
  creado_en            TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizado_en       TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT tecnico_obligatorio CHECK (estado_id NOT IN (2, 3, 4, 5) OR tecnico_id IS NOT NULL),
  CONSTRAINT espera_con_motivo CHECK (
    estado_id <> 3 OR (btrim(coalesce(motivo_espera, '')) <> '' AND en_espera_desde IS NOT NULL)),
  CONSTRAINT solucion_completa CHECK (
    estado_id <> 5 OR (btrim(coalesce(falla_encontrada, '')) <> '' AND btrim(coalesce(solucion, '')) <> '')),
  CONSTRAINT baja_con_motivo CHECK (estado_id <> 6 OR btrim(coalesce(motivo_anulacion, '')) <> ''),
  CONSTRAINT devolucion_de_equipo_recibido CHECK (
    equipo_devuelto_en IS NULL OR (equipo_recibido_en IS NOT NULL AND estado_id = 4))
);

CREATE INDEX ON tickets (estado_id);
CREATE INDEX ON tickets (cedula);
CREATE INDEX ON tickets (creado_en);
CREATE INDEX ON tickets (categoria_id);

-- Cada alta, cambio de estado o corrección. Lo llena la base; sirve de auditoría.
CREATE TABLE ticket_historial (
  id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ticket_id       INT NOT NULL REFERENCES tickets (id),
  fecha           TIMESTAMPTZ NOT NULL DEFAULT now(),
  estado_anterior SMALLINT REFERENCES estados (id),
  estado_nuevo    SMALLINT NOT NULL REFERENCES estados (id),
  tecnico_id      INT REFERENCES tecnicos (id),
  nota            TEXT,
  cambios         JSONB,
  pc              VARCHAR(100)
);

CREATE INDEX ON ticket_historial (ticket_id);

-- Días de espera configurados
CREATE FUNCTION dias_espera() RETURNS INT
LANGUAGE sql STABLE
SET search_path FROM CURRENT
AS $$ SELECT valor::int FROM configuracion WHERE clave = 'dias_espera' $$;

-- Antes de guardar: reglas de estados y fechas puestas por la base
CREATE FUNCTION tickets_antes() RETURNS trigger
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Todo ticket nace PENDIENTE, con fecha del servidor
    NEW.estado_id := 1;
    NEW.tecnico_id := NULL;
    NEW.falla_encontrada := NULL;
    NEW.solucion := NULL;
    NEW.motivo_espera := NULL;
    NEW.motivo_anulacion := NULL;
    NEW.en_espera_desde := NULL;
    NEW.archivado_en := NULL;
    NEW.equipo_devuelto_en := NULL;
    NEW.equipo_recibido_en := CASE WHEN NEW.equipo_recibido_en IS NOT NULL THEN now() END;
    NEW.creado_en := now();
    NEW.actualizado_en := now();
    RETURN NEW;
  END IF;

  -- Datos que no se corrigen nunca
  IF NEW.id <> OLD.id OR NEW.cedula <> OLD.cedula OR NEW.pc_registro <> OLD.pc_registro
     OR NEW.creado_en <> OLD.creado_en THEN
    RAISE EXCEPTION 'No se puede cambiar el número, la cédula, la PC ni la fecha de registro del ticket.';
  END IF;

  IF NEW.estado_id <> OLD.estado_id THEN
    IF NOT EXISTS (SELECT 1 FROM transiciones WHERE desde = OLD.estado_id AND hacia = NEW.estado_id) THEN
      RAISE EXCEPTION 'No se puede pasar de % a %.',
        (SELECT nombre FROM estados WHERE id = OLD.estado_id),
        (SELECT nombre FROM estados WHERE id = NEW.estado_id);
    END IF;

    IF NEW.estado_id = 3 THEN
      NEW.en_espera_desde := now();
    ELSIF NEW.estado_id = 4 THEN
      -- Solo se archiva al vencer el plazo; la fecha es la del vencimiento real
      IF OLD.en_espera_desde + make_interval(days => dias_espera()) > now() THEN
        RAISE EXCEPTION 'El ticket todavía no cumple % días en espera.', dias_espera();
      END IF;
      NEW.archivado_en := OLD.en_espera_desde + make_interval(days => dias_espera());
    ELSIF NEW.estado_id = 2 AND OLD.estado_id IN (3, 4) THEN
      -- Se retoma: si fue un reabrir, el equipo se vuelve a recibir
      NEW.en_espera_desde := NULL;
      IF OLD.estado_id = 4 THEN
        NEW.archivado_en := NULL;
        NEW.equipo_recibido_en := NULL;
        NEW.equipo_devuelto_en := NULL;
      END IF;
    END IF;
  ELSE
    IF (SELECT final FROM estados WHERE id = OLD.estado_id) THEN
      RAISE EXCEPTION 'El ticket ya está cerrado (%): no se puede modificar.',
        (SELECT nombre FROM estados WHERE id = OLD.estado_id);
    END IF;
    NEW.en_espera_desde := OLD.en_espera_desde;
    NEW.archivado_en := OLD.archivado_en;
  END IF;

  -- Las fechas del equipo las pone la base, nunca la PC
  IF OLD.equipo_recibido_en IS NULL AND NEW.equipo_recibido_en IS NOT NULL THEN
    NEW.equipo_recibido_en := now();
  ELSIF OLD.equipo_recibido_en IS NOT NULL AND NEW.equipo_recibido_en IS NOT NULL THEN
    NEW.equipo_recibido_en := OLD.equipo_recibido_en;
  END IF;
  IF OLD.equipo_devuelto_en IS NULL AND NEW.equipo_devuelto_en IS NOT NULL THEN
    NEW.equipo_devuelto_en := now();
  ELSIF OLD.equipo_devuelto_en IS NOT NULL AND NEW.equipo_devuelto_en IS NOT NULL THEN
    NEW.equipo_devuelto_en := OLD.equipo_devuelto_en;
  END IF;

  NEW.actualizado_en := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER tickets_antes
  BEFORE INSERT OR UPDATE ON tickets
  FOR EACH ROW EXECUTE FUNCTION tickets_antes();

-- Después de guardar: historial, teléfono en el escalafón y aviso en tiempo real.
-- SECURITY DEFINER: la app no puede escribir el historial ni el escalafón por su cuenta.
CREATE FUNCTION tickets_despues() RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  -- La app indica su PC con: SET LOCAL helpdesk.pc = '...'
  v_pc     TEXT := coalesce(nullif(current_setting('helpdesk.pc', true), ''), NEW.pc_registro);
  v_nota   TEXT;
  v_fecha  TIMESTAMPTZ := now();
  v_cambios JSONB;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO ticket_historial (ticket_id, estado_anterior, estado_nuevo, nota, pc)
    VALUES (NEW.id, NULL, NEW.estado_id, 'Alta del ticket', NEW.pc_registro);

    -- Si el escalafón no tiene un teléfono válido, se guarda el que dio la persona
    UPDATE personal SET telefono = NEW.telefono
    WHERE cedula = NEW.cedula
      AND (telefono IS NULL OR telefono !~ '^(09[0-9]{8}|0[2-7][0-9]{7})$');
  ELSIF NEW.estado_id <> OLD.estado_id THEN
    v_nota := CASE NEW.estado_id
      WHEN 2 THEN CASE WHEN OLD.estado_id = 4 THEN 'Reabierto' ELSE 'Tomado por el técnico' END
      WHEN 3 THEN NEW.motivo_espera
      WHEN 4 THEN 'Archivado automáticamente al vencer el plazo de espera'
      WHEN 5 THEN NEW.solucion
      WHEN 6 THEN NEW.motivo_anulacion
    END;
    IF NEW.estado_id = 4 THEN
      v_fecha := NEW.archivado_en;
    END IF;
    INSERT INTO ticket_historial (ticket_id, fecha, estado_anterior, estado_nuevo, tecnico_id, nota, pc)
    VALUES (NEW.id, v_fecha, OLD.estado_id, NEW.estado_id, NEW.tecnico_id, v_nota, v_pc);
  ELSE
    -- Corrección de datos (Modificación) o equipo recibido/devuelto: se guarda qué cambió
    SELECT jsonb_object_agg(n.key, jsonb_build_object('antes', o.value, 'despues', n.value))
    INTO v_cambios
    FROM jsonb_each(to_jsonb(NEW)) n
    JOIN jsonb_each(to_jsonb(OLD)) o USING (key)
    WHERE n.value IS DISTINCT FROM o.value AND n.key <> 'actualizado_en';
    IF v_cambios IS NOT NULL THEN
      INSERT INTO ticket_historial (ticket_id, estado_anterior, estado_nuevo, tecnico_id, nota, cambios, pc)
      VALUES (NEW.id, OLD.estado_id, NEW.estado_id, NEW.tecnico_id,
              CASE WHEN v_cambios ? 'equipo_devuelto_en' THEN 'Equipo devuelto' ELSE 'Corrección de datos' END,
              v_cambios, v_pc);
    END IF;
  END IF;

  PERFORM pg_notify('tickets_cambios',
    json_build_object('id', NEW.id, 'accion', TG_OP, 'estado_id', NEW.estado_id)::text);
  RETURN NEW;
END;
$$;

CREATE TRIGGER tickets_despues
  AFTER INSERT OR UPDATE ON tickets
  FOR EACH ROW EXECUTE FUNCTION tickets_despues();

-- Archiva los tickets cuyo plazo de espera venció. Se puede llamar muchas veces sin daño:
-- cada app la llama al abrirse y cada pocos minutos. Devuelve cuántos archivó.
CREATE FUNCTION archivar_vencidos() RETURNS INT
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
DECLARE
  v_total INT;
BEGIN
  UPDATE tickets SET estado_id = 4
  WHERE estado_id = 3
    AND en_espera_desde + make_interval(days => dias_espera()) <= now();
  GET DIAGNOSTICS v_total = ROW_COUNT;
  RETURN v_total;
END;
$$;

INSERT INTO migraciones (version) VALUES ('001_tablas_iniciales');

COMMIT;
