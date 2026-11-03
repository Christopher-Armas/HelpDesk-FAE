-- Migración 027: correo del usuario, hoja de trabajo firmada y avisos por correo en espera
-- (pedido de Christopher, 2026-11-02). El usuario se entera de su ticket por el correo
-- institucional y devuelve la hoja de trabajo firmada con FirmaEC. Esta migración deja lista la
-- parte que no depende del NOC; el envío de correos se conecta cuando haya cuenta y servidor.
-- 1. personal.correo: el correo de la persona. Lo escribe el técnico en Altas la primera vez (o
--    llega del Excel de Carbonio). Se cambia solo con guardar_correo(), que lo anota en
--    personal_historial.
-- 2. hojas_firmadas: el PDF firmado que devolvió el usuario, uno por ticket. Solo se adjunta a un
--    ticket SOLUCIONADO, o ARCHIVADO con el equipo ya devuelto. La base exige que sea un PDF, de
--    hasta 5 MB y con al menos una firma electrónica (la cuenta la app al leer el archivo).
--    Se guarda con adjuntar_hoja_firmada(), que lo anota en ticket_historial. "Hojas por firmar"
--    lista los tickets cerrados desde hojas_firmadas_desde (configuracion) que aún no la tienen.
-- 3. notificaciones: cada aviso que hay que mandar por correo queda anotado, aunque todavía no se
--    pueda enviar: ticket registrado, equipo por retirar (archivado con el equipo en TICs) y ticket
--    solucionado. Sin correo de la persona queda SIN_CORREO. Cuando haya servidor de correo, la
--    app envía los PENDIENTE y los marca ENVIADO o ERROR.
-- Requiere 001 a 026. Ejecutar una sola vez, como postgres, y después usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/027_correo_y_hojas_firmadas.sql

BEGIN;

