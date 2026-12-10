-- Usuario limitado con el que se conecta la app (nunca con postgres).
-- Se corre despues de cada migracion (se puede repetir sin dano), como postgres:
--   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -v clave='...' -f db/usuario_app.sql
-- Si helpdesk_app ya existe, conserva su clave.

\set ON_ERROR_STOP 1

SELECT NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'helpdesk_app') AS crear_rol \gset
\if :crear_rol
CREATE ROLE helpdesk_app LOGIN PASSWORD :'clave';
\endif

BEGIN;

GRANT CONNECT ON DATABASE "HelpDesk" TO helpdesk_app;
GRANT USAGE ON SCHEMA public TO helpdesk_app;

-- Escalafon: solo lectura y sin columnas de mas
GRANT SELECT (cedula, nombres, telefono, grado_id, reparto_id, directoria_id, seccion_id,
  subseccion_id, origen, vigente, no_vigente_desde, correo) ON personal TO helpdesk_app;
GRANT SELECT ON grados, repartos TO helpdesk_app;

-- Directorias, secciones (015) y subsecciones (020): solo lectura. Se agregan con
-- agregar_directoria(), agregar_seccion() y agregar_subseccion()
GRANT SELECT ON directorias, secciones, subsecciones TO helpdesk_app;

-- Catalogos: solo lectura (se editan como postgres; pantalla en la Fase 2)
GRANT SELECT ON configuracion, estados, transiciones, categorias TO helpdesk_app;

-- Tecnicos (032): solo las columnas que hacen falta, nunca la clave cifrada ni los intentos.
-- Se quita primero el permiso de toda la tabla que se daba antes.
REVOKE SELECT ON tecnicos FROM helpdesk_app;
GRANT SELECT (id, cedula, nombres, activo, creado_en) ON tecnicos TO helpdesk_app;

-- Tickets: leer y actualizar. Nunca borrar. Se crean solo con registrar_ticket()
-- (exige un numero reservado), no con un INSERT directo (003).
GRANT SELECT, UPDATE ON tickets TO helpdesk_app;
REVOKE INSERT ON tickets FROM helpdesk_app;

-- Historial y reservas: solo lectura (los escribe la base)
GRANT SELECT ON ticket_historial, ticket_reservas TO helpdesk_app;

-- Imagenes de la app (007): solo lectura. Se cargan como postgres con db/imagenes/cargar_imagenes.mjs
GRANT SELECT ON imagenes TO helpdesk_app;

-- Cambios de grado, reparto y telefono hechos en Altas (009): solo lectura. Los escribe
-- actualizar_personal(), la unica forma de cambiar el escalafon desde la app.
GRANT SELECT ON personal_historial TO helpdesk_app;

GRANT EXECUTE ON FUNCTION archivar_vencidos(), dias_espera(),
  reservar_numero_ticket(TEXT, INT), reservar_ticket_del_anio(TEXT, INT),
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
  equipos_que_quedan_libres(INT),
  registrar_ingreso(TEXT, TEXT, TEXT, TEXT), depurar_datos_vencidos(),
  dias_repuesto(), meses_archivado(), dias_atencion(), fin_espera_repuesto(TIMESTAMPTZ), fin_archivado(TIMESTAMPTZ),
  cerrar_anios_pendientes(), recibe_equipos(DATE), hoy_ecuador(),
  -- Control de claves (032). Las de la pantalla "Usuarios y claves" la app solo las deja usar al
  -- administrador.
  usuarios_administradores(), crear_administrador(TEXT, TEXT),
  restablecer_clave_administrador(INT), activar_administrador(INT, BOOLEAN, INT),
  desbloquear_administrador(INT), verificar_tecnico(INT, TEXT), crear_clave_tecnico(INT, TEXT),
  cambiar_clave_tecnico(INT, TEXT, TEXT), usuarios_tecnicos(), restablecer_clave_tecnico(INT),
  activar_tecnico(INT, BOOLEAN), desbloquear_tecnico(INT),
  -- Control de equipos (033). Las de cargar inventario la app solo las deja usar al administrador.
  preparar_inventario(TEXT, INT, JSONB, INT, TEXT, TEXT), clasificar_inventario(INT),
  vista_previa_inventario(INT), aplicar_inventario(INT, BOOLEAN), descartar_inventario(INT),
  -- Crear un reparto desde la carga del parque informatico (071), solo el administrador
  crear_reparto(TEXT),
  -- Desde la 035: el equipo por su numero y los formatos de archivo
  asignar_responsable(INT, TEXT, TEXT), guardar_formato_inventario(TEXT, JSONB),
  -- Registrar un equipo desde Altas (037): tambien los tecnicos
  registrar_equipo(TEXT, JSONB, TEXT),
  -- Panel de equipos (041): tecnicos y administradores. Dar de baja, la app solo lo deja al
  -- administrador.
  agregar_ubicacion(TEXT), ingresar_equipo(JSONB, JSONB, TEXT, TEXT, TEXT),
  mover_equipo(INT, TEXT, JSONB, TEXT, TEXT, TEXT),
  -- Corregir la ficha del equipo (042): tecnicos y administradores
  editar_equipo(INT, JSONB, TEXT, TEXT),
  -- El correo de la persona en Altas (045)
  guardar_correo(TEXT, TEXT, TEXT)
  TO helpdesk_app;

