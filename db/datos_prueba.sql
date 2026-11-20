-- Datos de prueba para desarrollo. Se puede repetir sin duplicar. Como postgres:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/datos_prueba.sql

-- Tecnico de prueba para Atencion de incidencias (los reales se cargan cuando TICs de los nombres)
INSERT INTO tecnicos (nombres)
SELECT 'TÉCNICO DE PRUEBA'
WHERE NOT EXISTS (SELECT 1 FROM tecnicos WHERE nombres = 'TÉCNICO DE PRUEBA');