-- 1. Correo de la persona: en minúsculas, sin espacios y con forma de correo
ALTER TABLE personal
  ADD COLUMN correo VARCHAR(150)
    CONSTRAINT correo_formato
    CHECK (correo IS NULL OR (correo = lower(btrim(correo))
                              AND correo ~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$'));

ALTER TABLE personal_historial DROP CONSTRAINT personal_historial_dato_check;
ALTER TABLE personal_historial ADD CONSTRAINT personal_historial_dato_check
  CHECK (dato IN ('grado', 'reparto', 'telefono', 'directoria', 'seccion', 'subseccion',
                  'correo'));

-- Guarda el correo de una persona (vacío lo quita) y anota el cambio. Devuelve si cambió.
CREATE FUNCTION guardar_correo(p_cedula TEXT, p_correo TEXT, p_pc TEXT, p_ticket INT DEFAULT NULL)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_antes TEXT;
  v_nuevo TEXT := nullif(lower(btrim(p_correo)), '');
BEGIN
  SELECT correo INTO v_antes FROM personal WHERE cedula = p_cedula FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe la persona con esa cédula.';
  END IF;
  IF v_nuevo IS NOT DISTINCT FROM v_antes THEN
    RETURN false;
  END IF;
  UPDATE personal SET correo = v_nuevo WHERE cedula = p_cedula;
  INSERT INTO personal_historial (cedula, dato, antes, despues, pc, ticket_id)
  VALUES (p_cedula, 'correo', v_antes, v_nuevo, p_pc, p_ticket);
  RETURN true;
END
$$;

-- 2. Hoja de trabajo firmada: una por ticket ('%PDF-' son los bytes 25 50 44 46 2D)
CREATE TABLE hojas_firmadas (
  ticket_id  INT PRIMARY KEY REFERENCES tickets (id),
  archivo    BYTEA NOT NULL
    CONSTRAINT hoja_tamano CHECK (octet_length(archivo) BETWEEN 100 AND 5242880)
    CONSTRAINT hoja_es_pdf CHECK (substring(archivo FROM 1 FOR 5) = '\x255044462d'::BYTEA),
  nombre     VARCHAR(200) NOT NULL,
  firmas     SMALLINT NOT NULL CONSTRAINT hoja_con_firma CHECK (firmas >= 1),
  subido_en  TIMESTAMPTZ NOT NULL DEFAULT now(),
  subido_por VARCHAR(150) NOT NULL,
  pc         VARCHAR(100)
);

INSERT INTO configuracion (clave, valor, descripcion) VALUES
  ('hojas_firmadas_desde', to_char(now(), 'YYYY-MM-DD'),
   'Hojas por firmar: tickets cerrados desde esta fecha que aún no tienen la hoja firmada (027)');

-- Adjunta (o reemplaza) la hoja firmada de un ticket cerrado y lo anota en su historial
CREATE FUNCTION adjuntar_hoja_firmada(p_ticket INT, p_nombre TEXT, p_archivo BYTEA, p_firmas INT,
                                      p_subido_por TEXT, p_pc TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_estado   SMALLINT;
  v_devuelto TIMESTAMPTZ;
  v_habia    BOOLEAN;
BEGIN
  SELECT estado_id, equipo_devuelto_en INTO v_estado, v_devuelto
  FROM tickets WHERE id = p_ticket FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe el ticket N.º %.', p_ticket;
  END IF;
  IF NOT (v_estado = 5 OR (v_estado = 4 AND v_devuelto IS NOT NULL)) THEN
    RAISE EXCEPTION 'La hoja firmada se adjunta cuando el ticket ya está solucionado o el equipo ya se devolvió.';
  END IF;
  v_habia := EXISTS (SELECT 1 FROM hojas_firmadas WHERE ticket_id = p_ticket);
  INSERT INTO hojas_firmadas (ticket_id, archivo, nombre, firmas, subido_por, pc)
  VALUES (p_ticket, p_archivo, btrim(p_nombre), p_firmas, btrim(p_subido_por), p_pc)
  ON CONFLICT (ticket_id) DO UPDATE
    SET archivo = EXCLUDED.archivo, nombre = EXCLUDED.nombre, firmas = EXCLUDED.firmas,
        subido_en = now(), subido_por = EXCLUDED.subido_por, pc = EXCLUDED.pc;
  INSERT INTO ticket_historial (ticket_id, estado_anterior, estado_nuevo, nota, pc)
  VALUES (p_ticket, v_estado, v_estado,
          CASE WHEN v_habia THEN 'Hoja firmada reemplazada' ELSE 'Hoja firmada adjuntada' END
            || ' por ' || btrim(p_subido_por),
          p_pc);
END
$$;

-- 3. Avisos por correo, anotados aunque todavía no se puedan enviar
CREATE TABLE notificaciones (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ticket_id  INT NOT NULL REFERENCES tickets (id),
  motivo     VARCHAR(20) NOT NULL
    CHECK (motivo IN ('REGISTRADO', 'RETIRAR_EQUIPO', 'SOLUCIONADO')),
  para       VARCHAR(150),
  estado     VARCHAR(12) NOT NULL DEFAULT 'PENDIENTE'
    CHECK (estado IN ('PENDIENTE', 'SIN_CORREO', 'ENVIADO', 'ERROR', 'OMITIDO')),
  creado_en  TIMESTAMPTZ NOT NULL DEFAULT now(),
  enviado_en TIMESTAMPTZ,
  error      TEXT,
  CONSTRAINT pendiente_con_correo CHECK (estado = 'SIN_CORREO' OR para IS NOT NULL)
);

CREATE INDEX ON notificaciones (ticket_id);
CREATE INDEX notificaciones_pendientes ON notificaciones (creado_en) WHERE estado = 'PENDIENTE';

-- Anota el aviso que corresponde al registrar el ticket o al cambiar de estado
CREATE FUNCTION tickets_notificar() RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_motivo TEXT;
  v_correo TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_motivo := 'REGISTRADO';
  ELSIF NEW.estado_id <> OLD.estado_id AND NEW.estado_id = 5 THEN
    v_motivo := 'SOLUCIONADO';
  ELSIF NEW.estado_id <> OLD.estado_id AND NEW.estado_id = 4 AND NEW.equipo_recibido_en IS NOT NULL
        AND NEW.equipo_devuelto_en IS NULL THEN
    v_motivo := 'RETIRAR_EQUIPO';
  ELSE
    RETURN NULL;
  END IF;
  SELECT correo INTO v_correo FROM personal WHERE cedula = NEW.cedula;
  INSERT INTO notificaciones (ticket_id, motivo, para, estado)
  VALUES (NEW.id, v_motivo, v_correo, CASE WHEN v_correo IS NULL THEN 'SIN_CORREO' ELSE 'PENDIENTE' END);
  RETURN NULL;
END
$$;

CREATE TRIGGER tickets_notificar
  AFTER INSERT OR UPDATE OF estado_id ON tickets
  FOR EACH ROW EXECUTE FUNCTION tickets_notificar();

REVOKE ALL ON FUNCTION guardar_correo(TEXT, TEXT, TEXT, INT) FROM PUBLIC;
REVOKE ALL ON FUNCTION adjuntar_hoja_firmada(INT, TEXT, BYTEA, INT, TEXT, TEXT) FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('027_correo_y_hojas_firmadas');

COMMIT;