-- Control de equipos (033): solo lectura. Se escriben con las funciones de arriba.
GRANT SELECT ON equipos, equipos_historial, cargas_inventario, formatos_inventario TO helpdesk_app;
-- Panel de equipos (041): solo lectura; se escriben con las funciones de arriba
GRANT SELECT ON ubicaciones, equipos_movimientos TO helpdesk_app;
REVOKE ALL ON inventario_nuevo FROM helpdesk_app;

-- Cierre de ano (031): que anos estan cerrados, solo lectura. Los cierra cerrar_anios_pendientes(),
-- que llama archivar_vencidos().
GRANT SELECT ON cierres_anio TO helpdesk_app;

-- Registro de ingresos (023): la app solo agrega con registrar_ingreso(); no lo lee ni lo borra.
REVOKE ALL ON ingresos FROM helpdesk_app;

-- Actualizar escalafon (021): las cargas y su detalle, solo lectura. La tabla de paso no la ve:
-- se llena con preparar_escalafon(), que la app solo deja usar al administrador.
GRANT SELECT ON cargas_escalafon, cargas_escalafon_detalle TO helpdesk_app;
REVOKE ALL ON escalafon_nuevo FROM helpdesk_app;

-- Correcciones de directorias y secciones (019): solo lectura. Las escriben las funciones de arriba,
-- que la app solo deja usar al administrador.
GRANT SELECT ON catalogo_historial TO helpdesk_app;

-- Administradores (017): la app no puede leer la tabla (ni las claves cifradas) ni crear
-- administradores; solo verifica usuario y clave con verificar_administrador()
REVOKE ALL ON administradores FROM helpdesk_app;

-- Informes tecnicos (046): la app aparta el numero con emitir_informe_tecnico() y muestra el proximo
-- con proximo_informe_tecnico(); las tablas solo se leen.
GRANT EXECUTE ON FUNCTION emitir_informe_tecnico(SMALLINT, TEXT, TEXT, TEXT),
  proximo_informe_tecnico(SMALLINT) TO helpdesk_app;
GRANT SELECT ON numeracion_informes, informes_tecnicos TO helpdesk_app;

-- Actualizaciones del programa (047): todas las PCs leen las versiones y bajan las partes; publicar
-- solo con las funciones, que la app deja usar al administrador. La firma la revisa cada PC.
GRANT SELECT ON versiones_app, versiones_app_partes TO helpdesk_app;
GRANT EXECUTE ON FUNCTION iniciar_version(TEXT, BOOLEAN, TEXT, TEXT, TEXT, BIGINT, INT, TEXT),
  guardar_parte_version(INT, INT, BYTEA), terminar_version(INT) TO helpdesk_app;

-- Rotacion de la clave de firma (055): las PCs leen la cadena de claves; registrar una clave nueva
-- solo con la funcion, que la app deja usar al administrador. Cada PC revisa las firmas.
GRANT SELECT ON claves_firma TO helpdesk_app;
GRANT EXECUTE ON FUNCTION registrar_clave_firma(TEXT, TEXT, TEXT) TO helpdesk_app;

-- Presencia de clientes (048). Compatible con bases que todavia estan en la 047.
DO $$ BEGIN
  IF to_regprocedure('public.registrar_presencia(text,text,text,text,text)') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION registrar_presencia(TEXT, TEXT, TEXT, TEXT, TEXT), listar_conexiones() TO helpdesk_app;
  END IF;
END $$;

-- Control de las PCs (072): la tabla de bloqueos no se lee ni se escribe directo
DO $$ BEGIN
  IF to_regprocedure('public.listar_pcs()') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION listar_pcs(), orden_para_pc(TEXT, TEXT), conexion_bloqueada(TEXT, INET),
      bloquear_pc(TEXT, INT, TEXT, TEXT), permitir_pc(TEXT, INT), cerrar_sesion_pc(TEXT, INT, TEXT)
      TO helpdesk_app;
  END IF;
  IF to_regprocedure('public.eliminar_pc(text,integer)') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION eliminar_pc(TEXT, INT) TO helpdesk_app;
  END IF;
