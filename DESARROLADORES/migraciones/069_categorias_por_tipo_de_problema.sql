-- 069 (2026-12-02, pedido de Christopher): categorias por tipo de problema, cada una con su alcance
-- para que el tecnico no dude cual elegir. Reemplazan a las de la 038 (Red, Soporte y Mantenimiento,
-- Electronica y Modems), que quedan inactivas: los tickets que ya las usan las conservan y los
-- reportes de antes no cambian. Electronica y el mantenimiento preventivo entran en Equipos de
-- Computo; los modems, en Red y Conectividad.
BEGIN;

ALTER TABLE categorias ADD COLUMN IF NOT EXISTS alcance character varying(200);

INSERT INTO categorias (nombre, alcance) VALUES
  ('Equipos de Cómputo', 'PC de escritorio, laptops, monitores, teclado, mouse y componentes internos; mantenimiento y reparación electrónica.'),
  ('Impresoras y Escáneres', 'Impresoras locales o en red, multifuncionales, atascos, tóner, drivers y escáner.'),
  ('Red y Conectividad', 'Internet, Wi-Fi, cableado estructurado, puntos de red, switches, routers y módems.'),
  ('Software y Sistemas', 'Sistema operativo, Office, aplicaciones internas, correo, antivirus, cuentas, contraseñas y permisos.'),
  ('Otros', 'Lo que no entra en las demás: teléfonos, proyectores, UPS o reguladores.')
ON CONFLICT (nombre) DO UPDATE SET activa = true, alcance = EXCLUDED.alcance;

UPDATE categorias SET activa = false
WHERE nombre NOT IN ('Equipos de Cómputo', 'Impresoras y Escáneres', 'Red y Conectividad',
                     'Software y Sistemas', 'Otros');

INSERT INTO migraciones (version) VALUES ('069_categorias_por_tipo_de_problema');

COMMIT;
