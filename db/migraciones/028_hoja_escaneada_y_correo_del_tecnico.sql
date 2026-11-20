-- Migracion 028: hoja firmada a mano (escaneada) y correo enviado por el tecnico (pedido de
-- Christopher, 2026-11-02). Para que el HelpDesk funcione aunque la FAE no entregue una cuenta de
-- correo para la app:
-- 1. La hoja de trabajo puede volver firmada con FirmaEC (ELECTRONICA, un PDF con al menos una
--    firma) o firmada a mano en papel y escaneada (MANUSCRITA: PDF, JPG o PNG, sin firma
--    electronica). Sirve para quien no tiene correo o no tiene FirmaEC: firma al retirar el equipo.
-- 2. "Preparar correo": el tecnico envia la hoja desde su propio correo institucional y marca el
--    aviso como enviado. Queda quien lo envio (enviado_por).
-- Requiere 001 a 027. Ejecutar una sola vez, como postgres, y despues usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/028_hoja_escaneada_y_correo_del_tecnico.sql

BEGIN;

-- 1. Hoja firmada: electronica o a mano. Bytes del comienzo: %PDF- (25 50 44 46 2D),
--    JPG (FF D8 FF) y PNG (89 50 4E 47)
ALTER TABLE hojas_firmadas
  ADD COLUMN tipo VARCHAR(12) NOT NULL DEFAULT 'ELECTRONICA'
    CHECK (tipo IN ('ELECTRONICA', 'MANUSCRITA')),
  ADD COLUMN formato VARCHAR(4) NOT NULL DEFAULT 'pdf' CHECK (formato IN ('pdf', 'jpg', 'png'));
ALTER TABLE hojas_firmadas DROP CONSTRAINT hoja_con_firma;
ALTER TABLE hojas_firmadas DROP CONSTRAINT hoja_es_pdf;
ALTER TABLE hojas_firmadas
  ADD CONSTRAINT hoja_con_firma CHECK (tipo = 'MANUSCRITA' OR firmas >= 1),
  ADD CONSTRAINT hoja_firmas_no_negativas CHECK (firmas >= 0),
  ADD CONSTRAINT hoja_electronica_en_pdf CHECK (tipo = 'MANUSCRITA' OR formato = 'pdf'),
  ADD CONSTRAINT hoja_formato_real CHECK (
    (formato = 'pdf' AND substring(archivo FROM 1 FOR 5) = '\x255044462d'::BYTEA)
    OR (formato = 'jpg' AND substring(archivo FROM 1 FOR 3) = '\xffd8ff'::BYTEA)
    OR (formato = 'png' AND substring(archivo FROM 1 FOR 4) = '\x89504e47'::BYTEA));

DROP FUNCTION adjuntar_hoja_firmada(INT, TEXT, BYTEA, INT, TEXT, TEXT);

-- Adjunta (o reemplaza) la hoja firmada de un ticket cerrado y lo anota en su historial
CREATE FUNCTION adjuntar_hoja_firmada(p_ticket INT, p_nombre TEXT, p_archivo BYTEA, p_firmas INT,
                                      p_subido_por TEXT, p_pc TEXT,
                                      p_tipo TEXT DEFAULT 'ELECTRONICA',
                                      p_formato TEXT DEFAULT 'pdf')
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
  INSERT INTO hojas_firmadas (ticket_id, archivo, nombre, firmas, subido_por, pc, tipo, formato)
  VALUES (p_ticket, p_archivo, btrim(p_nombre), p_firmas, btrim(p_subido_por), p_pc, p_tipo,
          p_formato)
  ON CONFLICT (ticket_id) DO UPDATE
    SET archivo = EXCLUDED.archivo, nombre = EXCLUDED.nombre, firmas = EXCLUDED.firmas,
        subido_en = now(), subido_por = EXCLUDED.subido_por, pc = EXCLUDED.pc,
        tipo = EXCLUDED.tipo, formato = EXCLUDED.formato;
  INSERT INTO ticket_historial (ticket_id, estado_anterior, estado_nuevo, nota, pc)
  VALUES (p_ticket, v_estado, v_estado,
          CASE WHEN v_habia THEN 'Hoja firmada reemplazada' ELSE 'Hoja firmada adjuntada' END
            || CASE WHEN p_tipo = 'MANUSCRITA' THEN ' (firmada a mano, escaneada)'
                    ELSE ' (firma electrónica)' END
            || ' por ' || btrim(p_subido_por),
          p_pc);
END
$$;

-- 2. Aviso enviado por el tecnico desde su propio correo
ALTER TABLE notificaciones ADD COLUMN enviado_por VARCHAR(150);

-- Marca como ENVIADO el ultimo aviso de ese motivo del ticket (lo mando el tecnico con
-- "Preparar correo"). Si no habia, lo crea ya enviado.
CREATE FUNCTION marcar_aviso_enviado(p_ticket INT, p_motivo TEXT, p_para TEXT, p_por TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_id BIGINT;
BEGIN
  SELECT id INTO v_id FROM notificaciones
  WHERE ticket_id = p_ticket AND motivo = p_motivo AND estado IN ('PENDIENTE', 'SIN_CORREO', 'ERROR')
  ORDER BY id DESC LIMIT 1;
  IF v_id IS NULL THEN
    INSERT INTO notificaciones (ticket_id, motivo, para, estado, enviado_en, enviado_por)
    VALUES (p_ticket, p_motivo, lower(btrim(p_para)), 'ENVIADO', now(), btrim(p_por));
  ELSE
    UPDATE notificaciones
    SET estado = 'ENVIADO', para = lower(btrim(p_para)), enviado_en = now(),
        enviado_por = btrim(p_por), error = NULL
    WHERE id = v_id;
  END IF;
END
$$;

REVOKE ALL ON FUNCTION adjuntar_hoja_firmada(INT, TEXT, BYTEA, INT, TEXT, TEXT, TEXT, TEXT)
  FROM PUBLIC;
REVOKE ALL ON FUNCTION marcar_aviso_enviado(INT, TEXT, TEXT, TEXT) FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('028_hoja_escaneada_y_correo_del_tecnico');

COMMIT;