END $$;

DO $$ BEGIN
  IF to_regprocedure('habilitar_solicitante(text)') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION habilitar_solicitante(TEXT), listar_solicitantes(),
      verificar_solicitante(TEXT, TEXT), cambiar_clave_solicitante(INTEGER, TEXT, TEXT),
      estado_solicitante(INTEGER), activar_solicitante(INTEGER, BOOLEAN) TO helpdesk_app;
    REVOKE ALL ON usuarios_solicitantes FROM helpdesk_app;
  END IF;
END $$;

DO $$ BEGIN
  IF to_regprocedure('habilitar_solicitantes_nuevos(text[])') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION habilitar_solicitantes_nuevos(TEXT[]) TO helpdesk_app;
  END IF;
END $$;

DO $$ BEGIN
  IF to_regprocedure('completar_ubicacion_personal(text,integer,integer,integer,jsonb,text)') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION completar_ubicacion_personal(TEXT, INT, INT, INT, JSONB, TEXT),
      reemplazar_equipo(INT, INT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT, TEXT) TO helpdesk_app;
  END IF;
END $$;

-- Cedula del tecnico (056): la vincula el administrador desde Usuarios y claves
DO $$ BEGIN
  IF to_regprocedure('vincular_cedula_tecnico(integer,text)') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION vincular_cedula_tecnico(INT, TEXT) TO helpdesk_app;
  END IF;
END $$;

-- Administrador maestro (057): la app pregunta el tipo y solo deja al maestro manejar
-- administradores; cambiar el tipo lo vuelve a revisar la base
DO $$ BEGIN
  IF to_regprocedure('cambiar_tipo_administrador(integer,boolean,integer)') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION administrador_es_maestro(INT), administradores_maestros(),
      cambiar_tipo_administrador(INT, BOOLEAN, INT) TO helpdesk_app;
  END IF;
END $$;

-- Registro de actividad (058): la app agrega con registrar_actividad() y lee con ver_actividad()
-- (solo para el administrador maestro); no puede cambiar ni borrar filas
REVOKE ALL ON actividad FROM helpdesk_app;
DO $$ BEGIN
  IF to_regprocedure('registrar_actividad(text,text,text,text,text)') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION registrar_actividad(TEXT, TEXT, TEXT, TEXT, TEXT),
      ver_actividad(DATE, DATE, TEXT, INT) TO helpdesk_app;
  END IF;
END $$;
-- Con nombre, credencial e IP (066); las de arriba quedan para las PCs con la version anterior
DO $$ BEGIN
  IF to_regprocedure('ver_actividad_completa(date,date,text,text,integer)') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION
      registrar_actividad(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT),
      registrar_ingreso(TEXT, TEXT, TEXT, TEXT, TEXT),
      ver_actividad_completa(DATE, DATE, TEXT, TEXT, INT) TO helpdesk_app;
  END IF;
END $$;

-- Encerar el sistema (061): solo con estas funciones; la base exige un administrador maestro
DO $$ BEGIN
  IF to_regprocedure('encerar_sistema(integer)') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION estado_encerado(), encerar_sistema(INT), bloquear_encerado(INT)
      TO helpdesk_app;
  END IF;
  -- Desbloquear con la clave del maestro (062)
  IF to_regprocedure('desbloquear_encerado(integer)') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION desbloquear_encerado(INT) TO helpdesk_app;
  END IF;
END $$;

-- Firmas de la orden de trabajo (059): la app las guarda solo con esta funcion (administrador)
DO $$ BEGIN
  IF to_regprocedure('guardar_firma_orden(text,text)') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION guardar_firma_orden(TEXT, TEXT) TO helpdesk_app;
  END IF;
END $$;

-- Prioridad (067): registrar con prioridad y caso prioritario, y cambiar la de cada grado
-- (Administracion). La de 10 datos de arriba queda para las PCs con la version anterior.
DO $$ BEGIN
  IF to_regprocedure('cambiar_prioridad_grado(integer,smallint)') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION
      registrar_ticket(INT, TEXT, TEXT, TEXT, TEXT, BOOLEAN, TEXT, TEXT, TEXT, TEXT, SMALLINT, BOOLEAN),
      cambiar_prioridad_grado(INT, SMALLINT), nombre_prioridad(SMALLINT) TO helpdesk_app;
  END IF;
END $$;

