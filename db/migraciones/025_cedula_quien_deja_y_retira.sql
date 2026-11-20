-- Migracion 025: cedula de quien deja y de quien retira el equipo (pedido del ingeniero,
-- 2026-10-30). Asi queda claro quien es responsable del equipo: el dueno es el solicitante del
-- ticket, pero lo puede dejar o retirar otra persona (se lo prestaron, el dueno esta de comision).
-- - Junto al nombre (equipo_entregado_por de la 010 y equipo_retirado_por de la 013) se guarda la
--   cedula. Si la persona consta en el escalafon, la app pone su grado y nombre; si no consta (un
--   civil, alguien de otra unidad), se escriben su nombre y su cedula a mano.
-- - La base valida el digito verificador (cedula_valida de la 021) y no deja una cedula sin nombre.
-- - La cedula la exige la app; los tickets anteriores quedan sin cedula.
-- - Al retirar el equipo (solucionar o "Equipo devuelto") se anota quien lo retira.
-- Requiere 001 a 024. Ejecutar una sola vez, como postgres, y despues usuario_app.sql:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/025_cedula_quien_deja_y_retira.sql

BEGIN;

ALTER TABLE tickets
  ADD COLUMN equipo_entregado_cedula VARCHAR(10)
    CONSTRAINT equipo_entregado_cedula_valida
    CHECK (equipo_entregado_cedula IS NULL OR cedula_valida(equipo_entregado_cedula)),
  ADD COLUMN equipo_retirado_cedula VARCHAR(10)
    CONSTRAINT equipo_retirado_cedula_valida
    CHECK (equipo_retirado_cedula IS NULL OR cedula_valida(equipo_retirado_cedula)),
  ADD CONSTRAINT entregado_cedula_con_nombre
    CHECK (equipo_entregado_cedula IS NULL OR equipo_entregado_por IS NOT NULL),
  ADD CONSTRAINT retirado_cedula_con_nombre
    CHECK (equipo_retirado_cedula IS NULL OR equipo_retirado_por IS NOT NULL);

-- La cedula va con su nombre: si el nombre se borra (tickets_antes lo borra al registrar y cuando
-- la persona trae el equipo de nuevo) o cambia sin una cedula nueva, la cedula anterior se quita.
-- Corre despues de tickets_antes (los disparadores van en orden alfabetico).
CREATE FUNCTION tickets_cedulas_equipo() RETURNS trigger
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
BEGIN
  NEW.equipo_entregado_cedula := nullif(btrim(NEW.equipo_entregado_cedula), '');
  NEW.equipo_retirado_cedula := nullif(btrim(NEW.equipo_retirado_cedula), '');
  IF TG_OP = 'UPDATE' THEN
    IF NEW.equipo_entregado_por IS DISTINCT FROM OLD.equipo_entregado_por
       AND NEW.equipo_entregado_cedula IS NOT DISTINCT FROM OLD.equipo_entregado_cedula THEN
      NEW.equipo_entregado_cedula := NULL;
    END IF;
    IF NEW.equipo_retirado_por IS DISTINCT FROM OLD.equipo_retirado_por
       AND NEW.equipo_retirado_cedula IS NOT DISTINCT FROM OLD.equipo_retirado_cedula THEN
      NEW.equipo_retirado_cedula := NULL;
    END IF;
  END IF;
  IF NEW.equipo_entregado_por IS NULL THEN
    NEW.equipo_entregado_cedula := NULL;
  END IF;
  IF NEW.equipo_retirado_por IS NULL THEN
    NEW.equipo_retirado_cedula := NULL;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER tickets_cedulas_equipo
  BEFORE INSERT OR UPDATE ON tickets
  FOR EACH ROW EXECUTE FUNCTION tickets_cedulas_equipo();

-- Igual que en la 022, con la cedula de quien deja el equipo al final
DROP FUNCTION registrar_ticket(INT, TEXT, TEXT, TEXT, TEXT, BOOLEAN, TEXT, TEXT, TEXT);

CREATE FUNCTION registrar_ticket(
  p_numero INT, p_cedula TEXT, p_telefono TEXT, p_descripcion TEXT, p_pc TEXT,
  p_equipo_en_tics BOOLEAN DEFAULT false,
  p_entregado_por TEXT DEFAULT NULL,
  p_modelo TEXT DEFAULT NULL,
  p_equipo_codigo TEXT DEFAULT NULL,
  p_entregado_cedula TEXT DEFAULT NULL,
  OUT numero INT, OUT creado TIMESTAMPTZ)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path FROM CURRENT
AS $$
DECLARE
  v_codigo TEXT := nullif(upper(regexp_replace(btrim(p_equipo_codigo), '\s+', ' ', 'g')), '');
BEGIN
  IF p_equipo_en_tics AND nullif(btrim(p_entregado_por), '') IS NULL THEN
    RAISE EXCEPTION 'Escriba quién deja el equipo.';
  END IF;
  IF p_equipo_en_tics AND nullif(btrim(p_modelo), '') IS NULL THEN
    RAISE EXCEPTION 'Escriba el modelo del equipo.';
  END IF;
  IF length(v_codigo) > 30 THEN
    RAISE EXCEPTION 'El código del equipo tiene más de 30 caracteres.';
  END IF;

  UPDATE ticket_reservas SET usado = true WHERE ticket_reservas.numero = p_numero AND NOT usado;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El número de ticket % no está reservado o ya se usó.', p_numero;
  END IF;

  INSERT INTO tickets (id, cedula, telefono, descripcion, pc_registro, equipo_recibido_en,
                       equipo_entregado_por, equipo_marca_modelo, equipo_codigo,
                       equipo_entregado_cedula)
  OVERRIDING SYSTEM VALUE
  VALUES (p_numero, p_cedula, p_telefono, p_descripcion, p_pc,
          CASE WHEN p_equipo_en_tics THEN now() END,
          CASE WHEN p_equipo_en_tics THEN upper(btrim(p_entregado_por)) END,
          CASE WHEN p_equipo_en_tics THEN btrim(p_modelo) END,
          v_codigo,
          CASE WHEN p_equipo_en_tics THEN nullif(btrim(p_entregado_cedula), '') END)
  RETURNING id, creado_en INTO numero, creado;
END;
$$;

INSERT INTO migraciones (version) VALUES ('025_cedula_quien_deja_y_retira');

COMMIT;
