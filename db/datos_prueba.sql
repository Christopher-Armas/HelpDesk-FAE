-- Datos de prueba para desarrollo. Se puede repetir sin duplicar. Como postgres:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/datos_prueba.sql

-- Técnico de prueba para Atención de incidencias (los reales se cargan cuando TICs dé los nombres)
INSERT INTO tecnicos (nombres)
SELECT 'TÉCNICO DE PRUEBA'
WHERE NOT EXISTS (SELECT 1 FROM tecnicos WHERE nombres = 'TÉCNICO DE PRUEBA');