-- Eliminar tecnicos dejando registro (070): solo con estas funciones; la base exige un maestro
DO $$ BEGIN
  IF to_regprocedure('eliminar_tecnico(integer,integer,text)') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION eliminar_tecnico(INT, INT, TEXT), tecnicos_eliminados() TO helpdesk_app;
  END IF;
END $$;

-- Deshacer una carga del parque informatico (074), solo el administrador
DO $$ BEGIN
  IF to_regprocedure('deshacer_carga(integer,text,text,text)') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION revisar_deshacer_carga(INT), deshacer_carga(INT, TEXT, TEXT, TEXT)
      TO helpdesk_app;
    REVOKE ALL ON cargas_inventario_detalle FROM helpdesk_app;
  END IF;
END $$;

-- Pases (075): tecnicos y administradores registran y entregan equipos; completar y anular, la app
-- solo lo deja al administrador
DO $$ BEGIN
  IF to_regprocedure('completar_pase(integer,text,text)') IS NOT NULL THEN
    GRANT SELECT ON pases TO helpdesk_app;
    GRANT EXECUTE ON FUNCTION registrar_pase(TEXT, INT, DATE, TEXT, TEXT, JSONB, TEXT, TEXT),
      entregar_equipos_pase(INT, JSONB, TEXT, TEXT), completar_pase(INT, TEXT, TEXT),
      anular_pase(INT, TEXT, TEXT) TO helpdesk_app;
  END IF;
END $$;

-- Reparto de trabajo de cada cuenta (076): leerlo, listarlo y cambiarlo (la base exige un maestro)
DO $$ BEGIN
  IF to_regprocedure('reparto_de_trabajo(text,integer)') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION reparto_de_trabajo(TEXT, INT), repartos_de_trabajo(),
      cambiar_reparto_trabajo(TEXT, INT, INT, INT) TO helpdesk_app;
  END IF;
END $$;


-- Quitar de la lista una cuenta del portal (077), solo el administrador
DO $$ BEGIN
  IF to_regprocedure('quitar_solicitante(integer,text)') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION quitar_solicitante(INT, TEXT) TO helpdesk_app;
  END IF;
END $$;

-- Eliminar un equipo del parque (078): solo con esta funcion; la base exige un maestro
DO $$ BEGIN
  IF to_regprocedure('eliminar_equipo(integer,text,integer)') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION eliminar_equipo(INT, TEXT, INT) TO helpdesk_app;
  END IF;
END $$;

-- Lo escrito sobre la hoja de trabajo (079): leerlo y guardarlo con su funcion
DO $$ BEGIN
  IF to_regclass('hoja_orden_datos') IS NOT NULL THEN
    GRANT SELECT ON hoja_orden_datos TO helpdesk_app;
    GRANT EXECUTE ON FUNCTION guardar_hoja_orden(INT, JSONB, TEXT) TO helpdesk_app;
  END IF;
END $$;

-- Firma del informe tecnico (080): la guarda el administrador en Pies de firma
DO $$ BEGIN
  IF to_regprocedure('guardar_firma_informe(text,text)') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION guardar_firma_informe(TEXT, TEXT) TO helpdesk_app;
  END IF;
END $$;

-- Registro de informes (083): a quien iba, quien firmo, los equipos y quien lo genero
DO $$ BEGIN
  IF to_regprocedure('emitir_informe_tecnico(smallint,text,text,text,text,text,text,text)') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION emitir_informe_tecnico(SMALLINT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT)
      TO helpdesk_app;
  END IF;
END $$;

-- Siglas del informe tecnico y numeracion por siglas (084)
DO $$ BEGIN
  IF to_regprocedure('emitir_informe_siglas(text,smallint,text,text,text,text,text,text,integer)') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION guardar_siglas_informe(INT, TEXT),
      proximo_informe_siglas(TEXT, SMALLINT),
      emitir_informe_siglas(TEXT, SMALLINT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INT) TO helpdesk_app;
  END IF;
END $$;

-- La app lee hasta que migracion tiene la base, para avisar si va atrasada (2026-12-10)
GRANT SELECT ON migraciones TO helpdesk_app;

-- Carga inteligente del parque (085): directorias por reparto y responsables por confirmar. La app
-- solo las deja usar al administrador.
DO $$ BEGIN
  IF to_regprocedure('revisar_carga_inventario(integer)') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION agregar_directoria_reparto(INT, TEXT), revisar_carga_inventario(INT),
      elegir_responsable_inventario(INT, INT, TEXT), aplicar_inventario(INT, BOOLEAN, JSONB)
      TO helpdesk_app;
  END IF;
END $$;

COMMIT;
