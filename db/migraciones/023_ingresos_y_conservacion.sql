-- Migración 023: registro de ingresos a la app y tiempo de conservación de datos personales
-- (seguridad de prioridad media, 2026-10-28; BITACORA.md, "Seguridad: normas y criterios").
-- - ingresos: quién entró, quién falló la clave y quién salió, cuándo y desde qué PC
--   (ISO 27002, control 8.15: registros). Lo escribe registrar_ingreso(), nunca la app directo.
-- - depurar_datos_vencidos(): borra lo que ya no hace falta guardar (LOPDP: los datos personales se
--   guardan solo el tiempo necesario). Los plazos están en configuracion, para ajustarlos sin
--   programar:
--   - meses_registro_ingresos = 12: los ingresos más viejos se borran.
--   - meses_detalle_escalafon = 24: el detalle de cada carga del escalafón (nombres y cédulas de
--     quién entró, cambió o se eliminó) se borra; los conteos de la carga se quedan.
--   - Una carga preparada y nunca aplicada (copia completa del Excel) se borra al día siguiente.
--   Los tickets y sus historiales no se borran: son el registro del trabajo de TICs. Los no vigentes
--   se conservan mientras tengan tickets.
-- Requiere 001 a 022. Ejecutar una sola vez, como postgres, y después usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/023_ingresos_y_conservacion.sql

BEGIN;

CREATE TABLE ingresos (
  id      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  fecha   TIMESTAMPTZ NOT NULL DEFAULT now(),
  rol     VARCHAR(10) NOT NULL CHECK (rol IN ('tecnico', 'admin')),
  -- Técnico: su nombre. Administrador: el usuario que escribió (también si no existe)
  usuario VARCHAR(150) NOT NULL,
  evento  VARCHAR(10) NOT NULL CHECK (evento IN ('ENTRADA', 'FALLIDO', 'SALIDA')),
  pc      VARCHAR(100)
);

CREATE INDEX ingresos_fecha ON ingresos (fecha);

INSERT INTO configuracion (clave, valor, descripcion) VALUES
  ('meses_registro_ingresos', '12', 'Meses que se guarda el registro de ingresos a la app'),
  ('meses_detalle_escalafon', '24',
   'Meses que se guarda el detalle (nombres y cédulas) de cada actualización del escalafón');

CREATE FUNCTION registrar_ingreso(p_rol TEXT, p_usuario TEXT, p_evento TEXT, p_pc TEXT)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
  INSERT INTO ingresos (rol, usuario, evento, pc)
  VALUES (p_rol, left(coalesce(nullif(btrim(p_usuario), ''), '(vacío)'), 150), p_evento,
          left(p_pc, 100));
$$;

-- Borra lo vencido y dice cuánto borró. No hace daño si se llama varias veces: la app la llama al
-- abrirse y cada cierto tiempo, como archivar_vencidos().
CREATE FUNCTION depurar_datos_vencidos(
  OUT ingresos_borrados INT, OUT detalle_borrado INT, OUT cargas_sin_aplicar INT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_meses_ingresos INT := (SELECT valor::INT FROM configuracion
                           WHERE clave = 'meses_registro_ingresos');
  v_meses_detalle  INT := (SELECT valor::INT FROM configuracion
                           WHERE clave = 'meses_detalle_escalafon');
BEGIN
  DELETE FROM ingresos WHERE fecha < now() - make_interval(months => v_meses_ingresos);
  GET DIAGNOSTICS ingresos_borrados = ROW_COUNT;

  DELETE FROM cargas_escalafon_detalle d
  USING cargas_escalafon c
  WHERE c.id = d.carga_id AND c.aplicada_en < now() - make_interval(months => v_meses_detalle);
  GET DIAGNOSTICS detalle_borrado = ROW_COUNT;

  -- Con su tabla de paso (ON DELETE CASCADE)
  DELETE FROM cargas_escalafon
  WHERE aplicada_en IS NULL AND preparada_en < now() - interval '1 day';
  GET DIAGNOSTICS cargas_sin_aplicar = ROW_COUNT;
END;
$$;

REVOKE ALL ON FUNCTION registrar_ingreso(TEXT, TEXT, TEXT, TEXT), depurar_datos_vencidos()
  FROM PUBLIC;

INSERT INTO migraciones (version) VALUES ('023_ingresos_y_conservacion');

COMMIT;
