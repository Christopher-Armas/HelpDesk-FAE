-- Migración 024: lista inicial de directorías, secciones y subsecciones (pedido de Christopher,
-- 2026-10-30). Sale de la matriz de equipos del Comando General (matriz_principal_corregida.xlsx,
-- columnas DIRECCIÓN y la de áreas), limpiada a mano:
-- - Las formas distintas de la misma directoría se juntan en una (RRHH y RR HH; DEFENSA AEREA, AERA
--   y AREA; ADMINISTRACIÓN CENTRAL es DIRACE; ABASTOS es DIRABA).
-- - "DIRACE COMPRAS PUBLICAS" se toma como directoría DIRACE, sección COMPRAS, y lo de la columna de
--   áreas como subsección.
-- - No entran los puestos (APOYO, SUPERVISOR, JEFE, DIRECTOR...) ni los números sueltos.
-- - Abreviado como pide el dominio nombre_abreviado (015 y 016): MAYÚSCULAS, sin números, máximo 10.
-- Así en Altas se elige de la lista y no se escribe. Si falta alguna, se sigue pudiendo agregar ahí
-- mismo, y el administrador la renombra o la une en "Directorías y secciones" (019).
-- Se borran las de prueba que no usa nadie (BAMAS, DIRICE y la sección TICS de MANTO).
-- Requiere 001 a 023. Ejecutar una sola vez, como postgres (no cambia permisos):
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/024_catalogo_directorias.sql

BEGIN;

-- Pruebas que no usa nadie
DELETE FROM secciones s
USING directorias d
WHERE s.directoria_id = d.id AND d.nombre = 'MANTO' AND s.nombre = 'TICS'
  AND NOT EXISTS (SELECT 1 FROM personal p WHERE p.seccion_id = s.id)
  AND NOT EXISTS (SELECT 1 FROM subsecciones u WHERE u.seccion_id = s.id);
DELETE FROM directorias d
WHERE d.nombre IN ('BAMAS', 'DIRICE')
  AND NOT EXISTS (SELECT 1 FROM personal p WHERE p.directoria_id = d.id)
  AND NOT EXISTS (SELECT 1 FROM secciones s WHERE s.directoria_id = d.id);

-- directoría, sección (NULL si no tiene) y subsección (NULL si no tiene)
CREATE TEMP TABLE catalogo_inicial (directoria TEXT, seccion TEXT, subseccion TEXT) ON COMMIT DROP;
INSERT INTO catalogo_inicial VALUES
  ('DIRACE', 'FINANZAS', NULL), ('DIRACE', 'PERSONAL', NULL), ('DIRACE', 'TICS', NULL),
  ('DIRACE', 'INFRA', NULL), ('DIRACE', 'TRANSPORTE', NULL), ('DIRACE', 'SEGMILITAR', NULL),
  ('DIRACE', 'ABASTEC', NULL), ('DIRACE', 'GESTION', NULL),
  ('DIRACE', 'COMPRAS', 'PRECONTRAC'), ('DIRACE', 'COMPRAS', 'CONTRACT'),
  ('DIRACE', 'COMPRAS', 'SEGUIM'), ('DIRACE', 'COMPRAS', 'PLANIF'),
  ('DIRABA', NULL, NULL),
  ('SEGRAL', 'ARCHIVO', NULL),
  ('COMGRAL', NULL, NULL),
  ('ESTMAYOR', NULL, NULL),
  ('COMSOC', 'ESTRATEG', NULL), ('COMSOC', 'GESTION', NULL), ('COMSOC', 'PROTOCOLO', NULL),
  ('CONTRATOS', 'SEGUROS', NULL),
  ('DEFAEREA', NULL, NULL),
  ('DIPLAN', 'EVALUACION', NULL), ('DIPLAN', 'PLANIF', NULL), ('DIPLAN', 'SEGUIM', NULL),
  ('MANTO', 'ARMAMENTO', NULL), ('MANTO', 'EJECUCION', NULL), ('MANTO', 'SOPORTE', NULL),
  ('MANTO', 'SUPERV', NULL),
  ('DIRSIN', 'SALUDOCUP', NULL), ('DIRSIN', 'DESARROLLO', NULL),
  ('DIRSIS', 'SEGOPERAC', NULL), ('DIRSIS', 'INVESTIGAC', NULL), ('DIRSIS', 'AMBIENTAL', NULL),
  ('DIRTIC', 'DESARROLLO', NULL),
  ('FINANZAS', 'PRESUPUEST', NULL), ('FINANZAS', 'TESORERIA', NULL),
  ('FINANZAS', 'CONTABILID', NULL), ('FINANZAS', 'CONTBIENES', NULL),
  ('FINANZAS', 'GESTION', NULL), ('FINANZAS', 'EVALUACION', NULL),
  ('INFRA', 'FISCALIZAC', NULL), ('INFRA', 'CONTABILID', NULL),
  ('INSPEC', 'SEGUIM', NULL), ('INSPEC', 'ASUNINTERN', NULL), ('INSPEC', 'CONTROL', NULL),
  ('INTELIG', 'ALISTAM', NULL), ('INTELIG', 'CONTRAINT', NULL), ('INTELIG', 'PRODUCCION', NULL),
  ('JURIDICO', 'PATROCINIO', NULL), ('JURIDICO', 'ASESLEGAL', NULL),
  ('LOGISTICA', 'GESTION', NULL), ('LOGISTICA', 'UCP', NULL),
  ('LOGISTICA', 'COMPRAS', 'PLANIF'), ('LOGISTICA', 'COMPRAS', 'PRECONTRAC'),
  ('LOGISTICA', 'COMPRAS', 'SEGUIM'), ('LOGISTICA', 'COMPRAS', 'EVALUACION'),
  ('RELINTER', 'ASISTENCIA', NULL),
  ('RRHH', 'EMPLEO', NULL), ('RRHH', 'REGISTROS', NULL), ('RRHH', 'ARCHIVO', NULL),
  ('RRHH', 'GESTION', NULL), ('RRHH', 'USSO', NULL), ('RRHH', 'UATH', NULL),
  ('RRHH', 'EVALUACION', NULL), ('RRHH', 'DDHH', NULL),
  ('SANIDAD', 'GESTION', NULL), ('SANIDAD', 'ESTADISTIC', NULL), ('SANIDAD', 'CONTABILID', NULL),
  ('SANIDAD', 'MEDICINA', NULL);

-- Si ya existe (por ejemplo DIRACE o la sección TICS de DIRACE), se deja como está
INSERT INTO directorias (nombre)
SELECT DISTINCT directoria FROM catalogo_inicial
ON CONFLICT DO NOTHING;

INSERT INTO secciones (directoria_id, nombre)
SELECT DISTINCT d.id, c.seccion
FROM catalogo_inicial c JOIN directorias d ON d.nombre = c.directoria
WHERE c.seccion IS NOT NULL
ON CONFLICT DO NOTHING;

INSERT INTO subsecciones (seccion_id, nombre)
SELECT DISTINCT s.id, c.subseccion
FROM catalogo_inicial c
JOIN directorias d ON d.nombre = c.directoria
JOIN secciones s ON s.directoria_id = d.id AND s.nombre = c.seccion
WHERE c.subseccion IS NOT NULL
ON CONFLICT DO NOTHING;

INSERT INTO migraciones (version) VALUES ('024_catalogo_directorias');

COMMIT;
