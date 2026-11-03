-- Usuario limitado con el que se conecta la app (nunca con postgres).
-- Se corre después de cada migración (se puede repetir sin daño), como postgres:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -v clave='...' -f db/migraciones/usuario_app.sql
-- Si helpdesk_app ya existe, conserva su clave.

\set ON_ERROR_STOP 1

SELECT NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'helpdesk_app') AS crear_rol \gset
\if :crear_rol
CREATE ROLE helpdesk_app LOGIN PASSWORD :'clave';
\endif

BEGIN;

GRANT CONNECT ON DATABASE "HelpDesk" TO helpdesk_app;
GRANT USAGE ON SCHEMA public TO helpdesk_app;

-- Escalafón: solo lectura y sin columnas de más
GRANT SELECT (cedula, nombres, telefono, grado_id, reparto_id, directoria_id, seccion_id,
  subseccion_id, origen, vigente, no_vigente_desde, correo) ON personal TO helpdesk_app;
GRANT SELECT ON grados, repartos TO helpdesk_app;

-- Directorías, secciones (015) y subsecciones (020): solo lectura. Se agregan con
-- agregar_directoria(), agregar_seccion() y agregar_subseccion()
GRANT SELECT ON directorias, secciones, subsecciones TO helpdesk_app;

-- Catálogos: solo lectura (se editan como postgres; pantalla en la Fase 2)
GRANT SELECT ON configuracion, estados, transiciones, categorias, tecnicos TO helpdesk_app;

-- Tickets: leer y actualizar. Nunca borrar. Se crean solo con registrar_ticket()
-- (exige un número reservado), no con un INSERT directo (003).
GRANT SELECT, UPDATE ON tickets TO helpdesk_app;
REVOKE INSERT ON tickets FROM helpdesk_app;

-- Historial y reservas: solo lectura (los escribe la base)
GRANT SELECT ON ticket_historial, ticket_reservas TO helpdesk_app;

-- Imágenes de la app (007): solo lectura. Se cargan como postgres con db/imagenes/cargar_imagenes.mjs
GRANT SELECT ON imagenes TO helpdesk_app;

-- Cambios de grado, reparto y teléfono hechos en Altas (009): solo lectura. Los escribe
-- actualizar_personal(), la única forma de cambiar el escalafón desde la app.
GRANT SELECT ON personal_historial TO helpdesk_app;

GRANT EXECUTE ON FUNCTION archivar_vencidos(), dias_espera(),
  reservar_numero_ticket(TEXT),
  registrar_ticket(INT, TEXT, TEXT, TEXT, TEXT, BOOLEAN, TEXT, TEXT, TEXT, TEXT),
  agregar_tecnico(TEXT), actualizar_personal(TEXT, INT, INT, TEXT, TEXT, INT, INT, INT, INT),
  agregar_directoria(TEXT), agregar_seccion(INT, TEXT), agregar_subseccion(INT, TEXT),
  verificar_administrador(TEXT, TEXT), cambiar_clave(TEXT, TEXT, TEXT),
  recuperar_clave(TEXT, TEXT, TEXT),
  renombrar_directoria(INT, TEXT, TEXT, TEXT), renombrar_seccion(INT, TEXT, TEXT, TEXT),
  unir_directorias(INT, INT, TEXT, TEXT), unir_secciones(INT, INT, TEXT, TEXT),
  renombrar_subseccion(INT, TEXT, TEXT, TEXT), unir_subsecciones(INT, INT, TEXT, TEXT),
  preparar_escalafon(TEXT, JSONB, INT, TEXT, TEXT), clasificar_escalafon(INT),
  vista_previa_escalafon(INT), aplicar_escalafon(INT, BOOLEAN), descartar_escalafon(INT),
  registrar_ingreso(TEXT, TEXT, TEXT, TEXT), depurar_datos_vencidos(),
  guardar_correo(TEXT, TEXT, TEXT, INT),
  adjuntar_hoja_firmada(INT, TEXT, BYTEA, INT, TEXT, TEXT, TEXT, TEXT),
  marcar_aviso_enviado(INT, TEXT, TEXT, TEXT),
  dias_repuesto(), meses_archivado(), dias_atencion(), fin_espera_repuesto(TIMESTAMPTZ), fin_archivado(TIMESTAMPTZ)
  TO helpdesk_app;

-- Hojas de trabajo firmadas y avisos por correo (027): solo lectura. Se escriben con
-- adjuntar_hoja_firmada() y con el disparador tickets_notificar.
GRANT SELECT ON hojas_firmadas, notificaciones TO helpdesk_app;

-- Registro de ingresos (023): la app solo agrega con registrar_ingreso(); no lo lee ni lo borra.
REVOKE ALL ON ingresos FROM helpdesk_app;

-- Actualizar escalafón (021): las cargas y su detalle, solo lectura. La tabla de paso no la ve:
-- se llena con preparar_escalafon(), que la app solo deja usar al administrador.
GRANT SELECT ON cargas_escalafon, cargas_escalafon_detalle TO helpdesk_app;
REVOKE ALL ON escalafon_nuevo FROM helpdesk_app;

-- Correcciones de directorías y secciones (019): solo lectura. Las escriben las funciones de arriba,
-- que la app solo deja usar al administrador.
GRANT SELECT ON catalogo_historial TO helpdesk_app;

-- Administradores (017): la app no puede leer la tabla (ni las claves cifradas) ni crear
-- administradores; solo verifica usuario y clave con verificar_administrador()
REVOKE ALL ON administradores FROM helpdesk_app;

COMMIT;
