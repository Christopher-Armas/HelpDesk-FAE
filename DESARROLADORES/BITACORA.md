# Bitácora - Proyecto HelpDesk TI

Registro de avances del proyecto. **Leer al empezar, actualizar al terminar cada sesión.**
Las entradas nuevas van arriba en el Historial (la más reciente primero).

---

## Estado actual (resumen rápido)

- **Semana de pulido (2026-11-30 al 2026-12-04):** el sistema se presento y gusto; dieron esta semana para pulir diseno y uso antes de la entrega definitiva. Plan en `CRONOGRAMA.md`.

- **Puesta al dia pendiente (2026-11-23):** la laptop de Rosa debe seguir `DESARROLADORES/ACTUALIZAR_PC.md` antes de trabajar. Hecha en: casa y oficina (2026-11-24).

- **Base de casa limpia (2026-11-25):** 0 tickets, 0 tecnicos y 0 informes tecnicos; el proximo ticket es el 001/2026. Para la entrega falta lo mismo en la base de la oficina.
- **Al cierre del 2026-11-25 (Laptop de Rosa):** trabajo de Rosa en la rama **`rosa-hoja-trabajo-2026-11-25`** (pedido de Rosa: subir a su rama, no a `main`). **Christopher: revisarla y unirla a `main`.** Sale del `main` del 2026-11-25 (`433a6ed` y los 3 commits de Christopher de ese dia); no trae migraciones nuevas. Lo del dia, con detalle en el Historial:
  - **Puesta al dia del 2026-11-23** en la laptop (`ACTUALIZAR_PC.md`): base en la 055 e imagenes cargadas.
  - **Hoja de trabajo (`src/main/ordenTrabajo.ts`):** la categoria sale en la seccion 5; las 4 firmas con nombre y "C.I.:" (las cedulas se validan como en Altas). Lo que la base no tiene (prioridad, oficina, correos, cedula del tecnico, tipo, serie, RAM, disco, sistema, detalles, hallazgo vacio, repuestos, estado final) se llena **sobre la hoja solo para imprimir**, sin guardarse.
  - **Consulta:** la orden abierta se ve como la hoja; los nombres del supervisor y del jefe (y lo que falte del tecnico) se escriben en sus firmas; "Imprimir orden" guarda el PDF.
  - **Modificacion:** la orden se ve como la hoja; la **categoria** y el **trabajo realizado** se corrigen en la seccion 5 de la misma hoja; "Equipo en TICs" es un boton que abre una ventanita; un solo "Guardar cambios" y **"Imprimir orden"** (despues de guardar).
  - Codigo nuevo: `components/VistaOrdenes.tsx` (la hoja dentro de la app, en shadow DOM), `utils/firmas.ts`, canal `reportes:vista-ordenes`; `FirmasOrden` con cedulas y `porTicket`. Typecheck y lint sin errores, `npm test` 128 de 128.
  - **Pendiente:** cargar la cedula de cada tecnico en la base (hoy los 2 la tienen vacia); el correo de git de la laptop es el de la ESPE (los commits se hacen con el de la tabla).
- **Puesta al dia pendiente (2026-11-23):** la laptop de Rosa y la PC de la oficina deben seguir `DESARROLADORES/ACTUALIZAR_PC.md` antes de trabajar. La version de `origin/main` es la buena. Hecha en: casa.

- **Conexion sin menu preparada en 1.0.5 (2026-11-20, casa):** nueva PC busca anuncios UDP del servidor, valida HTTPS con CA publica incluida y pide solo la cuenta de usuario/tecnico/admin. Tras autenticar prepara la conexion limitada con DPAPI y entra sin reiniciar ni repetir clave. Asistente de tipoPC/IP/clave queda solo para TICs con `--preparar-servidor`. Administrador activa el servicio una vez desde Conexiones; depende de HelpDesk abierto en el equipo principal. Servicio aun NO activado y flujo entre PCs NO verificado; consulta de autorizacion de pruebas aisladas pendiente. No cambiar firewall/Windows ni base real sin permiso. El instalador actual usa CA de casa y requiere perfil del servidor de oficina antes de desplegar alli.

- **Facilidad para el personal y conexion automatica (2026-11-20, casa):** version de trabajo 1.0.3, login en Usuario por defecto y preparacion separada para TICs. Se refuerza recuperacion con identidad del servidor existente, TLS conservado, recorridos limitados, pausas progresivas y diagnostico en registros. El requisito aclarado de EXE de abrir y usar en una PC nueva NO esta completado: falta aprovisionamiento central de la conexion, hoy TICs prepara cada perfil. No incrustar credenciales ni confundir ocultar preguntas con resolver esa preparacion. No se modifico Windows ni el servidor de oficina.

- **Instalador 1.0.2 y kit de instalacion preparados (2026-11-20, casa):** instalador NSIS para Windows x64 en `dist/helpdesk-ti-1.0.2-setup.exe`. Kit con ejecutable, herramientas del servidor y guia en `dist/HelpDesk-1.0.2-Windows-x64-2026-11-20T21-32-08-600Z.zip`; no contiene respaldos ni credenciales. Arquitectura actual: clientes Electron conectados por LAN a PostgreSQL central, sin API intermedia. Windows Server de destino pendiente de confirmar y piloto pendiente; instalador no ejecutado ni firmado con Authenticode. Procedimiento en `INSTALACION.md`.

- **Imagenes en PostgreSQL activadas (2026-11-20, casa):** Christopher autorizo respaldo, ensayo en copia y carga real. Las 15 imagenes institucionales ya estan en la base local, verificadas por tamano/SHA256 y con el rol de la aplicacion. Hojas, actas, reportes, menu e ilustraciones del informe tecnico las leen desde alli. Las otras 37 tablas y sus secuencias quedaron intactas. Respaldo actualizado en `D:\Respaldos_HelpDesk\imagenes_2026-11-20`. En otras PCs cargar el lote o restaurar una base que ya lo incluya antes de usar esta version del cliente.

- **Organizacion para entrega (2026-11-20, casa):** bitacora, cronograma, instrucciones, auditorias, prototipos y evidencias estan en `DESARROLADORES/`. La carpeta es interna y se puede retirar de la entrega. `node DESARROLADORES/preparar_entrega.mjs` genera una copia nueva del codigo fuente en `dist/entrega-fuente-*`, sin historial Git, configuracion privada ni material interno.

- **Composición del parque informático (2026-11-20, casa):** Panel de equipos muestra familia de CPU, generación Intel Core estimada, RAM, tipo/capacidad de almacenamiento y sistema operativo. Pulsar un grupo abre una ventana con sus equipos, componentes originales, ubicación, Ver ficha y descarga de ese grupo en Excel para administrador. Tabla de 50 equipos por página desde la base; estadísticas recorren lotes de 500 y cuentan toda la consulta, sin el límite de 3.000 del listado anterior. Datos faltantes y contradictorios se distinguen sin modificar las fichas.

- **Rastreo y reemplazos activados el 2026-11-20 (casa):** base local en 051 tras respaldo verificado, restauración en copia y 38 comprobaciones satisfactorias de las funciones y canales reales. Panel de equipos > Rastreo y cambio de PC permite localizar, revisar propuestas y reemplazar equipos disponibles con dos movimientos atómicos. Completar ubicaciones requiere selección y confirmación del administrador; no se completaron personas automáticamente. Evidencias y respaldo en `D:\Respaldos_HelpDesk\rastreo_2026-11-20`.

- **Habilitación por grupos activada el 2026-11-20:** base local HelpDesk en 050 con respaldo y ensayo en copia verificados. Opciones por reparto (predeterminada), directoría (incluye sin directoría), individual y todo el personal vigente; lista previa, casillas y confirmación; lotes de 25 con progreso y detención. Progreso y resultado en el pie fijo del diálogo. El usuario ya habilitó desde el panel las 705 cuentas de COMG. COMGRAL como directoría no tiene personas asignadas. Evidencias en `D:\Respaldos_HelpDesk\grupos_2026-11-20`.

- **Acceso de usuarios activado el 2026-11-20:** incorporado en 049 y ampliado con grupos en 050, después de respaldo verificado y ensayo en copia. Tercer rol limitado a generar órdenes propias. El admin habilita las cuentas; usuario y clave inicial iguales a la cédula, con cambio obligatorio antes de enviar órdenes. COMG ya tiene 705 cuentas creadas desde el panel por el usuario. Evidencias en `D:\Respaldos_HelpDesk\usuarios_2026-11-20` y `pruebas/hoja-trabajo-2026-11-20/permisos-usuarios.json`.

- **Conexiones activadas el 2026-11-20 (casa):** panel solo admin en Actualizar la base; HelpDesk local en 048, respaldo y copia de ensayo verificados. Presencia real de esta PC confirmada. Las PCs de oficina requieren la nueva version para aparecer. Evidencias en D:\Respaldos_HelpDesk\conexiones_2026-11-20.

- **Auditoría del 2026-11-20 (PC de casa):** informe en `AUDITORIA_2026-11-20.md`. Pasaron 127 pruebas de código y 133 de migraciones sobre una base aislada con datos ficticios, TypeScript y compilación. Sin cambios de código durante la auditoría. Pendientes confirmados: exigir sesión en acciones de tickets, conservar TLS en configuración y búsqueda del servidor, revisar dependencias vulnerables, manejar errores del stream de actualización y corregir una regresión del ocultamiento de correos en registros. Evidencias en `pruebas/auditoria-2026-11-20/`. La base real no se consultó ni modificó.

- **Al cierre del 2026-11-19 (Laptop de Rosa):** todo en `main`. Base de la laptop (`HelpDesk_prueba_respaldo`): 001 a 046, con los 316 equipos de la oficina. Lo del 18 y 19, con detalle en el Historial:
  - **Número automático del informe técnico** (migración 046): el técnico escribe el código (FA-JI-H); el año, el número de 4 cifras (desde 0001 cada año, solo de los informes técnicos) y "-O" los pone la app. El número se aparta al guardar el PDF.
  - **El informe se llena sobre la hoja:** la pantalla es la misma hoja A4 del PDF, con los espacios para escribir en celeste.
  - **Una sola viñeta por párrafo** en el antecedente y párrafos sin cortes raros al pegar texto.
  - **En la oficina y en casa:** aplicar la 046 con `PGCLIENTENCODING=UTF8` y después `usuario_app.sql` (sin la 046 no se puede descargar el informe técnico).
  - **Pendiente de Rosa:** la revisión de nombres propuesta el 2026-11-12; probar "Guardar cambios" de Modificación.
- **Al cierre del 2026-11-17 (Laptop de Rosa):** todo en `main`. Base de la laptop (`HelpDesk_prueba_respaldo`): 001 a 044. Lo del 16 y 17, con detalle en el Historial:
  - **Informe técnico con el diseño del modelo de TICs, en PDF:** sello propio de los informes técnicos (`resources/logo_informe_tecnico.png`), FUERZA AÉREA 19, DIRECCIÓN DE LA ADMINISTRACIÓN CENTRAL 14, resto del encabezado 12, cuerpo 11, tabla 10 (Times New Roman), interlineado sencillo, márgenes de Word (2,5 cm arriba y abajo, 3 cm a los lados), "1 de 2" en Arial 11 y títulos que no quedan solos al final de la hoja.
  - **Formulario:** todos los campos obligatorios y sin textos de ejemplo; la Tabla nro. 1 con la pieza de cada tipo o, en GENERAL, una pieza por fila. **8 tipos** (se agregó Memoria RAM) y GENERAL, en cuadros de 3 por fila.
  - **Base de la laptop con los 316 equipos de la oficina** desde el 2026-11-17 (restaurado el `respaldo-2026-11-16`).
  - **Pendiente de Rosa:** la revisión de nombres propuesta el 2026-11-12; probar "Guardar cambios" de Modificación.
- **Al cierre del 2026-11-16 (PC de la oficina):** todo subido a `main`. Base de la oficina de la 001 a la 043, con los **316 equipos del edificio** cargados (TIC-00001 a TIC-00316). Lo del día, con detalle en el Historial:
  - **Panel de equipos** (041 a 043):
    - Custodio que puede ser una persona del escalafón, una escrita a mano o un lugar; movimientos con acta en PDF.
    - Ficha con usuario, correo, conexión y Directorio Activo.
    - **Código TIC** generado por el sistema.
    - Los equipos se ingresan y se corrigen **a mano**: no hay más cargas de equipos.
  - **Reporte de equipos** con filtros encadenados, en Excel o PDF.
  - **Altas:** panel deslizable con las tarjetas de los equipos de la persona, entrega desde la bodega, y los botones Generar y Registrar al final.
  - **Para seguir en la PC de casa:**
    1. `git pull`.
    2. Aplicar en orden la **041, la 042 y la 043**, cada una con `PGCLIENTENCODING=UTF8`, y después `usuario_app.sql`. Sacar un respaldo antes.
    3. La base de casa **no tiene los 316 equipos** (se cargaron solo en la oficina). Para tenerlos, en lugar del paso 2 restaurar el **respaldo cifrado `respaldo-2026-11-16`** (Release de GitHub; ya trae de la 001 a la 043): `gh release download respaldo-2026-11-16 -D D:\Respaldos_HelpDesk`, extraerlo con 7-Zip (la clave se entrega en persona) y restaurarlo con `pg_restore` como el del 2026-11-09. Después correr `usuario_app.sql`.
    4. Probar `Abrir HelpDesk.bat`: ahora corre `npm install` si falta `node_modules`.
  - **Pendientes:**
    - A qué directoría van ABASTOS (4 equipos) y "COMPRAS PUBLICAS" (3).
    - Decidir si quedan "Consulta de equipos" y "Equipos sin responsable", que el panel ya cubre.
    - Los instaladores (servidor y cliente).
    - Actualizar el SRS con el panel de equipos.

- **Al cierre del 2026-11-12 (Laptop de Rosa):** todo en `main` (una sola rama). Base de la laptop (`HelpDesk_prueba_respaldo`): 001 a 040. Lo del día, con detalle en el Historial:
  - **Estados:** PENDIENTE pasa a **ESPERANDO ATENCIÓN** y EN PROCESO a **SIENDO ATENDIDO** (migración 040; la oficina ya la tiene).
  - **N.º del ticket sin el año** en todas las pantallas si es de este año ("011"); los de otros años, con el año. Los PDF, el Excel y los nombres de archivo siguen con el año.
  - **Menú:** el plazo de cada etapa debajo de su nombre (7 días, 30 días, 3 meses), sacado de la configuración.
  - **Cifras que dicen de qué son:** Tickets recibidos, Tickets solucionados, Personas nuevas, Equipos sin responsable... con su explicación debajo en los informes.
  - **Estilo de widgets en toda la app:** tarjetas redondeadas con sombra suave, icono de color en el título de cada pantalla y de cada recuadro (`TituloWidget`), cifras como widgets (`CifraWidget`), recuadros internos gris claro y pestañas en píldoras (en Atención con el icono y el color de su estado). "Atender" con icono y más delgado.
  - **Pendiente de Rosa:** decidir la revisión de nombres que quedó propuesta (EN ESPERA, ARCHIVADO, los menús "Incidencias del mes" y "Esperando pieza", la palabra "incidencias"); probar "Guardar cambios" de Modificación; los PDF de modelo del Informe técnico; ordenar la laptop (ramas viejas, respaldo en Descargas, la copia `C:\Users\rosys\HelpDesk-FAE`).
  - **Casa:** aplicar la 040 con `PGCLIENTENCODING=UTF8` y después `usuario_app.sql` (la oficina ya la tiene).
- **Al 2026-11-12 (PC de la oficina):** oficina, casa y Rosa en el mismo `main` (sin ramas abiertas). Informe del mes y del trimestre con el diseño de widgets de Rosa y el tiempo promedio en 2 líneas: **Hasta atender** y **Hasta solucionar**. Los estados 1 y 2 se llaman **ESPERANDO ATENCIÓN** y **SIENDO ATENDIDO** (040). El N.º del ticket sale sin el año en las pantallas si es de este año.
  - **Bases:** oficina de la 001 a la 040 (2026-11-12). Laptop de Rosa con la 040 (ver su entrada). **Casa:** aplicar la 040 con `PGCLIENTENCODING=UTF8` y después `usuario_app.sql`; sin la 040 el código nuevo no encuentra la fecha de inicio.
  - **Pendiente de Christopher:** revisar en la app el recuadro "Tiempo promedio" con el diseño nuevo y el PDF del informe.

- **Al cierre del 2026-11-10 (PC de casa):** inventario desde cualquier Excel (035), con grado, reparto y directoría (036) y registro de equipos desde Altas (037). Altas muestra los equipos asignados al solicitante y deja elegir el equipo del problema (suyo, otro del inventario, uno nuevo o ninguno). Consulta de equipos lista todos al abrir. Filas alternadas en todas las tablas. La clave temporal se puede omitir. `Abrir HelpDesk.bat` abre el proyecto con doble clic.
  - **Oficina:** 035 a 038 aplicadas el 2026-11-11 y la 039 y la 040 el 2026-11-12, cada vez con `usuario_app.sql` después (base 001-040). **Laptop de Rosa:** ya tiene hasta la 040.
  - **Base de casa:** tiene cargado el inventario de la matriz JECIB (270 equipos) y 204 personas con su directoría completada. Siguen los tickets de prueba 016 a 028.
  - **Pendiente:** ubicaciones sin directoría ("COMPRAS PUBLICAS", "ABASTOS", "ADMINISTRACIÓN CENTRAL"); datos del proveedor y la garantía (¿dónde?); traspaso con "Equipos disponibles" y estadísticas del parque (semana del 17 al 23); demo e informe técnico el 30 de noviembre. Los tickets se unen al equipo por el código del bien: falta unirlos por el número del equipo para los que no tienen código.

- **2026-11-05 (PC de Rosa):** la hoja de trabajo nueva (formato de `OrdenTrabajo.docx`) está en la rama `rosa-orden-trabajo` de GitHub, **esperando la revisión de Christopher** antes de unirla a `main`.

- **Al cierre del 2026-11-11 (PC de Rosa):** rama `rosa-modificacion-equipo` (unida a `main` por Christopher el 2026-11-11; desde entonces se trabaja solo en `main`). Sale de `rosa-categorias-reportes` (necesita su migración 038), así que conviene revisar y unir primero esa. Lleva:
  - **Modificación de tickets abiertos** con un solo **"Guardar cambios"** al final: categoría, **trabajo realizado** (al solucionar en Atención, la solución empieza con él) y si **dejó o no el equipo en TICs** (solo PENDIENTE o EN PROCESO), todo en una transacción. **Migración 039** `039_corregir_equipo_en_tics.sql` (nota del historial al quitar el equipo).
  - **Informe técnico:** 7 tipos "Cambio o Daño de ..." (disco duro, tarjeta de red, fuente de poder, Mainboard, monitor, teclado y mouse) y el cuadro **"General"** para un solo informe con varios equipos, cada uno con su cambio.
  - Se probó y se quitó la opción "Encerar" (Rosa lo pidió; ver más abajo cómo sería el respaldo de fin de año si el ingeniero lo vuelve a pedir).
  - **Pendiente de Rosa:** probar "Guardar cambios" en la app; (lo de "Equipos por devolver 7 días" se resolvió el 2026-11-12: el plazo sale en el menú).
  - **En las otras bases:** aplicar la 038 y la 039 en orden y después `usuario_app.sql`.
- **Al 2026-11-11 (PC de Rosa):** rama `rosa-categorias-reportes` **subida a GitHub el 2026-11-11 para que Christopher la revise** (no unida a `main`). Ese día se le unió `main` y su migración pasó de 035 a **038**. Lleva la migración 038 (categorías Red, Soporte y Mantenimiento, Electrónica y Módems; categoría en Modificación para abiertos y solucionados), las firmas del técnico y del supervisor en los reportes PDF, el arreglo del Excel que no se guardaba si el anterior seguía abierto y los pasteles de porcentajes en los reportes; del 2026-11-11: firmas de oficio con el jefe de departamento, meses en español y el Informe técnico en cuadros (sin los PDF de modelo todavía). Detalle en el Historial.
  - **Pendiente de Rosa:** decidir qué pasteles se quedan (por categoría, por estado, por técnico) y si van también en el PDF. Entregar los PDF de modelo de los 4 informes técnicos. Revisar la licencia de las 4 imágenes de los cuadros (parecen de un sitio de iconos que pide citar al autor).
  - **Pendiente con Christopher:** `rosa-categorias-reportes` y `rosa-modificacion-equipo` ya están unidas a `main` (2026-11-11); falta decidir si el informe técnico de baja marca el equipo como BAJA y se guarda (migración nueva).
  - **Laptop de Rosa:** la app usa la base `HelpDesk_prueba_respaldo` (migraciones 001 a 040 desde el 2026-11-12). `HelpDesk` quedó con la 031 dañada y no se usa; no se borra nada sin que Rosa lo pida.
  - **Laptop de Rosa, para ordenar (Rosa decide):** borrar `Descargas\HelpDesk_para_Rosa_2026-11-05.backup` (ya cargado, tiene datos personales) y la copia del proyecto `C:\Users\rosys\HelpDesk-FAE` (la carpeta de trabajo es `C:\Users\rosys\Proyectos\HelpDesk-FAE`; esa copia guarda la clave de postgres en su `config.json`). Cambiar la clave de `postgres` antes de usar datos reales. En `Proyectos`, git tiene el correo de la ESPE como local: quitarlo (`git config --unset user.email`) para que los commits salgan con el de la tabla.
  - **Pull requests:** el 1 (`rosa-hoja-orden-trabajo`) sigue abierto aunque Christopher ya unió esos cambios a `main` a mano: se puede cerrar. El 2 (`rosa-escalafon-csv`) ya está unido.
- La hoja de trabajo de Rosa (`rosa-orden-trabajo`) ya está unida a `main` (2026-11-05).

- **Al cierre del 2026-11-03 (PC de casa):** menú con sección nueva **Reportes** (Reporte personalizado, Informe del mes e Informe del trimestre con Descargar PDF). WhatsApp quitado. Código del instalado comprimido y con fuses (`electron-builder.yml`). Todo subido a GitHub.
  - **Pendiente, aprobado por Christopher y sin hacer:** pasar "Incidencias del mes" a la pestaña "En espera" de Atención técnica (con "se archiva el" y "Qué falta"); pasar "Equipos por devolver" a Atención técnica con "Ya devueltos" como pestaña; renombrar "Esperando pieza" a "Archivados y no solucionados"; pasar "Tickets anulados" a Reporte personalizado con búsqueda por motivo.
  - **Propuestas sin respuesta:** tabla "Por estado" en el informe; "Ver tickets" por técnico en el informe (idea de sus referencias).
  - **Base de casa:** siguen los tickets de prueba 016 a 028 "[PRUEBA PLAZOS]"; quitarlos antes de llevar nada a la oficina.
  - **Sin subir a propósito:** `AUDITORIA_2026-11-02.md`, `PLAN_CIERRE_MENU.md` y `docs/` (mencionan a Claude o tienen guiones largos y flechas); decidir si se limpian y se suben.

- **Cierre del menu (2026-11-01):** base existente probada por Christopher; alcance y cascada de faltantes en `PLAN_CIERRE_MENU.md`. El 2026-11-02 quedaron hechas T5 y T6 en codigo (accesos ya integrados en el menu, rutas protegidas, Altas se conserva al navegar; typecheck, lint y 31 pruebas con el calculo trimestral). Falta la revision visual del usuario y T7 commit cuando Christopher lo apruebe.
- **Auditoria externa (2026-11-02):** informe en `AUDITORIA_2026-11-02.md` (hallazgos por severidad). Corregido el mismo dia: A1 (persona que retira separada entre la hoja y el modal de devolucion), A2 (la orden cerrada por otra PC ya no borra lo escrito: aviso y modo solo lectura) y C3 (anular solo lo hace el administrador; agregar tecnico exige sesion activa). Pendientes por decidir: C1/C2 claves (Christopher las deja de momento), D revisada visual en app.

- **Stack:** Electron + React + TypeScript (electron-vite), Ant Design, Recharts, `pg` → **PostgreSQL 18**.
- **Base de datos:** `HelpDesk` en `127.0.0.1:5432`. Conexión en `config.json`, que no se sube a git; la plantilla es `config.example.json`. Desde el 2026-10-28 tiene 2 secciones:
  - **`db`:** la de la app, con el usuario limitado `helpdesk_app`. La app cifra la clave sola al abrir (`passwordCifrada`, con `safeStorage`). Copiada a otra PC u otro usuario de Windows no sirve: allí se vuelve a escribir en `password`.
  - **`admin`:** postgres, solo en la PC servidor y en las de desarrollo. La usan las pruebas de la base, los scripts de `db/` y el respaldo. La app nunca la usa.
  - **`db.ssl`:** `{ "ca": "servidor-ca.crt" }`: conexión cifrada (TLS). Solo acepta al servidor con ese certificado. `servidor-ca.crt` lo crea `db/servidor/seguridad_servidor.ps1` y no va a git.
  - **`respaldo.copiaEn`:** carpeta fuera del servidor donde va la copia de cada respaldo.
  - Esquema en `db/schema.sql`: `repartos` (38), `grados` (24), `personal` (8.113) con claves foráneas.
  - Migraciones en `db/migraciones/`: de `001_tablas_iniciales.sql` a `030_quitar_correo_y_hojas_firmadas.sql`, más `usuario_app.sql`. La 021 es "Actualizar escalafón", la 022 el código del equipo y la 023 el registro de ingresos y los plazos de conservación (2026-10-28). La 024 es la lista inicial de directorías, secciones y subsecciones (2026-10-30), la 025 la cédula de quien deja y retira el equipo, la 026 quita DIRLOG (2026-10-31), la 027 el correo y las hojas firmadas, la 028 la hoja escaneada y el correo del técnico, y la 029 el plazo por estado (2026-11-02). La 030 quita el correo y las hojas firmadas (2026-11-05).
    - Aplicadas: oficina de la 001 a la 030 (2026-11-05, la 026 a la 030 con `usuario_app.sql`; respaldos antes en `D:\Respaldos_HelpDesk`). Casa: de la 001 a la 033 (2026-11-08).
    - Pruebas: `npm run test:db` (93, todo dentro de una transacción que se deshace: no deja nada en la base).
  - Respaldo con datos: `D:\HelpDesk_TI\HelpDesk.backup`. Tiene datos personales y no se comparte.
- **Instalar en otra PC:** `D:\HelpDesk_TI\LEEME - Como instalar en casa.txt`. Instaladores en `E:\HelpDesk-T\Instaladores`.
- **Git:** remoto privado `https://github.com/Christopher-Armas/HelpDesk-FAE` (rama `main`). El prototipo `HelpDesk_Prueba` no se sube: fue solo para comprobar la viabilidad.
- **Código hecho:**
  - `src/main/db.ts`: pool de `pg`.
  - `src/main/sesion.ts`: sesión con rol `usuario`/`admin`.
  - `src/shared/cedula.ts`: validación de cédula con el motivo del error. La usan la pantalla y el proceso principal. `utils/cedula.ts` solo la reexporta.
  - `src/main/datos/personal.ts` + `src/main/ipc/personal.ts`: IPC `personal:buscar` que trae nombres, grado, reparto y teléfono (null si falta o es inválido).
  - `src/main/datos/tickets.ts` + `src/main/ipc/tickets.ts`: IPC `categorias:listar` (para Atención) y `tickets:registrar` (cédula, teléfono, descripción). El teléfono del escalafón lo completa la base.
  - `src/shared/telefono.ts`: `telefonoValido()`, con pruebas en `telefono.test.ts`.
  - `components/CampoCedula.tsx`: campo de cédula estilo banco.
  - `routes/RutaProtegida.tsx`.
- **Menú principal:** `App.tsx` tiene un menú lateral con `HashRouter`: **Altas**, **Atención de incidencias** (antes "Incidencias"), **Modificación**, **Consulta**, **Bajas** y **Reportes**, en el orden de la vida del ticket.
- **Pantallas:**
  - Altas (`NuevoTicket.tsx`): `CampoCedula`, datos del escalafón bloqueados; con "Modificar datos" se corrigen grado, reparto y teléfono y "Actualizar datos" los guarda en el escalafón (migración 009); teléfono obligatorio si falta, descripción sin límite y doble confirmación (la categoría la pone el técnico al solucionar). Ya guarda el ticket.
  - Consulta (`Consulta.tsx` + `OrdenConsulta.tsx`): solo para consultar. Se busca **solo por cédula** (los tickets de esa persona, filtrados por fechas y estado). Imprime las órdenes de trabajo. Conectada a la base (`consulta:persona`).
  - Modificación (`Modificacion.tsx`): busca la orden real **solo por cédula**; se corrigen el técnico designado y el "Trabajo realizado"; todavía no guarda.
  - Bajas (`Bajas.tsx`): los tickets eliminados. Se busca por N.º o por cédula y se da de baja con motivo (queda ANULADO); abajo, la lista de los dados de baja. Conectada a la base (`bajas:anular`, `bajas:listar`).
  - Reportes (`Reportes.tsx`): tickets por rango de fechas (el mes actual al abrir), filtros de estado, categoría y técnico, resumen por estado y "Exportar a Excel" y "Exportar a PDF" con lo que se ve.
  - Vacías (solo título): Atención de incidencias (`Atencion.tsx`), Login, TablaTickets, Graficos, InformeImprimible.
- **Tres PCs de trabajo.** Cada entrada del Historial dice en cuál se hizo:
  | Nombre | Quién | Dónde | Qué tiene |
  |---|---|---|---|
  | **PC de casa (Cris)** | Christopher | Casa, red `192.168.1.x`. Windows nuevo desde el 2026-10-28: proyecto en `C:\Users\Administrator\Proyectos\HelpDesk-FAE` (antes `D:\HelpDesk_TI\HelpDesk_TI`). PostgreSQL 18.6 | Migraciones 001 a 020 aplicadas (2026-10-28). El prototipo 1 ya no está en esta PC |
  | **PC de la oficina** | Christopher | Oficina, `192.168.0.246` | `pruebas/HelpDesk_Prueba2` y esquema `prueba2`. Migración 001 aplicada |
  | **PC de Rosa** | Rosa (`RositaQuito`) | Su laptop (la lleva a la oficina), proyecto en `C:\Users\rosys\Proyectos\HelpDesk-FAE` (desde el 2026-11-03; antes `C:\Users\Rosita\HelpDesk-FAE`). PostgreSQL 18.6 | Pantallas (`src/renderer`). Migraciones 001 a 029 y `usuario_app.sql` aplicadas (2026-11-03). Escalafón vacío: falta restaurarlo |
  - Al empezar en cualquiera: `git pull`. Al terminar: commit y `git push`. Así ninguna se queda atrás.
- **Pruebas:** van aisladas en `pruebas/`, sin comentarios ni líneas en blanco. No se mezclan con `src/` ni `db/`.
- **Instrucciones del asistente:** están dentro de `pruebas/`, con cómo prepararlas en cada PC. Son temporales: se retiran al depurar `pruebas/`.

### Poner en marcha `pruebas/` en otra PC (la base y las claves no viajan por git)
1. `git pull`.
2. Como `postgres`, en la base `HelpDesk`:
   - `pruebas/db/prueba2.sql`
   - `pruebas/db/prueba2_red.sql -v clave='...'`
   - Si `helpdesk_app` ya existe, como en casa, conserva su clave.
3. En `pruebas/HelpDesk_Prueba2`:
   - Crear `config.json` copiando `config.example.json`, con host `127.0.0.1` y la clave de `helpdesk_app` de esa PC.
   - Crear `src/config-incluida.json` igual, pero con host `""`. El `.exe` busca la IP en la red.
4. Instalar y probar:
   - `npm install`
   - `npm install-scripts approve electron` (si npm bloquea Electron)
   - `npm test` (usa `config.json` de la raíz como `postgres` para limpiar)
5. `Abrir 2 PCs.bat` simula 2 PCs: la PC-2 usa la IP de red de la oficina, así que en casa hay que cambiarla.
   - `npm run dist` genera el `.exe` portable.
   - Para otra PC de la red: en `pg_hba.conf`, `host HelpDesk helpdesk_app <red>/24 scram-sha-256`, más la regla de firewall para el 5432.

### ⚠️ Laptop de Rosa (actualizado 2026-10-19) - hacer primero
El 19-oct se reescribió el historial para corregir los autores. **La primera vez no usar `git pull`.**
1. Corregir el nombre y el correo de git (antes salía como la cuenta `alekeyarmadito-svg`):
   ```
   git config --global user.name "RositaQuito"
   git config --global user.email "169621552+RositaQuito@users.noreply.github.com"
   ```
2. `git status`: si hay cambios sin subir, guardarlos aparte primero (`git stash` o copiarlos).
3. Actualizar:
   ```
   git checkout main
   git fetch --prune
   git reset --hard origin/main
   ```
   Las ramas `rosita` y `rosita-pantallas` se borraron de GitHub (ya estaban unidas a `main`). Si quedaron en la laptop, se pueden borrar con `git branch -D rosita rosita-pantallas`.
4. Desde ahora, trabajar en una **rama nueva que salga de `main`** y no unirla a `main` sin que Christopher la revise.
5. Base: falta correr `usuario_app.sql` (elegir la clave de `helpdesk_app`). Sin eso, `npm run test:db` no pasa completo.

### ⚠️ Para la próxima vez en la PC de casa (Cris) (actualizado 2026-10-19) - hacer primero
1. **No usar `git pull` esta vez**, porque el 19-oct se reescribió el historial para corregir los autores:
   ```
   git config --global user.email "255790777+Christopher-Armas@users.noreply.github.com"
   git status
   git fetch --prune
   git reset --hard origin/main
   ```
   Usar `reset --hard` solo si `git status` no muestra cambios sin subir. Trae todo lo del 16 al 23 de octubre:
   - Altas en 2 pasos con número reservado.
   - Atención de incidencias.
   - Técnico con búsqueda.
   - Modificación de Rosa (por número de orden).
   - Migraciones 002 a 010.
   - Campana de avisos dentro del HelpDesk.
   - Sello de la FAE como icono de Windows.
   - Motivo al devolver el equipo.
   - Altas: corregir grado, reparto y teléfono (de Rosa, necesita la 009) y quién deja el equipo y el modelo (010).
2. `npm install`. No hay librerías nuevas, pero conviene correrlo.
3. **Base de casa**, como postgres y en este orden (la 001 ya está aplicada):
   ```
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/002_categoria_al_solucionar.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/003_reservar_numero.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/004_agregar_tecnico.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/005_plazo_desde_recepcion.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/006_plazo_desde_altas_y_avisos.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/007_imagenes.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/008_motivo_devolucion.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/009_actualizar_personal.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/010_quien_deja_equipo.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/011_reabrir_con_equipo.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/012_categorias_red_soporte_mantenimiento.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/013_entrega_equipo_solucionado.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/014_modificacion.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/015_directoria_seccion.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/016_abreviado_maximo_10.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/017_administradores.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/018_clave_temporal_y_recuperacion.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/019_corregir_directorias.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/020_subseccion.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/021_actualizar_escalafon.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/022_codigo_equipo.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/023_ingresos_y_conservacion.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -v clave='x' -f db/migraciones/usuario_app.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/datos_prueba.sql
   node db/imagenes/cargar_imagenes.mjs
   ```
   - Todas en orden, **también la 009** (se aplicó en la oficina el 2026-10-27, porque la 015 la necesita). Si alguna ya estaba aplicada, saltarla.
   - `usuario_app.sql` ya se puede correr completo (antes fallaba sin la 009). En casa `helpdesk_app` ya existe y conserva su clave: la `clave='x'` no se usa.
   - `cargar_imagenes.mjs` carga el sello de la FAE en la base; sin él, la app usa el icono de respaldo.
4. Comprobar:
   - `npm test`: 14 de 14.
   - `npm run test:db`: **70 de 70** (aplica todas las migraciones en un esquema temporal, con una copia del escalafón, y al final se deshace: no toca la base).
   - `npm run typecheck`.
5. Probar Altas con `npm run dev`: cédula → Generar ticket → número → descripción → Registrar.
   - Si es solo de prueba, reiniciar la numeración igual que en la oficina (ver "Numeración reiniciada" en el Historial), solo mientras no haya tickets reales.
6. Para ver el diagrama `db/modelo_base.drawio` en VS Code: instalar la extensión "Draw.io Integration" (`code --install-extension hediet.vscode-drawio`).
7. Al terminar: actualizar la bitácora, commit y `git push`.

**Lo que se hizo el 16 en la oficina** (detalle en el Historial):
- Diagrama de la base actualizado.
- Categoría al solucionar (002).
- Personas externas y actualización del escalafón (decisión fija; será la migración 008).
- Altas en 2 pasos con número reservado (003).
- Confirmar antes de generar y sin marcha atrás.
- Sin la casilla "Revisé…".
- Numeración reiniciada.

### Puesta al día de la PC de casa (Cris) (hecha el 2026-10-15; queda como referencia)
1. **No usar `git pull`**: el historial se reescribió el 13 y el 15 de octubre. En la carpeta del proyecto:
   ```
   git status
   git fetch
   git reset --hard origin/main
   ```
   Usar `reset --hard` solo si `git status` no muestra cambios sin subir, porque los borraría. Después ya se usa `git pull` normal.
2. **Corregir el nombre de git** (en casa salía "ChristxpherArmas", con x):
   ```
   git config --global user.name "Christopher Armas"
   ```
3. **Instrucciones del asistente:** en la raíz, crear un archivo local con una sola línea que apunte a las de `pruebas/`, y ocultarlo a git. Los pasos están al final de ese archivo dentro de `pruebas/`.
4. **Base de datos de casa:** correr la migración nueva, como postgres:
   ```
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/001_tablas_iniciales.sql
   psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -v clave='...' -f db/migraciones/usuario_app.sql
   ```
   En casa `helpdesk_app` ya existe, así que conserva su clave. Luego `npm install` y `npm run test:db` para comprobar.
5. Si se quiere usar la prueba de red 2 en casa, seguir "Poner en marcha `pruebas/` en otra PC", más arriba.
6. Al terminar: actualizar la bitácora, hacer commit y `git push`.

### Diseño acordado de tickets (2026-10-15) - implementado en la migración 001
Se cerró en una sesión de preguntas por rondas. Antes de programarlo se sigue revisando todo.

**Decisiones:**
- **Solicitante:** solo personas del escalafón (por cédula, con datos bloqueados). Los externos quedan para la Fase 2.
- **Numeración:** un consecutivo único para siempre (identity), mostrado como 001. Si piden el año, se muestra "2026-045" sin cambiar la tabla.
- **Borrado:** nunca se borra; se anula. `helpdesk_app` no tiene DELETE ni ve teléfonos.
- **Sin conexión:** la app avisa y no deja registrar. No hay modo offline en la Fase 1.
- **Problema:** descripción y **categoría** obligatorias, en una tabla editable. Desde la migración 012 (2026-10-23) las categorías son **Red, Soporte y Mantenimiento** (antes Hardware, Software, Red/Internet, Impresora, Correo, Otro).
- **Sin login en la Fase 1:** el técnico se elige de la tabla `tecnicos` (con cédula opcional enlazada al escalafón). Se guarda el nombre de la PC donde se registró.
- **Sin prioridad** por ahora. Si la piden, va en la migración 002.
- **Listas (categorías, técnicos):** se editan directo en la base. Las pantallas de administración son de la Fase 2.
- **Las reglas las hace cumplir la base** (trigger + tabla `transiciones`), no las pantallas. **Todas las fechas las pone la base** (`now()`), nunca la PC.

**Estados y flujo** (el flujo real de la oficina con equipos y repuestos; plazo actualizado el 2026-10-19, migración 005):
```
Se registra (PENDIENTE)
   │
   ▼  Tomar: el técnico recibe el equipo en TICs  ── empieza el plazo de 7 días
EN PROCESO ──(falta repuesto)──► EN ESPERA        (sigue contando: también está en proceso)
   │          ◄──(llega el repuesto)──┘
   ├── Solucionar antes de los 7 días ──► SOLUCIONADO (final)
   └── a los 7 días sin solución (automático) ──► ARCHIVADO + "Devolver equipo" ──(reabrir)──► EN PROCESO
PENDIENTE ──► SOLUCIONADO directo (arreglo rápido)
PENDIENTE o EN PROCESO ──► ANULADO (dar de baja, con motivo; final)
```
| Paso | Exige |
|---|---|
| → EN PROCESO | técnico. Casilla "El equipo queda en TICs" (empieza el plazo) |
| Recibir equipo | si lo traen después de tomar: botón "Recibir equipo" en EN PROCESO o EN ESPERA (empieza el plazo) |
| → EN ESPERA | motivo (qué falta, por ejemplo el repuesto). No reinicia ni detiene el plazo |
| → SOLUCIONADO | técnico, categoría, falla encontrada y solución |
| → ANULADO | motivo. Es solo para tickets equivocados o duplicados, **no** por tiempo |
| EN PROCESO o EN ESPERA → ARCHIVADO | automático a los 7 días desde que se recibió el equipo, si no se solucionó |
| ARCHIVADO → EN PROCESO | reabrir cuando llega el repuesto (aunque pasen 1-3 meses), con el **mismo número**; el equipo se vuelve a recibir y el plazo empieza de nuevo |

- **Plazo:** 7 días calendario **desde que TICs recibe el equipo** (`equipo_recibido_en`), en EN PROCESO y en EN ESPERA. Configurable en la tabla `configuracion` (`dias_espera`). **Sin equipo en TICs no hay plazo** (por ejemplo, una clave de correo atendida en el sitio). Antes de la 005 contaba desde que entraba a EN ESPERA.
- **Archivado automático:** una función de la base que no hace daño si se llama varias veces. Cada app conectada la llama al abrirse y cada pocos minutos. Si todas las PCs estaban apagadas, se archiva apenas alguien abra la app, con la fecha real del vencimiento.
- **Equipos por devolver:** si el equipo **se recibió físicamente en TICs** y el ticket se archiva, sale un aviso. El aviso no se va hasta que el técnico marca **"Equipo devuelto"**, que guarda la fecha y no cambia el estado.
- ~~ARCHIVADO puede quedarse así para siempre~~ (cambiado en la 029, ver abajo).
- **SOLUCIONADO y ANULADO son finales:** no se reabren. Si el problema vuelve, se abre un ticket nuevo.
- **Desde la 029 (2026-11-02):** cada estado tiene su plazo. EN ESPERA: 30 días desde que entra en espera (con o sin equipo); si tiene equipo, a los 7 días el equipo se devuelve igual. ARCHIVADO: 3 meses para reabrirlo; después la base lo cierra sola como **NO SOLUCIONADO** (final), con el equipo ya devuelto.

**Tablas:**
| Tabla | Para qué |
|---|---|
| `migraciones` | qué scripts ya se aplicaron |
| `configuracion` | valores ajustables (`dias_espera = 7`) |
| `estados` | PENDIENTE, EN PROCESO, EN ESPERA, ARCHIVADO, SOLUCIONADO, ANULADO |
| `transiciones` | los pasos permitidos |
| `categorias` | categorías del problema |
| `tecnicos` | nombres, cédula opcional, activo |
| `tickets` | cédula del solicitante, categoría, descripción, equipo opcional (tipo, marca/modelo, serie o código de inventario), recibido en TICs (fecha), estado, técnico, falla, solución, motivo, PC de registro, fechas, equipo devuelto (fecha) |
| `ticket_historial` | cada cambio de estado: fecha, estado anterior y nuevo, técnico, nota y PC. Lo llena la base sola. Sirve de auditoría y para calcular los tiempos de atención |

**Siguiente paso (cuando el usuario lo apruebe):**
1. Armarlo en `prueba2`.
2. Escribir pruebas automáticas de cada regla.
3. Convertirlo en `db/migraciones/001_tablas_iniciales.sql` para presentarlo.

**Idea para sumar al diseño:** un **semáforo** en EN ESPERA: 🟢 días 1-4, 🟡 días 5-6, 🔴 vencido. Viene del sistema del ingeniero.

**Teléfono de contacto (acordado 2026-10-15, idea de Rosa):**
- **Obligatorio en cada ticket**: celular `09` + 8 dígitos, o fijo `0X` + 7 dígitos. Sirve para llamar a la persona, por ejemplo cuando llega el repuesto.
- Si el escalafón **no tiene** un teléfono válido de esa persona, se guarda el que dio. La próxima vez ya aparece y no hay que volver a escribirlo.
- Si ya tiene uno válido, **no se toca**.
- Lo hace cumplir la base, con una función que solo llena teléfonos vacíos o inválidos. La app no puede sobrescribir un número bueno.
- Cambia una decisión anterior: la app ahora **sí lee el teléfono** del escalafón, para mostrarlo ya lleno.

**Categoría (acordado 2026-10-16):** no se pide en Altas. La elige el **técnico al solucionar** y ahí es obligatoria (migración 002).

### Personas externas y actualización del escalafón (ACORDADO 2026-10-16, constante del proyecto)
**Problema:** hay personas que piden soporte y no están en el escalafón. Por ejemplo, personal nuevo llegado después del Excel del 22-dic-2025, civiles, pasantes o personal de otro reparto. Hoy no se les puede registrar un ticket.

**Decisión: una sola tabla `personal` con dos marcas nuevas** (no una tabla aparte, ni datos sueltos en el ticket):
| Columna | Valores | Para qué |
|---|---|---|
| `origen` | `escalafon` / `externo` | Saber siempre quién vino del Excel oficial y quién se registró a mano |
| `vigente` | sí / no | Quien ya no aparece en el escalafón nuevo y tiene tickets o historial **no se borra**: se marca "no vigente" y ya no puede generar tickets. Si no tiene nada, se elimina (cambio del 2026-10-28, pedido del ingeniero) |

- La **cédula sigue siendo la clave**. Así, si un externo aparece después en el escalafón, es la **misma fila**: solo cambia `origen` y sus tickets siguen enlazados solos.
- Los tickets siguen apuntando solo a `personal`, así que las pantallas y los reportes no se complican. Los reportes pueden distinguir escalafón de externo.

**Registrar un externo (Altas):**
- Si la cédula es válida pero no consta, aparece el botón **"Registrar como externo"**.
- Se escriben nombres, institución/área y teléfono. La cédula **se sigue validando** con el dígito verificador.
- La próxima vez la persona se encuentra sola, como alguien del escalafón.
- Fase 1: cualquiera desde Altas. Fase 2 (con login): solo el admin.

**Si NO llega un escalafón nuevo:** el sistema sigue igual. El personal nuevo se registra como externo la primera vez. No depende del Excel.

**Si SÍ llega un escalafón nuevo (2026, 2027…): se actualiza, nunca se reemplaza todo:**
| Caso en el Excel nuevo | Qué pasa |
|---|---|
| Persona nueva | Se agrega (`origen = escalafon`) |
| Cambió de grado o de reparto | Se actualiza; sus tickets viejos siguen siendo suyos |
| Ya no aparece (retiro, baja, pase) | Con tickets o historial: no se borra, `vigente = no`. Sin nada: se elimina (2026-10-28) |
| Era externo y ahora aparece | Pasa a `origen = escalafon` automáticamente, con sus mismos tickets |
| Teléfono | Si el Excel trae uno válido, se actualiza. Si viene vacío, se conserva el que se juntó en los tickets |
| Reparto o grado nuevo | Se agrega a `repartos` / `grados` |

- Antes de aplicar se muestra un **resumen** (cuántos nuevos, cuántos cambiaron, cuántos ya no constan) para revisarlo.
- Se valida el archivo: cédulas con módulo 10 y sin duplicados.
- Todo va en una transacción: o se aplica completo o nada.
- Cada carga queda registrada (fecha, archivo y conteos).

**Cuándo:**
- Registrar externos: **migración 024** + botón en Altas. Puede entrar en la Fase 1. Las columnas `origen` y `vigente` ya las creó la 021.
- Actualizar el escalafón: **hecho el 2026-10-28** como pantalla (migración 021), en "Actualizar la base".

### Guía de estilo de las pantallas (ACORDADO 2026-10-19, constante del proyecto)
**La base es el estilo de Rosa** (`pages/admin/Modificacion.tsx`). Todas las pantallas se ven igual: al hacer una nueva, copiar ese estilo.
| Qué | Cómo |
|---|---|
| **Marco de la pantalla** | **Un solo marco:** la `Card` va directo sobre el fondo gris. `.contenido` (en `main.css`) solo deja 16 px de margen, sin recuadro blanco propio (2026-10-23: antes había dos marcos, uno dentro del otro, y se perdía mucho espacio). No agregar otro recuadro alrededor de la `Card` |
| **Pantallas con lista** (Modificación, Atención, Consulta, Bajas, Reportes) | Todo dentro de una `Card` con el título de la pantalla (`<Card title="…">`) |
| **Formularios por pasos** (Altas) | `Card` centrada (`maxWidth: 640`), con los botones en la cabecera de la tarjeta |
| **Tablas** | `size="middle"`, N.º con 3 cifras. Última columna con un **botón enlace** que abre el ticket ("Modificar", "Atender"…). **Que quepan en el ancho:** `tableLayout="fixed"`, anchos fijos en las columnas cortas y `ellipsis: true` en los textos largos (al pasar el mouse se ve completo). `scroll={{ x: 1000 }}` solo como respaldo si la ventana es angosta. **No usar `scroll={{ x: 'max-content' }}` con muchas columnas**: se sale del recuadro |
| **Ver o editar un ticket** | **Reemplaza a la lista**: `Card` centrada (`maxWidth: 760`) con el título "Orden de trabajo N.º 001 - Año 2026" y el botón **"← Volver a la lista"** (`ArrowLeftOutlined`) arriba a la derecha |
| **Datos del ticket** | `Descriptions` con los bloques de la hoja "Orden de trabajo": "Identificación del usuario solicitante" (con la etiqueta del estado a la derecha) y "Mantenimiento TIC DIRACE". `bordered`, `size="small"`, `column={{ xs: 1, sm: 2 }}`. Lo que falta, con un guion (-) |
| **Partes de la orden** | `Divider titlePlacement="start"` ("Acciones", "Historial"; en Modificación ya no va "Lo que se puede corregir", decisión de Rosa del 2026-10-23), con los botones debajo |
| **Colores de estado** | Los de Rosa, con `colorEstado()` de `utils/formato.ts`: PENDIENTE dorado, EN PROCESO azul, EN ESPERA naranja, ARCHIVADO gris, SOLUCIONADO verde, ANULADO rojo |
| **Iconos** | Como Rosa: en "Buscar" (lupa) y "Volver a la lista" (flecha). El menú sigue solo con texto |
| **Errores** | `limpiarError()`, en un `Alert` o un mensaje |
| **Textos** | **Sin flechas** (→, ←) ni símbolos raros: con palabras. Un cambio se escribe "Directoría: de MANTO a DIRACE" (2026-10-27, Christopher: las flechas "se ven muy IA"). Vale también para los comentarios del código |

### Diseño que se adapta al ancho (ACORDADO 2026-10-28, constante del proyecto)
Christopher notó que la rueda del mouse sobre el menú movía la pantalla y que, al bajar, el menú se perdía. Se investigaron las normas y se fijaron estas reglas. Valen para todas las pantallas.

**Para qué anchos:** la ventana mínima es 1024 × 700 y la app no deja hacer zoom (`bloqueos.ts`). Se diseña y se prueba en **1024 × 700**, **1366 × 768** (la laptop de oficina más común) y **1920 × 1080**.

| Regla | Cómo | De dónde viene |
|---|---|---|
| **Armazón de la app** | La ventana nunca se desplaza. El menú lateral baja por su cuenta si no cabe; la barra de arriba y los avisos quedan fijos; **solo el área de la pantalla tiene barra de desplazamiento**. La rueda mueve solo la zona donde está el mouse. Clases `.armazon`, `.menu-lateral`, `.zona-pantalla` y `.area-contenido` en `main.css` (`overscroll-behavior: contain`). No usar `position: sticky` ni mover la ventana con `window.scrollTo` | Patrón de "app shell" y especificación CSS Overscroll Behavior (W3C). Con solo `overscroll-behavior`, un menú corto igual pasa la rueda a la página: por eso la ventana no se desplaza |
| **Puntos de quiebre** | Los de Ant Design: `xs` < 576, `sm` ≥ 576, `md` ≥ 768, `lg` ≥ 992, `xl` ≥ 1200, `xxl` ≥ 1600 px. Con la ventana mínima de 1024 se usan sobre todo `lg`, `xl` y `xxl` | Ant Design, Layout y Grid |
| **Números o casillas en fila** | `Row` y `Col` con tamaños por ancho (ejemplo: `xs={12} md={8} xl={4}`: 2, 3 o 6 por fila). **Nunca** en el mismo `Space` que otros elementos que crecen: al angostarse se montan | Error de "Actualizar escalafón" (el botón Aplicar tapaba "Se eliminan") |
| **Botones de acción** | En la cabecera de la `Card` (`extra`) o en su propia fila. Nunca en la misma línea que un resumen o una tabla | Guía de estilo del 2026-10-19 |
| **Tablas** | `tableLayout="fixed"`, anchos fijos en las columnas cortas, `ellipsis` en los textos largos y `scroll={{ x: N }}` solo de respaldo | Guía de estilo del 2026-10-19 |
| **Datos en dos columnas** | `Descriptions` con `column={{ xs: 1, md: 2 }}` | Guía de estilo del 2026-10-19 |
| **Tamaño para hacer clic** | Botones, casillas y enlaces de al menos **24 × 24 px**, o con espacio suficiente alrededor. Los botones normales de Ant Design miden 32 px. `size="small"` (24 px) solo en botones dentro de tablas | WCAG 2.2, criterio 2.5.8 (nivel AA) |
| **Foco del teclado visible** | No quitar el contorno de foco. Un campo enfocado no debe quedar tapado por la barra de arriba: con el armazón, la barra queda fuera del área que se desplaza | WCAG 2.2, criterios 2.4.7 y 2.4.11 |

- **Fuentes:**
  - [Ant Design, Layout](https://ant.design/components/layout/)
  - [W3C, CSS Overscroll Behavior](https://www.w3.org/TR/css-overscroll-1)
  - [Prevent scroll chaining (Ahmad Shadeed)](https://ishadeed.com/article/prevent-scroll-chaining-overscroll-behavior/)
  - [W3C, novedades de WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)

### Seguridad: normas y criterios del proyecto (investigado 2026-10-28, constante del proyecto)
Christopher pidió investigar qué normas de seguridad usan los proyectos de este tipo, para tener criterios claros. El HelpDesk es de una institución pública (FAE) y guarda datos personales del escalafón: cédulas, nombres y teléfonos.

**Decisión del ingeniero (2026-10-29):** las normas se aplican de forma **normal, no formal**. Es un módulo pequeño de uso interno: lo usan los técnicos, no es un sistema del departamento de Desarrollo de Software. Por eso:
- Las normas de abajo quedan como **guía de buenas prácticas**, no como una certificación ni un cumplimiento formal (no se arma documentación de EGSI ni de ISO 27001).
- **Se queda lo ya programado** (usuario limitado, sandbox, TLS, respaldos cifrados, registros, plazos de conservación): ya está hecho y probado y no le da trabajo extra a nadie.
- **No se agregan** controles nuevos de seguridad más allá de los 7 criterios de abajo.

**Las normas, por capas:**
| Capa | Norma | Para qué sirve aquí |
|---|---|---|
| **Obligatoria (sector público de Ecuador)** | **EGSI versión 3**: Esquema Gubernamental de Seguridad de la Información, Acuerdo Ministerial MINTEL-MINTEL-2024-0003, Registro Oficial 509 del 10-mar-2024. Está alineado con **ISO/IEC 27001:2022 y 27002:2022** | Es el marco que la institución tiene que cumplir. El HelpDesk es un sistema más dentro de ese marco |
| **Obligatoria (datos personales)** | **LOPDP**: Ley Orgánica de Protección de Datos Personales, Registro Oficial Suplemento 459 del 26-may-2021; su reglamento, Decreto Ejecutivo 904, de noviembre de 2023. Rige también para el sector público | Las cédulas, nombres y teléfonos son datos personales: se usan solo para lo necesario, se protegen y no se guardan para siempre sin motivo |
| **Interna** | Normas de la FAE o del Comando Conjunto (ciberdefensa), si existen | ⏳ Preguntar al ingeniero |
| **Para revisar el programa** | **OWASP ASVS 5.0** (mayo de 2025), **nivel 2**, el de las aplicaciones con datos sensibles. **Lista de seguridad oficial de Electron**. **CIS Benchmark de PostgreSQL** | Listas concretas para revisar el código, la app de escritorio y la base |
| **Calidad del servicio** (no es seguridad) | **ITIL 4** e **ISO/IEC 20000-1**: gestión de incidentes y mesa de servicio | Confirma criterios que ya usamos: categorías, estados, historial y no confundir incidente con requerimiento |

**Controles de ISO/IEC 27002:2022 que tocan al HelpDesk, y cómo estamos:**
| Control | Qué pide | Estado |
|---|---|---|
| 5.15 y 8.3 Control de acceso | Cada uno ve y hace solo lo que le toca | ✅ Técnico y administrador separados (017). Las funciones de administrador se revisan en el proceso principal (`exigirAdministrador`) |
| 8.2 Privilegios | Nadie con más permisos de los necesarios | ✅ La app se conecta con `helpdesk_app` (2026-10-28): sin DELETE, sin INSERT directo en tickets, sin cambiar el escalafón y sin leer las claves |
| 5.17 y 8.5 Autenticación | Claves cifradas, bloqueo ante intentos, recuperación segura | ✅ Administrador con bcrypt, bloqueo a los 5 intentos y código de recuperación (017 y 018). ⚠️ La clave GENERAL es temporal. ⚠️ Los técnicos entran sin clave (login individual: Fase 2) |
| 5.34 Privacidad de datos personales | Solo los datos necesarios, protegidos, con tiempo de conservación definido | ✅ El escalafón y los respaldos no van a git; la app no lee columnas de más de `personal`. ✅ Plazos de conservación en `configuracion` y depuración automática (migración 023). ⏳ Confirmar los plazos con el ingeniero o el delegado de protección de datos |
| 8.13 Respaldos | Respaldos periódicos, protegidos y probados | ✅ `pg_dump` diario, **cifrado** (AES-256 con sello HMAC), **copia fuera del servidor** y **prueba de restauración** cada 4 semanas (2026-10-28). Se conservan 30 días |
| 8.15 Registros | Saber quién hizo qué y cuándo | ✅ `ticket_historial`, `personal_historial`, `catalogo_historial`, `cargas_escalafon` e **`ingresos`** (entradas, claves fallidas y salidas, migración 023) |
| 8.20 y 8.24 Red y cifrado | Proteger los datos que viajan por la red | ✅ `pg_hba.conf` solo para la red de la oficina, con `scram-sha-256`. ✅ **TLS** (1.2 como mínimo; en casa se conecta con 1.3) y `hostssl` en las conexiones de red (2026-10-28) |
| 8.25 y 8.28 Desarrollo y código seguro | Validar todo lo que entra; consultas con parámetros | ✅ Validación en la pantalla, en el IPC y en la base (CHECK y triggers); todas las consultas con parámetros |
| 8.9 y 8.32 Configuración y cambios | Cambios controlados y repetibles | ✅ Migraciones numeradas en git, pruebas automáticas (`npm run test:db`), respaldo antes de migrar |

**Lista de seguridad de Electron, cómo estamos:**
- ✅ `contextIsolation` y `nodeIntegration` con sus valores seguros, CSP en `index.html`, herramientas de desarrollador apagadas al instalar, navegación bloqueada (`will-navigate`), sin zoom ni arrastrar archivos.
- ✅ `sandbox: true` en la ventana (2026-10-28).
- ✅ Se quitó `window.electron`: era de la plantilla y dejaba enviar mensajes a cualquier canal.
- ✅ `setWindowOpenHandler` niega toda ventana o enlace nuevo.
- ✅ Cada mensaje IPC se revisa: solo se atiende a la pantalla del HelpDesk (`ipcSeguro.ts`).
- ✅ La clave de `config.json` se guarda cifrada (`configuracion.ts`).

**Criterios fijos para todo lo que se programe desde ahora:**
1. **Las reglas las cumple la base** (CHECK, triggers y funciones), no solo la pantalla. Ya es la regla del proyecto.
2. **Mínimo privilegio:** la app con `helpdesk_app`; `postgres` solo en el servidor y solo desde la misma PC (`127.0.0.1`), como pide CIS.
3. **Toda entrada se valida 3 veces:** pantalla, IPC y base. Las consultas siempre con parámetros (`$1`), nunca uniendo textos.
4. **Datos personales:** solo los necesarios; nunca en git, en la bitácora ni en mensajes de error; con tiempo de conservación definido.
5. **Todo cambio importante queda registrado:** quién, qué, cuándo y desde qué PC.
6. **Nada de claves en el código ni en git.** `config.json` y los respaldos, fuera del repositorio.
7. **Dependencias al día:** `npm audit` antes de cada entrega; Electron con soporte vigente.

- **Fuentes:**
  - [EGSI, gob.ec](https://www.gob.ec/regulaciones/esquema-gubernamental-seguridad-informacion)
  - [EGSI versión 3 (DPL News)](https://dplnews.com/ecuador-avanzamos-en-la-implementacion-del-esquema-gubernamental-de-seguridad-de-la-informacion-egsi-version-3/)
  - [LOPDP (SEPS)](https://seps.gob.ec/wp-content/uploads/Ley-Orgánica-de-Protección-de-Datos-Personales-2022.pdf)
  - [OWASP ASVS](https://quality.arc42.org/standards/owasp-asvs)
  - [Lista de seguridad de Electron (copia de la documentación oficial)](https://ayakael.net/mirrors/electron/raw/commit/2d59db7aafb08f98eb5cd34d36c701eaef98cb85/docs/tutorial/security.md)
  - [CIS PostgreSQL 17, conexiones host (Tenable)](https://www.tenable.com/audits/items/CIS_PostgreSQL_17_v1.0.0_L1_Database.audit:99728a98b49bdf160d2d5067d14d4c4c)
  - [ITIL e ISO/IEC 20000 (Advisera)](https://info.advisera.com/hubfs/20000Academy/20000Academy_FreeDownloads/White_paper_ITIL_ISOIEC_20000_Similarities_and_Differences_Process_Mapping_EN.pdf)
  - Falta confirmar en el texto oficial: el plazo de implementación del EGSI 3 y los artículos de la LOPDP sobre medidas de seguridad.

### Opciones del menú (nombres del ingeniero, actualizado 2026-10-15)
**Desde el 2026-10-27 el menú va en 3 secciones desplegables** en el menú lateral:
1. **Ingreso de tickets:** Altas, Atención de incidencias, Modificación, Consulta y Bajas.
2. **Consulta de incidencias:** solo **Reportes personalizados**.
3. **Actualizar la base:** **Actualizar escalafón** (el personal se mueve mucho). "Directorías y secciones" se quitó el 2026-10-31: la lista ya viene cargada (024) y solo el administrador agrega nuevas, desde Altas.

| Opción | Qué hace |
|---|---|
| **Altas** | Registrar un ticket nuevo: cédula, teléfono, categoría, descripción y equipo opcional, con doble confirmación |
| **Atención de incidencias** (antes "Incidencias") | El técnico **trabaja** el ticket: tomar, poner en espera, solucionar, reabrir y marcar equipo devuelto. Ve el semáforo de EN ESPERA y "Equipos por devolver" |
| **Modificación** | **Corregir el técnico designado y el "Trabajo realizado"** de una orden de trabajo (el técnico, decisión de Rosa, 2026-10-27), que se busca **solo por cédula** (decisión de Rosa, 2026-10-27; el 22-oct era solo por número y el 23-oct por número o cédula). Nada más se modifica. El cambio queda en el historial. **Pedido del ingeniero (2026-10-19): en Modificación también se debe poder reactivar un ticket.** ⏳ Falta definir con Rosa desde qué estados (¿archivado, solucionado?) |
| **Bajas** | **Los tickets eliminados** (decisión de Rosa, 2026-10-27): se busca el ticket por N.º o por cédula y se da de baja con un motivo; queda ANULADO y nunca se borra de la base. Solo PENDIENTE o EN PROCESO. Abajo, la lista de todos los dados de baja con su motivo. El pedido del ingeniero (2026-10-19) de imprimir los equipos dañados sin solución ⏳ queda por hablar con él y Christopher: no se hizo |
| **Consulta** | Buscar **solo por cédula** (con filtros de fecha y estado; decisión de Rosa, 2026-10-27), solo lectura. Aquí se **imprimen las órdenes de trabajo** con el formato de la hoja impresa: la abierta, las marcadas o todas las de la lista (pedido de Rosa, 2026-10-27) |
| **Reportes** | Tickets registrados en un rango de fechas, filtrados por estado, categoría y técnico, con el total de cada estado. Lo que se ve se guarda en **Excel** (hoja Tickets y hoja Resumen) o en **PDF** (A4 horizontal, con el sello y "Página X de Y"). Las órdenes de trabajo **no** van aquí: se imprimen en Consulta. Hecho el 2026-10-27, antes de la semana 6 |
| **Administración** | Técnicos, categorías, días de espera, respaldos y usuarios. **Fase 2, solo con luz verde del ingeniero.** En la Fase 1 queda en gris |

- Se quita **Salir**: la ventana ya tiene la ✕.
- Queda abierto si se usa menú lateral (el que hizo Rosa) o botones grandes como el del inge.

**Acciones en Atención:**
| Acción | Pide | Pasa a |
|---|---|---|
| Tomar | técnico | EN PROCESO |
| Poner en espera | motivo; si el equipo se queda en TICs | EN ESPERA |
| Solucionar | falla encontrada y solución | SOLUCIONADO |
| Anular (error o duplicado) | motivo | ANULADO |
| Reabrir (llegó el repuesto) | - | EN PROCESO |
| Equipo devuelto | - | quita el aviso; el ticket sigue ARCHIVADO |

### Tareas para la compañera (pantallas, `src/renderer/`)
**Reparto del código para no pisarse:**
- Christopher: `src/main`, `src/preload`, `src/shared` y `db`.
- Compañera: `src/renderer`. Usa las funciones de `window.api` y no toca la base.

**Tareas:**
1. **Menú y navegación** (semana 1): ✅ hecho por Rosa en la rama `rosita`. Falta agregar Administración, desactivada.
2. **Completar Registro, solo la parte visual** (semana 2): debajo de `CampoCedula` agregar:
   - Categoría
   - Descripción
   - Equipo opcional (tipo, marca/modelo, serie o código de inventario)
   - Botón Registrar con doble confirmación

   No guarda hasta que exista `window.api.crearTicket`.
3. **Boceto de Atención** con datos de ejemplo: lista de tickets con su estado y el semáforo de EN ESPERA.

**Antes de empezar:**
- Invitarla en GitHub: **Settings → Collaborators → Add people**.
- En su PC: Node, Git y VS Code (en la USB, `E:\HelpDesk-T\Instaladores`); luego `git clone`, crear `config.json` y `npm install`.
- Siempre `git pull` al empezar y `git push` al terminar.

### Ideas del sistema del ingeniero (revisado 2026-10-15, solo lectura)
- `D:\SIST.DOC.2025 VALIDO VACIO` es su **Sistema de Gestión Documental**, no un HelpDesk.
  - Está hecho en Visual FoxPro, con código de 2014 al 2025: `secgral.exe`, `.PRG` (código), `.SCX` (pantallas), `.FRX` (reportes) y datos en `.DBF` / `DAC.DBC`.
- **Cómo funciona en red:** el `.exe` y los `.DBF` están en una carpeta compartida (`\\10.160.10.16`). Cada PC los abre directo desde ahí; no hay servidor de base de datos.
  - En esta PC, `Z:` apunta a `\\192.168.0.246\sist.doc.2025 valido vacio`: la carpeta está compartida desde aquí.
- **Ideas que tomamos:**
  - Dejar el `.exe` en una carpeta compartida, para actualizar en un solo lugar.
  - Semáforo de plazos (`FCOLORVERDE`, `FCOLORAMARILLO`, `FCOLOROJO`, `FVENCI`).
  - Login con pestañas Usuario y Mantenimiento (los roles de la Fase 2).
  - Tabla de parámetros (`PARAM1` → nuestra `configuracion`).
  - Hoja de control impresa (nuestro informe imprimible).
  - Respaldo y paso a histórico por año.
- **Lo que hacemos mejor** (para defenderlo en la demo):
  - Él tiene que sacar a todos del sistema para reindexar o pasar al histórico (lo dice su `INFORMACION.TXT`). PostgreSQL trabaja con todos conectados.
  - Los `.DBF` en carpeta compartida se pueden dañar si se corta la red. PostgreSQL usa transacciones.
  - Su respaldo es con `pkzip` a diskette (A:). El nuestro será `pg_dump` automático.
  - En su sistema cualquiera con acceso a la carpeta puede borrar datos. Nuestro usuario de la app no puede borrar.
- **Índices: FoxPro y PostgreSQL** (explicado el 2026-10-23, para la demo). Un índice es como el índice de un libro: lleva directo a la fila sin revisar toda la tabla.

  | | Sistema del ingeniero (FoxPro) | HelpDesk (PostgreSQL) |
  |---|---|---|
  | Dónde están | Archivos aparte (`.CDX`, `.IDX`) junto a cada `.DBF`, en la carpeta compartida | Dentro del servidor; nadie los ve ni los toca |
  | Quién los mantiene | Cada PC al guardar. Si una PC se cuelga o se corta la red a mitad, el índice se daña | El servidor, dentro de cada transacción. Si se corta la luz, la operación se deshace completa |
  | Reindexar | A mano cuando se dañan, sacando a todos del sistema | No hace falta; se mantienen solos con todos trabajando |
  | Varias PCs | Cada PC lee los archivos por la red: lento y con choques | Las PCs solo preguntan; el servidor busca y responde |
  | Si alguien borra un archivo | Cualquiera con acceso a la carpeta puede dañar un `.DBF` o `.CDX` | Las PCs no tienen acceso a los archivos de la base |
  | Respaldo | `pkzip` a diskette | `pg_dump` automático diario, con la base en uso |

  - Índices que tiene HelpDesk hoy (24 en total): `personal` por cédula (Altas la encuentra al instante); `tickets` por número, cédula, estado, fecha de registro y categoría (Modificación, Consulta, Atención y Reportes); `ticket_historial` por ticket; y por nombre en `grados`, `repartos`, `tecnicos` y `categorias`, que además impiden nombres repetidos.
  - La búsqueda del escalafón **por nombre** no tiene índice. Con 8.113 personas igual es instantánea. Si algún día se busca por nombre desde la app y se pone lenta, se agrega uno.
- La advertencia "Editor desconocido" también nos saldrá a nosotros (el `.exe` no está firmado). Se quitaría más adelante con un certificado de firma de código.

### Plan de instalación (acordado 2026-10-15, semana 7)
**Siempre hace falta una PC servidor** con la base para todos. El `.exe` del cliente nunca convierte una PC en servidor. Una base dentro de cada `.exe` (tipo SQLite) no sirve: cada PC vería solo sus tickets, y en carpeta compartida se puede dañar, como los `.DBF`.

**Dos instaladores** (no uno con la opción "servidor/cliente", porque el escalafón viajaría a todas las PCs):
| Instalador | Qué lleva | Uso |
|---|---|---|
| **HelpDesk TI - Servidor.exe** | PostgreSQL por dentro (instalación silenciosa); crea la base, las tablas, `helpdesk_app` y carga el escalafón; abre el 5432 solo para la red de la oficina; programa un respaldo diario con `pg_dump` | **Una sola vez**, en una PC siempre encendida (ideal: un servidor de TICs como `10.160.10.16`). Lo guarda TICs: no se reparte porque lleva datos personales |
| **HelpDesk TI.exe** | Solo el programa: sin datos ni claves de `postgres` | En todas las PCs. Busca solo el servidor, como la prueba 2. Fuera de la red de la oficina no funciona. Para actualizar se reemplaza el `.exe` (o va en una carpeta compartida, como el sistema del inge) |

**Cómo reconoce el cliente al servidor:** puerto 5432 abierto + acepta la clave de `helpdesk_app` + tiene la base HelpDesk con sus tablas. Guarda la IP para la próxima vez.

| Caso | Qué pasa |
|---|---|
| PC de la oficina | Encuentra el servidor y funciona |
| PC en otra red o en casa | "No se encontró el servidor" y no deja registrar |
| Servidor apagado | Aviso de "Sin conexión"; reintenta cada 30 s |
| PC con su propio PostgreSQL | La descarta: no tiene la base ni `helpdesk_app` |

**Candados contra 2 servidores en la misma red** (evitan tickets repartidos y números 001 repetidos):
1. El **instalador del servidor revisa la red** antes de instalar. Si ya hay un servidor HelpDesk, se detiene y dice en qué IP está.
2. Cada servidor genera un **código único** al instalarse (en `configuracion`). El cliente recuerda el código de su servidor. Si después encuentra otro distinto, **no se cambia** y avisa a TICs.
3. Si un cliente nuevo encuentra **2 servidores a la vez**, no elige al azar: avisa a TICs y no se conecta.

**⚠️ Arreglar antes de generar cualquier `.exe` del proyecto real:**
- `electron-builder.yml` hoy solo excluye `src/`. Metería `config.json` (con la clave de `postgres`), `pruebas/` completa (clave, `node_modules`, `.exe`), `db/` y los `.md`.
- Dejar en `files` solo `out/**` y `package.json`.
- Conectar con `helpdesk_app`, nunca con `postgres`.
- Configuración incluida + búsqueda automática, como en la prueba 2.

**Preguntar al ingeniero en la demo:**
- ~~**Bajas:** ¿solo anulados o también archivados?~~ Respondido el 2026-10-19: en Bajas van los equipos dañados que nunca tendrán solución (ver la tabla de pantallas). **Cambió el 2026-10-27:** Rosa decidió que en Bajas van los tickets eliminados (anulados).
- ¿Qué PC será el servidor? ¿Podemos usar uno de TICs siempre encendido?
- ¿Menú lateral o botones grandes como su sistema?
- ¿Le parece bien el semáforo de EN ESPERA?
- **Personas externas:** contarle cómo se registrarán quienes no están en el escalafón (ver "Personas externas y actualización del escalafón"). Preguntar si puede haber **extranjeros con pasaporte**: para ellos no se valida el dígito verificador.
- ¿Habrá un escalafón actualizado (2026)? ¿Quién lo entrega y cada cuánto?
- **Número de ticket:** ya se ve desde el principio, como pidió. Si alguien empieza un ticket y lo cancela, ¿está bien que ese número se salte (como ahora), o prefiere que quede registrado como dado de baja (sin saltos)?
- **"Incidencias" pasó a "Atención de incidencias"** en el menú y en el título, para que el técnico entienda sin capacitación que ahí atiende los tickets. ¿Le parece bien? ("Incidencias" lo había puesto Rosa; no se sabe si lo pidió él.)

### Actualizar escalafón y código del equipo (diseño aprobado y programado el 2026-10-28, migraciones 021 y 022)
Viene de lo que explicó el ingeniero en la oficina. **Control de bienes es el módulo 2 y no se hace todavía.**

**Lo que se entendió:**
- El escalafón lo maneja el área de Desarrollo de Software. Nosotros (Soporte) **solo validamos** contra el Excel que nos entreguen: si alguien no consta, no puede pedir tickets. No controlamos quién está o no está en la Fuerza.
- Se actualiza unas **2 veces al año** (salidas a los 25 a 35 años de servicio e ingresos de soldados nuevos).
- Quien se fue del escalafón **no puede generar tickets**: su cédula ya no se acepta en Altas.
- En Altas hace falta el **código del equipo**: el sticker con código de barras que tiene cada CPU a un lado. Es opcional, porque a veces traen un monitor o el problema es de red o cableado.

**Actualizar escalafón** (menú del administrador; la pantalla `Escalafon.tsx` ya existe vacía). Es el patrón probado de **tabla de paso + baja lógica + registro de cada carga**:
1. Se elige el Excel. La app lo lee y lo carga en una **tabla de paso** (la "auxiliar" del ingeniero), sin tocar `personal`.
2. **Validación fila por fila:** la cédula con su dígito verificador y los datos obligatorios. Las filas malas no se cargan y salen en una lista.
3. **Vista previa antes de aplicar:** "Nuevos: X. Siguen: Y. Pasan a pasivo (tienen tickets): Z. Se eliminan (sin tickets): W. Filas con error: E. ¿Aplicar?".
4. **Al aplicar**, todo en una sola transacción (si algo falla, no cambia nada) y con candado (no se pueden correr 2 cargas a la vez):
   - Está en la base y en el Excel: se actualizan nombres, grado y reparto. El teléfono solo cambia si el del Excel es válido; si no, se conserva el que se completó en los tickets.
   - Está en el Excel y no en la base: se agrega.
   - Está en la base y no en el Excel:
     - Tiene tickets, es técnico o tiene historial: pasa a **pasivo** (no se borra, para no perder la historia de sus tickets).
     - No tiene nada: se elimina.
   - Un pasivo que vuelve a aparecer en un Excel nuevo se reactiva solo.
5. **Freno contra errores:** si el Excel trae mucho menos personal que la base (por ejemplo, menos del 80 %), no se aplica sin una confirmación extra. Así no se vacía la base por cargar un archivo equivocado o incompleto.
6. **Registro de cada carga** (fecha, archivo, administrador y los conteos) y el detalle de quién entró, quién pasó a pasivo y quién se eliminó. Sirve para el resumen que pidió el ingeniero.
7. **Recordatorio:** si la última carga tiene más de 6 meses (valor en `configuracion`), al administrador le sale un aviso "Ya toca actualizar el escalafón".

**En la base** (migración 021), las reglas las cumple la base, como siempre:
- `personal`: columnas `activo` y `pasivo_desde`.
- La base **no deja registrar un ticket** a una persona pasiva, aunque la pantalla falle. En Altas sale: "Esta persona ya no consta en el escalafón y no puede generar tickets".
- Tablas `cargas_escalafon` y `cargas_escalafon_detalle`, y la función que aplica la carga.

**Código del equipo** (migración 022):
- `tickets.equipo_codigo`: opcional, se guarda en mayúsculas y sin espacios, con índice. Si no tiene sticker, se deja vacío o "S/N".
- Un lector de código de barras escribe como un teclado, así que sirve el mismo campo: se apunta al sticker y se llena solo.
- Más adelante, el módulo 2 tendrá su tabla de bienes con ese mismo código, y los tickets quedarán unidos al equipo sin cambiar nada.

**Revisión para que funcione bien por años** (hecha el 2026-10-28 en la base de casa):
- **Tamaño:** `personal` ocupa 1 MB con 8.113 personas. Aunque se registren miles de tickets por año, la base no llega a decenas de MB en 2 años. PostgreSQL maneja millones de filas: el tamaño no es el riesgo.
- **Índices:** los de `tickets` (cédula, estado, fecha y categoría) y los de los historiales están bien para las búsquedas actuales. Con la 021 y la 022 se agregan los que hagan falta (pasivos y código del equipo).
- **Los riesgos reales y su freno:**
  | Riesgo | Freno |
  |---|---|
  | Cargar un Excel equivocado o incompleto | Vista previa y freno del 80 % |
  | 2 administradores cargando a la vez | Candado en la base |
  | Corte de luz a mitad de la carga | Una sola transacción |
  | Disco lleno por respaldos | Ya se borran los de más de 30 días; revisar el espacio del servidor |
  | Borrar a alguien con tickets | La base no lo permite (llave foránea) |
- **Servidor antiguo** (Windows 10 y 4 GB de RAM, según el ingeniero): alcanza para esta base. No hace falta ajustar PostgreSQL.

### Pendientes
- [ ] **Entrega final, base de datos (lo que falta en la oficina)**: el reemplazo ya esta hecho (`db/base_completa.sql`, 2026-12-01). En la oficina: 1) respaldo completo con datos, en el servidor y una copia afuera; 2) aplicar 066 y 067 de `DESARROLADORES/migraciones` y despues `db/usuario_app.sql`; 3) comprobar que su tabla `migraciones` llega a `067_prioridad`. Una base nueva sale de `db/base_completa.sql` (pasos en INSTALACION.md); una base con datos se recupera con su respaldo (`db/respaldos`).
- [x] Definir cierre del menu sobre la base ya probada (2026-11-01): ver `PLAN_CIERRE_MENU.md`.
- [ ] Ejecutar T2 a T7 de `PLAN_CIERRE_MENU.md`: precisar periodos, completar vistas/accesos reutilizando funciones, verificar cambios y reconciliar pendientes antiguos.
- [x] **Seguridad, prioridad alta** (2026-10-28, PC de casa): la app se conecta con `helpdesk_app`, `sandbox` activado, sin `window.electron`, ventanas nuevas negadas, remitente IPC revisado y clave de `config.json` cifrada.
- [ ] **Cambiar la clave GENERAL** antes del uso real: con el botón "Cambiar clave" de la app (la escribe Christopher; anotar el código de recuperación en papel).
- [ ] **Oficina y laptop de Rosa**: pasar a `helpdesk_app` (pasos en el Historial del 2026-10-28, "Seguridad de prioridad alta").
- [x] **Seguridad, prioridad media** (2026-10-28, PC de casa): TLS, respaldos cifrados con copia afuera y prueba de restauración, registro de ingresos, postgres solo local, plazos de conservación y `npm audit`.
- [ ] **Subir Electron de la 39 a la 45**: `npm audit` marca 2 fallas altas en la 39. Una es de ventanas emergentes, que la app ya niega todas; la otra es de su instalador. Probar toda la app después de subirla.
- [ ] **Confirmar con el ingeniero los plazos de conservación**: ingresos 12 meses, detalle del escalafón 24 meses y tickets sin borrar. **Por qué:** la LOPDP pide no guardar datos personales más de lo necesario, y el plazo lo decide la institución, no el programador. Se cambian en la tabla `configuracion`.
- [ ] **En la PC servidor (oficina)**, como administrador. Mientras no se hagan, la oficina sigue sin cifrado y sin respaldos protegidos: en casa ya funciona, allá no.
  1. `db/servidor/seguridad_servidor.ps1`. **Para qué:** que los datos (cédulas, tickets, claves) viajen cifrados por la red de la oficina. Sin esto, quien esté en la red con un programa espía los puede leer.
  2. `db/respaldos/guardar_clave_respaldo.ps1`. **Para qué:** guardar la frase con que se cifran los respaldos, para que quien se lleve una copia no pueda leer el escalafón. **Anotar la frase en papel, bajo llave:** si el servidor se daña, sin la frase los respaldos no se pueden abrir en otra PC.
  3. Poner `respaldo.copiaEn` en `config.json`. **Para qué:** hoy el respaldo queda en el mismo servidor; si ese disco se daña o entra un virus, se pierden la base y el respaldo juntos. La copia va a otra PC o a un disco externo.
  4. `db/respaldos/programar_respaldo.ps1`. **Para qué:** el respaldo se hace solo cada día y cada 4 semanas se prueba que se puede recuperar. Un respaldo nunca probado puede estar dañado sin que nadie lo sepa.
  5. Aplicar la migración 023 y `usuario_app.sql`. **Para qué:** crea en la base de la oficina el registro de ingresos y el borrado automático de datos vencidos.
  6. Copiar `servidor-ca.crt` a cada PC cliente y agregar `"ssl": { "ca": "servidor-ca.crt" }` en su `config.json`. **Para qué:** es la "cédula" del servidor; cada PC comprueba que se conecta al servidor verdadero y no a uno falso. Sin este archivo, las PC no se conectan cuando el cifrado esté activo.
- [ ] Pantalla para que el administrador vea el registro de ingresos (Fase 2, Administración).
- [ ] **Propuesta de seguridad (2026-10-29), esperando respuesta:** cerrar la sesión del administrador tras 15 minutos sin uso, y que "Abrir reporte" (`reportes:abrir`) abra solo los archivos que la app acaba de guardar. Son cambios pequeños.
- [ ] **Propuesta contra la copia del programa (2026-10-29), preguntar al ingeniero:** firma interna del instalador (certificado propio instalado en las PC de la oficina) y compilar a bytecode el proceso principal (`electron-vite`).
- [-] ~~**Seguridad, prioridad baja:** firmar el instalador y revisar la app con Electronegativity.~~ No se hace: el ingeniero decidió normas de forma normal, no formal (2026-10-29).
- [-] ~~**Preguntar al ingeniero** por el EGSI 3, el delegado de protección de datos y las normas de ciberdefensa.~~ Respondido (2026-10-29): es un módulo pequeño de uso interno de los técnicos; las normas solo como guía.
- [ ] Preguntar al ingeniero: ¿el servidor del fondo está en el dominio?
- [x] **Actualizar escalafón** (migración 021) y **código del equipo** en Altas (migración 022), programados y probados con una copia del escalafón (2026-10-28).
- [ ] Aplicar la 021, la 022 y `usuario_app.sql` en la **oficina** y en la **laptop de Rosa**, en orden (ver los comandos en "Puesta al día de la PC de casa").
- [ ] Probar en la app: Actualizar escalafón (con el administrador) y el código del equipo en Altas.
- [ ] Modificación: corregir el código del equipo de un ticket ya registrado (no se hizo: la 014 solo deja corregir el trabajo realizado).
- [ ] Pedir al ingeniero un Excel del escalafón nuevo (o el formato que entregará Desarrollo de Software) para probar la carga.
- [x] **Migración 009** aplicada en la oficina (2026-10-27), junto con la 015 que la necesita. "Actualizar datos" de Altas ya funciona. Falta en casa y en la laptop de Rosa (en orden, y luego `usuario_app.sql`).
- [ ] **Migración 012 (categorías Red, Soporte y Mantenimiento)**: aplicada en la laptop de Rosa (2026-10-23). Falta aplicarla en la oficina y en casa.
- [ ] **Decidir con Rosa:** si al solucionar "no hubo solución", ¿se espera el archivado de los 7 días y "Equipo devuelto" en Atención (como hoy), o en Solucionar se elige "No tiene solución" y se devuelve el equipo en ese momento? Relacionado con Bajas (equipos que nunca tendrán solución).
- [ ] **Migración 013 (al solucionar se entrega el equipo)**: aplicada en la laptop de Rosa (2026-10-23). Falta aplicarla en la oficina y en casa.
- [ ] **Migración 024**: registrar externos desde Altas. `personal.origen` y `personal.vigente` ya los creó la 021. Ver "Personas externas y actualización del escalafón".
- [ ] **Script para actualizar el escalafón** desde un Excel nuevo (semana 7), con resumen previo, validación y registro de cada carga.
- [x] **Decidido (2026-10-15):**
  - **Menú:** los nombres del ingeniero (Altas, Atención de incidencias, Modificación, Bajas, Consulta, Reportes) + Administración.
  - **Base de datos:** el "Diseño acordado de tickets" (6 estados, categorías, transiciones, historial) **+ el teléfono obligatorio** de Rosa.
- [x] Migración 001 del diseño acordado: `db/migraciones/001_tablas_iniciales.sql` + `usuario_app.sql`, con 11 pruebas. Aplicada en la PC de la oficina (2026-10-15).
- [x] **PC de Rosa (su laptop):** `git pull`, tablas provisionales borradas y `001_tablas_iniciales.sql` aplicada (2026-10-16).
- [x] **PC de Rosa:** `002_categoria_al_solucionar.sql`, `003_reservar_numero.sql` y `004_agregar_tecnico.sql` aplicadas (2026-10-16).
- [ ] **PC de Rosa:** correr `usuario_app.sql` (falta elegir la clave de `helpdesk_app`). Sin ese usuario, `npm run test:db` da 12 de 22: la primera prueba que lo necesita aborta la transacción y arrastra a las demás.
- [x] **PC de casa (Cris):** `001_tablas_iniciales.sql` y `usuario_app.sql` aplicadas; `npm run test:db` 11 de 11 (2026-10-15).
- [x] **PC de casa (Cris):** migraciones 002 a 020 y `usuario_app.sql` aplicadas; `npm run test:db` 70 de 70 (2026-10-28).
- [x] **PC de Rosa:** `005`, `006`, `007`, `008` y `010` aplicadas e imágenes cargadas con `node db/imagenes/cargar_imagenes.mjs` (2026-10-23). La `009` no, igual que en la oficina.
- [x] Migración 006 (equipo en Altas, archivado de pendientes y avisos) aplicada en la PC de la oficina (2026-10-19).
- [x] Migración 005 (plazo desde que se recibe el equipo) aplicada en la PC de la oficina (2026-10-19).
- [x] Migración 002 (categoría al solucionar) aplicada en la PC de la oficina (2026-10-16).
- [ ] Cambiar la conexión de la app de `postgres` a `helpdesk_app`.
  - Ojo en casa: `helpdesk_app` tiene `search_path = prueba` (lo puso el prototipo 1). Antes del cambio: `ALTER ROLE helpdesk_app IN DATABASE "HelpDesk" RESET search_path;` (deja de funcionar el prototipo 1).
- [ ] Altas: falta la parte visual de los datos del equipo opcional (tipo, marca/modelo, serie) y "equipo recibido en TICs". La base ya los tiene (tarea de Rosa).
- [x] Atención de incidencias: pantalla, panel, acciones, archivado automático y tiempo real (2026-10-16).
- [x] Pantalla Modificación, solo visual (Rosa, 2026-10-16): lista con buscador por cédula y corrección del "Trabajo realizado". Rama `rosita-pantallas`.
- [x] Modificación por número de orden en vez de cédula (Rosa, 2026-10-22). Rama `rosita-modificacion`, unida directo a `main` a pedido de Rosa; falta que Christopher la revise.
- [x] Modificación conectada a la base (2026-10-23, migración 014): trae la orden por su número, corrige el "Trabajo realizado" (= `solucion`) de los solucionados y reactiva archivados y solucionados.
- [ ] IPC y pantalla de Bajas.
- [ ] Si una migración nueva agrega lo que tiene la hoja "Orden de trabajo" y aún no está en la base (observaciones, supervisor, jefe del Dpto. TIC). Ver la entrada "Pantalla Modificación" del 2026-10-16.
- [x] Modificación trae la orden real por su número o por cédula (2026-10-23, con las funciones de Consulta).
- [ ] IPC de Modificación para **guardar** el trabajo realizado y el técnico (ojo: un SOLUCIONADO es final y la base no deja cambiarlo).
- [x] Pantalla Bajas: dar de baja un ticket con motivo y lista de los dados de baja (Rosa, 2026-10-27). Rama `rosita-consulta-numero`.
- [x] Pantalla Reportes con Excel y PDF (Rosa, 2026-10-27). Falta ver con Christopher e ingeniero si quieren otros reportes (por reparto, tiempos de atención, gráficos).
- [x] Escudo del Ecuador y logo de la FAE en la orden de trabajo (imágenes de Rosa, 2026-10-27).
- [ ] Cargar `escudo_ecuador` y `logo_fae` en cada PC con `node db/imagenes/cargar_imagenes.mjs` (laptop de Rosa, oficina y casa de Christopher).
- [ ] Hablar con el ingeniero y Christopher sobre la hoja impresa de equipos dañados sin solución (su pedido del 2026-10-19).
- [ ] Decidir en qué columna va el "Trabajo realizado" y si una migración nueva agrega lo que tiene la hoja "Orden de trabajo" (observaciones, fechas de inicio y culminación, supervisor, jefe del Dpto. TIC). Ver la entrada "Pantalla Modificación" del 2026-10-16.
- [ ] **Números saltados** en Reportes o Consulta: lista de los números reservados y no usados (`ticket_reservas` con `usado = false`), con la PC y la hora. Sirve para auditoría ("¿por qué no existe el ticket 007?").
- [ ] (Solo si hay cortes de luz frecuentes) **Opción C**: guardar en la base el ticket a medias, para que al volver a abrir pregunte "Tiene el ticket N.º 007 sin terminar: ¿continuar?".
- [x] Técnicos: se agregan desde Atención escribiendo el nombre (migración 004). Ya no hace falta cargarlos antes. Hoy está "TÉCNICO DE PRUEBA" (`db/datos_prueba.sql`).
- [ ] Antes del uso real: borrar los tickets de prueba (002 y 005 en la oficina) y reiniciar la numeración.
- [ ] Reabrir un archivado **sin** equipo en TICs: hoy en Atención solo aparecen los archivados con equipo por devolver. **No va en Consulta**, que es solo para consultar (decisión de Rosa, 2026-10-23): decidir dónde (¿Modificación, que también debe reactivar?).
- [x] Pantalla Consulta conectada a la base, solo lectura (Rosa, 2026-10-23). Rama `rosita-consulta`; falta que Christopher revise `datos/consulta.ts` e `ipc/consulta.ts`.
- [ ] Semana 7: los dos instaladores (servidor con PostgreSQL por dentro + cliente) y los 3 candados (sección "Plan de instalación").
- [ ] Antes de generar cualquier `.exe` del proyecto real: arreglar `files` en `electron-builder.yml` y conectar con `helpdesk_app`.
- [x] Campo de cédula con dígito verificador y búsqueda en el escalafón: **probado por el usuario en pantalla, funciona** (2026-10-15).
- [x] Invitar a la compañera al repo: `RositaQuito` aceptó la invitación (2026-10-15) y tiene permiso de escritura.
- [x] **Rama `rosita` unida a `main`** (2026-10-15): menú, Altas que guarda, teléfono obligatorio y limpieza de la plantilla.
- [ ] Explicarle a Rosa el reparto: ella `src/renderer`, Christopher `db`, `src/main` y `src/shared`. Que trabaje en ramas está bien, pero se unen a `main` revisándolas juntos.
- [ ] Agregar **Administración** (desactivada) al menú de Rosa.
- [ ] Pantallas: Login, NuevoTicket, panel admin, tabla de tickets, gráficos, informe imprimible.
- [x] Reemplazar `App.tsx` de plantilla por el menú y las pantallas vacías (semana 1, compañera, 2026-10-15).
- [ ] Rutas protegidas por rol con `RutaProtegida` (cuando exista el login, Fase 2).
- [x] PC de la compañera conectada a GitHub: la carpeta del ZIP se convirtió en repositorio con `origin` (2026-10-15).
- [x] Pantalla Registro + IPC `personal:buscar` y `tickets:registrar` (2026-10-15).
- [ ] Probar el registro de un ticket real en la demo y luego vaciar `tickets` si fue de prueba.
- [ ] Handlers IPC de atención (semana 3) en `src/main/ipc/`.
- [x] `validarCedula`: se quitó la regla del tercer dígito < 6, que rechazaba 3 cédulas reales `096…`.
- [x] `npm run typecheck` pasa y `npm run lint` da 0 errores (PC de la oficina, 2026-10-13).
- [x] Tablas de la semana 1 creadas y probadas en el esquema `prueba2` (`pruebas/db/prueba2.sql`).
- [x] Prueba de red 2 (`pruebas/HelpDesk_Prueba2`) funcionando en esta PC: `npm test` 5 de 5.
- [x] Prueba 2 en 2 PCs de la oficina: la laptop por Wi-Fi se conecta sola (búsqueda automática); los tickets y estados llegan en vivo.
- [ ] Revisar `prueba2` con el ingeniero (estados, campos del ticket) y luego pasarlo a `public` como migración `001_...sql`.
- [ ] Revisar a mano 9 teléfonos raros del escalafón (ORD. 181, 1061, 1103, 1294, 2586, 3639, 4739, 6377, 7838).
- [x] Prototipo multi-PC: base lista y pruebas automáticas pasan.
- [x] Probado con 2 ventanas en la misma PC: el ticket aparece en ambas.
- [x] Firewall 5432 abierto para la red local.
- [x] **Probado en 2 PCs reales**: ticket creado en una aparece solo en la otra, también el cambio de estado.
- [ ] Instalar el 0.2.0 en la PC de escritorio.
- [ ] Mostrar el prototipo al ingeniero y aclarar las preguntas abiertas (offline, estados, numeración, etc.).
- [ ] Tarea 2: pasar multi-PC al proyecto real (tickets en `public`, migraciones, borrar esquema `prueba`).
- [x] Repo subido a GitHub (privado): `Christopher-Armas/HelpDesk-FAE`.
- [ ] Invitar al ingeniero (si quiere) en Settings → Collaborators. La compañera ya está.

### Fallos humanos y de entorno (lista de control, 2026-10-23, constante del proyecto)
Lo que un usuario puede hacer sin querer, o lo que puede pasar en la oficina, y que no debe romper el sistema. ✅ cubierto · ⏳ pendiente. Revisar esta lista antes de instalar.

**1. Teclado, mouse y ventana**
- ✅ Abrir el código (Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C, F12): bloqueado en el instalado (`bloqueos.ts`).
- ✅ Menú de Electron con Alt: quitado en el instalado.
- ✅ Recargar con F5 o Ctrl+R (perdería el ticket a medias), cerrar con Ctrl+W, Ctrl+U, Ctrl+P, Ctrl+F: bloqueados en el instalado.
- ✅ Zoom (Ctrl +/-, Ctrl+rueda, pellizco): bloqueado en el instalado.
- ✅ Arrastrar un archivo a la ventana: no pasa nada.
- ✅ Ventana demasiado chica: mínimo 1024 x 700.
- ✅ Abrir la app dos veces: se trae al frente la que ya estaba.
- ✅ Doble clic en Registrar o Solucionar: confirmación y botón "cargando".

**2. Datos mal escritos**
- ✅ Cédula equivocada (dígito verificador), teléfono incompleto, campos vacíos o con solo espacios (pantalla, proceso principal y base).
- ⏳ Persona que no está en el escalafón: migración 021.
- ✅ Directoría o sección mal escrita (BAMAS / VAMAS): aviso "¿Quiso decir…?" al agregar, y el administrador renombra o une (019).
- ⚠️ **Antes del uso real: cambiar la clave temporal GENERAL** del administrador (está escrita en la migración 018).
- ⏳ Escalafón desactualizado: migración 009 de Rosa, sin aplicar.

**3. Varias PCs a la vez**
- ✅ Dos PCs cambian el mismo ticket: "Otra PC ya cambió este ticket".
- ✅ Número repetido: lo reserva la base.
- ✅ PC con la hora mal: las fechas las pone el servidor.
- ⏳ PCs con versiones distintas de la app: que la app revise la versión al abrir.
- ⏳ Dos PCs instaladas como servidor: ver "Plan de instalación".

**4. Red, base y energía**
- ✅ Servidor apagado o red caída: franja roja "Sin conexión con el servidor", reconexión sola y aviso al volver (`conexion.ts`, `AvisoConexion.tsx`). La app ya no se cierra de golpe por ese error.
- ✅ Corte corto de red: los avisos en tiempo real reconectan cada 5 segundos.
- ✅ Respaldo automático diario de la base (`db/respaldos/`).
- ⏳ Copiar los respaldos fuera de la PC servidor (USB u otra PC): si se daña ese disco, se pierden la base y los respaldos.
- ⏳ Corte de luz con un ticket a medias: el número queda saltado ("Opción C").
- ✅ Cerrar la app con un ticket a medias: pregunta antes.
- ⏳ PC con poca memoria (la de la oficina tiene 3,8 GB): revisar el consumo en el instalado.

**5. Seguridad y permisos**
- ✅ Borrar tickets: la app no tiene permiso.
- ⏳ La app se conecta con `postgres`: cambiar a `helpdesk_app`.
- ⏳ Editan o borran `config.json`: lo resuelve el instalador.
- ✅ Imagen con código: la base la rechaza (007).
- ✅ "Editor desconocido" al instalar: anotado; falta un certificado.

**6. Fallos internos**
- ✅ La pantalla queda en blanco: se vuelve a abrir sola.
- ⏳ Registro de errores en un archivo, para saber qué pasó.

---

## Historial

### 2026-12-10 (PC de la oficina) - Paquete completo para Desarrollo de Software (version 1.1.10)
- Pedido de Christopher: un paquete limpio para que los ingenieros de Desarrollo de Software lo suban a su servidor o nube y, si deciden, lo lleven a su portal web. Solo la version actual, sin historial de git.
- `dist/HelpDesk-TI-1.1.10-Desarrollo-de-Software(.zip)`: `1_CODIGO_FUENTE` (de `preparar_entrega.mjs`, con `db/migraciones` 001 a 085 y `docs/guias` ARQUITECTURA, INSTALACION y PASO_A_LA_WEB), `2_INSTALACION` (paquete CLIENTES/SERVIDOR con los manuales nuevos), `3_MANUALES` (usuario, tecnico, SRS, hoja de claves), `LEEME.md` (que es, como ponerlo en marcha, compilar y pasar a la web) y `SHA256SUMS.txt`. 520 archivos, 167 MB comprimido. Revisado: sin referencias internas, claves, respaldos ni cedulas. Copiado a la flash (E:).
- Guias al dia: version 1.1.10, migraciones hasta la 085, la siguiente la 086; PASO_A_LA_WEB 2.4 dice que el reparto de trabajo (076) ya esta hecho.

### 2026-12-10 (PC de la oficina) - Manuales actualizados a la version 1.1.10
- Manual de usuario: informe tecnico con siglas en la hoja y numero por siglas, tambien para tecnicos (Registro solo administrador); selector Reparto en las pantallas de equipos (todos, con parque cargado y vacios); Parque informatico en su pantalla; Equipos sin responsable con ubicacion y custodio anterior; carga inteligente del parque (sin codigo, responsables por confirmar, directorias del archivo); Siglas del informe en Administracion; aviso al salir del escalafon sin aplicar; franja roja si la base va atrasada.
- Manual tecnico: version 1.1.10 en la portada; migraciones 001 a 085 y su carpeta real (DESARROLADORES/migraciones, no db/migraciones); `src/shared/versionBase.ts`; apartado 11.3 (directorias por reparto, carga inteligente, siglas del informe); base atrasada en Respaldos y actualizaciones y en Solucion de problemas.
- Generados con el paquete `docx` 9.16.2 instalado aparte (NODE_PATH), sin capturas nuevas: las 44 y 11 imagenes de antes se conservan.
- Paquete de instalacion 1.1.10 rearmado con los manuales nuevos y copiado a la flash (E:\HelpDesk_TI_1.1.10).

### 2026-12-10 (PC de la oficina) - Aviso si la base va atrasada respecto de la app
- A Rosa le salio "no existe la funcion proximo_informe_siglas(unknown, smallint)" al guardar un informe: su laptop tiene el codigo nuevo y su base no tiene la 084 (estaba en la 070 el 2026-12-03).
- `src/shared/versionBase.ts` (`MIGRACION_NECESARIA`: numero 85 y la funcion `aplicar_inventario(integer,boolean,jsonb)`). Canal `base:estado` (conexion.ts): revisa si existe esa funcion (lo ve cualquier usuario, aunque la base sea vieja) y, si puede, lee hasta que migracion llega. `AvisoConexion.tsx` muestra al entrar una franja roja: que actualizacion necesita, cual tiene el servidor y que avisen a TICs.
- `erroresConexion.ts`: si igual falla por una funcion, tabla o columna que no existe (42883, 42P01, 42703), se dice que la base no esta al dia en vez del texto de PostgreSQL.
- `db/usuario_app.sql`: `GRANT SELECT ON migraciones` para que la app lea el numero. Aplicado en la oficina.
- LEEME de migraciones: paso 5, subir `MIGRACION_NECESARIA` con cada migracion que use el codigo.
- Laptop de Rosa: respaldo, aplicar en orden las migraciones que le faltan (desde la 071 hasta la 085, comparando con su tabla `migraciones`) y `db/usuario_app.sql`.
- Verificado: tipos y lint sin errores; la revision como `helpdesk_app` en la base de la oficina da al dia (85).

### 2026-12-10 (PC de la oficina) - Reparto grande y a la izquierda en las pantallas de equipos, con parques cargados y vacios
- Pedido de Christopher despues de cargar el Excel de COEDMA con COED (67 equipos nuevos, 33 con cedula, 34 con el nombre del Excel por confirmar, 21 directorias propias de COED).
- Componente `FiltroReparto`: selector grande arriba a la izquierda con la etiqueta Reparto. Primero "Todos los repartos" con el total; despues "Con parque cargado" (cada reparto con sus equipos en uso) y "Sin parque, vacios". Al lado, cuantos repartos hay de cada tipo. En Control de equipos, Parque informatico, Rastreo, Consulta de equipos y Equipos sin responsable (este antes no tenia filtro de reparto).
- Canal `equipos:parque-repartos` (`parqueDeRepartos`): equipos en uso por reparto, tambien los que no tienen.
- Cargar parque informatico: la lista de repartos separa cargados y vacios con sus equipos. Reporte de equipos: dice cuantos repartos tienen parque y cuantos estan vacios.
- Carga: "No", "No tiene", "Sin marca" en la marca o el modelo es vacio. En la oficina quedaron 5 equipos de COED con marca "NO" de la carga anterior (sin limpiar).
- Verificado: tipos y lint sin errores. Falta ver las pantallas.

### 2026-12-10 (PC de la oficina) - Carga inteligente del parque informatico (085, version 1.1.10)
- Pedido de Christopher con el Excel de COEDMA (68 equipos, sin cedulas ni directoria, "No" en el codigo del bien). Simulado con el escalafon de la oficina: antes entraban 50 (17 filas "No" se tomaban como el mismo codigo); ahora entran 67 (falla solo la fila 27, codigo 6740733 repetido de verdad en el archivo).
- Por indicacion del ingeniero se carga con el reparto COED (ahi esta el personal en el escalafon), aunque BAMAS lo absorba.
- Lectura (`inventario.ts`): "NO", "NO TIENE", "SIN"... no son codigo; un codigo sin cifras es una nota (queda en otros datos); "Si/No Dominio FAE" es AGREGADO/PENDIENTE; "SIN USO...", "SIN USUARIO ACTUAL..." no son personas (nota en otros datos); "SIN" o "N/A" en directoria o seccion es vacio. Un equipo sin codigo, serie, MAC, nombre ni IP entra si la fila trae al menos 2 datos que lo describen.
- Responsable (`buscarResponsable`): seguro solo si queda una persona vigente con el mismo grado y del reparto de la carga; si no, hasta 5 personas posibles (otro grado, otro reparto, varias o una letra de diferencia: JHONN/JHON, RRIERA/RIERA). Con COEDMA: 33 seguros, 27 por confirmar, 7 sin responsable. `cruzarResponsable` queda igual (sus pruebas).
- Migracion 085: `directorias.reparto_id` (null = generales de la sede; unico por reparto y nombre), `agregar_directoria_reparto`, `renombrar_directoria` revisa el nombre dentro del reparto; `inventario_nuevo.candidatos` y `responsable_dudoso`; `preparar_inventario` reconoce al equipo sin identificar por responsable, marca y procesador dentro del reparto; `revisar_carga_inventario`, `elegir_responsable_inventario` y `aplicar_inventario(carga, mover, directorias)` que crea las directorias propias del reparto.
- Sin directoria en el archivo, la seccion es la unidad; las directorias se reconocen con las propias del reparto y con las generales solo si el reparto ya las usa (la sede). Asi FINANZAS de COED no se toma por la de la sede.
- Pantalla: vista previa con "Responsables por confirmar" (se elige entre las personas posibles o se deja vacio) y "Directorias del archivo que no estan en el catalogo" (crear con la abreviatura propuesta, EDUMIL, CULFIS..., usar una que existe o no poner). `RevisionCarga.tsx`.
- `db/base_completa.sql` regenerada (base_completa 084 + 085) y comprobada en una base vacia con `db/usuario_app.sql`. Aplicada en la oficina con respaldo previo (`antes_085_*.backup`).
- Verificado: tipos y lint sin errores; simulacion del Excel de COEDMA con el codigo real. No se corrieron las pruebas. Falta probar la carga en la app.
- Pendiente: las pantallas que eligen directoria (personas, ficha del equipo) muestran todas sin decir de que reparto son.
- En casa: pull, respaldo, migraciones 084 y 085 y `db/usuario_app.sql`.

### 2026-12-10 (PC de la oficina) - Siglas del informe tecnico (084), aviso al salir del escalafon y ubicacion de equipos sin responsable (version 1.1.9)
- Oficina puesta al dia: pull hasta f4435b8 y migraciones 081 (equipos libres), 082 y 083 + `db/usuario_app.sql`, con respaldo previo. El commit local de la oficina del 9 (081 vieja del informe) quedo en la rama local `respaldo-oficina-2026-12-09`: casa lo rehizo como 082. En la base de la oficina sigue anotada la 081 vieja; la 082 reemplaza su funcion.
- Escalafon del Excel del 1-dic aplicado en la oficina el 2026-12-10 a las 08:23, despues de comprobar que los numeros cuadraban.
- Pedido de Christopher: con un Excel del escalafon revisado sin aplicar, salir de la pantalla (menu, Administracion, campana, cerrar sesion o la X de la ventana) pregunta y deja Cancelar para quedarse. Si sale, la carga de paso se descarta. `App.tsx` (`irA`, `confirmarSalida`), canal `pantalla:pendiente` en el proceso principal.
- Pedido de Christopher: Equipos sin responsable muestra la directoria y la seccion que el equipo ya tenia (no se pierden al liberar el equipo; la columna Ubicacion solo mostraba el texto viejo del inventario).
- Migracion 084 (pedido de Christopher): las siglas del numero del informe tecnico se escriben en la hoja; el numero sigue la secuencia de esas siglas en el ano (sin informes con esas siglas empieza en 0001). `emitir_informe_siglas` (con candado por siglas y ano) y `proximo_informe_siglas`. `repartos.siglas_informe`: salen solas en la hoja de quien trabaja en ese reparto y, si el reparto no tiene, quedan las primeras que se usen. Pantalla nueva Administracion > Siglas del informe (`/siglas-informe`). Los tecnicos tambien hacen informes; el Registro de informes sigue solo para el administrador. Las funciones de la 046 y la 083 se conservan para las PCs con la version anterior.
- `db/base_completa.sql` regenerada (base_completa 083 + 084) y comprobada en una base vacia con `db/usuario_app.sql`.
- Verificado: tipos y lint sin errores. No se corrieron las pruebas. Falta probar en la app el aviso del escalafon y el informe con siglas.
- En casa: pull, respaldo, migracion 084 y `db/usuario_app.sql`.

### 2026-12-10 - Registro de informes tecnicos (083) y nada recordado por PC
- Migracion 083: `informes_tecnicos` guarda tambien `para`, `firma`, `equipos` y `usuario`; nueva `emitir_informe_tecnico` de 8 datos (llama a la de 4). Los informes de antes quedan sin esos datos.
- Informe tecnico > Registro de informes: lista de los emitidos con numero, fecha, asunto, equipos, firma, PARA y quien lo genero, con buscador (`reportes:informes-emitidos`, solo administrador).
- El informe ya no recuerda nada en cada PC: borra el localStorage `informeTecnico`. PARA sale de la base (082); la firma empieza vacia y se elige entre los tecnicos habilitados.
- En casa se quitaron de `configuracion` los textos de prueba `informe_para_nombre` y `informe_codigo`. Respaldo previo: `HelpDesk_2026-12-10_0001`.
- Verificado: tipos, lint sin errores, 174 pruebas, 169 de base, base_completa = 082 + 083. Falta ver la pantalla.
- Despues: Parque informatico sale de Control de equipos a su pantalla (`/parque-informatico`, tarjeta en Inventario de equipos y opcion del menu, con filtro de reparto; ver un equipo abre su ficha en Control de equipos). Cuentas de TICs: Nuevo administrador y Nuevo tecnico como tarjetas grandes con dibujo (`nuevo-administrador.svg`, `nuevo-tecnico.svg`). Pendiente: actualizar el manual de usuario con estos cambios.

### 2026-12-09 - Informe tecnico: codigo, PARA y firma sin escribirlos cada vez (082)
- En la oficina el informe salio con Nro. y PARA vacios: se recordaban solo en la PC donde se escribieron (localStorage). Ningun cambio del codigo de hoy los borra; lo probable es otra PC, otro usuario de Windows o una reinstalacion.
- Migracion 082: `guardar_firma_informe` tambien guarda `informe_codigo`, `informe_para_nombre` e `informe_para_cargo`. Cada informe exportado los guarda (`firmas:recordar-datos-informe`) y el siguiente, en cualquier PC, sale con ellos.
- Pedido del usuario: quien firma se elige entre los tecnicos habilitados (`firmas:tecnicos-informe`, `tecnicos.activo`) y se llenan nombre y grado; no sale en el PDF. Se quito de Pies de firma la tarjeta del informe tecnico (080): quedan Supervisor y Jefe.
- Pedido del usuario: el Nro. no se pide. El codigo sale solo como FA-JI-H (el del modelo de TICs) y el nombre de PARA es opcional: sin el, el PDF lleva solo el cargo.
- Despues: el codigo queda fijo y sin campo (`CODIGO_INFORME`); el numero sigue la secuencia del ano de `numeracion_informes`. El nombre de PARA real no esta en el repo ni en esta PC (solo en el localStorage o los PDF de la oficina y en el modelo que tiene Rosa): pendiente recuperarlo.
- Verificado: tipos, lint sin errores, 174 pruebas, 169 de base, base_completa = 081 + 082. Falta probar la pantalla.

### 2026-12-09 - Escalafon: equipos sin responsable y nombre en las filas con error (081, version 1.1.8)
- Error de la oficina al aplicar el escalafon: "update o delete en personal viola la llave foranea equipos_responsable_cedula_fkey". Quien ya no constaba y no tenia tickets se eliminaba, aunque seguia como responsable de un equipo; la carga entera se cancelaba.
- Migracion 081 (pedido del ingeniero): `persona_con_historia` tambien cuenta equipos y movimientos, asi esa persona queda NO VIGENTE. Los equipos activos de quien ya no consta o pasa a otro reparto quedan sin responsable, con su movimiento (`pc` = `ESCALAFON n`) y la nota en el detalle de la persona. Si el equipo ya esta en el reparto nuevo, se queda con la persona. Los dados de baja no se tocan.
- `equipos_que_quedan_libres(carga)`: antes de aplicar, los que se van a liberar; despues, los que se liberaron. La pantalla los muestra antes de aplicar y en "Ver detalle".
- Filas con error del Excel: ahora muestran el nombre de la fila o, si falta, el de la base.
- Verificado: tipos, lint sin errores, 174 pruebas, 169 de base (con una nueva del caso), base_completa regenerada e igual a base_completa 080 + 081, simulacion en una copia de la base de casa. Aplicada en casa con respaldo previo. Falta probar la pantalla con un Excel y aplicarla en la oficina: respaldo, 081 y `db/usuario_app.sql`.

### 2026-12-09 (PC de la oficina) - Firma del informe tecnico en Pies de firma (migracion 080), buscar al tecnico nuevo y cedula que carga el nombre

- Pedidos de Christopher.
- **Nuevo tecnico** (Usuarios y claves): la cedula se reemplaza por `CampoCedula`, que busca por cedula o por apellidos. Al elegir, se llenan el grado y el nombre, la cedula y el correo.
- **080** (`DESARROLADORES/migraciones/080_firma_del_informe_tecnico.sql`):
  - `guardar_firma_informe(clave, valor)` para `informe_firma_nombre`, `informe_firma_grado` e `informe_firma_cargo` en `configuracion`;
  - EXECUTE para `helpdesk_app`. Aplicada en la oficina con respaldo `antes_080_20261209_1128.backup`.
  - `base_completa.sql` regenerada (001-079 mas la 080) e identica.
- **Firma del informe tecnico:**
  - canales `firmas:informe` y `firmas:guardar-informe` (administrador);
  - en Pies de firma, tarjeta "Pie de firma: Informe tecnico" con buscador de personas, grado, nombre y cargo;
  - el informe tecnico la toma al abrirse y se puede cambiar solo para ese informe. El numero del informe no se toco.
- **Pies de firma** de la orden: al escribir una cedula valida en la casilla de cedula se cargan el grado y el nombre del escalafon, como en la hoja.
- Tipos y lint sin errores.

### 2026-12-09 (PC de la oficina) - Nuevo tecnico pide el correo si no lo tiene

- Pedido de Christopher: al registrar un tecnico, que pida el correo si no tiene.
- `Usuarios.tsx`: si la cedula del tecnico nuevo esta en el escalafon y esa persona no tiene correo, el campo "Correo institucional" es obligatorio (aviso "No tiene correo registrado: escribalo para continuar") y no deja crear el tecnico sin el. Se guarda tambien en el escalafon, como antes. Si ya tiene correo, sigue siendo opcional cambiarlo.

### 2026-12-09 (PC de la oficina) - Lo escrito en la hoja se guarda (migracion 079) y firma del tecnico solo si el reporte es de uno

- Pedido de Christopher: en Modificacion, marcar algo en la hoja (por ejemplo "Cableado" en repuestos) no dejaba guardar, porque esos recuadros eran solo para imprimir. Ahora se guarda cualquier cosa.
- **079** (`DESARROLADORES/migraciones/079_datos_de_la_hoja.sql`):
  - `hoja_orden_datos(ticket_id, datos jsonb {campo: valor}, actualizado_en, actualizado_por)`;
  - `guardar_hoja_orden(ticket, datos, quien)`: reemplaza; descarta claves raras y vacios;
  - SELECT y EXECUTE para `helpdesk_app`.
  - Aplicada en la oficina con respaldo `antes_079_20261209_1058.backup`. `base_completa.sql` regenerada (001-078 mas la 079) e identica. Probada en la base real dentro de un ROLLBACK.
- **Programa:**
  - `datos/hojaOrden.ts` (`hojasGuardadas`, `guardarHoja`); canales `hoja-orden:leer` y `hoja-orden:guardar` (este ultimo limitado al reparto del tecnico);
  - `reportes:ordenes` imprime con lo guardado y encima lo escrito; `reportes:vista-ordenes` (solo ver) muestra lo guardado.
- **Modificacion:**
  - al abrir, carga lo guardado y redibuja la hoja;
  - cualquier cambio en la hoja activa "Guardar cambios" y se guarda; en un solucionado, sin tocar el trabajo ni la categoria si no cambiaron;
  - Cancelar vuelve a lo guardado.
- Pedido de Christopher: firma del tecnico en los reportes solo si el reporte es de un tecnico.
  - `firmasHtml(tecnico)`: el reporte de tickets lleva la firma del tecnico (nombre y C.I.) si todos los tickets impresos son de un mismo tecnico; si hay varios, sin esa firma.
  - El informe del mes o del trimestre y el reporte de equipos van sin firma de tecnico.
  - Supervisor y jefe siempre.
- Tipos y lint sin errores.

### 2026-12-09 (PC de la oficina) - Nombres en las firmas de los reportes y dar de baja desde Modificacion y Atencion

- Pedido de Christopher: nombres de los responsables en los informes del mes y en todos los reportes en PDF.
  - `reportes.ts`, `firmasHtml()` reemplaza las firmas en blanco (`FIRMAS_HTML`) en `htmlReporte`, `informePdf` y `equiposPdf`.
  - Tecnico: quien genera el reporte, si es tecnico, con su cedula. Un administrador no tiene cedula y deja la linea en blanco.
  - Supervisor y jefe de departamento: con su C.I., desde Firmas de la orden (`leerFirmasOrden`). En la oficina: SUBS. CAJAMARCA YUNGA MARCO OSWALDO y CAPT. ANALUISA GUERRERO LUIS MARCELO.
  - Lo que falte queda para escribir a mano.
- Pedido de Christopher: dar de baja un ticket desde Modificacion y Atencion tecnica.
  - `components/BotonDarDeBaja.tsx` tiene las mismas reglas que Bajas: solo el administrador, solo ESPERANDO ATENCION o SIENDO ATENDIDO, motivo obligatorio, confirmacion y `anularTicket`.
  - En Modificacion va en las acciones de la orden y despues se vuelve a leer la orden.
  - En Atencion tecnica va en la cabecera del ticket; despues se recarga la bandeja y se cierra.
- Tipos y lint sin errores; pruebas del programa pasan.

### 2026-12-09 (PC de la oficina) - Modificacion guarda el equipo en TICs sin todos los datos

- Pedido de Christopher: que Modificacion deje guardar sin llenar todos los campos.
- Equipo en TICs de un ticket abierto: "Quien deja el equipo" y "Modelo del equipo" pasan a ser opcionales en la pantalla y en `modificacion:guardar-abierto`. Si se escribe a la persona, su cedula se sigue validando. `guardarAbierto` guarda los vacios como NULL, lo que permiten las restricciones de `tickets`.
- Se mantiene:
  - un ticket SOLUCIONADO exige trabajo realizado, falla encontrada y categoria, por la restriccion de la base;
  - en la hoja solo se rechaza una C.I. mal escrita en las firmas; vacias ya se podian dejar.
- Tipos y lint sin errores.

### 2026-12-09 (PC de la oficina) - Altas lleva al Control de equipos y buscador en Usuarios y claves

- Pedidos de Christopher:
  - Altas, debajo de la ficha del equipo elegido: boton "Abrir en Control de equipos". Abre el Panel con la ficha de ese equipo (estado `buscar`, `abrirId`, `desdeAltas`) para corregir, cambiar custodio, dar de baja o eliminar; Altas se conserva.
  - Usuarios y claves: buscador "Buscar por nombre" en las pestanas de tecnicos y administradores. Filtra mientras se escribe, sin importar mayusculas ni tildes; tambien la cedula del tecnico y el usuario del administrador.
- Tipos y lint sin errores.

### 2026-12-09 (PC de la oficina) - TIC-00072 corregido, bajas fuera del Rastreo y eliminar equipos (migracion 078)

- **TIC-00072** (escritorio ULTRATECH, de la matriz, de MAYO CATI LISANO):
  - se habia asignado por error a SPNR POZO GUDINO SHETHERY JAVIER en pruebas el 2026-11-30, y hoy se le dio baja "ERA UNA PRUEBA";
  - con respaldo `antes_corregir_TIC00072_20261209_0944.backup`, se paso a ACTIVO y se devolvio a MAYO CATI LISANO con un CAMBIO DE CUSTODIO de correccion; el historial queda completo.
- **Rastreo** (`rastreo:consultar`): los equipos de baja no se rastrean ni cuentan como de la persona. Siguen en el Panel y en su historial. Altas y el portal ya los excluian.
- **078** (`DESARROLADORES/migraciones/078_eliminar_equipo.sql`):
  - tabla `equipos_eliminados`: fila entera, movimientos e historial en JSON, motivo, quien y cuando;
  - `eliminar_equipo(id, motivo, admin)`: solo maestro, motivo obligatorio, sin tickets. Borra el equipo, sus movimientos e historial, y suelta `inventario_nuevo`.
  - Permiso en `usuario_app.sql`. Aplicada en la oficina con respaldo `antes_078_20261209_0949.backup`.
  - `base_completa.sql` regenerada (001-077 mas la 078) e identica. Probada en una base temporal: elimina y registra; rechaza sin maestro y sin motivo.
- **Programa:**
  - canal `panel-equipos:eliminar` (exigirMaestro, registro de actividad);
  - boton rojo "Eliminar del parque" en la ficha del equipo, solo para el maestro, con motivo obligatorio.
- Tipos y lint sin errores.

### 2026-12-09 (PC de la oficina) - Quitar de la lista una cuenta del portal (migracion 077)

- Pedido de Christopher: que dos cuentas del portal no aparezcan en la lista, sin borrarlas. Primero se borraron por error y se restauraron del respaldo `D:/Respaldos_HelpDesk/antes_borrar_cuentas_portal_20261209_0858.backup` (mismos id y claves).
- **077** (`DESARROLADORES/migraciones/077_quitar_cuenta_del_portal.sql`):
  - `usuarios_solicitantes.quitada_en` y `quitada_por`;
  - `listar_solicitantes()` sin las quitadas;
  - `habilitar_solicitante()` las devuelve a la lista;
  - `quitar_solicitante(id, quien)` desactiva y oculta. La habilitacion por grupos no reactiva las quitadas.
- Permiso en `usuario_app.sql`. Aplicada en la oficina con respaldo `antes_077_20261209_0901.backup`.
- `base_completa.sql` regenerada (001-076 mas la 077) y comprobada identica.
- Canal `usuarios:quitar-solicitante` (administrador, queda en el registro de actividad).
- Boton rojo "Quitar de la lista", con confirmacion, en Cuentas del portal.
- En la oficina se quitaron 1726052374 (ARMAS) y 1712722527 (POZO GUDINO HAIDEE).
- Tipos y lint sin errores; 342 pruebas pasan.

### 2026-12-08 (PC de la oficina) - Entrega sin guias en texto ni archivos locales de herramientas

- Pedido de Christopher: en lo entregado solo lo del programa.
- Movidos a `DESARROLADORES/docs`:
  - `ARQUITECTURA.md`, `COMO_USAR_HELPDESK.md`, `INSTALACION.md` y `PASO_A_LA_WEB.md`;
  - `db/imagenes/README.md`, renombrado `IMAGENES.md`.
- En `docs/` quedan solo los manuales Word. `README.md` de la raiz reescrito: apunta a los manuales, la instalacion, la compilacion, la estructura y la verificacion.
- `scripts/preparar_paquete_instalacion.mjs`:
  - ya no copia guias `.md` ni crea `EMPEZAR_AQUI.md`;
  - ya no lee `db/migraciones`, que se habia movido y lo hacia fallar.
- En la PC de la oficina:
  - se borraron `.claude/` y su linea en `.git/info/exclude`;
  - se limpio `dist/` (queda solo el instalador);
  - `DESARROLADORES/` y `docs/` quedan fuera con sparse-checkout, solo en GitHub.
- Tipos sin errores; 342 pruebas pasan.

### 2026-12-08 (PC de la oficina) - Proyecto ordenado para la entrega a TICs

- Pedido de Christopher: dejar el repositorio a nivel profesional para el equipo de TICs.
- Sin nombres de personas en los comentarios del codigo ("pedido de ..."): quedan la fecha y el motivo. Las migraciones aplicadas no se tocaron.
- Sin configuracion de Mac y Linux (secciones de `electron-builder.yml`, `build:mac`, `build:linux`, `entitlements.mac.plist`, `icon.icns`): el sistema es solo para Windows. `build:unpack` comprobado.
- Migraciones 071 a 076 pasadas de `db/migraciones` a `DESARROLADORES/migraciones`, con las 001 a 070, como historial. `db/` queda con `base_completa.sql` (001-076), `usuario_app.sql`, `servidor`, `respaldos`, `imagenes`, `admin` y `datos_prueba.sql`. Referencias actualizadas en README, ARQUITECTURA, INSTALACION y el script del kit.
- `db/respaldos/antes_033.backup` (datos reales, no estaba en git) se saco a `D:/Respaldos_HelpDesk/sacados_del_proyecto/`.
- Tipos y lint sin errores; 342 pruebas pasan.

### 2026-12-08 (PC de la oficina) - Union con la rama asistente-servidor de casa y base en la 076

- Pedido de Christopher: usar lo de casa, ya probado en maquinas virtuales, sin repetir pruebas aqui. Se unio `origin/asistente-servidor`:
  - asistente para preparar un servidor nuevo desde la app (Servidor, Preparar esta PC: instala PostgreSQL, crea la base y los certificados, configura la red y lo comprueba);
  - deshacer una carga del parque (074);
  - pases del personal (075);
  - instalador sin numero en el nombre.
- Se usa un solo instalador, como en casa.
- El reparto de trabajo pasa de 074 a **076**.
- Choques:
  - version 1.1.0;
  - `usuario_app.sql` con los permisos de las tres;
  - LEEME, documentos y bitacora unidos;
  - `base_completa.sql` de casa mas la 076, regenerada y comprobada identica.
- Base de la oficina, con respaldo `D:/Respaldos_HelpDesk/antes_074_075_casa_20261208_0905.backup`: fila `074_reparto_de_trabajo` renombrada a `076_reparto_de_trabajo`, luego 074, 075 y `usuario_app.sql` sin errores. Queda en la 076.
- Tipos y lint sin errores; 342 pruebas pasan.
- Christopher pidio quitar la carpeta DESARROLADORES de esta PC: queda solo en GitHub como respaldo (sparse-checkout, no se borra del repositorio).

### 2026-12-08 (PC de la oficina) - Union con lo de casa, base de la oficina en la 074 e instalador 1.1.0

- **Union:** `main` con los 10 commits de casa del 4 al 7 de diciembre (renovacion visual, parque informatico por reparto, control de PCs, manuales). Segun Christopher, la version de casa es la principal.
- **Prueba de carga de inventario del 2026-12-04** en esta PC (072 local, nunca subida): descartada porque la buena es la 071 de casa. Queda respaldada fuera del repositorio en `D:/Respaldos_HelpDesk/prueba_inventario_oficina_2026-12-04/` (`cambios.patch` y la 072). El sistema de permisos no dejo subirla como rama.
- **Reparto de trabajo:** la migracion pasa de 071 a **074** y va en `db/migraciones`, como las de casa.
- **Choques resueltos:**
  - `App.tsx`: los dos imports;
  - `EquiposAsignados.tsx`: queda borrado porque nadie lo usa;
  - LEEME, bitacora y `base_completa` (de casa mas la 074).
- `db/base_completa.sql` regenerada (001-073 mas la 074) y comprobada identica a aplicar las migraciones.
- **Base de la oficina**, con respaldo `D:/Respaldos_HelpDesk/antes_adaptar_oficina_20261208_0838.backup`:
  - se quito lo que creo la prueba (columnas de `inventario_nuevo`, `cargas_inventario.rechazos`, `equipos.ocs_origen/ocs_id` y `crear_reparto`); no tenia datos: 0 cargas y 0 equipos de OCS;
  - se renombro `071_reparto_de_trabajo` a `074_reparto_de_trabajo` en `migraciones`;
  - se aplicaron la 071, 072 y 073 de casa y `usuario_app.sql`.
  - Ensayado antes en una copia restaurada; la estructura quedo igual a la de una base nueva salvo comentarios y permisos viejos. Script en la carpeta del respaldo.
- **Pendiente de seguridad, ya existia:** la base de la oficina tiene 56 funciones SECURITY DEFINER con EXECUTE para PUBLIC; una base nueva tiene 20. Falta alinearla con los REVOKE de `base_completa.sql`, con ensayo previo.
- **Version 1.1.0:** `dist/helpdesk-ti-1.1.0-setup.exe`. El certificado incluido es el de la oficina (huella 51:6C:06...:D0, igual a `C:/ProgramData/HelpDesk/tls/ca.crt`). Tipos y lint sin errores; 324 pruebas pasan.

### 2026-12-03 (PC de la oficina) - Reparto de trabajo de cada cuenta (migracion 071)

- Pedido de Christopher: que cada reparto trabaje con lo suyo; un tecnico no deberia ver los tickets de todos los repartos.
- Decisiones de Christopher:
  - el tecnico ve solo su reparto, sin selector;
  - el administrador normal abre en su reparto y puede ver todos;
  - el maestro abre en todos.
- **071** (`DESARROLADORES/migraciones/071_reparto_de_trabajo.sql`):
  - `tecnicos.reparto_id` y `administradores.reparto_id`;
  - `reparto_de_trabajo(rol, id)`: el tecnico toma el de su cedula salvo que el maestro ponga otro;
  - `repartos_de_trabajo()`;
  - `cambiar_reparto_trabajo(...)`, que exige un maestro en la base.
  - Permisos en `usuario_app.sql`. Aplicada en la oficina con respaldo previo (`D:\Respaldos_HelpDeskntes_071_20261203_0937.backup`).
  - `db/base_completa.sql` regenerada con pg_dump desde una base temporal (001-070 mas la 071); estructura identica a la de las migraciones; bases temporales borradas.
- **Proceso principal** (`src/main/repartoTrabajo.ts`, llamado desde `ipcSeguro.ts`):
  - al tecnico se le recortan las listas de tickets (bandeja, avisos, consulta, bajas, reportes, tickets del equipo);
  - se rechazan las acciones sobre tickets de otro reparto ("Ese ticket es de otro reparto");
  - sin reparto no ve tickets.
  - El reparto se lee una vez por sesion. Canales nuevos: `sesion:reparto-trabajo` y `usuarios:cambiar-reparto-trabajo` (maestro).
- **Pantallas:**
  - `ProveedorVistaReparto.tsx` da la vista a todas las pantallas de tickets; la eleccion vale para la sesion, ya no se recuerda en la PC;
  - `SelectorReparto` muestra la franja "Trabajando en: ESMA": el tecnico sin selector; el administrador con "Ver:" y "Todos los repartos";
  - con todos los repartos, el propio va primero con la etiqueta "Su reparto";
  - Usuarios y claves tiene la columna "Reparto de trabajo": el maestro lo cambia; vacio es el de la cedula.
- En la oficina, el tecnico CBOS Armas sale en ESMA por su cedula. JAVIER (sin cedula) y el administrador general quedan sin reparto hasta que el maestro se lo asigne.
- Altas sigue registrando tickets para cualquier persona; el ticket va al reparto de esa persona.
- Tipos y lint sin errores. Pruebas: 143 del programa (nueva de la vista por reparto) y 141 de la base.

### 2026-12-03 (PC de la oficina) - Paso 1 de Altas con el mismo estilo que el portal

- Pedido de Christopher: los 3 roles con el mismo estilo; el portal es el mas actualizado.
- `NuevoTicket.tsx`, paso 1:
  - Nombres bloqueado (antes parecia editable);
  - Grado y Reparto bloqueados como campos grises iguales a los demas, y como listas solo con "Modificar datos";
  - "Equipos asignados" es solo el texto de cuantos tiene, sin recuadro ni botones.
- Elegir, registrar o asignar un equipo se hace en las tarjetas del paso 2, que ya confirman.
- Se quita el panel deslizable de equipos, que se abria solo al elegir a alguien con equipos; `EquiposAsignados.tsx` queda borrado porque nadie mas lo usaba.
- Tipos y lint sin errores. Falta verlo en pantalla.
### 2026-12-07 - Deshacer una carga y pases (074 y 075, rama asistente-servidor)
- **Cargar parque informático** muestra las cargas anteriores con **Deshacer esta carga** (`CargasAnteriores.tsx`): antes de hacerlo dice qué se quita, qué vuelve a sus datos anteriores y qué no se toca. Pide motivo.
- **Pases** (`Pases.tsx`, `FormulariosPase.tsx`): en Administración y, para el técnico, en Inventario de equipos. Cada equipo se entrega a otra persona, va a la bodega o se queda por ahora; salen las actas.
- Sin las migraciones, la app avisa y lo demás sigue igual.
- Versión 1.0.13. Verificado: tipos, lint, pruebas de la app y de la base, y el recorrido completo en la app con datos inventados. Falta probar con datos reales y en la app instalada.

### 2026-12-07 - Asistente para preparar un servidor nuevo (rama asistente-servidor)
- Al elegir **Servidor** en una PC sin PostgreSQL, la app la prepara completa (`PrepararServidor.tsx`, `prepararServidor.ts`, `db/servidor/preparar_servidor.ps1`): PostgreSQL 18, base, `helpdesk_app`, imágenes, certificados, TLS, firewall de la red local y energía. Si se corta, sigue donde quedó.
- Con PostgreSQL ya instalado no cambia nada: queda la pantalla de la clave de conexión.
- Guarda la clave de postgres para los respaldos (`pgpass.conf`) y muestra las dos claves una vez.
- Certificados con .NET (`certificados.ps1`), sin openssl. La CA del servidor va en `Archivos comunes\HelpDesk TI\conexion-publica.json` y tiene prioridad sobre la del instalador. Las PCs cliente la reciben con `helpdesk-conexion.json`, junto al instalador.
- Verificado: tipos, lint, 168 pruebas, instalador compilado, pantallas con datos simulados y el script en un PostgreSQL temporal (base 073, 15 imágenes, conexión cifrada, rechazo de otra CA y reanudación).
- **Probado en máquinas virtuales limpias** (Windows Server 2022, red marcada como pública, cuenta de administrador con UAC): el asistente terminó en 8 min 30 s; firewall, permisos de las claves y TLS correctos; respaldo y tareas programadas creados sin abrir la app como administrador; tras reiniciar, todo volvió solo. La PC cliente se instaló con la copia del servidor, lo encontró sin IP e ingresó.
- Corregido por esa prueba: la prueba de restauración daba error en una base nueva, sin personal.
- Visto y sin cambiar: en el primer ingreso desde una PC nueva, el maestro aparece como "Administrador".
- Falta: Windows 10 u 11 y dos PCs físicas.

### 2026-12-07 - El respaldo automático se programa desde la app
- Quienes instalan no son técnicos: al poner la frase de los respaldos, HelpDesk crea las tareas de Windows que falten (`programar_respaldo.ps1 -DesdeApp`). Si la tarea falta después, la Revisión de esta PC tiene el botón **Programar ahora** (IPC `respaldo:programar`, solo el maestro y en la PC servidor). No cambia las tareas que ya existen.
- No va en el instalador: es el mismo para todas las PCs y en ese momento todavía no hay frase.
- Corregido `probar_restauracion.ps1`: sin `-Carpeta`, como lo llama la tarea, fallaba al arrancar y la prueba de cada 4 semanas nunca corría.
- Sin migración. Verificado: tipos, lint, 163 pruebas, compilación y el script con las tareas simuladas. Falta probarlo en la app instalada. Manuales de usuario y técnico actualizados.

### 2026-12-07 - Frase de los respaldos desde la app y hoja de claves
- Backup y restauración tiene la tarjeta **Frase de los respaldos** (`FraseRespaldo.tsx`, IPC `respaldo:frase`): solo el maestro, en la PC servidor y con su clave. Al guardarla saca un respaldo con la frase nueva.
- La frase va a `guardar_clave_respaldo.ps1 -DesdeApp` por la entrada estándar; no queda en registros ni en la línea de comandos. Si falla, sigue la anterior. No deja cambiarla con un usuario de Windows distinto al del respaldo diario.
- El asistente de restauración pide la frase anterior si el respaldo no abre con la actual. `restaurar.ps1` tiene `-PedirFrase` para lo mismo.
- `docs/manuales/Hoja_de_claves_HelpDesk_TI.docx`, en blanco para llenar a mano; va en SERVIDOR del paquete de instalación. Manuales de usuario y técnico (19.4 y 19.7) actualizados.
- Sin migración. Verificado: tipos, lint sin errores, 159 pruebas, compilación y guardado con un archivo de prueba. Falta probar el botón y el asistente en la app.

### 2026-12-07 (PC de casa de Christopher) - Documentos y orden para la entrega

- Pedido de Christopher: ultimo cambio para entregar, con informes y fotos al dia, y en DESARROLADORES solo lo que no se entrega. La carpeta la borra Christopher.
- Salieron de esta carpeta: `README.md` (raiz), `docs/INSTALACION.md`, `docs/COMO_USAR_HELPDESK.md`, los tres Word (`docs/manuales`) y las migraciones 071 a 073 (`db/migraciones`, con LEEME), porque la oficina y la laptop de Rosa siguen en la 070. Las 001 a 070 quedan aqui.
- Los archivos sueltos de `dist`, con datos de personas, pasaron a `historial/sueltos-de-la-raiz`, que git ignora.
- Manual de usuario, manual tecnico y SRS (revision 1.1) actualizados al menu de hoy, la 073 y el control de PCs. Fotos nuevas de una base temporal con personas inventadas. Los campos entre corchetes los llenan los autores.
- Tickets anulados: la columna Requerimiento salia aplastada en pantallas de 1440 de ancho; se repartieron los anchos.
- Comprobado en una copia sin DESARROLADORES: tipos, lint, 151 pruebas de codigo, 159 de base, compilacion, instalador y paquete de instalacion. Ese instalador fue de ensayo: no se instalo.

### 2026-12-07 (PC de casa de Christopher) - Control de PCs en Conexiones en red (migracion 072)

- Pedido de Christopher: poder desactivar quien se conecta. El administrador maestro bloquea una PC (con motivo), la vuelve a permitir o cierra la sesion abierta en otra PC. Queda en `pcs_bloqueadas` y en el registro de actividad. Decidio que una PC nueva entre normalmente y se bloquee la que no se quiere.
- El bloqueo se revisa en la base, en las cinco funciones de ingreso y recuperacion, y en el ingreso automatico. Vale por identificador y por nombre de la PC; a las versiones anteriores se las reconoce por su IP. La app manda su identificador en `helpdesk.cliente` (no en `helpdesk.pc`, que es el nombre del historial de tickets).
- El servidor esta siempre exento y no se puede bloquear la PC que se usa. Cerrar una sesion abierta necesita la app nueva en esa PC (obedece en un minuto como maximo).
- Limite: todas las PCs usan la cuenta `helpdesk_app`; quien cambie el nombre o la IP de su PC puede evadirlo. El corte total es en el firewall del servidor.
- La pantalla usa tarjetas que filtran y el recuadro blanco; se quito el aviso azul. Sin la 072 funciona como antes, sin los botones.
- Migracion 073: Eliminar quita de la lista una PC sin contacto y sin bloqueo. La fila queda y vuelve a salir si esa PC abre HelpDesk.
- El aviso del certificado al activar la conexion automatica dice ahora que el programa esta preparado para otro servidor. En casa es lo esperado: trae el certificado de la oficina.
- Pruebas: 151 de codigo y 159 de base, en un servidor temporal.

### 2026-12-07 - Fondo del ingreso sin las letras grandes

- Se retiraron las letras FAE del fondo del login en ambos temas. El ala, los aviones y el titulo inferior HELPDESK FAE se conservan.

### 2026-12-07 (PC de casa de Christopher) - Plantilla en Cargar parque informatico

- Pedido de Christopher: el reparto que no tiene OCS descarga ahi una plantilla de Excel con listas e instrucciones. Usa `generarPlantilla`, que estaba sin pantalla, sin las columnas de reparto y lugar. Al cargarla, sus columnas se reconocen solas. Orden por prioridad: TAG (la cedula), responsable y su directoria, codigo del bien, usuario de Windows y dominio, y al final los datos del PC.
- "Directorio Activo" se llama ahora "Dominio" en la plantilla, las pantallas y los reportes; en la base sigue igual. Si una columna DOMINIO trae WORKGROUP o el nombre del dominio (OCS), no se toma como ese dato.
- Corregido: la carga del inventario leia el .xlsx sin poner primero la lista de textos (la correccion del 2026-11-18 solo estaba en el escalafon) y a veces no encontraba los titulos.

### 2026-12-07 (PC de casa de Christopher) - Retoque de tarjetas y menu

- Pedido de Christopher. Las tarjetas responden al presionarlas, su nombre va en seminegrita y el detalle se lee mejor. En el menu, el boton se marca al instante y lleva el degradado azul de las listas desplegables. Sin librerias nuevas.
- Todos los menus de tarjetas (y el Inicio, a prueba) usan tarjetas blancas con dibujo, como los cuadros del Informe tecnico. Los dibujos son propios (`src/renderer/src/assets/menu`), sin licencias de terceros.
- Los seis cuadros de componentes de Control de equipos llevan su dibujo junto al titulo y ya no muestran una barra de desplazamiento dentro.
- Los cuadros de cifras llenan toda la fila (Control y Reporte de equipos, escalafon y revision de la carga).
- Cuentas del personal: el resumen son tarjetas con dibujo y cifra que filtran la lista al pulsarlas.
- Cuentas del personal: Activar cuentas es un cuadro con dibujo, al lado de los filtros, y su ventana usa el mismo recuadro de campos.
- Reporte de equipos: los tres pasos van en recuadros blancos con dibujo y los nombres de los filtros en negrita.

### 2026-12-07 (PC de casa de Christopher) - Menu con tarjetas en tickets y equipos

- Pedido de Christopher: Seguimiento y plazos, Reportes de tickets e Inventario de equipos son un solo boton que abre sus opciones en tarjetas, como Administracion (`MenusTarjetas.tsx`). Los plazos pasan del menu a las tarjetas.
- Informe tecnico y Reporte de equipos salen del desplegable: cada uno tiene su boton en el menu. Solo Gestion de tickets sigue desplegandose. Mismas rutas y permisos en las pantallas.
- Panel de equipos se llama ahora Control de equipos en todos los textos visibles; la ruta y los archivos conservan su nombre. Su tarjeta es mas grande por ser la principal, y las de todos los menus (tambien Administracion y Ayuda) llenan el ancho de su fila. Problemas comunes nombraba un boton de Altas que ya no existe: se corrigio.

### 2026-12-07 (PC de casa de Christopher) - Parque informatico de cualquier reparto (migracion 071)

- Pedido de Christopher para usar el sistema en otros repartos. Se amplio Cargar inventario, que ya existia sin acceso en el menu: ahora es "Cargar parque informatico" en Administracion, con "Nuevo reparto".
- La carga guarda tambien TAG, usuario de Windows, correo, tipo, propiedad, conexion y Directorio Activo, y anota el INGRESO de los equipos nuevos. La RAM y el disco de OCS (MB sin unidad) pasan a GB.
- Reglas aprobadas: conserva el custodio que el equipo ya tiene y muestra la diferencia, no toca los dados de baja y solo mueve de reparto si se marca. Nombre e IP no unen equipos con otra serie, MAC o codigo.
- Corregido: la carga fallaba entera con un equipo en bodega, USERID se tomaba como responsable y corregir la ficha de un equipo le borraba el TAG.
- Panel de equipos con filtro por reparto (tambien en las cifras y el Excel). Panel, Altas, Consulta y las demas busquedas encuentran por TAG, usuario de Windows y MAC escrita de cualquier forma.
- No se agrego .xls: la libreria instalada no lo lee y el aviso para guardarlo como .xlsx se mantiene.
- Comprobado: tipos, lint, 147 pruebas de codigo y 151 de base. Recorrido completo con permisos de helpdesk_app sobre la copia `HelpDesk_prueba_071` (317 equipos sin cambios al migrar).
- Aplicada en la base de casa con autorizacion de Christopher: respaldo `HelpDesk_2026-12-07_1500` con restauracion probada; equipos, tickets y personal iguales antes y despues.
- Pendiente: oficina, laptop de Rosa y una exportacion real de OCS.

### 2026-12-05 (PC de casa de Christopher) - Cierre del diseno en su rama

- Se agrupan los cambios de ingreso, Inicio, menu, cabecera y registro de tickets en la rama diseno-helpdesk a pedido de Christopher. Sin cambios en el servidor, base de datos ni permisos.
- Se conservan el formulario de ingreso sencillo, las ondas en capas y las paletas clara y oscura aprobadas durante la revision.

### 2026-12-05 (PC de casa de Christopher) - Ondas en bandas superpuestas

- Christopher aclaro que el degradado debe verse como bandas curvas de celeste translucido a azul profundo. Se rehizo la ola inferior continua con capas y se ajusto la curva superior al mismo estilo.
- Compilacion y diff correctos. Vista compuesta comprobada a 1024 y 1440 px en claro y oscuro. Aplicacion reiniciada a pedido de Christopher. La ventana nueva responde.

### 2026-12-05 (PC de casa de Christopher) - Degradado de las curvas del login

- Una ola continua abajo y una curva arriba con el mismo degradado de cuatro tonos y borde claro. Ambas se comparten entre claro y oscuro.
- Compilacion y diff correctos. Tonos del degradado comprobados por muestras de la vista aislada en Electron en ambos temas. Aplicacion reiniciada a pedido de Christopher. La ventana nueva responde.

### 2026-12-05 (PC de casa de Christopher) - Formulario de ingreso sencillo y una ola

- Se recupera el estilo inicial del formulario en claro y oscuro: sin tarjeta, pestanas de texto y controles normales. Se conservan la imagen, el titulo y el radar.
- Una sola ola continua cruza el borde inferior completo, con la misma geometria y opacidad en los dos temas.
- Tipos, lint dirigido y compilacion correctos. Vista en Electron a 1024 y 1440 px en claro y oscuro. Aplicacion reiniciada a pedido de Christopher. La ventana nueva responde.

### 2026-12-05 (PC de casa de Christopher) - Detalles del login claro y oscuro

- Se ajustan las ondas, el selector de roles y el boton de ingreso segun las dos referencias. Tarjeta clara sobre celeste o azul profundo en oscuro. Imagen de la FAE conservada y titulo con contraste por tema. Sin cambios de autenticacion.
- Compilacion correcta. Vista aislada de ambos temas a 1024 y 1440 px con tarjeta completa, nombres de los tres roles visibles y boton activo con degradado. Aplicacion reiniciada a pedido de Christopher. La ventana nueva responde.

### 2026-12-05 (PC de casa de Christopher) - Nuevas referencias de Altas y contraste de seleccion

- Menu activo con texto blanco y resaltado de opciones normales con el color de texto del tema. Ondas y fondos ajustados a las referencias clara y oscura.
- Se conservan la tarjeta y las dimensiones de los campos. Los campos bloqueados de Nuevo ticket usan un fondo coherente con su tema y siguen bloqueados.
- Tipos, compilacion y diff correctos. Verificados Altas, seleccion y cursor en el renderer compilado con datos ficticios en ambos modos. Reiniciado a pedido de Christopher y ventana respondiendo.

### 2026-12-05 (PC de casa de Christopher) - Ondas visibles y modo oscuro mas claro

- Aumenta la presencia de las ondas en la parte inferior del contenido, con sus colores propios para cada tema. El modo oscuro pasa a azul pizarra mas claro en fondo, menu, cabecera, tarjetas y superficies de controles.
- Tipos, lint dirigido y compilacion correctos. Vista de Inicio verificada en ambos temas con datos ficticios, incluidos pixeles de fondo y ondas. Contrastes de texto revisados superiores a 4,5:1. Aplicacion reiniciada a pedido de Christopher. La ventana nueva responde.

### 2026-12-05 (PC de casa de Christopher) - Colores de la nueva referencia para Inicio

- Modo claro: barra celeste, menu celeste con texto azul, opcion activa azul profundo y fondo de contenido casi blanco. Tarjetas de tickets #014CA9 y de equipos #67C1FD. Se conserva el estilo oscuro y el menu plegado en Inicio.
- Tipos, lint dirigido, compilacion y diff correctos. Colores de tarjetas verificados en ambos temas con datos ficticios. Aplicacion reiniciada y ventana nueva respondiendo.

### 2026-12-05 (PC de casa de Christopher) - Paleta de cinco colores

- Se adopta la referencia: azul #1D81E2 para accion principal, #4DA3FF para resalte, #0E4D8B como azul profundo, #F59E0B para avisos y #06B6D4 para acentos. Las acciones peligrosas conservan su rojo.
- Tipos, lint dirigido y compilacion correctos. Inicio verificado en Electron con datos ficticios en ambos temas. Contraste calculado de 4,72:1 para texto sobre el azul principal. Aplicacion reiniciada a pedido de Christopher. La ventana nueva responde.

### 2026-12-05 (PC de casa de Christopher) - Inicio con menu cerrado y paleta azul

- Inicio arranca con los grupos plegados. Los grupos se abren manualmente o al entrar a una de sus rutas. Se retoma el azul de referencia #3A95DB como acento, con fondos mas profundos para el contraste y ondas en ambos temas.
- Compilacion, tipos, lint dirigido y diff correctos. En Electron con datos ficticios se verificaron Inicio plegado, apertura y cierre manuales, y fondos con ondas en los dos temas. Aplicacion reiniciada a pedido de Christopher. La ventana nueva responde.

### 2026-12-05 (PC de casa de Christopher) - Radar de ingreso y coherencia del modo oscuro

- Detalle de radar tenue arriba a la derecha del ingreso. El menu oscuro pinta un fondo continuo y deja transparentes el contenedor interno y el menu raiz.
- Cabecera con controles de campana y perfil coordinados. Inicio usa azules de la misma paleta en portada, botones y cifras. Corregido separador DIRACE FAE.
- Tipos, lint dirigido y compilacion correctos. Inicio compilado verificado en Electron con datos ficticios y login en vista aislada en claro y oscuro a 1024 y 1440 px. Aplicacion reiniciada a pedido de Christopher. La ventana nueva responde.

### 2026-12-05 (PC de casa de Christopher) - Estilo de la referencia en el ingreso

- El ingreso habitual y el automatico comparten marco y selector de roles. Tarjeta centrada, iconos, ondas decorativas y linea junto al titulo. Se conserva el JPG de la FAE sin filtro ni cambios en autenticacion.
- Tipos, lint dirigido y compilacion correctos. Vista aislada en Electron en claro y oscuro, a 1024 y 1440 px de ancho, con las tres etiquetas completas. Aplicacion reiniciada a pedido de Christopher. La ventana nueva responde.

### 2026-12-05 (PC de casa de Christopher) - Estilo de la referencia en Nuevo ticket

- En claro, marco con menu azul, sello junto a HelpDesk TI y DIRACE FAE, iconos y ondas al pie. Cabecera celeste con perfil de iniciales y fondo de trabajo con ondas.
- Nuevo ticket usa el encabezado de la referencia y una tarjeta blanca centrada con pie celeste. Los tres roles conservan sus permisos, rutas, campos y flujo. En oscuro se conservan tonos de pizarra y contraste.
- Tipos, lint dirigido y compilacion correctos. Vista aislada en Electron con los dos temas para comprobar tarjeta, submenu, seleccion, fondos y boton desactivado. Pendiente abrir la nueva compilacion en la sesion del usuario.

### 2026-12-05 (PC de casa de Christopher) - Contraste del submenu y del ingreso

- El fondo del submenu abierto usa la misma paleta que su texto en claro y oscuro. Se corrige la regla que quedaba por debajo de los estilos de Ant Design.
- Panel de ingreso celeste tenue en claro y azul grisaceo en oscuro, con borde fino en lugar de sombra sobre la imagen. Las etiquetas de roles ya caben completas.
- Vista aislada con Ant Design en Electron: fallo reproducido antes, corregido despues, contraste 11,90:1 en claro y 12,02:1 en oscuro. Tipos, compilacion y diff correctos. Aplicacion reiniciada a pedido de Christopher. La ventana nueva responde.

### 2026-12-05 (PC de casa de Christopher) - Paleta del menu y barra superior

- La barra superior y el menu de los tres roles adoptan celeste suave en claro y azul pizarra en oscuro al cambiar el tema. Se conservan navegacion y controles.
- Compilacion correcta. Contraste de texto calculado de al menos 5,13:1 en claro y 4,82:1 en oscuro para los pares revisados. Se reinicio la aplicacion a pedido de Christopher y la ventana nueva responde. Revision visual pendiente con sesion iniciada.

### 2026-12-05 (PC de casa de Christopher) - Titulo HELPDESK en el ingreso

- El titulo muestra HELPDESK sobre FAE en el ingreso normal y el automatico. Compilado y reabierto con la ventana respondiendo.

### 2026-12-05 (PC de casa de Christopher) - Nueva imagen de ingreso sin filtro

- Se reemplaza la imagen del ingreso por el diseno celeste de la FAE con radares y aviones. Se elimina el velo y se usa texto azul oscuro para mantener el contraste.
- Se conserva el formulario. Compilacion y tipos correctos. El JPG generado coincide con el adjunto y se verifico el encuadre por calculo. A pedido del usuario se cerro normalmente y se reabrio la aplicacion. La ventana nueva responde.

### 2026-12-05 (PC de casa de Christopher) - Actualizacion a c53cd77

- main actualizado por avance rapido desde 8be722a, con 17 commits de origin/main. Conservada la anotacion local de apertura.
- Cambios de Portal, Altas, Consulta, inicio y modo oscuro. No cambiaron los archivos de base de datos ni dependencias. No se aplicaron migraciones.
- Tipos, lint de src y compilacion correctos. Se cerro normalmente la instancia anterior y la nueva ventana HelpDesk TI responde. Sin pruebas funcionales con cuentas ni publicacion.

### 2026-12-05 (PC de casa de Christopher) - Apertura de HelpDesk

- Abierta la compilacion local de main (8be722a). Ventana HelpDesk TI visible y respondiendo. PostgreSQL ya estaba activo.
- La referencia remota avanzo 17 commits. No se integraron cambios ni se modificaron datos.

### 2026-12-03 (PC de la oficina) - "Siendo atendido por" en el portal y en Consulta

- Pedido de Christopher: en los 3 roles, el estado "SIENDO ATENDIDO" con el tecnico. Atencion ya lo tenia (2026-12-02).
- Portal, "Tickets creados por usted":
  - `solicitudes:resumen` trae el tecnico (`LEFT JOIN tecnicos`);
  - `OrdenSolicitante.tecnico` nuevo;
  - la etiqueta dice "SIENDO ATENDIDO POR <TECNICO>".
- Consulta: la misma etiqueta con el tecnico.
- El texto de "Mis equipos" sin equipos nombra las tarjetas nuevas. Consulta probada en la base: AL11-001 sale con JAVIER.

### 2026-12-03 (PC de la oficina) - Portal con "Registrar equipo nuevo" y "Asignar equipo existente"

- Pedido de Christopher: las mismas tarjetas de Altas en los 3 roles, con confirmacion "¿esta seguro?". Christopher eligio que en el portal queden como solicitud: el usuario no cambia el inventario.
- `PortalUsuario.tsx`:
  - "Mi equipo no aparece" pasa a ser dos tarjetas, "Registrar equipo nuevo" y "Asignar equipo existente";
  - cada una confirma antes de elegirse y pide describir el equipo (para asignar: codigo y a nombre de quien esta).
- `equipoPorRegistrar.ts`:
  - nuevo prefijo "Equipo por asignar: " (`descripcionConEquipoAsignar`, `equipoPorAsignar`);
  - `solicitudes:registrar` recibe `equipoAccion`.
- Donde se ve el aviso:
  - en el detalle del ticket, "Equipo por asignar";
  - en Atencion, la etiqueta "Equipo por asignar";
  - la categoria sugerida queda en Equipos de Computo.
- Tipos, lint y pruebas sin errores (prueba nueva del prefijo).

### 2026-12-03 (PC de la oficina) - Altas pregunta antes de registrar o asignar un equipo

- Pedido de Christopher: las tarjetas "Registrar equipo nuevo" y "Asignar equipo existente" de "¿Cual es su problema?" preguntan si esta seguro antes de abrir la pantalla, porque cambian el inventario.
- `NuevoTicket.tsx`, `confirmarEquipo()`: confirmacion con el nombre de la persona y los botones "Si, registrar equipo" o "Si, asignar equipo" y "No, volver".

### 2026-12-03 (PC de la oficina) - El portal pregunta si deja el equipo en TICs

- Pedido de Christopher: la pregunta "¿Deja el equipo en TICs?" en los 3 roles. Altas (tecnico y administrador) ya la tenia; faltaba el portal del usuario.
- `PortalUsuario.tsx`: tarjetas "Si, dejo el equipo" y "No, me lo llevo", obligatorias solo si el problema es un equipo (uno suyo o uno que no aparece). La respuesta sale en la confirmacion.
- `solicitudes:registrar` recibe `dejaEquipo` y manda a `registrar_ticket` lo mismo que Altas:
  - quien entrega: la misma persona, con su grado, nombre y cedula;
  - modelo: marca y modelo del inventario, o el equipo que describio.
- La base empieza el plazo de 7 dias y rechaza la recepcion en los ultimos dias del ano (031). Tipos y lint sin errores; falta probarlo entrando como usuario.

### 2026-12-03 (PC de la oficina) - Cambio de modo sin fundido en equipos con tarjeta grafica antigua

- Christopher: en la oficina el modo oscuro no cambiaba con la fluidez de la PC de casa. El codigo es el mismo; la PC de la oficina dibuja con una Intel HD Graphics de 2012 (0x0152), que no da abasto con el fundido de toda la pantalla (view transition de 0,32 s).
- `utils/tema.ts`, `cambioSinFundido()`: el cambio es instantaneo si la tarjeta es una Intel HD sin numero o de la serie 2000 a 4600 (o dibujo por software). Tambien si un fundido tardo mas de 0,8 s, y eso se recuerda en la PC (`temaSinFundido`). `App.tsx` lo consulta antes de `startViewTransition`.
- En equipos con tarjeta mas nueva (HD 520 en adelante, UHD, NVIDIA) sigue el fundido. Regla comprobada con nombres de ejemplo.

### 2026-12-03 (PC de la oficina) - Puesta al dia y campos bloqueados en gris en modo oscuro

- Pull de 37 commits. Base de la oficina de la 065 a la 070 (066 a 070 y `usuario_app.sql`, sin errores), con respaldo previo en `D:\Respaldos_HelpDeskntes_066_070_20261203_0822.backup`.
- Pedido de Christopher: en Altas, telefono y correo se veian activos en modo oscuro aunque estan bloqueados hasta "Modificar datos". `oscuro.css` les daba a todos los campos el mismo fondo. Ahora los bloqueados van sobre fondo gris apagado, con borde punteado, letra gris y cursor de prohibido. En modo claro ya salian en gris.
### 2026-12-03 (Laptop de Rosa) - Al abrir sin configurar solo se pregunta cliente o servidor

- **Pedido de Rosa:** al abrir una PC sin configurar, que solo pregunte si es cliente o servidor y no pida clave; y la pantalla de preparacion salia blanca con letras blancas en modo oscuro.
- `pages/TipoDePc.tsx` (nuevo): dos opciones grandes, **Cliente** y **Servidor**. Sale siempre que falta `config.json` (antes, si la PC tenia PostgreSQL, iba directo a la preparacion de TICs con clave).
  - **Cliente:** `InicioAutomatico` (busca solo el servidor en la red y se entra con la cuenta de cada persona, sin clave de conexion).
  - **Servidor:** `ConfiguracionInicial`, ahora solo para el servidor: pide una vez la clave de su base (sin ella no se puede guardar la conexion) y tiene "Volver". Sin la eleccion de rol ni la IP a mano.
- **Modo oscuro:** las reglas de `oscuro.css` solo cubrian los recuadros dentro de `.area-contenido`; las pantallas de inicio van en `.pantalla-inicio` con su regla propia.
- `App.tsx`: estado `tipoPc`. `EstadoConfiguracion.manual` ya no decide la pantalla.
- En la laptop, para probar como cliente, el `config.json` de servidor se guardo en `C:UsersosysRespaldos_HelpDeskconfig_servidor_laptop.json` (fuera del repositorio).
- Typecheck y lint sin errores.

### 2026-12-03 (Laptop de Rosa) - Puesta al dia hasta la 070

- `main` con lo de Christopher del 1 al 3 de diciembre (base completa en un solo archivo, migraciones en `DESARROLADORES/migraciones`). Typecheck sin errores.
- **Base `HelpDesk_prueba_respaldo`:** respaldo `C:UsersosysRespaldos_HelpDeskantes_068_20261203_0836.backup` (45 tablas); aplicadas la 068, la 069 y la 070 de `DESARROLADORES/migraciones` y `db/usuario_app.sql`, con `PGCLIENTENCODING=UTF8`. Siguen 12 tickets, 2 tecnicos y 316 equipos.

### 2026-12-01 (Laptop de Rosa) - Puesta al dia hasta la 067

- `main` con los 55 cambios de Christopher del 30 de noviembre y 1 de diciembre. `npm install` y typecheck sin errores.
- **Base `HelpDesk_prueba_respaldo`:** respaldo `C:UsersosysRespaldos_HelpDeskantes_066_20261201_1915.backup` (45 tablas); aplicadas la 066, la 067 y `usuario_app.sql`, con `PGCLIENTENCODING=UTF8`. Siguen 12 tickets, 2 tecnicos y 316 equipos.


### 2026-11-30 (Laptop de Rosa) - Puesta al dia con lo de Christopher (056 a 065)

- **Pedido de Rosa:** actualizar el proyecto y borrar lo viejo.
- `main` igual a `origin/main` (`f91d1f5`). La rama de Rosa del 25 ya estaba unida a `main`.
- **Borradas las ramas locales viejas:** `rosa-categorias-reportes`, `rosa-escalafon-csv`, `rosa-hoja-trabajo`, `rosa-hoja-trabajo-2026-11-25`, `rosa-modificacion-equipo` y `rosa-orden-trabajo`. Las ramas en GitHub siguen. Tres commits viejos que solo estaban en la laptop (la hoja en Word y dos versiones anteriores del informe tecnico) ya estaban reemplazados en `main`.
- Borradas tambien (pedido de Rosa) la copia vieja del proyecto `C:UsersosysHelpDesk-FAE` (sin cambios ni commits propios) y `DescargasHelpDesk_para_Rosa_2026-11-05.backup`.
- Sin archivos viejos sueltos (`git clean -n`); se borro `out/`. `npm install` y typecheck sin errores.
- **Base `HelpDesk_prueba_respaldo`:** respaldo `C:UsersosysRespaldos_HelpDeskantes_056_20261130_0948.backup` (44 tablas); aplicadas de la 056 a la 065 y `usuario_app.sql`, con `PGCLIENTENCODING=UTF8`. Siguen 12 tickets, 2 tecnicos y 316 equipos.


### 2026-12-03 (PC de casa de Christopher) - Boton de encerar que no hacia nada

- Causa: el `Popconfirm` alrededor de `BotonConAyuda` se abria, pero se dibujaba fuera de la pantalla (en -16000, -8500), asi que el boton parecia no funcionar. Pasaba igual en "Quitar" de Pies de firma y en "Abrir el asistente de restauración".
- Las tres confirmaciones ahora son ventanas `modal.confirm`, como el resto de la app; ya no queda ningun `Popconfirm`.
- El campo de la clave en Encerar mostraba el ojo debajo del texto (`display: block`); ahora `flex`.

### 2026-12-03 (PC de casa de Christopher) - Eliminar tecnico dejando registro (migracion 070)

- Pedido: el administrador general (maestro) puede borrar un tecnico pero dejando registro.
- `DESARROLADORES/migraciones/070_eliminar_tecnico.sql`: columnas `eliminado_en`, `eliminado_por` y `eliminado_motivo` en `tecnicos`; `eliminar_tecnico(id, quien, motivo)` (solo maestro, motivo obligatorio, no si tiene tickets abiertos): lo deja inactivo y sin clave, sin borrar la fila, asi sus tickets conservan su nombre. `usuarios_tecnicos()` ya no lo lista, `activar_tecnico` no lo reactiva y `tecnicos_eliminados()` da el registro. Permisos en `db/usuario_app.sql`.
- `db/base_completa.sql` regenerado con pg_dump (base 001-069 mas la 070, `armar_base.py`); `search_path` de las funciones como el resto (`'public'`). Pruebas nuevas en `base_completa.test.ts` (141 pasan). Siguiente: 071.
- Cuentas de TICs: en el menu de acciones del tecnico, "Eliminar técnico" (solo maestro) con ventana que pide el motivo; abajo, "Técnicos eliminados (n)" con fecha, quien, motivo y cuantos tickets tiene a su nombre. Queda tambien en el registro de actividad.
- **Oficina:** aplicar 069 y 070 (despues de 066-068) y luego `db/usuario_app.sql`.

### 2026-12-02 (PC de casa de Christopher) - Ayuda como boton y cuentas separadas

- Ayuda tambien es un solo boton (`pages/Ayuda.tsx`, ruta `/ayuda`): tarjetas "Problemas comunes" y, solo administrador, "Registro de errores". `App.tsx` generaliza los botones con `BOTONES` (`base` y `ayuda`): sus pantallas marcan el boton y llevan arriba el "volver" a las tarjetas.
- "Usuarios y claves" se divide (pedido: no mezclar personal con TICs): `/cuentas-personal` "Cuentas del personal" (solicitantes) y `/usuarios` "Cuentas de TICs" (tecnicos y administradores). `Usuarios.tsx` recibe `grupo`. Textos de Problemas comunes y de `guias/INSTALACION.md` al dia.

### 2026-12-02 (PC de casa de Christopher) - Administracion como un boton con tarjetas

- Pedido: que Administracion sea un boton, sin desplegable, con una pantalla como el Inicio.
- `pages/admin/Administracion.tsx` (ruta `/administracion`, solo administradores): portada "ADMINISTRACIÓN FAE" y tarjetas en tres grupos: Personal y accesos (escalafon, usuarios y claves, conexiones), Orden de trabajo (pies de firma, prioridad por grado) y Sistema, solo para el maestro (backup, registro de actividad, encerar).
- `App.tsx`: la seccion `base` se dibuja como un boton; sus pantallas marcan "Administración" en el menu (`rutasAdministracion`).
- Cada pantalla de Administracion lleva arriba el boton para volver a "Administración" (`App.tsx`, sobre las rutas; no se toco cada pantalla).
- `TarjetasInicio.tsx`: la cifra es opcional (sin ella, icono grande arriba) y la portada acepta otro titulo y va sin botones si no se le pasan.

### 2026-12-02 (PC de casa de Christopher) - Atencion: quien atiende cada ticket

- En la lista de Atencion tecnica: SIENDO ATENDIDO lleva el nombre en la misma etiqueta azul ("SIENDO ATENDIDO POR NOMBRE"); en espera u otros con tecnico, una linea "Técnico: NOMBRE" debajo. Clase `.atendido-por` en main.css con colores del tema (se ve en claro y oscuro).

### 2026-12-02 (PC de casa de Christopher) - Categorias por tipo de problema (migracion 069)

- Pedido: categorias claras para el tecnico. Nuevas: Equipos de Cómputo (incluye mantenimiento y electronica), Impresoras y Escáneres, Red y Conectividad (incluye modems), Software y Sistemas (incluye correo, cuentas y contraseñas) y Otros. Cada una con su `alcance` (columna nueva).
- `DESARROLADORES/migraciones/069_categorias_por_tipo_de_problema.sql`: agrega `alcance`, crea las cinco y desactiva las anteriores (no se borran: los tickets viejos y los reportes las conservan). Aplicada en la base local; `db/base_completa.sql` editada a mano (tabla, datos, secuencia, migraciones, cabecera 001-069); `base_completa.test.ts` al dia (139 pruebas pasan). Siguiente: 070.
- Atencion: al pasar el mouse por cada tarjeta de categoria sale "Qué entra" en lista (`OpcionesTarjeta` acepta `ayuda`; `ayudaCategoria` en `iconoCategoria.tsx`).
- Categoria propuesta: el servicio sin equipo que elige la persona (red, impresora, otro) queda como primera linea de la orden "Servicio afectado: ..." (`shared/servicioAfectado.ts`, con pruebas), en Altas y en el portal. Al abrir el ticket en Atencion se marca sola la categoria que corresponde (equipo -> Equipos de Cómputo); el tecnico la puede cambiar. Un borrador con una categoria ya no vigente se descarta.
- Reportes: `PastelesReporte.tsx` ordena con las nuevas.
- **Oficina:** aplicar 069 despues de 066, 067 y 068 (con respaldo antes).

### 2026-12-02 (PC de casa de Christopher) - Atencion tecnica: borrador, categoria en tarjetas y sin hoja

- Atencion tecnica ya no muestra la hoja del ticket debajo (`PanelTicket.tsx`): arriba ya estan los mismos datos.
- La categoria se elige con tarjetas con icono (`OpcionesTarjeta` + `components/iconoCategoria.tsx`), como "¿Cuál es su problema?".
- Borrador (`utils/borradorAtencion.ts`): el tecnico elegido, la categoria y la falla y solucion se guardan en esta PC por ticket; si el tecnico sale sin solucionar y vuelve, siguen ahi. Se borra al solucionar o cuando el ticket ya no esta abierto. El tecnico ya guardado en el ticket manda sobre el del borrador. "¿Quién se lleva el equipo?" no se guarda.
- Altas: "Registrar equipo nuevo" y "Asignar equipo existente" pasan de enlaces a tarjetas junto a las otras opciones (en el portal es "Mi equipo no aparece").

### 2026-12-02 (PC de casa de Christopher) - Textos que no se veian en el modo oscuro

- Pedido: "Sin equipo" en Atencion tecnica no se veia en oscuro; buscar errores asi en todo.
- Causa: colores fijos pensados para fondo blanco escritos en el codigo (no en CSS), que oscuro.css no puede corregir.
- Cambiados por variables del tema de antd (cambian solas entre claro y oscuro): `situacionEquipo` en `utils/formato.ts` (Sin equipo, Equipo retirado, en TICs, entregado, devuelto, por devolver), el gris de `EtapaSinSolucion.tsx`, el rojo de "Clave equivocada" en `RegistroActividad.tsx` y la barra de fondo de `ResumenParque.tsx`.
- Revisado el resto: los textos oscuros de los .css ya tenian su regla en oscuro.css (o estan sobre la hoja, que es blanca); los colores fijos que quedan son iconos de color sobre fondo propio y se ven bien en los dos temas.

### 2026-12-02 (PC de casa de Christopher) - Sin la palabra INGRESO en el login

- Pedido: no le gusto la palabra. Se quito el titulo grande "INGRESO" de `Login.tsx` (y su estilo `.login-grande` en main.css y oscuro.css); el enlace "Volver al ingreso" de recuperar clave ahora dice "Volver".

### 2026-12-02 (PC de casa de Christopher) - Registro del ticket con piezas comunes para los 3 roles

- Pedido: "todos los cambios deben estar en los 3". Altas (tecnico y administrador, `NuevoTicket.tsx`) y el portal del solicitante (`PortalUsuario.tsx`) tenian copias separadas de la misma hoja.
- Nuevo `components/RegistroTicket.tsx`: `PasosRegistro`, `EncabezadoHoja`, `DatosSolicitanteHoja`, `DatosDeLaHoja`, `OpcionesProblema`, `FichaEquipo`, `DescripcionProblema`, `UbicacionPersona` (directoria, seccion, subseccion con "+ Agregar", "Ninguna" y la nota "Falta llenar") y `BotonesModificarDatos`.
- Nuevo `utils/registroTicket.tsx`: `etiquetaDeEquipo`, `ubicacionFaltante` y `confirmarGenerar` (dialogo "Faltan datos" o "¿Está seguro de generar el ticket?").
- Las dos pantallas usan esas piezas; lo que es solo de TICs (buscar a otra persona, grado, reparto, prioridad, recibir o registrar equipos) sigue solo en Altas. El portal ahora tambien tiene "Agregar subsección" y carga los catalogos al entrar.
- Verificado: typecheck, lint, 137 pruebas, build y el portal en pantalla (paso 1, dialogo "Faltan datos" y paso 2). Altas solo por compilacion: falta revisarla con una cuenta de TICs.

### 2026-12-02 (PC de casa de Christopher) - Altas igual que el portal en datos faltantes
- Para que los tres roles tengan la misma logica: Altas (tecnico y administrador) ahora tambien muestra la nota gris "Falta llenar: use Modificar datos" bajo directoria y seccion vacias, y al pulsar "Generar ticket" con alguna vacia sale "Faltan datos" ("Generar sin estos datos" / "Completar los datos", que abre Modificar datos). "Modificar datos" con la clase `boton-celeste`. La reserva del numero paso a `reservarYSeguir`.
- typecheck, lint y 137 pruebas.

### 2026-12-02 (PC de casa de Christopher) - Campos bloqueados legibles en pantallas claras
- El gris de Ant Design para los campos deshabilitados casi no se leia en pantallas muy claras. En main.css (para toda la app): los campos bloqueados (input, select, fecha, numero, texto) siguen con fondo gris y borde, pero con letra oscura (72 %); en tema oscuro, letra clara. Las notas grises bajo los campos ("Falta llenar...") un poco mas oscuras. Los botones deshabilitados no cambian.
- Visto en la app (paso 1 del portal).

### 2026-12-02 (PC de casa de Christopher) - Portal: generar aunque falten directoria o seccion
- Cambio de criterio de Christopher: "Generar ticket" ya no se bloquea por la ubicacion. Si falta la directoria o la seccion, sale "Faltan datos" con lo que falta y "¿Esta seguro de generar el ticket sin estos datos?": "Generar sin estos datos" o "Completar los datos" (abre Modificar datos). La nota gris de los campos sigue.
- typecheck y lint.

### 2026-12-02 (PC de casa de Christopher) - Migracion 068: "Ninguna" vacia de verdad
- Error visto por Christopher: elegia "Ninguna" y Actualizar datos, pero la directoria y la seccion seguian. Causa: `actualizar_personal` tomaba NULL como "dejar lo que tenia".
- `DESARROLADORES/migraciones/068_ubicacion_ninguna.sql`: misma firma (no cambian los permisos de helpdesk_app); 0 deja vacia la directoria, seccion o subseccion y queda en el historial; NULL sigue igual (compatible con PCs con la version anterior). `db/base_completa.sql` actualizado a mano con la misma funcion y su fila en `migraciones` (equivale a 001-068); LEEME: el proximo cambio es 069.
- App (`datos/personal.ts`): lo que se manda vacio va como 0. Prueba nueva en `db/base_completa.test.ts` (139 pruebas de base).
- Aplicada en la base local. PENDIENTE en la oficina: aplicar 068 despues del respaldo (junto con 066 y 067 si faltan).

### 2026-12-02 (PC de casa de Christopher) - Opcion "Ninguna" en directoria, seccion y subseccion
- `SelectorAbreviado`: primera opcion "Ninguna" (si ya hay una elegida y no se esta buscando) que deja el campo vacio; `onChange` recibe `number | null`. Vale en Altas, Formulario de equipo y portal. Quitar la directoria vacia tambien la seccion y la subseccion (como antes al cambiarla).
- typecheck y lint. No se recargo la app: Christopher estaba editando sus datos en el portal.

### 2026-12-02 (PC de casa de Christopher) - "+ Agregar" en todas las pantallas y revision del tema oscuro
- Pedido de Christopher: la opcion de agregar una directoria, seccion o subseccion nueva, con la misma logica en todas las pantallas. `SelectorAbreviado` (con su formato abreviado y el "¿Quiso decir...?") ahora en Altas, Formulario de equipo y el portal, para todos los roles. Cambia la regla del 2026-10-31 (antes solo el administrador): `directorias:agregar`, `secciones:agregar` y `subsecciones:agregar` piden sesion en vez de administrador; el portal usa el canal nuevo `solicitudes:agregar-ubicacion` (queda en la actividad). La base sigue exigiendo el formato (016).
- Portal: la subseccion se ofrece al elegir la seccion aunque todavia no tenga ninguna (para poder agregarla).
- Revision general del tema oscuro (script que busca en los .css los fondos claros sin regla en oscuro.css): faltaban el calendario, los menus que se abren (perfil, acciones), los globos (popover), la opcion elegida con etiqueta, el cuadro de equipos asignados de Altas, el icono de las tarjetas de equipo, las fechas elegidas del calendario propio, el globo de los graficos de pastel y la mesa gris de la hoja. Todo en un bloque al final de `oscuro.css`. Las hojas (papel) siguen blancas a proposito.
- typecheck, lint y 137 pruebas; app reiniciada.

### 2026-12-02 (PC de casa de Christopher) - Listas desplegables en tema oscuro y boton celeste
- Error visto por Christopher: en tema oscuro las listas desplegables (Select) salian con fondo claro (#f7f9fc de main.css) y las opciones en blanco, ilegibles. `oscuro.css` ahora les da el fondo y el borde oscuros y el texto claro. Afecta a todas las pantallas (Altas, Equipos, portal...).
- "Modificar datos" del portal: clase `boton-celeste` en main.css (celeste claro con letra azul; en oscuro, azul translucido).
- lint; visto en la app (lista y boton).

### 2026-12-02 (PC de casa de Christopher) - Portal: directoria y seccion obligatorias
- Paso 1 del portal: directoria y seccion con asterisco; si estan vacias, una nota gris "Falta llenar: use Modificar datos" (primero fue amarillo; Christopher lo vio muy llamativo) y "Generar ticket" queda deshabilitado (su ayuda explica que falta). La seccion solo se exige si la directoria tiene secciones (catalogos cargados al entrar al paso 1).
- typecheck y lint.

### 2026-12-02 (PC de casa de Christopher) - Portal: boton Abrir tras guardar la orden en PDF
- Como en Consulta: el aviso "Orden guardada en PDF. Abrir" (10 s) en el resultado y en la lista del Inicio. Canal `solicitudes:abrir` que solo abre un PDF que la misma sesion guardo con `solicitudes:imprimir` (el usuario sigue sin `reportes:abrir`).
- typecheck, lint y 137 pruebas; app reiniciada.

### 2026-12-02 (PC de casa de Christopher) - Correo institucional sugerido
- Revision de los 231 correos registrados (todos @fae.mil.ec): 74 % inicial del primer nombre + primer apellido; 17 % primer nombre completo + primer apellido (casi siempre porque el corto ya lo tenia otra persona); el resto, con el segundo nombre o la inicial del segundo apellido.
- `src/shared/correoInstitucional.ts` (con pruebas): candidatos en ese orden, sin tildes ni enes, "DE LA TORRE" como un apellido; quita los que ya tiene otra persona y, si 3 o mas personas del escalafon comparten inicial y apellido, pone primero el nombre completo. Medido contra los registrados: 76 % acierta la primera opcion, 92 % esta entre las 3 primeras.
- Canales `personal:opciones-correo` (Altas) y `solicitudes:opciones-correo` (portal, solo la propia persona); `opcionesDeCorreo` en datos/personal.ts.
- Altas y portal: si la persona no tiene correo (ni en sus equipos), el campo se llena con el sugerido y debajo sale "Sugerido con el formato de los correos de la FAE; corrijalo si no es el suyo. Otras opciones: ..." (`components/SugerenciaCorreo.tsx`). En Altas se guarda como antes al generar; en el portal se guarda al pulsar "Generar ticket".
- Ajuste a pedido de Christopher: sin texto ni opciones debajo (se quito `SugerenciaCorreo`); en el portal el correo sugerido se ve en gris y se cambia con "Modificar datos".
- typecheck, lint y 137 pruebas.

### 2026-12-02 (PC de casa de Christopher) - Portal: Modificar datos en el paso 1
- Como en Altas: "Modificar datos" desbloquea directoria, seccion, subseccion (listas sin agregar), telefono y correo; "Actualizar datos" / "Cancelar". Mientras se edita, "Generar ticket" queda deshabilitado.
- "Generar ticket" del paso 1 pide confirmacion como en Altas ("¿Esta seguro de generar el ticket?", "Si, generar" / "Revisar los datos").
- Nota del paso 1 acortada: "Verifique sus datos; si algo no es correcto, comuniquese con TICs."
- Grado y reparto no los cambia el solicitante (vienen del escalafon; el reparto decide el numero del ticket): los cambia TICs.
- Canales nuevos `solicitudes:catalogos` y `solicitudes:actualizar-datos` (solo su cedula, con `usuarioActivo`; valida telefono, correo y que la seccion sea de la directoria y la subseccion de la seccion; reusa `actualizar_personal` y `guardar_correo` y queda en la actividad). El usuario sigue sin acceso a `personal:actualizar`. Prueba en permisosIpc.
- typecheck, lint y pruebas; app reiniciada.

### 2026-12-02 (PC de casa de Christopher) - Portal con el mismo registro que Altas
- Pedido de Christopher: el solicitante genera su ticket casi igual que el administrador y el tecnico (Altas, `NuevoTicket`). PortalUsuario ahora tiene los mismos dos pasos (Steps "Solicitante" y "Problema"):
  - Paso 1: tarjeta "Nuevo ticket" con sus datos bloqueados (cedula, nombres, grado, reparto, directoria y seccion, subseccion, correo), telefono editable, cuantos equipos tiene; Cancelar / Generar ticket. Reemplaza la pantalla "Verifique sus datos".
  - Paso 2: la misma hoja (titulo "FORMULARIO DE REGISTRO DE SOPORTE TECNICO Y TICKETS", "TICKET N.º", datos con telefono, ficha del equipo elegido, "DESCRIPCION DEL PROBLEMA (REPORTE DEL USUARIO)") y botones fijos al pie Atras / Registrar ticket.
- Lo que solo TICs hace no esta en el portal: buscar a otra persona, modificar datos del escalafon, prioridad, recibir el equipo, registrar o asignar equipos.
- typecheck, lint y 132 pruebas; visto en la app (paso 1 y paso 2).

### 2026-12-02 (PC de casa de Christopher) - Portal: verificar datos, tickets creados y equipos
- Al pulsar "Generar orden de trabajo" (portada o menu) sale primero la pantalla "Verifique sus datos" (no una ventana: pantalla con "Volver a Inicio" arriba y botones "Regresar" y "Mis datos son correctos"; vista `verificar` de PortalUsuario) (nombre con grado, cedula, ubicacion, telefono, correo, equipos); con "Mis datos son correctos" se abre la hoja. Si algo esta mal, se le pide comunicarse con TICs.
- Inicio del solicitante: lista "Tickets creados por usted" (N.º, fecha, estado, equipo, falla, PDF) y "Mis equipos" (codigo, tipo, marca y modelo, ubicacion). Las tarjetas de estado filtran la lista. `solicitudes:resumen` devuelve tambien sus ultimas 100 ordenes (`OrdenSolicitante`), siempre por la cedula de la sesion.
- typecheck, lint y 132 pruebas; app reiniciada.

### 2026-12-02 (PC de casa de Christopher) - Equipo que no aparece en el portal
- Pedido de Christopher: la persona no registra equipos (el inventario lo mantiene TICs). En el portal, tarjeta "Mi equipo no aparece" con un campo para describirlo (tipo, marca, modelo, sticker; hasta 200 caracteres).
- El servidor (`solicitudes:registrar`, campo `equipoNuevo`) lo pone como primera linea de la descripcion: "Equipo por registrar: ..." (`src/shared/equipoPorRegistrar.ts`, con prueba). Sin migracion.
- Atencion: etiqueta "Equipo por registrar" en la lista y, en el panel, la fila que pide registrarlo en Equipos con el custodio y anotar su codigo en el ticket. La confirmacion del portal lo muestra.
- typecheck, lint y 132 pruebas; app reiniciada a pedido de Christopher.

### 2026-12-02 (PC de casa de Christopher) - Ubicacion en una linea, hoja en Atencion y confirmacion del portal
- Hoja de trabajo (`src/main/ordenTrabajo.ts`, la usan Consulta, Modificacion, el PDF y ahora Atencion): "Direccion / Dependencia" y "Oficina / Ubicacion" pasan a una sola fila "Ubicacion" con reparto · directoria · seccion · oficina del equipo, como el Rastreo. Ya no hay espacio para escribir la oficina a mano en la vista (no se guardaba).
- Atencion tecnica: debajo del panel del ticket, la hoja de trabajo solo para ver (`components/HojaDelTicket.tsx`, `vistaOrdenes(id, false)`); se vuelve a pedir al cambiar estado, tecnico o prioridad.
- Portal de solicitantes: la confirmacion antes de enviar muestra sus datos (nombre con grado, cedula, ubicacion, telefono, equipo o servicio, falla) con "Generar orden de trabajo" y "Corregir".
- typecheck, lint y 130 pruebas. Falta verlo en la app: cambia el proceso principal y hay que reiniciar.

### 2026-12-02 (PC de casa de Christopher) - El mismo Inicio para los tres roles
- Pedido de Christopher: administradores, tecnicos y solicitantes con lo mismo. La portada y las tarjetas pasan a `components/TarjetasInicio.tsx` (`PortadaInicio`, `GrupoTarjetas`, `EstadoCifras`); `pages/Inicio.tsx` las usa para TICs y `pages/usuario/InicioSolicitante.tsx` para el portal.
- Tecnico: menos tarjetas (esperando, siendo atendidos, atrasados, prioritarios; equipos registrados, en bodega y en reparacion). Administrador: todas.
- Solicitante: sus ordenes esperando, siendo atendidas, en espera de repuesto, solucionadas este ano y sus equipos (tarjetas que solo informan, `.inicio-tarjeta-fija`); boton "Generar orden de trabajo". Canal nuevo `solicitudes:resumen` (cuenta por la cedula de la sesion, con `usuarioActivo`), en `permisosIpc` para el rol usuario, con su prueba.
- Portal: menu lateral igual al de TICs (Menu oscuro con "Inicio" y "Generar orden de trabajo"); se quito el recuadro con el nombre (va en el menu de perfil, como en TICs). Tras enviar una orden, ademas de "Generar otra orden", "Ir al inicio". La hoja del tecnico y la del administrador ya eran la misma (`NuevoTicket`); la del portal usa las mismas tarjetas desde hoy.
- typecheck, lint y 130 pruebas. Falta verlo en la app: cambia el proceso principal y hay que reiniciar.

### 2026-12-02 (PC de casa de Christopher) - Portal de solicitantes con las tarjetas de Altas
- "¿Cuál es su problema?" del portal (`PortalUsuario.tsx`) deja la lista desplegable y usa `OpcionesTarjeta` como Altas: sus equipos asignados, Red o internet, Impresora compartida y Otro servicio, con el subtitulo gris "Sin equipo asignado" si no tiene equipos. Estado `eleccion` ("p<id>" o "ninguno:..."); `equipoId` sale de ahi y el canal `registrarSolicitud` no cambia. Ahora hay que elegir antes de enviar (antes quedaba "servicio" por defecto); con un solo equipo se marca solo.
- "Omitir por ahora" en la clave temporal del portal: Christopher decidio dejarlo sin omitir (la clave temporal es la cedula).
- typecheck, lint y 130 pruebas. No se vio en la app: estaba abierta una sesion de administrador con un ticket a medias en Altas y no se recargo.

### 2026-12-02 (PC de casa de Christopher) - Pantalla de Inicio con cifras
- Nueva `src/renderer/src/pages/Inicio.tsx` y `Inicio.css`, ruta `/inicio`, primera opcion del menu y pantalla al entrar (antes Altas; `*` redirige a `/inicio`). Estilo pedido por Christopher a partir de apps de fuerza aerea: portada con la foto del avion (`assets/portada.jpg`, la foto anterior del ingreso) bajo velo azul marino, titulo "MESA DE AYUDA FAE" con las letras originales, nombre y rol, botones "Nuevo ticket" y "Actualizar cifras".
- Primero se hicieron tarjetas con cada opcion del menu; Christopher las vio redundantes con la barra lateral. Quedaron tarjetas con cifras que llevan a donde se atiende: tickets esperando, siendo atendidos, atrasados (mismo calculo que Atencion, `diaDePlazo` con `diasAtencion`), casos prioritarios abiertos, en espera de repuesto, equipos por devolver (avisos de la campana); equipos registrados, con responsable, en bodega, en reparacion y sin custodio. Atrasados y prioritarios con algo pendiente llevan borde rojo suave. Datos: `bandejaAtencion`, `listarAvisos` y `resumenEquipos`, sin canales nuevos.
- `PanelEquipos` acepta `state.situacion` para abrir con ese filtro (las tarjetas de equipos).
- typecheck, lint y 130 pruebas. Revisado en la app con el administrador maestro.

### 2026-12-02 (PC de casa de Christopher) - Ingreso con estilo de portada
- Christopher eligio el logotipo FAE con la Tierra ("fae planet") con un estilo de portada tomado de una web de fuerza aerea: `assets/ingreso.jpg` reemplazado (reducido a 1672 px de ancho, JPG 90, 123 KB; original en `DESARROLADORES/imagenes_fuente/src/renderer/src/assets/ingreso_fae_planeta.jpg`). Se probo antes la foto del avion con el mismo estilo; queda en el historial de git.
- `.login-escena`: imagen entera (`contain`, para no cortar las letras) sobre negro y velo azul marino `rgba(27,31,78,.45)` (mas suave que la referencia para que la Tierra siga azul). Se probo el titulo centrado en letra angosta (Bahnschrift Condensed) y Christopher pidio volver a las letras originales: "MESA DE AYUDA" / "FAE" en dos lineas, abajo a la izquierda, como antes. Revisado en la app.

### 2026-12-02 (PC de casa de Christopher) - Guias movidas a DESARROLADORES
- `README.md`, `INSTALACION.md` y `COMO_USAR_HELPDESK.md` pasan con `git mv` de la raiz a `DESARROLADORES/guias/` (en `DESARROLADORES` ya habia otro `README.md`, el del material interno).
- Ajustados: `scripts/preparar_paquete_instalacion.mjs` (el paquete sigue llevando `SERVIDOR/INSTALACION.md` y `CLIENTES/COMO_USAR_HELPDESK.md`), `DESARROLADORES/preparar_entrega.mjs` (la entrega fuente las sigue poniendo en la raiz), `docs/ARQUITECTURA.md` y el indice de `DESARROLADORES/README.md`.
- GitHub ya no muestra un README en la portada del repositorio.

### 2026-12-01 (PC de casa de Christopher) - Base completa en un archivo y migraciones al historial
- `db/base_completa.sql` (nuevo): la base entera en un solo archivo. Se genero con `pg_dump --no-owner --column-inserts` de una base vacia construida solo con `schema.sql` y las migraciones 001 a 067 (con `search_path=public`), no desde una base con datos: no trae personas, tickets ni equipos. Trae los catalogos iniciales, los 82 bloqueos `REVOKE ... FROM PUBLIC` de las funciones delicadas y el administrador `general` con clave temporal. `servidor_id` queda como `gen_random_uuid()` para que cada base nueva tenga el suyo. Sin las lineas `
estrict`.
- Comprobado: cargada en una base nueva con `--single-transaction` y `usuario_app.sql`, su volcado completo (estructura, datos y permisos) es igual al de la base hecha con las migraciones, salvo la forma en que PostgreSQL escribe algunos CHECK. La estructura tambien coincide con la base real de casa (solo cambian tildes en comentarios y el `search_path` de algunas funciones).
- Migraciones 001 a 067 y `schema.sql` movidas con `git mv` a `DESARROLADORES/migraciones` (con `LEEME.md`: para que sirven y como regenerar la base completa). `usuario_app.sql` pasa a `db/usuario_app.sql`; actualizados `electron-builder.yml`, `asistente_restaurar.ps1`, `revisar.ps1` y `preparar_paquete_instalacion.mjs` (el paquete lleva `SERVIDOR/db/base_completa.sql` y `usuario_app.sql`).
- Pruebas: `db/migraciones/migraciones.test.ts` pasa a `db/base_completa.test.ts` y carga la base completa en el esquema temporal (cambia `public.` por el esquema de la prueba) y copia el escalafon real. 138 de 138; `npm test` 130 de 130, typecheck y lint limpios.
- Documentado en README, INSTALACION (crear base nueva), ARQUITECTURA, ACTUALIZAR_PC y el generador del manual tecnico.
- Ojo: en una base nueva los grados llegan vacios y se cargan con el escalafon con prioridad 1 (Baja); la prioridad por escalafon de la 067 solo se aplico a los grados que ya existian. Se ajusta en Administracion > Prioridad por grado. Las bases con datos (oficina, respaldos) ya la traen.

### 2026-12-01 (PC de casa de Christopher) - Ver equipo en el Rastreo sin ir al Panel

- Christopher: en Rastreo, "Ver equipo" llevaba al Panel de equipos. La ficha del equipo sale de PanelEquipos a su propio componente, pages/admin/equipos/panel/FichaEquipo.tsx (PanelLateral, datos, movimientos, actas; las acciones de mover y corregir solo si se pasan alMover y alEditar). El Panel la usa igual que antes. Rastreo la abre en su misma pantalla con las mismas acciones (Cambiar custodio, A la bodega, A reparacion, Corregir datos, Dar de baja), con FormularioEquipo y MovimientoEquipo; despues de cada cambio se vuelven a leer la ficha y el rastreo, y se ofrece el acta. Verificado en la app: la ficha abre en /rastreo-equipos, con sus 5 acciones, y cierra con la X. Typecheck, lint y 130 pruebas correctos.

### 2026-12-01 (PC de casa de Christopher) - Usuario del equipo con el custodio si esta vacio

- Pedido del ingeniero (via Christopher): la columna "Usuario" (usuario de Windows del equipo) salia en blanco; ningun equipo de los 317 lo tiene (la matriz del inventario no lo traia). Si esta vacio, se muestra el nombre del custodio. Nuevo usuarioDeEquipo() en shared/inventario.ts, usado en las columnas del Reporte de equipos (pantalla, Excel y PDF, columnasEquipo.ts), en la lista y la ficha del Panel de equipos y en los equipos asignados de Altas. Solo se muestra: lo guardado no cambia y el campo "Nombre de usuario" del formulario sigue vacio hasta que alguien lo escriba. Typecheck, lint y 130 pruebas correctos; app reiniciada.

### 2026-12-01 (PC de casa de Christopher) - Persona afectada y entregante separados

- Christopher aprobo que el ticket se registre a nombre de quien necesita atencion y no de quien transporta el equipo. Ejemplo acordado: computadora del general, ticket del general, cabo registrado como entregante. El grado para la prioridad sigue siendo el de la persona afectada; se conservan los ajustes manuales de prioridad existentes.
- Eliminada la opcion Otro equipo registrado de Altas y la equivalente del panel EquiposAsignados, incluidos apertura y callback del selector global. Solo se eligen equipos de la persona o servicios sin equipo como red, impresora compartida y otro servicio. El selector y canal de busqueda anteriores quedan sin acceso desde Altas; no se eliminan archivos ni interfaces compartidas.
- El primer campo se llama Persona que necesita atencion; el resumen de confirmacion usa ese mismo concepto. En recepcion se pregunta Quien entrega el equipo, con cedula y nombre separados del solicitante. El campo empieza vacio para exigir identificar a quien entrega realmente; sigue disponible Es el mismo solicitante. Se guardan los campos entregadoPor/entregadoCedula existentes, sin migracion ni modificacion de tickets anteriores.
- Si falta el equipo o su asignacion esta equivocada, se ofrece revisar el Panel de equipos; Registrar equipo nuevo sigue separado. Al volver se actualiza la ficha seleccionada y se invalida una seleccion que ya no aparece entre sus equipos. Se conservan las revisiones y descartes de respuestas antiguas al cambiar persona.
- El canal tickets:registrar consulta equiposDePersona antes de guardar y rechaza un codigo que no corresponda a sus equipos activos; admite TIC o codigo patrimonial por compatibilidad. Una recepcion fisica requiere identificador del equipo. Se comprueba que la sesion no haya cambiado durante la consulta. Es una comprobacion de asignacion previa al guardado, sin nueva restriccion SQL ni bloqueo transaccional sobre movimientos simultaneos de inventario.
- PortalUsuario deja de describir la opcion sin equipo como otro equipo y la presenta como servicio compartido. Fuentes de la hoja, diseno sobrio y demas cambios previos conservados.
- Tipos, compilacion final, ESLint de los cuatro archivos, formato y diff correctos. Persiste aviso previo de tamano del renderer de 1,69 MB. Sin suites, consultas de comprobacion o guardados en base real, revision visual, reinicio, commit ni push. Requiere apertura normal nueva para cargar tambien el cambio de main.

### 2026-12-01 (PC de casa de Christopher) - Segoe UI en los campos azules de la hoja

- Christopher pide que los cuadros azules usen la misma fuente que el login. Variable fuente-campos-hoja con la misma pila del login (Segoe UI en Windows), aplicada solo a inputs, textarea y seleccion del formulario de la hoja. CampoPersonaEquipo toma esa variable dentro de la hoja y conserva su fuente anterior fuera de ella.
- Las opciones siguen en Arial y el documento con sus etiquetas en Times New Roman; no se cambia el body ni la fuente de otras pantallas. Se conserva el tamano y la apariencia de los campos.
- ESLint y diff correctos. Sin suites, revision visual, reinicio, datos, commit ni push. Tipos y compilacion correctos; persiste el aviso previo del renderer de 1,69 MB.

### 2026-12-01 (PC de casa de Christopher) - Correccion del alcance de la fuente solo a la hoja

- Christopher aclara con captura de Otro equipo registrado que la fuente pedida era la de esas opciones y solo dentro de la hoja. El cambio anterior a la fuente general fue una interpretacion incorrecta.
- Se restaura la fuente original del body y se retira fontFamily del ConfigProvider general de App. EquipoRapido deja de imponer Arial en su pantalla. Las mejoras de datos y distribucion del formulario se conservan.
- Las dos variables de fuente quedan declaradas solo en registro-ticket-hoja. HojaPapel aplica Arial a sus controles mediante su propio ConfigProvider; opciones y campos comparten esa fuente y documento/etiquetas conservan Times New Roman. CampoPersonaEquipo conserva su fuente anterior fuera de la hoja y toma la fuente local dentro.
- ESLint de los tres TSX y diff correctos. Sin suites, comprobacion visual, datos, migraciones, reinicio, commit ni push. Tipos de ambos procesos y compilacion correctos; persiste el aviso previo de tamano del renderer de 1,69 MB.

### 2026-12-01 (PC de casa de Christopher) - Ingreso de equipos claro y fuentes uniformes

- Pedido a partir de cuatro capturas: quitar la busqueda repetida bajo Otro equipo registrado, separar el modelo del procesador, revisar datos ambiguos y usar solo la fuente del documento y la de las opciones en el formulario.
- Altas abre la busqueda desde la tarjeta Otro equipo registrado; eliminado el segundo boton equivalente. Volver a pulsar la tarjeta permite cambiar la seleccion y cancelar conserva el equipo ya elegido. El registro de un equipo nuevo y la ficha elegida siguen disponibles.
- EquipoRapido usa filas con ancho flexible, opciones que pasan de linea y etiquetas encima en pantallas angostas. Familia del procesador y modelo exacto quedan en filas separadas, con modelo opcional y etiqueta propia. Cambiar la familia limpia el modelo anterior.
- El registro requiere custodio valido, tipo y eleccion de marca. Se quita el tipo preseleccionado. Marca no identificada permite registrar sin inventar un fabricante y envia marca vacia; Generico / ensamblado conserva el valor previo Generico (clon). Numero de serie y modelo del equipo son opcionales; se elimina la casilla que confundia no conocer la serie con que el equipo no tenga una.
- Procesador, RAM, discos y sistema operativo estan en Especificaciones tecnicas (opcional). RAM indica GB. Los discos no presuponen SSD ni HDD: se guarda solo el tipo o capacidad conocidos y se omiten las filas totalmente vacias. Nombre en la red, codigo del bien, IP y MAC se agrupan en Datos de inventario y red (opcional). Se mantiene la identificacion TIC automatica y no se pide un codigo manual de soporte.
- Fuente de interfaz Arial para opciones y controles; Times New Roman para el documento y sus etiquetas. Variables en main.css, token de Ant Design y reglas de Altas/EquipoRapido alineados. CampoPersonaEquipo deja de forzar Consolas y usa cifras tabulares con la fuente del campo. No se cambian las plantillas impresas de informes tecnicos.
- Compatibilidad comprobada por lectura de IPC y registrar_equipo: ya admiten esos datos opcionales; no se requiere migracion. Un TIC unico identifica la ficha; sin serie ni codigo externo no se afirma deteccion de duplicados del mismo equipo fisico. Conviene buscar la ficha antes de registrar otra.
- ESLint de los cuatro TSX, tipos de ambos procesos, build y diff correctos. Persiste el aviso previo de tamano del renderer de aproximadamente 1,69 MB. Sin suites ni validacion visual o guardados de comprobacion. Ventana conservada sin reiniciar por el ticket en curso; lo compilado se carga en la proxima apertura normal. Sin cambios de base, migraciones, commit ni push; cambios previos conservados.

### 2026-12-01 (PC de casa de Christopher) - Buscar equipos fuera de los filtros sin perder el nombre

- Christopher mostro la busqueda AVILES RIBADENEYRA sin resultados porque el selector estaba en ESMA y el equipo pertenece a COMG. Aprobo buscar primero con los filtros y ampliar automaticamente cuando no haya coincidencias, sin cambiar silenciosamente sus selecciones.
- paginaEquiposParaTicket consulta el alcance actual y, si da cero, hay al menos dos caracteres escritos y algun filtro de ubicacion, repite el conteo sin esos filtros. Sin texto o con una letra no amplia. Mantiene una sola transaccion REPEATABLE READ READ ONLY, equipos activos, timeout de 15s por consulta y paginas de 20. Conteo, pagina y repartos de las coincidencias proceden de la misma imagen de datos.
- La busqueda compara todas las palabras sin depender de su orden, ignorando mayusculas y tildes espanolas, incluido n/ñ. Los signos se tratan literalmente mediante strpos y los terminos van como parametros. Admite los identificadores, responsable, marca/modelo y ubicacion; cedula, TIC, codigo o serie exactos aparecen primero.
- El selector informa Sin coincidencias en ESMA y cuantos equipos hay en COMG u otros repartos, conservando reparto/directoria/seccion visibles. Quitar filtros de ubicacion conserva el texto escrito. Las filas muestran la cedula del responsable y su ubicacion para distinguir homonimos y varios equipos. Si no hay resultados globales se dice que no se encontraron equipos, sin afirmar que la persona no exista.
- Se conserva el descarte de respuestas antiguas, el bloqueo de elegir durante carga/error y la seleccion explicita. No se modifica responsable, ubicacion o inventario al seleccionar. PaginaEquipoTicket agrega metadatos opcionales; sin nuevos canales, permisos, dependencias ni migraciones.
- Tipos de ambos procesos, ESLint de los tres archivos y build correctos; diff sin errores. Persiste aviso previo renderer1,69MB. Sin suites ni consultas de comprobacion a la base real; SQL y recorrido visual pendientes de verificar en la app. Ventana en uso no reiniciada porque hay un ticket en curso; el cambio de main requiere reinicio normal. Sin commit ni push.

### 2026-12-01 (PC de casa de Christopher) - Prioridad con presentacion sobria y reinicio

- Christopher pidio quitar la llama de Caso prioritario y hacer mas profesional la fila de prioridad. Retirado el icono decorativo tanto del checkbox como de la etiqueta de las listas. Se conserva el nombre Caso prioritario.
- PrioridadTicket usa seleccion con borde y fondo azul tenue para los cuatro niveles, sin bloques solidos grises, dorados o rojos. El checkbox usa texto neutro de peso medio. La barra de Modificacion adapta los tonos al modo oscuro; la hoja conserva su presentacion clara.
- El estado manual se expresa como Prioridad ajustada y muestra la sugerida por grado. Restablecer sugerida es ahora un boton real accesible por teclado. La indicacion queda alineada debajo. Al marcar Caso prioritario no se repite una nota bajo el control; su ayuda sigue explicando el efecto sobre prioridad y orden de atencion.
- No cambian los niveles, el calculo por grado, el bloqueo de seleccion al marcar caso prioritario ni los datos enviados al guardar. Se conservan los colores de las etiquetas de nivel y la franja de los casos prioritarios en Atencion para reconocer su importancia.
- Tipos de ambos procesos, ESLint del TSX, build y diff correctos; aviso previo del renderer alrededor de 1,69 MB. Sin suites ni comprobacion funcional de registros. Reinicio expresamente pedido: cierre normal del proceso 4084 y apertura del 9012 desde C:\Proyectos\HelpDesk-FAE, ventana HelpDesk TI respondiendo. Sin cierre forzado, commit ni push.

### 2026-12-01 (PC de casa de Christopher) - Revision de ayudas en todas las pantallas

- Christopher preciso que la reduccion de notas obvias debe cubrir todas las pantallas, no solo ingreso. Inventariadas y revisadas 377 declaraciones en 72 archivos, ademas de ayudas generadas por diccionarios y menus. Detalle y tabla por archivo en REVISION_AYUDAS_2026-12-01.md.
- Retiradas 189 ayudas redundantes en 55 archivos, mas ocho entradas de campos obvios en los diccionarios de registro y ficha del equipo. Filtros, buscar, Abrir, Cerrar, Cancelar, Volver, nombres, correo, modelo y seleccion de tecnico conservan sus controles sin explicaciones repetidas. Tambien se simplificaron perfil, modo claro/oscuro, controles de ventana y avisos compartidos.
- Se mantienen alcance de exportaciones, identificacion TIC/codigo del bien, tecnicismos de inventario, efectos de operaciones, plazos, permisos, recuperacion, respaldos y requisitos pendientes. Los iconos solos conservan etiquetas breves y accesibilidad. Actualizar datos no duplica su nombre cuando muestra texto; Guardar equipo solo explica los requisitos si faltan datos. BotonConAyuda sin contenido devuelve el boton normal.
- Comparacion estatica de 727 atributos funcionales de los archivos anteriores frente a los editados: sin diferencias en manejadores, valores, name, reglas, desactivacion, obligatoriedad y validaciones. Conservadas las claves de los avisos y opciones de tema al retirar sus envoltorios. No cambian consultas, confirmaciones ni permisos.
- ESLint de 58 archivos, tipos de ambos procesos, build y diff correctos; aviso previo renderer1,69MB. Sin suites ni revision visual en la ventana. Sin reinicio automatico, base, Windows, commit o push durante este ajuste. Ediciones previas de prioridad, tarjetas y equipos conservadas. Memoria y criterio de ayudas actualizados para toda la aplicacion.

### 2026-12-01 (PC de casa de Christopher) - Opciones de Altas como tarjetas

- Christopher veia las opciones de Altas anticuadas y poco intuitivas. Nuevo OpcionesTarjeta.tsx (+ .css): todas las opciones a la vista como tarjetas con icono, titulo y una linea de explicacion; se elige con un clic en toda la tarjeta, sin circulito; la elegida queda con borde y fondo azul, icono en azul solido y una marca en la esquina; al pasar el mouse sube 1 px con sombra suave. Teclado: Tab y Enter o Espacio (role radiogroup/radio).
- "¿Cuál es su problema?" deja la lista desplegable: Su equipo (uno por equipo asignado), Otro equipo registrado, Red o internet, Impresora compartida y Otro servicio. "¿La persona deja el equipo en TICs?" usa las mismas tarjetas (dos columnas; sin el borde punteado). Se quitaron los estilos anteriores de NuevoTicket.css.
- Typecheck, lint y compilacion correctos. Vista previa en la app con una muestra temporal (ya retirada); no se recargo porque Christopher tenia un ticket abierto en Altas.
- Ajuste por pedido de Christopher ("facil e intuitivo pero nunca infantil"): sin cuadro de color detras del icono (icono de linea gris, azul en la elegida), sin elevacion ni sombra al pasar el mouse, esquinas de 8 px. El icono de "Caso prioritario" pasa de fuego a bandera.
- Bajas, buscar por N.º: la lista de repartos cortaba las siglas ("A..."). Campo de 150 px y lista de 240 px (popupMatchSelectWidth). App recargada.
- "¿Cuál es su problema?": si la persona no tiene equipos a su nombre, se avisa "Sin equipo asignado: no tiene equipos a su nombre en el inventario." como subtitulo gris sobre las tarjetas (primero fue una tarjeta gris, pero parecia una opcion y confundia; Christopher pidio un subtitulo).
- Interruptor Oscuro/Claro: al abrir el menu del perfil por primera vez despues de iniciar la app, el relleno no se veia (la medida salia en cero porque el menu aun no tenia su ancho). InterruptorTema mide de nuevo con ResizeObserver cada vez que cambia su tamano y no coloca el relleno con ancho cero.
- Altas, equipo afectado: "Registrar equipo nuevo" y "Revisar asignación en el Panel de equipos" salian pegados; ahora van en una linea propia "¿No aparece el equipo?" con un separador. "¿Quién entrega el equipo?" vuelve a venir con el solicitante (la otra sesion lo habia dejado sin preseleccion; Christopher pidio lo automatico): nuevo EntregaEquipo.tsx con dos tarjetas, "El mismo solicitante" (con su nombre y C.I., elegida) y "Otra persona" (despliega el buscador de CampoPersonaEquipo: cedula o nombre, y nombre a mano si no consta; queda constancia en el ticket). Typecheck, lint y compilacion correctos; sin recargar porque Christopher tenia un ticket abierto.
- "Asignar o corregir equipos (Panel de equipos)" confundia: llevaba al Panel filtrado en la bodega sin decir que hacer, y no servia para un equipo de alguien que ya salio. Ahora "Asignar equipo existente" abre en la misma Altas el panel AsignarEquipoPersona.tsx: "Buscar un equipo" (codigo TIC, serie, nombre o la persona que lo tenia; muestra a cargo de quien esta) o "Libres en bodega"; al elegir, muestra "Ahora esta a cargo de" y "Pasara a", pide el motivo (viene propuesto) y "Confirmar asignacion" hace el Cambio de custodio del Panel (panel-equipos:mover), que queda en el historial del equipo. Al terminar se vuelven a leer los equipos de la persona. Mismo cambio en el paso 2 ("¿No aparece el equipo?") y en el panel de equipos asignados ("Asignar otro equipo existente"). Se quito irAlPanel de Altas. App recargada.
- La ficha del equipo en el Panel no cerraba con la X. Causa: Altas sigue montada (oculta) al ir a otra pantalla, y sus paneles laterales (equipos asignados y "Asignar equipo a...") quedaban abiertos encima del Panel. Ahora solo se abren en /altas (abierto && pathname === '/altas'). Verificado en la app: la ficha abre y cierra con la X.
- "Asignar equipo a..." tambien quedaba encima como panel lateral. Christopher pidio que funcione como "Registrar equipo nuevo": ahora es una pantalla propia, pages/admin/equipos/AsignarEquipo.tsx (ruta /asignar-equipo, marca Altas en el menu), con [<- Altas] arriba, el mismo contenido (Buscar un equipo / Libres en bodega, confirmar con motivo) y, al confirmar, vuelve a Altas, que vuelve a leer los equipos de la persona. Se borro el componente AsignarEquipoPersona. App recargada.
- Paneles laterales estandarizados (pedido de Christopher: la X "tiene el error"). Causa real: la X quedaba debajo de la barra de la ventana (-webkit-app-region: drag), que en Electron se queda con el clic aunque el panel este encima (con clics simulados si cerraba, por eso no se vio antes). Arreglo en main.css: los paneles y su fondo empiezan a los 33 px (debajo de la barra) y no pasan del ancho de la ventana; paneles, ventanas, menus, listas, calendarios, globos y vistas de imagen con no-drag. Nuevo PanelLateral.tsx: encabezado igual en todos (X, titulo en una linea, etiqueta o acciones a la derecha), anchos normal 520 y amplio 760, pie opcional, Esc, destroyOnHidden, sinFondo para seguir usando la lista. Aplicado a los tres paneles del programa: ficha del equipo (Panel de equipos), equipos asignados (Altas; deja de flotar bajo la barra, se quito el estilo cajon-equipos) y asignar responsable (Equipos sin responsable). Verificado en la app: la X queda a 47 px y cierra. 130 pruebas, typecheck y lint correctos.
- Ingresar equipo (desde el Panel): "¿Quién queda a cargo del equipo?" con dos tarjetas, "Una persona" (el buscador de siempre) y "Bodega TICs" (todavia no se sabe a quien se entrega). Con la bodega, EquipoRapido guarda con el ingreso del Panel (panel-equipos:ingresar, custodio = ubicacion BODEGA TICS; el codigo TIC lo pone la base) y pide elegir el reparto (la base lo exige). Desde Altas sigue siendo la persona del ticket. OpcionesTarjeta con colores de modo oscuro fuera de la hoja de papel. Verificado en la app (las dos tarjetas y el formulario con la bodega); no se guardo ningun equipo de prueba.

### 2026-12-01 (PC de casa de Christopher) - Ayudas solo cuando aportan contexto

- Christopher aclaro que se exagero al agregar ayudas a todo: Clave, Usuario y el selector Usuario/Tecnico/Administrador son evidentes. El criterio vigente es explicar solo ambiguedades, alcance de exportacion, requisitos poco evidentes o consecuencias; no repetir la etiqueta ni explicar el icono del ojo.
- Login e InicioAutomatico: retirados los Tooltip de tipo de cuenta, identificacion, clave e ingreso. Login tampoco explica Salir, Volver al ingreso, recuperar o repetir la clave. CambiarClave usa campos normales sin globos repetitivos. Se conserva la ayuda del codigo de recuperacion y el aviso del nuevo codigo para administradores, pues tienen informacion especifica.
- Se mantienen requisitos visibles de clave segura, avisos de error y validacion de coincidencia. El dato de primer ingreso del solicitante pasa al placeholder de Clave, sin otra nota ni icono. No cambian autenticacion, datos ni manejadores.
- Tipos de ambos procesos, ESLint de los tres TSX y compilacion correctos; diff sin errores. Persiste aviso previo de tamano del renderer de unos 1,70 MB. Sin suites ni revision visual en la ventana; no se reinicia automaticamente. Sin base, Windows, commit o push durante este ajuste. Preferencia y registro de ayudas actualizados para no volver a agregar notas a todo.

### 2026-12-01 (PC de casa de Christopher) - Botones reconocibles en Rastreo

- Christopher mostro Rastreo en modo oscuro: los botones grises no diferenciaban acciones y parecian poco intuitivos. Las reglas generales de oscuro.css convertian los botones principales en grises. Se aplica una jerarquia local en RastreoEquipos.css, sin cambiar los colores globales: consultas con borde y texto azul legible, acciones de guardado con azul solido y texto blanco; los controles desactivados conservan su estado y ayuda.
- Pestanas con iconos y nombres Consultar ubicaciones y Reemplazar equipo. La seleccion se identifica mediante fondo, borde, franja inferior y mayor peso del texto. Reasignar se renombra porque el flujo retira un equipo a bodega y entrega otro a la misma persona.
- Ficha y movimientos pasa a Ver equipo, con icono de ojo; la ayuda explica que abre los datos y las entregas anteriores. Completar seleccionadas pasa a Completar ubicaciones. Revisar reemplazo abre la misma confirmacion existente. Las actas tienen icono de descarga. Las ayudas de las acciones desactivadas explican el requisito pendiente.
- BotonRecargar admite mostrarTexto y className opcionales. En Rastreo aparece Actualizar datos junto al icono. El resto de las pantallas conserva su presentacion anterior.
- Tipos de ambos procesos, ESLint de los dos archivos TSX y compilacion correctos; diff sin errores. Persiste el aviso previo de tamano del renderer, alrededor de 1,71 MB. Sin suites ni revision visual en la ventana. No se reinicia la aplicacion con formularios en uso: cambios disponibles en el siguiente reinicio normal.
- Solo presentacion y rotulos: no se cambian manejadores, permisos, consultas, confirmaciones ni requisitos de guardado. Sin base, migraciones, Windows, commit o push en este ajuste. Conservados los cambios existentes de prioridad y del resto del proyecto.

### 2026-12-01 (PC de casa de Christopher) - Niveles de prioridad y caso prioritario

- Pedido de Christopher: que la hoja salga sola con la prioridad segun el grado, una marca para lo urgente y que en Atencion se vea que va primero. Decisiones suyas: reparto por escalafon (Critica TGRL BGRL; Alta CRNL TCRN MAYO; Media CAPT TNTE SUBT SUBM SUBP SUBS; Baja el resto, servidores publicos incluidos), la marca se llama "Caso prioritario", la prioridad se puede cambiar a mano en Altas y Modificacion, y la de cada grado se ajusta en Administracion.
- Migracion 067_prioridad: grados.prioridad (1 a 4), tickets.prioridad y tickets.caso_prioritario. Los tickets anteriores toman la de su grado sin pasar por los disparadores. Disparador tickets_prioridad: sin prioridad al registrar usa la del grado; caso prioritario siempre Critica. registrar_ticket nuevo de 12 datos (el de 10 sigue para las PCs con la version anterior). cambiar_prioridad_grado para Administracion. tickets_despues (copia de la 039) anota "Alta del ticket · Caso prioritario", "Marcado como caso prioritario", "Quitada la marca..." y "Prioridad cambiada a ...". usuario_app.sql con los permisos. Aplicada en la base de casa.
- App: Altas muestra en la hoja la fila PRIORIDAD con los 4 niveles (sugerido por el grado, "Cambiada a mano" con "Usar la del grado") y la casilla "Caso prioritario" (PrioridadTicket.tsx). La hoja impresa marca la prioridad guardada y "CASO PRIORITARIO" en rojo. Atencion tecnica: columna Prioridad, primero los casos prioritarios y luego de Critica a Baja, con franja roja en la fila del caso prioritario. Modificacion: la prioridad se corrige en la barra de arriba (abiertos) y entra en "Guardar cambios". Administracion > "Prioridad por grado" (PrioridadGrados.tsx). Registro de actividad del cambio de grado. Una base sin la 067 no falla: la app no muestra la prioridad.
- Verificado: 138 pruebas de base (4 nuevas de la 067), 130 de la app, typecheck, lint y compilacion. Falta probarlo en pantalla: requiere reiniciar la app (cambio el proceso principal) y Christopher la estaba usando.
- Oficina: aplicar 067_prioridad.sql y despues usuario_app.sql.

### 2026-11-30 (PC de casa de Christopher) - Notas grises sin duplicar las ayudas

Christopher pidio retirar las instrucciones grises persistentes que repiten las ayudas al pasar el mouse y revisar el patron en todo el sistema. Se quitaron las dos notas de Altas de sus capturas y las equivalentes en portal, atencion, inventario, cuentas, ingreso y reportes. La informacion unica se mantiene en las ayudas de rotulos, titulos, pestanas y botones; Registrar y Enviar explican sus requisitos pendientes. CifraWidget ya no repite una descripcion debajo del numero.

Se conservaron datos de listas, conteos, resultados, avisos de funciones no disponibles, errores de validacion, restricciones de fin de ano y advertencia de baja irreversible. Se revisaron los textos secundarios de todas las pantallas; no se aplico una regla CSS para ocultarlos. Esta aclaracion reemplaza la decision anterior de dejar visible la instruccion neutral de responder o elegir equipo. Detalle y justificacion en AYUDAS_2026-11-30.md; estado del registro anterior actualizado.

Tipos, build y ESLint de los 26 archivos tocados correctos; diff sin errores. Solo persiste el aviso conocido de tamano del renderer. Sin suites ni revision visual; ventana actual conservada y cambios visibles tras reinicio normal. Sin cambios de base, Windows, commit o push durante este ajuste; se preservan los cambios existentes y concurrentes de otros trabajos. main conserva los 13 commits locales previos sobre origin/main.

### 2026-11-30 (PC de casa de Christopher) - Contraste de textos en modo oscuro

- Christopher mostro Notificaciones casi invisible y pidio revisar tambien el inicio en oscuro. Causa en estilos: el panel de avisos tenia fondo oscuro pero avisos-titulo conservaba #172c48; login-grande y login-encabezado conservaban #001529. Se agregaron colores claros bajo html[data-tema=oscuro], incluido el separador del ingreso.
- Misma revision en el titulo del mes del calendario, ayudas de cifras y nombre GENERAL del informe. Los iconos de widgets conservan su color de referencia aclarado con blanco y el icono de ayuda de pestana usa azul claro. Cambios solo en oscuro.css; se conserva el modo claro y la estructura de la hoja impresa. El tema guardado ya se aplica antes de renderizar el ingreso, por lo que estas reglas tambien corresponden al arranque en oscuro.
- npm run build correcto, incluidos ambos tipos, y diff sin errores; persiste aviso previo del renderer alrededor de 1,70 MB. Sin pruebas funcionales o visuales automatizadas, suites, cambios de base/Windows, commit ni push. Ventana en uso conservada; revision visual pendiente tras reinicio normal. Registro complementario en AYUDAS_2026-11-30.md.

### 2026-11-30 (PC de casa de Christopher) - Ayudas uniformes en toda la interfaz

- Christopher aprobo las notas grises de los botones y pidio extender el mismo estilo a las demas ayudas, leyendo el registro dejado en AYUDAS_CAMPOS_PENDIENTES.md. Lista completada y conservada como referencia. Detalle y justificacion en AYUDAS_2026-11-30.md.
- Nuevos CampoConAyuda y EtiquetaConAyuda para rotulos de formulario sin cambiar los controles ni su enlace; AyudaControl para filtros y campos sueltos. BotonConAyuda oculta la nota al pulsar y AyudaControl al pulsar o escribir, conservando eventos y referencias. Mismo Tooltip global gris, demora 0,6 s y teclado. Quitado CSS de extra flotante para evitar dos notas y conservar Quitar subseccion visible.
- Cubiertos ingreso/claves, Altas/portal, atencion, consultas/bajas, inventario/ficha/registro rapido, rastreo, usuarios/activacion, firmas, reportes/informe tecnico, respaldos, registros y controles de ventana. Recepcion de fin de ano, respuesta obligatoria y errores siguen visibles. Menus explican consecuencias; codigo del bien sigue secundario. No cambian acciones, confirmaciones ni permisos.
- Tipos, lint de archivos de ayudas con cero advertencias, compilacion y diff correctos; persiste aviso previo de renderer de alrededor de 1,70 MB. Sin suites, pruebas funcionales o datos reales. Cambios previos de tema y hoja blanca conservados. Ventana actual sin reiniciar por formularios pendientes; revision visual por el usuario tras reinicio normal. Sin cambios de base, Windows, migraciones, commit ni push. Main mantiene los 13 commits locales que ya habia al iniciar esta ampliacion.

### 2026-11-30 (PC de casa de Christopher) - Interruptor de tema animado e Ingresar equipo con volver

- Interruptor Oscuro/Claro del menu del perfil: el relleno es una pieza aparte que se desliza a la opcion elegida (0,26 s) y el icono gira al elegirse. La primera colocacion no anima. Anima aunque Windows tenga apagados los efectos (esta PC los tiene apagados). En el menu las dos opciones van a mitades iguales, sin hueco a la derecha. Archivos: InterruptorTema.tsx, main.css, oscuro.css. Verificado en la app por el puerto de depuracion (transicion activa, tema restaurado). Typecheck y lint correctos. Sin commit: main.css y oscuro.css tienen cambios sin guardar de otra sesion.
- Ingresar equipo: boton para volver arriba a la izquierda (Panel de equipos o Altas). Commit aparte hecho antes.
- Cambio de modo fluido (Christopher: "cambia medio raro"): cada parte cambiaba de color a su ritmo. cambiarTema (App.tsx) aplica el tema con flushSync dentro de document.startViewTransition (fundido de 0,32 s de toda la pantalla) y la clase html.cambiando-tema quita las transiciones propias mientras dura; solo el relleno del interruptor se desliza. Verificado en la app sin errores. Typecheck y lint correctos.
- Errores de color reportados por Christopher: (1) la hoja de registro del ticket (Altas paso 2 y Portal del usuario) es papel blanco, pero en modo oscuro sus rotulos, opciones y textos de ayuda salian en blanco y no se leian. Nuevo HojaPapel.tsx: la hoja usa siempre los colores claros de Ant Design (ConfigProvider anidado), mas reglas en oscuro.css para rotulos y notas. (2) Opciones en rojo de los menus (Cerrar sesion) al pasar el mouse: fondo celeste con letra blanca; ahora fondo rojo suave y letra roja, en claro y oscuro (main.css). El menu se verifico en la app en ambos modos; la hoja no se probo en pantalla porque llegar al paso 2 genera un ticket real. Correccion posterior: la regla de la hoja dejaba la nota gris flotante sin fondo y su texto se montaba sobre la pregunta de abajo; ahora conserva su recuadro claro (#f5f5f5, borde #d9d9d9).
- Notas de los campos: se probo darles el aspecto del Tooltip, pero Christopher vio redundancia (dos globos a la vez) y pidio deshacerlo. El estilo de .ant-form-item-extra en main.css y oscuro.css volvio a como estaba. Se quitaron todas las notas extra de Form.Item hechas en sesiones anteriores (Altas, Atencion tecnica, Modificacion y ficha del equipo) y quedaron listadas, con texto, condicion y archivo, en DESARROLADORES/AYUDAS_CAMPOS_PENDIENTES.md para rehacerlas con el estilo de BotonConAyuda. Se dejaron la nota de "¿Cuál es su problema?" (trabajo de ayudas en curso) y el boton "Quitar subsección" (es una accion). Typecheck y lint correctos; app recompilada y recargada.
- Menu lateral con animacion al desplegar (pedido de Christopher): el Menu va dentro de un ConfigProvider con motion activado solo para el (el resto sigue con motion: false). El grupo se abre y se cierra deslizandose (0,26 s), la flecha gira y las opciones entran una tras otra bajando 6 px (main.css, "Menu lateral"). Verificado en la app: se aplican las clases ant-motion-collapse-enter y -leave al abrir y cerrar grupos. Typecheck y lint correctos.
- Altas, "¿La persona deja el equipo en TICs?" (Christopher: las opciones se veian planas y pidio quitar el amarillo): ahora son dos tarjetas lado a lado con icono (herramienta / salida), titulo y una linea de explicacion ("Queda en TICs para revisarlo" / "Se atiende sin recibir el equipo"). Todo en azul: borde azul claro, borde azul al pasar el mouse y la elegida rellena de celeste con borde azul e icono en azul solido. Sin responder: borde punteado (antes fondo amarillo). En pantallas angostas van una debajo de otra. Archivos: NuevoTicket.tsx, NuevoTicket.css. Typecheck, lint y compilacion correctos. No se recargo la app porque Christopher tenia un ticket abierto en Altas.

### 2026-11-30 (PC de casa de Christopher) - Etiqueta del problema

- A pedido de Christopher, la etiqueta de seleccion del equipo o servicio en Altas cambia de Que tiene el problema a Cual es su problema, con tildes y signos en pantalla. Mismo texto aplicado en PortalUsuario. Solo redaccion; tipos y compilacion correctos, diff sin errores. Sin pruebas, datos, commit ni push. Pendiente reinicio para verlo en la ventana actual.

### 2026-11-30 (PC de casa de Christopher) - Reinicio para ver identificacion TIC

- A pedido de Christopher se cerro HelpDesk normalmente, se confirmo la salida y se abrio la compilacion actualizada del proyecto. Ventana HelpDesk TI respondiendo. Carga el selector de equipos por ubicacion/responsable y el identificador TIC automatico. Sin cierre forzado, ingreso automatizado, cambios de datos ni publicacion. Revision funcional pendiente con el usuario.

### 2026-11-30 (PC de casa de Christopher) - Codigo TIC automatico en los tickets

- Christopher aprobo usar el identificador TIC propio para soporte y dejar el codigo del bien como dato secundario. NuevoTicket elimina el campo manual, el aviso de sticker y el pedido de completar codigo del bien. La identificacion se deriva directamente del equipo elegido, sin estado duplicado ni posibilidad de editarla en Altas. La hoja muestra Identificacion de soporte y el resumen confirma equipo y codigo TIC. Se exige elegir equipo o servicio antes de registrar; los servicios no llevan codigo.
- EquiposAsignados identifica las tarjetas por TIC; el codigo del bien queda al final como opcional y su ausencia no cuenta entre los datos faltantes. El selector por ubicacion muestra tambien el TIC principal. El portal de solicitantes registra automaticamente el TIC elegido en el servidor.
- La orden impresa usa Identificacion del equipo y mantiene el identificador guardado en tickets anteriores; su alternativa es el TIC de la ficha. Revisadas las consultas existentes: equipoPorCodigo admite codigo del bien o TIC, y ticketsDeEquipo usa ambos mediante codigosDeEquipo. No se reescribieron tickets ni se aplicaron migraciones.
- Tipos, lint de los ocho archivos tocados y compilacion correctos, con aviso previo de tamano del renderer. Diff sin errores. Sin suites, pruebas funcionales ni cambios sobre base real. Ventana actual conservada por el ticket en curso; requiere reinicio normal tras completar lo pendiente. AYUDAS_2026-11-30.md y memoria compartida actualizados. Sin commit ni push.

### 2026-11-30 (PC de casa de Christopher) - Criterio de identificacion del equipo

- Christopher comunica que el ingeniero descarto pedir el codigo del bien para soporte; es dato secundario de bodega/contabilidad. Consulta como facilitar el control sin exigir que el usuario conozca un identificador.
- Revision de codigo: existe codigo TIC automatico y unico desde 043, con proteccion de cambios. Altas aun prioriza equipo.codigo sobre equipo.codigoTic al seleccionar y presenta el campo manual Codigo del equipo. Propuesta pendiente de confirmacion: elegir el equipo por responsable/ubicacion, completar automaticamente su identificador TIC no editable y conservar codigo del bien como dato opcional de la ficha. El identificador debe conservarse al cambiar de responsable o ubicacion. No implementar aun esta propuesta ni alterar vinculos historicos sin revisar los consumidores del codigo de ticket.
- Solo lectura del codigo y registro del criterio. Sin cambios funcionales, consultas a datos reales, pruebas, migraciones, commit ni push.

### 2026-11-30 (PC de casa de Christopher) - Elegir otro equipo por ubicacion y responsable

- Christopher observo que elegir otro equipo por codigo o IP resulta dificil incluso para TICs. NuevoTicket abre ahora SelectorEquipoTicket, una ventana sobria con filtros de reparto, directoria y seccion, busqueda por responsable, marca, modelo y datos del equipo. Comienza en el reparto del solicitante, permite ver todos y muestra responsable o lugar asignado, ubicacion, marca/modelo, identificadores y boton Usar equipo. La ficha elegida conserva responsable y ubicacion visibles para comprobarla.
- Nuevo canal equipos:elegir-para-ticket para tecnico/administrador, filtros validados y consulta parametrizada de solo lectura con conteo y paginas de 20. No queda limitado a los primeros 20 equipos. Respuestas anteriores se descartan al cambiar filtros o cerrar; los errores tienen reintento. Se conserva la busqueda anterior usada por Informe tecnico. Sin migracion ni cambios de custodio al elegir un equipo.
- Tipos, lint de los siete archivos modificados/nuevos y compilacion correctos; persiste aviso previo de tamano del renderer. Sin suites ni pruebas funcionales/de base; pendiente revision visual con el usuario. Ventana actual conservada por el ticket en curso: requiere reinicio normal despues de registrar el ticket para cargar proceso principal y preload nuevos. Sin datos reales modificados, Windows, commit ni push.

### 2026-11-30 (PC de casa de Christopher) - Cedula y reparto mas legibles

- Christopher aprobo quitar Confirme el reparto y pidio distinguir mejor cedula y reparto en cada resultado. El mensaje verde queda Persona encontrada en el escalafon, o su plural; la cabecera solo muestra la cantidad encontrada. Se quito la indicacion tambien de la ayuda de Usar persona.
- Cedula y reparto ahora tienen etiquetas separadas, valores de 14 px con peso 600, mayor contraste y espacio entre ambos, con adaptacion al modo oscuro. Nombre, seleccion, boton y reglas del buscador se conservan. Se actualizo AYUDAS_2026-11-30.md. Lint del componente, tipos, compilacion y diff correctos. HelpDesk reiniciado normalmente para ver los cambios.
- Sin pruebas funcionales, datos, migraciones, Windows, commit ni push; cambios locales anteriores conservados.

### 2026-11-30 (PC de casa de Christopher) - Verde solo en el mensaje del buscador

- Aclaracion de Christopher con dos capturas: conservar verde solo el texto Persona encontrada en el escalafon bajo el campo. Restaurada la lista a su aspecto anterior, sin iconos ni nombres o encabezado verdes. Retirados los estilos de confirmacion de main.css y oscuro.css; ambos vuelven a coincidir con HEAD. Esta decision reemplaza la entrada anterior Personas encontradas en verde. Lint del componente, tipos, compilacion y diff correctos. HelpDesk reiniciado normalmente para ver el ajuste, sin pruebas funcionales ni datos. Detalle vigente en AYUDAS_2026-11-30.md. Sin commit ni push.

### 2026-11-30 (PC de casa de Christopher) - Personas encontradas en verde

- Pedido de Christopher al ver la lista del buscador: poner en verde si se comprobo que la persona existe. CampoCedula muestra el nombre y una marca de comprobacion verdes cuando la persona consta vigente en el escalafon. Encabezado verde suave si todas las coincidencias visibles estan vigentes; las no vigentes conservan el aviso ambar. Colores equivalentes en modo oscuro.
- Cambio solo de presentacion en CampoCedula, main.css y oscuro.css; no altera la consulta, la validacion ni los datos. Detalle en AYUDAS_2026-11-30.md. Lint del componente con cero advertencias y diff correctos; npm run build correcto, incluidos tipos y compilacion. HelpDesk cerrado normalmente y abierto con el cambio para revision visual del usuario.
- Se conservan los cambios locales anteriores. Sin suites, base, migraciones, Windows, commit ni push.

### 2026-11-30 (PC de casa de Christopher) - Reinicio para ver las ayudas

- A pedido de Christopher se cerro HelpDesk normalmente y se abrio nuevamente la compilacion local actualizada. Ventana HelpDesk TI confirmada y proceso respondiendo. Sin cierre forzado, ingreso automatizado, cambios de datos ni publicacion. Revision visual de las ayudas a cargo del usuario.

### 2026-11-30 (PC de casa de Christopher) - Ayudas claras al pasar el mouse sobre los botones

- Pedido: Exportar Excel e Ingresar equipo no explicaban que hacen; el personal conoce Windows pero no tiene conocimientos tecnicos. Se agregaron explicaciones a mas de 70 acciones de inventario, Altas, Atencion, reportes, cuentas y consultas. Describen que datos se guardan o que se registra, sin cambiar las acciones.
- Nuevo BotonConAyuda, que conserva las propiedades y referencia del boton y permite consultar la nota tambien estando desactivado. BotonRecargar y BotonOpcion usan el mismo componente. En Panel de equipos, los iconos explican responsable, ficha y movimientos; la restriccion de equipos dados de baja o en reparacion tiene su motivo en la ayuda.
- App.tsx configura todas las notas Tooltip con fondo gris, texto blanco, espera de 0,6 segundos al mantener el mouse y 0,1 segundos al retirarlo; tambien se consultan con foco de teclado. Sin recuadros azules ni cambio de distribucion. Solucionar e Informe tecnico indican los campos pendientes en su nota.
- Criterio y alcance en AYUDAS_2026-11-30.md. Se normalizo el formato solo de archivos de codigo modificados; en Modificacion se agrego la dependencia estable setFirmas del callback de carga, resolviendo la advertencia previa sin alterar su funcion.
- npm run build correcto, incluidos tipos y compilacion. ESLint de los archivos de codigo modificados correcto con cero advertencias, tras corregir y volver a comprobar Modificacion. Diff sin errores. Persiste aviso del renderer de aproximadamente 1,67 MB. Sin suites, interaccion con datos o pruebas visuales de la aplicacion; revision visual pendiente.
- Se conservaron las correcciones locales R1-R5. Sin cambios de base, migraciones, Windows, credenciales, commit ni push. La rama main sigue con los 12 commits locales anteriores.

### 2026-11-30 (PC de casa de Christopher) - Correccion de los cinco hallazgos de la revision

- Christopher autorizo corregir los cinco hallazgos de REVISION_2026-11-30.md. El mismo informe conserva la revision inicial y agrega la tabla de correcciones y su justificacion.
- R1: callbacks estables en SelectorCustodio y FormularioEquipo para cortar las consultas repetidas por render. R2: revision por seleccion de solicitante en Altas; se descartan respuestas anteriores al cargar equipos y ubicacion, se limpian los datos del equipo anterior y se ordenan las respuestas de Buscar otro equipo.
- R3: se retiro la recarga automatica ante fallos de pantallas diferidas. Se puede volver a Altas conservando el ticket; recargar exige confirmacion, avisa del numero pendiente y limpia el aviso de ticket en curso solo al aceptar. R4: cedula del tecnico en las tres rutas de autenticacion, sin migracion ni cambio de claves; entra en vigor en sesiones nuevas, sin completar historial antiguo. R5: reparto/directoria se reinician al abrir la activacion o cambiar de modo; invalidar una consulta tambien quita su indicador de carga.
- npm run build correcto, incluidos ambos typecheck y compilacion. ESLint de los ocho archivos tocados con maximo cero advertencias: 0 errores y 0 advertencias. Formato LF normalizado solo en esos archivos. Diff sin errores. Persiste el aviso del renderer principal de aproximadamente 1,66 MB y el formato pendiente del resto del repositorio.
- Sin suites ni pruebas funcionales, segun las instrucciones del proyecto; flujos reales pendientes. No se consulto ni cambio la base, no se aplicaron migraciones, no se modifico Windows ni se genero instalador. Cambios locales sin commit ni push; main sigue con los 12 commits locales anteriores.

### 2026-11-30 (PC de casa de Christopher) - Revision del codigo y los 12 commits locales

- Pedido: revisar HelpDesk-FAE. Version revisada f8ef0dd, 1.0.11. Fetch realizado; origin/main sigue en 6f1e046 y hay 12 commits locales pendientes de publicar. Arbol limpio al comenzar.
- Informe en REVISION_2026-11-30.md. Cinco hallazgos por lectura de codigo: consultas repetidas en SelectorCustodio, respuestas tardias que mezclan los equipos de otra persona en Altas, recarga automatica que pierde borradores, acciones de tecnicos sin cedula en auditoria y ventana de activacion sin recarga del grupo conservado. Los dos primeros ya tenian su causa en la referencia; la cedula inicial nueva activa el primero al abrir desde Altas.
- Typecheck y compilacion correctos. Lint estricto falla con 0 errores y 7778 advertencias: 7564 de formato contienen CRLF, 213 son otros ajustes de formato y una de dependencias de React en Modificacion. El detalle se obtuvo de la cache de lint, sin repetir el analisis. Build avisa del archivo principal del renderer de aproximadamente 1,66 MB minificado.
- Sin correcciones de la aplicacion, suites, migraciones, consultas a la base, cambios de Windows, commit ni push. Solo informe, esta entrada y memoria compartida; out se regenero con la compilacion y sigue ignorado por Git. Los hallazgos no se reprodujeron con la interfaz ni con pruebas.

### 2026-11-30 (PC de casa de Christopher) - Asignar un equipo de la bodega desde Altas

- Christopher: con una persona sin equipos, "Asignar o corregir equipos" abria el Panel buscando su cedula y quedaba vacio. Ahora, si no tiene equipos, el Panel se abre con los equipos libres de la bodega (`asignarA` en el state, filtro EN BODEGA) y una linea gris: "Equipos libres en la bodega. Para asignarle uno a la cédula X, pulse Cambiar de custodio en ese equipo". Al abrir Cambiar de custodio, la cedula ya viene puesta y se busca sola (`cedulaInicial` en MovimientoEquipo y `inicial` en SelectorCustodio). Si la persona tiene equipos, se siguen abriendo los suyos.
- Comprobado en la app con la cedula 1726052374, sin guardar: Panel en la bodega (1 equipo) y el modal con la cedula valida. Tipos y lint sin errores.

### 2026-11-30 (PC de casa de Christopher) - Modo de pantalla dentro del menu de perfil

- Pedido de Christopher: el selector OSCURO / CLARO va dentro del menu de perfil, para todos. Nuevo `components/MenuPerfil.tsx`, el mismo en App.tsx (administradores y tecnicos) y en el portal de usuarios solicitantes (PortalUsuario, que antes tenia los botones sueltos): el boton muestra nombre y rol; dentro, "Modo de pantalla" (Oscuro / Claro), Cambiar clave y Cerrar sesion. En el portal, mientras guarda o imprime, Cambiar clave y Cerrar sesion quedan desactivados, como antes.
- Comprobado en la app en claro y oscuro (en oscuro la lista del menu quedaba blanca; se corrigio). Tipos y lint sin errores, test 130 de 130.

### 2026-11-30 (PC de casa de Christopher) - Registrar equipo nuevo desde Altas, firmas sin vista previa y recarga de pantallas

- Altas: el boton con "+" decia "Asignar, registrar o corregir equipos" y llevaba al Panel filtrado por la persona, no a agregar (lo encontro Christopher). Ahora son dos botones, en Altas y en el panel de equipos de la persona (`EquiposAsignados`): **[+ Registrar equipo nuevo]** abre Ingresar equipo con esa persona de custodio (al guardar vuelve a Altas) y **[Asignar o corregir equipos]** abre el Panel de equipos.
- Pies de firma: se quitaron los recuadros de vista previa ("FIRMA DEL SUPERVISOR" / "FIRMA JEFE DE DEPARTAMENTO"), porque eso lo da la plantilla del documento (pedido de Christopher). Quedan el buscador y los campos de nombre y cedula.
- "Algo falló" en Conexiones, Informe tecnico y Reporte de equipos: no era un error de esas pantallas. Son las que se cargan aparte (lazy) y la app se recompilo con la ventana abierta, asi que buscaba archivos que ya no estaban ("Failed to fetch dynamically imported module" en el registro de errores). Con el instalador no pasa. Igual se agrego `aparte()` en App.tsx: si una pantalla no encuentra su archivo, la ventana se recarga sola una vez (marca en sessionStorage, que se borra cuando carga bien).
- Comprobado en la app tras recargar: las 6 pantallas abren. Encerar muestra al responsable (nombre, usuario, rol, PC e IP). El registro de actividad ya anota nombre, credencial e IP y acciones con objeto; ahi consta que Christopher encero la base de casa a las 19:28 con motivo.
- Tipos y lint sin errores, test 130 de 130.

### 2026-11-30 (PC de casa de Christopher) - Sin recuadros azules de informacion

- Pedido de Christopher: nada de recuadros azules de informacion (Alert type="info"); el contexto va en la nota gris que sale al pasar el mouse sobre la opcion. Se quitaron los 21 del sistema.
- **Nota gris al pasar el mouse sobre su opcion:** Rastreo, sobre la pestana "Reasignar equipo" (lo del retiro a BODEGA TICS y el reemplazo); Altas, sobre el campo Reparto ("El ticket se asigna al reparto de la persona"); Informe tecnico, sobre Exportar PDF ("Para exportar falta: ..."). Backup externo ("van cifrados") y Usuarios y claves (reglas de la clave) pasaron a la (i) del titulo.
- **Avisos de estado** (ticket ya dado de baja, solo funciona en la PC servidor, panel no habilitado, buscando el servidor, mostrando solo los equipos de una cedula, vista previa del inventario, etc.): hay que verlos sin pasar el mouse, asi que quedan como una linea de texto gris, sin recuadro, con su boton si lo tenian. Los avisos de error y de advertencia (rojo y ambar) no cambian.
- Tipos y lint sin errores, test 130 de 130, app recompilada.

### 2026-11-30 (PC de casa de Christopher) - Altas: vuelve "Generar ticket"

- Christopher: en el paso 1 el boton ya genera el ticket de la mesa de ayuda (reserva el numero), asi que no es "Siguiente: Problema". Vuelve a llamarse **Generar ticket**, en el mismo lugar: abajo a la derecha, junto a Cancelar. La confirmacion vuelve a "Generar ticket / ¿Está seguro de generar el ticket? / Sí, generar". En el paso 2 sigue "Registrar ticket".

### 2026-11-30 (PC de casa de Christopher) - Especificacion UX "correciones 2" (parte 3: auditoria y seguridad)

- **Migracion 066** (`066_actividad_con_identidad.sql`): `actividad` guarda tambien nombre, cedula (credencial) e IP, e `ingresos` guarda la IP. Funciones nuevas: `registrar_actividad` de 8 datos, `registrar_ingreso` de 5 y `ver_actividad_completa`, con filtro por rol: todos, admin, tecnico o fallidos. Las de antes (`registrar_actividad` de 5, `registrar_ingreso` de 4 y `ver_actividad`) siguen igual, para las PCs que todavia tengan la version anterior; la app nueva usa las nuevas y, si la base no tiene la 066, vuelve sola a las viejas. Permisos en `usuario_app.sql`. Prueba nueva en `migraciones.test.ts` (test:db 134 de 134). **Aplicada en la base de casa** (con `config.json` admin, y el bloque de permisos de usuario_app.sql). En la oficina: aplicar la 066 y despues `usuario_app.sql`.
- `main/ipLocal.ts`: la IP de la PC (primera IPv4 que no es interna).
- Registro de actividad: la columna "Quién" tiene dos lineas, el nombre real y debajo [Rol] con "Usuario general" o "C.I. 17…". "Origen" muestra la PC y debajo la IP. Las filas de antes de la 066 dicen "No registrado". Filtro "Rol: Todos / Administradores / Técnicos / Claves equivocadas". El buscador tambien encuentra por cedula e IP.
- Acciones con objeto: asignar, ingresar, registrar, corregir o mover un equipo dicen su codigo TIC (y "a GRADO. NOMBRES" si hay persona); actualizar datos, correo, completar equipos y habilitar un solicitante dicen la persona.
- Encerar el sistema: bloque "Responsable del borrado" (nombre, usuario, rol, PC e IP) y campo obligatorio "Motivo o memorando que autoriza el borrado" (al menos 10 letras; tambien lo exige `main/encerar.ts`). Antes del respaldo se anota "Va a encerar el sistema · Motivo: ...", que asi queda dentro del respaldo, y despues "Enceró el sistema · <motivo>". El registro de errores anota quien, la PC, la IP y el motivo. La clave nunca se anota: el registro de actividad toma solo el segundo dato (detalle `segundo`).
- Tipos y lint sin errores, test 130 de 130.

### 2026-11-30 (PC de casa de Christopher) - Especificacion UX "correciones 2" (parte 2: formularios)

- Buscador de personas (`CampoCedula`): la lista ya no flota sobre el formulario. Va en la pagina y lo empuja hacia abajo: "N personas encontradas · Confirme el reparto antes de elegir", cada persona en dos lineas (GRADO. NOMBRES / C.I. · Reparto) y un boton [Usar persona]. Al elegir, la cedula queda en el campo (solo lectura) y aparece [Cambiar]. Opcion `enfocar` para no tomar el foco cuando hay dos buscadores en la pantalla.
- Reporte de equipos: [Exportar Excel] y [Exportar PDF] pasan a la cabecera del paso 3 (los resultados); se quito la barra fija de abajo (`.barra-descarga-fija`), que tapaba la tabla.
- Ingresar equipo: el custodio va en su propia tarjeta y el equipo en tres debajo, sobre el fondo gris (gap 20 px): Ubicacion administrativa (reparto y propiedad), Identificacion del equipo (tipo, marca, modelo, nombre, codigo y serie) y Especificaciones tecnicas (procesador, RAM, discos, sistema, IP y MAC). Los campos y su logica no cambian. Filas con linea suave, opciones sin elegir en gris y cada disco en su recuadro con su [x]. Son 4 tarjetas y no 3 porque el resto del formulario aparece recien al elegir al custodio.
- Equipos sin responsable: la tabla queda con un solo [Asignar] por fila, que abre un panel a la derecha (Drawer, sin oscurecer la tabla) con los datos del equipo y el buscador. La fila abierta se marca en azul con un borde izquierdo (`.fila-activa`). En el panel van [Siguiente sin asignar →], [Asignar responsable] y los contadores "Pendientes (N)" y "Asignados ahora (N)"; el segundo cuenta solo esta sesion, porque la base no guarda "regularizados hoy". Al asignar, pasa solo al siguiente.
- Activar cuentas de personal: ventana de hasta 720 px con pie flexible, [Activar (N)] en azul, y un desplegable "Activar por" en vez de 4 pestanas. Sin "Consultar personas": la lista se carga al elegir el reparto, la directoria o la persona; "Todo el personal vigente" se pide con un boton porque es una lista grande.
- Pies de firma (antes "Firmas de la orden", tambien en el menu): un solo texto arriba ("Defina el grado, nombre y cédula predeterminados..."), Supervisor y Jefe de Departamento lado a lado (una columna bajo 1100 px), cada uno con el buscador [Usar persona], que llena "CRNL. NOMBRES" y la cedula, editables a mano. Se quitaron "(nombre y C.I. a mano)" y el aviso repetido de cada bloque.
- Tipos y lint sin errores, test 130 de 130, app recompilada.

### 2026-11-30 (PC de casa de Christopher) - Especificacion UX "correciones 2" (parte 1: navegacion y cabeceras)

- Christopher paso `correciones 2.txt` (especificacion de botones, filtros y layout). Decisiones suyas: botones principales en azul solido en los dos modos (deja el blanco del modo oscuro), seguir la especificacion nueva en el buscador (lista en la pagina con [Usar persona]) y en Exportar (arriba, sin barra fija), y la clave temporal se sigue pudiendo omitir. Hacer partes 1, 2 y 3; los iconos del Informe tecnico se quedan.
- Menu de perfil arriba a la derecha (Dropdown en App.tsx): nombre y rol en dos lineas; dentro, Cambiar clave y Cerrar sesion (en rojo). Se quito la tarjeta de rol repetida bajo el escudo del menu lateral.
- Orden de trabajo de Atencion (PanelTicket): arriba a la izquierda [← Atención técnica] (o [← Equipos por devolver]) y arriba a la derecha las acciones del estado ("Empezar a atender", "Solucionar"...), en una cabecera fija (`.cabecera-orden`). Se quito la franja gris de botones.
- `BotonVolver`: ya no es el circulo negro; es un boton secundario con borde, flecha y el nombre de la pantalla. Cambia en todas las pantallas que lo usan.
- Atencion: el boton de cada fila es azul solido "Abrir ticket" (antes "Atender" lavado). Las guias de cada pestana se actualizaron; tambien la de pendientes, que decia "Tomar" en vez de "Empezar a atender".
- Botones: nuevo `assets/botones.css`, cargado al final. El principal es azul solido #2563EB con texto blanco en modo claro y oscuro (antes blanco con borde por relieve.css, con degradado en las barras o blanco en oscuro), y gris cuando esta desactivado. Token `colorPrimary` #2563eb. El boton del ingreso no cambia. Etiquetas de estado como pildoras sin borde (`border-radius: 999px`), salvo las que se pulsan.
- Control de numeracion pasa a "Auditoría de secuencia de tickets" (menu: "Auditoría de secuencia"). Sin el banner verde cuando todo esta bien; aviso ambar solo si hay saltos. Columnas: "Último ticket emitido" (ESMA-001), "Tickets guardados", "Folios abiertos sin guardar" y "Saltos en la secuencia"; subtabla "Tickets iniciados que no se guardaron". Tambien en el PDF.
- Tipos y lint sin errores, test 130 de 130. Revisado en la app (Auditoria de secuencia y Altas, claro y oscuro).

### 2026-11-30 (PC de casa de Christopher) - Buscador de funcionario y botones de Altas

- Christopher aprobo cambiar Altas, Modificacion, Consulta y Bajas segun el documento de arquitectura UI/UX.
- `CampoCedula` es ahora un solo buscador de tamano normal (40 px, hasta 480 px de ancho, alineado a la izquierda): "Cédula o apellido y nombre". Con numeros valida la cedula como antes. Con letras busca 300 ms despues de dejar de escribir y despliega "GRADO. NOMBRES — C.I. (REPARTO)", con "No vigente" si corresponde; al elegir, la cedula pasa al campo. Se quitaron el campo grande "0000000000" y el enlace "¿No sabe la cédula?". Se piden al menos dos palabras (apellido y nombre), como exige `personal:buscarNombre`, para no listar medio escalafon por un apellido. `BuscarPorNombre` se mantiene para Equipos sin responsable y CampoPersonaEquipo.
- Lo usan Altas, Modificacion, Consulta, Bajas, Ingresar equipo, el selector de custodio y Activar cuentas de personal. Etiqueta: "Buscar solicitante (cédula o apellidos)"; en Ingresar equipo, "Custodio, quién está a cargo (cédula o apellidos)".
- Altas: los botones bajan al pie, a la derecha, y quedan fijos al bajar (`.acciones-fijas.acciones-pie`). Paso 1: [Cancelar] [Siguiente: Problema →]. Paso 2: [Registrar ticket]. El numero se sigue asignando al pasar al paso 2 (decision de "numero desde el principio"); por eso el paso 2 no tiene Volver, y la confirmacion dice "Desde aquí el número queda asignado" con "Sí, asignar el número".
- Comprobado en la app sin generar: busqueda por nombre (1 resultado con el formato pedido), al elegir quedo la cedula valida y se activo Siguiente. Se recargo para limpiar; no se reservo ningun numero. Tipos y lint sin errores, test 130 de 130.

### 2026-11-30 (PC de casa de Christopher) - Documento de arquitectura UI/UX (primera tanda)

- Christopher paso `arquitectura_ui_ux_y_plan_de_refactorizacion_senior` (revision de las capturas nuevas). Decisiones suyas: "Exportar" en vez de "Descargar", bordes menos redondeados y enlaces mas claros en modo oscuro; los iconos del Informe tecnico se quedan. Tambien se hara Altas y el buscador de cedula (siguiente tanda). Sobre las columnas del Reporte de equipos dejo la decision: empieza con el atajo Basico, que cambia la decision del 2026-11-17, para exportar con un clic.
- Menu: "Administración" (antes "Administración del sistema") y "Conexiones en red" (antes "Conexiones del HelpDesk", tambien el titulo de la pantalla), que se cortaban. Ingresar equipo marca "Panel de equipos" y despliega Inventario de equipos (`rutaMenu` en App.tsx).
- Exportar Excel / Exportar PDF en todas las pantallas; "4. Exportar" en el Reporte de equipos; "Exportar (N anulados)".
- Tickets anulados: sin la columna Estado (siempre ANULADO) y Requerimiento sin ancho fijo. La tabla cabe sin barra de desplazamiento a 1920 px.
- Columnas: "Acción realizada" (Registro de actividad), "Módulo" y "Detalle técnico" (Registro de errores), "Custodio en inventario anterior" (Equipos sin responsable y Consulta de equipos).
- Backup: los avisos de la revision ya no muestran rutas de scripts (`programar_respaldo.ps1`, `guardar_clave_*.ps1`); dicen "TICs lo hace una vez en la PC servidor (Manual técnico, Respaldos)". 2 pruebas de `revisionRespaldo.test.ts` ajustadas. Los mensajes de error que explican como abrir un script a mano se dejaron.
- Textos largos a la (i): Tickets anulados, Control de numeracion, Resumen por reparto, Hacer Backup externo, Restaurar sistema y Escalafon. Queda visible una linea corta con lo esencial.
- Bordes: tokens de Ant Design `borderRadius` 6, `borderRadiusLG` 8 y `borderRadiusSM` 4; en main.css, oscuro.css y CampanaAvisos.css, 28 radios pasaron a 8 px (contenedores), 6 px (controles) o 4 px (etiquetas). Quedan redondas la barra de desplazamiento y la pastilla OSCURO/CLARO (estilo de la oficina).
- Modo oscuro: enlaces y botones tipo enlace en #60a5fa (#93c5fd al pasar el mouse).
- Tipos y lint sin errores, test 130 de 130. Comprobado en la app: anulados, menu e Ingresar equipo.

### 2026-11-30 (PC de casa de Christopher) - Encerar el sistema cuando se necesite, con la clave del maestro

- Pedido de Christopher: "Reiniciar base de pruebas" vuelve a ser **Encerar el sistema**. Ya no es solo para las pruebas: el administrador maestro lo usa cuando la oficina lo vea necesario, **desde cualquier PC** (tambien cliente), y confirma con **su clave**. Ya no se escribe BORRAR.
- La clave se revisa con `verificar_administrador`, igual que al entrar, asi que cuenta los intentos fallidos y bloquea la cuenta. El registro de actividad anota "Enceró el sistema" sin la clave.
- Respaldo (lo eligio Christopher): en la PC servidor se saca antes de borrar, como antes; si no sale, no se borra nada. En una PC cliente no se puede sacar, y la pantalla avisa en rojo que solo quedaria el respaldo automatico de la noche anterior. El registro de errores anota si fue sin respaldo.
- Se quito el bloqueo "modo produccion": se borraron el boton, el desbloqueo con clave y los canales `encerar:bloquear` y `encerar:desbloquear`. Si una base quedo bloqueada (061 y 062), al encerar con la clave correcta se desbloquea sola (`desbloquear_encerado`). Sin migracion nueva.
- Menu: "Encerar el sistema".
- Menu de Seguimiento y plazos: "En espera de repuesto (30 días)" y "Tickets archivados (3 meses)" se cortaban con "...". Primero se hizo que el nombre pasara a una segunda linea (`:has(.opcion-con-plazo)` en main.css, que se mantiene por si un nombre es largo). Al verlo, Christopher pidio quitar "(30 días)" y "(3 meses)" porque el plazo ya sale debajo en gris: quedan "En espera de repuesto" y "Tickets archivados".
- Tipos y lint sin errores, test 130 de 130, app recompilada. No se probo el encerado real porque borraria los datos: hay que probarlo en la oficina con una base de prueba.

### 2026-11-30 (PC de casa de Christopher) - Ultimos detalles de la auditoria y la guia de botones

- Se comparo todo con la auditoria y la guia de botones. Correccion: el Reporte de equipos sigue empezando **sin columnas marcadas**. Fue decision de Christopher el 2026-11-17 ("quien imprime marca solo lo que quiere") y la auditoria pedia el preset Basico. Tambien ya existian la deteccion de la USB, el bloqueo de encerar y el filtro y el "ver más" del Registro de errores.
- Registro de errores: opcion nueva "Solo errores", entre "Errores y avisos" e "Historial completo de eventos".
- Firmas de la orden: vista previa del recuadro impreso (titulo, espacio y linea para firmar, nombre y C.I.), en blanco como papel tambien en modo oscuro. Se actualiza mientras se escribe; sin nombre dice "(nombre y C.I. a mano)". Comprobado en la app sin guardar.
- Resumen por reparto: cada cifra mayor que 0, tambien la fila TOTAL, es un enlace que abre una ventana con esos tickets (N.º, fecha, solicitante y estado). No se pudo ver en la app porque la base tiene 0 tickets.
- Tipos y lint sin errores, test 130 de 130, app recompilada.

### 2026-11-30 (PC de casa de Christopher) - Pulido 6: firmas con busqueda en el escalafon

- En Firmas de la orden, el campo de nombre busca en el escalafon mientras se escribe (`AutoComplete`, 300 ms despues de dejar de escribir, con al menos un nombre y un apellido, solo personal vigente). Usa la misma busqueda por nombre de Altas (`buscarPersonasPorNombre`).
- Al elegir a la persona se llenan el grado abreviado y el nombre ("CRNL. APELLIDOS NOMBRES"; sin grado si es SINDE) y la cedula. Se puede seguir escribiendo a mano si la persona no esta en el escalafon. Si el texto ya trae grado, se busca sin el.
- Comprobado en la app sin guardar: con un nombre real salio la persona con grado, reparto y C.I.; al elegirla se llenaron el nombre con grado y la cedula, y se activo Guardar. Se recargo la pantalla sin guardar. Tipos y lint sin errores.

### 2026-11-30 (PC de casa de Christopher) - Pulido 5: cifras que filtran en Cuentas de usuarios

- El resumen de Cuentas de usuarios (acceso habilitado, desactivadas, clave temporal, bloqueadas y no vigentes) son ahora cifras que se pueden pulsar (`Tag.CheckableTag`, clase `.contadores-filtro`). Al pulsar una, la tabla muestra solo esas cuentas; al pulsarla otra vez vuelven todas. Usan el mismo filtro que el selector "Estado de la cuenta", que cambia junto con ellas.
- La explicacion del resumen paso a una (i) al lado de "Resumen".
- Comprobado en la app: con clave temporal se ven 705 de 706; con desactivadas, 0; y al quitar la marca, 706. Tipos y lint sin errores.

### 2026-11-30 (PC de casa de Christopher) - Pulido 4: plazos en palabras

- Nuevo en `shared/etapas.ts`: `diasHasta` y `cuandoEnPalabras`. Cuentan dias de calendario y dicen "hoy", "mañana", "en 18 días", "ayer" o "hace 3 días". 2 pruebas nuevas (test 130 de 130).
- Seguimiento y plazos: junto a "Dia N de 30" o "Mes N de 3" ahora dice "Se archiva en 18 días (14/12/2026)" o "Se cierra en 45 días (...)". Si ya paso, dice "Debió archivarse hace 2 días". La columna Equipo agrega "se devuelve en 4 días" o "pasó el plazo hace 3 días".
- Detalle del ticket (PanelTicket): "se archiva solo en 18 días (fecha)" y "se devuelve el equipo en 4 días".
- Atencion tecnica se dejo con sus etiquetas "Dia N de 7", porque ya tienen color de semaforo y la columna se haria muy larga.
- No se pudo ver en la app porque la base tiene 0 tickets. Tipos y lint sin errores, app recompilada.

### 2026-11-30 (PC de casa de Christopher) - Guia de botones (segunda parte)

- Registro de actividad: sin boton "Filtrar". Busca solo al cambiar las fechas o 300 ms despues de dejar de escribir, y descarta respuestas viejas. El boton de actualizar (icono) trae lo nuevo. Comprobado: con un texto que no existe quedan 0 filas y al borrarlo vuelven las 11.
- Formularios: botones abajo a la derecha, con Cancelar (o Quitar) a la izquierda y el principal a la derecha (`.pie-formulario`). Aplicado en Ingresar equipo (`EquipoRapido`, que solo usa esa pantalla) y en Firmas de la orden. La ventana Corregir datos del equipo ya cumplia (pie de Ant Design).
- Tablas: nuevo `components/MenuAcciones.tsx` (boton con menu). En Usuarios y claves quedan a la vista como mucho 2 iconos: administradores (Restablecer clave y Desbloquear si esta bloqueado) y tecnicos (Cedula y correo y Desbloquear). Pasar a maestro o normal, Restablecer la clave del tecnico y Activar o Desactivar van al menu. Las opciones peligrosas van en rojo. La propia cuenta no tiene menu. No se pudo ver con datos porque la base tiene solo el administrador propio y 0 tecnicos, y no se crearon cuentas de prueba.
- El Panel de equipos se dejo con sus 3 iconos (ficha, cambiar custodio y corregir): caben bien y los tecnicos usan los tres a diario. Ninguna otra tabla pasa de 2 botones.
- Tipos y lint sin errores, test 128 de 128, app recompilada.

### 2026-11-30 (PC de casa de Christopher) - Guia de botones (primera parte)

- Christopher paso una guia de estandarizacion de botones. Esta es la parte que no choca con decisiones ya tomadas.
- Navegacion repetida: "Rastreo de equipos" pasa al menu, dentro de Inventario de equipos. Antes solo se llegaba con el boton del Panel. Por eso se quitaron "Rastreo y cambio de PC" (Panel), "Volver al Panel de equipos" (Rastreo) y "Revisar respaldos del servidor" (Conexiones). Al entrar a Rastreo, el menu marca su opcion.
- Recargar: nuevo `components/BotonRecargar.tsx`, solo el icono, con la nota "Actualizar datos". Reemplaza "Actualizar datos" (Cuentas de usuarios y Registro de errores), "Actualizar estado" (Conexiones) y "Actualizar rastreo".
- Descargar: unas mismas palabras, "Descargar Excel" y "Descargar PDF", en el Panel de equipos y el Reporte de equipos. "Exportar N anulados" pasa a "Descargar (N anulados)". Se dejo "Descargar" y no "Exportar" como dice la guia, porque ya era la palabra de 6 pantallas.
- "Limpiar filtros" queda desactivado si no hay filtros puestos, igual que en Consulta: Cuentas de usuarios, Reporte de equipos y los reportes de tickets (VistaPasos). Se desactiva en vez de ocultarse, para que la pantalla no salte.
- No se aplico, por chocar con decisiones ya tomadas: "Copiar diagnostico" y "Encerar sistema" (el glosario de hoy los cambio), los colores de la guia (el acento blanco del modo oscuro es el estilo de la oficina), botones de 38 px (cambiaria todo el sistema) y los cambios en Altas, Bajas, Modificacion y Consulta (por ahora no se tocan).
- Comprobado en la app. Tipos y lint sin errores, test 128 de 128.

### 2026-11-30 (PC de casa de Christopher) - Pulido 3: descarga fija en Reporte de equipos

- El recuadro "4. Descargar" del Reporte de equipos queda pegado abajo (`.barra-descarga-fija`, position sticky) mientras se baja por la tabla. Asi se descarga sin bajar hasta el final.
- Los botones Excel y PDF pasaron a la cabecera del recuadro, que queda como una barra delgada. La explicacion de que lleva cada archivo paso a la (i) del titulo.
- Comprobado en la app: la barra queda en el borde inferior de la ventana. Tipos y lint sin errores, app recompilada.

### 2026-11-30 (PC de casa de Christopher) - Pulido 2: explicaciones en una nota (i) junto al titulo

- `TituloWidget` acepta `ayuda`: pone un (i) al lado del titulo y la explicacion sale al pasar el mouse o al entrar con el teclado. Asi no ocupa espacio un parrafo largo que se lee una sola vez.
- Se movieron a la nota: Equipos por devolver, En espera de repuesto (30 dias), Tickets archivados (3 meses), Actualizar escalafon (columnas del archivo y quien queda no vigente) y Reiniciar base de pruebas (que se borra y que se conserva).
- En Escalafon queda visible la linea "no se cambia nada hasta que presione Aplicar". En Reiniciar base de pruebas queda visible "antes del uso real" y lo del respaldo, porque son avisos de seguridad.
- El (i) va en gris y se pone azul al pasar el mouse. En modo oscuro va gris claro y se pone blanco.
- Tipos y lint sin errores, test 128 de 128, app recompilada. Comprobado que el (i) sale en las 4 pantallas.

### 2026-11-30 (PC de casa de Christopher) - Pulido 1: acciones peligrosas en rojo

- Revision de todos los botones de acciones irreversibles. Ya estaban en rojo: dar de baja un ticket (confirmacion) y un equipo, quitar firma, quitar cedula del tecnico, reiniciar base de pruebas (boton y confirmacion), desactivar cuentas de administradores y tecnicos (icono rojo) y dar de baja en Movimiento de equipo. En las capturas algunos se veian grises porque estaban desactivados.
- Se pusieron en rojo: la confirmacion de "Restablecer" clave de administradores y tecnicos (`Usuarios.tsx`) y de usuarios solicitantes (`CuentasSolicitantes.tsx`), porque la clave actual deja de servir, y el boton "Desactivar" de las cuentas de usuarios. Este no pide confirmacion porque se revierte con Activar. "Restaurar sistema" no se cambio: ese boton solo abre el asistente y todavia no cambia nada.
- Tipos y lint sin errores; app recompilada. Por pedido de Christopher, no se sube nada hasta terminar el diseno de la semana de pulido.

### 2026-11-30 (PC de casa de Christopher) - Sin tiempo promedio en los informes

- Pedido de Christopher: quitar el tiempo promedio de los informes del mes y del trimestre, porque no le veia utilidad. Se quito de los tres lugares: la tarjeta "Tiempo promedio", las columnas "Tiempo hasta atender" y "Tiempo hasta solucionar" de las tablas (mes a mes, por categoria y por tecnico) y el PDF. Tambien se quitaron las funciones `promedio` y `horas` de `InformePeriodo.tsx` y el estilo `.tiempos-promedio`.
- Quedan 5 tarjetas (recibidos, solucionados, abiertos, no solucionados y anulados), cada una con la quinta parte de la fila en pantallas anchas. Los datos `atendidoEn` y `solucionadoEn` siguen en la base y en la consulta; solo no se muestran.
- Comprobado en la app: el informe del mes muestra las 5 tarjetas y ninguna mencion al tiempo. Tipos y lint sin errores, test 128 de 128.

### 2026-11-30 (PC de casa de Christopher) - Textos mas claros en menu, botones y etiquetas

- Glosario de textos que paso Christopher. Por pedido suyo, Altas, Bajas, Modificacion y Consulta se quedan como estan.
- Menu: "Ingreso de tickets" pasa a "Gestion de tickets", "Consulta de incidencias" a "Seguimiento y plazos" y "Control de equipos" a "Inventario de equipos". "Incidencias del mes" pasa a "En espera de repuesto (30 dias)" y "Esperando pieza" a "Tickets archivados (3 meses)", tambien en sus titulos. "Encerar el sistema" pasa a "Reiniciar base de pruebas".
- Botones: "Ver" (Registro de actividad) pasa a "Filtrar"; "Limpiar" y "Quitar filtros" a "Limpiar filtros"; "Actualizar lista" y "Volver a cargar" a "Actualizar datos"; "Copiar para TICs" y "Copiar diagnostico" a "Copiar reporte tecnico" (tambien en Problemas comunes); "Localizar y revisar" a "Verificar ubicacion"; "Cambiar PC de una persona" a "Reasignar equipo"; "Habilitar usuarios" a "Activar cuentas de personal". La columna "Opciones" de las 17 tablas pasa a "Acciones".
- Etiquetas: "Sin explicacion" (Control de numeracion) pasa a "Numeros perdidos"; la tarjeta "GENERAL" del informe tecnico a "Informe multiple" con "Varios componentes" (el valor interno GENERAL no cambia); "Tickets de: Todos los repartos (agrupados)" a "Filtrar por reparto: Todos"; "Todo (con cada inicio del HelpDesk)" a "Historial completo de eventos".
- Reiniciar base de pruebas: titulo "(borrar todo)", boton "Bloquear borrado (modo produccion)" y mensajes coherentes. La palabra de confirmacion pasa de ENCERAR a BORRAR, en la pantalla y en `main/encerar.ts`. Sin migracion, porque la base no revisa esa palabra.
- Son solo textos: 27 archivos y unas 70 lineas. Tipos y lint sin errores, test 128 de 128, app recompilada.
- Pendiente: los manuales y el SRS todavia usan los nombres viejos del menu (Consulta de incidencias, Control de equipos, Encerar). Hay que regenerarlos antes de entregarlos.

### 2026-11-30 (PC de casa de Christopher) - Un solo aviso cuando no hay tickets en los informes

- Punto 2 de la auditoria: Resumen por reparto ya tenia la fila TOTAL en la tabla y en el PDF. La auditoria no la vio porque con la base vacia la tabla no tiene filas. No se cambio nada.
- Punto 3: en los informes del mes y del trimestre (`InformePeriodo.tsx`), un periodo sin tickets muestra un solo aviso ("No hay tickets registrados en ... Elija otro mes o trimestre arriba") en vez de pasteles y tablas vacias, y "Descargar PDF" se desactiva. Las cifras de arriba se quedan en 0. En `PastelesReporte.tsx`, sin tickets sale un solo aviso en vez de tres "Sin tickets"; tambien vale para el Reporte personalizado.
- Comprobado en la app sin capturas: aviso unico y PDF desactivado en el informe del mes, del trimestre y en el Reporte personalizado. Tipos sin errores, lint sin errores (solo avisos de saltos de linea CRLF en archivos de la oficina), test 128 de 128.

### 2026-11-30 (PC de casa de Christopher) - El menu abre la seccion de la pantalla actual

- Primera mejora de la auditoria de UX: el menu lateral abria la seccion correcta solo al iniciar. Si se llegaba a otra pantalla por un boton, un enlace o la campana, quedaba abierta la seccion anterior y no se veia la opcion activa. `App.tsx` ahora compara la ruta con la anterior al dibujar (sin efecto) y abre la seccion que la contiene. Abrir o cerrar a mano funciona igual.
- Comprobado en la app sin capturas, leyendo el menu: Usuarios abre Administracion del sistema, Panel de equipos abre Control de equipos, Atencion abre Ingreso de tickets, Informe del mes abre Reportes de tickets y Registro de errores abre Ayuda. En todos queda marcada su opcion. Tipos y lint sin errores.
- Siguientes de la auditoria, si hay tiempo: fila de totales en Resumen por reparto y un solo aviso de "sin datos" en los informes. Como mejora futura: informe tecnico vinculado a un ticket o codigo TIC y sugerencias en Equipos sin responsable.

### 2026-11-30 (PC de casa de Christopher) - Evidencias, barra del menu y correcciones del modo oscuro

- Menu lateral: barra de desplazamiento mas corta. El carril tiene `margin-block: 140px` y la barra conserva su ancho y color.
- Evidencias de mejora: 60 capturas reales (30 pantallas en modo oscuro y 30 en claro) en `D:\Descargas\evidencias de mejora\oscuro` y `claro`. Se tomaron por el puerto local 9333, con los datos personales de las tablas difuminados. Base limpia, asi que las pantallas de tickets salen vacias.
- Christopher paso una auditoria de UX hecha solo con esas capturas. Se reviso: los errores del modo oscuro eran reales, pero varias recomendaciones ya existian (semaforo y boton Atender, vista previa del escalafon, filtros del registro de errores, deteccion de USB, bloqueo de encerar) o contradicen decisiones tomadas (Altas y Bajas, pantallas separadas, numero desde el principio, reporte de equipos sin columnas marcadas). La reestructuracion queda como mejora futura.
- Corregido en el modo oscuro, sin cambiar el claro: el Reporte personalizado tenia recuadros blancos con letra clara (color fijo `#fafcff` en `VistaPasos.tsx`) y el formulario de equipo rapido tambien; ahora usan las variables `--fondo-recuadro-claro` y `--borde-recuadro-claro`, que cambia `oscuro.css`. El aviso de cada pestana de Atencion (`.ayuda-pestana`) estaba blanco. Los titulos de grupo del Reporte de equipos (`.grupo-columnas`) eran azul oscuro sobre oscuro. Los iconos del informe tecnico ahora van sobre una placa blanca redondeada. En ambos modos, "Sin datos" del tiempo promedio ya no se parte en dos lineas. El blanco de los botones principales y de la pastilla OSCURO es el acento del tema y se dejo. Tipos y lint sin errores; app recompilada.

### 2026-11-30 (PC de casa de Christopher) - Casa al dia (1.0.11 y 065) y limpieza de lo viejo

- Casa estaba 56 commits atras. Se puso al dia con `pull --ff-only` (1.0.11) y `npm install`. Electron 45.4.1 quedo bien. npm no corrio los scripts de instalacion de esbuild ni de electron-winstaller, pero la app compila igual.
- Base de casa: respaldo `Documents\Respaldos-BasesDatos\PostgreSQL\HelpDesk-antes-de-057_2026-11-30_1501.dump`, luego 057 a 065 en orden, todas sin error, y `usuario_app.sql`. Queda en la 065. Ninguna borra datos al aplicarse; la 061 solo crea la funcion de encerar.
- test:db fallaba (93 de 133) por una sola causa: la 063 vuelve a crear `reservar_numero_ticket(TEXT, INT)` sin permiso publico, y la prueba "la app registra solo con un numero reservado" entra como `helpdesk_app` sin ese permiso. La app real si lo tiene: `usuario_app.sql` lo da (comprobado con `has_function_privilege`). Se agrego el GRANT dentro de esa prueba y quedo en 133 de 133. Tambien: test 128 de 128, tipos y lint sin errores.
- Limpieza autorizada por Christopher. Primero se guardo en la etiqueta `archivo/firma-instalador` el commit sin unir de `respaldo-oficina-2026-11-23` (firma del instalador con certificado propio). Despues se borraron en GitHub las 11 ramas viejas: `respaldo-oficina-2026-11-23`, `rosa-categorias-reportes`, `rosa-escalafon-csv`, `rosa-hoja-orden-trabajo` (su commit ya estaba en `archivo/rosa-hoja-orden-trabajo`), `rosa-hoja-trabajo-2026-11-25`, `rosa-modificacion-equipo`, `rosa-orden-trabajo`, `rosita-bajas-reportes`, `rosita-consulta`, `rosita-consulta-numero` y `rosita-modificacion`. En GitHub queda solo `main`.
- `dist/` de casa vaciado (2,3 GB): instaladores y kits 1.0.2 a 1.0.7 y 10 copias "entrega-fuente". Se vuelven a generar; la 1.0.7 sigue en la Release de GitHub. Los 32 respaldos de la base (51 MB) se conservaron.

### 2026-11-30 (PC de la oficina) - Cabecera gris azulada en modo oscuro

- Pedido de Christopher: la cabecera un poco azulada para que contraste (#26303f, combina con el menu azul).

### 2026-11-30 (PC de la oficina) - Cabecera mas clara en modo oscuro

- Pedido de Christopher: la cabecera (Mesa de ayuda - FAE) en #2a2a2e, un poco mas clara que el fondo.

### 2026-11-30 (PC de la oficina) - Modo oscuro un poco mas claro

- Pedido de Christopher: estaba muy negro. Los grises suben un escalon en `oscuro.css` y `App.tsx`:
  - fondo #18181b;
  - tarjetas #212124 y #2a2a2e;
  - bordes #36363b;
  - al pasar el mouse #323237.

### 2026-11-30 (PC de la oficina) - Menu lateral y barra de la ventana azules tambien en modo oscuro

- Pedido de Christopher: el menu lateral y la barra de arriba vuelven al azul de siempre en los dos modos; lo demas del modo oscuro queda.
- Se quitan de `oscuro.css` las reglas de `.barra-titulo`, `.menu-lateral` y `.sesion-menu`. En `App.tsx`, `siderBg` y `darkItemBg` vuelven a ser fijos (#051b38).

### 2026-11-30 (PC de la oficina) - Modo noche con estilo de tablero moderno

- Pedido de Christopher, con una imagen de referencia: grises neutros casi negros en vez del azul noche.
- `oscuro.css`, paleta neutra:
  - fondo #0c0c0d, tarjetas #161618 con esquinas de 16 px y borde fino, sin la franja de color;
  - menu lateral y barra de la ventana en negro; la opcion elegida es una pildora gris sin degradado;
  - boton principal blanco con letra negra y los demas grises;
  - tablas con cabecera gris, pestanas subrayadas en blanco, cifras en blanco y etiquetas en gris.
- `App.tsx`: fondos y bordes de antd con los mismos grises en oscuro. El modo claro no cambia.
- Consulta de equipos con el boton para volver nuevo. Revisado con capturas en los dos modos.

### 2026-11-30 (PC de la oficina) - Boton para volver y modo noche

- Pedido de Christopher, con imagenes de referencia.
- `components/BotonVolver.tsx`: circulo negro con la flecha y el texto al lado; al pasar el mouse se pone azul. Reemplaza los 9 botones de volver (Altas, Consulta, Modificacion, Panel, Rastreo, informe tecnico, equipos asignados, orden de consulta y panel del ticket).
- Modo noche:
  - `utils/tema.ts`: tema claro u oscuro, recordado en cada PC (localStorage) y marcado en `<html data-tema>`;
  - `components/InterruptorTema.tsx`: pildora "Oscuro | Claro" en la cabecera del programa y del portal;
  - `App.tsx` usa el algoritmo oscuro de antd y ajusta sus colores fijos;
  - `assets/oscuro.css` corrige los colores propios: fondo, cabecera, tarjetas, botones, barra fija, pestanas, tablas, desplegables, calendario, notas, formularios, registro rapido, campana e ingreso.
- Las hojas que imitan papel (Altas, portal, informe tecnico) quedan blancas, como al imprimir. Revisado con captura en el Rastreo.

### 2026-11-30 (PC de la oficina) - Rastreo de equipos como pantalla propia

- Pedido de Christopher: el rastreo era una ventana del Panel.
- `RastreoEquipos.tsx` ahora es una Card, ruta `/rastreo-equipos`, con "Volver al Panel de equipos". Despues de completar ubicaciones o registrar un reemplazo vuelve a leer sus datos, como antes.
- "Ficha y movimientos" vuelve al Panel con el estado `{buscar, abrirId}`: el Panel busca el equipo y abre su ficha.

### 2026-11-30 (PC de la oficina) - Varios discos en el registro rapido

- Pregunta de Christopher: un equipo puede tener un SSD y un HDD, o dos iguales.
- `EquipoRapido.tsx`: lista de discos (tipo SSD/HDD y capacidad), con "Agregar otro disco" (hasta 4) y la x para quitar uno.
- Se guardan juntos en `almacenamiento`: "SSD 480 GB + HDD 1 TB". `parqueInformatico.ts` ya los cuenta como "SSD y HDD" y "Varias capacidades registradas", sin cambios.

### 2026-11-30 (PC de la oficina) - Ingresar equipo solo con el registro rapido

- Pedido de Christopher: se quita "Ficha completa" y el selector; la pantalla es solo el registro rapido (cedula del custodio y botones).
- `FormularioEquipo.tsx` y `SelectorCustodio.tsx` vuelven a como estaban (solo ventana, para corregir equipos). Los lugares como custodio se ponen con "Cambiar custodio" en el Panel.

### 2026-11-30 (PC de la oficina) - Vuelve el registro rapido de equipos

- Christopher extrano el formulario rapido que tenia Altas (casi todo con botones), quitado en 98735f1.
- `components/EquipoRapido.tsx` recuperado tal cual; guarda con `registrarEquipo` (que seguia en el programa).
- `IngresarEquipo.tsx` con dos formas:
  - "Registro rapido (con botones)", la que abre primero: cedula del custodio y el formulario de antes;
  - "Ficha completa (todos los datos)": el formulario del Panel, para custodios que son lugares o personas fuera del escalafon.
- Desde Altas llega con la cedula ya puesta. `FormularioEquipo` acepta `arriba` para el selector.

### 2026-11-30 (PC de la oficina) - Pantalla "Ingresar equipo" con color

- Pedido de Christopher: la pantalla se veia muy blanca. Clase `formulario-pantalla` (solo en la pantalla; la ventana de corregir no cambia):
  - formulario sobre fondo azul grisaceo con borde redondeado;
  - campos blancos con borde azul claro;
  - titulos de cada parte en azul marino y negrita, con su linea azul.
- Revisado con captura: desde Altas llega con la cedula de la persona ya encontrada.

### 2026-11-30 (PC de la oficina) - "Ingresar equipo" como pantalla propia

- Pedido de Christopher: el formulario de ingresar equipo como pantalla, para que el tecnico registre equipos nuevos y para registrarle uno a la persona del ticket.
- `FormularioEquipo.tsx` con `pantalla` y `cedulaInicial`: el mismo formulario en una Card con los botones arriba y fijos (corregir un equipo sigue en la ventana). `SelectorCustodio` y `CampoCedula` aceptan una cedula inicial, que se busca sola.
- `pages/admin/equipos/IngresarEquipo.tsx`, ruta `/ingresar-equipo` (tecnicos y administradores):
  - desde el Panel ("Ingresar equipo") vuelve al Panel;
  - desde Altas ("¿No esta registrado? Registre un equipo nuevo") llega con la cedula de la persona como custodio y al guardar vuelve a Altas, que vuelve a leer sus equipos.
- Tipos y lint sin errores.

### 2026-11-30 (PC de la oficina) - Panel de equipos desde Altas: aviso de que se ve solo una persona

- Christopher vio el Panel con 0 equipos en la consulta y penso que se habian perdido. Habia entrado desde Altas, que abre el Panel buscando la cedula de la persona del ticket, y esa persona no tenia equipos. Las cifras de arriba seguian en 316.
- `PanelEquipos.tsx`: mientras se ve la busqueda que vino de Altas, un aviso dice "Mostrando solo los equipos de la cedula X" (o que no tiene equipos y que hacer) con el boton "Ver todos los equipos".

### 2026-11-30 (PC de la oficina) - Altas sin "Modelo del equipo"

- Pedido de Christopher: el campo ya no hacia falta, porque en Altas el equipo se elige del inventario.
- `NuevoTicket.tsx`: se quita el campo y el estado `modelo`. `modeloEquipo` se calcula solo: marca y modelo del equipo elegido, o su nombre; sin equipo elegido, el codigo escrito o "SIN DATOS EN EL INVENTARIO". Se manda a `registrar_ticket`, que lo sigue exigiendo cuando la persona deja el equipo. "Deja el equipo" solo pide quien lo deja. La confirmacion muestra "Equipo:".
- Modificacion y Reactivar no cambian: ahi el equipo puede no estar elegido del inventario. Tipos y lint sin errores.

### 2026-11-30 (PC de la oficina) - Notas de ayuda solo al pasar el mouse

- Pedido de Christopher: las notas grises debajo de los campos se muestran solo al dejar el mouse encima (logica para todo el programa).
- `main.css`: `.ant-form-item-extra` no ocupa espacio; al pasar el mouse sobre el campo, o al entrar con el teclado (`:focus-within`), sale como un globo oscuro flotante debajo, sin mover la pantalla. Los mensajes de error (`.ant-form-item-explain`) siguen siempre visibles. En la hoja de registro el globo usa 14 px.

### 2026-11-30 (PC de la oficina) - Hoja de registro mas legible

- **"Equipo o servicio afectado":** en Altas y en el portal, el titulo de la seccion y el campo "¿Que tiene el problema?" dicen que no es solo un equipo (red, internet, impresora, otro servicio).
- **Letra mas grande** (pedido de Christopher, para personas mayores), en `NuevoTicket.css`, que usan Altas y el portal: texto, campos y respuestas de 11 a 13 pt; titulos de seccion de 13 a 16 px; ayudas de 12 a 14 px; N.o del ticket de 13 a 15 px; encabezado de 11 a 13 px.

### 2026-11-30 (PC de la oficina) - Hoja de Altas: campos que se notan y sin "tecnico asignado"

- Pedido de Christopher: en la hoja de Altas no se notaba que campos son para llenar o elegir, y quien crea el ticket no asigna tecnico.
- Se quita "2. Datos del tecnico asignado" ("Pendiente de asignacion en Atencion"); las secciones quedan 1 a 3. El tecnico se asigna en Atencion. La orden impresa no cambia: el formato oficial si lo lleva.
- `NuevoTicket.css`: cada campo de la hoja con borde azul, que se oscurece al pasar el mouse, y la flecha de las listas en azul; por dentro sigue celeste. Se quita el estilo `.registro-ticket-pendiente`, sin uso.
- Tipos y lint sin errores.

### 2026-11-30 (PC de la oficina) - Version 1.0.11

- La 1.0.10 todavia preguntaba "¿En que reparto esta?" al entrar. La 1.0.11 trae:
  - el N.o del reparto de la persona;
  - el aviso "Ticket asignado a" en Altas;
  - los reportes Resumen por reparto y Control de numeracion;
  - el menu agrupado.
- Instalador con la CA de la oficina (comprobado). Instalado en esta PC: Windows lo registra como 1.0.11 y el programa ya no tiene la pregunta del reparto. No habia flash conectada para copiarlo.

### 2026-11-30 (PC de la oficina) - Menu agrupado y aviso del reparto en Altas

- **Menu lateral** (pedido de Christopher, que no se vea como un solo bloque):
  - tres grupos con titulo y color: TICKETS (azul: Ingreso, Consulta de incidencias, Reportes de tickets), EQUIPOS (verde azulado: Control de equipos, Reportes de equipos, que pasa debajo de Control) y SISTEMA (dorado: Administracion del sistema, Ayuda);
  - en `App.tsx` los titulos son grupos de antd sin opciones, intercalados (asi no cambia la estructura que usan los estilos del menu); cada seccion lleva una franja del color de su grupo (`main.css`, `.grupo-*` y `.titulo-*`). Revisado con captura.
- **Altas:** arriba del campo Reparto, un recuadro "Ticket asignado a: ESMA" (el reparto de la persona), en lugar del bloque "N.o del ticket de". Christopher pidio dejarlo sin explicacion.
- Tipos y lint sin errores.

### 2026-11-30 (PC de la oficina) - Reportes para auditorias: resumen por reparto y control de numeracion

- **Pedido de Christopher:** que una auditoria pueda ver los tickets de cada reparto y que la numeracion se pueda justificar.
- **Resumen por reparto** (`reportes/ResumenReparto.tsx`): rango de fechas, una fila por reparto del N.o con recibidos y cada estado, y fila de total; PDF con `informePdf`.
- **Control de numeracion:**
  - `src/main/datos/numeracion.ts` y canal `reportes:control-numeracion(anio)`, solo administrador. Lee `tickets` y `ticket_reservas`; no hace falta migracion;
  - por reparto: ultimo N.o dado, registrados, reservados sin usar y "sin explicacion" (debe ser 0), mas la lista de los N.o sin usar con PC y hora;
  - pantalla `reportes/ControlNumeracion.tsx` con aviso verde o rojo y PDF.
- Menu "Reportes de tickets": "Resumen por reparto" y "Control de numeracion".
- Consulta probada como helpdesk_app en la base de la oficina: AL11 1 de 1, COMG 2 de 2, sin reservas sin usar.
- Manual de usuario y `docs/ARQUITECTURA.md` al dia. Tipos y lint sin errores.

### 2026-11-30 (PC de la oficina) - El N.o sale del reparto de la persona; se quita "¿En que reparto esta?"

- **Decision de Christopher:** elegir el reparto al entrar se presta a errores (la PC queda en AL11 y se genera el ticket de una persona de la ESMA). El N.o sale solo del reparto de la persona segun el escalafon.
- **`tickets:reservar(cedula)`:** el proceso principal busca en la base el reparto de la persona vigente (`personal.reparto_id`); la pantalla no lo manda. Si la persona cambio de reparto, se corrige antes con "Actualizar datos" (Altas ya refresca el reparto al guardar).
- **Quitado:** `src/main/repartoPc.ts`, sus canales (`reparto-pc:*` y `repartos:listar` antes de entrar), el selector del ingreso y el de Altas.
- **Altas:** muestra "N.o del ticket de: <reparto de la persona>" solo para leer.
- **"Tickets de:":** sin "reparto de esta PC"; empieza en "Todos los repartos (agrupados)" o en el ultimo elegido en esa PC (localStorage). Atencion usa el selector compartido.
- La base no cambia (063 a 065). Documentacion al dia (`docs`, manuales). Tipos y lint sin errores.

### 2026-11-30 (PC de la oficina) - Version 1.0.10

- Pedido de Christopher: armar la 1.0.10 y subir. Trae:
  - la numeracion por reparto (063 a 065) con el reparto del TICs elegido al entrar;
  - tickets por reparto en Atencion, Consulta, Modificacion, Bajas, incidencias y reportes;
  - el portal sin omitir el cambio de clave temporal;
  - Altas solo elige el equipo; reportes de tickets y de equipos separados.
- Tipos sin errores; instalador con la CA de la oficina (comprobado). Instalado en esta PC: Windows lo registra como 1.0.10 y abre con la conexion automatica activada. La pagina del instalador compara versiones con `VersionCompare` (1.0.10 es mayor que 1.0.9).
- Las PCs con la 1.0.9 o anteriores no pueden generar tickets con la base actual: instalarles la 1.0.10.

### 2026-11-30 (PC de la oficina) - Portal: "Omitir por ahora" no hacia nada

- Christopher vio que en el portal de solicitantes "Omitir por ahora" no cerraba la ventana de la clave temporal. La ventana se abre mientras `claveTemporal` sea verdadero, y en el portal no hay omitir: el servidor no deja generar ordenes con la clave temporal (la cedula); `solicitudes.ts` lo exige.
- `CambiarClave.tsx` recibe `alSalir`: en el portal el boton dice "Cerrar sesion" y el aviso explica que para generar ordenes hay que poner una clave propia. Tecnicos y administradores siguen pudiendo omitirlo. Tipos y lint sin errores.

### 2026-11-30 (PC de la oficina) - Tickets por reparto en el resto de pantallas

- Pedido de Christopher: lo mismo que en Atencion tecnica, en las demas pantallas.
- `utils/repartoVista.ts` (`useRepartoVista`, `filtrarReparto`, `gruposReparto`) y `components/SelectorReparto.tsx` (selector "Tickets de:" y titulo de cada grupo).
- Aplicado en:
  - Consulta (lista de la persona; imprimir usa lo que se ve) y Tickets recientes (Consulta y Modificacion);
  - Modificacion, Bajas (lista de la persona y Tickets anulados) y Consulta de incidencias (etapas);
  - Reporte personalizado (el Excel o PDF dice el reparto en la linea de filtros);
  - Informes del mes y del trimestre (el periodo del PDF dice el reparto).
- En las listas, "Todos los repartos" agrupa un bloque por reparto; en los reportes junta todos.
- Empieza siempre en el reparto de esta PC. Tipos y lint sin errores.

### 2026-11-30 (PC de la oficina) - Atencion tecnica por reparto

- Pedido de Christopher: en Atencion tecnica no mezclar tickets de distintos repartos.
- `Atencion.tsx`:
  - selector "Tickets de:" que empieza en el reparto de esta PC ("COMG (esta PC)"), los otros repartos con tickets y "Todos los repartos (agrupados)", con un bloque por reparto con su titulo y cantidad;
  - las pestanas cuentan solo lo que se ve;
  - la columna "Reparto" pasa a "Reparto del solicitante", porque el N.o puede ser de otro reparto (el del TICs);
  - la pantalla aparte "Equipos por devolver" sigue mostrando todos.
- Solo en la pantalla: todos siguen pudiendo ver todo (el ambito por reparto de las cuentas queda para la fase siguiente). Tipos y lint sin errores.

### 2026-11-30 (PC de la oficina) - Documentacion para el equipo que publique el sistema

- **Decision de Christopher:** los practicantes no lo publican en la web ni en la nube; lo dejan preparado y documentado para que el equipo de programadores lo haga.
- **`docs/ARQUITECTURA.md`** (nuevo): piezas, estructura del codigo, IPC y permisos, base de datos (cuentas, tablas, funciones, migraciones), tickets y numeracion por reparto, roles, conexion y red, archivos de cada PC, respaldos, compilacion y pendientes conocidos. Datos verificados contra la base y el codigo.
- **`docs/PASO_A_LA_WEB.md`** (nuevo):
  - que se conserva (base, consultas, pantallas, contrato `window.api`);
  - que construir: API con los permisos de `permisosIpc.ts` y la identidad desde la sesion, portal web, ingreso seguro, ambito por reparto, que TICs atiende, avisos en tiempo real y tareas del servidor;
  - que se deja de usar, alojamiento y LOPDP, orden sugerido y lista de verificacion.
- `README.md` e `INSTALACION.md` al dia: un solo instalador sin tipo de PC, sin el script de firma, version 1.0.9 y enlaces a `docs/`. `preparar_entrega.mjs` incluye `docs`. El manual tecnico 16.6 remite a los dos documentos.
- **Esquema `prueba2` borrado** (autorizacion de Christopher): sobro de ensayos, con 5 tablas vacias y 3 funciones, y nada de la base real dependia de el. Respaldo del esquema antes en `D:\Respaldos_HelpDeskntes_borrar_prueba2_20261130_0910`. La base real sigue igual (15 tickets, migraciones hasta la 065).

### 2026-11-30 (PC de la oficina) - El N.o sale del reparto del TICs, elegido al entrar

- Segunda conversacion con el ingeniero de TICs: el N.o no sale del reparto de la persona sino del TICs donde se genera. Al entrar se elige "¿En que reparto esta?" y todos los tickets salen con ese contador (Manta 001, 002..., aunque la persona sea de otro reparto). Decision de Christopher: asi, y cualquiera lo elige al entrar.
- **`src/main/repartoPc.ts`:**
  - el reparto de la PC en `userData/reparto-pc.json`;
  - canales `reparto-pc:obtener` y `reparto-pc:guardar` (revisa que exista), publicos antes de entrar junto con `repartos:listar`;
  - `tickets:reservar` ya no recibe el reparto de la pantalla: usa el de la PC y, si no hay, pide elegirlo.
- **Ingreso:** en Tecnico y Administrador, "¿En que reparto esta?" con el ultimo usado; se guarda al entrar.
- **Altas:** "N.o del ticket de" muestra el reparto de la PC. Si no hay (primera vez, entrada por la busqueda automatica), se elige ahi mismo.
- **Portal de solicitantes:** sigue con el reparto de la persona.
- La base (063 a 065) no cambia. Tipos y lint sin errores; pantalla de ingreso revisada con captura.

### 2026-11-30 (PC de la oficina) - Numeracion de tickets por reparto (063, 064 y 065)

- **Pedido del ingeniero de TICs:** cada reparto con su propio contador (Manta 001, Latacunga 001, Comando General 001). Cada ano todos vuelven a 001.
- **Decisiones de Christopher:**
  - solo la numeracion: los tecnicos siguen viendo todos los tickets;
  - el reparto sale de la persona y se puede cambiar al generar;
  - formato "BAMAS-001/2026".
- **`063_numeracion_por_reparto`:**
  - `tickets.reparto_id` (foto al generar, no se puede cambiar: `tickets_reparto_fijo`) y `ticket_reservas.reparto_id`;
  - lo existente toma el reparto actual del solicitante (sin pasar por los disparadores);
  - `numeracion_anual` con clave (reparto, ano), seguido desde el mayor N.o usado o reservado;
  - unico de tickets (reparto, ano, numero);
  - `siguiente_numero_anual(reparto, ano)`, `reservar_numero_ticket(pc, reparto)` y `reservar_ticket_del_anio(pc, reparto)` devuelve tambien las siglas;
  - permisos en `usuario_app.sql` y pruebas de la base adaptadas.
- **064 y 065:** dos fallas que encontro la prueba de la 063, antes de usarla: el unico de las reservas seguia por ano (ahora por reparto) y una columna ambigua al traer las siglas.
- **App:**
  - `numeroDelTicket` y `numeroTicket` con las siglas; tipos con `sigla`; las consultas de Atencion, avisos y Consulta la traen;
  - Altas: "Reparto del N.o de ticket", con el de la persona, y "Generar ticket" lo pide;
  - portal: el reparto de la persona;
  - Bajas busca por reparto, N.o y ano;
  - orden impresa, nombre del archivo y registro de actividad con siglas.
- **Oficina:**
  - respaldo `D:\Respaldos_HelpDeskntes_063_20261130_0835`, 063 a 065 aplicadas;
  - contadores: AL23 6, BAMAS 3, COMG 21, ESMA 19;
  - prueba deshecha como helpdesk_app: BAMAS-004 y 005, AGA-001 (reparto nuevo), COMG-022, reparto inexistente rechazado. Reservar y registrar guardo AGA-001/2026 con su reparto. Siguen 15 tickets.
- Tipos y lint sin errores.

### 2026-11-30 (PC de la oficina) - Reportes de tickets y reportes de equipos separados en el menu

- Pedido de Christopher: no mezclar los reportes de tickets con los de equipos.
- Menu (`App.tsx`):
  - "Reportes" pasa a "Reportes de tickets" (Reporte personalizado, Informe del mes, Informe del trimestre);
  - nueva seccion "Reportes de equipos" (Informe tecnico y Reporte de equipos, que sale de Control de equipos). Solo administrador, como antes.
- Manual de usuario, manual tecnico y SRS con las dos secciones.

### 2026-11-30 (PC de la oficina) - Altas solo elige el equipo; lo demas en el Panel de equipos

- **Pedido de Christopher:** que Altas sea mas facil y que las funciones de equipos esten solo en el Panel de equipos; si tambien se hacian en Altas, el Panel no tenia razon de ser.
- **Altas** (`NuevoTicket.tsx`, `EquiposAsignados.tsx`):
  - se quitan "Asignarle un equipo de la bodega", "Registrar un equipo nuevo a su nombre", "Corregir datos" y la opcion "Equipo sin registrar";
  - en su lugar va "Asignar, registrar o corregir equipos (Panel de equipos)", en el panel lateral, bajo Equipos asignados y bajo el equipo del problema ("¿No esta registrado?");
  - al volver a Altas se vuelven a leer los equipos de la persona;
  - el lateral usa `ninguno:red` (mismo valor que el selector);
  - borrados `EquipoRapido.tsx` y `AsignarDeBodega.tsx`, ya sin uso. Los canales `equipos:registrar` y `equipos:asignar` siguen en el proceso principal.
- **Panel de equipos:** si viene de Altas (state `buscar`, `desdeAltas`), abre buscando la cedula de la persona (la busqueda ya mira `responsable_cedula`) y muestra "Volver a Altas". Altas no se cierra al cambiar de pantalla (App.tsx): el ticket a medias se conserva.
- Problemas comunes y manual de usuario actualizados. Tipos y lint sin errores.

### 2026-11-27 (PC de la oficina) - Tecnico nuevo con cedula y desbloquear encerar con clave (062)

- **Nuevo tecnico** (Usuarios y claves): primero la cedula.
  - Busca a la persona en el escalafon, llena grado y nombre y muestra reparto y correo, que se puede corregir.
  - `usuarios:crear-tecnico(nombres, cedula)` crea y vincula la cedula (056) en una transaccion: si la cedula no sirve, no se crea a medias. El correo se guarda en su ficha.
  - Sin cedula del escalafon se sigue pudiendo crear solo con el nombre.
- **Desbloquear encerar con clave** (pedido de Christopher): `062_desbloquear_encerado`. `desbloquear_encerado(quien)` exige un maestro.
  - Canal `encerar:desbloquear(clave)`: verifica la clave del maestro conectado con `verificar_administrador`, que cuenta los intentos fallidos y bloquea como al entrar.
  - Queda en el registro de actividad. La pantalla muestra el campo de clave y "Desbloquear" cuando esta bloqueado.
- **Oficina:**
  - respaldo `D:\Respaldos_HelpDeskntes_062_20261127_0933`, 062 aplicada;
  - prueba deshecha: quien no es maestro, rechazado; el maestro desbloquea. Siguen 15 tickets y 3 tecnicos, sin bloqueo.
- Tipos y lint sin errores.

### 2026-11-27 (PC de la oficina) - Encerar el sistema desde la app (061)

- **Pedido de Christopher:** una opcion para borrar los tickets ("encerar"). Recomendacion aceptada:
  - no se borran tickets sueltos (para uno equivocado esta Anular en Bajas);
  - se encera todo lo de prueba antes del uso real, y despues se bloquea.
- **`061_encerar_sistema`:**
  - `estado_encerado()` (cuantos tickets, tecnicos e informes; si esta bloqueado);
  - `encerar_sistema(quien)`: exige maestro y que no este bloqueado. Lo mismo que `limpiar_datos_de_prueba.sql`: tickets, historial, reservas, numeracion, informes y tecnicos; contadores a 1;
  - `bloquear_encerado(quien)`: guarda `encerado_bloqueado` en configuracion. Solo TICs lo desbloquea borrando esa clave;
  - permisos en `usuario_app.sql`.
- **App:**
  - `src/main/encerar.ts`: solo maestro, en la PC servidor y con la palabra ENCERAR;
  - `respaldoAhora()` en `restaurar.ts`: corre `respaldo.ps1` sin ventana y espera el archivo nuevo. Si no aparece, no se borra nada;
  - pantalla Administracion del sistema > Encerar el sistema, con cuanto se borra, la palabra, confirmacion y el boton "Ya empezo el uso real: bloquear";
  - queda en el registro de actividad.
- **Oficina:**
  - respaldo `D:\Respaldos_HelpDeskntes_061_20261127_0918`, 061 aplicada;
  - probados como helpdesk_app, en una transaccion deshecha, solo los candados: quien no es maestro, rechazado; bloqueado, rechazado. El borrado no se probo en la base real: `setval` no se deshace con ROLLBACK y los contadores quedarian en 1 con 15 tickets;
  - `respaldo.ps1` sin ventana con el config instalado: 6 s, archivo cifrado. Siguen 15 tickets y 3 tecnicos, sin bloqueo.

### 2026-11-27 (PC de la oficina) - Consulta solo para ver y seccion "Administracion del sistema"

- **Consulta es solo para ver:** la hoja va sin campos (`vistaOrdenes(ids, false)`). `reportes:vista-ordenes` pone en ese caso las firmas guardadas. Escribir sobre la hoja (espacios, firmas para una impresion, categoria y trabajo) queda solo en Modificacion.
- **Menu:** la seccion "Actualizar la base" pasa a "Administracion del sistema" (tiene escalafon, usuarios, conexiones, firmas, backup y actividad), en el programa, Problemas comunes, INSTALACION.md y los tres documentos. La opcion de adentro sigue como "Actualizar escalafon".
- Documentos regenerados, con indice actualizado; SRS y manual de usuario copiados al escritorio. El manual tecnico del escritorio no se pudo copiar porque estaba abierto en Word. Tipos y lint sin errores.

### 2026-11-27 (PC de la oficina) - Union de la rama de Rosa del 25 de noviembre (hoja de trabajo y firmas)

- **Pedido de Christopher:** revisar y unir `rosa-hoja-trabajo-2026-11-25` (14 commits) con lo mejor de cada lado. Antes, rama de respaldo local `respaldo-antes-de-unir-rosa-2026-11-27`.
- **De Rosa se conserva:**
  - la orden en Consulta y Modificacion se ve como la hoja impresa (`VistaOrdenes`, `reportes:vista-ordenes`);
  - los espacios en blanco se llenan sobre la hoja solo para imprimir (`x-<campo>-<id>`);
  - casillas con un clic;
  - Modificacion corrige categoria y trabajo sobre la hoja e imprime;
  - firmas con nombre y C.I.
- **De la oficina se conserva:**
  - X dibujada y linea para firmar;
  - fila unica "Diagnostico y Solucion Aplicada" cuando falla y solucion son iguales;
  - correo del tecnico de su ficha (056);
  - barra fija azul en Modificacion.
- **Decisiones de Christopher para unir:**
  - supervisor y jefe guardados en la base, con cedula. Nueva `060_cedula_en_firmas_de_la_orden`: `guardar_firma_orden` acepta `firma_supervisor_ci` y `firma_jefe_ci` (10 cifras; la app revisa el digito verificador). Firmas de la orden pide nombre y C.I.;
  - en la hoja salen ya llenos (`useFirmasOrden`; `VistaOrdenes` llena los vacios cuando llegan) y se pueden cambiar solo para esa impresion. Se quita lo recordado por PC (localStorage);
  - imprimir no se traba: lo vacio sale con la linea; solo se pide corregir una C.I. escrita que no sea valida (pantalla y `reportes:ordenes`). Los nombres admiten el punto del grado;
  - cedula y correo del tecnico de su ficha; si faltan, se escriben sobre la hoja.
- **Choques resueltos:** `ordenTrabajo.ts` (base de Rosa mas los cambios de la oficina), `reportes.ts` (sin firmas escritas, como en el portal, usa las guardadas), `Modificacion.tsx` (la hoja de Rosa con la barra fija) y la bitacora (las dos entradas). Un solo `FirmasOrden` en `tipos.ts`.
- **Oficina:** respaldo `D:\Respaldos_HelpDeskntes_060_20261127_0859`, 060 aplicada y probada (cedula de 10 cifras; otra, rechazada). Orden de ejemplo dibujada con Edge: bien. Tipos y lint sin errores.

### 2026-11-26 (PC de la oficina) - "¿La persona deja el equipo en TICs?" obligatoria

- Christopher temia que no se marcara la casilla y el equipo quedara en TICs sin plazo.
- Altas, hoja del ticket: la casilla pasa a ser una pregunta obligatoria con "Si, deja el equipo" y "No, se lo lleva" (`respondioEquipo`). "Registrar ticket" no se activa sin respuesta.
- Mientras no se responde, el fondo queda amarillo suave y se avisa "Responda para poder registrar el ticket".
- Viene respondida "Si" al elegir un equipo de la lista de asignados o al registrar uno nuevo. No aplica a red, impresora u otro servicio, ni a los dias de fin de ano sin recepcion.
- Primera version con botones grandes; a Christopher le parecio ajena a la hoja. Queda como un campo mas: titulo con la letra de la hoja y opciones con el fondo celeste de los campos.

### 2026-11-26 (PC de la oficina) - Botones de la barra fija siempre azules

- "Generar ticket" salia blanco. Desactivado, le ganaba el estilo de antd. Activo, le ganaba `relieve.css`, que deja blancos los botones principales de `.area-contenido`.
- `main.css`: reglas de `.acciones-fijas` con mas prioridad (tambien con `.area-contenido` y `.ant-btn-variant-solid`). Solo en la barra fija los botones quedan azules: activo azul, desactivado el mismo azul mas claro. El resto del programa no cambia.
- Comprobado en el programa instalado (puerto de depuracion solo para la prueba, despues cerrado): un boton con las clases reales dentro de `.area-contenido .acciones-fijas` sale con degradado y letra blanca, activo y desactivado.
- 1.0.9 armada de nuevo, instalada en esta PC y subida a GitHub.

### 2026-11-26 (PC de la oficina) - Bajas por cedula primero, botones de la barra fija en azul y 1.0.9 instalada

- Bajas: "Por cedula" primero y elegido al abrir; "Por N.o de ticket" despues.
- `.acciones-fijas`: boton principal con el degradado azul del menu lateral (desactivado, el mismo azul mas claro en vez de gris) y secundario con borde y letra azul oscuro.
- Subido a GitHub. Instalador 1.0.9 armado de nuevo (CA de la oficina comprobada) e instalado en esta PC: abre y activa la conexion automatica.
- Pendiente: llevar la 1.0.9 a la laptop de Rosa (no habia flash conectada) y decidir la limpieza de los datos de prueba de la oficina.

### 2026-11-26 (PC de la oficina) - Nombres del supervisor y del jefe en la orden de trabajo (059)

- Pedido de Christopher: quitar "Nombre: ___" del recuadro del supervisor y que el supervisor y el jefe de departamento se escriban en un lugar visible y facil. Cambian cada 8 meses o mas.
- `059_firmas_de_la_orden`: `guardar_firma_orden(clave, nombre)` solo acepta `firma_supervisor` y `firma_jefe` en `configuracion`. Guarda en mayusculas y sin espacios de mas; vacio borra. Permiso en `usuario_app.sql`.
- App:
  - `src/main/firmasOrden.ts`: `firmas:obtener` con sesion y `firmas:guardar` solo administrador; queda en el registro de actividad;
  - `htmlOrdenes` recibe las firmas y las imprime bajo la linea; sin nombre, queda la linea sola;
  - pantalla Actualizar la base > Firmas de la orden: dos tarjetas con lo que sale hoy, campo, Guardar y Quitar.
- Oficina: respaldo `D:\Respaldos_HelpDeskntes_059_20261126_1014`, aplicadas 059 y `usuario_app.sql`. Prueba deshecha como helpdesk_app: mayusculas y espacios, quitar, y otra clave de configuracion rechazada. Orden de ejemplo dibujada con Edge: bien.

### 2026-11-26 (PC de la oficina) - Registro de actividad: quien entro y que hizo (058)

- **Pedido de Christopher:** saber quien entra, quien fue el ultimo y que hizo, para que ningun tecnico pueda hacer dano sin que se sepa.
- **Antes:**
  - `ingresos` (023) ya guardaba entrada, clave equivocada y salida con la PC, pero no habia pantalla;
  - `ticket_historial` guarda la PC y el tecnico del ticket, no quien estaba conectado.
- **`058_registro_de_actividad`:**
  - tabla `actividad` (fecha, rol, usuario, pc, accion, detalle);
  - `registrar_actividad`: borra lo de mas de 12 meses al anotar;
  - `ver_actividad`: ingresos y actividad juntos, lo mas nuevo primero, con busqueda;
  - helpdesk_app solo ejecuta las dos funciones: no lee, cambia ni borra la tabla (comprobado).
- **App:**
  - `src/main/actividad.ts`: lista de canales que cambian datos, descargan informacion o tocan la seguridad, con la frase que se anota y el detalle (ticket N.o, tecnico o administrador afectado);
  - `ipcSeguro.ts` lo anota despues de cada accion que salio bien, sin demorar la respuesta. Las consultas no se anotan;
  - canal `actividad:listar` con `exigirMaestro`;
  - pantalla Actualizar la base > Registro de actividad (solo maestro): fechas, busqueda y tabla con quien, que hizo y PC.
- **Oficina:** respaldo `D:\Respaldos_HelpDeskntes_058_20261126_0953`. El primer intento fallo dentro de su transaccion (columnas sin nombre en la union) sin dejar nada; corregido y aplicado con `usuario_app.sql`. Prueba deshecha como helpdesk_app.
- Manuales: tecnico 19.1 y 001 a 058; usuario, Registro de actividad.

### 2026-11-26 (PC de la oficina) - Ajustes de pantallas pedidos por Christopher

- **Altas:**
  - opciones del equipo mas claras: "Otro equipo ya registrado: buscarlo" y "Equipo sin registrar: agregarlo al inventario";
  - "Red o internet", "Impresora compartida" y "Otro servicio (no es un equipo)" van directas (valores `ninguno:*`), en vez de "No es de un equipo".
- **Atencion tecnica:**
  - botones "Empezar a atender" (antes "Tomar") y "Ya quedo solucionado" (antes "Solucionar (arreglo rapido)");
  - "Falla y solucion" en un solo campo: se guarda en `falla_encontrada` y en `solucion`, que la base exige. Si son iguales, la orden impresa muestra una fila "Diagnostico y Solucion Aplicada" y Consulta una "Falla y solucion".
- **Orden de trabajo impresa:** la X de las casillas se dibuja con dos diagonales (centrada con cualquier fuente) y cada recuadro de firma tiene su linea para firmar.
- **Informe tecnico:** textos guia en los campos de firma, destinatario y asunto.
- **Botones de accion arriba y fijos al bajar** (clase `acciones-fijas`):
  - Altas (Generar ticket y Registrar ticket);
  - Atencion tecnica (acciones del ticket);
  - Modificacion (Guardar cambios, en solucionados y abiertos);
  - Informe tecnico (Descargar PDF, fuera de `hoja-informe-fondo`, que tiene su propio desplazamiento).
  - Consulta ya lo tenia. Reactivar en Modificacion queda en su seccion.
- Tipos y lint sin errores. Falta verlo en la app con sesion y armar el instalador.

### 2026-11-26 (PC de la oficina) - "No se pudo activar" en desarrollo y aviso con la causa real

- Christopher vio "No se pudo activar. TICs debe revisar los certificados, la base y la disponibilidad de los puertos" en la ventana de desarrollo. El registro decia "Se requiere la cuenta limitada de la aplicacion": el `config.json` del proyecto (desarrollo) seguia con `db.user` postgres. El HelpDesk instalado ya estaba activado desde el 2026-11-25.
- `config.json` del proyecto pasado a helpdesk_app (la app cifro la clave al abrir; "admin" sigue con postgres para scripts y pruebas). Copia previa en `D:\Respaldos_HelpDesk\config_proyecto_antes_helpdesk_app_*.json`. Reiniciado: "Activado el descubrimiento local", puerto 5443 escuchando.
- `inicioServidor.ts`, `causaDeLaFalla()`: el aviso dice la causa real (faltan certificados, sin permiso para leerlos, puertos ocupados, cuenta postgres, PC que no es la principal, certificado de otra red) en vez del mensaje general.

### 2026-11-26 (PC de la oficina) - Dos tipos de administrador: maestro y normal (057)

- **Pedido de Christopher:** un administrador maestro y otro con menos poder. Decidio que el normal no maneje administradores ni use Backup y restauracion, y que el maestro cree administradores desde el programa.
- **`057_administrador_maestro`:**
  - columna `administradores.maestro`; los que ya existian pasan a maestro (en la oficina, "general");
  - disparador diferido `queda_un_maestro`: siempre queda un maestro activo;
  - `administrador_es_maestro`, `administradores_maestros` y `cambiar_tipo_administrador`, que exige que quien cambia sea maestro y no se cambie a si mismo;
  - permisos en `usuario_app.sql`.
- **App:**
  - `Sesion.maestro`, puesto al entrar por `sesion:admin` y por el primer ingreso automatico;
  - `exigirMaestro()` pregunta a la base cada vez y se usa en los canales de administradores y de backup y restauracion (`respaldo:revisar`, `respaldo:usb`, `restaurar:respaldos`, `restaurar:abrir` con sesion);
  - la restauracion de emergencia sin sesion, cuando no hay base, queda igual;
  - `usuarios:listar` solo devuelve administradores al maestro; canal nuevo `usuarios:tipo-admin`;
  - Usuarios y claves: la pestana Administradores solo para el maestro, etiqueta Maestro o Normal, boton de corona para cambiar el tipo y "Tipo" al crear;
  - el menu oculta Backup y restauracion al normal; la barra dice "Administrador maestro".
- **Oficina:**
  - respaldo `D:\Respaldos_HelpDeskntes_057_20261126_0833`, aplicadas 057 y `usuario_app.sql`;
  - ensayo como helpdesk_app en una transaccion deshecha: crear normal; el normal no puede cambiar tipos; nadie su propio tipo; dejar 0 maestros se rechaza.
- Tipos y lint sin errores. Manuales: tecnico (15, 19.1, 001 a 057) y usuario (Usuarios y claves, Backup).
- Falta: probar en la app con un administrador normal y armar el instalador nuevo.

### 2026-11-26 (PC de la oficina) - Manual tecnico: como funciona la conexion y seguridad de la conexion

- Pedido de Christopher: explicar en el Word como funciona la conexion con la base y actualizar la seguridad.
- Capitulo 10 reescrito, revisado contra `inicioCliente.ts`, `inicioServidor.ts`, `buscarServidor.ts`, `conexion.ts` y `configuracionInicial.ts`:
  - piezas del sistema;
  - 10.1 preparar la PC servidor sin script;
  - 10.2 como una PC nueva encuentra el servidor (UDP 5444, plan B por 5443, certificado, identidad, ingreso, guardado);
  - 10.3 uso diario y cambio de IP;
  - 10.4 mas de un servidor;
  - 10.5 puertos, pg_hba con 192.168.0.0/24 y firewall.
- 17.1 y 17.3 sin "Activar en el equipo principal" a mano. 19.2 pasa a "Base de datos y conexion", con TLS aplicado, identidad del servidor, limites del primer ingreso, clave de conexion unica y permisos de los certificados. 20 con "mas de un HelpDesk" y "no se pudo activar".
- Regenerado (23 paginas), indice actualizado con Word, copiado al escritorio.

### 2026-11-26 (PC de la oficina) - Puesta al dia con casa: 056 en la oficina y version 1.0.9

- `pull` de los 4 commits de casa (correo en Altas, cedula y correo del tecnico, 056, limpieza de datos de prueba).
- Respaldo `D:\Respaldos_HelpDeskntes_056_20261126_0807` (legible con pg_restore). Aplicadas `056_cedula_del_tecnico` y `usuario_app.sql`; helpdesk_app puede ejecutar `vincular_cedula_tecnico`.
- Version 1.0.9 (para que el instalador ofrezca Actualizar sobre la 1.0.8). Tipos sin errores; instalador armado con la CA de la oficina (comprobado).
- **No se aplico** `limpiar_datos_de_prueba.sql` en la oficina: borra tickets y tecnicos, falta la autorizacion de Christopher.
- Pendiente: instalar la 1.0.9 con ventanas en esta PC (prueba el arreglo del salto de carpeta) y en la laptop de Rosa.

### 2026-11-25 (PC de casa de Christopher) - Base de casa sin tickets ni tecnicos de prueba

- Pedido de Christopher: dejar todo limpio desde hoy, con 0 tecnicos y 0 tickets, porque los tickets eran inventados. Respaldo previo verificado `Documents\Respaldos-BasesDatos\PostgreSQL\HelpDesk-antes-de-limpiar-pruebas_2026-11-25_2336.dump`.
- En una sola transaccion se borraron 13 tickets, 27 filas de su historial, 19 reservas de numero, la numeracion de 2026 (iba en 19), 2 tecnicos y 1 informe tecnico de prueba con su numeracion. Los contadores internos de tickets, historial, tecnicos e informes volvieron a 1. Ningun disparador impide borrar: todos son de alta o modificacion.
- Se conservan el administrador, el escalafon (8.113 vigentes), los 317 equipos, las directorias, las cuentas de usuarios, las imagenes, la configuracion y el cierre del ano 2025 (registro del sistema con 0 tickets). Se comprobo sin guardar que el proximo ticket es 001/2026.
- En la oficina hay que hacer lo mismo en su base antes de la entrega, con respaldo antes: `DESARROLADORES/limpiar_datos_de_prueba.sql`. Despues se vuelven a crear los tecnicos reales y se vinculan sus cedulas (056).

### 2026-11-25 (PC de casa de Christopher) - Correo de la persona y del tecnico en la orden de trabajo (056)

- Al empezar: casa estaba 20 commits atras de la oficina (1.0.8, sin actualizador, TLS de la oficina). Se puso al dia con `pull --rebase`. Hubo un choque en la bitacora y se conservaron las dos entradas.
- Pregunta de Christopher: hay correos en la base? En casa, 231 de 8.113 personas vigentes tienen correo; vienen de la matriz del Comando General por sus equipos (045). El escalafon no trae correos. La orden de trabajo ya mostraba el correo del solicitante, pero el del tecnico salia siempre vacio y ninguna pantalla permitia escribir un correo (`guardar_correo` existia sin uso).
- Altas: campo "Correo", opcional y debajo del telefono. Si la persona no tiene, se sugiere el de su equipo. Se guarda con `guardar_correo` al generar el ticket o con "Actualizar datos", y queda en `personal_historial`. Si tiene correo, se cambia con "Modificar datos". Canal nuevo `personal:correo`, para tecnico o administrador. `Persona` trae `correo`.
- Correo del tecnico sin duplicar datos: es el de su ficha de persona, por su cedula. Los tecnicos se creaban solo con nombre y `tecnicos.cedula` (de la 001) nunca se llenaba. Por eso en la orden salian vacios la cedula y el correo del tecnico. `056_cedula_del_tecnico`: funcion `vincular_cedula_tecnico` (exige que la persona sea vigente, que la cedula no sea de otro tecnico, y vacio desvincula), con permiso en `usuario_app.sql`. Usuarios y claves, pestana Tecnicos: columna "Cedula y correo" y boton para vincular. Busca a la persona, muestra su grado y nombre y permite escribir o corregir su correo. La orden de trabajo toma `tecnicoCorreo` de esa ficha.
- Casa: respaldo `HelpDesk-antes-de-056_2026-11-25_2318.dump`, luego 055 (de la oficina, que faltaba en casa) y 056, y `usuario_app.sql`. Ensayo en una transaccion deshecha al final: vincular, correo del tecnico, cedula inexistente rechazada y desvincular. test:db 133 de 133, test 128 de 128, tipos y lint sin errores.
- Manual tecnico regenerado: se comparo antes con el guardado y solo cambiaban el indice y los cortes de linea. La orden de puesta al dia, `INSTALACION.md` y el manual piden hasta la 056.
- En casa, la conexion automatica ya no se activa ("El certificado no corresponde al instalador de esta red") porque `resources/conexion-publica.json` tiene ahora el certificado de la oficina. Es lo esperado; el HelpDesk de casa funciona igual.
### 2026-11-25 (Laptop de Rosa) - Los espacios en blanco de la hoja se llenan antes de imprimir
- **Pedido de Rosa:** lo que la hoja tiene por llenar, que se pueda llenar en Modificacion. Rosa decidio que sea **solo para imprimir** (no se guarda), y que los datos del equipo del inventario se corrijan en su ficha.
- En la hoja (Consulta y Modificacion) cada dato que la base no tiene es un espacio celeste: oficina/ubicacion, correo del usuario, cedula y correo del tecnico, marca, modelo, serie, RAM, disco y sistema (si la ficha no los tiene), detalles adicionales y hallazgo (si estan vacios), y otro tipo y otro repuesto. **Casillas con un clic**: prioridad, tipo de equipo (si la ficha no lo tiene), repuestos (varias) y estado final (marcado "Operativo al 100%" si se soluciono). En el PDF sale lo escrito y lo marcado; si no se escribe nada, la raya como antes. Van por ticket (`porTicket`, claves `x-<campo>-<id>`) y no se recuerdan.
- **Modificacion imprime:** boton "Imprimir orden" arriba, junto a "Buscar otra orden". Se activa con las firmas completas y validas y **despues de guardar** los cambios (lo no guardado no sale en el PDF).
- `utils/firmas.ts` (leer, recordar y revisar las firmas) lo comparten Consulta y Modificacion. El canal `reportes:ordenes` acepta los `x-` de los tickets que se imprimen (texto de hasta 500).
- Comprobado con un PDF de muestra. Typecheck y lint sin errores, `npm test` 128 de 128.

### 2026-11-25 (Laptop de Rosa) - En Modificacion se corrige sobre la hoja de trabajo
- **Pedido de Rosa:** sin el formulario de abajo; que se modifique en la misma hoja. En la seccion 5 de la hoja, la **categoria** es una lista (las vigentes; la que ya no se usa se ve pero no se elige) y **"Accion Realizada / Solucion Aplicada"** es el trabajo realizado, para escribir. Solo en tickets abiertos o solucionados; en los demas la hoja se lee. Arriba de la hoja: el estado, **"Equipo en TICs: Si/No"** (abiertos; abre una ventanita con las mismas preguntas de antes), **Cancelar** (vuelve a dibujar la hoja con lo guardado) y un solo **Guardar cambios**. "Reactivar" sigue debajo.
- **La categoria sale tambien en la hoja impresa**, en la seccion 5 (decision de Rosa).
- `htmlOrdenes(..., edicion)` con `Edicion { categorias }`; canal `reportes:vista-ordenes` con `modificar`; `VistaOrdenes` con `onCampo` para los campos `data-campo`. Comprobado: la hoja de un solucionado trae los dos campos con lo guardado, la de un archivado no, y el PDF trae la categoria. Typecheck y lint sin errores, `npm test` 128 de 128.

### 2026-11-25 (Laptop de Rosa) - En Modificacion la orden se ve como la hoja de trabajo
- **Pedido de Rosa:** en Modificacion se veian solo algunos datos ("Identificacion del usuario solicitante" y "Mantenimiento TIC DIRACE") y la hoja impresa tiene mas. Ahora arriba se ve **la misma hoja que se imprime**, solo para verla (sin campos para escribir), con la etiqueta del estado debajo; despues siguen la categoria, el trabajo realizado, el equipo y "Guardar cambios". Al guardar se vuelve a pedir la hoja, asi muestra lo corregido. La tarjeta pasa a 900 px de ancho.
- `reportes:vista-ordenes` y `window.api.vistaOrdenes(ids, editable)`: con `false` la hoja sale sin campos (las firmas con sus rayas). En `Modificacion.tsx` se quitaron los dos bloques de datos y lo que solo usaban (historial, fechas de inicio y culminacion). Typecheck y lint sin errores, `npm test` 128 de 128.

### 2026-11-25 (Laptop de Rosa) - Cedulas de las firmas validadas
- **Pedido de Rosa:** que no se pueda escribir un numero cualquiera. Las C.I. del supervisor, del jefe y del tecnico se revisan con `revisarCedula` de `shared/cedula.ts` (provincia y digito verificador, la misma de Altas). En la hoja, una C.I. que no es valida se pinta de rojo y al pasar el mouse dice por que; "Imprimir" no se activa hasta que todas sean validas. El canal `reportes:ordenes` usa `validarCedula` tambien.
- Comprobado: `1234567890` se rechaza. Typecheck y lint sin errores, `npm test` 128 de 128.

### 2026-11-25 (Laptop de Rosa) - Firma del tecnico con nombre y C.I.
- **Rosa vio** que en un ticket solucionado la firma del tecnico salia sin cedula. Los 2 tecnicos de la base no tienen `cedula` guardada. Ahora la firma del tecnico va como las otras: nombre y debajo "C.I.: ...". El nombre sale del ticket; la C.I., de la base si el tecnico la tiene. Si falta, en la hoja de Consulta aparece el espacio para escribirla (10 numeros), y si el ticket no tiene tecnico, tambien el del nombre (solo letras).
- Estos datos van **por ticket** (`FirmasOrden.porTicket`, claves `tecnico-<id>` y `tecnicoCi-<id>`): no se copian a otras hojas ni se recuerdan. "Imprimir" los exige; el canal `reportes:ordenes` tambien. En el portal de solicitantes quedan las rayas.
- Comprobado: tecnico sin cedula pide solo la C.I.; ticket sin tecnico pide nombre y C.I.; el PDF sale con el nombre y la C.I. escrita. Typecheck y lint sin errores.
- Pendiente: cargar la cedula de cada tecnico en la base para que salga sola.

### 2026-11-25 (Laptop de Rosa) - Firmas del supervisor y del jefe con nombre y C.I.
- **Pedido de Rosa:** en cada cuadro, un espacio para el **nombre** que solo admite letras en mayuscula (con tildes y la Ñ, un espacio entre palabras) y debajo **"C.I.:"** con un espacio que solo admite **10 numeros**. Lo que no cumple no se escribe. "Imprimir" se activa con los dos nombres y las dos cedulas de 10 cifras; el canal `reportes:ordenes` revisa lo mismo. En el PDF sale el nombre y debajo "C.I.: ...", como la firma del usuario. En el portal de solicitantes quedan las rayas "Nombre:" y "C.I.:".
- `FirmasOrden` con `supervisorCi` y `jefeCi`; se recuerdan en la PC (`localStorage` `firmasOrden`). Reemplaza al Enter de la entrada anterior. Muestra en PDF revisada; typecheck y lint sin errores.

### 2026-11-25 (Laptop de Rosa) - Nombres de las firmas en varias lineas
- **Pedido de Rosa:** en los cuadros del supervisor y del jefe se puede dar Enter para escribir debajo, por ejemplo la cedula, y el nombre largo ya no se corta. El campo es un cuadro de varias lineas que crece al escribir; en el PDF cada linea sale igual (`white-space: pre-line`). Hasta 200 caracteres. `ordenTrabajo.ts`, `VistaOrdenes.tsx` y la revision del canal. Muestra en PDF revisada; typecheck y lint sin errores.

### 2026-11-25 (Laptop de Rosa) - En Consulta la orden abierta se ve como la hoja de trabajo
- **Pedido de Rosa (con una captura):** al abrir un ticket en **Consulta** se ve la hoja de trabajo tal como se imprime, en lugar de la lista de datos. Arriba, "Volver a la lista" e "Imprimir orden"; los nombres del supervisor y del jefe se escriben en sus cuadros de firma sobre la misma hoja y "Imprimir orden" guarda el PDF directo (se activa con los dos nombres). Al imprimir varias ordenes sigue la ventana con las hojas.
- Solo en Consulta: Bajas, Reportes, Esperando pieza, Equipos devueltos y Consulta de equipos siguen con `OrdenConsulta`. `pages/admin/Consulta.tsx` (pide la hoja con `vistaOrdenes` al abrir el ticket). Typecheck y lint sin errores.

### 2026-11-25 (Laptop de Rosa) - Los nombres de las firmas se escriben sobre la hoja de trabajo
- **Pedido de Rosa:** en vez de la ventanita con dos campos, ver la hoja de trabajo como se imprime y escribir sobre ella, como en el informe tecnico. Al imprimir en **Consulta** se abre "Hoja de trabajo: escriba los nombres en las firmas" con la hoja tal cual (una por orden); los cuadros de FIRMA DEL SUPERVISOR y FIRMA JEFE DE DEPARTAMENTO tienen un campo celeste para el nombre. Con varias ordenes, lo escrito en una se copia en todas. "Imprimir" se activa con los dos nombres; se recuerdan en la PC.
- `htmlOrdenes(..., editable)`: en la vista los nombres son `<input class="campo-firma">`; en el PDF salen como texto. Canal nuevo `reportes:vista-ordenes` y `window.api.vistaOrdenes`; `cargarOrdenes` lo comparten la vista y el PDF. `components/VistaOrdenes.tsx` dibuja la hoja dentro de un shadow DOM para que sus estilos no se mezclen con la app.
- Typecheck y lint sin errores.

### 2026-11-25 (Laptop de Rosa) - Nombres del supervisor y del jefe al imprimir la hoja de trabajo
- **Pedido de Rosa:** los jefes cambian seguido, asi que sus nombres se escriben al imprimir. En **Consulta**, al imprimir una o varias ordenes aparece "Nombres para las firmas" con **Supervisor** y **Jefe de departamento**, los dos obligatorios (no deja imprimir sin ellos), en mayusculas como en Usuarios y claves. Empiezan con los ultimos usados en esa PC (`localStorage`; no van a la base). Salen en sus cuadros, debajo del espacio para firmar.
- Proceso principal: `FirmasOrden` en `shared/tipos.ts`; el canal `reportes:ordenes` recibe los nombres y exige los dos; `htmlOrdenes` y `ordenesPdf` los ponen. En el portal de solicitantes (`solicitudes:imprimir`) no se piden: salen con la raya "Nombre:" para escribirlos a mano.
- Muestras en PDF con nombres y sin nombres revisadas. Typecheck y lint sin errores.

### 2026-11-25 (PC de la oficina) - Sin actualizacion desde el programa; clave de conexion unica

- **Decision de Christopher:** la actualizacion por la base con firma y claves daba muchos problemas para el tiempo que queda. Una version nueva se instala abriendo el .exe nuevo (el instalador cierra el HelpDesk abierto y conserva todo).
- **Quitado:** `actualizador.ts`, `firmaActualizacion.ts` (+ prueba), `clavePublicaFirma.ts`, `shared/versiones.ts` (+ prueba), `AvisoActualizacion.tsx`, `pages/admin/Actualizaciones.tsx`, `scripts/crear_clave_firma.mjs`, el script `clave-firma`, los canales `actualizacion:*` (preload y permisosIpc) y el menu "Actualizaciones del programa". Problemas comunes explica como instalar una version nueva.
- La base conserva las tablas de 047 y 055 sin uso (migraciones aplicadas, no se tocan). Las claves en `D:\HelpDesk_firma` y la USB ya no hacen falta.
- **Clave de conexion unica** (decision de Christopher): la de la cuenta helpdesk_app, que se escribe una sola vez en la Preparacion de TICs de la PC servidor. Cambiada en la base; comprobada en 127.0.0.1 y por la red cifrada. El valor no va en el repositorio. Cada tecnico sigue entrando con su cedula y su clave propia.
- **Dos servidores en la misma red:** solo es servidor una PC con PostgreSQL y la base del HelpDesk; instalar el programa no la vuelve servidor. Si aparecen dos, las PCs nuevas no eligen al azar: muestran "Se encontro mas de un HelpDesk. Solicite ayuda a TICs". Las PCs ya preparadas guardan la identidad de su servidor (`servidor_id`) y siguen con el suyo.
- Manuales corregidos el mismo dia: manual tecnico (18, 19.5 y la tabla de claves de 19.7), manual de usuario (5.1.4), SRS (RF26, RNF13 y alcance) y Hoja de claves (sin la frase de firma; la clave de conexion se escribe solo en la PC servidor). Regenerados, indices actualizados con Word y copiados al escritorio.

### 2026-11-25 (PC de la oficina) - La PC servidor se reconoce sola, sin script

- **Pedido de Christopher:** el personal no es tecnico y no debe abrir ningun script para usar el HelpDesk.
- **Cambio (`src/main/configuracionInicial.ts`):** sin config.json, `configuracion:estado` prueba si PostgreSQL responde en 127.0.0.1:5432 (0,8 s). Si responde, es la PC servidor: se muestra la Configuracion inicial con "Equipo principal" ya marcado (antes solo con `--preparar-servidor`). Las PCs de los tecnicos no tienen PostgreSQL y siguen con el ingreso automatico.
- Al guardar como PC servidor se deja activada la conexion automatica (`inicio-servidor.json`): arranca sola al volver a abrirse, sin buscar el boton en Conexiones del HelpDesk.
- `INSTALACION.md`: el paso del servidor ya no manda al .bat (queda como respaldo).
- `SEGURIDAD.md`: arregladas rutas con la barra invertida convertida en caracteres de control.
- **Probado en esta PC** (1.0.8 armada de nuevo e instalada): al abrir el HelpDesk normal sale "Esta PC necesita preparacion" y, con "Preparacion de TICs", "Equipo principal" marcado.
- **Falta:** escribir la clave de helpdesk_app (Christopher) y comprobar que la conexion automatica arranque sola.

### 2026-11-25 (PC de la oficina) - La actualizacion con ventanas quitaba la version vieja sin instalar la nueva (corregido)

- **Lo que paso:** Christopher actualizo esta PC de la 1.0.7 a la 1.0.8 con el .exe ("Hay una version nueva", Actualizar). La 1.0.7 se desinstalo pero la 1.0.8 no se instalo: `C:\Program Files\helpdesk-ti` quedo vacia, sin registro en Aplicaciones y sin acceso directo.
- **Causa:** el salto automatico de la pagina de la carpeta agregado el 2026-11-24. Enviaba "Siguiente" (0x408) al mostrarse la pagina (`MUI_PAGE_CUSTOMFUNCTION_SHOW HdMostrarCarpeta`). Comprobado por descarte:
  - La 1.0.8 instalada limpia con `/S` funciono.
  - Reinstalada encima con `/S` (el camino del actualizador automatico, sin ventanas) tambien funciono.
  - Solo fallo el camino con ventanas, que es el unico que tenia el salto.
- **Arreglo:** se quito el salto (`HdSaltarCarpeta`, `HdMostrarCarpeta` y el define). Al actualizar se ve la pagina de la carpeta con la carpeta de siempre y se pulsa Instalar. Se mantiene el cierre del HelpDesk abierto (`taskkill`) al reparar o actualizar.
- Esta PC quedo con la 1.0.8 instalada limpia (Program Files, Aplicaciones 1.0.8, acceso directo) y sin config.json: falta "Preparar equipo principal".
- Instalador 1.0.8 armado de nuevo (`--prepackaged`). **Falta probar la actualizacion con ventanas** desde una version anterior.

### 2026-11-25 (Laptop de Rosa) - Nombre del jefe de departamento en la hoja de trabajo
- **Pedido de Rosa:** en las firmas de la hoja del ticket, el cuadro del jefe de departamento tiene ahora la linea "Nombre:" abajo, igual que el del supervisor. `src/main/ordenTrabajo.ts`. Muestra en PDF revisada; typecheck y lint sin errores.

### 2026-11-25 (Laptop de Rosa) - Puesta al dia del 2026-11-23 en la laptop de Rosa
- Siguiendo `DESARROLADORES/ACTUALIZAR_PC.md`. No habia cambios locales ni commits sin subir: no hizo falta rama de respaldo ni `reset --hard`; `main` avanzo directo a `origin/main` (34 commits, hasta `433a6ed`).
- Restos en ubicaciones viejas: ninguno. Solo quedan `config.json` (no se borra) y `out/` (compilacion que se regenera). No se borro nada.
- Instrucciones locales: `.claude/CLAUDE.md` con `@../DESARROLADORES/CLAUDE.md`, y `/.claude/` en `.git/info/exclude`. En la raiz no habia `CLAUDE.md` ni `pruebas/`.
- `npm install`; `npm run typecheck` sin errores y `npm run lint` 0 errores.
- Base `HelpDesk_prueba_respaldo`: respaldo `DocumentosHelpDesk respaldosHelpDesk_prueba_respaldo-antes-de-puesta-al-dia_2026-11-25.dump`; aplicadas de la **048 a la 055** con `PGCLIENTENCODING=UTF8` y despues `usuario_app.sql` (queda en la 055). Imagenes: `cargar_imagenes.mjs --revisar` y `--cargar`, 15 imagenes guardadas y verificadas.
- Pendiente en esta PC: el correo de git es el de la ESPE (`rsquito@espe.edu.ec`), no el de la tabla; los commits de Rosa se hacen con `-c user.email=169621552+RositaQuito@users.noreply.github.com`.

### 2026-11-25 (PC de la oficina) - TLS en el servidor de la oficina, instalador con su certificado y cierre del HelpDesk al actualizar

- **Lo que se vio:**
  - "Activar en el equipo principal" fallo. El registro dice "Se requiere la cuenta limitada de la aplicacion": esta PC se conecta como postgres. Ademas no habia certificados en `C:\ProgramData\HelpDesk	ls`.
  - En la laptop de Rosa (Windows 11), el instalador 1.0.8 no pudo cerrar el HelpDesk abierto ("No se puede cerrar helpdesk-ti"), salio un mensaje "all" y fallo "desinstalar archivos antiguos". El mensaje "all" no esta en nuestro codigo ni en las plantillas de electron-builder.
- **Instalador (`build/installer.nsh`):** al elegir reparar o actualizar, cierra el HelpDesk de cualquier usuario (`taskkill /F /T /IM helpdesk-ti.exe`) y espera 1,5 s. El instalador ya tiene permiso de administrador.
- **`db/servidor/seguridad_servidor.ps1` ajustado:**
  - Acepta la clave de postgres en pgpass.conf, no solo en config.json.
  - Da lectura de `servidor.crt` y `servidor.key` (no de `ca.key`) al usuario que abre el HelpDesk (`-UsuarioHelpDesk`, por defecto el actual), porque `inicioServidor.ts` los lee.
- **TLS aplicado en la oficina** con autorizacion de Christopher.
  - Antes: respaldo de la base y copia de `pg_hba.conf`, `postgresql.conf` y `postgresql.auto.conf` en `D:\Respaldos_HelpDeskntes_tls_*`.
  - El script creo la CA (10 anos) y el certificado del servidor (5 anos), activo `ssl` con TLS 1.2 como minimo y cambio 1 linea de pg_hba a `hostssl` (guardo una copia).
- **Comprobado:**
  - postgres desde la red: rechazado. helpdesk_app sin cifrar: rechazado (28000). Cifrado verificando la CA de la oficina: llega a la clave.
  - Permisos: CETEL lee `servidor.key` y no `ca.key`.
  - El HelpDesk abierto sigue conectado (127.0.0.1 sin cambios).
- **Instalador con la CA de la oficina:** `npm run perfil:conexion -- servidor-ca.crt` (`resources/conexion-publica.json`; `servidor-ca.crt` queda fuera de git) y 1.0.8 armada de nuevo.
- **Las PCs con instaladores anteriores ya no se conectan a la oficina** (confiaban en la CA de casa o se conectaban sin cifrar): instalarles la 1.0.8.
- **Pendiente:**
  - Pasar esta PC a helpdesk_app: cerrar el HelpDesk, apartar `%APPDATA%\helpdesk-ti\config.json`, abrir `scripts/Preparar equipo principal.bat`, elegir PC servidor y escribir la clave de helpdesk_app.
  - Despues, Conexiones del HelpDesk, "Activar en el equipo principal".

### 2026-11-24 (PC de la oficina) - Clave de firma nueva, cambio de clave desde la app (055) y claves documentadas

- **Clave nueva:** la frase de la clave del 2026-11-19 se olvido. La vieja se movio a `clave_vieja_del_2026-11-19` (en `D:\HelpDesk_firma` y en la USB) y Christopher creo otra con `npm run clave-firma`. La copia en la USB es identica. `src/main/clavePublicaFirma.ts` tiene la publica nueva. Nada se habia publicado: la 1.0.8 se instala con el .exe.
- **Pedido de Christopher:** que cambiar la clave no sea por cmd sino en la misma pantalla, como un programa profesional.
- **Migracion 055 (`055_rotacion_clave_firma.sql`):** tabla `claves_firma` (clave publica nueva y firma de la vigente) y `registrar_clave_firma`. `helpdesk_app` lee la tabla y registra solo por la funcion (sin INSERT directo). Aplicada en la oficina con respaldo `antes_055_20261124_1046.backup` y `usuario_app.sql`. Lista de `migraciones.test.ts` actualizada.
- **Cadena de claves:**
  - `claveVigenteDeLaCadena` (`firmaActualizacion.ts`) empieza por la clave del programa y acepta una nueva solo si la firmo la vigente.
  - `actualizador.ts` revisa con la vigente las versiones al buscar, bajar y publicar, y al guardar la clave.
  - "Cambiar la clave de firma" (`cambiarClaveFirma`) crea una Ed25519 nueva, la firma con la guardada y escribe primero el .pem nuevo y la clave cifrada; recien despues registra en la base y reemplaza la guardada y la frase.
  - La pantalla muestra la huella de la clave vigente.
- **Comprobado** compilando aparte el codigo real con una clave de prueba: sin cambios vale la del programa; tras dos traspasos vale la ultima; una fila falsa se ignora; las versiones firmadas con la vieja o la falsa se rechazan y con la vigente se aceptan; la anterior ya no es la vigente. Tipos y lint sin errores, `npm test` 135 de 135.
- **Claves documentadas:**
  - Por decision de Christopher, sin valores en el manual.
  - Manual tecnico, seccion 19.7 "Claves del sistema": cada clave, para que sirve, donde se guarda y como se cambia (22 paginas).
  - Hoja de claves (`generador/hoja_claves.js`): una pagina para llenar a mano, con fecha y firmas de entrega y recepcion, generada en el escritorio y fuera del repositorio.
- **Aviso:** la frase nueva se escribio en el chat y se parece a la de los respaldos; se recomendo cambiarla desde la pantalla al guardar la clave.

### 2026-11-24 (PC de la oficina) - Ver la frase de la clave de firma, sin pedir la clave del administrador

- Pedido de Christopher: al administrador no se le pide su clave otra vez (ya entro), y debe poder ver la frase por si la olvida. A las PCs cliente nunca se les pidio nada para actualizarse.
- La frase del .pem se guarda cifrada (safeStorage asincrono, DPAPI) en `%APPDATA%\helpdesk-tiirma-frase.dat` al guardar la clave y al cambiarla. "Quitar la clave de esta PC" borra tambien la frase.
- Actualizaciones del programa: "Frase de la clave: ••••" con "Ver" (se puede copiar; se oculta sola a los 30 s) y "Ocultar". Cada vista queda anotada en el registro ("Se mostro la frase de la clave de firma").
- "Cambiar la frase" ya no pide la clave del administrador: frase nueva dos veces y donde guardar el .pem nuevo.
- Riesgo aceptado y anotado en `SEGURIDAD.md`: con la sesion de administrador abierta y sin vigilar se puede ver la frase. Cerrar sesion al dejar la PC.
- Tipos y lint sin errores. Manual tecnico (19.5) actualizado y 1.0.8 armada de nuevo.

### 2026-11-24 (PC de la oficina) - El administrador cambia la frase de la clave de firma

- Pedido de Christopher: que el administrador maneje la frase y pueda cambiarla.
- La frase protege el archivo .pem (la copia de la clave en la USB). Cambiarla es crear un .pem nuevo con la frase nueva desde la clave guardada en la PC. La clave es la misma: lo publicado y la clave guardada siguen sirviendo. Sirve tambien si se olvido la frase.
- Actualizaciones del programa, "Cambiar la frase de la clave": clave del administrador, frase nueva dos veces (12 o mas) y donde guardar el archivo (ventana de Windows; la ruta la recuerda el proceso principal).
- Seguridad: se pide otra vez la clave del administrador con `verificar_administrador` (cuenta los fallidos y bloquea a los 5), para que quien encuentre la sesion abierta no se lleve una copia de la clave con su propia frase. Queda anotado en el registro.
- Comprobado aparte con una clave de prueba: el .pem nuevo esta cifrado, abre con la frase nueva y no con la vieja, y firma igual que antes. Tipos y lint sin errores. Manual tecnico (19.5) y `SEGURIDAD.md` actualizados; 1.0.8 armada de nuevo.

### 2026-11-24 (PC de la oficina) - Publicar actualizaciones sin frase, con la clave guardada en la PC del administrador

- Pedido de Christopher: publicar mas rapido y sin clave si ya entro el administrador, manteniendolo seguro.
- **Clave de firma guardada una sola vez** (Actualizaciones del programa, "Guardar la clave de firma en esta PC"):
  - Se elige el .pem, se escribe la frase y se comprueba que sea la pareja de la clave publica del programa (`esLaClaveDeTics`).
  - Se vuelve a cifrar con `safeStorage.encryptStringAsync` (DPAPI del usuario de Windows) en `%APPDATA%\helpdesk-tiirma-actualizaciones.dat`.
  - Despues, publicar es elegir el instalador, escribir que trae y pulsar Publicar, sin frase. Hay "Quitar la clave de esta PC".
- **Por que sigue siendo seguro:** la clave privada nunca va a la base ni sale de esa PC, y cifrada solo la lee ese usuario de Windows. Quien tenga la clave de conexion a la base no puede firmar; publicar exige la sesion de administrador (permisosIpc y `exigirAdministrador`).
- **Mas seguro que antes:** el instalador y el .pem elegidos en las ventanas de Windows los recuerda el proceso principal. La pantalla ya no manda rutas, asi que no puede pedir que se firme o suba otro archivo. `DatosPublicarVersion` queda en { obligatoria, notas }.
- **Mas rapido:** las partes se suben de a 4 a la vez (`subirPartes`).
- Se usan las funciones nuevas de Electron 45 (`encryptStringAsync`, `decryptStringAsync`, `isAsyncEncryptionAvailable`). Probado aparte en esta PC con una clave Ed25519 de prueba: cifra, descifra y la firma se verifica. La clave de conexion de config.json sigue con `decryptString` (pendiente).
- Tipos y lint sin errores, `npm test` 135 de 135. Manual tecnico (19.5) y `SEGURIDAD.md` actualizados. Falta probarlo en la app: guardar la clave y publicar la 1.0.8.

### 2026-11-24 (PC de la oficina) - Actualizar con solo abrir el instalador nuevo

- Pedido de Christopher: que actualizar sea solo ejecutar el .exe nuevo y que, si detecta una version superior, diga "Actualizar".
- `build/installer.nsh`, pagina del inicio: compara la version instalada con la del instalador (`VersionCompare` de WordFunc.nsh).
  - Mas vieja: "Hay una version nueva del HelpDesk TI" con "Actualizar a la version X" marcado.
  - Igual: "Reparar o reinstalar".
  - Mas nueva: "Volver a la version anterior", que pide confirmar.
  - Siempre esta "Desinstalar" y se conservan configuracion, datos y registro.
- Si ya habia una instalacion, la pagina de la carpeta se salta sola: `MUI_PAGE_CUSTOMFUNCTION_SHOW HdMostrarCarpeta` (consumido por el `MUI_PAGE_DIRECTORY` de electron-builder, que va justo despues), que envia "Siguiente" (0x408). Asi actualizar es: abrir el .exe, Siguiente o Instalar, y listo. Se usa la misma carpeta.
- La regla `isUpdated` de electron-builder no se pudo reutilizar: la arma su programa interno (app-builder) y no esta en las plantillas.
- `dist\helpdesk-ti-1.0.8-setup.exe` armado de nuevo con `--prepackaged`, sin errores de NSIS. **No probado haciendo clic:** probar instalando la 1.0.8 sobre la 1.0.7 de esta PC.
- Se mantiene el otro camino: publicar la version en Actualizaciones del programa para que las PCs se actualicen solas.

### 2026-11-24 (PC de la oficina) - Version 1.0.8

- `package.json` y `package-lock.json` en 1.0.8. `npm run build:win`, 4 min 32 s: `dist\helpdesk-ti-1.0.8-setup.exe` (131 MB; 19 MB mas que la 1.0.7 por Electron 45.4.1).
- Trae lo del 24-nov: Electron 45 y uuid 11 (sin avisos de seguridad), comentarios sin nombres, y las pruebas de permisos (estas no van en el instalador).
- `perfil:conexion` conservo el perfil publico de casa: la conexion automatica de las PCs de la oficina sigue pendiente del TLS del servidor de la oficina.
- No se instalo ni se publico todavia. Para que las PCs con la 1.0.7 se actualicen solas: publicarla en Actualizaciones del programa con la clave de firma de TICs. Sera la primera prueba real del actualizador.

### 2026-11-24 (PC de la oficina) - Librerias con avisos: Electron 45.4.1 y uuid 11.1.1

- Pendiente 2 de `SEGURIDAD.md` (hallazgo 3 de la auditoria del 20). `npm audit --omit=dev` daba 4 avisos: Electron, extract-zip, exceljs y uuid.
- **Electron 39.8.10 a 45.4.1.** La 39 ya no tenia soporte; las con soporte son la 43, 44 y 45. Tenia 13 avisos, entre ellos ventanas emergentes, `<webview>`, permisos USB y certificados de eMudhra. Al subir se fue tambien extract-zip, que Electron usa al instalarse en la PC de desarrollo.
- **uuid:** `overrides` en package.json (`exceljs` usa `uuid` ^11.1.1). El aviso no se podia aprovechar (exceljs solo llama a `v4()` sin buffer), pero queda limpio. Comprobado que `v4()` sigue funcionando desde exceljs.
- Resultado: `npm audit --omit=dev` da 0. Quedan 12 moderados en herramientas de desarrollo, que no van en el instalador.
- **Probado:**
  - Tipos sin errores, lint con 0 errores y `npm test` 135 de 135 (incluye las de Excel).
  - En desarrollo: la app abrio, descifro la clave de config.json y abrio 6 conexiones, sin errores. El primer arranque tardo porque vite rearmo las dependencias.
  - Empaquetada (`build:unpack`, Electron 45.4.1 con fusibles): ventana visible a los 2 s, registro "(instalado)" sin errores y 2 conexiones. Es decir, la clave cifrada con Electron 39 se descifra con la 45.
- **Pendiente:** Electron avisa que `safeStorage.decryptString` es antigua y se quitara; pasar a `decryptStringAsync` antes de la proxima version. El HelpDesk instalado en esta PC sigue en Electron 39 hasta armar e instalar un instalador nuevo.
- Manual tecnico: "Electron 45" (regenerado).

### 2026-11-24 (PC de la oficina) - Correccion: el hallazgo 1 ya estaba resuelto; pruebas de permisos

- **Error de esta sesion, corregido el mismo dia:** se dio por abierto el hallazgo 1 de la auditoria del 20 (acciones sobre tickets sin sesion) mirando solo el cuerpo de cada canal. Ya estaba corregido en casa el 2026-11-20 a las 15:16 (`03190de`) con `src/main/permisosIpc.ts`, que `manejar` de `ipcSeguro.ts` aplica a todos los canales: sin sesion solo pasan los del ingreso; el usuario solicitante solo los suyos; lo demas exige sesion.
- El cambio del commit `35b86d0` (`manejarConSesion` en 36 canales) era una comprobacion repetida y **rompia el ingreso de los tecnicos**: `tecnicos:listar` es publico porque la pantalla de ingreso lista los nombres, y pasaba a exigir sesion. Estuvo en GitHub hasta este commit. Se deshizo: los 7 archivos de `src/main/ipc/` vuelven a como estaban en `d504567` y se borro `src/main/ipcSesion.ts`.
- **Pruebas nuevas (pedido de Christopher):** `src/main/permisosIpc.test.ts`, 8 pruebas con Electron y la base simulados, el ingreso real por `sesion.ts` y los canales reales registrados.
  - Sin sesion se rechazan 35 canales de tickets, consultas, personal y reportes, y cualquier canal registrado que no sea publico, sin consultar la base.
  - El solicitante no puede usarlos; un tecnico no se rechaza; al cerrar sesion se vuelven a rechazar.
  - El ingreso puede listar tecnicos sin sesion, y la clave temporal del solicitante impide generar ordenes.
- Se comprobo que las pruebas detectan el error: con `atencion:tomar` agregado a los publicos fallan 2; al devolverlo pasan. `npm test` 135 de 135, tipos y lint sin errores.
- `SEGURIDAD.md` corregido. El texto del manual tecnico (19.3) sigue siendo correcto: describe el control central.

### 2026-11-24 (PC de la oficina) - Sesion exigida en tickets, consultas y personal (pendiente 1 de seguridad)

- Corregido el hallazgo 1 de la auditoria del 2026-11-20: acciones sobre tickets sin exigir sesion.
- `src/main/ipcSesion.ts`: `manejarConSesion(canal, funcion)` llama a `exigirSesion()` (tecnico o administrador; rechaza sin sesion y al usuario solicitante) antes de atender. Va en un archivo aparte porque `sesion.ts` ya importa `ipcSeguro.ts`.
- 36 canales pasan a `manejarConSesion`:
  - Los 22 del hallazgo, en `tickets.ts`, `atencion.ts`, `modificacion.ts` y `bajas.ts` (registrar, reservar, bandeja, tomar, solucionar, espera, retomar, reabrir, devuelto, archivar, corregir, guardar abierto, reactivar, listas y avisos).
  - 14 mas del mismo tipo, encontrados al revisar todos los canales: `consulta:persona`, `numero`, `devueltos` y `etapa`; `personal:buscar`, `buscarNombre` y `actualizar`; las listas de grados, repartos, directorias, secciones y subsecciones; `reportes:ordenes` y `reportes:abrir`.
- Antes se comprobo que ninguno se usa antes de entrar (ingreso, configuracion inicial) ni en el portal del solicitante (solo usa `solicitudes:*`, `orden:logos` y `cerrarSesion`).
- Quedan abiertos a proposito: ingreso, configuracion inicial, estado de conexion, aviso de actualizacion, imagenes y logos. Ya protegidos dentro de su funcion: `actualizacion:publicar`, las solicitudes y `conexiones:listar`.
- Tipos y lint sin errores. No se agregaron ni corrieron pruebas (sin pedido). Falta probar la app con un tecnico y armar un instalador nuevo para que llegue a las PCs.
- Documentacion: el manual tecnico (19.3) dice ahora que estas acciones exigen sesion del rol correcto (regenerado, 21 paginas). `SEGURIDAD.md`: pendiente 1 corregido.

### 2026-11-24 (PC de la oficina) - Seguridad documentada

- Pedido de Christopher: documentar las medidas de seguridad tomadas.
- Manual tecnico: capitulo nuevo **19. Seguridad del sistema** (acceso y cuentas, base de datos, programa instalado, respaldos, actualizaciones y datos personales). Solo con medidas comprobadas en el codigo de la 1.0.7. "Solucion de problemas" pasa a ser el 20. Regenerado con `generador/manual_tecnico.js`; la libreria `docx` (9.16.0) se instalo en una carpeta temporal, sin tocar el proyecto. Indice actualizado con Word: 21 paginas (antes 19). La copia del escritorio estaba abierta en Word y no se reemplazo.
- `DESARROLADORES/SEGURIDAD.md` (interno): todas las medidas con su archivo y 9 pendientes antes de la entrega. Los principales: 22 canales de tickets sin exigir sesion (hallazgo 1 de la auditoria del 20, comprobado hoy), `npm audit --omit=dev` con 2 altas y 2 moderadas, TLS sin aplicar en la oficina, la PC servidor conectada como postgres, la clave inicial de los solicitantes igual a la cedula y la clave de desarrollo del administrador "general".
- En el manual no se dice que las acciones de tickets exijan sesion: queda pendiente.

### 2026-11-24 (PC de la oficina) - Notas internas fuera del codigo de entrega

- Pedido de Christopher: todo lo que no sea del proyecto va a `DESARROLADORES/` (notas y bitacoras de quien sea, diagramas, instrucciones de asistentes).
- Revision de lo que esta en GitHub fuera de `DESARROLADORES/`: no quedaban archivos sueltos (solo guias de entrega, el README de imagenes, la plantilla de la hoja de trabajo e iconos) ni menciones a asistentes (las coincidencias con "cursor" son el puntero de CSS y un cursor de SQL).
- Quedaban 177 notas con nombres dentro de comentarios, en 97 archivos ("pedido de Christopher, fecha", "(Rosa, fecha)", "ideas de Dennis", "pedido del ingeniero"). Con autorizacion de Christopher, incluidas las migraciones ya aplicadas, se quitaron el nombre y la fecha y quedo la explicacion. 125 paréntesis con una regla automatica y 62 a mano (los de dos lineas y frases como "la pantalla de Rosa" o "el sistema del ingeniero"). La historia de quien pidio que sigue en esta bitacora.
- `INSTALACION.md`: "Christopher y Rosa preparan la version" paso a "el equipo de desarrollo prepara la version" (decision de Christopher).
- Comprobacion: una huella de cada archivo sin comentarios antes y despues (TypeScript impreso sin comentarios; CSS, SQL, PowerShell, NSIS y .bat sin sus lineas de comentario). Solo cambiaron `INSTALACION.md` (la frase pedida), `electron-builder.yml` (solo comentarios YAML) y `src/shared/informeTecnico.ts`: dos comentarios CSS dentro del HTML del informe, que no se ven en la hoja. La regla automatica habia dejado mal dos cosas, que se arreglaron a mano: `(: "que se instale...")` en electron-builder.yml y "1, 0 en Word".
- Tipos sin errores y lint sin errores en los archivos tocados. Ninguna prueba depende de los textos cambiados.

### 2026-11-24 (PC de la oficina) - Los .bat de la raiz pasan a DESARROLADORES

- Pedido de Christopher: `Abrir HelpDesk.bat`, `Copiar respaldos a USB.bat` y `Restaurar HelpDesk.bat` pasan a `DESARROLADORES/` y ya no se entregan. El backup externo y la restauracion estan en la app (Actualizar la base, Backup y restauracion) y en la pantalla de entrada; la app se abre instalada.
- Ahora empiezan con `cd /d "%~dp0.."`, la raiz del proyecto. `Abrir HelpDesk.bat` abre VS Code con `DESARROLADORES/HelpDesk.code-workspace`. Probado con un .bat temporal en `DESARROLADORES`: encuentra la raiz, `asistente_restaurar.ps1`, `copiar_a_usb.ps1` y el workspace.
- `preparar_entrega.mjs`: se quitaron de la lista de archivos de entrega (antes los incluia).
- Comentarios que nombraban los .bat (`asistente_restaurar.ps1`, `copiar_a_usb.ps1`, `restaurar.ps1`, `main/restaurar.ts`): ahora dicen que se abren desde la app. Scripts sin errores de sintaxis y tipos sin errores.

### 2026-11-24 (PC de la oficina) - Raiz limpia: sin CLAUDE.md ni pruebas/

- Pedido de Christopher, prioridad 1 de la semana de entrega: que en la raiz no quede nada interno.
- Se quito `pruebas/CLAUDE.md`, el aviso temporal "Instrucciones movidas", y con el la carpeta `pruebas/` de la raiz. Las instrucciones viejas siguen en `DESARROLADORES/pruebas/`.
- El `CLAUDE.md` local de la raiz se borro. Su unica linea paso a `.claude/CLAUDE.md` (`@../DESARROLADORES/CLAUDE.md`), la otra ubicacion de donde se leen las instrucciones. En `.git/info/exclude`, `/CLAUDE.md` se cambio por `/.claude/`. `DESARROLADORES/HelpDesk.code-workspace` esconde `.claude` en VS Code.
- `ACTUALIZAR_PC.md`, paso 5 y "Como saber si ya se hizo": ahora piden esta ubicacion. Como ya no hay aviso en `pruebas/`, la laptop de Rosa debe empezar por `DESARROLADORES/ACTUALIZAR_PC.md` (avisarle).

### 2026-11-24 (PC de la oficina) - Instalador 1.0.7 armado e instalado en el servidor de la oficina

- `npm run build:win` en la oficina, 4 min 18 s: `dist\helpdesk-ti-1.0.7-setup.exe` (113 MB). `perfil:conexion` conservo el perfil publico que ya estaba en `resources/conexion-publica.json`: confia en la CA de casa ("HelpDesk TI FAE - autoridad del servidor", vence 2036). La oficina no tiene `servidor-ca.crt` y su PostgreSQL tiene `ssl = off`.
- Instalado en esta PC con `/S` y permiso de administrador: `C:\Program Files\helpdesk-ti`, version 1.0.7 en Aplicaciones y acceso directo "HelpDesk TI" en el escritorio. Era la primera instalacion en esta PC.
- Abierto: ventana visible a los 2 s, registro "HelpDesk 1.0.7 (instalado)" sin errores y 2 conexiones a la base. Usa el `config.json` de `%APPDATA%\helpdesk-ti` (127.0.0.1, sin TLS, todavia con el usuario postgres en "db").
- Pendiente: la conexion automatica de las PCs de tecnicos en la oficina no funcionara con este instalador, porque confia en la CA de casa. Antes hay que preparar el TLS del servidor de la oficina (`db/servidor/seguridad_servidor.ps1`, cambia PostgreSQL y Windows: necesita autorizacion) y volver a armar con `npm run perfil:conexion -- "RUTA\servidor-ca.crt"`. Tambien queda pendiente pasar "db" a helpdesk_app en esta PC y revisar hojas y PDF con las imagenes de la base.

### 2026-11-24 (PC de la oficina) - Puesta al dia del 2026-11-23 en la PC de la oficina

- Seguido `DESARROLADORES/ACTUALIZAR_PC.md` con Christopher, que confirmo el reset y cada borrado.
- Rama de respaldo `respaldo-oficina-2026-11-23` (subida a GitHub) con lo que no estaba en `main`: la firma de codigo con certificado propio "TICs FAE" del 19-nov (`scripts/crear_certificado_firma.ps1`, `scripts/armar_instalador.ps1`, el certificado confiado en cada PC desde `build/installer.nsh` y los scripts `certificado-firma` e `instalador` de package.json). Es trabajo nuevo: falta pasarlo a mano sobre el `installer.nsh` de la 1.0.7. Se probo el 19-nov con un certificado de prueba (ya borrado): electron-builder firmo el programa, `elevate.exe`, el desinstalador y el instalador. El certificado real no se creo todavia.
- `main` igual a `origin/main` (`3ba0123`, version 1.0.7).
- Borrados con su permiso: `pruebas/HelpDesk_Prueba2/` (ensayo viejo, 905 MB), `dist/` y `out/` (instaladores 1.0.1 de prueba), `dev-session.log` y `dev-session-error.log`. Se conservaron `config.json`, `node_modules/`, `db/respaldos/antes_033.backup` y el `CLAUDE.md` de la raiz.
- `CLAUDE.md` de la raiz: `@DESARROLADORES/CLAUDE.md`, sigue oculto en `.git/info/exclude`.
- `npm install`, tipos sin errores y lint con 0 errores. Los 35 345 avisos son todos de saltos de linea (`core.autocrlf=true` en esta PC), ninguno de codigo.
- Base de la oficina: respaldo `D:\Respaldos_HelpDeskntes_048_054_20261124_0830.backup`, luego 048 a 054 en orden, todas sin error, y `usuario_app.sql`. Queda en la 054.
- Imagenes: `cargar_imagenes.mjs --revisar` (15 imagenes, 3,8 MB) y `--cargar`; las 15 se guardaron con sus huellas.
- Pendientes de la oficina: pasar la firma con certificado si se decide usarla, armar e instalar la 1.0.7 en esta PC (servidor) y comprobar hojas y PDF con las imagenes de la base.

### 2026-11-24 (PC de casa de Christopher) - Base de casa en la flash de Christopher

- Christopher pidio llevar la base en su flash (E:, Ventoy) para importarla en la oficina. En `E:\Respaldos_HelpDesk` quedaron dos archivos. El primero, `HelpDesk_2026-11-24_0107.backup.cifrado`, es de `respaldo.ps1 -CopiaEn` (AES-256 con la frase de casa) y se comprobo que es igual al original. El segundo, `HelpDesk_casa_2026-11-24_con_054.backup`, va sin cifrar porque lo pidio Christopher (es su flash); su indice se pudo leer. Se le advirtio que contiene datos personales: guardar la flash con cuidado y borrar la copia cuando ya no haga falta.
- Antes de importar en la oficina: la base de la oficina es la oficial y puede tener tickets o cambios que la de casa no tiene. Primero respaldar la de oficina y comparar; no restaurar la de casa encima sin decidirlo con esa comparacion.

### 2026-11-24 (PC de casa de Christopher) - Subida de todo lo del 24 de noviembre

- Subidos a `main` los 9 commits del dia: 052, 053 y 054, la ubicacion del equipo en Altas, la ficha con reparto, ubicacion y custodio, la creacion de directorias en la ficha del equipo, el arreglo de las pruebas y el diseno de TICs por reparto.
- La base no se sube a GitHub porque tiene datos personales; los cambios viajan como migraciones. Respaldo verificado de casa con la 054: `Documents\Respaldos-BasesDatos\PostgreSQL\HelpDesk-con-054_2026-11-24_0103.dump`. La oficina conserva su base y aplica 052 a 054 al ponerse al dia.

### 2026-11-24 (PC de casa de Christopher) - Crear directorias y secciones desde la ficha del equipo

- Pedido de Christopher: poder crear una directoria o seccion que no exista, tambien al ingresar o corregir un equipo. El formulario del Panel de equipos usa ahora `SelectorAbreviado`, el mismo de Altas: abreviado, en MAYUSCULAS, sin numeros, maximo 10 letras, y pregunta "Quiso decir" si se parece a uno que existe. Solo el administrador crea, como en Altas, con los canales `directorias:agregar` y `secciones:agregar`. El tecnico ve "Si no existe, pida al administrador que la cree". Sin migracion. Tipos y lint sin errores; app recompilada y reabierta.

### 2026-11-24 (PC de casa de Christopher) - Diseno de TICs por reparto en el manual tecnico

- Punto 3 del plan de escalabilidad, solo documentado (no se programa antes de la entrega). Nueva seccion 16 del manual tecnico, "Fase siguiente: TICs por reparto": lo que ya esta listo, lo que falta, el modelo propuesto, donde se aplica el filtro, la red y los pasos de implementacion. Lo que falta es el ambito de las cuentas, el reparto en el ticket, la numeracion y la red entre repartos. El modelo propone `reparto_id` en tecnicos y administradores (vacio para nivel Fuerza), los roles de administrador general, administrador de reparto y tecnico de reparto, `tickets.reparto_id` como foto del reparto al registrar, y numeracion por reparto y ano ("COMG-015/2026"). El filtro va en las funciones SQL y lo verifica el proceso principal; mas adelante puede usarse Row Level Security. Se recomienda un servidor central.
- Hallazgo anotado: hoy los reportes toman el reparto del escalafon actual. Si una persona cambia de reparto, sus tickets anteriores pasan a contarse en el nuevo.
- Manual tecnico regenerado: Word estaba cerrado y sin cambios guardados. Son 19 paginas; las secciones 16 a 18 pasaron a 17 a 19 y ya dice "001 a 054".

### 2026-11-24 (PC de casa de Christopher) - Migracion 054: reparto del equipo nuevo en Altas

- Punto 2 del plan de escalabilidad. `054_reparto_del_equipo_nuevo`: `registrar_equipo` (la de la 041, con un cambio) acepta `reparto_id` opcional en p_datos y lo valida. Sin ese dato usa el de la persona, como antes. La directoria y la seccion siguen saliendo de la persona, porque es donde trabaja.
- Altas, formulario "Registrar un equipo nuevo": campo "Reparto del equipo" con buscador y ayuda ("Si la persona esta agregada, elija el reparto donde trabaja"). Sugerencia por defecto: el reparto de los otros equipos de la persona y, si no tiene, el de la persona. Se descarto sugerir el reparto del tecnico porque muchos tecnicos y el administrador no tienen cedula vinculada. El canal `equipos:registrar` valida que `reparto_id` sea un entero o vacio.
- Casa: respaldo `HelpDesk-antes-de-054_2026-11-24_0052.dump`, luego 054 y `usuario_app.sql`. Ensayo en una transaccion deshecha al final: con COMG elegido queda COMG con DIRACE; sin elegir, ETFA; con un reparto inexistente, error. Quedaron 0 restos. El primer ensayo estaba mal escrito: llamaba a la funcion dentro de un WHERE y se corto con el error esperado. Al no confirmarse nada se deshizo solo; se comprobo que seguian 317 equipos.
- test:db 133 de 133, test 127 de 127, tipos y lint sin errores. Documentos y orden de puesta al dia piden hasta la 054. App recompilada y reabierta.

### 2026-11-24 (PC de casa de Christopher) - Migracion 053: pase de reparto en el escalafon

- Objetivo pedido por Christopher: dejar el sistema listo para escalar a nivel Fuerza. Analisis: el inventario por reparto, el equipo independiente de la persona (052), el escalafon y el volumen ya estan listos. Faltaban tres cosas: (1) un pase de reparto dejaba la directoria y la seccion del reparto anterior; (2) registrar un equipo sin elegir reparto toma el de la persona; (3) TICs por reparto, con permisos por reparto. Se hace la 1 ahora, la 2 despues, y la 3 queda documentada como fase siguiente.
- `053_pase_de_reparto`: son `clasificar_escalafon` y `aplicar_escalafon` de la 021, con un cambio. Si el escalafon nuevo cambia el reparto de una persona, se vacian su directoria, su seccion y su subseccion, y cada dato quedan en `personal_historial`, con pc "ESCALAFON <carga>". La vista previa avisa antes de aplicar: "reparto de X a Y (se vacian su directoria y su seccion)". El equipo no cambia (052), y Altas vuelve a completar la directoria desde el equipo si es del mismo reparto nuevo.
- Casa: respaldo `HelpDesk-antes-de-053_2026-11-24_0046.dump`, luego 053 y `usuario_app.sql`. Ensayo dentro de una transaccion deshecha al final: un escalafon igual al actual con una persona pasada de ETFA a COMG. Resultado: 1 actualizado y 8.112 sin cambios, aviso en la vista previa, directoria y seccion vacias con su historial, PC sigue en COMG. Despues del rollback la base quedo igual.
- test:db 133 de 133, tipos y lint sin errores. La orden de puesta al dia, `INSTALACION.md` y el generador del manual tecnico ahora piden hasta la 053.

### 2026-11-24 (PC de casa de Christopher) - Migracion 052: el equipo y la persona por separado

- Hallazgo: 39 PCs de la matriz de la JECIB (Comando General) tenian el reparto del escalafon de su responsable (ETFA, EPAE, COAD y otros). La matriz original no tiene columna de reparto y todas sus ubicaciones son direcciones del Comando General. Ese reparto se escribio al preparar la plantilla. Ademas, `poner_custodio` copiaba en el equipo el reparto, la directoria y la seccion de la persona al asignarlo.
- Decision de Christopher, despues de comparar con la gestion de activos de TI (ITIL e ISO/IEC 19770) y con el reglamento de bienes de la Contraloria: equipo y persona independientes. El reparto del equipo es el inventario al que pertenece; su directoria y seccion son donde esta, y el responsable es el custodio. Lo que se relacione entre ellos solo sirve como ayuda o aviso; nunca se sobrescribe. Asi se puede escalar a nivel Fuerza: cada reparto carga su inventario y un agregado no mueve el PC de inventario.
- `052_ubicacion_independiente`: `poner_custodio` ya no cambia el reparto. Con una persona solo llena la directoria y la seccion vacias, y la seccion solo si es de la misma directoria. Con un nombre escrito a mano no toca la ubicacion. Con un lugar, como la bodega, sigue quitando la directoria y la seccion. Correccion de datos con condiciones estrictas: vino de la matriz, el reparto no es COMG e igual al de la persona, y sin cambios despues de la carga (un historial y un movimiento). Cada equipo queda con su nota en el historial. `ingresar_equipo` y `registrar_equipo` siguen usando el reparto de la persona solo cuando no se elige uno; es una sugerencia que se corrige en la ficha.
- Casa: respaldo `Documents\Respaldos-BasesDatos\PostgreSQL\HelpDesk-antes-de-052_2026-11-24_0032.dump`, luego 052 y `usuario_app.sql`. Corrigio 39 equipos: quedan 316 en COMG y 1 en ESMA, que no es de la matriz. TIC-00267 tiene su historial ETFA a COMG.
- Pantallas: la ficha del equipo muestra por separado "Reparto (inventario)", "Ubicacion" y "Custodio". En Altas, la tarjeta del equipo avisa en gris "La persona consta en ETFA; el equipo es del inventario de COMG" cuando no coinciden.
- Pruebas: `test:db` y `test` corrian tambien las copias viejas de `DESARROLADORES/pruebas` y `DESARROLADORES/historial`; ahora usan `--dir db` y `--dir src`. La prueba de la 007 lee las imagenes desde `DESARROLADORES/imagenes_fuente`. La lista de versiones suma la 051, que faltaba, y la 052. Resultado: test:db 133 de 133, test 127 de 127, tipos y lint sin errores.
- La orden de puesta al dia e `INSTALACION.md` ahora piden hasta la 052. El generador del manual tecnico ya dice 052, pero el .docx no se regenero porque estaba abierto en Word con datos completados a mano: hay que corregir esos dos datos en Word.

### 2026-11-24 (PC de casa de Christopher) - Altas completa la directoria y la seccion desde los equipos

- Pedido de Christopher: aprovechar el rastreo de PCs para que Altas no deje la directoria y la seccion en blanco. En la base de casa hay 289 personas vigentes con equipo y sin directoria. De ellas, 280 se pueden completar porque sus equipos coinciden; 7 tienen equipos sin directoria y 2 tienen equipos que no coinciden.
- Nuevo canal `rastreo:completar-persona`, para tecnico o administrador. En el proceso principal calcula la propuesta con `proponerUbicaciones`, la misma regla del rastreo: todos los equipos activos de la persona en el mismo reparto y la misma directoria, ninguno en reparacion. Guarda con `completar_ubicacion_personal` (051), que solo llena datos vacios, revisa las versiones de los equipos y anota el cambio en `personal_historial`. Sin migracion nueva.
- Altas lo llama al elegir a una persona sin directoria o sin seccion. Llena los campos y muestra "Directoria y seccion completadas desde su equipo TIC-...". Si falla o no aplica, sigue igual que antes. Una respuesta tardia de otra cedula no se aplica.
- Tipos y lint sin errores; app recompilada y reabierta en modo normal, sin el puerto de depuracion.
- Christopher lo probo y pidio dos ajustes. Primero, quitar el aviso verde: es solo una ayuda, el dato queda en la persona y no depende del equipo; si el PC cambia o se da de baja, la directoria se conserva. Segundo, mostrar en la tarjeta del equipo de Altas donde esta el PC. Se agrego "Ubicacion del equipo" (reparto, directoria, seccion o lugar), que cuenta en "Faltan N datos" si esta vacia.
- Despues pidio que se vea de donde es cualquier dispositivo. Se agrego `ubicacionDeEquipo` en `src/shared/inventario.ts` y se usa en las opciones de equipo de Altas (su equipo, otro equipo y "Entra a TICs"), en el aviso del codigo de otra persona, en la columna nueva "Ubicacion" de "Asignarle un equipo de la bodega" y en la lista de equipos del portal de usuario. Las pantallas de administracion ya la mostraban: Panel, detalle por grupo, Consulta de equipos y Rastreo. Tipos y lint sin errores; app recompilada y reabierta.

### 2026-11-23 (PC de casa de Christopher) - Manual tecnico con diagramas de la base

- Manual tecnico rehecho con el formato de la plantilla (17 paginas). Tiene borde de pagina, portada con logo, "Para" y "Preparado por", contenido y tabla de ilustraciones. Sus 18 secciones van de la introduccion a la solucion de problemas, pasando por especificaciones, estructura, conexion, modelo de datos, controladores, modelo, vistas, roles, instalacion y respaldos.
- Diagramas propios dibujados con Python y Pillow, porque en casa no hay Graphviz: arquitectura, estructura de la app, casos de uso y el modelo de la base en cuatro partes (tickets, personal, equipos y sistema). Salen del esquema real exportado con `esquema.sql` (38 tablas, 294 columnas y 34 relaciones), solo nombres y tipos, sin datos.
- Los ejemplos de codigo son reales y siguen el recorrido de reservar el numero del ticket: preload, ipcSeguro, datos/tickets.ts y la funcion SQL de la 034.
- Generador reorganizado en `DESARROLADORES/documentos/generador/`, con un `LEEME.md` que explica como regenerar cada documento.

### 2026-11-23 (PC de casa de Christopher) - Manual de usuario con el formato de la plantilla

- Manual de usuario rehecho con el formato de la plantilla: recuadro punteado, encabezado con el logo FAE y "Fuerza Aerea Ecuatoriana / Departamento de TICs", Times New Roman y secciones Introduccion, Implementacion, Pantalla principal, Ingreso, Modulos (Administrador, Tecnico y Usuario) y Salir. Son 19 paginas con 28 capturas reales.
- Las capturas se tomaron con `generador/lote.js` por el puerto local 9333. Las tablas, los valores y la leyenda "por tecnico" de los graficos se difuminan antes de cada foto. Se revisaron todas a mano y no queda ningun dato personal legible.
- Falta la captura del portal de usuario: necesita ingresar con una cuenta de Usuario. Por ahora va un recuadro "Insertar captura".

### 2026-11-23 (PC de casa de Christopher) - SRS con el formato IEEE 830 y capturas reales

- Christopher entrega tres plantillas en `D:\Descargas` (formato IEEE 830 y los manuales de usuario y tecnico de otro sistema). Se hace primero el SRS; los manuales van despues.
- SRS rehecho con la estructura de la plantilla: portada con lineas, ficha del documento, encabezado con "Pag. N", secciones 1.1 a 1.6, 2.1 a 2.5, interfaces 3.1.1 a 3.1.4, 27 RF y 14 RNF en fichas, y RNF agrupados como en la plantilla. Son 20 paginas. Faltan completar los apellidos de Rosa, el nombre del ingeniero, la carrera y los correos.
- Capturas reales de la app con el puerto de depuracion local 9333; el 9222 lo usa Chrome. Para tomarlas se cerro y reabrio la app, y Christopher volvio a ingresar. Son la pantalla de ingreso y la principal con el menu, sin datos personales. El generador es `generador/srs_ieee.js` y `cdp.js` toma las capturas.

### 2026-11-23 (PC de casa de Christopher) - SRS, Manual de usuario y Manual tecnico en Word

- Christopher pide para la entrega del 30 tres documentos en Word: SRS, Manual de usuario y Manual tecnico. Quedan en `DESARROLADORES/documentos/` (SRS 10 paginas, usuario 8, tecnico 7), escritos a partir del codigo y la base: menus por rol, 7 estados y sus transiciones, 38 tablas, parametros de `configuracion`, puertos y pasos reales de casa (`pg_hba`, firewall, activar la conexion automatica).
- Las capturas van como recuadros "Insertar captura" con su numero de figura. Deben tomarse con datos ficticios, nunca con el escalafon real. La portada tiene "[nombres completos de los autores]" para completar.
- El generador esta en `DESARROLADORES/documentos/generador/` (`node generar.js <carpeta>`, usa el paquete docx).

### 2026-11-23 (PC de casa de Christopher) - Orden de puesta al dia para Rosa y la oficina

- Commit `f80d2c8` con los 80 archivos del 19 al 23 de noviembre: conexion automatica, imagenes en la base, instalador y marca del servidor en Conexiones. Se sube con `DESARROLADORES/` porque el repositorio es privado y Rosa y la oficina necesitan la bitacora y las instrucciones. La copia limpia para TICs se genera aparte con `preparar_entrega.mjs`.
- Nuevo `DESARROLADORES/ACTUALIZAR_PC.md`. Pasos: guardar lo local en una rama de respaldo, dejar `main` igual a `origin/main` y borrar restos de las ubicaciones viejas, siempre confirmando con la persona de esa PC. Despues: `CLAUDE.md` de la raiz a `@DESARROLADORES/CLAUDE.md`, migraciones hasta la 051 y carga de imagenes. `AGENTS.md` lo pide al comenzar.
- `pruebas/CLAUDE.md` vuelve como aviso temporal, para que las PCs que todavia apuntan ahi reciban la orden. Borrarlo cuando todas las PCs esten al dia.
- Decision de Christopher: el ingreso automatico queda abierto a cualquier cuenta valida.
- Version 1.0.7 con el codigo de hoy, incluida la marca del servidor en Conexiones: `dist/helpdesk-ti-1.0.7-setup.exe`, 112768020 bytes, SHA256 `c1bb7bbe2eba0d86c1fbdc865d3038a915f7347d29dc2bb6dabceccdc2cf9d9b`. El paquete no trae config, respaldos, claves ni DESARROLADORES. Trae el certificado de casa: para la oficina hay que armarlo con el de alla. El 1.0.6 del 20 queda viejo. El .exe no va en git; se publica como Release privada de GitHub.
- Subidos los 3 commits a `main` y publicada la Release privada `v1.0.7` con el instalador.
- **Christopher confirma que la conexion automatica funciono entre las PCs de casa.** La prueba en la oficina queda para el 24 de noviembre: alla hace falta lo mismo que en casa (`pg_hba` con la red de la oficina, regla de firewall 5432, certificado de la oficina e instalador armado con el).

### 2026-11-23 (PC de casa de Christopher) - La entrega se adelanta al 30 de noviembre

- Christopher avisa que el proceso se redujo: la entrega es el lunes 30 de noviembre. Plan de 5 dias en `CRONOGRAMA.md`. Estimacion del avance: desarrollo cerca del 85 %, proyecto completo cerca del 75 %; lo que falta es la instalacion en la oficina, el piloto y la documentacion. Desde el jueves 26 solo correcciones.

### 2026-11-20 (PC de casa de Christopher) - PostgreSQL abierto a la red local para el ingreso automatico

- Revision: el servicio automatico ya estaba activo en el equipo principal (5443 TCP y 5444 UDP escuchando, regla de firewall de Electron en perfil Publico). Faltaban dos bloqueos para que una PC nueva termine de entrar: `pg_hba.conf` solo aceptaba 127.0.0.1 y ::1, y el firewall no tenia regla para 5432.
- Con autorizacion de Christopher: respaldo `pg_hba.conf.antes-red-2026-11-20_1940` en la carpeta de datos de PostgreSQL 18; se agrego una linea `hostssl` solo para la base HelpDesk, la cuenta `helpdesk_app` y la red 192.168.1.0/24 con scram-sha-256; recarga con `pg_reload_conf()` sin reiniciar. Regla de firewall nueva `HelpDesk PostgreSQL red local`: entrada TCP 5432 solo desde la subred local.
- Comprobado por la IP de red: con SSL llega a pedir la clave de `helpdesk_app`; sin SSL se rechaza. No se cambiaron claves, cuentas ni datos. Para deshacer: borrar esa linea y la regla.
- En la oficina hara falta lo mismo con su red; agregarlo a la preparacion del equipo principal. Falta probar el ingreso desde la otra PC.
- Conexiones del HelpDesk: si la PC tiene la base, el dato Servidor dice "Esta PC es el servidor" con sus direcciones de red privada, y su fila en la lista lleva la marca Servidor (otra PC administradora ve "Esta PC"). El diagnostico copiado tambien lo indica. Tipos y lint sin errores; app recompilada y reabierta, servicio automatico activo otra vez al iniciar. La laptop todavia no se habia conectado: no habia conexiones desde otra PC a 5432 ni 5443.

### 2026-11-20 - Captura de ingreso buscando el equipo principal

- La captura muestra InicioAutomatico sin servidor encontrado. Diagnostico local de lectura: PostgreSQL escucha en 5432, pero no hay receptor HTTPS en 5443 ni estado `inicio-servidor.json`; la funcion de descubrimiento sigue sin activar.
- La app de desarrollo continua abierta y su configuracion de raiz existe con TLS y clave protegida. No hay proceso de la app instalada en esta PC. Se consulto si la captura corresponde a esta computadora u otra antes de atribuirle un problema de perfil o instalar/copiar configuraciones.
- Christopher confirma que la captura corresponde a la otra PC cliente. Revision de certificados publicos del principal: autoridad valida, certificado vigente y firmado por la CA incluida en el instalador; archivo de clave del servidor disponible, sin mostrarlo. Falta que un administrador pulse `Activar en el equipo principal` dentro de Conexiones del HelpDesk; la funcion exige una sesion de administrador. El cliente reintenta automaticamente. No se verifico aun el trayecto entre PCs.
- No se activaron servicios, modificaron archivos de conexion, cambiaron cuentas, ejecutaron pruebas ni reconstruyeron instaladores para este diagnostico. La activacion prevista es desde Conexiones del HelpDesk, con administrador en el equipo principal. No prometer que el descubrimiento funciona hasta completarla y comprobarlo.

### 2026-11-20 - Acceso rechazado en la ventana que seguia abierta (casa)

- Capturas de Escalafon y Usuarios mostraban el error interno de PostgreSQL con caracteres danados. Registro local confirma codigo 28P01; Electron estaba abierto desde las 16:22 y la configuracion de conexion se actualizo despues, a las 16:52.
- Diagnostico de lectura con el perfil local correcto: la configuracion cifrada guardada permite conectar y ejecutar SELECT 1. No se cambiaron claves, cuentas, datos, migraciones, servicios ni Windows.
- La clave se relee al crear conexiones nuevas; solo se descifra otra vez si cambia el valor protegido y se conserva la misma base, usuario, puerto y autoridad. No se reintentan escrituras ni se sustituye un pool que este trabajando.
- Los errores de acceso y comunicacion se convierten en avisos claros antes de pasar a la pantalla. Se conserva el diagnostico tecnico en el registro. La pantalla tambien reconoce el mensaje antiguo mientras siga abierto un proceso anterior.
- Usuarios ya no presenta administradores/tecnicos como cero si la consulta fallo; la lista anterior de solicitantes se identifica como ultima consulta completada.
- Tipos, lint y compilacion correctos. Ventana anterior cerrada normalmente y app reabierta con la conexion vigente; registro de inicio nuevo sin errores ni rechazos de clave. No se automatizo el ingreso a cuentas ni se ejecutaron suites.
- Instalador 1.0.6 construido en `dist/helpdesk-ti-1.0.6-setup.exe`, 112767894 bytes, SHA256 `0037ba15c5a1cea952815222e072ce035779c84b2a54749be59190ce9d430c0f`. Inspeccion del ASAR: compilacion vigente, Windows x64, sin material privado ni fotos locales de documentos; no se ejecuto el instalador. Kit de 77 archivos en `dist/HelpDesk-1.0.6-Windows-x64-2026-11-21T00-12-10-592Z`. Copia fuente limpia de 301 archivos en `dist/entrega-fuente-2026-11-21T00-10-14-084Z`. El instalador anterior 1.0.5 no incluye esta correccion. Activacion del descubrimiento en el equipo principal y piloto entre PCs siguen pendientes.

### 2026-11-20 - Conexion automatica inspirada en LocalSend (PC de casa)

- Pedido explicito: abrir un EXE sin menu de conexion, descubrir el servidor como LocalSend. Revisado protocolo publico https://github.com/localsend/protocol; implementacion propia, sin depender de LocalSend ni copiar su codigo.
- `inicioCliente/inicioServidor/inicioComun` y tipos compartidos: anuncio UDP5444 grupo239.192.77.77 con nonce y sin cuentas/claves; verificacion HTTPS5443 con CA del instalador y alternativa local limitada si no llega multicast. No elige entre identidades ambiguas, no acepta CA de anuncios ni escanea Internet.
- Ingreso inicial verifica cuentas existentes por funcionesSQL; valida identidadPG y guarda credencial limitada cifrada con DPAPI solo en el proceso principal. Pantalla recibe solo Sesion. No se incluye passwordPG en EXE ni perfilpublico; se conserva arquitectura posterior de cliente->PG5432, no es una API completa ni cambia permisosSQL. El servicio remoto no sustituye la sesion del admin en servidor.
- Se conserva asistente solo con `--preparar-servidor`; kit agrega acceso de preparacion para TICs. La primera pantalla normal es busqueda e ingreso habitual. Tecnicos eligen nombre y necesitan clave ya establecida; cuentas temporales de usuarios/admin mantienen cambio obligatorio. Se evita consultar imagen de titulo antes de contar con conexion.
- Administrador activa/desactiva desde Conexiones. No se activo en esta PC; requiere BD local/cuenta limitada/TLS privado existente y HelpDesk abierto. No se registran servicios ni abren reglas de Windows. Persistencia de opcion en userData/inicio-servidor.json cuando el admin actue.
- Se separa inicio del sistema para permitir preparar pool/sesion una sola vez antes de canales/tareas; perfiles existentes conservan entrada normal. `recargarConexionInicial` no se usa en clientes ya activos. Sin migraciones ni cambios de cuentas/datos reales.
- Generador de perfilpublico incluye solo CA, rechaza clavesprivadas y conserva perfil ya elegido al compilar. Generado resources/conexion-publica.json con CA de casa; oficina necesita generar perfil con su CA y reconstruir el EXE. Guia INSTALACION.md explica preparacion, puertos, arquitectura y limites.
- Version local1.0.5; tipos/lint0/compilacion final satisfactorios. Instalador112767423bytes `dist/helpdesk-ti-1.0.5-setup.exe` SHA256 `530237ab3e8c7149f7f8930b0ec6f72b2d5eab1fa165bbb0126f5fe9b75f501f`. Inspeccion ASAR22299entradas confirma main vigente/perfil exclusivamenteCApublica/sin privados, no Authenticodefirmado ni ejecutado. Kit77archivos `dist/HelpDesk-1.0.5-Windows-x64-2026-11-20T23-05-50-988Z`; fuente limpia300archivos `dist/entrega-fuente-2026-11-20T23-05-51-791Z`. AccesoPS revisado sintacticamente sin ejecutarlo.
- Se pregunto si ejecutar servidor+dosclientes ficticios en entorno aislado porque instrucciones prohiben pruebas no pedidas; sin respuesta, no se ejecutaron pruebas. No afirmar validacion funcional ni entregar como piloto de oficina aprobado. No se activo el servicio real, modifico Windows/base ni hubo commit/push.

### 2026-11-20 - Busqueda omitia la propia PC y certificado en preparacion (casa)

- Christopher envia captura No se encontro la PC servidor al preparar como Equipo de trabajo. Consulta de solo lectura: PostgreSQL18 activo, puerto5432 escuchando IPv4/IPv6 y pg_isready127.0.0.1 acepta conexiones. Config local indica127.0.0.1 y TLS con CA existente; ninguna clave se muestra ni se cambia.
- Codigo de busqueda excluia las direcciones propias y no incluia loopback. Ahora incorpora127.0.0.1 y mantiene identidad, limites y rechazo de candidatos ambiguos. No exige elegir Equipo principal para encontrar una base local.
- Preparacion inicial omitia TLS aunque ya existiera CA de confianza. Ahora reutiliza CA indicada en config o servidor-ca.crt junto a ella al buscar/comprobar/guardar. No obtiene certificados de la red ni desactiva validacion.
- Version1.0.4, tipos/lint0/compilacion satisfactorios. No suites ni pruebas de regresion solicitadas. Diagnostico de estado via depuracion local no disponible (puerto9222 cerrado); no se simularon clics, no se cerro la app ni se confirmo aun la pantalla de conexion reparada en ejecucion. No modificar sistema, base ni configuracion real para este arreglo.
- Instalador1.0.4 generado e inspeccionado: `dist/helpdesk-ti-1.0.4-setup.exe`,112761500bytes, ASAR coincide con main vigente, sin material privado ni imagenes de documentos locales. Kit75archivos `dist/HelpDesk-1.0.4-Windows-x64-2026-11-20T22-25-26-658Z`; fuente limpia291archivos `dist/entrega-fuente-2026-11-20T22-24-29-501Z`. No se ejecuto el instalador ni hubo publicacion.
- Copiada solo la CA publica existente a `%APPDATA%/helpdesk-ti/servidor-ca.crt`, archivo nuevo con SHA verificado, para preparar el mismo usuario de Windows sin copiar contrasenas ni config privada. No se importo en almacenes de Windows ni se modificaron sus ajustes. La ventana existente se conserva; ingreso pendiente de confirmar al reabrir version nueva.
- El requisito de provision central sin configuracion en PC nueva sigue pendiente; esta correccion no lo completa.

### 2026-11-20 - Uso sencillo y recuperacion de conexion (PC de casa)

- Christopher aclara que el personal no tiene conocimientos tecnicos y pide EXE de abrir y usar, incluida conexion automatica. El instalador ya no pregunta tipo de PC; login abre en Usuario y solo consulta tecnicos al elegir ese rol. Guia corta separada de INSTALACION.md para TICs.
- Reconexion comprueba tablas e identidad existente de servidor, recuerda identidad en config local, conserva TLS al buscar, rechaza candidatos ambiguos y limita busqueda a red privada (512 direcciones,16 puertos a la vez,30s de presupuesto). Tres caidas de comunicacion disparan recorridos con pausas2/4/8/10min; revision aproximada10-12s sin superponerse. TCP keepalive activado por defecto.
- Registros distinguen acceso, certificado, base incorrecta/incompleta, servidor ocupado y comunicacion; no diagnostican firewall frente a servidor apagado solo por un timeout. Personal ve aviso sencillo de recuperacion, sin comandos ni datos tecnicos. No se cambian red, firewall, servicios ni base real.
- Limite explicito: la preparacion inicial aun requiere TICs en cada perfil Windows. Falta aprovisionamiento central para cumplir el pedido de EXE recien copiado a una PC nueva sin ese paso. No se incrustan credenciales en el instalador; no afirmar requisito completado. Windows Server de oficina aun pendiente de acceso/preparacion y piloto.
- Version local1.0.3; tipos, lint sin advertencias y compilacion satisfactorios. Instalador generado e inspeccionado sin datos privados; ASAR coincide byte a byte con la compilacion vigente, plataforma Windowsx64, Authenticode NotSigned. No se ejecutan suites ni instaladores, ni hay commit/push.
- Instalador `dist/helpdesk-ti-1.0.3-setup.exe` SHA256 `fa5014a1efdaea31b2653c4e654ab9352d74c48fffbfe516be4f50c31eed155d`. Kit75archivos `dist/HelpDesk-1.0.3-Windows-x64-2026-11-20T22-12-00-375Z.zip`120876631bytes SHA256 `15e80164cee8ad297849703666b683a8cdf75dbc7aa03e397e963e3f93937c73`; ZIP inspeccionado sin secretos/respaldos. Guia corta en CLIENTES, guia tecnica en SERVIDOR, inicio simple en raiz. Fuente limpia291archivos en `dist/entrega-fuente-2026-11-20T22-09-37-620Z`. Preguntado si el servidor de oficina esta disponible para preparar conexion inicial; sin respuesta aun.

### 2026-11-20 - Cambio autorizado de clave de conexion local (PC de casa)

- Christopher solicito cambiar la clave de PostgreSQL del usuario limitado `helpdesk_app`. Se actualizo el rol del servidor local y la configuracion cifrada de esta PC. La clave no se registra en esta bitacora, codigo, memoria o kit de instalacion.
- Se comprobaron dos conexiones nuevas: con la clave indicada y leyendo su version cifrada del archivo local. Usuario/base correctos y quince imagenes accesibles. No se cambiaron las claves de las cuentas de HelpDesk ni la cuenta administrativa de PostgreSQL.
- La instancia de HelpDesk que ya estaba abierta puede conservar la conexion anterior en memoria. Cerrar y volver a abrir al terminar cualquier formulario pendiente; no se forzo el cierre para evitar perder trabajo. Este cambio corresponde a la base de casa, no al servidor de la oficina.

### 2026-11-20 - Instalador Windows y arquitectura de instalacion (PC de casa)

- Christopher pidio generar el instalador y explicar como llevarlo e instalarlo en el servidor y las PCs. Se preparo version `1.0.2`, con cambio de version en package.json/lock, sin tag ni commit automaticos.
- NSIS asistido en espanol, Windows x64, instalacion para todos los usuarios y actualizacion sin publicacion externa (`--publish never`). Se quito la URL de ejemplo de actualizaciones; el mecanismo de la app sigue siendo la distribucion firmada desde PostgreSQL. No se publico una version en la base ni en GitHub.
- La opcion de instalacion ahora dice PC cliente (usuarios y tecnicos). El rol interno `tecnico` del tipo de PC se conserva para compatibilidad, separado de los roles de las cuentas. PC servidor aclara que PostgreSQL debe estar preparado y que el asistente no crea ni restaura la base.
- `npm run build:win` termino correctamente. Artefacto `dist/helpdesk-ti-1.0.2-setup.exe`, 112760634 bytes, SHA256 `04d6402f6cf6d9bbe782e8a7dd2eef131a55b58440a4aefa85a4e0a07fa7c196`. Inspeccion de app.asar: version 1.0.2, ejecutable de la app x64, 22298 entradas, sin configuracion privada, respaldos, material interno ni fotos locales de documentos. Firma Authenticode no configurada (NotSigned); esto es distinto de la firma interna Ed25519 de actualizaciones.
- `scripts/preparar_paquete_instalacion.mjs` y `npm run entrega:instalacion` preparan un kit nuevo por fecha, con lista de archivos, manifiesto y huellas. Solo incluye instalador, guia, ejemplo de configuracion y herramientas SQL/PowerShell de provision. Kit 73 archivos en `dist/HelpDesk-1.0.2-Windows-x64-2026-11-20T21-32-08-600Z`.
- ZIP del kit: mismo nombre con `.zip`, 120871374 bytes, SHA256 `3245b85c3482d5b7274fd6b9a49c7673700dcec52c5e9103f5232c51182c43a2`. Respaldos reales, claves, certificados privados y material de desarrolladores se transportan aparte bajo custodia de TICs.
- `INSTALACION.md` explica servidor central PostgreSQL y clientes, misma app para los tres roles, preparacion de la base vigente de oficina, migraciones pendientes hasta 051 y carga de imagenes antes del cliente nuevo. No reemplazar la base vigente con una copia de casa. Incluye perfiles Windows separados para configuracion, respaldos, mantenimiento, limites de concurrencia y piloto.
- Limites documentados: el asistente inicial no importa certificados TLS (TICs debe preparar configuracion/CA si el servidor exige TLS), tareas de automatico.ts dependen de alguna app abierta y no son servicio Windows; respaldo programado requiere revisar la cuenta y condiciones reales. Cantidad de cuentas no equivale a clientes concurrentes. No se probo carga masiva ni el Windows Server de destino; se solicito su version y arquitectura.
- Tipos, compilacion y lint con cero advertencias satisfactorios. Se inspecciono el paquete sin ejecutar el instalador ni modificar servicios, firewall, registro, tareas de Windows o datos. No se ejecutaron pruebas funcionales nuevas para esta construccion. Codigo y cambios anteriores siguen locales sin push nuevo.

### 2026-11-20 - Imagenes cargadas y verificadas en PostgreSQL (PC de casa)

- Christopher autorizo el respaldo, ensayo sobre copia y carga de las 15 imagenes. Se genero `D:\Respaldos_HelpDesk\imagenes_2026-11-20\HelpDesk_antes_imagenes_1795208600638.backup`, SHA256 `16eaf5d6b574ba285509721e147595790bbf3e19e1e66daff347b3f217a83643`, se verifico su indice y se restauro en `HelpDesk_copia_imagenes_1795208601768`. La copia coincidio con la base original antes de ensayar.
- La carga real de `cargar_imagenes.mjs --cargar` se ensaya primero en esa copia. Las 15 claves, tipos, tamanos y SHA256 coinciden; `helpdesk_app` puede leer y no puede insertar, actualizar ni borrar imagenes. La comparacion de las otras 37 tablas y sus secuencias confirma que no cambiaron.
- Se ejercitaron funciones reales de lectura y armado de documentos contra la copia con el rol de la app: quince imagenes decodificadas, cache sin consultas repetidas, rechazo de imagen ausente y huella alterada, permiso de lectura en roles correspondientes y cero solicitudes externas. Muestras con datos ficticios: orden normal y larga de una hoja A4, dos ordenes de dos hojas, acta e informe de una hoja. Logos y marca de agua revisados visualmente.
- Tras el ensayo se cargo el mismo lote en `HelpDesk` local y se repitio la verificacion de las quince imagenes, permisos y conservacion de las otras tablas/secuencias. No se aplicaron migraciones de esquema ni se modificaron cuentas, tickets, equipos o personal.
- Respaldo posterior con las imagenes: `D:\Respaldos_HelpDesk\imagenes_2026-11-20\HelpDesk_con_imagenes_1795208832708.backup` (4336720 bytes), SHA256 `8290d3f80a952d70e836abab36053cb18cf50b70f655613e21ef9143309e2bc6`. Indice verificado. Evidencias, PDF ficticios y resultados en la misma carpeta privada; no se publican con el codigo.
- Se comprobo el modo de revision sin conexion con SQL en LF y CRLF, para admitir las copias de Git en otras PCs Windows. Tipos, lint con cero advertencias y compilacion satisfactorios. No se ejecuto la suite completa: las comprobaciones fueron especificas de imagenes y documentos.
- Esta entrada reemplaza el estado de activacion pendiente anterior. El codigo y el traslado del diagrama siguen locales, sin commit ni push nuevos. Falta desplegar la version y la base actualizada en la oficina y comprobar esa PC; no se afirma que ese despliegue ya este hecho.

### 2026-11-20 - Preparacion de imagenes institucionales en la base (PC de casa)

- Christopher aclaro que el pasante anterior les indica guardar las imagenes en la base y pidio cumplirlo. Esto reemplaza la recomendacion de mantener logos de documentos en el instalador; no confirma un fallo del HelpDesk en otra PC.
- Se reutiliza la tabla `imagenes` de la 007 y sus permisos existentes: no hay cambio de esquema. Se prepararon 15 claves (4 existentes y 11 nuevas), 3791196 bytes en total, con tamanos y SHA256 en `db/imagenes/imagenes.json`; SQL de carga en `imagenes.sql`. Las claves del lote se insertan o actualizan; las otras imagenes se conservan.
- Hojas de trabajo y actas, sellos de reportes, logo del informe, ilustraciones de sus piezas y sellos de menu/portal se leen por canales permitidos desde PostgreSQL. Claves de IPC cerradas, validacion de huellas y cache corta de un minuto. El logo del informe se obtiene antes de apartar su numero para no gastarlo si falta la imagen.
- Se conservaron 20 archivos originales, incluidos duplicados y versiones anteriores, en `DESARROLADORES/imagenes_fuente/`, con verificacion SHA256 al mover. El icono de arranque de Windows queda en `resources/icon.png`; no se usa como logo local en los documentos. `preparar_imagenes.mjs` regenera SQL y manifiesto; la carga no depende de DESARROLADORES ni de fotos sueltas.
- `node db/imagenes/cargar_imagenes.mjs --revisar` verifica el lote sin conexion ni lectura de credenciales. La opcion `--cargar` usa una transaccion y verifica las 15 claves, tipos, tamanos y huellas antes de confirmar; requiere autorizacion y respaldo. No se ejecuto esa opcion.
- TypeScript, lint con cero advertencias y compilacion de produccion satisfactorios. Se genero una nueva copia fuente de 287 archivos sin fotos de documentos, sin diagrama y sin material interno. No se ejecutaron pruebas ni se conecto a la base en esta preparacion; funcionamiento con datos cargados pendiente de ensayo autorizado.
- Activacion real y publicacion pendientes. No reiniciar ni distribuir esta version del cliente hasta cargar el lote. No se borro ningun original ni se cambiaron tickets, equipos, personas o cuentas.

### 2026-11-20 - Revision inicial de logos en otra PC (PC de casa)

- Christopher informa que otra persona no veia las imagenes y cree que por eso le pidieron guardarlas en la base. Falta precisar la pantalla o PDF afectado y si usaba instalador o proyecto copiado; se solicito esa informacion. No se pudo reproducir el fallo de esa PC desde casa.
- Revision estatica: los logos de hoja y marca de agua se leen desde recursos versionados mediante `logos.ts`; el informe tecnico tambien tiene recursos locales. El empaquetado incluye `resources/**`. Otros sellos de reportes se consultan en la tabla `imagenes` existente. Que un PNG aparezca en VS Code no demuestra un error de distribucion.
- No se cambiaron cargas de imagenes, datos ni migraciones y no se ejecutaron pruebas. Pendiente evidencia del fallo antes de elegir una correccion o cambiar el almacenamiento.

### 2026-11-20 - Modelo de base fuera de la entrega (PC de casa)

- Christopher aclaro que el diagrama de Draw.io tambien pertenece al material interno. Se movio `db/modelo_base.drawio` a `DESARROLADORES/modelos/modelo_base.drawio`, conservando su contenido y verificando SHA256 antes y despues. Las referencias anteriores describen su ruta historica.
- Se excluyeron los archivos `.drawio` y sus variantes exportadas del generador de entrega fuente. Se genero una copia nueva sin el diagrama; las copias anteriores en `dist` son historicas.
- Sin cambios de codigo operativo ni datos. No se ejecutaron pruebas ni se publico este ajuste en GitHub.

### 2026-11-20 - Organizacion del proyecto y preparacion de subida (PC de casa)

- A pedido de Christopher, se reunieron bitacora, cronograma, instrucciones, auditorias, planes, prototipos, evidencias y configuracion del editor en `DESARROLADORES/`. No se borro ese material. Las rutas antiguas de este historial describen su ubicacion en ese momento; ahora sus archivos estan dentro de `DESARROLADORES/`.
- Se adaptaron las rutas de los scripts internos y se creo un workspace del editor. ESLint, formato e instalador excluyen la carpeta interna. Las herramientas operativas, migraciones y pruebas de mantenimiento siguen con el codigo.
- Se normalizaron 2133 comentarios de 205 archivos para escribirlos sin tildes. Los comentarios de TypeScript/JavaScript se verificaron comparando el codigo emitido sin comentarios antes y despues; no se cambiaron los textos visibles por esta limpieza. Los originales y el registro detallado se conservan localmente en `DESARROLADORES/historial/`.
- README de uso y generador de copia fuente por lista permitida: no incluye `.git`, dependencias, salidas anteriores, configuracion privada, certificados locales, respaldos ni evidencias internas. La carpeta interna puede retirarse sin ser dependencia del programa.
- TypeScript, compilacion de produccion y lint con cero advertencias satisfactorios; formato ajustado antes de subir. Gitleaks sobre los cambios preparados no encontro secretos. No se ejecutaron suites de pruebas para esta organizacion. No se aplicaron migraciones ni cambiaron datos reales.
- Christopher autorizo subir los avances acumulados a GitHub. Se revisa el contenido preparado y se buscan secretos antes del commit; respaldos, capturas y archivos historicos locales quedan excluidos de la subida.


### 2026-11-20 — PC de casa — Detalle visible al pulsar estadísticas del parque

- Christopher indicó que al pulsar grupos (CPU, RAM, SSD, etc.) no veía ningún despliegue. El flujo anterior filtraba la tabla inferior sin abrir una vista junto al resumen, por lo que el resultado quedaba fuera de la pantalla.
- Agregado DetalleComponente: el clic abre inmediatamente un diálogo con título del grupo, cantidad, carga/errores visibles, CPU/RAM/disco/sistema originales, responsable y ubicación, paginación de 50, Actualizar y Ver ficha. El administrador descarga el grupo completo en Excel desde ese diálogo. La tabla principal conserva su consulta al cerrar.
- Reutiliza la consulta paginada y sus controles de permisos; sin migraciones ni cambios en datos. Lint dirigido, TypeScript y build correctos; apertura desde un clic real del componente y diseño revisados con datos ficticios en ventana separada sin interfaz visible. Evidencia `pruebas/hoja-trabajo-2026-11-20/vista-detalle-parque.png`. No se añadieron ni ejecutaron suites de pruebas.


### 2026-11-20 — PC de casa — Componentes del parque y paginación desde la base

- A pedido de Christopher, agregado ResumenParque en Panel de equipos: seis resúmenes con cantidades, porcentajes y barras ligeras, panel plegable y cinco grupos por página. Cada grupo filtra la tabla y la descarga Excel. Filas expandibles muestran CPU, RAM, almacenamiento, sistema y ubicación originales.
- Clasificación central en `shared/parqueInformatico.ts`. Identifica familias Core i3/i5/i7/i9, Core Ultra, Ryzen y otras; generaciones Intel clásicas estimadas desde texto/modelo, sin certificar existencia del modelo. Contradicciones explícitas se marcan para revisión; AMD no se convierte a generaciones Intel. Capacidades reportadas no se redondean a capacidades comerciales; disco sin tipo/capacidad y datos desconocidos conservan categorías propias.
- Nuevo canal `panel-equipos:pagina`, restringido a personal autorizado, con filtros/página validados y sesión comprobada al devolver. Lectura consistente mediante cursor de solo lectura, lotes de 500 registros, conserva 50 fichas de la página y conteos completos. Página fuera de rango ajustada al final; respuestas antiguas no reemplazan una consulta más reciente. Límites de tiempo dan un mensaje explícito en vez de devolver estadísticas incompletas.
- Quitado el límite de 3.000 de `equiposDelPanel` para los consumidores que necesitan el inventario completo. El panel principal usa el nuevo acceso paginado. Excel respeta grupo, búsqueda y situación y exporta todo lo seleccionado, no solo las 50 filas visibles. La exportación completa aún usa memoria proporcional al archivo, y otras pantallas que requieren todos los equipos conservan su carga completa.
- Lecturas con helpdesk_app sobre inventario actual: 316 equipos sin baja; 119 Core i3, 77 Core i5 y 59 Core i7 según texto registrado. Las seis distribuciones suman 316; páginas 1 y 2 con 50 filas, última con 16. Grupo Core i5: 77 coincidencias, página de 50 y conjunto para Excel de 77. Sin cambios en datos ni migración.
- Lint dirigido, TypeScript y compilación correctos. Vista con datos ficticios en `pruebas/hoja-trabajo-2026-11-20/vista-parque.png`. No se añadieron suites ni se hicieron ensayos de carga masiva para este cambio; se verificó por consultas de solo lectura con el inventario actual. Persiste advertencia previa del tamaño del paquete principal.


### 2026-11-20 — PC de casa — Activación autorizada de rastreo y reemplazos

- Christopher autorizó expresamente el respaldo, el ensayo en copia y la activación real. Respaldo `D:\Respaldos_HelpDesk\rastreo_2026-11-20\HelpDesk_antes_051_1795197473205.backup`, SHA256 `87f9be7f7c55a1ccd71ca7aa31d837be0ceca778eafaa4d04fbdd84b241b6073`; listado y restauración verificados. Copia conservada: `HelpDesk_copia_051_1795197474236`. Las huellas de los datos restaurados coincidieron con el original antes del ensayo.
- Pasaron 38 comprobaciones con datos ficticios en la copia: ubicaciones coincidentes y contradictorias, historial, conservación de teléfono vacío, selección y personas desmarcadas, reemplazo con dos movimientos y actas, ubicación de entrega y bodega, versiones con microsegundos, equipos ocupados/en reparación/de baja, personal no vigente, permisos de usuario/técnico/admin, y reversión completa ante error o cambio de sesión. Los datos ficticios fueron retirados solo de la copia. Los primeros intentos requirieron ajustes del montaje del ensayo (orden de versiones, transacciones rechazadas, condiciones del historial, fecha de no vigencia y nombres ficticios únicos); no se alteró la base real durante esos intentos.
- Aplicadas `051_rastreo_y_reemplazo.sql` y las concesiones de `usuario_app.sql` en transacción. Huellas de equipos, personal, tickets, historiales, movimientos y cuentas iguales antes/después; conservados 317 equipos, 12 tickets y 8.113 personas. Comprobados permisos de helpdesk_app antes de confirmar y funciones accesibles después; 706 cuentas existentes conservadas.
- Lectura posterior confirma 275 propuestas consistentes pendientes de revisión. La aplicación permanece abierta; Actualizar rastreo vuelve a consultar la disponibilidad. No se completaron ubicaciones ni se registraron reemplazos en la base real. Esto reemplaza el pendiente de activación de la entrada anterior; resta la revisión de TICs y el piloto entre PCs de oficina.


### 2026-11-20 — PC de casa — Rastreo de equipos y personal preparado

- Nuevo botón Rastreo y cambio de PC en Panel de equipos: consulta por código, cédula, persona, IP y ubicación; filtros por reparto, directoría y sección. Compara ubicación del equipo con la del personal, permite abrir ficha y movimientos. Ubicación registrada, pendiente de confirmación física por TICs.
- Consulta de solo lectura: 317 equipos, 311 vinculados por cédula a 290 personas, cinco custodias escritas a mano y uno en bodega. Reglas conservadoras del componente real: 275 propuestas consistentes para completar datos vacíos; ocho personas con equipos sin directoría, cinco con secciones distintas o incompletas y dos con directorías distintas. No se asignan responsables por semejanza de nombres.
- Preparada selección revisada de ubicaciones, exclusiva de administrador. Conserva reparto y datos existentes; revalida todos los equipos activos y su versión exacta. No depende de validación de teléfono para completar ubicación. Historial del personal por cada dato completado.
- Preparado reemplazo de PC transaccional: anterior a bodega, nuevo disponible para la misma persona, ubicación de entrega confirmada, dos movimientos y actas. Rechaza equipos de baja, en reparación o aún asignados a otra persona; bloqueos ordenados y comprobación de versiones evitan entregas parciales o con datos desactualizados.
- Migración `051_rastreo_y_reemplazo.sql` y permisos preparados, **NO aplicados**. También evita heredar la oficina del custodio anterior cuando cambia a alguien sin ubicación registrada. **Base real sigue 050; no se actualizaron personas ni custodias.** Falta autorización para respaldo verificado, ensayo de funciones sobre copia y activación real. Después, TICs revisa y confirma las personas a completar desde el panel.
- TypeScript, lint dirigido y compilación correctos; vistas con datos ficticios en `pruebas/hoja-trabajo-2026-11-20/vista-rastreo.png` y `vista-reemplazo.png`. No se añadieron ni ejecutaron pruebas de la migración sin autorización. Persiste aviso previo de tamaño del paquete principal.


### 2026-11-20 — PC de casa — Control de usuarios por reparto y directoría

- Usuarios solicitantes permite filtrar por reparto, directoría (incluye sin asignar), nombre o cédula y estado; búsqueda sin distinguir tildes, contador y paginación de 15 cuentas. Directorías disponibles según reparto seleccionado.
- Tabla con reparto y directoría del escalafón; distingue cuentas desactivadas, bloqueo por intentos, clave temporal y personal no vigente. Resumen del grupo antes del filtro de estado. Conserva acciones individuales y evita restablecer cuentas de personal no vigente.
- Consulta ampliada de solo lectura con permisos de administrador y comprobación de sesión al finalizar. No requiere migración ni modifica cuentas o claves. Lectura local con helpdesk_app: 705 cuentas, un reparto, 704 sin directoría.
- TypeScript, lint dirigido y compilación correctos; aviso previo de tamaño del paquete principal persiste. Vista con datos ficticios en `pruebas/hoja-trabajo-2026-11-20/vista-cuentas.png`. No se ejecutaron suites de pruebas para este cambio visual.


### 2026-11-20 - Progreso de habilitación siempre visible

- El usuario reportó que la barra se perdía al desplazar el diálogo. Se movieron barra, porcentaje, contador y texto de estado al pie fijo, junto al control de detención; el resultado final también queda en el pie fijo. El cuerpo reduce su alto disponible durante el proceso para mantener los controles dentro de la pantalla.
- Al pulsar detener, se muestra Finalizando el lote actual y se deshabilita el botón para evitar solicitudes repetidas. La ejecución por lotes y la conservación de cuentas no cambian.
- Vista del componente real con datos ficticios capturada al principio y al final del desplazamiento: el pie mantiene su posición y muestra 175 de 705 y 25 por ciento. Evidencias en pruebas/hoja-trabajo-2026-11-20/vista-progreso-arriba.png y vista-progreso-abajo.png. TypeScript, lint dirigido y compilación pasan. Sin añadir ni ejecutar pruebas automatizadas.
- Consulta posterior de solo lectura confirma que las 705 personas vigentes de COMG ya tienen cuenta, creadas por el usuario desde el panel. No se reinició HelpDesk durante esa habilitación; la actualización de interfaz se carga al reabrir tras completarse.

### 2026-11-20 - Consulta de Comando General por reparto

- Christopher reportó cero personas al elegir la directoría COMGRAL. Diagnóstico con SELECT de solo lectura: COMGRAL tiene cero personas; el reparto COMG tiene 705 vigentes, 704 sin directoría y una asignada a DIRACE. De las 8113 personas vigentes, 8112 no tienen directoría. No se cambió la clasificación de nadie.
- Se incorpora Por reparto como opción predeterminada en habilitación y se muestra COMG - Comando General. Se conservan Por directoría, Individual y Todo el personal vigente. Una directoría vacía muestra un aviso claro para buscar por reparto o por persona.
- Consulta del handler real actualizado bajo helpdesk_app, en transacción de solo lectura: COMGRAL por directoría devuelve 0 y COMG por reparto devuelve 705, con cero cuentas existentes. Script local `pruebas/hoja-trabajo-2026-11-20/diagnostico-comgral.cjs`; solo se imprimen conteos, sin nombres ni cédulas.
- Lint dirigido y comprobación de tipos/compilación de la corrección. No se añadieron ni ejecutaron pruebas automatizadas para este cambio; la verificación funcional se limita a la consulta de diagnóstico de solo lectura. No requiere migración, habilitación de cuentas ni modificaciones del escalafón.

### 2026-11-20 - Habilitación por grupos activada con ensayo del código real

- Christopher autorizó respaldo, ensayo en copia y aplicación de la 050. Aplicada junto con usuario_app.sql en transacción; base real conserva 317 equipos, 11 tickets y 8113 personas. Se comparó además la huella del contenido de las cuentas antes/después de migrar: sin cambios. Hay cero cuentas reales habilitadas.
- Respaldo listado y restaurado: `D:\Respaldos_HelpDesk\grupos_2026-11-20\HelpDesk_antes_050_1795193016321.backup`. SHA256 `6ecb63b1e43a89e9b7c868c40470d46e277f987b101d1322f59703f3787a6ad9`. Copia conservada: `HelpDesk_copia_050_1795193017202`.
- Ensayo de los handlers reales de habilitacionSolicitantes.ts contra PostgreSQL de la copia y con rol helpdesk_app; se sustituye únicamente el transporte y la sesión de escritorio. Pasan filtros por directoría, individual, todos y sin directoría; exclusión de personas desmarcadas; rechazo de cuentas existentes en la selección; límite de 25; selección ligada a la sesión; reintentos sin restablecer; omisión de personas que dejaron de estar vigentes; y rechazo de roles usuario/técnico/sin sesión.
- Se simuló otra PC creando una cuenta entre consultar y confirmar; conservó su clave personal y estado desactivado. Se compararon íntegramente las filas de cuentas de ensayo activas/desactivadas antes y después. Alta nueva acepta la cédula como clave temporal.
- Datos ficticios eliminados solo en la copia, por identificadores exactos al terminar. Los nombres de directoría de las muestras se adaptaron al dominio existente (solo letras y máximo 10 caracteres); los intentos previos no modificaron la base real. Se conservan respaldos y copias de preparación.
- La aplicación real solo recibió la migración y los permisos; comprobado que helpdesk_app puede ejecutar la nueva función. No se ejecutó una habilitación masiva sobre personas reales. Scripts y evidencias en pruebas/hoja-trabajo-2026-11-20/activar-grupos.cjs, comprobar-grupos.cjs y D:\Respaldos_HelpDesk\grupos_2026-11-20.

### 2026-11-20 - Habilitación de solicitantes por directoría individual o todos

- Christopher aprobó ofrecer los tres alcances, mostrar una lista antes de confirmar y permitir desmarcar personas. Se conserva el término Directoría del escalafón.
- Nuevo componente HabilitarSolicitantes, integrado en Usuarios y claves / Usuarios solicitantes: personas vigentes, filtro por nombre/cédula/reparto/directoría, paginación y cuentas existentes visibles pero no seleccionables. Se incluye Sin directoría asignada.
- La selección se revisa en el proceso principal y se vincula a la sesión del administrador mediante un identificador temporal. La ejecución acepta solo las cédulas de esa selección en lotes de hasta 25, con progreso y detención al finalizar el lote actual. Si se detiene o falla, las altas ya confirmadas se conservan y se informa el resultado parcial; se consulta de nuevo antes de reintentar.
- La función nueva crea con cédula cifrada como clave temporal únicamente si no existe cuenta; ON CONFLICT DO NOTHING conserva clave, estado activo/desactivado y demás datos de las cuentas existentes, incluso ante altas desde otra PC. Restablecer una clave sigue siendo una acción separada y confirmada.
- Migración 050 y sus permisos preparados. No aplicada a la base real, que continúa en 049; no se crearon cuentas. Pendiente autorización específica según las instrucciones del usuario para respaldo, ensayo en copia y activación.
- TypeScript, compilación de producción y lint dirigido pasan. Vista del componente real revisada con datos ficticios, ajustada al alto de pantalla para mantener visible el pie del diálogo. Sin ejecutar pruebas funcionales ni de base de datos en este cambio. Muestra en pruebas/hoja-trabajo-2026-11-20/vista-habilitacion.png.

### 2026-11-20 - Acceso de usuarios activado con respaldo y ensayo

- Christopher autorizó respaldo, prueba en copia y aplicación de 049 con permisos. Base local conservada en 317 equipos, 11 tickets y 8113 personas; no se habilitaron cuentas reales automáticamente.
- Respaldo verificado por listado, restauración completa y SHA256: `D:\Respaldos_HelpDesk\usuarios_2026-11-20\HelpDesk_antes_049_1795191342961.backup`. SHA256 `3fb455d5d7693b1b58e70b5920ed4d4b419ad4a2420706df62a5ed40e868465c`.
- Copia de ensayo conservada: `HelpDesk_copia_049_1795191343924`. Pruebas con solicitante ficticio y rollback: clave inicial igual a cédula, cifrado, cambio obligatorio, rechazo de clave débil, ingreso con clave personal, bloqueo por cinco fallos, desactivación, persona no vigente, restablecimiento, generación de orden pendiente, presencia y registro de ingresos con rol usuario. No se dejan registros ficticios; las secuencias solo avanzaron en la copia.
- El primer ensayo detectó que la baja ficticia debe incluir su fecha para respetar la restricción del escalafón. Se corrigió el script de ensayo y se repitió en una copia nueva; la base real no se había modificado. Se conservan los respaldos y copias de ambos intentos.
- Comprobación sobre 125 canales IPC del código real: usuario limitado a los 12 canales previstos, acciones de tickets sin sesión rechazadas y envío/impresión bloqueados mientras la clave sea temporal.
- Aplicación real en transacción, con comparación de conteos, y comprobación de lectura de cuentas como helpdesk_app: cero cuentas habilitadas y funciones accesibles. Los ensayos de creación y modificación de cuentas se hicieron solo en la copia.
- Scripts locales: `activar-usuarios.cjs` y `comprobar-permisos-usuarios.cjs` en pruebas/hoja-trabajo-2026-11-20. Pendiente habilitar cuentas elegidas desde Actualizar la base / Usuarios y claves / Usuarios solicitantes y recorrido con usuarios reales en las PCs de oficina.

### 2026-11-20 - Clave inicial de usuarios igual a su cédula

- Pedido explícito: las cuentas nuevas de usuarios solicitantes tendrán como clave inicial su cédula, guardada cifrada. Deben cambiarla antes de generar órdenes.
- Se ajustan la migración 049 preparada y los avisos de ingreso y habilitación. Restablecer una cuenta existente sigue generando una clave temporal nueva.
- No se aplicó la migración ni se cambiaron cuentas reales. La activación de usuarios sigue pendiente de autorización.

### 2026-11-20 - Aviso de acceso de usuarios en lenguaje claro

- Se reemplaza el aviso de la migración 049 en el ingreso por: "El acceso de usuarios aún no está habilitado. Comuníquese con TICs."
- Los detalles de preparación de la base quedan en administración y documentación. No se aplicaron migraciones ni cambiaron cuentas.

### 2026-11-20 - Acceso de usuarios para generar órdenes pendiente de activar (PC de casa)

- Pedido: agregar usuarios que solo generen órdenes de trabajo. Se preparó cédula y clave personal como opción recomendada, pendiente de confirmar con Christopher.
- Login con tres opciones. Portal de usuario separado de las rutas de administración y atención; conserva hoja institucional, celdas, marca de agua y campos celestes. Nombre y cédula vienen de la sesión. Permite elegir equipos propios, escribir teléfono y problema, registrar la solicitud y guardar su orden en PDF.
- TICs registra la recepción física del equipo y asigna al técnico. El usuario no cambia escalafón, inventario, categorías ni estados.
- En Usuarios y claves se agregó Usuarios solicitantes: habilitar, restablecer clave temporal y activar/desactivar. Las personas deben constar vigentes en el escalafón; cambio de clave temporal obligatorio antes de enviar solicitudes. Bloqueo tras cinco intentos fallidos.
- `permisosIpc.ts` comprueba permisos en el proceso principal: rechaza canales internos a usuarios y acciones operativas sin sesión. Los nuevos endpoints determinan el solicitante desde la sesión y verifican que el PDF corresponda a esa persona. Registro de orden en transacción, con protección contra reintentos del mismo envío durante la sesión.
- Migración 049 agrega cuentas con claves cifradas y funciones de acceso, permisos en usuario_app.sql y rol usuario en ingresos/presencia. NO aplicada; no se crearon cuentas reales ni se cambiaron datos. La activación requiere autorización según las instrucciones del usuario.
- Verificación realizada: typecheck, compilación de producción y lint de los archivos afectados. Vista del componente real con datos ficticios en `pruebas/hoja-trabajo-2026-11-20/vista-usuario.png`. Sin ejecutar pruebas funcionales o de base de datos en este cambio. Pendiente ensayo de la migración y recorrido completo en copia.

### 2026-11-20 - Hoja de Altas con campos al estilo del informe de Rosa (PC de casa)
- Christopher volvio a pedir que el segundo paso del ticket se complete como el informe tecnico de Rosa. Se sustituyeron las tablas grises de solicitante y equipo por datos en lineas de documento y se quitaron marcos de secciones.
- Texto del cuerpo en Times New Roman 11 pt, campos celestes sin borde, marca de agua mas tenue y datos automaticos seleccionables. Se conservan encabezado, numero, selectores de equipo, recepcion y validaciones; no se cambio el PDF de impresion ni los datos.
- TypeScript web y ESLint dirigido pasan. Vista con persona y equipo ficticios revisada en pruebas/hoja-trabajo-2026-11-20/vista-registro.png. Muestra abierta D:\Descargas\Vista_ticket_campos_documento_20261120.png. No se reinicio la app ni se registraron tickets para esta revision.



### 2026-11-20 - Conexiones activadas en la base local (PC de casa)
- Christopher autorizo respaldo, ensayo sobre copia y aplicacion real de la 048. Respaldo completo verificado por pg_restore --list, SHA-256 y restauracion real en HelpDesk_copia_048_1795160446390. Archivo D:\Respaldos_HelpDesk\conexiones_2026-11-20\HelpDesk_antes_048_1795160445408.backup; SHA-256 02c55757fe1cb05c065d973e200c2d8da9536452eee7cf358369b5c4a3684dea.
- Ensayo y aplicacion de 048_presencia_clientes mas permisos satisfactorios. Conteos antes y despues: 317 equipos, 11 tickets y 8113 personas. Base activa HelpDesk en 048. Copia de ensayo y respaldo conservados.
- Con helpdesk_app se comprobaron registro de presencia, actualizacion de una misma instalacion, paso a sin contacto y rechazo de lectura directa de la tabla. Datos ficticios usados dentro de transacciones revertidas. Consultas reales del panel de equipos siguen funcionando con 317 filas.
- Aplicacion cerrada de manera normal y reabierta, sin terminacion forzada. HelpDesk TI responde; presencia real confirmada: una instalacion, una conectada, sin fila ficticia. Falta comprobacion entre varias PCs de la oficina; las versiones antiguas no informan presencia.
- Evidencias: D:\Respaldos_HelpDesk\conexiones_2026-11-20\ensayo.json, activacion.json, presencia-real.json y registros locales. Script reproducible pruebas/hoja-trabajo-2026-11-20/activar-conexiones.cjs. Sin cambios en Windows, servicios, firewall o tareas programadas ni publicaciones.
- Este cierre reemplaza el pendiente de autorizacion y activacion de la entrada anterior. No se inicio sesion ni se opero la interfaz del administrador durante la verificacion real.



### 2026-11-20 - Panel de conexiones implementado pendiente de activar (PC de casa)
- Pedido de Christopher: implementar el panel propuesto. Se agregaron Conexiones.tsx, modulo principal conexiones.ts y tipos compartidos; acceso solo administrador, ruta /conexiones dentro de Actualizar la base y carga diferida.
- Nombre de PC, IP observada por PostgreSQL, usuario/rol, version, ultimo contacto y estado. Identificador estable por PC y perfil con SHA-256, sin archivo de credenciales. Presencia cada 60 s, sin contacto tras 3 min y lista de instalaciones vistas en 30 dias (limite 500). Panel refresca cada 30 s mientras es visible y permite filtrar, refrescar y copiar diagnostico local.
- Estado del servidor y version de PostgreSQL; enlace a revision de respaldos desde la PC servidor. No se afirma conocer el estado de respaldos remotos. Si falla la consulta se conservan datos anteriores marcados sin confirmar. No se envian datos a servicios externos ni se crean puertos.
- Migracion preparada db/migraciones/048_presencia_clientes.sql (tabla y funciones con permisos acotados). usuario_app.sql agrega permisos condicionales para mantener compatibilidad con bases en 047. Se actualizo la lista esperada de versiones en el caso existente de migraciones; no se agregaron ni ejecutaron pruebas.
- La app detecta si faltan las funciones y espera sin impedir otras pantallas. Sin cambios del esquema real. TypeScript, compilacion y ESLint dirigido sin errores; vista con tres PCs ficticias revisada en pruebas/hoja-trabajo-2026-11-20/vista-conexiones.png.
- Pendiente de autorizacion segun AGENTS.md: respaldo verificado de HelpDesk, ensayo de 048 sobre copia y, si pasa, aplicacion de 048 mas permisos en base local. No se comprobo aun con varias PCs reales. No se modificaron servicios, firewall ni tareas automaticas de Windows Server, que sigue pendiente de despliegue.



### 2026-11-20 - Propuesta de panel de conexiones para la entrega (PC de casa)
- Christopher plantea dejar la base en una PC de escritorio con Windows Server y facilitar al administrador ver las PCs conectadas. Version/edicion y red de destino aun no confirmadas.
- Revisado conexion.ts: comprueba SELECT 1 cada 10 s y muestra perdida/restablecimiento de conexion; busca servidor al fallar. sesion.ts registra nombre de PC en ingresos. No existe registro de presencia de clientes ni panel de PCs conectadas.
- Propuesta aun no implementada: panel administrativo Conexiones con estado del servidor, nombre de PC, IP vista por servidor, usuario/rol, version, ultimo contacto y estado. Clientes enviarian presencia cada 60 s; sin contacto por 3 min se muestran sin respuesta. Solo PCs con HelpDesk abierto. Consultas limitadas y sin escaneo periodico de red.
- Hallazgo de despliegue: PostgreSQL debe operar como servicio y los respaldos como tarea programada. automatico.ts actualmente archiva vencidos y depura datos con temporizadores del proceso Electron; para operacion desatendida hay que coordinar esas tareas en el servidor sin depender de una ventana abierta.
- Pendiente previo: corregir TLS en asistente y redescubrimiento segun auditoria. Panel requiere nueva migracion y permisos; prepararlo primero sobre copia, sin tocar esquema real durante esta revision. Solo lectura y propuesta.



### 2026-11-20 - Revision de mantenimiento y entrega de practicas (PC de casa)
- Christopher pregunto si el programa puede quedar fijo al finalizar las practicas. Conclusion: se pueden congelar funciones y diseno, pero se requiere responsable de mantenimiento, parches, respaldos y restauracion.
- Revisado actualizador.ts: distribuye instaladores firmados Ed25519 por PostgreSQL, verifica SHA-256 y solo instala en modo empaquetado. La clave publica esta integrada. No se probo instalacion real y sigue pendiente el fallo de escritura de la auditoria. No actualiza Electron/dependencias por si mismo ni prepara nuevas versiones.
- No se encontro aplicacion automatica de migraciones en el arranque ni en el instalador; el paquete incluye usuario_app.sql pero no las migraciones numeradas. Se necesita procedimiento de cambio coordinado del esquema y clientes.
- package-lock fija Electron 39.8.10. Siguen pendientes los hallazgos de AUDITORIA_2026-11-20.md. El binario PostgreSQL de esta PC es 18.6; fuente oficial consultada en Chrome indica 18.7 y soporte de rama 18 hasta 14/11/2030. No actualizar mayores sin ensayo y respaldo.
- Consulta de tareas de Windows de esta PC: 0 con nombre HelpDesk - *. Los scripts de programacion existen, pero no equivale a tenerlos activos; falta confirmar la PC servidor de oficina. No se crearon tareas ni cambiaron servicios.
- Fuentes oficiales: https://www.electronjs.org/docs/latest/tutorial/electron-timelines (solo tres ramas estables soportadas); https://www.postgresql.org/support/versioning/ (parches y soporte de cinco anos). Propuesta de entrega: instalador estable, fuente y lockfile, manual, esquema/migraciones, respaldo restaurable, custodia de claves y responsable de TICs.
- Solo lectura de codigo, versiones y tareas; sin cambios de dependencias, pruebas, bases, publicacion o configuracion del sistema.



### 2026-11-20 - Paneles claros con bordes finos (PC de casa)
- Christopher rechazo el relieve y aspecto de vidrio en los paneles informativos, y compartio como referencia una pagina institucional blanca con bordes finos y azul profundo.
- Se mantiene la distribucion, cifras y pasteles aprobados. Los paneles del contenido ahora son blancos, sin sombras ni degradados; recuadros de filtros con fondo muy claro, titulos azul profundo e iconos sin relieve.
- Azul solido reservado a acciones principales del encabezado del panel y seleccion del menu. Botones interiores, como Buscar, claros y con borde azul. Las notificaciones conservan el estilo previamente solicitado.
- Revision visual con componentes reales y datos ficticios. Solo estilos y formato, sin cambios en datos ni publicaciones. Muestra en D:\Descargas\Vista_paneles_claros_20261120.png.



### 2026-11-20 - Sin gris en los pasteles (PC de casa)
- Christopher aclaro que quiere colores vivos y no sobrios como el gris anterior. Sin categoria y sin tecnico ahora usan violeta #9b6de3. Se conserva la referencia azul, dorado y coral y el tamano pequeno.



### 2026-11-20 - Colores de pasteles segun referencia (PC de casa)
- Christopher eligio explicitamente la referencia azul, amarillo dorado y naranja coral. Se aplicaron esos colores base y complementos para grupos adicionales; sin asignar conserva gris azulado. Se mantienen tamano pequeno, perspectiva y contraste automatico de porcentajes.
- Esta eleccion reemplaza la paleta apagada anterior. Solo colores, sin cambios en calculos ni datos.



### 2026-11-20 - Pasteles pequenos y paleta sobria (PC de casa)
- Christopher rechazo el tamano grande y los colores intensos. Se limito el ancho a 260 px y se redujo el grosor de las porciones, conservando la perspectiva solicitada.
- Paleta moderada de azul, verde apagado, ambar y violeta; estados con verde para solucionado, ambar para pendiente, azul para atencion y rojo suave para resultados de alerta. Sin asignar en gris azulado. Colores estables por categoria.
- Los porcentajes eligen negro o blanco segun la luminancia del fondo. TypeScript web y ESLint dirigido sin errores; vista revisada con datos ficticios. Sin cambios en datos ni publicaciones.



### 2026-11-20 - Pasteles con perspectiva y grosor (PC de casa)
- Christopher compartio una referencia de pastel con porciones de distintas alturas. Se implemento GraficoPastel.tsx con SVG estatico: vista eliptica, caras laterales mas oscuras y altura segun la proporcion, conservando angulos, conteos, colores y leyenda.
- PastelesReporte conserva sus agrupaciones y memoizacion; ahora usa el nuevo componente en los informes. Sin animaciones, WebGL ni filtros de desenfoque. Las porciones tienen detalle nativo al pasar el cursor y texto accesible para teclado.
- TypeScript web y ESLint dirigido pasan. Vista con datos ficticios revisada; etiquetas dibujadas al final para evitar que las tape otra porcion. Muestra D:\Descargas\Vista_pasteles_perspectiva_20261120.png. No se modificaron datos ni se publicaron cambios.



### 2026-11-20 - Interfaz ligera para PC de bajos recursos (PC de casa)
- A pedido de Christopher se conserva el relieve con sombras de menor radio y luces sin desenfoque. Se eliminaron backdrop blur, filtro de sombra de los pasteles y transiciones de botones, menu, opciones y tarjetas. Ant Design usa motion false; los indicadores de carga conservan su animacion.
- Reportes, InformePeriodo, InformeTecnico y ReporteEquipos se cargan mediante importaciones dinamicas y Suspense al entrar. Altas permanece montado para conservar el ticket en curso.
- PastelesReporte reutiliza agrupaciones con useMemo, evita renders con props iguales mediante memo y agrupa redimensionamientos cada 120 ms. Tooltip sin animacion; porcentajes y paleta se conservan.
- Compilacion completa y TypeScript pasan; ESLint dirigido sin errores. Revision visual con datos ficticios. Vite confirma cuatro pantallas de reportes en archivos separados. Sigue advertencia de chunk principal mayor a 500 kB (1581 kB). No se midieron mejoras de CPU, RAM ni tiempos en una PC de bajos recursos y no se ejecutaron pruebas funcionales en este ajuste.
- No se cambio Windows, aceleracion grafica, base de datos ni dependencias. Sin commit ni publicacion.



### 2026-11-20 - Relieve en botones paneles menu y pasteles (PC de casa)
- Christopher pidio extender el estilo de las notificaciones a todos los botones, menu lateral, paneles, cifras de informacion y pasteles. Se agrego assets/relieve.css con superficies claras, sombras suaves y menu oscuro en los colores existentes.
- Los pasteles mantienen agrupacion, porcentajes y paleta; cada porcion ahora lleva degradado radial y sombra. Se conserva la forma circular y los datos originales.
- TypeScript web y ESLint dirigido pasan. Revision visual con componentes reales y datos ficticios en pruebas/hoja-trabajo-2026-11-20/vista-relieve.png. Se comprobo el boton Buscar de Ant Design 6 para mantener contraste. Sin cambios en datos ni publicaciones.



### 2026-11-20 - Relieve suave en notificaciones (PC de casa)
- Christopher compartio referencias de superficies con relieve y sombras suaves. Se aplico ese estilo claro a la campana y a su panel, con boton redondeado, efecto presionado y avisos separados. Se conserva campana amarilla con pendientes y contador rojo.
- Texto completo de cada aviso, ancho adaptable y foco visible para teclado. Se mantienen carga periodica, avisos en tiempo real y apertura de tickets y escalafon.
- TypeScript web y ESLint dirigido sin errores. Vista revisada con avisos ficticios en pruebas/hoja-trabajo-2026-11-20/vista-avisos.png. Sin cambios en datos ni publicaciones.



### 2026-11-20 - Registro del problema sobre la hoja del ticket (PC de casa)
- Christopher pidio aplicar la idea del informe tecnico de Rosa al segundo paso de Nuevo ticket. Ahora se llena una hoja con encabezado institucional, logo y marca de agua del PDF, numero del ticket y secciones de solicitante, asignacion pendiente, equipo y problema.
- Campos editables en celeste y boton Registrar fuera de la hoja. Se conservan selectores, recepcion de equipos, confirmaciones y validaciones existentes. Estilos limitados a esta pantalla.
- TypeScript y ESLint dirigido sin errores. Vista visual generada con datos ficticios en pruebas/hoja-trabajo-2026-11-20/vista-registro.png. No se registro ningun ticket durante la revision visual. Sin commit ni publicacion.



### 2026-11-20 - Hoja de trabajo en una sola pagina A4 (PC de casa)
- A pedido de Christopher se conservan letra 9.5 pt, logo y estructura original; ticket alineado a todo el ancho y cuatro cuadros de firma en una fila, con 25 mm libres de alto para firmar.
- Se ajustaron margenes a 8 mm, espacios verticales y distribucion de datos largos del equipo. Vista normal y nombres largos: una pagina cada una; dos ordenes: dos paginas. Revision visual sin cortes en esas muestras.
- Muestra abierta en D:\Descargas\Hoja_ticket_una_sola_hoja_20261120.pdf. Sin cambios en datos ni publicaciones. Reemplaza la propuesta de firmas en segunda pagina.



### 2026-11-20 (PC de casa) - Hoja de trabajo con el diseno original conservado
- Christopher rechazo la version compacta: pidio conservar el diseno base y ajustar principalmente la alineacion y el ancho del ticket. Se recuperaron exactamente la fuente 9.5 pt, logo 210 por 74 px, espacios, margenes de media pulgada y disposicion original de los datos. reportes.ts vuelve a su contenido anterior.
- Se conserva el bloque de ticket de ancho completo y numero/fecha alineados. Los cuadros de firma siguen amplios en dos filas de dos; con el cuerpo original pasan juntos a una segunda hoja. Se presento la eleccion entre conservar esos cuadros o recuperar cuatro firmas en una fila; no se recibio una preferencia adicional al cerrar.
- PDF revisado con el diseno original: muestra normal y nombres largos, dos paginas; dos ordenes, cuatro paginas, con todas las firmas presentes. ESLint dirigido y git diff --check pasan. No se volvio a reducir la letra para forzar una sola pagina.
- Muestra actualizada en D:\Descargas\Hoja_base_original_ticket_alineado_20261120_013755.pdf; evidencias en pruebas/hoja-trabajo-2026-11-20. Se mantiene la muestra compacta anterior solo como historial, no como diseno vigente.

### 2026-11-20 (PC de casa) - Hoja de trabajo alineada y cuadros amplios de firma
- Pedido de Christopher a partir de una captura: alinear el bloque del ticket y dar espacio para las firmas electronicas con FirmaEC. Se cambio src/main/ordenTrabajo.ts y solo los margenes de ordenesPdf en src/main/reportes.ts.
- El bloque de ticket ocupa el ancho del formulario y muestra numero y fecha en la misma fila. Los datos del equipo tienen etiqueta y valor separados para evitar que codigo, serie y almacenamiento se monten sobre columnas vecinas.
- Las cuatro firmas se distribuyen en dos filas de dos cuadros. Cada una tiene titulo, un area en blanco de al menos 85 por 25 mm y el nombre debajo cuando corresponde. El nombre completo y la cedula del usuario no invaden el area de firma. El grupo de firmas no se corta entre paginas.
- Margenes A4 de 8 mm en las ordenes, con espaciado compacto. Muestras con datos ficticios: orden normal y orden con nombres/serie largos caben en una pagina; dos ordenes generan dos paginas. Se revisaron las paginas renderizadas y se comprobaron las cuatro firmas y ausencia de desbordamientos. No se realizo una firma real con certificado. Textos mucho mas extensos pueden necesitar otra pagina.
- TypeScript, ESLint dirigido y las 127 pruebas existentes pasan. Evidencias, PDF y render en pruebas/hoja-trabajo-2026-11-20. Muestra para Christopher en D:\Descargas (ruta exacta en ruta-muestra.txt). La app en desarrollo recompilo los cambios.
- Se renombraron 22 copias de pruebas de la captura de codigo de la auditoria a .test.ts.muestra para conservar su contenido sin que npm test las ejecute por duplicado. No se alteraron las pruebas originales. No se modifico la base ni se hizo commit o push.

### 2026-11-20 (PC de casa) - Frase de cifrado de respaldos configurada
- Con autorizacion de Christopher se guardo la frase mediante un cuadro local con confirmacion y minimo de 12 caracteres. Quedo protegida con DPAPI para el usuario actual en C:\ProgramData\HelpDesk\respaldo.clave. No se anoto la frase en el proyecto ni en los registros.
- Se verifico que el usuario puede leerla y que las funciones reales Protect-Respaldo y Unprotect-Respaldo cifran y recuperan contenido ficticio con la misma huella. Los archivos ficticios se retiraron.
- revisar.ps1 y armarRevision devuelven frase ok, conexion ok, sin errores y sin bloqueos para backup o restauracion. No hay USB extraible conectada. La pantalla se actualiza con Volver a revisar. No se programaron tareas ni se copiaron datos a servicios o unidades externas.

### 2026-11-20 (PC de casa) - Base de la oficina restaurada y panel de equipos recuperado
- Christopher eligio usar el respaldo de GitHub porque la base de casa estaba vieja. El archivo cifrado se extrajo mediante entrada local de clave, sin guardar la clave ni mostrarla en el chat. Se verificaron la huella del 7z y el catalogo del respaldo PostgreSQL.
- Se restauro primero en una base separada: 316 equipos, 9 tickets, 8113 personas y migraciones 001-043. Se aplicaron 044-047 y usuario_app.sql en una transaccion, conservando los conteos, y se ejecutaron equiposDelPanel y resumenEquipos reales con el rol helpdesk_app. Resultado: 315 con responsable y 1 en bodega.
- Se cerro la ventana de HelpDesk y se comprobaron cero conexiones a las bases implicadas. En una transaccion se renombro la antigua HelpDesk a HelpDesk_casa_antes_20261120_1795154463265 y la base restaurada a HelpDesk. La configuracion de conexion no se cambio. No se borraron bases ni tickets; los 27 tickets de casa siguen en la base conservada, separados de los 9 del respaldo de oficina.
- La base activa se verifico otra vez: 316 equipos, 9 tickets y migracion 047_actualizaciones. La antigua conserva 270 equipos, 27 tickets y migracion 039. Evidencias y respaldo en D:\Respaldos_HelpDesk\revision_2026-11-20\activacion_oficina.json y archivos relacionados. La copia usada en el ensayo previo tambien se conserva.
- Se reinicio npm run dev; ventana HelpDesk TI respondiendo y servidor en http://localhost:5173/. Sin errores en el registro de inicio. No se inicio sesion ni se navego la interfaz en nombre del usuario. No se modifico codigo de produccion ni se publico nada en GitHub.

### 2026-11-20 (PC de casa) - Respaldo y ensayo de las migraciones pendientes
- Christopher autorizo respaldar, probar sobre copia y actualizar las migraciones pendientes; tambien indico que el respaldo de equipos esta en GitHub. Se encontro la publicacion respaldo-2026-11-16: su descripcion indica 316 equipos de la oficina y migraciones 001-043; archivo 7z cifrado con nombres cifrados.
- Base local consultada: 270 equipos, 27 tickets, 8113 personas y migraciones 001-039. Se creo un respaldo en D:\Respaldos_HelpDesk\revision_2026-11-20; su catalogo y restauracion fueron verificados.
- Se restauro el respaldo local en la copia separada HelpDesk_revision_20261120_1795154132740. Se reprodujo 42883 antes de actualizar y se aplicaron 040-047 mas permisos en una transaccion. Las consultas reales del panel funcionan como helpdesk_app y conservan los conteos. Evidencia en D:\Respaldos_HelpDesk\revision_2026-11-20\prueba_actualizacion.json.
- El archivo cifrado de GitHub se descargo en D:\Descargas\HelpDesk_respaldo_2026-11-16_20261120_005553; su SHA256 coincide con el publicado. No se descifro ni restauro.
- La base original HelpDesk sigue sin cambios. Pendiente de la eleccion de Christopher: conservar la base local y actualizarla o usar el respaldo de la oficina, conservando antes la local. No se interpreto su mencion del respaldo como permiso para reemplazar los datos locales.

### 2026-11-20 (PC de casa) - Diagnostico del error del panel de equipos
- Tras el error mostrado por Christopher, y con autorizacion para usar la conexion guardada solo en consultas de lectura, se comprobo que la base local HelpDesk tiene migraciones de la 001 a la 039. No tiene las funciones situacion_equipo ni custodio_equipo que agrega la 041. La consulta real del resumen del panel reproduce el codigo PostgreSQL 42883.
- El codigo actual requiere hasta la 047. Las 133 pruebas anteriores pasaron en una base ficticia creada con todas las migraciones; no comprobaron el estado de la base local.
- Pendiente de autorizacion: respaldo verificado de la base local, prueba de actualizacion sobre una copia y aplicacion ordenada de 040 a 047 mas usuario_app.sql. La 043 asigna codigos TIC a los equipos existentes y la 045 agrega el correo del personal. No se aplico ninguna migracion ni se modificaron datos durante el diagnostico.

### 2026-11-20 (PC de casa) - Inicio del proyecto despues de la auditoria
- A pedido de Christopher se inicio `npm run dev`. PostgreSQL ya estaba encendido. El servidor de desarrollo quedo en `http://localhost:5173/` y se lanzo Electron. Registros de inicio en `pruebas/auditoria-2026-11-20/inicio-stdout.log` e `inicio-stderr.log`.

### 2026-11-20 (PC de casa) - Auditoría del código y de las correcciones anteriores
- Comparación con `7f225383ed54cc8fdc5906e48152830296fe4fd6`, que sigue igual a `origin/main` tras consultar el remoto. Se revisaron los 24 archivos de código modificados sin commit y los caminos relacionados de permisos, conexión, actualizaciones y SQL.
- Verificación: TypeScript y compilación pasan; 127 pruebas de `src/` y 133 pruebas de migraciones pasan. Las migraciones se probaron en PostgreSQL temporal sobre `127.0.0.1:55439`, con 100 personas ficticias y locale ICU español. Ese servidor se detuvo y sus datos temporales se retiraron.
- ESLint: 0 errores y avisos de formato. Semgrep: 74 reglas y 161 archivos, sin hallazgos. Gitleaks: sin hallazgos en 244 commits y en el código actual. npm audit: 16 paquetes afectados, 2 altos y 14 moderados. Squawk y SQLFluff se ejecutaron sin aplicar cambios.
- Nuevo análisis local de SonarQube: se mantiene una alerta de CSP y el quality gate en ERROR por cobertura no importada. El token temporal se revocó.
- Informe con reproducciones y prioridades en `AUDITORIA_2026-11-20.md`. Una regresión local confirmada: ciertos correos con sufijos de puntos internos quedan sin ocultar en el registro. Los problemas de autorización, TLS, descarga y dependencias ya estaban en el último commit.
- Los 298 archivos versionados conservaron sus hashes durante los análisis; al cerrar solo se añadió esta entrada de documentación. No se corrigió código, se modificaron dependencias, se tocó la base real ni se hicieron commits o publicaciones.

### 2026-11-20 — PC de casa
- Se inició HelpDesk-FAE (`npm run dev`) para que Christopher lo pruebe. Electron abrió correctamente y el servidor de desarrollo quedó activo en `http://localhost:5173/`. Zoom no estaba ejecutándose.

### 2026-11-19 (PC de casa) - Correcciones del análisis de SonarQube
- Antes de corregir, actualicé `main` con avance rápido: la copia estaba 96 commits detrás de `origin/main`.
- `CORRECCIONES_SONARQUBE.md` registra los hallazgos, el motivo de cada cambio y cómo continuar. De los 42 hallazgos abiertos, SonarQube cerró 41 tras las correcciones.
- Se corrigieron promesas sin manejo explícito, expresiones regulares costosas, accesibilidad de la campana, precedencia de patrones, validación de datos, la máscara de red fija y el idioma del HTML.
- Queda abierta una alerta por `style-src 'unsafe-inline'`: se mantiene para que Ant Design y los estilos en línea de la interfaz sigan funcionando. La guía explica el cambio de arquitectura necesario para retirarla.
- `npm run typecheck` y `npm run lint -- --quiet` pasaron. En `scripts/crear_clave_firma.mjs` se documentó una excepción local de ESLint porque las anotaciones TypeScript no son válidas en un módulo `.mjs`; no se ejecutaron pruebas.
- El quality gate de SonarQube queda en ERROR por cobertura nueva en 0 % (mínimo 80 %), sin reporte de cobertura. No se tocaron las migraciones SQL.

### 2026-11-19 (Laptop de Rosa) - Firmas de la hoja de trabajo para firma electrónica
- **Rosa prefirió** los 4 cuadros separados con el título centrado arriba (no los cuadros juntos), con estos cambios: "FIRMA DEL USUARIO" sin "(CONFORME)"; sin la línea "Firma:" (la firma es electrónica); cuadros más altos (140 px) con el espacio en blanco para firmar; y abajo de cada cuadro quién firma: nombre y C.I. del usuario, nombre del técnico, línea para el nombre del supervisor y nada en el del jefe de departamento. `src/main/ordenTrabajo.ts`. Muestra revisada (una hoja A4). En `main`.

### 2026-11-19 (Laptop de Rosa) - Firmas de la hoja de trabajo en cuadros juntos
- **Pedido de Rosa (con una captura):** las firmas como 4 cuadros juntos en una fila, cada uno con su título arriba a la izquierda (FIRMA USUARIO, sin "(CONFORME)", FIRMA TÉCNICO, FIRMA SUPERVISOR y FIRMA JEFE DE DEPARTAMENTO) y el espacio en blanco para firmar, sin rayas, C.I. ni nombres. `src/main/ordenTrabajo.ts`. Muestra revisada. En `main`.

### 2026-11-19 (Laptop de Rosa) - Hoja de trabajo sin el tiempo total ni las fechas de las firmas
- **Pedido de Rosa:** se quitó "Tiempo Total" de los datos del técnico y, en las firmas, "Fecha" y "Sello / Fecha": quedan para firmar (Firma, y la C.I. del usuario y el nombre del técnico y del supervisor). `src/main/ordenTrabajo.ts`. Muestra revisada. En `main`.

### 2026-11-19 (PC de la oficina) - El HelpDesk busca solo el servidor en la red (nadie tiene que saber la IP)
- **Pedido de Christopher:** el administrador y los técnicos no saben de redes ni de IPs; su conocimiento técnico es cero. Idea tomada del mismo programa de referencia ("Server Search").
- **`main/buscarServidor.ts` y `shared/buscarServidor.ts`:**
  - Se revisan las PCs de la red de cada tarjeta (como máximo las 254 de su tramo, aunque la máscara sea más grande), sin la propia, sin 169.254 ni IPv6.
  - Paso 1: se toca el puerto 5432, de 64 en 64, con 0,7 s de espera. Paso 2: las que responden se prueban con la base, el usuario y la clave del HelpDesk; la primera que acepta es el servidor. Así no se confunde con otra PC que tenga PostgreSQL.
  - **Medido en la oficina: 253 direcciones en 2,9 segundos.**
  - 4 pruebas nuevas; `npm test` 127 de 127.
- **Configuración inicial:** ya no pide la IP. Se elige el tipo de PC y se escribe la clave.
  - Si es de técnico, dice "Buscando la PC servidor en la red..." y muestra la IP que encontró.
  - Escribir la IP a mano queda escondido ("solo si TICs lo indica").
  - Si no lo encuentra, explica qué revisar: la red, que la PC servidor esté encendida y que la clave sea la correcta.
- **Si el servidor cambia de IP** (`conexion.ts`): tras 3 revisiones seguidas sin respuesta (30 s), y como mucho una vez cada 2 minutos, se lo busca en la red empezando por la IP de antes.
  - Si aparece en otra, las conexiones nuevas van ahí (`pool.options` y `configDb`), se guarda en config.json (`guardarHostServidor`) y se anota en el registro.
  - En la PC servidor (127.0.0.1) no se busca.
  - **No se pudo probar aquí** (esta PC es el servidor y no se busca a sí misma). Se probará cuando cambie la IP o desde la PC de Rosa.
- **Instalador:** la página Tipo de PC ya no pregunta la IP; dice que el servidor se busca solo. `dist\helpdesk-ti-1.0.1-setup.exe` armado de nuevo.

### 2026-11-19 (Laptop de Rosa) - Hoja de trabajo del ticket con diseño de formulario
- **Pedido de Rosa:** la hoja impresa del ticket con el diseño de su imagen: "FORMULARIO DE REGISTRO DE SOPORTE TÉCNICO Y TICKETS". Barras azul marino y doradas en las esquinas, alas de la FAE, FUERZA AÉREA ECUATORIANA, la dirección y el Departamento de TIC; a la derecha el cuadro **TICKET N.° 011 / 2026** con fecha de reporte, PRIORIDAD (Baja, Media, Alta, Crítica, a mano: la app no la guarda) y ESTADO con su casilla marcada (Pendiente = esperando atención; En Proceso = siendo atendido o en espera; Resuelto = solucionado; Cerrado = los demás). Seis secciones: 1. Datos del usuario, 2. Datos del técnico (con fecha/hora de inicio y fin y el tiempo total), 3. Detalles del equipo (tipo con casillas, marca, modelo, serie, código, RAM, disco, sistema), 4. Descripción del problema, 5. Diagnóstico y solución (repuestos y estado final con casillas; Operativo al 100% marcado si se solucionó) y 6. las 4 firmas. Escudo de Comunicaciones de fondo. Los datos personales de la imagen no se copiaron.
- **Datos:** lo que sabe el ticket y, si su equipo está en el inventario, la ficha del equipo (`equipoPorCodigo` en el canal `reportes:ordenes`; `Orden.equipo`). Vuelve el correo de la persona (045) a `TicketConsulta` (`p.correo` en `datos/consulta.ts`). Lo que no se sabe queda con su raya o su casilla.
- `src/main/ordenTrabajo.ts` reescrito. Muestra en PDF hecha con el Electron de la app y revisada (una hoja A4). Typecheck y lint sin errores, `npm test` 123 de 123, `npm run test:db` 133 de 133.
- También: base de la laptop con la **047** de Christopher (respaldo antes) y `npm install` por la versión 1.0.1.

### 2026-11-19 (PC de la oficina) - Instalador: reparar, reinstalar o desinstalar si ya está instalado
- **Pedido de Christopher:** que el instalador detecte si ya está instalado y ofrezca reinstalar o reparar, y desinstalar ahí mismo.
- **Página "HelpDesk TI ya está instalado"** (`customWelcomePage` en `build/installer.nsh`, al inicio del asistente):
  - Lee la instalación anterior de la clave de Aplicaciones de Windows (`Uninstall\${UNINSTALL_APP_KEY}`, la que escribe electron-builder) y muestra su versión.
  - "Reparar o reinstalar" vuelve a copiar el programa y conserva config.json, los datos y el registro.
  - "Desinstalar HelpDesk TI" pregunta, abre el desinstalador y cierra el asistente.
  - Si no hay nada instalado, la página no aparece.
- **Instalación vieja de un clic** (solo para el usuario, la de prueba 1.0.0 de la PC de Rosa): el instalador la encuentra en HKCU y la quita sola antes de instalar (`QuietUninstallString`), avisando que la configuración no se borra.
- **Al reparar, la página Tipo de PC trae lo de antes:** el tipo de PC y la IP también se guardan en `HKLM\Software\HelpDesk TI` (Rol, Servidor).
- El instalador se armó sin errores. Las páginas no se pudieron probar haciendo clic desde aquí: falta probarlas a mano (instalar, volver a abrir el instalador, reparar y desinstalar).

### 2026-11-19 (PC de la oficina) - Instalador como cualquier programa, con el tipo de PC y la Configuración inicial
- **Pedido de Christopher:** un menú en el instalador para elegir técnico o administrador, y que se instale como cualquier programa (no "portable").
- **Instalador asistido** (`electron-builder.yml`: `oneClick: false`, `perMachine: true`):
  - Carpeta a elegir, por defecto Archivos de programa, para todos los usuarios de la PC.
  - Página **Tipo de PC** (`build/installer.nsh`, nsDialogs): "PC de técnico" (con la IP del servidor, prellenada 192.168.0.246) o "PC servidor (administrador)". Queda en `rol-instalacion.json` junto al programa, sin claves.
  - Accesos directos, "Ejecutar HelpDesk TI" al terminar y desinstalar desde Aplicaciones.
  - Pide permiso de administrador al instalar y al actualizar: el aviso de actualización dice "si Windows pide permiso, pulse Sí".
  - `MUI_HEADER_TEXT` no existe cuando electron-builder incluye el .nsh; el título se pone con `WM_SETTEXT`.
- **Un solo instalador para todas las PCs.** Lo que cambia es el config.json de cada una (con o sin la sección "admin").
- **Configuración inicial** (`pages/ConfiguracionInicial.tsx` y `main/configuracionInicial.ts`). Reemplaza la ventana "Falta la configuración".
  - Sin config.json (o dañado) el programa abre solo esta pantalla y no arranca nada que use la base.
  - Pregunta el tipo de PC (marcado como en el instalador), la IP del servidor y la clave de helpdesk_app.
  - "Probar la conexión" dice en palabras simples qué falla: clave equivocada (28P01), PostgreSQL apagado o PC equivocada (ECONNREFUSED), nombre que no existe (ENOTFOUND), sin llegar a la IP (timeout) y el servidor que no deja entrar (28000). Los códigos se comprobaron contra el servidor de la oficina.
  - "Guardar y entrar" vuelve a probar y escribe config.json en `%APPDATA%\helpdesk-ti`: la clave cifrada y, en la PC servidor, la sección "admin" (postgres, con su clave en pgpass). Un config.json dañado se guarda aparte y el HelpDesk se vuelve a abrir.
  - La clave no va en el instalador porque no la puede cifrar: quedaría escrita tal cual.
- **Instalador:** `dist\helpdesk-ti-1.0.1-setup.exe` (116 MB). Los de un clic de antes se borraron; donde se instalaron (PC de Rosa), desinstalar el viejo antes de instalar este.
- **Probado:** sin config.json, el programa armado abrió la Configuración inicial y lo anotó en el registro.

### 2026-11-19 (PC de la oficina) - Instalador y actualizador, paso 3: actualizador por la base de datos
- **Migración 047 (`047_actualizaciones.sql`):** `versiones_app` (versión, obligatoria, notas, huella SHA-256, firma, tamaño, partes, lista) y `versiones_app_partes` (el instalador en partes de hasta 1 MB).
  - Funciones `iniciar_version`, `guardar_parte_version` y `terminar_version`. Una versión se ve recién con todas sus partes; se guardan las 2 últimas.
  - 3 pruebas nuevas; `npm run test:db` 133 de 133.
  - **Aplicada en la oficina** (respaldo antes: `antes_047_...`) con `usuario_app.sql`.
- **El respaldo diario no copia los instaladores** (`--exclude-table-data=versiones_app_partes` en `respaldo.ps1`): sigue pesando 1,33 MB. Después de restaurar, se vuelve a publicar la versión.
- **Firma (`main/firmaActualizacion.ts`, Ed25519):** TICs firma "helpdesk-ti|versión|huella" con su clave privada, cifrada con su frase; cada PC lo revisa con la clave pública que trae el programa (`main/clavePublicaFirma.ts`). Así, un instalador falso escrito en la base no se instala en ninguna PC.
  - **La clave todavía no existe:** `CLAVE_PUBLICA_FIRMA` está vacía y ninguna PC instala nada.
  - Se crea UNA vez con `npm run clave-firma` (`scripts/crear_clave_firma.mjs`). Pide la frase sin mostrarla, guarda la clave privada fuera del proyecto (por defecto `D:\HelpDesk_firma`; no acepta una carpeta del proyecto ni sobrescribe) y escribe la pública en el código.
- **`main/actualizador.ts`:**
  - Al abrir y cada 30 minutos, cada PC ve si hay una versión más nueva y firmada (solo instalada, no en desarrollo).
  - Al "Actualizar ahora": baja las partes, revisa tamaño, huella y firma, y corre el instalador con `/S --force-run` (se vuelve a abrir solo). Lo anota en el registro.
- **`main/lanzarAparte.ts`:** la forma probada de abrir programas aparte (`Start-Process` con `-EncodedCommand`), ahora común para los scripts de backup y el instalador.
- **Pantallas:**
  - `AvisoActualizacion.tsx`, en todas las PCs, aunque no hayan entrado: "Hay una versión nueva del HelpDesk" con "Actualizar ahora" y "Más tarde" (si es obligatoria, solo actualizar), y una barra de progreso.
  - **Actualizar la base, Actualizaciones del programa** (administrador): versión de esta PC, estado de la clave, publicar en 3 pasos (instalador, clave y frase, notas y obligatoria) con progreso, y las versiones publicadas.
  - Problemas comunes suma "Hay una versión nueva".
- **Para publicar una versión:** subir "version" en package.json (1.0.0 a 1.0.1), `npm run build:win`, y publicar `dist\helpdesk-ti-1.0.1-setup.exe` desde la página.
- `npm test` 123 de 123 (7 nuevas: versiones y firma).

### 2026-11-19 (PC de la oficina) - Instalador y actualizador, paso 2: instalador
- **Lista cerrada de lo que va en el instalador** (`files` de `electron-builder.yml`). Antes entraba casi todo el proyecto: **config.json con las claves, `db/respaldos/antes_033.backup` con datos personales y la carpeta `pruebas`**.
  - Ahora entra solo `out`, `package.json`, `resources`, los scripts de `db/respaldos` y `usuario_app.sql`, más las dependencias de producción.
  - Revisado en `app.asar` (22.304 archivos): nada sensible y ninguna herramienta de desarrollo.
- **Programa armado (`npm run build:unpack`, unos 4 minutos):** probado en esta PC con config.json copiado a `%APPDATA%\helpdesk-ti`. La ventana "HelpDesk TI" se abrió, el registro anotó `(instalado)` y `revisar.ps1` corrió desde `app.asar.unpacked` con todo en verde.
- **Instalador NSIS:** `dist\helpdesk-ti-1.0.0-setup.exe`, 116 MB, 1 min 30 s con `--prepackaged`.
  - De un clic y por usuario (`%LOCALAPPDATA%\Programs\helpdesk-ti`), sin permisos de administrador, para que el actualizador lo pueda correr solo.
  - El acceso directo y la lista de programas dicen "HelpDesk TI". `productName` sigue siendo helpdesk-ti, porque de él sale la carpeta de datos.
  - Al desinstalar no se borran config.json ni el registro.
- **En cada PC nueva:** instalar y copiar el config.json de esa PC a `%APPDATA%\helpdesk-ti`. Si falta, el HelpDesk lo dice y abre la carpeta.

### 2026-11-19 (PC de la oficina) - Instalador y actualizador, paso 1: config.json fuera del programa
- **Plan del actualizador (decisiones de Christopher):**
  - Las versiones nuevas llegan **por la base de datos**: el administrador sube el instalador desde la app y cada PC lo baja por su conexión.
  - Cada PC **avisa y la persona elige** "Actualizar ahora" o "Más tarde". El administrador puede marcar una versión como obligatoria.
  - Orden: 1) config.json fuera del programa, 2) instalador probado en esta PC, 3) actualizador.
- **Dónde está config.json** (`rutaConfig` en `configuracion.ts`):
  - En desarrollo, junto al código, como siempre.
  - Instalado, en `%APPDATA%\helpdesk-ti\config.json` (se puede escribir y no se borra al actualizar), o junto al .exe.
  - Antes quedaba dentro de app.asar: no se podía escribir ni lo leían los scripts.
- **Si config.json falta o está dañado**, o falta el certificado del servidor, la app ya no se cae al cargar. Muestra "Falta la configuración del HelpDesk" con la carpeta donde copiarlo y el botón "Abrir la carpeta", y lo anota en el registro de errores.
  - Probado: se quitó config.json un momento (con copia), apareció la ventana y quedó anotado. Se devolvió idéntico (mismo hash).
- **Scripts de respaldo:** `Resolve-ConfigHelpDesk` (`comun.ps1`) busca config.json junto al código, en `%APPDATA%\helpdesk-ti` o junto al .exe. Así el respaldo programado lo encuentra con el HelpDesk instalado.
- **Corregido un comentario de `configuracion.ts`** que decía que la app busca sola el servidor en la red: todavía no lo hace.

### 2026-11-19 (PC de la oficina) - Ayuda, Problemas comunes
- **Idea tomada del mismo programa de referencia** (trae su guía de "problemas comunes"). Página `pages/ProblemasComunes.tsx`, en el menú **Ayuda** para todos. "Registro de errores" sigue siendo solo del administrador.
- **14 problemas en 6 temas:** entrar al sistema, conexión, personas y tickets, Excel e informes, backup y restauración, y si algo falla.
  - Cada uno tiene sus pasos numerados y dice quién lo hace: cualquiera, el administrador o avisar a TICs.
  - Hay un buscador que no distingue tildes.
- **Los pasos usan los nombres reales de la app.** Se revisaron en el código: "Desbloquear", "Restablecer la clave", "¿No sabe la cédula? Buscar por nombre", "Asignarle un equipo de la bodega", "Registrar un equipo nuevo a su nombre", "Volver a revisar" y "Copiar para TICs". También el bloqueo de 5 minutos tras 5 intentos (032) y los respaldos de las 10:00 y las 13:30.
- **Al agregar un problema:** que los pasos digan lo que de verdad hace la app.

### 2026-11-19 (PC de la oficina) - Registro de errores de cada PC
- **Idea tomada de otro programa** (un sistema comercial de clínica dental que guarda los errores de cada cliente en un archivo). Se revisó solo su organización; no se abrieron datos de pacientes.
- **`main/registroErrores.ts`:** un archivo por mes en `userData
egistros\errores_AAAA-MM.log` (en desarrollo: `%APPDATA%\helpdesk-ti
egistros`).
  - Se guardan 6 meses y como máximo 5 MB por archivo.
  - Si no puede escribir, la app sigue funcionando.
- **Qué anota:**
  - Cada inicio, con la versión y el Windows.
  - Errores inesperados del programa (`uncaughtException` y promesas) y de la pantalla (`error` y `unhandledrejection` en `main.tsx`).
  - La pantalla que se cierra sola o se cuelga.
  - La conexión con la base que se pierde o vuelve.
  - Los errores inesperados de los canales IPC (`manejar` de `ipcSeguro.ts`) y del lector de Excel.
  - Los fallos al abrir las ventanas de backup y restauración, y lo que falta según la Revisión de esta PC.
- **Qué NO anota:** los avisos para la persona ("La cédula no existe": `new Error` simple o `RAISE EXCEPTION`, código P0001). La regla está en `esInesperado` (`shared/registroErrores.ts`).
- **Sin datos personales:** antes de escribir, `limpiarDatos` tapa correos, números de 6 dígitos o más (cédulas, teléfonos) y los valores de "Key (...)=(...)".
- **Si una pantalla falla al dibujarse** (`PantallaConError.tsx`), en vez de quedar en blanco dice "Algo falló en esta pantalla", lo anota y ofrece "Volver al inicio". Altas tiene el suyo aparte.
- **Ayuda, Registro de errores** (solo administrador): errores y avisos del mes actual y el anterior, "Copiar para TICs" y "Abrir la carpeta".
- **Probado:** al abrir la app quedó `INICIO  HelpDesk 1.0.0 (desarrollo), Windows 10.0.19045`. `npm test` 116 de 116 (4 pruebas nuevas: tapar datos, una línea por entrada y la regla de qué se anota).

### 2026-11-19 (PC de la oficina) - Backup y restauración a prueba de fallas en otras PCs
- **Pedido de Christopher:** "a prueba de fallas; no sabes qué le puede faltar a otra PC". Además, el aviso de confirmar y los mensajes más grandes.
- **Revisión de esta PC** (arriba de Backup y restauración; `db/respaldos/revisar.ps1` junta los datos y `src/shared/revisionRespaldo.ts` los pone en palabras, con 7 pruebas):
  - Revisa: los archivos del programa, PowerShell (restringido o bloqueado), las ventanas, config.json con "admin", PostgreSQL, su servicio, la conexión, la carpeta de respaldos (se puede escribir), el espacio libre, el último respaldo, la frase guardada, la tarea programada, la USB conectada y usuario_app.sql.
  - Rojo: no deja usar esa parte; el botón queda deshabilitado y dice cómo arreglarlo. Amarillo: funciona, pero conviene arreglarlo.
- **La ventana se abrió de verdad:** el script escribe un archivo de señal apenas arranca y la app lo espera hasta 30 s. Si no llega, la pantalla lo dice y explica cómo abrirlo a mano.
- **`db/respaldos/comun.ps1`**, usado por todos los scripts:
  - PostgreSQL se busca en Archivos de programa (64 y 32 bits), en el registro de Windows y en el PATH. Antes solo en C:\Program Files, y una carpeta como "18beta" hacía caer el script.
  - La carpeta de respaldos sale de config.json ("respaldo.carpeta"); si no hay, D:\Respaldos_HelpDesk si D: es un disco fijo; si no, C:\Respaldos_HelpDesk. Antes, una PC sin disco D: no respaldaba.
  - Si la carpeta o su unidad no existe, no hay error confuso: se dice que no hay respaldos.
- **Programa instalado:** los scripts iban dentro de app.asar, donde PowerShell no puede leer. Ahora van en `asarUnpack` (`db/respaldos/**` y `usuario_app.sql`) y la app los busca en app.asar.unpacked. PowerShell se abre por su ruta completa.
  - **Pendiente para el instalador:** config.json también queda dentro de app.asar (`configuracion.ts` lo busca en `app.getAppPath()`), así que en la versión instalada la revisión dirá "No se encontró config.json". Hay que decidir dónde va config.json en la PC instalada.
- **Más grandes:** el aviso "¿Abrir el asistente de restauración?" (letra 17 y 15, botones grandes) y los mensajes de "se abrió" (letra 16, 10 s). Mientras espera la ventana, el botón dice "Abriendo la ventana...".
- **Probado aquí:**
  - Revisión en 2 s, todo en verde.
  - Simulando fallas: sin config.json da "falta"; con la carpeta en una unidad que no existe da "no se puede guardar" y no muestra espacio.
  - El respaldo diario sin `-Carpeta` usó D:\Respaldos_HelpDesk.
  - Lanzados igual que la app: la señal llegó en 1,3 s (USB) y 0,8 s (asistente), y las dos ventanas se vieron.
  - `npm test` 112 de 112.

### 2026-11-18 (Laptop de Rosa) - Una sola viñeta por párrafo en el antecedente
- **Rosa vio** que al imprimir, el antecedente pegado con saltos de línea salía con una viñeta en cada línea. Ahora lleva **una viñeta por párrafo**: los saltos de línea sueltos (al pegar un texto de un PDF o de Word) se unen como texto corrido y solo una línea en blanco empieza otra viñeta. Lo mismo en las demás secciones: el párrafo queda justificado sin cortes raros y una línea en blanco empieza otro (`bloques` en `shared/informeTecnico.ts`; prueba ampliada). `npm test` sin errores. En `main`.

### 2026-11-18 (Laptop de Rosa) - El informe técnico se llena sobre la hoja
- **Pedido de Rosa:** que para llenar el informe se vea el modelo del informe, no un formulario. La pantalla de cada tipo es ahora **la misma hoja del PDF**: A4 con los márgenes de Word, logo, FUERZA AÉREA, DIRECCIÓN DE LA ADMINISTRACIÓN CENTRAL, INFORME, "Nro. [código]-2026-0001-O", "[ciudad], [fecha en palabras]", PARA, ASUNTO ". -", las 4 secciones con su viñeta, la Tabla nro. 1 con sus bordes, la revisión, la conclusión, la recomendación y la firma, en Times New Roman con los tamaños del PDF. Se escribe directo en los espacios celestes (sin bordes ni textos de ejemplo); el cargo de PARA y el de la firma se ven en mayúsculas y negrita, como salen.
- La tabla: el código sugiere equipos del inventario, EQUIPO es la pieza (o se elige en GENERAL), la X roja a la izquierda quita la fila y "Agregar equipo" suma otra. Debajo de la hoja, lo que falta y "Descargar PDF". La lógica no cambió (número automático de la 046, todos los campos obligatorios, PARA y firma recordados).
- `reportes/InformeTecnico.tsx` (sin la tabla de antd: la tabla va dibujada como en la hoja), logo copiado a `renderer/src/assets/informe/logo_informe_tecnico.png`, estilos `hoja-*` y `campo-hoja` en `main.css`. Typecheck y lint sin errores, `npm test` 105 de 105. En `main`.

### 2026-11-18 (PC de la oficina) - Las ventanas de backup y restauración no se abrían desde la app (arreglado)
- **Problema:** al pulsar "Sacar un respaldo y copiarlo a la USB", la app avisaba que se estaba haciendo, pero no aparecía nada y no se sacaba ningún respaldo.
- **Causa:** con `spawn(..., { detached: true })`, PowerShell se cerraba solo al instante en esta PC.
  - Se probó con un script mínimo: con `detached` (con y sin ventana oculta) murió las 3 veces; sin `detached` quedó vivo.
- **Arreglo (`abrirScript` en `main/restaurar.ts`):** un PowerShell corto, sin ventana, corre `Start-Process` (con los argumentos en `-EncodedCommand`). Ese deja el script como programa independiente y termina; si no termina con código 0, la pantalla lo dice.
- **Probado lanzándolo igual que la app:** "Copiar respaldos a la USB" y "Restaurar el HelpDesk" aparecieron VISIBLES a los 3 segundos, y salió el respaldo `HelpDesk_2026-11-18_0946`.

### 2026-11-18 (PC de la oficina) - Backup y restauración en una sola opción
- **Pedido de Christopher:** "Respaldo en USB o disco" pasó a llamarse **Hacer Backup externo** y se unió con Restaurar sistema en una sola opción del menú, **Actualizar la base, Backup y restauración** (`pages/admin/BackupYRestauracion.tsx`, ruta `/backup`).
  - Arriba va Hacer Backup externo (lo de cada semana) y abajo Restaurar sistema (solo si algo falla), cada una con su botón al principio.
  - El botón de la pantalla de inicio (sin conexión) no cambia.

### 2026-11-18 (PC de la oficina) - Lector de Excel: a veces devolvía los textos vacíos (arreglado)
- **Lo reportó Rosa:** `plantillaEquiposExcel.test.ts` fallaba 1 de cada 4 veces. Aquí falló 3 de 20, y leyendo el mismo archivo 50 veces seguidas, **45 de 50**: el lector entregaba todos los textos vacíos y los títulos "no se encontraban".
- **Causa:** Excel y ExcelJS guardan las hojas ANTES de la lista de textos (`xl/sharedStrings.xml`). El lector por partes de ExcelJS (`WorkbookReader`), con ese orden, a veces no resolvía los textos.
  - **Afectaba también a Actualizar escalafón**, que usa el mismo lector. Probablemente explica el error del 16/11: "La fila 1 parece la de títulos, pero le falta: NOMBRES, SEXO, GRADO".
- **Arreglo (`tablaExcel.ts`, `conTextosPrimero`):** antes de leer, se rearma el .xlsx en memoria con JSZip, sin comprimir. Primero van el índice, las relaciones, el libro y la lista de textos, y después las hojas. Con eso el lector no tiene que esperar nada.
  - `jszip` 3.10.2 pasa a ser dependencia directa en `package.json` (ya venía con ExcelJS).
- **Resultado:** 0 de 50 lecturas fallidas (unos 19 ms por archivo de 300 filas) y la prueba de la plantilla 20 de 20. Prueba nueva: el mismo archivo leído 25 veces seguidas. `npm test` 105 de 105, tres veces.
- **Base de la oficina:** de la 001 a la **046** (la 046 es de Rosa, el número automático de los informes técnicos; respaldo antes: `antes_046_...`).

### 2026-11-18 (PC de la oficina) - Respaldo en USB o disco desde la app
- **Actualizar la base, Respaldo en USB o disco** (`pages/admin/RespaldoUsb.tsx`, solo administrador y solo en la PC servidor): un botón saca un respaldo en ese momento y lo copia, con los que falten, a la memoria o disco conectado.
- **`copiar_a_usb.ps1`** (el de `Copiar respaldos a USB.bat`):
  - `-RespaldarAntes` corre `respaldo.ps1` y comprueba que salió un archivo nuevo.
  - Sus ventanas salen adelante (`TopMost` y una ventana dueña invisible).
- **`main/restaurar.ts`:** `abrirScript` común para el asistente de restauración y este (sin `windowsHide`, espera el evento `spawn`). IPC `respaldo:usb` con `exigirAdministrador`.
- **Probado:** la ventana "Copiar respaldos a la USB" aparece VISIBLE a los 3 segundos y salió el respaldo `HelpDesk_2026-11-18_0923`. Sin USB conectada pide elegir la carpeta; no se probó con una USB real.

### 2026-11-18 (Laptop de Rosa) - Número automático de los informes técnicos (migración 046)
- **Pedido del ingeniero (por Rosa):** el número del informe es automático y seguido; el código de antes es manual. Con el número del modelo, FA-JI-H-2026-0105-O, Rosa decidió: **FA-JI-H** lo escribe el técnico; el **año** sale de la fecha del informe; el **número** (4 cifras) lo pone la base, **desde 0001 cada año**, solo para los informes técnicos (no lo comparten otros documentos); y **"-O"** al final. El primer informe de la app es el 0001 (no sigue la cuenta de los que se hicieron a mano).
- **Migración 046** `046_numero_informe_tecnico.sql`: `numeracion_informes` (último número de cada año, con la fila bloqueada al apartar, como la 034) e `informes_tecnicos` (cada número usado con su código, asunto, PC y fecha; el código solo letras, cifras y guiones en mayúsculas). `emitir_informe_tecnico(anio, codigo, asunto, pc)` aparta y anota; `proximo_informe_tecnico(anio)` dice cuál sería el siguiente sin apartarlo. `usuario_app.sql`: `helpdesk_app` ejecuta las dos y lee las tablas. 2 pruebas nuevas (seguidos en el año y desde 1 en otro año; código en mayúsculas y código raro rechazado).
- **App:** `datos/informes.ts`; `informeTecnicoPdf` propone el nombre del archivo con el próximo número y **aparta el número recién cuando se elige dónde guardar** (un informe cancelado no gasta número; si otra PC guardó antes, lleva el siguiente). Canal `reportes:proximo-informe` y `window.api.proximoInformeTecnico`. `numeroInforme()` en `shared/informeTecnico.ts` arma "FA-JI-H-2026-0001-O" (1 prueba nueva).
- **Pantalla:** "Número del informe" pasa a **"Código"** (en mayúsculas, se recuerda en la PC como PARA y la firma) y debajo dice "Número del informe: FA-JI-H-2026-0001-O", que se actualiza al cambiar el código o el año de la fecha y después de guardar.
- Base de la laptop: respaldo `HelpDesk_prueba_respaldo-antes-de-migracion-046_2026-11-18.dump`; aplicadas la 046 y `usuario_app.sql` (001 a 046). Comprobado como `helpdesk_app` en una transacción deshecha (próximo 1, emite 1 y 2, próximo 3). Typecheck y lint sin errores, `npm test` 104 de 104, `npm run test:db` 130 de 130. En `main`.
- **En la oficina y en casa:** aplicar la 046 con `PGCLIENTENCODING=UTF8` y después `usuario_app.sql`. Sin la 046 no se puede descargar el informe técnico.
- **Para Christopher:** `plantillaEquiposExcel.test.ts` ("lee la plantilla llenada y sus filas pasan la revisión") sigue fallando a veces en la laptop de Rosa después del arreglo del 17-nov (1 de cada 4 corridas).

### 2026-11-18 (PC de la oficina) - Restaurar sistema desde la app
- **Pedido de Christopher:** que quien se quede con el sistema, sin ser técnico, pueda recuperar el último respaldo desde la app, como "Actualizar escalafón".
- **Actualizar la base, Restaurar sistema** (`pages/admin/RestaurarSistema.tsx`, solo administrador):
  - Explica en 3 pasos qué va a pasar y avisa que lo registrado después del respaldo no estará.
  - Muestra los 10 respaldos más recientes con la fecha en palabras.
  - Abre el asistente con ventanas (`asistente_restaurar.ps1`, el mismo de `Restaurar HelpDesk.bat`).
- **Pantalla de inicio** (`components/RestaurarDesdeInicio.tsx`): si no hay conexión con la base (dañada, no se puede iniciar sesión), aparece "Restaurar el sistema". Ahí el asistente se abre con `-PedirFrase`: pide siempre la frase del respaldo, aunque la PC la tenga guardada.
- **Solo en la PC servidor** (`main/restaurar.ts`): la que tiene la sección `admin` en `config.json` y el asistente. En las PCs de los técnicos no aparece.
  - IPC `restaurar:disponible`, `restaurar:respaldos` (administrador) y `restaurar:abrir`. Desde el menú pide administrador; desde el inicio, que de verdad no haya conexión (`estaConectado` en `conexion.ts`).
  - El asistente se abre aparte (`spawn` desacoplado) y cierra la app antes de cambiar la base.
- **Pendiente para el instalador:** `electron-builder.yml` tiene que llevar `db/respaldos` (asistente, `cifrado.ps1`) y `usuario_app.sql` como recursos. Hoy la ruta es la del proyecto (`app.getAppPath()`), válida en desarrollo.
- No se pulsó el asistente desde la app. Ensayar con TICs.
- **Corrección (Christopher: "no se puede abrir el asistente"):**
  - Abierto desde la app, Windows dejaba las ventanas del asistente detrás. Ahora todas son `TopMost` (los avisos también, con una ventana dueña invisible).
  - La app espera el evento `spawn` y muestra el error si no arranca.
  - El asistente anota "ASISTENTE Se abrió..." en `respaldos.log`.
  - El botón pasó arriba de la página.
- **Segunda corrección (seguía sin verse):** la app lanzaba PowerShell con `windowsHide: true`. Windows aplica "oculto" a la primera ventana del programa, que es la lista de respaldos, así que el asistente quedaba abierto pero invisible. Ahora va con `windowsHide: false` (la consola la esconde `-WindowStyle Hidden`).
  - Comprobado buscando la ventana con `EnumWindows`: "Restaurar el HelpDesk" aparece VISIBLE a los 3 segundos.
  - Antes se había comprobado mal: se miraba el título de la consola y no el de la ventana del asistente.

### 2026-11-18 (PC de la oficina) - Plan de respaldos con un solo disco; restaurar sin saber de bases de datos
- **Situación:** la PC servidor tiene un solo disco y los respaldos estaban en el mismo D:. Un disco dañado, un virus o un robo se llevarían la base y los respaldos juntos. Plan **3-2-1**: la copia local, una copia automática en otra PC de la red (`respaldo.copiaEn`, **pendiente: que TICs diga qué carpeta compartida usar**) y una copia semanal en USB que no queda conectada.
- **Respaldo dos veces al día:** a las 10:00 y a las 13:30 (`programar_respaldo.ps1`, ya registrado en la oficina). Si la PC está apagada, se hace al encenderla.
  - Se registró también la **prueba de restauración** automática cada 4 semanas (estaba en el plan del 2026-10-28, pero no estaba registrada en esta PC). La primera es el lunes 23/11 a las 14:00.
- **`Restaurar HelpDesk.bat`** (`db/respaldos/asistente_restaurar.ps1`): asistente con ventanas para alguien que no sabe de bases de datos.
  1. Elegir el respaldo de una lista con la fecha en palabras, o buscarlo en otra carpeta o USB.
  2. La frase: la guardada en la PC o, si no hay, se pide.
  3. Se restaura aparte y se muestra qué trae (tickets, equipos, personas y el último ticket).
  4. Al confirmar: se cierra la app, se cortan las conexiones, la base en uso **se guarda** como `HelpDesk_antes_restaurar_FECHA` (bloqueada para conexiones) y la restaurada pasa a ser `HelpDesk`.
  5. Se corre `usuario_app.sql`. Si el usuario de la app no existe (PC nueva), se pide su clave.
  6. Queda anotado en `respaldos.log`.
- **Probado con el respaldo real** en bases descartables: descifrado, `pg_restore --no-owner --no-acl`, permisos y cambio de nombres. La prueba encontró dos fallas, ya corregidas:
  - El PowerShell de Windows quita las comillas dobles al pasar argumentos: "HelpDesk" llegaba como helpdesk, que es otra base. Se escapan con `\"`.
  - Los avisos de PostgreSQL por la salida de errores cortaban el script con `ErrorActionPreference Stop`.
- **`Copiar respaldos a USB.bat`** (`db/respaldos/copiar_a_usb.ps1`): copia a `<USB>\Respaldos_HelpDesk` los respaldos que faltan, comprueba cada copia con su huella (hash), deja 90 días y lo anota. No se probó con una USB de verdad.
- `restaurar.ps1` ya no exige la clave en `config.json`: usa `pgpass.conf`.
- **Pendiente:**
  - La carpeta compartida para `copiaEn`.
  - Un aviso en la app para el administrador si el último respaldo es viejo o si falló la copia.
  - La guía impresa de restauración para TICs.
  - Ensayar una restauración completa en otra PC.

### 2026-11-18 (Laptop de Rosa) - Laptop con la 045
- `git pull` con lo de Christopher del 17-nov (tickets recientes en Consulta y Modificación; migración 045, TAG del OCS Inventory y correo de la persona). Respaldo `HelpDesk_prueba_respaldo-antes-de-migracion-045_2026-11-18.dump`; aplicadas la 045 y `usuario_app.sql`. La laptop queda de la 001 a la 045. Typecheck sin errores, `npm test` 103 de 103, `npm run test:db` 128 de 128.

### 2026-11-17 (PC de la oficina) - Migración 045: TAG del OCS Inventory y correo de la persona (solo la base)
- **TAG del OCS Inventory:** es la cédula de quien usa el equipo. En los 200 PC que ya tienen el agente se olvidaron de ponerlo, así que desde ahora se pide al ingresar un equipo.
  - `equipos.tag_ocs` guarda 10 cifras (`tag_de_equipo` le devuelve el cero de adelante).
  - `ingresar_equipo` y `editar_equipo` lo guardan, y `ficha_equipo` lo compara para el historial.
- **`personal.correo` vuelve, solo como dato:** sin avisos ni envíos (se había quitado en la 030).
  - Se llenó con los correos de la ficha de los equipos (la matriz).
  - Se cambia con `guardar_correo()`, que lo anota en `personal_historial`.
- `test:db` 128 de 128. **Base de la oficina:** de la 001 a la 045 (respaldo antes: `antes_045_...`). Casa y Rosa: aplicar la 045 y después `usuario_app.sql`.
- **PENDIENTE en la app (no se hizo):**
  - Campo "TAG (OCS Inventory)" en el formulario del equipo: obligatorio si el custodio es una persona, con su cédula ya puesta. Mostrarlo en la ficha, en el panel y en el Reporte de equipos (columna nueva en `columnasEquipo.ts`).
  - Correo de la persona en Altas: `Persona.correo` en `buscarPersonaPorCedula`, campo en el formulario y guardado con `guardar_correo` en "Actualizar datos".

### 2026-11-17 (PC de la oficina) - Tickets recientes en Consulta y Modificación
- **Pedido de Christopher:** que aparezcan los recientes para no tener que buscar siempre por cédula.
- **`components/TicketsRecientes.tsx`:** los 10 últimos tickets registrados (N.º, fecha, solicitante, estado y problema). Se ve mientras no se buscó a nadie y se actualiza cuando cualquier PC registra o cambia un ticket.
  - En **Consulta**, "Ver" abre la orden de trabajo.
  - En **Modificación**, "Modificar" abre la orden para modificarla.
  - El doble clic en la fila hace lo mismo.
- IPC nuevo `consulta:recientes` (`ticketsRecientes` en `datos/consulta.ts`), con `exigirSesion`: lo usan técnicos y administradores. `reportes:tickets` es solo del administrador y los técnicos habrían visto la lista vacía.

### 2026-11-17 (Laptop de Rosa) - Laptop con la base de la oficina y los 316 equipos
- Se bajó el Release `respaldo-2026-11-16` (`HelpDesk_2026-11-16.7z`) a `DocumentosHelpDesk respaldos
espaldo-oficina-2026-11-16` y se instaló 7-Zip (`winget install 7zip.7zip`). La extracción se abrió con la ventana de 7-Zip, donde Rosa escribió la clave (no pasó por el chat ni quedó anotada).
- Respaldo antes: `HelpDesk_prueba_respaldo-antes-de-restaurar-oficina_2026-11-17.dump`. Se restauró en `HelpDesk_prueba_respaldo` (la que usa la app) y se corrió `usuario_app.sql`: **8.113 personas, 316 equipos, 9 tickets**, de la 001 a la 043. Los tickets de prueba que tenía la laptop se reemplazaron por los de la oficina.
- El `.backup` sin cifrar se borró; queda solo el `.7z` cifrado.
- `npm test` 99 de 99, `npm run test:db` 126 de 126.
- Después llegó la **044** de Christopher (`044_con_responsable`): respaldo `HelpDesk_prueba_respaldo-antes-de-migracion-044_2026-11-17.dump`, aplicada con `usuario_app.sql`. La laptop queda de la 001 a la 044; `npm test` 103 de 103 y `npm run test:db` 126 de 126.

### 2026-11-17 (PC de la oficina) - Formato del Excel de equipos
- **Pedido de Christopher:** el texto se tapaba y las celdas no tenían el ancho correcto.
- **Hoja Equipos:**
  - Cada columna tiene el ancho de su texto más largo (tope de 60, y lo que pasa se ajusta en varias líneas).
  - El título, los filtros y el total van cada uno en una sola celda, sin ajustar, y se extienden hacia la derecha. Combinados sobre el ancho de la tabla, con pocas columnas se veían cruzados por la cuadrícula (lo vio Christopher en el Excel de DIRACE).
  - Bordes finos en toda la tabla, encabezado en negrita y centrado.
  - Al imprimir, horizontal y del ancho de la hoja.
- **Hoja Resumen:** el mismo formato.
- Se revisó en el Excel de la oficina con un archivo de muestra con datos inventados.

### 2026-11-17 (PC de la oficina) - La situación ASIGNADO se llama CON RESPONSABLE (migración 044)
- **Pedido de Christopher.** La **044 `044_con_responsable.sql`** solo cambia el nombre que devuelve `situacion_equipo`. La situación se calcula y no se guarda, así que no hay datos que convertir.
- La app (tipos, Panel de equipos, Reporte de equipos, Excel y PDF) dice "CON RESPONSABLE" y la cifra se llama "Con responsable".
- **Base de la oficina:** de la 001 a la 044 (respaldo antes: `antes_044_...`). Casa y Rosa: aplicar la 044 y después `usuario_app.sql`.
- **Prueba intermitente arreglada:** `plantillaEquiposExcel.test.ts` fallaba de vez en cuando porque, en Windows, leía el Excel antes de que `xlsx.writeFile` terminara de escribirlo. Ahora escribe el archivo completo con `writeBuffer` (7 corridas seguidas sin fallas).
- `test:db` 126 de 126; `npm test` 103 de 103.

### 2026-11-17 (PC de la oficina) - Reporte de equipos: elegir las columnas
- **Pedido de Christopher:** sacar, por ejemplo, la directoría y los equipos con solo la RAM, solo el disco, solo el procesador o los 3.
- **`shared/columnasEquipo.ts`:** las 23 columnas posibles, en 5 grupos (Identificación, Características, Red, Quién lo tiene, Dónde está). Las usan la pantalla y el proceso principal, así la vista previa y el archivo no se desfasan.
- **Reporte de equipos:** recuadro nuevo "2. Qué columnas", con casillas por grupo y los atajos Todas, Básico y Solo hardware. **Empieza sin ninguna marcada** y no recuerda la vez anterior (Christopher: quien imprime marca solo lo que quiere, por ejemplo DIRACE con procesador, disco y RAM). Sin columnas no se descarga.
  - La vista previa muestra solo esas columnas.
  - El Excel y el PDF salen con ellas.
  - La hoja Resumen del Excel cuenta los equipos por cada columna elegida que se puede contar (por ejemplo, RAM: 4 GB, 8 GB...).
  - En el PDF la letra baja si hay muchas columnas.
- `npm test` 103 de 103.
- **Ajustes del mismo día:**
  - **Nada viene marcado:** ni las columnas ni la situación (vacío es todas). Se quitó el aviso azul de las columnas.
  - **Se borró TIC-00316** (respaldo antes: `antes_borrar_TIC-00316_...`). No era un equipo: era la fila de nota "280 EQUIPOS INFORMADOS DESDE LA DIRACE" de la matriz, sin ningún dato.
  - Quedan **315 equipos**. El siguiente código TIC es el TIC-00317, porque los códigos no se reutilizan.

### 2026-11-17 (Laptop de Rosa) - Informe técnico: Cambio o Daño de Memoria RAM
- **Pedido de Rosa:** un tipo más, **Cambio o Daño de Memoria RAM**, con su imagen (`renderer/src/assets/informe/memoria_ram.png`, 148 x 148 px). Va después de Mainboard, con las otras piezas internas; en la tabla la pieza es MEMORIA RAM, y en GENERAL también se puede elegir.
- Ahora son 8 tipos y GENERAL: los cuadros van **3 por fila** en pantallas anchas (antes 4), así quedan 3 filas completas. Typecheck y lint sin errores. En `main`.

### 2026-11-17 (Laptop de Rosa) - Número de página del informe técnico en Arial 11
- **Pedido de Rosa:** el "1 de 2" de abajo va en **Arial 11**, como el documento de Word (antes Arial de 9 px). En el `footerTemplate` de `informeTecnicoPdf` (`main/reportes.ts`). Comprobado con un PDF hecho con el mismo Electron de la app: sale centrado abajo, del tamaño del cuerpo, en cada hoja. En `main`.

### 2026-11-17 (Laptop de Rosa) - Interlineado sencillo en el informe técnico
- **Pedido de Rosa:** interlineado 1,0, como en el Word de TICs. En Word, el sencillo con Times New Roman equivale a una altura de línea de 1,15 veces la letra (Word suma el espacio de la fuente); con 1,0 exacto quedaría más apretado que el documento. Queda `line-height: 1.15` para todo el informe (antes 1,35 en los párrafos y 1,3 en la firma). `shared/informeTecnico.ts`. Muestra en PDF revisada; las 4 pruebas pasan. En `main`.

### 2026-11-17 (Laptop de Rosa) - Márgenes del informe técnico como en Word
- **Pedido de Rosa:** los márgenes del documento de Word de TICs: **2,5 cm arriba y abajo, 3 cm a la izquierda y a la derecha**. En `informeTecnicoPdf` (`main/reportes.ts`, en pulgadas: cm / 2,54) y en el `@page` del HTML (`shared/informeTecnico.ts`).
- Con la muestra se vio que el título "4. RECOMENDACIÓN" quedaba solo al final de la hoja 1 y su texto en la 2: ahora un título de sección (y "Tabla nro. 1") nunca queda separado de lo que sigue (`break-after: avoid`).
- Muestra en PDF revisada. Typecheck sin errores y las 4 pruebas del informe pasan. En `main`.

### 2026-11-17 (Laptop de Rosa) - Logo propio de los informes técnicos
- **Pedido de Rosa:** el informe técnico lleva el logo que usa TICs en esos informes (FAE con alas y la bandera, en el círculo dorado), no el sello de los otros reportes. Archivo `resources/logo_informe_tecnico.png` (primero una versión de 159 x 174 px; Rosa mandó después la definitiva, que se recortó al contorno del logo: 136 x 134 px), que va dentro del programa instalado (`?asset`, como los logos de la orden de trabajo). Solo lo usa `informeTecnicoPdf` en `main/reportes.ts`; los demás reportes siguen con el sello de la base.
- Muestra revisada. Typecheck y lint sin errores. En `main`.

### 2026-11-17 (Laptop de Rosa) - Informe técnico con los tamaños de letra del documento de Word
- **Pedido de Rosa:** la letra del informe técnico impreso se veía pequeña. Con las capturas del documento de Word de TICs, en Times New Roman y en puntos: encabezado (DIRECCIÓN DE LA ADMINISTRACIÓN CENTRAL, INFORME, Nro. y fecha) **12**; PARA, ASUNTO, títulos de sección, párrafos y firma **11**; tabla de equipos **10**. Después Rosa pasó los tamaños exactos de las dos primeras líneas: **"FUERZA AÉREA" 19** y **"DIRECCIÓN DE LA ADMINISTRACIÓN CENTRAL" 14**; el resto del encabezado (INFORME, Nro. y fecha) sigue en 12.
- Antes eran píxeles (12 px el cuerpo, unos 9 pt). Sangrías un poco más anchas para el texto más grande. `shared/informeTecnico.ts`; las 4 pruebas siguen pasando. Muestra en PDF revisada. En `main`.

### 2026-11-16 (Laptop de Rosa) - Informe técnico sin textos de ejemplo y con todos los campos obligatorios
- **Pedido de Rosa:** quitar las letras grises de ejemplo y que todos los campos se llenen. Se quitaron los textos de ejemplo de dentro de los campos y las ayudas de abajo. El cuadro de debajo de la tabla tiene ahora el título "Revisión del equipo" (primero decía también "(va debajo de la tabla)"; Rosa pidió quitarlo el 2026-11-17).
- **Todos obligatorios:** número, ciudad, fecha, PARA (nombre y cargo), asunto, antecedente, desarrollo, cada fila de la tabla (código, equipo, marca y modelo, novedad), la revisión, la conclusión, la recomendación y la firma (nombre, grado y cargo). "Descargar PDF" no se activa hasta que estén todos y abajo dice cuáles faltan. El proceso principal también lo revisa ("Llene todos los campos del informe y de la tabla").
- Typecheck y lint sin errores, `npm test` 99 de 99. En `main`.

### 2026-11-16 (Laptop de Rosa) - Informe técnico con el diseño del modelo de TICs, en PDF
- **Pedido de Rosa:** el informe técnico con el diseño del modelo que usa TICs (Rosa lo tiene como "Informe Tecnico.pdf", con nombres reales: no se copiaron al repo). El mismo diseño para los 7 tipos y para GENERAL, que lleva la tabla con todos los equipos.
- **Partes del PDF**, como el modelo: sello de la FAE, "FUERZA AÉREA", "DIRECCIÓN DE LA ADMINISTRACIÓN CENTRAL", INFORME subrayado, "Nro. ...", "Quito D.M., 20 de octubre del 2026", PARA (nombre y cargo en mayúsculas), ASUNTO ("... . -"), 1. ANTECEDENTE (viñetas), 2. DESARROLLO (párrafo, **Tabla nro. 1** con ORD., CÓDIGO DEL BIEN, EQUIPO, MARCA / MODELO y NOVEDAD, y el párrafo de la revisión), 3. CONCLUSIÓN, 4. RECOMENDACIÓN, la firma (nombre, grado y cargo) y "1 de 2" abajo. Letra Times, A4.
- **`shared/informeTecnico.ts`** arma el HTML (con 4 pruebas: fecha en palabras, filas numeradas, partes del modelo y texto escapado, nombre del archivo). `main/reportes.ts` `informeTecnicoPdf`, canal `reportes:informe-tecnico` (solo administrador; los textos se revisan y recortan en el proceso principal) y `window.api.informeTecnicoPdf`.
- **Pantalla** (`reportes/InformeTecnico.tsx`): al elegir un cuadro aparece el formulario con esas partes. En los 7 tipos, la columna EQUIPO ya dice la pieza (FUENTE DE PODER, DISCO DURO...); en GENERAL cada fila elige su pieza. "Agregar equipo" suma filas. El código sugiere equipos del inventario y al elegir uno llena la marca y el modelo. Desde un ticket NO SOLUCIONADO, la primera fila ya trae su equipo. "Descargar PDF" se activa cuando están el número, PARA, el asunto, cada fila con código, equipo y novedad, y quién firma; abajo dice qué falta. PARA y la firma se recuerdan en esa PC (`localStorage`) para el próximo informe.
- No cambia la base. Typecheck sin errores, lint 0 errores, `npm test` 99 de 99.
- **Para Christopher:** `src/main/plantillaEquiposExcel.test.ts` ("lee la plantilla llenada y sus filas pasan la revisión") falla a veces en la laptop de Rosa (1 de cada 5 corridas): "Este archivo no es la plantilla de equipos del HelpDesk". No tiene que ver con el informe.

### 2026-11-16 (Laptop de Rosa) - Laptop al día con la 041, 042 y 043
- `git pull` con lo de la oficina del 16-nov (panel de equipos, código TIC, reporte de equipos, Altas con panel deslizable).
- Base de la laptop (`HelpDesk_prueba_respaldo`): respaldo `HelpDesk_prueba_respaldo-antes-de-migraciones-041-a-043_2026-11-16.dump`; aplicadas la 041, la 042 y la 043 con `PGCLIENTENCODING=UTF8` y después `usuario_app.sql`. Queda de la 001 a la 043, con sus 8.113 personas y **sin los 316 equipos** de la oficina (para tenerlos: el respaldo cifrado `respaldo-2026-11-16` del Release, que necesita 7-Zip y la clave de Christopher).
- Typecheck sin errores, `npm test` 95 de 95, `npm run test:db` 126 de 126.

### 2026-11-16 (PC de la oficina) - Respaldo cifrado para la PC de casa
- `pg_dump` de la oficina (de la 001 a la 043, con los 316 equipos), cifrado con 7-Zip en **AES-256 con los nombres cifrados** (`HelpDesk_2026-11-16.7z`). La clave la escribió Christopher en la ventana de PowerShell; no se anota en ningún lado.
- Subido como **Release** `respaldo-2026-11-16` del repositorio privado, no al historial de git. La copia sin cifrar se borró.
- Se borraron también los archivos temporales con cédulas que se usaron para cruzar la matriz.

### 2026-11-16 (PC de la oficina) - Reporte de equipos
- **Control de equipos, Reporte de equipos** (`pages/admin/equipos/ReporteEquipos.tsx`, solo administrador), como "Reporte personalizado" de tickets:
  1. **Qué equipos:** filtros por situación (por defecto, los que están en uso), reparto, directoría, tipo, propiedad, conexión, Directorio Activo y búsqueda libre.
  2. **Lo que lleva:** la línea en palabras, las cifras por situación y la lista.
  3. **Descargar:** en Excel (`equiposExcel`, con todos los datos y la hoja Resumen) o en PDF (`equiposPdf`, A4 horizontal con el sello, las columnas principales y las firmas).
- IPC `reportes:equipos`: la pantalla manda los números de los equipos filtrados y la línea que dice qué lleva.

### 2026-11-16 (PC de la oficina) - Carga única de los equipos del edificio; informe en Excel
- **Equipos de prueba borrados** (PRUEBA-001 a 003 y uno ingresado a mano, con sus movimientos y su historial). Respaldo antes: `antes_borrar_equipos_prueba_...`. Como no se había pegado ningún código TIC, la numeración volvió a empezar.
- **Carga única de la matriz** (respaldo antes: `antes_carga_matriz_...`): `Descargas\Plantilla equipos - desde la matriz.xlsx` se cargó por el mismo camino que la plantilla (revisión y `ingresar_equipo`, en una sola transacción), con el usuario "CARGA INICIAL (matriz del edificio)".
  - **316 equipos, de TIC-00001 a TIC-00316:** 315 asignados y 1 en la bodega.
  - 182 con código del bien, 307 con directoría, 281 con conexión y 224 con Directorio Activo.
- **Decisión de Christopher: no habrá más cargas de equipos.** Los equipos nuevos y los cambios se hacen a mano: Panel de equipos (ingresar, corregir, movimientos) y Altas (registrar uno nuevo o asignar de la bodega).
  - Se quitaron la pantalla "Cargar plantilla", su ruta y los canales para descargar, revisar y cargar la plantilla.
  - Quedan `shared/plantillaEquipos.ts` (lista de tipos y la revisión, con sus pruebas) y `main/plantillaEquiposExcel.ts`, como registro de esa carga.
  - El escalafón del personal **sigue** actualizándose con su Excel.
- **Informe de equipos en Excel** (Panel de equipos, botón "Descargar en Excel", solo administrador; `equiposExcel` en `reportes.ts`, IPC `panel-equipos:excel`):
  - Hoja Equipos: los equipos con la búsqueda y el filtro que se ven, con todos sus datos, títulos fijos y filtros de Excel.
  - Hoja Resumen: cuántos hay por situación, directoría, tipo, propiedad, sistema operativo, RAM, conexión y Directorio Activo.
- **Pendiente:** a qué directoría van ABASTOS (4 equipos) y "COMPRAS PUBLICAS" (3 equipos). Se corrigen a mano en el panel.

### 2026-11-16 (PC de la oficina) - Código TIC (migración 043) y la matriz de equipos del edificio
- **Matriz recibida** (`Descargas\matriz_principal_COMPLETA.xlsx`, con datos personales: **no va a git**). Hoja "MATRIZ ENTREGAR": 321 equipos, títulos en las filas 7 y 8.
  - Cédulas que están en el escalafón: 315.
  - CPU con código del bien: 201. Sin código ni serie: 117.
  - Monitor, mouse y teclado con su propio código.
  - Se revisaron solo títulos y conteos.
- **Decisiones de Christopher:**
  - TICs quiere su propio código para controlar los equipos: el sistema genera el **código TIC**, en formato `TIC-00001`.
  - Solo se registra el PC, sin periféricos.
  - Los códigos repetidos se quitan y se revisan.
- **043 `043_codigo_tic.sql`:**
  - `equipos.codigo_tic`: correlativo, único y que no se puede cambiar (disparador). Los equipos que ya existían lo recibieron en orden.
  - Ingresar y corregir ya no exigen el código del bien ni la serie; si se escriben, siguen sin repetirse.
  - `equipos.conexion` (CABLE, WIFI o SIN RED) y `equipos.directorio_activo` (AGREGADO o PENDIENTE).
- **App:**
  - El código TIC se ve en el panel (columna y ficha), en las tarjetas de Altas y en el acta. Se busca por él.
  - Los tickets se unen al equipo por el código del bien o por el TIC (Altas anota el TIC si no hay código del bien).
  - Formulario y plantilla con Conexión y Directorio Activo (la plantilla ahora tiene 23 columnas).
- **Convertidor de la matriz** (script de Python fuera del repositorio, en la carpeta temporal de la sesión): pasa la matriz a nuestra plantilla, normalizada.
  - **Custodio:** la cédula como custodio y el reparto del escalafón; si la cédula no consta, el nombre y COMG (el reparto más común).
  - **Normalización:** RAM "4 GB", disco "SSD 480 GB", procesador sin (R)/(TM), MAC con dos puntos, propiedad corregida.
  - **Directoría y sección:** la dirección se lleva a la abreviatura del catálogo y la sección se reconoce por el comienzo de la palabra. ABASTOS y "COMPRAS PUBLICAS" sola quedan sin directoría, para que decida Christopher.
  - **Repetidos:** el mismo equipo anotado varias veces (misma persona, código e IP) se carga una sola vez (5 filas). Los códigos o series repetidos entre personas distintas se quitan y van a la hoja "Para revisar".
  - **Resultado:** `Descargas\Plantilla equipos - desde la matriz.xlsx` con **316 equipos**. Pasó la revisión de la app con 0 errores; 132 quedan solo con el código TIC. **Todavía no se cargó.**
- **Base de la oficina:** de la 001 a la 043 (respaldo antes en `antes_043_...`).
- `test:db` 126 de 126; `npm test` 95 de 95.
- **Casa y Rosa:** aplicar la 041, la 042 y la 043 en orden y después `usuario_app.sql`.

### 2026-11-16 (PC de la oficina) - Altas: equipos de la persona en un panel deslizable; entrega desde la bodega
- **Equipos asignados en Altas** (`components/EquiposAsignados.tsx`):
  - En el formulario hay un aviso con cuántos equipos tiene ("2 equipos asignados" o "No tiene equipos asignados"), el botón "Ver y elegir el equipo" y el enlace "Asignar o registrar otro equipo".
  - Los equipos se ven en un **panel que se desliza desde la derecha encima de Altas**, sin cambiar la pantalla del ticket. Es flotante, de 520 o 620 px, con esquinas redondeadas y botón Regresar. Se abre solo si la persona tiene equipos y cada vez vuelve a leer la lista.
  - Una tarjeta por equipo con todos sus datos; lo que falta sale con "Falta". **Se hace clic en la tarjeta para seleccionarla** y en el pie aparecen "Ingresar este equipo a TICs" y "Corregir datos" (el formulario del Panel de equipos). Al ingresarlo, en el paso 2 sale elegido y marcado que deja el equipo (salvo los últimos días del año).
  - Otras opciones: otro equipo del inventario, ninguno, **asignarle uno de la bodega** (`AsignarDeBodega.tsx`: cambio de custodio desde BODEGA TICS, con acta) o registrarle uno nuevo (`EquipoRapido`).
- **CampoCedula:** mientras se busca por nombre, el campo de la cédula se esconde. Al elegir a la persona vuelve con su cédula.
- **Altas:** "Generar ticket" y "Cancelar" pasan al final del formulario; arriba no se veían al bajar.
- **`Abrir HelpDesk.bat`:** ahora también cierra una app que haya quedado abierta (falta memoria en la oficina) y corre `npm install` si no está `node_modules`.
- **Datos de prueba en la base de la oficina** (borrarlos antes del uso real): equipos PRUEBA-001 y PRUEBA-002 a nombre de una persona del escalafón, y PRUEBA-003 en la bodega, con sus movimientos.
- "Registrar ticket" del paso 2 también pasó al final del formulario (pedido de Christopher).

### 2026-11-16 (PC de la oficina) - Panel de equipos, paso 4: acta de entrega-recepción
- **`main/actaEntrega.ts`:** el acta de un movimiento del panel, en PDF A4 (`actaPdf` en `reportes.ts`). Tiene el mismo encabezado y la misma marca de agua que la orden de trabajo, el N.º del acta (el del movimiento), un párrafo con la fecha y quién entrega y quién recibe (con su cédula si la tiene), una tabla con los datos del equipo y el motivo, y las firmas de entrega, recibe y técnico de TIC.
- **Título y partes según el movimiento** (`partesDelActa`):
  - Ingreso: entrega el Departamento de TIC.
  - A reparación y baja: recibe TIC.
  - Reparado: TIC devuelve el equipo.
- **En el panel:**
  - Después de cada movimiento se ofrece imprimir el acta. Es opcional (decisión de Christopher).
  - En la ficha, cada movimiento tiene "Imprimir acta".
  - IPC `panel-equipos:acta`, con `exigirSesion`.
- `npm test` 94 de 94 (2 nuevas). Se revisó un acta de muestra en A4.
- **Con esto quedan hechos los 4 pasos del panel de equipos.** Pendiente: que Christopher lo pruebe con equipos reales y decida qué pasa con "Consulta de equipos" y "Equipos sin responsable", que el panel ya cubre.

### 2026-11-16 (PC de la oficina) - Panel de equipos, paso 3: plantilla Excel propia
- **Control de equipos, Cargar plantilla** (solo administrador) reemplaza en el menú a "Cargar inventario". Su pantalla y su código se conservan, con la ruta `/cargar-inventario`.
- **La plantilla** (`main/plantillaEquiposExcel.ts`) tiene 3 hojas:
  - **Equipos:** 21 columnas fijas (`shared/plantillaEquipos.ts`, `COLUMNAS_PLANTILLA`) con una nota de ayuda en cada título. Listas desplegables para tipo, propiedad, reparto, directoría y lugar, tomadas de la base. Código, serie, cédula, IP y MAC como texto.
  - **Instrucciones.**
  - **Listas:** incluye qué sección es de cada directoría.
- **Al cargarla** solo se acepta esa plantilla (los mismos títulos). `revisarPlantilla` revisa todas las filas:
  - El código o la serie, sin repetirse en el archivo ni con los del panel; "S/N" y parecidos no son códigos.
  - Tipo, propiedad, MAC, IP y correo.
  - Reparto, directoría y sección.
  - El custodio en una sola columna (la cédula debe estar en el escalafón; se le devuelve el cero de adelante).
- Con un solo error **no se carga nada** y se muestra la fila y qué corregir. Sin errores hay vista previa y se carga en una sola transacción (`cargarPlantilla`), con el movimiento de ingreso "Cargado con la plantilla (archivo)".
- **Probado con Excel de verdad:** la plantilla llenada y guardada con Excel se lee bien, incluso la cédula con 0 adelante. Si se abre y se vuelve a guardar con ExcelJS, el ZIP queda con entradas de carpeta y el lector por partes no ve los textos. Por eso la prueba arma el archivo llenado directamente.
- `npm test` 92 de 92 (8 nuevas); typecheck y lint sin errores.

### 2026-11-16 (PC de la oficina) - Panel de equipos, paso 2: la pantalla
- **Control de equipos, Panel de equipos** (`pages/admin/equipos/panel/`): también lo ven los técnicos. Las otras opciones de Control de equipos siguen siendo del administrador (el menú acepta `soloAdmin` por opción).
- **Cifras arriba:** en uso, asignados, en la bodega, en reparación y sin custodio. Al hacer clic se filtra la lista.
- **Búsqueda** por código, serie, nombre del dispositivo, usuario, correo, IP, MAC o custodio, y filtro por situación (incluye los de baja).
- **Ingresar equipo** (`FormularioEquipo`):
  - El custodio con `SelectorCustodio`: persona del escalafón (llena el reparto y la directoría), persona que no está en el escalafón o un lugar (se puede agregar uno nuevo ahí mismo).
  - La ficha con los datos que pidió TICs, en 4 grupos: identificación, quién lo usa, características y dónde está.
- **Ficha del equipo** (Drawer):
  - Datos del equipo y sus movimientos.
  - Botones: cambiar custodio, a la bodega, a reparación o reparado, y corregir datos.
  - Dar de baja solo el administrador (se revisa también en el proceso principal).
- **IPC `panel-equipos:*`** con `exigirSesion`; la baja con `exigirAdministrador`. Cada movimiento lleva el nombre de quien entró.
- Typecheck y lint sin errores; `npm test` 84 de 84; `test:db` 124 de 124.

### 2026-11-16 (PC de la oficina) - Panel de equipos, paso 1: base de datos (migraciones 041 y 042)
- **Por qué:** el control de equipos dependía del escalafón (el responsable solo podía ser una cédula del escalafón) y de entender cualquier Excel de los repartos, que trae muchos errores. Ahora **ellos se adaptan a nosotros**: el panel permite ingresar y mover equipos con formularios cortos, y la carga masiva será con una plantilla propia de columnas fijas.
- **Casos parecidos revisados:** Snipe-IT (entregar y recibir equipos de una persona o un lugar, con historial), GLPI (usuario del sistema o escrito a mano, más ubicación; importación con plantilla fija) y el Reglamento de bienes de la Contraloría, Acuerdo 067-CG-2018 (custodio y acta de entrega-recepción).
- **Decisiones de Christopher:**
  - El custodio puede ser una persona del escalafón, una persona escrita a mano o un lugar.
  - "Cargar inventario" (cualquier Excel) se reemplaza por una plantilla propia.
  - Ingresan y mueven equipos los técnicos y los administradores; dar de baja, solo el administrador.
  - Acta de entrega-recepción opcional en cada movimiento.
- **041 `041_panel_de_equipos.sql`:**
  - Tabla `ubicaciones`; BODEGA TICS viene de inicio.
  - En `equipos`, `ubicacion_id` y `en_reparacion`.
  - Tabla `equipos_movimientos`: INGRESO, CAMBIO DE CUSTODIO, A BODEGA, A REPARACIÓN, REPARADO y BAJA, con el custodio de antes y el de después como estaban ese día.
  - Funciones: `ingresar_equipo`, `mover_equipo`, `agregar_ubicacion`, `custodio_equipo` y `situacion_equipo` (ASIGNADO, EN BODEGA, EN REPARACIÓN, SIN CUSTODIO o BAJA, calculada).
  - `asignar_responsable` y `registrar_equipo` también anotan su movimiento.
- **042 `042_ficha_del_equipo.sql`:** ficha con los datos que pidió TICs (nombre del dispositivo, usuario y correo de quien lo usa, marca, MAC, IP, disco, RAM, procesador, reparto, directoría y sección). En `equipos`, `usuario` y `correo`. `editar_equipo` corrige la ficha y anota el antes y el después.
- **Pruebas:** `test:db` 124 de 124.
- **Base de la oficina:** de la 001 a la 042, cada una con `usuario_app.sql` después. Respaldos antes de cada migración en `D:\Respaldos_HelpDesk` (`antes_041_...` y `antes_042_...`).
- `config.json` de la oficina tiene ahora la sección `admin` (postgres) **sin clave**: la toma de `pgpass.conf`, como el respaldo diario. Así corren `test:db` y `psql` sin descifrar nada con Electron.
- **Casa y Rosa:** aplicar la 041 y la 042 en orden, con `PGCLIENTENCODING=UTF8`, y después `usuario_app.sql`.
- **Sigue:** paso 2, la pantalla del panel; paso 3, la plantilla Excel propia; paso 4, el acta impresa.

### 2026-11-12 (PC de la oficina) - Informe del mes y del trimestre con 2 tiempos promedio
- **Pedido de Christopher:** "Tiempo promedio" solo no se entendía. Ahora el mismo recuadro tiene 2 líneas: **Hasta atender** (desde que se registró hasta que dejó ESPERANDO ATENCIÓN: a SIENDO ATENDIDO, EN ESPERA o directo a SOLUCIONADO; no cuenta si se anuló) y **Hasta solucionar** (como antes, desde que se registró hasta que quedó SOLUCIONADO). Las tablas por mes, categoría y técnico y el PDF llevan las 2 columnas.
- "Hasta atender" promedia todos los tickets del periodo que ya se empezaron a atender; "Hasta solucionar", solo los solucionados. Menos de una hora sale en minutos ("3 min").
- `datos/consulta.ts` trae `atendido_en` del historial (`TicketConsulta.atendidoEn`); clase `tiempos-promedio` en `main.css`. Sin migración.
- Typecheck sin errores, lint 0 errores, `npm test` 84 de 84. Al unir con lo de Rosa del 2026-11-12, el recuadro quedó con su diseño de widgets y su línea de ayuda; los nombres de las columnas, "Tiempo hasta atender" y "Tiempo hasta solucionar".
- Base oficina: respaldo `D:\Respaldos_HelpDesk\HelpDesk-antes-de-040_2026-11-12_1039.backup`, aplicada la 040 de Rosa con `PGCLIENTENCODING=UTF8` (tildes bien) y después `usuario_app.sql`. Base oficina de la 001 a la 040.

### 2026-11-12 (Laptop de Rosa) - Pestañas con estilo de widgets
- **Pedido de Rosa:** las pestañas de Atención técnica, con el mismo estilo.
- **Todas las pestañas de la app** (Atención, Esperando pieza, Usuarios, Consulta de equipos, Cargar inventario): píldoras gris claro redondeadas; la elegida, blanca con sombra suave y texto azul noche; sin la raya de abajo (`main.css`).
- **Atención técnica:** cada pestaña con su icono y el color de su estado: Todos (cuadrícula, azul), Esperando atención (reloj, dorado), Siendo atendidos (herramienta, azul), En espera (pausa, naranja), Equipos por devolver (flecha de regreso, rojo). El contador va del color de la pestaña si hay tickets y gris si está en 0 (antes solo el de devolver se ponía rojo).
- Typecheck y lint sin errores, `npm test` 84 de 84 (una corrida falló una vez y pasó en las 4 siguientes; el cambio no toca código con pruebas). En `main`.

### 2026-11-12 (Laptop de Rosa) - Icono del título con su cuadrito de color en todas las pantallas
- Rosa vio en Atención técnica el icono del título gris y sin cuadrito. `widget-icono` usaba `var(--widget)`, que solo existía en las tarjetas del informe (`.widget`); en las demás pantallas quedaba sin color. Ahora usa azul por defecto (`var(--widget, #1677ff)`), así sale igual en todas.
- En `main`.

### 2026-11-12 (Laptop de Rosa) - Estilo de widgets también dentro de las pantallas
- **Pedido de Rosa:** que el estilo se vea en todas las opciones, también adentro (Consulta, Control de equipos...).
- **Cifras como widgets** con el componente nuevo `components/CifraWidget.tsx` (icono de color, título, número grande y, si hay, la explicación): **Cargar inventario** (9 cifras: equipos en el archivo, nuevos, que cambian, sin cambios, sin responsable, sin número de serie, con directoría, del reparto que no vienen y filas con error, esta en rojo si hay) y **Actualizar escalafón** (6 cifras de personas; las que pasan a no vigentes y las que se eliminan siguen con el número en color si son más de 0).
- **Recuadros internos con icono en el título:** Solicitante (persona), Filtros de búsqueda (embudo), Resultados (lista) y Buscar el ticket (lupa), en Consulta, Modificación, Bajas y Consulta de equipos.
- Typecheck sin errores, lint 0 errores, `npm test` 84 de 84. En `main`.

### 2026-11-12 (Laptop de Rosa) - Cada cifra dice de qué es: tickets, personas o equipos
- **Pedido de Rosa:** "Anulados", "Llegaron" o "Solucionados" solos no se entienden (¿llegaron qué?). Regla: **cada cifra dice de qué es**.
- **Informe del mes y del trimestre** (pantalla y PDF): Tickets recibidos, Tickets solucionados (el % es sobre los tickets recibidos), Tickets abiertos, Tickets no solucionados, Tickets anulados y Tiempo promedio de solución, cada uno con su explicación debajo. Tablas y pasteles: Tickets por categoría, por estado, por técnico y mes a mes, con las mismas columnas.
- **Actualizar escalafón:** Personas nuevas, actualizadas, reactivadas, sin cambios, que pasan a no vigentes y que se eliminan.
- **Cargar inventario:** Equipos nuevos, que cambian, sin cambios, sin responsable, sin número de serie, con directoría y del reparto que no vienen en el archivo.
- Las columnas de las tablas (Estado, Fecha, Solicitante...) no cambian: se entienden porque están en una tabla de tickets.
- Typecheck sin errores, lint 0 errores, `npm test` 84 de 84. En `main`.

### 2026-11-12 (Laptop de Rosa) - Estilo de widgets en todas las pantallas
- **Pedido de Rosa:** el diseño de widgets del informe, en todas las pantallas.
- **Todas las tarjetas** (`body .ant-card` en `main.css`): esquinas de 16 px, borde casi invisible, sombra suave y un blanco que apenas se aclara hacia abajo. Antes: borde azul suave y sombra azul noche.
- **Recuadros internos** de Christopher (`.recuadro`: Solicitante, Filtros de búsqueda, Resultados, Buscar el ticket): ahora son los cuadros gris claro de los widgets (`#f5f7fa`, esquinas de 12 px, sin sombra y con el título sin franja azul). Antes: fondo azul muy claro y título en franja azul.
- **Icono de color junto al título** de cada pantalla, con el componente nuevo `components/TituloWidget.tsx`: Altas (más), Atención técnica (herramienta), Equipos por devolver (flecha de regreso), Modificación (lápiz), Consulta de tickets (lupa), Baja de tickets y Tickets dados de baja (prohibido), Incidencias del mes (reloj), Esperando pieza (bandeja), Reporte personalizado y la orden de trabajo (hoja), Tickets anulados (prohibido), Informe del mes y del trimestre (barras), Informe técnico (hoja con lupa), Consulta de equipos (pantalla), Equipos sin responsable (persona tachada), Cargar inventario (subir), Actualizar escalafón (grupo), Usuarios y claves (llave).
- Solo cambia cómo se ve: los textos y lo que hace cada pantalla siguen igual. Typecheck sin errores, lint 0 errores, `npm test` 84 de 84. En `main`.

### 2026-11-12 (Laptop de Rosa) - Informes con diseño de widgets y los nombres de siempre
- **Rosa aclaró** que no quería cambiar los nombres del todo (por ejemplo "Anulados"): vuelven **Llegaron, Solucionados, Siguen abiertos, No solucionados y Anulados**, con la explicación debajo de cada uno (en la pantalla y en el PDF). Solo queda cambiado **"Tiempo promedio de solución"**, que era lo que confundía. Las tablas también vuelven a Llegaron y Siguen abiertos.
- **Diseño al estilo de los widgets de Windows** (Rosa mandó una captura): en el Informe del mes y del trimestre, las cifras, los pasteles y las tablas "Por categoría" y "Por técnico" son tarjetas blancas muy redondeadas (16 px) con sombra suave, un icono de color en un cuadrito junto al título, el número grande (30 px) y las tablas dentro de un cuadro gris claro. Cada cifra tiene su color: Llegaron azul, Solucionados verde, Siguen abiertos dorado, No solucionados naranja oscuro, Anulados rojo y Tiempo promedio morado. Clases `widget`, `widget-cifra`, `widget-titulo`, `widget-icono` y `widget-tabla` en `main.css` (se pueden usar en otras pantallas). El PDF no cambia de diseño.
- Typecheck sin errores y lint 0 errores. En `main`.

### 2026-11-12 (Laptop de Rosa) - Informe del mes y del trimestre con cifras que dicen qué cuentan
- **Pedido de Rosa:** "Tiempo promedio" o "Llegaron" solos confundían. Cada cifra tiene ahora un nombre claro y, debajo del valor, una línea que dice qué cuenta (en la pantalla y en el PDF, campo nuevo opcional `ayuda` en `DatosInforme.cifras`):
  - **Tickets registrados** (antes Llegaron): todos los que se generaron en el mes o el trimestre.
  - **Solucionados:** el % es sobre los registrados.
  - **Todavía abiertos** (antes Siguen abiertos): esperando atención, siendo atendidos, en espera o archivados.
  - **Cerrados sin solución** (antes No solucionados): pasaron todos los plazos sin arreglo (NO SOLUCIONADO).
  - **Dados de baja** (antes Anulados): anulados en Bajas.
  - **Tiempo promedio de solución** (antes Tiempo promedio): desde que se registró hasta que se solucionó. Ahora dice "1 hora" o "5 horas" en vez de "1 h".
- Las tablas "Por categoría" y "Por técnico" (pantalla y PDF) usan los mismos nombres: Registrados, Solucionados, Todavía abiertos, Tiempo promedio de solución. La frase de arriba queda solo "Tickets registrados en ...".
- Typecheck sin errores, lint 0 errores, `npm test` 84 de 84. En `main`.

### 2026-11-12 (Laptop de Rosa) - N.º del ticket sin el año en todas las pantallas
- **Pedido de Rosa:** lo que se hizo en Atención técnica ("011" en vez de "011/2026"), en todas las pantallas. Se cambió una sola vez en `numeroTicket` (`renderer/src/utils/formato.ts`): solo el número si el ticket es de este año, y con el año si es de otro ("011/2025"), porque la numeración vuelve a 001 cada año (034). Sale así en Consulta, Modificación, Bajas, Esperando pieza, Equipos por devolver, Reportes, la campana, Consulta de equipos, Altas y los títulos de la orden.
- No cambian los documentos: el PDF de la orden, el Excel y los nombres de archivo los arma el proceso principal (`numeroDelTicket` de `shared/nombres.ts`) y siempre llevan el año. La columna "Fecha" sigue con la fecha completa.
- Atención usa ahora el mismo `numeroTicket` (antes tenía su propia regla del 2026-11-12).
- Typecheck sin errores, lint 0 errores, `npm test` 84 de 84. En `main`.

### 2026-11-12 (Laptop de Rosa) - PENDIENTE pasa a ESPERANDO ATENCIÓN y EN PROCESO a SIENDO ATENDIDO (migración 040)
- **Pedido de Rosa:** en vez de "pendiente", "esperando atención"; en vez de "en proceso", "está siendo atendido". Quedó **SIENDO ATENDIDO** (sin "está", porque las etiquetas son cortas; cambiarlo es una línea de la 040).
- **Migración 040** `040_nombres_de_estados.sql`: solo cambia `estados.nombre` de los estados 1 y 2. La base decide todo por el número del estado (no usa el nombre en ninguna regla), y las pantallas, filtros, reportes, Excel, PDF e historial leen el nombre de esa tabla: sale el nombre nuevo en todas partes sin tocar los tickets. Los mensajes de error de la base también lo usan ("No se puede pasar de ESPERANDO ATENCIÓN a EN ESPERA").
- **Código** que dependía del nombre: la fecha de inicio (cuando el historial pasa a SIENDO ATENDIDO) en `ordenTrabajo.ts`, `OrdenConsulta.tsx`, `PanelTicket.tsx` y `Modificacion.tsx`; los colores (`colorEstado` en `formato.ts` y `PastelesReporte.tsx`); textos de pantalla (Altas, Bajas, Modificación, la orden de Atención). Las constantes `ESTADOS.PENDIENTE` y `ESTADOS.EN_PROCESO` siguen igual (son los números).
- **Pestañas de Atención técnica:** "Esperando atención" y "Siendo atendidos".
- Pruebas: las 3 que esperaban el mensaje con el nombre viejo, y 1 nueva de la 040. Base de la laptop: respaldo `HelpDesk_prueba_respaldo-antes-de-migracion-040_2026-11-12.dump`, aplicadas la 040 y `usuario_app.sql`. `npm test` 84 de 84, `npm run test:db` 117 de 117, typecheck y lint sin errores. En `main`.
- **En las otras bases (casa y oficina):** aplicar la 040 con `PGCLIENTENCODING=UTF8` (tiene tildes) y después `usuario_app.sql`. **Sin la 040, el código nuevo no encuentra la fecha de inicio** (busca SIENDO ATENDIDO en el historial).

### 2026-11-12 (PC de la oficina) - Oficina al día con casa y Rosa
- La oficina tenía 3 commits sin subir (la unión de `rosa-categorias-reportes` y 2 entradas de la bitácora) y le faltaban 16 de GitHub (lo de casa y de Rosa del 11 y 12 de noviembre). `git pull` con unión: choque solo en la bitácora, se conservaron las entradas de los dos lados.
- Respaldo antes: `D:\Respaldos_HelpDesk\HelpDesk-antes-de-039_2026-11-12_0946.backup`. Aplicada la 039 con `PGCLIENTENCODING=UTF8` y después `db/migraciones/usuario_app.sql`. Base oficina de la 001 a la 039.
- Typecheck sin errores, lint 0 errores, `npm test` 84 de 84. `npm run test:db` no se corrió (necesita la sección `admin` de `config.json`).
- Subido a GitHub: oficina, casa y Rosa en el mismo `main`.

### 2026-11-12 (Laptop de Rosa) - "Atender" con icono en Atención técnica
- **Pedido de Rosa:** a la última columna de Atención técnica le faltaba el icono que tienen las "Opciones" de las otras pantallas. El 2026-11-11 Christopher lo dejó como texto porque las guías de cada pestaña dicen "pulse Atender"; por eso quedó con **icono y texto**: herramienta azul y "Atender" (y en Equipos por devolver, flecha de regreso verde azulado y "Devolver"), con el mismo estilo de `boton-opcion` y la clase nueva `boton-opcion-texto` en `main.css`. La columna se llama "Opciones", como en las otras pantallas.
- Rosa lo vio muy grueso: quedó más delgado (28 px de alto en vez de 36, menos relleno, borde más suave e icono de 14 px). La letra no cambió.
- Typecheck sin errores y lint 0 errores. En `main`.

### 2026-11-12 (Laptop de Rosa) - Atención sin el año en el N.º y plazos en el menú de Consulta de incidencias
- **N.º en Atención técnica sin el año** (pedido de Rosa): la tabla muestra "009" en vez de "009/2026". Solo en Atención: ahí casi todos son del año en curso (al cerrar el año los abiertos pasan a NO SOLUCIONADO, 031). Un equipo por devolver de un año ya cerrado sí lleva el año, para no confundirlo con el mismo número de este año (034). En la orden, las hojas, los PDF y Consulta el número sigue con el año.
- **Plazos en el menú** (pedido de Rosa): debajo de "Equipos por devolver", "Incidencias del mes" y "Esperando pieza" sale su plazo en letra chica ("7 días", "30 días", "3 meses"). Salen de la configuración de la base (`dias_espera`, `dias_repuesto`, `meses_archivado`, 029) con el canal nuevo `atencion:plazos` (`leerPlazos`) y `window.api.plazos`; si cambian, el menú cambia solo. Mientras carga, los de siempre. Clases `opcion-con-plazo` y `plazo-menu` en `main.css`.
- Typecheck sin errores, lint 0 errores, `npm test` 84 de 84. En `main`.

### 2026-11-11 (PC de casa de Christopher) - Una sola rama: main
- Pedido de Christopher: tener todo en una sola rama. Revisado: las 9 ramas de GitHub (`rosa-...` y `rosita-...`) ya están dentro de `main`, menos el commit `85f1eae` de `rosa-hoja-orden-trabajo`, que no se unió por decisión del 2026-11-09. Ese commit se guardó en la etiqueta `archivo/rosa-hoja-orden-trabajo` (subida a GitHub) para no perderlo.
- Regla nueva en `pruebas/CLAUDE.md`: se trabaja solo en `main` (pull antes, push después; si hay cambios nuevos, pull, probar y subir).
- **Falta, con permiso de Christopher:** borrar las 9 ramas viejas de GitHub y cerrar el pull request 1 (de `rosa-hoja-orden-trabajo`), con el comentario de por qué. La herramienta pidió confirmación porque no se puede deshacer fácilmente.
- Rosa: en su laptop, `git checkout main` y `git pull`; puede borrar sus ramas locales viejas con `git branch -d <rama>`.

### 2026-11-11 (PC de casa de Christopher) - Unión de las ramas de Rosa del 9 y 11 de noviembre
- Rosa subió `rosa-categorias-reportes` (14 commits) y `rosa-modificacion-equipo` (23; incluye la anterior). Las dos salían del `main` del 2026-11-10 y Rosa ya había pasado sus migraciones a 038 y 039, así que no chocaron números. Se unió `rosa-modificacion-equipo` a `main`:
  - Categorías Red, Soporte, Mantenimiento, Electrónica y Módems (038), categoría en Modificación, Modificación corrige si dejó o no el equipo en TICs (039) y anota el trabajo realizado con un solo "Guardar cambios".
  - Informe técnico de un equipo (disco duro, tarjeta de red, fuente de poder, mainboard y "General" con varios equipos), firmas en los reportes PDF, pasteles por categoría, estado y técnico, meses en español.
- Choques: solo la bitácora (quedan las entradas de los dos) y el `Button` de "Esperando pieza", que casa había quitado y Rosa volvió a usar para "Informe técnico".
- Base de casa: aplicadas 038 y 039 y `usuario_app.sql` (respaldo `HelpDesk-antes-de-038-039-rosa_2026-11-11_2103.dump`). Ya tiene de la 001 a la 039.
- Queda sin unir solo `85f1eae` de `rosa-hoja-orden-trabajo` (decisión del 2026-11-09).
- Pruebas: `npm test` 84 de 84, `npm run test:db` 116 de 116, typecheck y lint sin errores.
- **Oficina:** aplicar 035, 036, 037, 038 y 039 en orden y después `usuario_app.sql`.

### 2026-11-11 (PC de casa de Christopher) - Iconos de opciones en más pantallas y menú con más espacio
- Pedido de Christopher: le gustaron los iconos de "Opciones" de la oficina (cuadro de color suave que se llena al pasar el mouse) y que se usen donde se pueda. Nuevo `components/BotonOpcion.tsx` (tipo ver, imprimir, editar, baja o equipo; el texto sale al pasar el mouse).
  - "Ver" o "Ver detalle" pasan al icono de la orden de trabajo (azul) en Equipos por devolver ("Ya devueltos"), Incidencias del mes y Esperando pieza, y Reporte personalizado y Tickets anulados; la columna se llama "Opciones".
  - Usuarios y claves: "Restablecer clave" (llave, ámbar), "Desbloquear" (candado abierto, azul), "Desactivar" (círculo tachado, rojo) y "Activar" (visto, verde azulado).
  - "Atender" de Atención técnica queda como texto: es el botón principal y las guías de cada pestaña lo nombran.
- Menú lateral con más espacio: 8 px entre secciones, secciones de 48 px de alto y opciones de 44 px con 4 px arriba y abajo (`main.css`).
- Altas: mientras se llena "Equipo nuevo" no se muestra el "Código del equipo" de abajo (se repetía con su "Código del bien").

### 2026-11-11 (Laptop de Rosa) - Informe técnico con 7 tipos: Cambio o Daño de cada pieza
- **Pedido de Rosa:** los tipos pasan a "Cambio o Daño de ..." y se agregan monitor, teclado y mouse, con sus imágenes. Rosa escribió los tres últimos como "Daño o Cambio de ..."; quedaron todos como **"Cambio o Daño de ..."** para que se vean parejos (cambiarlo si prefiere el otro orden).
- Tipos: Cambio o Daño de **Disco Duro**, de **Tarjeta de Red**, de **Fuente de Poder**, de **Mainboard**, de **Monitor**, de **Teclado** y de **Mouse**. Imágenes nuevas en `renderer/src/assets/informe/`: `monitor.png`, `teclado.png`, `mouse.png` (447 px, 11 KB cada una).
- Los cuadros van **4 por fila** en pantallas anchas (2 en las medianas, 1 en las angostas) y **GENERAL** es un cuadro más, el octavo: primero llevaba las 7 imágenes chicas y Rosa pidió quitarlas; ahora solo dice **GENERAL** (grande, en azul) y abajo "Varios equipos con distintos cambios", centrado (clases `cuadro-informe-general`, `cuadro-informe-general-nombre` y `cuadro-informe-detalle`). Todos del mismo alto. En la lista de General también salen los 7 tipos.
- No cambia la base. Typecheck sin errores y lint 0 errores. Se hizo en la rama `rosa-modificacion-equipo` sin subir y se pasó a `main` el 2026-11-12 (regla de una sola rama).

### 2026-11-11 (Laptop de Rosa) - "Encerar": se puso la opción y se quitó; cómo sería el respaldo
- El ingeniero habló de "encerar" cada año: sacar un respaldo, guardarlo y dejar los registros en cero. Se puso la opción en Actualizar la base y Rosa pidió quitarla (`42b55e1` y `9161cdf`). No queda nada en la app.
- **Lo que ya hace la app** (031 y 034): al empezar el año los abiertos pasan a NO SOLUCIONADO, la numeración vuelve a 001 y el primer respaldo de enero se guarda como `HelpDesk_cierre_AAAA`, que no se borra nunca (`respaldo.ps1`).
- **Respaldo del año, como se le explicó a Rosa:** en la PC servidor, `respaldo.ps1` (copia completa, cifrada) y `probar_restauracion.ps1`; copia afuera (disco externo u otra PC) con nombre `HelpDesk_cierre_AAAA`, bajo llave, y la frase anotada en papel. A mano: pgAdmin, Backup, formato Custom (sin cifrar). Para consultarlo: restaurar en otra base, nunca encima de la que se usa. En la oficina todavía falta configurar los respaldos cifrados (ver Pendientes).
- **Falta preguntar al ingeniero** si "en cero" es que los reportes empiecen de cero (sin borrar) o borrar los tickets del año cerrado (no tiene vuelta atrás y choca con los plazos de conservación sin confirmar).

### 2026-11-11 (Laptop de Rosa) - Informe técnico General: varios equipos en uno solo
- **Pedido de Rosa:** hacer un solo informe con varios equipos (por ejemplo 5), cada uno con su cambio: unos de disco duro, otros de tarjeta de red, otros de fuente de poder. Rosa propuso un cuadro "Todos"; primero se llamó "Varios equipos" y Rosa lo cambió a **"General"**.
- `reportes/InformeTecnico.tsx`: quinto cuadro a todo el ancho, con las 4 imágenes chicas juntas y solo el nombre (Rosa pidió quitar la frase de abajo; clase `cuadro-informe-varios` en `main.css`). Al elegirlo, una lista: en cada fila el equipo (código del bien o serie, escrito a mano, con sugerencias del inventario si lo hay) y su cambio (los 4 tipos). "Agregar equipo" suma una fila y la X la quita. Abajo dice cuántos equipos están listos o cuántos faltan; el documento sigue esperando los PDF de modelo.
- Desde un ticket NO SOLUCIONADO, la primera fila empieza con el equipo del ticket.
- No cambia la base. Typecheck sin errores y lint 0 errores. Rama `rosa-modificacion-equipo`.

### 2026-11-11 (Laptop de Rosa) - Modificación: un solo "Guardar cambios" en los tickets abiertos
- **Pedido de Rosa:** en vez de un botón para cada parte, uno solo al final. En un ticket abierto, la categoría, el trabajo realizado y el equipo en TICs se cambian y se guardan juntos con **"Guardar cambios"** (y "Cancelar" deshace lo escrito). La confirmación muestra solo lo que cambió, con lo de antes y lo de ahora.
- **Todo junto:** `datos/modificacion.ts` `guardarAbierto` hace los cambios en una sola transacción (`enTransaccion`, ahora exportada de `datos/atencion.ts`): si una parte falla, no se guarda ninguna. Cada parte es un UPDATE aparte para que el historial tenga su propia nota. Canal `modificacion:guardar-abierto` (vuelve a validar la cédula y el modelo) y `window.api.guardarAbierto`, con el tipo `CambiosAbierto`. Reemplazan a `anotarTrabajo` y `cambiarEquipoEnTics`, que se hicieron el mismo día y ya no están.
- La confirmación de los SOLUCIONADOS decía la categoría con una flecha: ahora "de ... a ..." (guía de estilo).
- Typecheck sin errores, lint 0 errores, `npm test` 84 de 84. Rama `rosa-modificacion-equipo`.

### 2026-11-11 (Laptop de Rosa) - Modificación anota el trabajo realizado de los tickets abiertos
- **Pedido de Rosa:** en Modificación se debe poder escribir el trabajo realizado con un botón para guardarlo, también en los tickets abiertos (antes solo en los SOLUCIONADOS).
- En PENDIENTE, EN PROCESO y EN ESPERA: sección "Trabajo realizado" debajo de la categoría (primero con su botón "Guardar trabajo"; desde la entrada de arriba, con el "Guardar cambios" de todo). Vacío lo borra. Los SOLUCIONADOS siguen con su "Guardar cambios".
- `datos/modificacion.ts` `anotarTrabajo` (columna `solucion`), canal `modificacion:trabajo` y `window.api.anotarTrabajo`. Sin migración: la base ya lo permite en los abiertos y el historial dice "Trabajo realizado corregido" (comprobado en los 3 estados, en una transacción que se deshizo).
- **Atención técnica:** la bandeja trae `solucion` (`TicketAtencion.solucion`) y al solucionar el campo "Solución" empieza con lo anotado en Modificación, para no perderlo.
- Typecheck sin errores, lint 0 errores, `npm test` 84 de 84. Rama `rosa-modificacion-equipo`.

### 2026-11-11 (Laptop de Rosa) - Modificación corrige si dejó o no el equipo en TICs (migración 039)
- **Pedido de Rosa:** en Modificación, cambiar si la persona dejó o no el equipo en TICs. Rama `rosa-modificacion-equipo`, que sale de `rosa-categorias-reportes` (necesita la 038 y su Modificación).
- **Solo en PENDIENTE o EN PROCESO** (EN ESPERA tiene su propio manejo del equipo). Sección "Equipo en TICs" debajo del trabajo realizado: "¿Dejó el equipo en TICs?" Sí o No (primero con su botón "Guardar equipo"; desde la entrada de arriba, con el "Guardar cambios" de todo).
  - **Sí:** quién lo deja (cédula y nombre, `CampoPersonaEquipo`, como en Altas) y el modelo, obligatorios. La base pone la fecha de hoy y el plazo de 7 días empieza ahora (`coalesce`: no reinicia el de un equipo ya recibido). En los últimos días del año no se puede (`recibe_equipos()`, 031), igual que en Altas.
  - **No:** se borran la fecha, quién lo dejó, su cédula y el modelo.
- `datos/modificacion.ts` `cambiarEquipoEnTics`, canal `modificacion:equipo` (vuelve a validar la cédula y el modelo) y `window.api.cambiarEquipoEnTics`.
- **Migración 039** `039_corregir_equipo_en_tics.sql`: solo `tickets_despues` (copia de la 038). Al quitar el equipo, el historial decía "Equipo recibido en TICs"; ahora dice "Corregido: no dejó el equipo en TICs", con lo anterior en `cambios`. 2 pruebas nuevas.
- Base de la laptop: respaldo `HelpDesk_prueba_respaldo-antes-de-migracion-039_2026-11-11.dump`, aplicadas la 039 y `usuario_app.sql`. Verificación: typecheck sin errores, lint 0 errores, `npm test` 84 de 84, `npm run test:db` 116 de 116. Falta que Rosa lo pruebe en la app (hay 3 PENDIENTE y 1 EN PROCESO sin equipo).
- **En las otras bases:** aplicar la 038 (si falta), la 039 y después `usuario_app.sql`.

### 2026-11-11 (PC de la oficina) - Oficina al día con casa
- `git pull` hasta 1a7c532 (lo de casa del 2026-11-10).
- Respaldo antes: `D:\Respaldos_HelpDesk\HelpDesk-antes-de-035-037_2026-11-11_0848.backup`. Aplicadas 035, 036 y 037 y después `usuario_app.sql`. Base oficina de la 001 a la 037.
- `npm test` 84 de 84. `npm run test:db` no se corrió: necesita la sección `admin` de `config.json` con la clave sin cifrar.
- Después, a pedido de Christopher, se unió la rama `rosa-categorias-reportes` de Rosa a `main` (conflicto solo en la bitácora, se conservaron las dos partes). Typecheck sin errores, `npm test` 84 de 84. Respaldo antes: `D:\Respaldos_HelpDesk\HelpDesk-antes-de-038_2026-11-11_0943.backup`. Aplicada la 038 con `PGCLIENTENCODING=UTF8` y después `usuario_app.sql`. Base oficina de la 001 a la 038. Las tildes de la 035 a la 037 se revisaron y están bien.

### 2026-11-11 (Laptop de Rosa) - Rama de categorías y reportes subida y base de la laptop al día
- **Base de la laptop** (`HelpDesk_prueba_respaldo`, la que usa la app): estaba en la 034 más la migración de Rosa con el número 035. Respaldo antes: `DocumentosHelpDesk respaldosHelpDesk_prueba_respaldo-antes-de-migraciones-035-a-038_2026-11-11.dump`. En la tabla `migraciones` se cambió `035_categorias_y_corregir_categoria` por `038_categorias_y_corregir_categoria`; se aplicaron `035_inventario_flexible`, `036_directoria_del_equipo` y `037_registrar_equipo` con `PGCLIENTENCODING=UTF8` (las tildes quedaron bien) y después `usuario_app.sql` (`helpdesk_app` ya existía y conserva su clave). Antes se comprobó que las 031 a 034 aplicadas son iguales a las de `main`. Quedó de la 001 a la 038, con las 8.113 personas del escalafón y 0 equipos (falta cargar el inventario para probar el Informe técnico).
- Verificación de la unión: `npm run typecheck` sin errores, lint 0 errores, `npm test` 84 de 84 y `npm run test:db` 114 de 114.
- **Subida:** la rama `rosa-categorias-reportes` se subió a GitHub el 2026-11-11 a pedido de Rosa, sin unirla a `main`, para que Christopher la revise. 5 commits del 2026-11-09 salieron con el correo de la ESPE (en `Proyectos` git lo tenía como local); los de hoy, con el de la tabla. Si GitHub no los muestra a nombre de Rosa, agregar ese correo en su cuenta (Settings, Emails).

### 2026-11-11 (Laptop de Rosa) - Informe técnico de un equipo (sin el documento todavía)
- **Pedido de Rosa:** en Reportes, un apartado para el informe técnico cuando a un equipo se le daña o se le cambia una pieza, o se lo da de baja. Tipos: **Daño o cambio de disco duro**, **de fuente de poder**, **de tarjeta de red** y **de mainboard**. El documento de cada tipo saldrá de un PDF de modelo que Rosa va a entregar; por ahora solo las opciones.
- `reportes/InformeTecnico.tsx`, en el menú **Reportes > Informe técnico** (solo administrador). Primero se hizo con búsqueda del equipo y una lista de opciones; Rosa pidió **cuadros** y sin búsqueda, con los nombres y el orden de su hoja: **Cambio de Disco Duro**, **Cambio de Tarjeta de Red**, **Cambio de Fuente de Poder** y **Cambio de Mainboard** (Rosa pidió los nombres de las piezas con mayúscula), cada uno con la imagen que eligió Rosa (`renderer/src/assets/informe/`: `disco_duro.png`, `tarjeta_de_red.png`, `fuente_de_poder.png`, `mainboard.png`; clases `cuadro-informe` y `cuadro-informe-imagen` en `main.css`). Al elegir uno: aviso de que falta el PDF de modelo de ese tipo y "Elegir otro".
- **Desde un ticket:** en Esperando pieza, al abrir un **NO SOLUCIONADO**, el botón "Informe técnico" abre la misma pantalla con el N.º del ticket y los datos de su equipo arriba (por el código del bien, `equipoPorCodigo`). Si el equipo no está en el inventario, lo avisa.
- **No cambia la base:** no marca el equipo como BAJA (`equipos.estado`). Decidir con Christopher si al generar el informe de baja se marca y se guarda (migración nueva).
- Typecheck sin errores, lint 0 errores, `npm test` 84 de 84. En la base de la laptop hay 0 equipos y 0 NO SOLUCIONADO: para probarlo hay que cargar el inventario.
- Rama local `rosa-categorias-reportes`, sin subir.

### 2026-11-11 (Laptop de Rosa) - Meses en español en toda la app
- Rosa vio en el Informe del mes "Tickets registrados en November de 2026". Ant Design estaba en español (`esES` en `App.tsx`), pero dayjs nunca se configuró y usaba el inglés por defecto. En `renderer/src/main.tsx` se carga `dayjs/locale/es` y `dayjs.locale('es')`: ahora sale "noviembre de 2026" en pantalla, en el PDF del informe y en todos los `format('MMMM')` (meses del trimestre, calendario de Reportes).
- Typecheck sin errores y lint 0 errores. Rama local `rosa-categorias-reportes`, sin subir.

### 2026-11-11 (Laptop de Rosa) - Firmas de los reportes en PDF con formato de oficio
- **Pedido de Rosa:** las firmas del técnico y del supervisor (`FIRMAS_HTML` en `main/reportes.ts`) ya no van como un recuadro con Nombre, Grado, Cédula y Fecha, sino como en los oficios: lado a lado, el espacio para firmar, una línea corta y debajo el espacio para el nombre y el cargo (TÉCNICO, SUPERVISOR). Se llenan a mano.
- Rosa pidió agregar al **JEFE DE DEPARTAMENTO**: va centrado debajo de los otros dos, como en los oficios.
- Revisado con una muestra. Typecheck sin errores y lint 0 errores. Rama local `rosa-categorias-reportes`, sin subir.

### 2026-11-11 (Laptop de Rosa) - main unido a la rama de categorías y reportes; la migración de Rosa pasa a 038
- `main` traía 3 commits de Christopher (del 09 al 10-nov) con las migraciones 032 a 037: la 035 de Christopher (`035_inventario_flexible`) chocaba con la 035 de Rosa. La de Rosa pasa a **038** `038_categorias_y_corregir_categoria.sql` (archivo, `INSERT INTO migraciones`, `Requiere 001 a 037`, pruebas y comentarios del código).
- Se revisó que sea compatible: de la 032 a la 037 ninguna cambia `tickets_antes` ni `tickets_despues`; la última versión es la de la 031, que es la base de la de Rosa.
- Conflictos resueltos en `BITACORA.md` (se conservan las dos partes) y `migraciones.test.ts` (lista hasta la 038).
- La rama sigue **sin subir a GitHub**, como pidió Rosa.

### 2026-11-10 (PC de casa de Christopher) - Unión con la oficina y regla de sincronizar antes de trabajar
- Al subir, GitHub tenía 9 commits de la oficina del 2026-11-09 (numeración por año 034, recuadros e iconos, Altas con equipos de la persona, respaldo cifrado). Se unieron con lo de casa:
  - **Migraciones:** la oficina ya usaba la 034 (`034_numeracion_por_anio`). Las de casa pasaron a **035** `035_inventario_flexible`, **036** `036_directoria_del_equipo` y **037** `037_registrar_equipo` (archivos, `INSERT INTO migraciones`, pruebas, comentarios y bitácora). En la base de casa se cambió el nombre en la tabla `migraciones` y se aplicó la 034 de la oficina y `usuario_app.sql` (respaldo antes: `HelpDesk-antes-de-unir-034-oficina_2026-11-10_2226.dump`). Mientras faltaba la 034, la app mostraba "undefined/undefined" en el N.º del ticket.
  - **Altas:** la oficina hizo una lista de los equipos de la persona (`EquiposDePersona.tsx`) y casa el selector "Equipo del problema". Queda el selector de casa (incluye esa lista y suma otro equipo, equipo nuevo y ninguno). El aviso de la oficina "el equipo X está a cargo de..." al escribir un código a mano pasó a `components/AvisoCodigo.tsx`, debajo de "Código del equipo"; `EquiposDePersona.tsx` se quitó. `equipos:por-codigo` de la oficina se conserva.
  - **Consulta de equipos:** el estilo de la oficina (recuadros "Filtros de búsqueda" y "Resultados", icono en "Opciones") con lo de casa (todos al abrir, filtro de cédula vinculada, contador en el título de Resultados).
- **Rosa:** todas sus ramas están unidas, menos `85f1eae` de `rosa-hoja-orden-trabajo`, que Christopher decidió no unir el 2026-11-09 (queda la hoja ya unida).
- **Regla principal nueva** en `pruebas/CLAUDE.md` (pedido de Christopher): en cualquier PC, antes de trabajar, traer lo de GitHub, revisar lo que hicieron los demás y sus ramas (`git cherry`), unirlo o anotar por qué no, aplicar las migraciones que falten y elegir el número de migración siguiente al más alto de `main` y las ramas.
- Pruebas después de unir: `npm test` 84 de 84, `npm run test:db` 111 de 111.

### 2026-11-10 (PC de casa de Christopher) - Filas alternadas en todas las tablas
- Christopher: "la misma lógica para todo el HelpDesk". Ahora es una sola regla en `main.css` para todas las tablas de la app (`.ant-table-tbody > tr:nth-child(even of .ant-table-row)`, cuenta solo las filas de datos): gris azulado #e8eef7 y al pasar el mouse #d6e2f3. Se quitó `filaAlterna` y `.fila-alterna`. Lo de abajo fue el primer paso, solo en Control de equipos.
- Pedido de Christopher: en "Equipos sin responsable" las filas se mezclaban. Las tablas de Control de equipos (Consulta de equipos y los tickets de un equipo, Equipos sin responsable, y en Cargar inventario las columnas, los equipos y las filas con error) alternan una fila blanca y una gris azulada (#e8eef7; al pasar el mouse, #d6e2f3; primero se probó #f4f6fa, muy tenue). `filaAlterna` en `utils/formato.ts`, estilo `.fila-alterna` en `main.css`; se puede usar en cualquier otra tabla con `rowClassName={filaAlterna}`.

### 2026-11-10 (PC de casa de Christopher) - Registrar un equipo desconocido desde Altas (migración 037)
- Pedido de Christopher: si el PC no está en el inventario, un formulario rápido para registrarlo. En Altas, "Equipo del problema" tiene "Equipo nuevo (no está en el inventario): registrarlo", que abre `components/EquipoRapido.tsx`: casi todo con un clic entre los valores comunes y "Otro" para escribir.
  - Orden según lo que más importa para el parque (obsolescencia, licencias, estadísticas i3/i5/i7): tipo (escritorio, laptop, todo en uno), propiedad (institucional o personal), procesador (Core i3 a i9, Ryzen 3/5/7, Pentium, Celeron, Core 2 Duo), memoria RAM (2, 4, 6, 8, 12, 16, 32 GB), disco (SSD o HDD y 120 GB a 2 TB), sistema (Windows 11, 10, 8.1, 7, XP, Linux), marca (HP, Dell, Lenovo, Asus, Acer, Clon), modelo, código del bien y serie (o "No tiene serie"); IP y MAC opcionales.
  - Hace falta el procesador o la marca, y el código del bien, la serie o marcar que no tiene serie. Queda a nombre del solicitante, en su reparto y su directoría, con la nota "Registrado desde Altas" en su historial, y queda elegido para el ticket (se llena su código).
- **Migración 037** `037_registrar_equipo.sql`: `equipos.tipo` y `equipos.propiedad` (los 5 marcados "Equipo: PERSONAL" en otros datos pasan al campo), función `registrar_equipo` (también para técnicos; no repite un código del bien). Aplicada en casa (respaldo `HelpDesk-antes-de-migracion-036_2026-11-10_2139.dump`). **Oficina y Rosa:** aplicar 035, 036 y 037 y después `usuario_app.sql`.
- Ajuste de espacios (pedido de Christopher): el formulario rápido ya no usa un Form propio dentro del de Altas (dejaba espacios enormes entre la etiqueta y los botones). Cada dato es una fila con la etiqueta a la izquierda (130 px) y los botones a la derecha, separadas por una línea fina; botones y campos de tamaño normal para pulsarlos cómodo.
- En todos los datos, "Otro" abre un cuadro para escribir con un ejemplo de qué poner ("Escriba el procesador (ej.: Core i5-7500)"); también en Tipo (Escritorio, Laptop, Todo en uno, Servidor u Otro). Por eso `equipos.tipo` es texto libre de hasta 30 letras, sin lista fija (cambiado en la 037; en casa se aplicó aparte).
- Consulta de equipos muestra el tipo y la propiedad en la ficha del equipo. `npm run test:db` 109 de 109, `npm test` 83 de 83.

### 2026-11-10 (PC de casa de Christopher) - Altas: elegir el equipo del problema
- Pedido de Christopher: el PC asignado puede no ser el del problema, o la persona tiene dos. En el paso "Problema" de Altas hay siempre una lista "Equipo del problema": "Su equipo: ..." (cada equipo asignado; con uno solo se elige solo), "Otro equipo (buscar en el inventario)" y "No es de un equipo (red, cableado, impresora compartida…)". Con "Otro equipo" aparece un buscador en todo el inventario (código, serie, MAC, IP, nombre del equipo o del responsable; hasta 20, `equipos:buscar-para-ticket`, también para técnicos). Al elegir se muestran sus datos y se llena el código del bien; con "No es de un equipo" el código queda vacío.
- Procesador: al elegir la familia (Core i3, Ryzen 5...) aparece debajo el cuadro "Modelo" (ej.: 6600U, 1165G7), porque la generación cambia mucho el equipo; se guarda junto ("Core i3 1165G7").
- Marca: "Clon" pasa a "Genérico (clon)" y se agrega "No se sabe" (muchas PC de escritorio son ensambladas o tienen la marca tapada). (Se probó una nota con el consejo de abrir msinfo32 y Christopher pidió quitarla.)
- Nombre del equipo (el de la red, como CG-FIN-PC01): la matriz de activos lo pide (columna NOMBRE) y es lo que trae OCS, así el equipo registrado se reconoce en la próxima carga. Lo que pide la matriz y no el formulario son los datos del proveedor y la garantía (EMPRESA, FECHA INICIO y FIN, CONTACTO, TELÉFONO, CORREO); la marca del disco no la pide (ALMACENAMIENTO es solo la capacidad).
- Paso 1 de Altas: debajo del teléfono, "Equipos asignados" con cuántos tiene en el inventario y cuáles ("1 equipo: ESWM80160 · ULTRATECH"), o "Ninguno en el inventario".
- Mientras se llena "Equipo nuevo" no se muestra el "Código del equipo" de abajo (se repetía con su "Código del bien"); al guardar el equipo vuelve, ya lleno con su código.
- Con "No es de un equipo" se ocultan el código del equipo y "La persona deja el equipo en TICs" (y se desmarca); vuelven al elegir otra opción.
- La búsqueda del equipo nunca bloquea la cédula: si falla, Altas sigue y el código se escribe a mano (antes un error salía en rojo en la cédula cuando la app no se había reiniciado).

### 2026-11-10 (PC de casa de Christopher) - Altas muestra el equipo del solicitante e inventario JECIB cargado en casa
- Pedido de Christopher: al poner la cédula en Altas no salía el equipo ya vinculado. **Altas** ahora busca los equipos activos asignados al solicitante (`equipos:de-persona`, para cualquier sesión, también técnicos). Con uno, se elige solo, se muestra (código del bien, serie, marca y modelo, sistema, procesador, memoria, IP, MAC) y se llena el "Código del equipo"; con varios, se elige de una lista. Si el equipo no tiene código del bien, lo dice y el código se escribe a mano. Al marcar "deja el equipo en TICs", el modelo se llena con la marca y el modelo del inventario.
- **Inventario cargado en la base de casa** con el mismo proceso de Cargar inventario (reparto COMG, formato guardado "Matriz de activos JECIB"): 270 equipos, 226 con cédula del responsable, 254 con directoría, 204 personas del escalafón con su directoría completada. Respaldo antes: `HelpDesk-antes-de-cargar-inventario-jecib_2026-11-10_2129.dump`. Para la demo; en la oficina se carga desde la pantalla.

### 2026-11-10 (PC de casa de Christopher) - Copia de la matriz de activos con la cédula del responsable
- Pedido de Christopher: la matriz de activos de la JECIB con la cédula de cada responsable que se pudo vincular. El original en `D:\Descargas` no se tocó; la copia está en `D:\Descargasctivos_de_informacion_jecib_con_cedula.xlsx`, junto al original (la carpeta Descargas de Windows está en D:) (tiene datos personales: no va al proyecto ni a git).
- Columna nueva "CÉDULA RESPONSABLE" como segunda columna de la hoja "4. Equipos Informáticos" (entre ORD e ID EQUIPO, pedido de Christopher; las celdas combinadas de arriba, EQUIPO y SOPORTE, se corrieron una columna). Solo se pone cuando el cruce encontró una sola persona (nombre, grado y reparto COMG, igual que Cargar inventario): 264 de 319 filas con responsable; 2 coinciden con varias personas y 53 no se encontraron en el escalafón (quedan en blanco). Las 9 hojas y las celdas combinadas siguen igual.

### 2026-11-10 (PC de casa de Christopher) - Consulta de equipos muestra todos al abrir
- Pedido de Christopher: al entrar a Consulta de equipos se ve la lista de todos los equipos (antes había que buscar). El buscador, el reparto y el filtro nuevo "Todos / Con cédula vinculada / Sin responsable" vuelven a pedir la lista; arriba dice cuántos equipos hay y cuántos tienen la cédula de su responsable vinculada.
- Columnas: código del bien, equipo, serie (o "No disponible"), directoría y sección (036; si no se reconoció, la ubicación del archivo en gris), responsable con su C.I. (o "Sin responsable" con el nombre como vino en el archivo), estado. Hasta 3.000 equipos, ordenados por directoría. El buscador también busca por cédula.
- `buscarEquipos` (`datos/equipos.ts`) con el filtro del responsable y la directoría; `Equipo.directoria` y `seccion` en `tipos.ts`.

### 2026-11-10 (PC de casa de Christopher) - El cambio de la clave temporal se puede omitir
- Pedido de Christopher: la ventana "Cambie su clave temporal" ya no es obligatoria. Tiene el botón "Omitir por ahora" y el aviso dice que se recomienda cambiarla. No se cierra por accidente (clic afuera o Esc), solo con el botón. Si se omite, vuelve a salir en el próximo ingreso hasta que se cambie (`CambiarClave.tsx`, `App.tsx`). "Cambiar clave" de arriba sigue sirviendo para cambiarla cuando quiera.
- ⚠️ Mientras no se cambie, el administrador sigue entrando con la clave temporal GENERAL, que conoce todo el equipo. Antes de la demo o de la oficina, cambiarla.

### 2026-11-10 (PC de casa de Christopher) - Administrador de casa vuelve a la clave temporal
- El administrador "general" de casa tenía una clave propia que ya no se recordaba ("Usuario o clave incorrectos"). Se volvió a la clave temporal GENERAL (marcada como temporal, sin intentos fallidos) directo en la base como postgres. Al entrar, la ventana "Cambie su clave temporal" obliga a crear una clave segura con las reglas de la 032 (8 caracteres, mayúscula, minúscula y número, sin espacios).

### 2026-11-10 (PC de casa de Christopher) - Inventario con grado, reparto y directoría (migración 036)
- Christopher pasó la matriz de activos de información de la JECIB (en `D:\Descargas`, no se copia al proyecto: tiene nombres). Sirve la hoja "4. Equipos Informáticos" (unas 360 filas); las demás hojas están casi vacías. En ella la columna NOMBRE trae al responsable (no el nombre del equipo) y el responsable viene como grado y nombre corto, con la directoría en UBICACIÓN y la sección en ÁREA ASIGNADA.
- **Cruce del responsable:** además del nombre, el grado (con sus formas mal escritas: CABOP, SPRN, SP, SERVIDOR...) y el reparto del inventario. Con este archivo: solo nombre 123, con grado 159, con grado y reparto 172 sin dudosos.
- **Directoría y sección del equipo:** se reconocen contra el catálogo aunque estén escritas de varias formas ("MANTENIMIENTO" es MANTO, "FINANZAS TESORERIA" es FINANZAS y TESORERIA, "DIRACE TRANSPORTACION", "ARCHIVO CENTRAL /SEGRAL"...). No se reconocen "COMPRAS PUBLICAS", "ABASTOS" ni "ADMINISTRACIÓN CENTRAL" (falta decidir a cuál van).
- **Escalafón:** en casa solo 1 de 8.113 personas tenía directoría. Al aplicar una carga, a cada responsable encontrado sin directoría se le pone la de su equipo (y la sección si se reconoce). Nunca cambia una directoría que ya estaba.
- **Otros arreglos con este archivo:** "NOMBRE" igual al responsable ya no se sugiere como nombre del equipo; la MAC acepta la letra O por el cero, la S por el 5 y comas; "PERSONAL" en el código, la serie o la MAC no es un dato: el equipo queda marcado "Equipo: PERSONAL" en otros datos (5 equipos), hasta que tenga su campo; la IP sirve como último recurso para reconocer el equipo (solo en el mismo reparto); una fila sin código que repite la serie, MAC, nombre o IP de otra cuenta como repetida.
- **Resultado con el archivo (probado en una transacción que se deshace, no quedó cargado):** 270 equipos, 226 con responsable del escalafón, 254 con directoría, 204 personas a las que se les completa la directoría, 87 sin número de serie; 94 filas no se cargan (60 sin ningún dato del equipo, el resto repetidas o con una capacidad en el código). Cargado dos veces, la segunda da 0 nuevos y 270 sin cambios.
- **Migración 036** `036_directoria_del_equipo.sql`: `equipos.directoria_id` y `seccion_id` (la sección tiene que ser de su directoría), los mismos en `inventario_nuevo`, `preparar_inventario` con la IP y la directoría, `clasificar_inventario` cuenta un cambio de directoría, `vista_previa_inventario` con `conDirectoria` y `completanDirectoria`, `aplicar_inventario` completa el escalafón. Aplicada en casa (respaldo `HelpDesk-antes-de-migracion-035_2026-11-10_2054.dump`). **En la oficina y en la laptop de Rosa:** aplicar 035 y 036 y después `usuario_app.sql`.
- Pruebas: `npm test` 83 de 83, `npm run test:db` 108 de 108.

### 2026-11-10 (PC de casa de Christopher) - Cargar inventario desde cualquier Excel (migración 035)
- **Problema (reunión con el ingeniero y el Mayor):** el inventario llega de muchas formas (OCS Inventory, la matriz del COSIBER, la de activos de Pazmiño, hechas a mano), cada una con sus títulos, y OCS no trae el código del bien; en los equipos viejos (XP, 7, 8) muchas veces tampoco la serie. El cargador de la 033 solo aceptaba títulos fijos y exigía el ID EQUIPO. Plazo del proyecto: presentación y demo el 30 de noviembre.
- **Cargar inventario ahora en 3 pasos:** 1 reparto y archivo; 2 **relacionar columnas** (cada columna del archivo con 3 ejemplos y una lista para elegir qué dato es, o "No es ninguno (va a otros datos)"); 3 revisar y aplicar.
  - La app sugiere sola: con un **formato guardado** que encaje con los títulos, o por los títulos conocidos (plantilla de activos, OCS en español y sus nombres internos, y palabras clave dentro del título: "Serie PC", "Código Bien", "Cédula Custodio").
  - La relación se puede **guardar como formato con un nombre** (por ejemplo "OCS Comando General"); la próxima vez se aplica sola.
  - La fila de títulos se busca sola en cualquier hoja (se saltan portadas y títulos de arriba).
- **Un equipo se reconoce** por el código del bien, si no la serie, si no la MAC y si no el nombre del equipo (este, solo dentro del mismo reparto). Ya no hace falta el código del bien.
- **Cédula del responsable** como dato propio (el TAG de OCS): se une directo con el escalafón; si no viene, se busca por el nombre como antes.
- **Serie no disponible:** las series de relleno ("To be filled by O.E.M.", "Default string", "System Serial Number", "S/N"...) no se toman; el equipo queda sin serie y se cuenta en "Sin número de serie". Lo mismo con la marca y el modelo de relleno. La MAC se guarda siempre con dos puntos.
- **Lo que el archivo no trae no se borra:** una carga de OCS no quita la ubicación de la matriz ni el código puesto a mano. Las columnas sin relacionar se guardan en **otros datos** del equipo (se ven en Consulta de equipos), menos las que solo numeran filas ("N°", "ORD").
- **Migración 035** `035_inventario_flexible.sql`: `equipos.id` como llave (el código del bien pasa a opcional y único; sigue uniendo los tickets), `equipos.otros`, `equipos_historial.equipo_id`, `inventario_nuevo` por fila, tabla `formatos_inventario` y `guardar_formato_inventario`; `asignar_responsable` recibe el número del equipo. Si dos filas resultan ser el mismo equipo, vale la primera y la otra cuenta como fila con error.
- Código: `shared/inventario.ts` (sugerir, formatos, revisar), `main/tablaExcel.ts` (`leerHojas`), `main/inventarioExcel.ts`, `main/ipc/equipos.ts` (`equipos:abrir`, `equipos:preparar`), `datos/equipos.ts`, `CargarInventario.tsx`, y Consulta y Sin responsable por número de equipo.
- Probado con dos archivos **inventados** en `Documents\HelpDesk-pruebas-inventario` (uno como OCS y una matriz con portada y otros títulos): el mismo PC se reconoce en los dos (por serie y por nombre), suma su código y MAC y conserva la marca de OCS. `npm test` 78 de 78, `npm run test:db` 107 de 107.
- Aplicada en casa (respaldo antes: `HelpDesk-antes-de-migracion-034_2026-11-10_2020.dump`). **En la oficina y en la laptop de Rosa:** aplicar la 035 y después `usuario_app.sql`.
- **Plan hasta el 30 de noviembre:** semana del 10 al 16, este cargador y los cambios del menú aprobados; del 17 al 23, traspaso con "Equipos disponibles", equipo personal o institucional y estadísticas del parque; del 24 al 30, sin funciones nuevas: datos de demo, ensayo, instalador e informe técnico para el Coronel Director.

### 2026-11-10 (PC de casa de Christopher) - Archivo para abrir el proyecto con doble clic
- Pedido de Christopher: abrir el proyecto sin tener que pedirlo. `Abrir HelpDesk.bat` en la raíz: enciende PostgreSQL si está apagado (si hace falta, Windows pide permiso de administrador), abre la carpeta, VS Code y la app con `npm run dev`. La ventana negra queda abierta mientras la app corre; al cerrarla se cierra la app.
- Usa la carpeta donde está el archivo, así sirve en cualquier PC. Todavía no se sube a git.

### 2026-11-09 (PC de la oficina) - Error al registrar ticket corregido; impresora de Resultados
- **Error encontrado:** al registrar el ticket salió "El número de ticket 9 no está reservado o ya se usó". El 009/2026 sí se guardó.
  - Causa: `guardarTicket` leía el año y el número del año en la misma consulta que registra el ticket, y en esa consulta la base todavía no ve la fila nueva. La app avisaba error y, al reintentar, el número ya estaba usado.
  - Arreglo (`src/main/datos/tickets.ts`): primero se registra y luego el año y el número se leen en una consulta aparte.
  - **Pendiente:** probar en Altas que el siguiente salga 010/2026 sin error.
- Impresora de Resultados en Consulta: más ancha (64) y en azul simple, sin degradado oscuro, centrada sobre la columna Opciones.

### 2026-11-09 (PC de Rosa) - Categorías nuevas, categoría en Modificación y firmas en los reportes (migración 035)

- **Pedido de Rosa:** rama `rosa-categorias-reportes`, para que Christopher la revise antes de unirla a `main`.
- **Migración 035** `035_categorias_y_corregir_categoria.sql`:
  - Categorías vigentes, 4: **Red**, **Soporte y Mantenimiento**, **Electrónica** y **Módems**. "Soporte" cambia de nombre a "Soporte y Mantenimiento" (sus tickets la conservan); "Mantenimiento" se desactiva y no se borra (como en la 012), así sus tickets la conservan; "Electrónica" y "Módems" son nuevas. (Primero se hizo "Electrónica y Módems" en una sola; Rosa aclaró que son dos y se corrigió la 035 antes de subirla. En la laptop, la que ya se había creado se renombró a "Electrónica" y se agregó "Módems".)
  - `tickets_antes` (copia de la 031): de un SOLUCIONADO se corrigen el trabajo realizado y también la categoría; la nueva tiene que estar vigente ("Elija una de las categorías vigentes."). `tickets_despues`: la nota del historial dice "Categoría corregida" o "Trabajo realizado y categoría corregidos", con la anterior y la nueva en `cambios`.
  - 2 pruebas nuevas; la de la 012 ahora espera las 4 categorías nuevas. `npm run test:db` 108 de 108.
- **Modificación:** en un SOLUCIONADO, arriba del trabajo realizado, la lista "Categoría" con las vigentes. Si la orden tiene una que ya no se usa (Mantenimiento), se ve como "(ya no se usa)" y hay que elegir otra para guardar. La confirmación muestra lo anterior y lo nuevo. `TicketConsulta.categoriaId` (nuevo) y `modificacion:corregir` recibe la categoría.
- **Categoría en los tickets abiertos:** Rosa pidió poder ponerla o cambiarla también antes de solucionar. En Modificación, un PENDIENTE, EN PROCESO o EN ESPERA muestra "Categoría" con "Guardar categoría" (canal `modificacion:categoria`, `ponerCategoria`). La 035 revisa que sea una vigente también en los abiertos (sin cambiar de estado); al solucionar, el técnico la elige igual en Atención técnica. 1 prueba nueva: `npm run test:db` 109 de 109. En la laptop se reemplazó solo la función `tickets_antes` con la de la 035 corregida.
- **Pasteles de porcentajes** (`reportes/PastelesReporte.tsx`, Recharts): en la pantalla de Reporte personalizado (con los tickets filtrados, arriba de la lista) y del Informe del mes y del trimestre: por categoría, por estado y por técnico, con el porcentaje en cada porción, la leyenda con el porcentaje y, al pasar el mouse, cuántos tickets son. Cada categoría, estado y técnico tiene siempre el mismo color (revisados para daltonismo); "Sin categoría todavía" y "Sin técnico asignado" en gris. Rosa pidió verlos primero: decidir cuáles se quedan. No van en el PDF.
- **Reportes en PDF:** al final del reporte personalizado y del informe del mes y del trimestre, las firmas del **técnico** y del **supervisor**, cada una con el espacio para firmar y Nombre, Grado, Cédula y Fecha en blanco para llenar a mano (`FIRMAS_HTML` en `main/reportes.ts`). Revisado con un reporte de ejemplo.
- **Excel de los reportes:** Rosa avisó que no se descargaba. La función de la app (`reporteExcel`), corrida en Electron con los tickets reales de la laptop, guarda bien y Microsoft Excel lo abre. **La falla:** el nombre propuesto era el mismo todo el día ("Reporte HelpDesk 2026-11-09.xlsx"); el segundo reporte del día, con el primero todavía abierto en Excel, no se podía guardar y salía "No se pudo guardar el reporte: EBUSY: resource busy or locked" (comprobado). **Arreglo** (`main/reportes.ts`): el nombre propuesto lleva la hora ("Reporte HelpDesk 2026-11-09 11h45.xlsx"), y si el archivo está abierto en otro programa (EBUSY, EPERM o EACCES), el aviso dice "el archivo ... está abierto en otro programa (Excel o el lector de PDF). Ciérrelo, o guarde el reporte con otro nombre." Vale también para los PDF.
- **Base de la laptop de Rosa:** desde hoy la app usa `HelpDesk_prueba_respaldo` (`config.json`). Es una copia sana: al aplicar la 031 en `HelpDesk` sin `PGCLIENTENCODING=UTF8`, `psql` leyó el archivo como WIN1252 y las tildes quedaron dañadas ("aÃ±o"); la 032 falló. Se restauró el respaldo previo en la copia y se aplicaron de la 031 a la 035 con UTF-8. `HelpDesk` queda como estaba, sin usar (Rosa pidió no borrar nada). Respaldos en `Documentos\HelpDesk respaldos`. **Al aplicar migraciones en Windows, usar `PGCLIENTENCODING=UTF8`.**
- El respaldo de la oficina (`HelpDesk_2026-11-09.7z`) está bajado en `Documentos\HelpDesk respaldos`, sin abrir: falta 7-Zip en la laptop y la clave.

### 2026-11-09 (PC de la oficina) - Numeración de tickets por año (migración 034)

- **Pedido del ingeniero** (con el cierre de año, 031): cada año la numeración empieza en 001. El ticket se nombra **"001/2027"** en todas las pantallas, avisos, PDF y Excel, igual que la hoja impresa ("TICKET N.º 001 / 2027").
- **En la base** (`034_numeracion_por_anio.sql`): `tickets.anio` y `tickets.numero` (únicos juntos), tabla `numeracion_anual` (el último número de cada año; se bloquea la fila al apartar, así dos PCs nunca reciben el mismo). `reservar_ticket_del_anio()` aparta el número al presionar "Generar ticket" y lo devuelve con su año. Un disparador le pone al ticket el año y el número de su reserva; otro impide cambiarlos. El **id interno no se reinicia**: sigue uniendo historial, reservas y lo demás. Un ticket generado el 31 de diciembre y registrado pasada la medianoche se queda en el año en que se generó.
- **Los tickets de antes conservan su número** (numero = id, año 2026): las hojas ya impresas siguen valiendo. Se rellenaron sin los disparadores, para no anotar una "corrección" en su historial.
- **En la app:** `numeroDelTicket()` en `shared/nombres.ts` es el único lugar que arma "001/2027" (pantallas, PDF de la orden, Excel y nombre del archivo). Bajas busca por N.º y año (el año actual viene elegido). Consulta filtra por el N.º del año. Los títulos ya no repiten "- Año 2026".
- Aplicada en la oficina con `usuario_app.sql` (respaldo antes: `HelpDesk_2026-11-09_antes_de_migracion_034.backup`). Tickets 001 a 007 iguales; el próximo de 2026 es el 009 (el 008 se generó y se canceló).
- Pruebas: `npm run test:db` 106 de 106 (2 nuevas de la 034), `npm test` 67 de 67.
- **En casa y en la laptop de Rosa:** aplicar la 034 y después `usuario_app.sql` (o restaurar un respaldo nuevo de la oficina).

### 2026-11-09 (PC de la oficina) - Ideas de un desarrollador amigo: pantallas en recuadros e iconos; equipos en Altas

- **Ideas tomadas** de un amigo de Christopher que hizo un HelpDesk grande en otra empresa. **No se tomaron:** superusuario con panel de quejas (es para un HelpDesk de toda la empresa, no del módulo de TICs) ni la app de celular (necesita servidor con API, redes y ciberseguridad).
- **Consulta** (75034d9): tres recuadros con fondo propio (Solicitante, Filtros de búsqueda, Resultados); filtro nuevo por N.º de ticket; en cada fila, iconos para ver la orden o imprimir solo esa, bajo la columna "Opciones"; tabla centrada. Estilo `.recuadro` en `main.css`.
- **Modificación, Bajas y Consulta de equipos** (a81da74): el mismo estilo. Modificación muestra ahora los datos del solicitante; lápiz para modificar. Bajas: papelera roja para dar de baja (solo administrador y si se puede), documento para ver.
- **Altas con los equipos de la persona** (Control de equipos, fase 2; sin migración): en el paso 2, debajo de "Código del equipo", salen los equipos a cargo del solicitante según el inventario; con un clic se llenan el código y el modelo (`EquiposDePersona.tsx`). Si se escribe o escanea un código de otra persona, avisa de quién es; si no está en el inventario, lo dice. Canales `equipos:de-persona` y `equipos:por-codigo`, también para el técnico (solo leen).
- Pruebas: `npm test` 66 de 66.

### 2026-11-09 (PC de la oficina) - Respaldo diario arreglado y cifrado

- **Problema:** el respaldo diario fallaba desde el 5 de noviembre ("Falta la seccion admin... en config.json"): buscaba la clave de PostgreSQL en texto plano en `config.json`, que solo la tiene cifrada para la app. Y los respaldos de antes salían **sin cifrar**, porque nunca se había guardado la frase de respaldo.
- **Arreglo:** `respaldo.ps1` usa la clave de `config.json` si está y, si no, el archivo de claves de PostgreSQL del usuario de Windows (`%APPDATA%\postgresql\pgpass.conf`, solo ese usuario lo lee). Nuevo `guardar_clave_postgres.ps1`: pide la clave (no se ve), prueba la conexión y la guarda ahí. Christopher corrió ese script y `guardar_clave_respaldo.ps1` (frase de cifrado, anotada en papel).
- **Probado:** respaldo a mano `HelpDesk_2026-11-09_0902.backup.cifrado` OK. La tarea "HelpDesk - Respaldo diario" corre a las 13:30 y, si la PC estaba apagada, al encenderla.
- Los respaldos viejos sin cifrar de `D:\Respaldos_HelpDesk` se borran solos a los 30 días (los "antes de migración" también).
- Falta: la copia fuera del servidor (`"respaldo": { "copiaEn": "..." }` en `config.json`, por ejemplo un disco externo o una carpeta compartida de otra PC).

### 2026-11-09 (PC de la oficina) - Respaldo cifrado para sincronizar las bases

- **Pedido de Christopher:** las bases de casa y de la laptop de Rosa daban problemas de integridad con la de la oficina. Se sube un respaldo de la oficina para que todas queden iguales.
- **Respaldo:** `pg_dump` de la oficina (migraciones 001 a 033), cifrado con 7-Zip en **AES-256 con los nombres cifrados** (`HelpDesk_2026-11-09.7z`). Se subió como **Release** del repositorio privado (`respaldo-2026-11-09`), no dentro del historial de git: se puede reemplazar o borrar sin reescribir el historial. Un primer intento en `.zip` quedó con ZipCrypto (se rompe fácil) y se descartó. La copia sin cifrar se borró. La clave se entrega en persona; nunca en el repositorio ni en la bitácora.
- **Restaurar en casa o en la laptop de Rosa** (reemplaza toda la base de esa PC; lo que tenga solo esa PC se pierde):
  1. Cerrar la app HelpDesk.
  2. Bajar el respaldo: `gh release download respaldo-2026-11-09 -D D:\Respaldos_HelpDesk` (o desde GitHub, sección Releases).
  3. Abrirlo con 7-Zip (clic derecho, "Extraer aquí") y escribir la clave.
  4. Borrar la base y crearla de nuevo, vacía, y restaurar:
     - `dropdb -U postgres HelpDesk`
     - `createdb -U postgres HelpDesk`
     - `pg_restore -U postgres -d HelpDesk "D:\Respaldos_HelpDesk\HelpDesk_2026-11-09.backup"`
  5. Si en esa PC la clave de `helpdesk_app` es otra, volver a correr `usuario_app.sql` (el usuario de PostgreSQL y su clave no van en el respaldo).
  6. Borrar el `.backup` extraído: no debe quedar sin cifrar.
- ⚠️ La clave del cifrado es débil (la eligió Christopher para el desarrollo). Antes de subir respaldos con la app en uso real, usar una clave larga.

### 2026-11-08 (PC de casa de Christopher) - Casa al día con la oficina y migraciones 030 a 033
- El proyecto en casa ahora está en `C:\Proyectos\HelpDesk-FAE` (se movió el 2026-11-07).
- `git pull`: 18 commits de la oficina y de Rosa (hoja de trabajo con el formato de OrdenTrabajo, escalafón en CSV, quitar correo y hojas firmadas, cierre de año, control de claves, control de equipos fase 1).
- PostgreSQL estaba apagado: se encendió el servicio `postgresql-x64-18`.
- Respaldo antes: `Documents\Respaldos-BasesDatos\PostgreSQL\HelpDesk-antes-de-migraciones-030-033_2026-11-08_2206.dump`. Aplicadas 030, 031, 032 y 033 y después `usuario_app.sql`.
- Pruebas: `npm test` 66 de 66, `npm run test:db` 104 de 104. App abierta con `npm run dev`.

### 2026-11-06 (PC de la oficina) - Control de equipos, fase 1 (migración 033)

- **Pedido de Christopher:** un control de equipos parecido a la generación de tickets, usando como prototipo de inventario la plantilla de activos de información (hoja "Equipos Informáticos"). **Decisiones:** el ID EQUIPO (código del bien, el sticker) identifica a cada equipo; primero cargar y consultar. Quedan para después: ingreso, modificación y bajas de equipos, reportes, y elegir en Altas el equipo de la persona.
- **Nuevo menú "Control de equipos"** (solo administrador):
  - **Cargar inventario:** se elige el reparto y el Excel o CSV. Se ve un resumen (nuevos, cambian, sin cambios, sin responsable, del reparto que no vienen, filas con error) y no se cambia nada hasta "Aplicar". Los equipos del reparto que no vienen en el archivo no se tocan, solo se cuentan. Si el archivo no trae el responsable de un equipo que ya lo tenía asignado a mano, se conserva.
  - **Equipos sin responsable:** los que no se encontraron en el escalafón; se asigna la cédula a mano o se busca por nombre.
  - **Consulta de equipos:** busca por ID, serial, MAC, IP, cédula o nombre del responsable, y por reparto. Al abrir un equipo se ven sus datos, sus tickets (los que anotaron ese código en Altas, 022) y su historial.
- **Responsable:** se busca en el escalafón por su nombre, sin el grado y en cualquier orden. Si coincide con una sola persona se guarda su cédula; si coincide con varias o ninguna, queda sin responsable.
- **Lector a prueba de errores:** se separó de `escalafonExcel.ts` en `tablaExcel.ts` (Excel o CSV, tipo por contenido, primera hoja con los títulos, mensajes claros). Lo usan el escalafón y el inventario. `shared/inventario.ts` reconoce los títulos (también los de OCS Inventory) y revisa cada fila: sin código, código repetido, "S/N", "PERSONAL" o "EQ. NUEVO" en lugar del código, o una capacidad (GB) por columna corrida.
- **Con la plantilla de prueba:** 181 equipos se pueden cargar; 183 filas tienen error, sobre todo 100 con "S/N" en el ID EQUIPO y 57 sin código. Hay que ponerles el código del bien en el archivo para cargarlos.
- **Migración 033** `033_equipos.sql`: tablas `equipos`, `equipos_historial`, `cargas_inventario` e `inventario_nuevo` (de paso); funciones `preparar_inventario`, `clasificar_inventario`, `vista_previa_inventario`, `aplicar_inventario`, `descartar_inventario` y `asignar_responsable`. La app solo lee las tablas y escribe con las funciones. Aplicada en la oficina con `usuario_app.sql` (respaldo antes: `antes_033.backup`). `.gitignore` ignora también `*.dump`.
- Pruebas: `npm run test:db` 104 de 104 (3 nuevas de la 033), `npm test` 66 de 66 (8 nuevas del inventario).
- **En casa y en la laptop de Rosa:** aplicar la 033 y después `usuario_app.sql`.

### 2026-11-06 (PC de la oficina) - Control de claves (migración 032)

- **Pedido de Christopher:** pantalla de usuarios, clave para los técnicos y reglas de clave segura.
- **Reglas** (`revisar_clave_segura` en la base y `shared/claves.ts` en la pantalla): al menos 8 caracteres, una mayúscula, una minúscula y un número, sin espacios y distinta de la anterior. Valen para cambiar, recuperar, crear y restablecer. Las pantallas muestran en vivo qué le falta a la clave (`ReglasClave.tsx`).
- **Técnicos con clave:** eligen su nombre y escriben su clave. La primera vez (o después de que el administrador se la restablezca) la crean ahí mismo. Mismo bloqueo que el administrador: 5 fallos, 5 minutos. También pueden usar "Cambiar clave". La app ya no puede leer la clave cifrada de `tecnicos`: `usuario_app.sql` le da solo las columnas que usa.
- **Clave temporal obligatoria:** si un administrador entra con una clave temporal (GENERAL, o la que da "Usuarios y claves"), la ventana "Cambie su clave temporal" no se puede cerrar hasta poner una propia. Se quitó el aviso amarillo que estaba oculto.
- **"Usuarios y claves"** (menú "Actualizar la base", solo administrador, `pages/admin/Usuarios.tsx`): administradores y técnicos con su estado (activo, bloqueado, clave temporal o sin clave) y el último ingreso. Nuevo administrador y Restablecer clave muestran una clave temporal una sola vez. Restablecer a un técnico le borra la clave para que cree una nueva. Desbloquear y activar o desactivar; nadie se desactiva a sí mismo y siempre queda un administrador activo. Las claves nunca se ven.
- **Migración 032** `032_control_de_claves.sql` aplicada en la oficina con `usuario_app.sql` (respaldo antes: `HelpDesk_2026-11-06_antes_de_migracion_032.backup`). ⚠️ En la oficina el administrador "general" sigue con la clave temporal GENERAL: al entrar tendrá que cambiarla. Los 2 técnicos crearán su clave la primera vez que entren.
- Pruebas: `npm run test:db` 101 de 101 (4 nuevas de la 032; las de la 017 y 018 usan ahora claves que cumplen las reglas), `npm test` 58 de 58.
- **En casa y en la laptop de Rosa:** aplicar la 032 y después `usuario_app.sql`.

### 2026-11-06 (PC de la oficina) - "Altas" se veía oscuro en el menú

- Con un ticket a medias, "Altas" lleva un punto rojo (Badge). El texto iba dentro del Badge, que lo pintaba con el color oscuro por defecto: en el menú azul marino casi no se veía. Ahora el texto va fuera y el punto rojo al lado (`App.tsx`).

### 2026-11-06 (PC de la oficina) - Cierre de año (migración 031)

- **Regla del ingeniero:** al terminar el año el sistema se cierra. Los últimos 7 días del año no se reciben equipos (su plazo de 7 días pasaría al año siguiente). Los tickets que siguen abiertos (los de 7 días, los de 30 en espera y los archivados de 3 meses) se cierran como NO SOLUCIONADO, y quien siga con el problema genera un ticket nuevo en el año nuevo.
- **Decisiones de Christopher:** el cierre es automático; si el equipo sigue en TICs, el ticket queda NO SOLUCIONADO pero el equipo sigue "por devolver" hasta marcar "Equipo devuelto"; son 7 días (desde el 25 de diciembre), ajustables en `configuracion` (`dias_sin_recibir_fin_anio`).
- **Por qué no se "encera" la base:** en el sistema viejo (FoxPro, `D:\SIST.DOC.2025 VALIDO VACIO`) cada año empieza con una copia vacía porque su contador y sus reportes no separan años. En PostgreSQL los tickets se quedan con su año y la base aguanta muchos años; se cierra el año sin borrar nada. Falta la numeración por año (001 / 2027), que es el siguiente paso.
- **Migración 031** `031_cierre_de_anio.sql`:
  - `recibe_equipos()` y el disparador `tickets_fin_de_anio`: desde el 25 de diciembre no se registra un ticket con el equipo en TICs ni se vuelve a recibir uno. Fechas en hora de Ecuador (`hoy_ecuador()`).
  - `cerrar_anio(año)`: pasa a NO SOLUCIONADO los tickets abiertos de ese año, con `tickets.cierre_anio` y la nota "Cerrado por fin del año…" fechada el 31 de diciembre. Una sola vez por año (`cierres_anio`). `cerrar_anios_pendientes()` la llama para el año anterior y cualquier año viejo con tickets abiertos; la llama `archivar_vencidos()`, que las apps corren al abrir y cada 2 minutos.
  - `tickets_antes`: a NO SOLUCIONADO desde un estado abierto solo con el cierre; un NO SOLUCIONADO con el equipo en TICs acepta "Equipo devuelto"; un ticket de un año cerrado ya no se reabre ni se reactiva ("Genere un ticket nuevo").
  - Aplicada en la oficina con `usuario_app.sql` (respaldo antes: `HelpDesk_2026-11-06_antes_de_migracion_031.backup`). Quedó 2025 cerrado con 0 tickets.
- **App:** Altas desactiva "La persona deja el equipo en TICs" esos días y explica por qué. Los cerrados por fin de año con el equipo en TICs salen en "Equipos por devolver", en la campana y con el botón "Equipo devuelto" (sin "Reabrir").
- **Respaldo de cierre:** `respaldo.ps1` guarda el primer respaldo de enero como `HelpDesk_cierre_AAAA` y no lo borra nunca. ⚠️ El respaldo diario de la oficina falla desde el 5-nov porque `config.json` no tiene la sección `admin`: hay que arreglarlo antes de enero.
- Pruebas: `npm run test:db` 97 de 97 (4 nuevas de la 031), `npm test` 56 de 56.
- **En casa y en la laptop de Rosa:** aplicar la 031 y después `usuario_app.sql`.

### 2026-11-05 (Laptop de Rosa) - Laptop nueva de Rosa: base con datos, LocalSend y escalafón en CSV
- **Laptop nueva** (usuario de Windows `rosys`): el proyecto de trabajo está en `C:Users
osysProyectosHelpDesk-FAE`. Ese día se clonó por error una segunda copia en `C:Users
osysHelpDesk-FAE` (desde ahí salieron la plantilla `OrdenTrabajo.docx` y el pull request 1). Su `config.json` tiene la clave de postgres: borrar esa copia cuando Rosa lo decida.
- **La base `HelpDesk` de la laptop estaba vacía:** tenía las 29 migraciones, pero 0 personas, grados, repartos y tickets (nunca se cargó el escalafón). El respaldo que había en la laptop (`HelpDesk-antes-de-migraciones-024-029_2026-11-03.dump`) también estaba vacío. Los datos no van por GitHub (datos personales, LOPDP): se descartó subir un respaldo temporal a una rama, porque borrar la rama no lo borra del historial.
- **Respaldo de Christopher por LocalSend** (red local, cifrado, sin nube; instalado con `winget install LocalSend.LocalSend`): `HelpDesk_para_Rosa_2026-11-05.backup`, con la 030. Se guardó la base anterior (`HelpDesk-antes-de-cargar-respaldo-de-Christopher_2026-11-05.dump`) y se restauró: 8.113 personas, 24 grados, 38 repartos, 6 tickets. **Ojo:** el archivo sigue en Descargas y tiene datos personales.
- La carpeta `Proyectos` se puso en `main` y la app se abrió con su `config.json` (la clave de `helpdesk_app` ya estaba cifrada ahí).
- **Escalafón en CSV:** el archivo del 22-dic-2025 era un CSV con nombre `.xlsx` y la app daba "invalid signature: 0x222c2222". Se hizo la rama `rosa-escalafon-csv` (pull request 2, ya unida por Christopher) para leer Excel o CSV. No abrir el CSV en Excel para guardarlo como .xlsx: Excel le quita el 0 a las cédulas.

### 2026-11-05 (PC de la oficina) - Teléfonos convencionales con doble cero corregidos

- En la base había 40 teléfonos convencionales guardados con dos ceros (`00` + provincia + 7 dígitos, por ejemplo "0072576568"). Venían de la carga inicial de octubre: Excel había quitado el 0 del convencional y al cargarlo se le pusieron dos para llegar a 10 dígitos. Un convencional es `0` + provincia (2 a 7) + 7 dígitos, 9 en total.
- Christopher probó "Actualizar escalafón" con el CSV del 22-dic-2025 y la vista previa mostró 41 actualizados (los teléfonos) y 8.072 sin cambios. Se aplicó esa carga (número 3), con respaldo antes (`HelpDesk_2026-11-05_antes_de_corregir_telefonos.backup`). Ahora hay 0 convencionales con doble cero y 40 bien escritos.
- **Quedan 56 teléfonos que no sirven y no tienen arreglo seguro:** 39 parecen celulares a los que les falta un dígito (`009` + 7), 12 empiezan con `000` y 5 están mal escritos. La app ya los toma como inválidos: Altas pide el teléfono cuando esa persona viene y al guardarlo queda bien.

### 2026-11-05 (PC de la oficina) - Rama `rosa-escalafon-csv` unida: el tipo de archivo se reconoce por su contenido

- Rosa y Christopher hicieron a la vez que el escalafón acepte CSV (entrada de Rosa más abajo). Al unir quedó el código de la oficina, que además lee UTF-16, tabulador, todas las hojas y más formas de los títulos, y da mensajes claros. Los commits de Rosa quedan en la historia con su autoría.
- **De Rosa se tomó la idea clave:** el tipo se reconoce **por el contenido y no por el nombre**, porque a ella le llegó el escalafón como un CSV con el nombre terminado en `.xlsx`. Un `.xlsx` empieza con "PK" (es un ZIP); un `.xls` antiguo, con D0 CF 11 E0. Así, un CSV con cualquier nombre (.xlsx, .txt) se lee como CSV, y un `.xls` renombrado a `.xlsx` da el mensaje de "Guardar como".
- **Pendiente (aviso de Rosa):** en la base hay teléfonos fijos con un 0 de más (`00` + 8 dígitos). Una carga del escalafón corrige los que vengan bien en el archivo; falta ver los demás.

### 2026-11-05 (PC de la oficina) - Actualizar escalafón acepta Excel y CSV, a prueba de errores

- **Pedido de Christopher:** que el escalafón se pueda cargar en Excel o en CSV y que no falle por detalles del archivo.
- **Formatos:** `.xlsx` y `.csv`. Un `.xls` (Excel antiguo) no se lee y se explica cómo guardarlo como `.xlsx` o CSV. Archivos vacíos, de más de 30 MB o de más de 100.000 filas se rechazan con un mensaje claro.
- **CSV** (`shared/csv.ts`, con pruebas): detecta la codificación (UTF-8 con o sin BOM, UTF-16, o el ANSI de Windows del "CSV" de Excel en español, para que tildes y Ñ salgan bien), el separador (`;`, `,` o tabulador) y respeta las comillas (separadores, saltos de línea y comillas dentro de un campo).
- **Excel:** busca los títulos en todas las hojas (si hay una portada antes, la salta) y en las primeras 30 filas. Se arregló un fallo de ExcelJS que tumbaba la lectura de los `.xlsx` cuyo índice interno va después de las hojas (los que guardan LibreOffice, Google Sheets y otros programas).
- **Títulos** (`shared/escalafon.ts`): además de los del Excel del 22-dic-2025, reconoce "N° CÉDULA", "C.I.", "IDENTIFICACIÓN", "GÉNERO", "GRADO MILITAR", "REPARTO / UNIDAD", "TELÉFONO CELULAR", "MÓVIL"... Si vienen APELLIDOS y NOMBRES en columnas separadas, se juntan. Si faltan columnas, dice en qué fila buscó y cuáles faltan.
- **Números que deja Excel:** una cédula o un teléfono como "1712345675.0" o "1,712345675E+09" se vuelve a escribir con todas sus cifras (además del 0 que Excel quita, que ya se arreglaba).
- **Errores con palabras simples:** archivo abierto en Excel ("ciérrelo y vuelva a intentar"), archivo movido, `.xlsx` dañado o protegido con clave.
- `main/escalafonExcel.ts` ahora es `leerArchivoEscalafon` (con pruebas que crean archivos reales en una carpeta temporal). La pantalla dice "Elegir el Excel o CSV…" y qué columnas debe tener.
- Probado con los 5 escalafones de la PC de la oficina (3 CSV y 2 Excel): en todos, 8113 personas válidas y 0 errores, en menos de un segundo. Solo se contaron filas, sin mostrar datos ni tocar la base.
- `npm test` 54 de 54.

### 2026-11-05 (Laptop de Rosa) - Actualizar escalafón acepta Excel o CSV
- **Por qué:** el escalafón del 22-dic-2025 que tenía Rosa era un CSV con el nombre terminado en `.xlsx`. La app daba "No se pudo leer el Excel: invalid signature: 0x222c2222" (ExcelJS solo lee .xlsx). Desarrollo de Software puede entregar el escalafón como Excel o como CSV.
- `src/shared/csv.ts` (con prueba `csv.test.ts`): lee el CSV con comillas, separado por coma o por punto y coma (el que más aparece en la primera línea), en UTF-8 o en el texto de Windows (windows-1252), sin perder tildes ni la Ñ.
- `src/main/escalafonExcel.ts`: reconoce el tipo por el contenido y no por el nombre (un .xlsx empieza con PK). El Excel y el CSV pasan por la misma búsqueda de títulos y la misma revisión de filas (`nuevaLectura`).
- `ipc/escalafon.ts` y `Escalafon.tsx`: la ventana muestra .xlsx y .csv; el botón dice "Elegir el Excel o CSV…" y el error "No se pudo leer el archivo".
- **Ojo:** no abrir el CSV en Excel para guardarlo como .xlsx: Excel le quita el 0 inicial a las cédulas.
- Verificación: `npm run typecheck` sin errores, lint 0 errores, `npm test` 45 de 45. Con el escalafón real (sin subirlo): el CSV, el mismo CSV con nombre .xlsx y el Excel convertido dan 8.113 personas y 0 errores cada uno.
- Toca `src/main`, que es de Christopher: rama `rosa-escalafon-csv`, para que la revise antes de unirla a `main`.
- **Probado por Rosa en la app:** el CSV se lee y el resumen da 0 nuevos, 41 actualizados y 8.072 sin cambios. Los 41 son teléfonos fijos que en la base tienen un 0 de más (`00` + provincia + 7 dígitos, 10 en total); el archivo trae el número bien (`0` + provincia + 7 dígitos, 9 en total, válido según `telefono.ts`). Aplicar la carga los corrige.
- **Para Christopher:** en la base hay 91 teléfonos que empiezan con `00` (inválidos: 0 + provincia + 7 dígitos es el fijo). Parece que vienen de la carga inicial; la base de la oficina seguramente también los tiene. Esta carga corrige 41; falta ver los otros 50.

### 2026-11-05 (PC de la oficina) - Hoja de trabajo de Rosa unida a `main`

- Christopher revisó y unió las ramas de Rosa `rosa-orden-trabajo` (hoja impresa con el formato de `OrdenTrabajo.docx`, sin rayas y con marca de agua suave) y `rosa-hoja-orden-trabajo` (la plantilla `plantillas/OrdenTrabajo.docx`, que solo tiene los títulos de los campos, sin datos de personas).
- **Correo:** la hoja de Rosa llenaba "Correo:" del usuario y del técnico con `personal.correo`, que se quitó en la migración 030. Decisión de Christopher: la hoja sigue igual al Word oficial y "Correo:" sale **en blanco**, para llenarlo a mano si hace falta (como serie, RAM y disco). `TicketConsulta` ya no trae `correo` ni `tecnicoCorreo`; `directoria`, `seccion` y `tecnicoCedula` sí se quedan.
- "Preparar correo" (`hojaPdfEn`), que menciona la entrada de Rosa de abajo, ya no existe (030): la hoja nueva sale al imprimir la orden (`ordenesPdf`).
- **Commit nuevo de Rosa sin unir:** a las 09:17 Rosa subió a `rosa-hoja-orden-trabajo` (pull request 1) `85f1eae` "Orden de trabajo con el formato de la plantilla nueva": otra versión de la hoja, en tabla y con rayas, que también cambia la orden en pantalla. Está hecha sobre el código del 3-nov: lee `personal.correo` (quitado en la 030) y choca con la hoja ya unida. Decisión de Christopher: queda la hoja ya unida (sin rayas, con las líneas del mismo grosor y "Correo:" en blanco); ese commit no se une. Rosa lo ve con Christopher si quiere cambiar algo de la hoja.
- A los 2 commits de Rosa se les quitó la línea "Co-Authored-By" del asistente antes de subirlos (solo deben aparecer Christopher y Rosa); el contenido no cambió.
- **Líneas de distinto grosor** (lo vio Christopher en la hoja impresa): los cuadros con un borde quitado (`border-left: none` y `border-top: none`, para no duplicar la línea compartida) Chromium los dibuja con rellenos, y en el PDF se veían más oscuros que los demás, que van con contorno. Ahora todos los cuadros tienen sus 4 bordes y se montan 1 px sobre el de al lado (`margin-left: -1px`, `margin-top: -1px`): todos salen con contorno de 0,75 pt y la línea compartida es una sola. Revisado con una hoja de ejemplo con datos inventados.
- **Avisos de arriba debajo de la barra de la ventana:** "Orden de trabajo guardada. Abrir" salía encima de la barra de título, que sirve para arrastrar la ventana y se quedaba con los clics: "Abrir" solo respondía en su parte de abajo. En `main.css` los avisos (`.ant-message`) bajan a 41 px y, igual que las notificaciones, quedan como `no-drag`. Vale para todas las pantallas.

### 2026-11-05 (PC de la oficina) - Se quitan el correo y las hojas firmadas (migración 030)

- **Pedido de Christopher:** en TICs le dijeron que el correo no se va a usar y que ellos mismos verán cómo firman. La orden de trabajo se sigue imprimiendo igual (Consulta, "Imprimir orden") y la firman como decidan.
- **Migración 030** `030_quitar_correo_y_hojas_firmadas.sql`: deshace la 027 y la 028. Quita `personal.correo`, `guardar_correo()`, `hojas_firmadas`, `adjuntar_hoja_firmada()`, `notificaciones`, el disparador `tickets_notificar`, `marcar_aviso_enviado()`, la clave `hojas_firmadas_desde` de `configuracion` y los cambios de correo de `personal_historial`. Las notas "Hoja firmada adjuntada" del historial de tickets se quedan. La 027 y la 028 no se borran porque ya estaban aplicadas. Aplicada en la oficina con `usuario_app.sql` (respaldo antes: `HelpDesk_2026-11-05_antes_de_migracion_030.backup`); allí solo había datos de prueba (1 correo, 2 avisos, ninguna hoja).
- **App:** sin el campo "Correo institucional" en Altas, sin el panel de la hoja firmada y "Preparar correo" en la orden de Consulta, y sin la pantalla "Hojas por firmar" del menú. Se borraron `HojaFirmadaPanel.tsx`, `HojasPorFirmar.tsx`, `shared/correo.ts`, `shared/avisoCorreo.ts`, `shared/firmas.ts` (con sus pruebas), `main/datos/hojas.ts` y `main/ipc/hojas.ts`. `nombreHoja` ya no agrega "- FIRMADA".
- Pruebas: `npm run test:db` 93 de 93 (se quitaron las de la 027 y la 028 y hay una de la 030), `npm test` 37 de 37.
- **En casa y en la laptop de Rosa:** aplicar la 030 y después `usuario_app.sql`.

### 2026-11-05 (PC de Rosa) - Hoja de trabajo subida a GitHub para que la revise Christopher
- La rama `rosa-orden-trabajo` (hoja de trabajo con el formato de `OrdenTrabajo.docx`, sin rayas y con la marca de agua suave) se subió a GitHub. **No está unida a `main`**: falta que Christopher la revise y la una.
- Hasta que se una, la hoja nueva solo sale en la laptop de Rosa. Las otras PCs y el instalado siguen imprimiendo la hoja anterior.
- La hoja nueva sale al imprimir la orden de trabajo (`ordenesPdf`) y en "Preparar correo" (`hojaPdfEn`).
- Se generó otra vez una hoja de ejemplo con datos inventados (ticket 013/2026, SOLUCIONADO), con el `printToPDF` de Electron (A4), para que Rosa la vea. No va a git.
- La rama local `rosa-hoja-trabajo` (el Word anterior) no se sube: quedó reemplazada.

### 2026-11-04 (PC de Rosa) - Hoja de trabajo: datos sin raya y marca de agua suave
- Rosa cambió `OrdenTrabajo.docx` y se ajustó `src/main/ordenTrabajo.ts` a la versión nueva:
  - Los datos (nombre, cédula, correo, fechas, marca, etc.) ya no llevan raya debajo. Solo el N.º de ticket la conserva.
  - El escudo de Comunicaciones de fondo es más pequeño (380 × 450 px) y va centrado, desde el cuadro de datos hasta Observaciones.
- Marca de agua: se probaron varios tonos con Rosa (más oscura, difuminada, y luego más clara). Quedó suave, con opacidad 0,1 y sin difuminar.
- Verificación: `npm run typecheck` sin errores, lint con 0 errores en los archivos cambiados y `npm test` 42 de 42. Hoja de ejemplo con datos inventados generada con el `printToPDF` de Electron (A4) y aprobada por Rosa.
- Commit en la rama `rosa-orden-trabajo` (subida a GitHub el 2026-11-05, ver la entrada de arriba).

### 2026-11-03 (PC de Rosa) - Hoja de trabajo impresa con el formato de `OrdenTrabajo.docx`
- Rosa dio la hoja definitiva: `OrdenTrabajo.docx` (en su carpeta Descargas; no va a git). `src/main/ordenTrabajo.ts` se rehízo cuadro por cuadro según ese Word:
  - **Encabezado:** las alas de la FAE al centro, "FUERZA AÉREA ECUATORIANA", "DIRECCIÓN DE LA ADMINISTRACIÓN CENTRAL FAE", "DEPARTAMENTO DE TIC - DIRECCIÓN DIRACE" y "TICKET N.º 013 / 2026". Ya no muestra el estado.
  - **Datos de usuario:** nombre, cédula, directoría (con la sección si la tiene), teléfono y correo.
  - **Datos del técnico** en su propio cuadro (nombre, cédula y correo) y, debajo, otro cuadro con la fecha de inicio (cuando pasó a EN PROCESO) y la fecha de fin (SOLUCIONADO, NO SOLUCIONADO o ANULADO).
  - **Descripción problema** junto a **Firma usuario**, y debajo **Observaciones**. La hoja no tiene "Trabajo realizado": la falla encontrada, la solución y los motivos de baja, espera y devolución van en observaciones.
  - **Detalles del equipo** (marca, modelo, serie, RAM, disco) junto a **Tipo de equipo** (tipo y código). La marca es la primera palabra del modelo guardado ("DELL OPTIPLEX 7090").
  - **Tres firmas:** técnico (con su nombre impreso abajo), supervisor y jefe de departamento.
  - Lo que la base no guarda (serie, RAM, disco y tipo de equipo) sale en blanco para llenarlo a mano. Se quitaron "Entregado por" y "Retirado por", que no están en el Word.
  - Imágenes: las mismas de Christopher (`hoja_logo_limpio.png` y `hoja_marca_agua_limpia.png`), que son las del Word.
- `src/main/datos/consulta.ts` y `src/shared/tipos.ts`: `TicketConsulta` trae `directoria`, `seccion`, `correo` (de la persona), `tecnicoCedula` y `tecnicoCorreo` (el correo del técnico sale de su ficha en `personal`, por su cédula). No hace falta una migración: `helpdesk_app` ya puede leer esas columnas.
- La vista de la orden en pantalla (`OrdenConsulta.tsx`) no cambió: solo cambió la hoja impresa en PDF.
- Verificación: `npm run typecheck` sin errores, `npm run lint` con 0 errores y `npm test` 42 de 42. Se generó una hoja de ejemplo con datos inventados (con el mismo `printToPDF` de Electron, A4) y se comparó con el Word: coincide. `npm run test:db` no se pudo correr porque el escalafón de esta laptop está vacío.
- Rama `rosa-orden-trabajo`, que sale del `main` actual. Reemplaza a la rama local `rosa-hoja-trabajo` (con el Word anterior, `HOJA DE TRABAJO.docx`), que queda sin usar.

### 2026-11-03 (PC de Rosa) - Laptop de Rosa al día con GitHub y migraciones 024 a 029
- Proyecto ahora en `C:\Users\rosys\Proyectos\HelpDesk-FAE` (equipo `Rosita`), con PostgreSQL 18.6. Git configurado como `RositaQuito` y con sesión de GitHub iniciada.
- `main` traído de GitHub, hasta el commit `b61cdc9`. No cambiaron las librerías: no hizo falta `npm install`.
- Base `HelpDesk` de la laptop: antes tenía de la 001 a la 023. Se hizo un respaldo en `Documentos\HelpDesk respaldos\HelpDesk-antes-de-migraciones-024-029_2026-11-03.dump` y se aplicaron de la 024 a la 029 en orden y luego `usuario_app.sql` (`helpdesk_app` ya existía y conserva su clave). Base: 001 a 029.
- ⚠️ **El escalafón está vacío en esta laptop:** `personal`, `repartos` y `grados` tienen 0 filas, y `tickets` también. Por eso `npm run test:db` no arranca: falla en `migraciones.test.ts:78`, porque no encuentra ninguna persona. Falta restaurar el escalafón desde `HelpDesk.backup` (no está en esta laptop) o cargarlo de nuevo.
- **Hoja de trabajo de Rosa, sin unir:** la orden de trabajo rehecha como `HOJA DE TRABAJO.docx` (alas de la FAE y escudo de Comunicaciones de fondo) quedó en la rama local `rosa-hoja-trabajo` (commit `cb81e3e`, todavía no subida). Choca con los cambios de Christopher en `ordenTrabajo.ts`, `logos.ts`, `reportes.ts`, `consulta.ts`, `tipos.ts` y la bitácora (logo y marca de agua nuevos de la hoja). Más tarde la reemplazó la hoja de `OrdenTrabajo.docx` (ver la entrada de arriba).

### 2026-11-05 (Laptop de Rosa) - Plantilla de la orden de trabajo en Word
- Rosa subió la hoja `plantillas/OrdenTrabajo.docx`: la orden de trabajo en blanco del Departamento de TIC (datos del usuario, del técnico y del equipo, descripción, observaciones y firmas). Sin datos personales.
- Está en la rama `rosa-hoja-orden-trabajo`, pendiente de que Christopher la revise antes de unirla a `main`.

### 2026-11-03 (PC de casa de Christopher) - Reporte personalizado vuelve a su base
- Christopher: la base es el diseño de tres columnas que le gustaba; de sus fotos de referencia solo se toman detalles, sin cambiar la base (no había que cambiar el calendario que se diseñó). Se deshizo el formulario de etiquetas a la izquierda.
- `VistaPasos.tsx` de nuevo en tres columnas: casillas de estados con su número, atajos de periodo, "Otro mes" y el calendario a la vista, filtros opcionales y Descargar. De las fotos: botón "Limpiar" arriba a la derecha y la lista de tickets visible debajo con el título "Tickets del reporte (N)" (antes plegada). Los filtros se aplican en vivo, como antes.
- Categoría y técnico tienen "todas" / "todos" como primera opción también en Tickets anulados.

### 2026-11-03 (PC de casa de Christopher) - Categoría y técnico: "Todos" se puede volver a elegir
- Christopher no veía la diferencia entre "Todos" y "(sin asignar)", y una vez elegido un técnico no se podía volver a "Todos" (solo con la x escondida).
- `reportes/comun.ts`, `opciones()`: "Todos" (o "Todas") es la primera opción de la lista y quiere decir no filtrar; los tickets que todavía no tienen técnico o categoría van al final como "Sin técnico asignado" o "Sin categoría todavía". Lo mismo en las líneas del archivo ("Técnico: sin técnico asignado"). Tickets anulados usa los nuevos nombres.

### 2026-11-03 (PC de casa de Christopher) - Reporte personalizado con el estilo de las referencias
- Christopher mostró capturas de sistemas de reportes como referencia: formulario sobrio con la etiqueta a la izquierda, "Ver reporte" y "Limpiar", y debajo el resultado con los botones de descarga sobre la tabla.
- `VistaPasos.tsx`: Estados (lista de varios, vacío es todos), Periodo (Este mes, Mes anterior, Este trimestre, Trimestre anterior, Todas las fechas, Otro mes o Entre dos fechas; los dos últimos abren su campo: un mes de la lista o el calendario), Categoría y Técnico. Los filtros se aplican al pulsar "Ver reporte"; "Limpiar" vuelve a este mes y todos los estados.
- Debajo de una línea: cuántos tickets y qué lleva, "Descargar Excel" y "Descargar PDF", y la lista siempre visible.
- `Reportes.tsx`: la lista de Reporte personalizado ya no es la corta (N.º, fecha, estado); es la misma de los anulados, con Solicitante, Requerimiento, Categoría (nueva), Técnico, Estado y "Ver detalle", que abre la orden con "Volver al reporte".

### 2026-11-03 (PC de casa de Christopher) - Reporte personalizado: se probó con color y se volvió al diseño sobrio
- **Resultado:** a Christopher no le gustó: los colores se ven "hechos por IA" y los títulos en pregunta no se ven profesionales. Se volvió al diseño anterior (casillas y tres columnas) con títulos simples "1. Estados", "2. Periodo", "3. Descargar", "Filtros opcionales" para categoría y técnico, y se dejó "Otro mes" (un mes de la lista; solo se marca el atajo, el mes o el calendario que se usó). Se quitaron `TONOS` y los estilos `.paso-reporte`, `.estado-reporte` y `.resumen-reporte`. Lo de abajo es lo que se probó.
- Pedido de Christopher: la pantalla le gustaba pero no era intuitiva. `VistaPasos.tsx` rehecha con los mismos tres pasos:
  - Cada paso con su número en un círculo azul, título y una línea de ayuda.
  - 1 "¿Qué tickets?": cada estado es una tarjeta de su color con cuántos tickets hay; un clic la marca (con un visto) o la desmarca, y se pueden marcar varias. Arriba "Todos los estados".
  - 2 "¿De qué fechas?": los atajos, "Otro mes" (elegir un mes de la lista) y el calendario; solo queda marcado el que se usó. Categoría y técnico pasan a "Más filtros", que se abre ahí mismo y dice cuántos filtros hay puestos.
  - 3 "Descargar": el número de tickets en grande, lo que lleva en etiquetas de colores y primero "Descargar PDF para imprimir", luego "Descargar Excel". Si no hay tickets, lo dice.
- Los colores de los estados (`TONOS`) pasan a `reportes/comun.ts`. Estilos `.paso-reporte`, `.estado-reporte` y `.resumen-reporte` en `main.css`.
- Se quitó `VistaEstados.tsx` y las vistas mensual y trimestral de `Reportes.tsx`: ahora son el informe con cifras.

### 2026-11-03 (PC de casa de Christopher) - El informe del mes y del trimestre se descarga en PDF
- Christopher aprobó el informe ("si me gustó") y faltaba imprimirlo. Botón "Descargar PDF" arriba, junto al mes o trimestre; al guardar, "Abrir" lo abre en el lector de PDF para imprimir.
- El PDF (A4 vertical, con el sello de la FAE y "Página N de M") lleva lo mismo que la pantalla: las seis cifras, Mes a mes (trimestre), Por categoría y Por técnico. La pantalla manda los textos ya calculados (`DatosInforme`); `main/ipc/reportes.ts` (`reportes:informe`, solo administrador) revisa la forma y el largo, y `main/reportes.ts` (`informePdf`) arma la hoja. Nombre propuesto: "Informe del mes noviembre de 2026.pdf".
- Se quitó el aviso de "Vista previa".

### 2026-11-03 (PC de casa de Christopher) - Se quitó WhatsApp
- Decisión de Christopher: por ahora no se sabe si se usará, así que se borra todo rastro de la app. Se quitaron `shared/whatsapp.ts` y su prueba, `components/BotonWhatsApp.tsx`, `main/ipc/whatsapp.ts`, `abrirWhatsApp` del preload y el botón "Avisar por WhatsApp" de Atención técnica y de la orden en Consulta. No tocaba la base.
- Si se necesita de nuevo, está en el historial de git (commit del 2026-10-30 de la oficina). Las entradas viejas de la bitácora se dejan como historia.
- `npm test`: 42 de 42 (las 4 pruebas de WhatsApp se fueron con su archivo).

### 2026-11-03 (PC de casa de Christopher) - Cada opción del menú con su propia función (vista previa del informe)
- Pedido de Christopher: si una opción hace lo mismo que otra, se absorbe. Plan aprobado: "Incidencias del mes" y "Equipos por devolver" pasan a Atención técnica; "Esperando pieza" se llama "Archivados y no solucionados"; "Tickets anulados" pasa a Reporte personalizado; Reporte del mes y del trimestre pasan a ser un informe con cifras.
- Hecho primero, como vista previa: `reportes/InformePeriodo.tsx`, menú Reportes, "Informe del mes" (`/informe-del-mes`) e "Informe del trimestre" (`/informe-del-trimestre`). Cifras de los tickets registrados en el periodo: llegaron, solucionados, siguen abiertos, no solucionados, anulados y tiempo promedio para solucionar; tablas por categoría y por técnico; el trimestre, además, mes a mes. Falta "Descargar PDF" hasta que Christopher lo apruebe.
- `TicketConsulta.solucionadoEn`: cuándo pasó a SOLUCIONADO, sacado de `ticket_historial` (el último, si se reabrió). Sin migración.
- Pendiente después de la aprobación: los puntos de absorber opciones y quitar `VistaEstados.tsx` y las vistas mensual y trimestral de `Reportes.tsx`.

### 2026-11-03 (PC de casa de Christopher) - Reportes en su propio menú
- Pedido de Christopher: "Consulta de incidencias" queda solo para consultas (Equipos por devolver, Incidencias del mes, Esperando pieza y Tickets anulados).
- Sección nueva del menú "Reportes" (solo administrador): Reporte personalizado (`/reportes`), Reporte del mes (`/reporte-del-mes`) y Reporte del trimestre (`/reporte-del-trimestre`). Reemplaza las pestañas Personalizado, Por mes y Por trimestre; se quitó `ReportesConVistas.tsx`.
- Reporte personalizado: si las fechas se eligen en el calendario, los atajos (Este mes, Mes anterior...) se desmarcan y el botón del calendario queda en azul, para que se vea que se está usando el calendario. Al pulsar un atajo vuelve a marcarse ese atajo.

### 2026-11-03 (PC de casa de Christopher) - Calendario de los reportes más pequeño
- Pedido de Christopher: el calendario de "Reportes personalizados" bajaba hasta el borde de la pantalla.
- `RangoFechas.tsx`: mes anterior, mes, año y mes siguiente en una sola fila (antes eran dos), y solo las semanas que tiene el mes (antes siempre 6). `main.css`: días de 32 px (antes 40), cajas Desde y Hasta más bajas y menos espacio entre partes. Se quitó `.cal-controles`, que ya no se usa.

### 2026-11-03 (PC de casa de Christopher) - El código del instalado queda protegido
- Pedido de Christopher: que no se pueda abrir el panel del código (Ctrl+Shift+I) y que, si alguien llega al código, vea lo mínimo.
- Ctrl+Shift+I, J, C, F12 y Ctrl+U ya estaban bloqueados en el instalado (`bloqueos.ts`, `devTools: false`). En `npm run dev` siguen abiertos a propósito; para probar el bloqueo: `$env:HELPDESK_BLOQUEO = '1'; npm run dev`.
- `electron.vite.config.ts`: main, preload y la pantalla van comprimidos y sin mapas de código; los `console.log` se quitan al comprimir.
- `electron-builder.yml`, `electronFuses`: el programa ya no se puede usar como Node (`ELECTRON_RUN_AS_NODE`), no acepta `--inspect` ni `NODE_OPTIONS`, solo carga su `app.asar` y revisa que nadie lo haya cambiado (integridad del asar).
- Probado con `npm run build:unpack`: el instalado abre normal, con `--inspect` no abre el puerto de depuración y como Node no ejecuta nada. Dentro del asar solo está `out/` comprimido.
- Límite: ninguna app de escritorio puede esconder del todo su código. Lo que de verdad protege son las reglas en la base (disparadores y el usuario `helpdesk_app` con permisos justos) y que la clave de PostgreSQL esté en `config.json`, fuera del código.

### 2026-11-02 (PC de casa de Christopher) - Atención técnica explica cada pestaña
- Debajo de las pestañas, una línea con qué hay en esa pestaña y qué plazo corre (Todos, Pendientes, En proceso, En espera, Equipos por devolver), con los días que da la base. Estilo `.ayuda-pestana` en `main.css`.
- Pedido de Christopher: que se lean como una guía y sigan lo que ve el técnico. Cada una dice primero "Atender" (el botón de la lista) y después el botón de adentro: Tomar, Solucionar, Llegó el repuesto o Equipo devuelto. Mismo largo que antes.
- Ejemplos de prueba en la base de casa: tickets 016 a 028 con "[PRUEBA PLAZOS]" (respaldo previo `HelpDesk-antes-de-ejemplos-plazos_2026-11-02_2147.dump`). No pasan a la oficina; quitarlos cuando Christopher termine de revisarlos.

### 2026-11-02 (PC de casa de Christopher) - Dónde está el equipo, con las mismas palabras en toda la app
- Pedido de Christopher: no confundir "Sin equipo" (nunca lo dejó) con un equipo que se dejó y ya salió. `situacionEquipo()` en `utils/formato.ts` (reemplaza a `estadoEquipo`) y el componente `LineaEquipo.tsx`: Sin equipo, Equipo en TICs, Devolver equipo (rojo y en negrita), Equipo entregado (salió arreglado al solucionar), Equipo devuelto (salió sin solución) y Equipo retirado (cerrados de antes de la 013 sin fecha de salida).
- La línea va debajo del estado en Atención técnica, Consulta, Modificación, Bajas y Hojas por firmar; como etiqueta en la columna Equipo de Consulta de incidencias, en "Ya devueltos" y en el bloque Equipo de la orden de Consulta.

### 2026-11-02 (PC de casa de Christopher) - Plazo para atender sin equipo y la línea del equipo en Atención técnica
- Pedido de Christopher: los PENDIENTE y EN PROCESO sin equipo también llevan plazo. Se agregó a la 029 `dias_atencion` = 7 y `dias_atencion()` (en casa se aplicó aparte porque la 029 ya estaba aplicada). Cuenta desde que se registró; al vencer sale en rojo "Atrasado sin atender · N días" (PENDIENTE) o "Atrasado sin solucionar · N días" (EN PROCESO), pero no se archiva. En la orden: "Plazo para atenderlo".
- Todos los plazos se cuentan desde el día 1 (antes el del equipo empezaba en "Día 0 de 7"); los colores no cambian.
- Atención técnica, columna Estado: arriba el estado y su plazo; abajo una línea pequeña con el equipo, siempre con las mismas palabras: "Equipo en TICs" (azul; en EN ESPERA con "día N de 7"), "Devolver equipo" (rojo), "Equipo devuelto" (verde) o "Sin equipo" (gris). Las mismas palabras en la columna Equipo de Consulta de incidencias.

### 2026-11-02 (PC de casa de Christopher) - Un plazo para cada estado y NO SOLUCIONADO (migración 029)
- Christopher explicó cómo se manejaban las hojas físicas y lo aclaró con preguntas: cada estado lleva su plazo. PENDIENTE y EN PROCESO con equipo en TICs: 7 días; EN ESPERA (falta repuesto): 30 días desde que entra en espera; ARCHIVADO: 3 meses en los que se puede reabrir; al cumplirlos, NO SOLUCIONADO (final, automático). Si un EN ESPERA tiene el equipo, a los 7 días el equipo se devuelve igual y el ticket sigue esperando.
- Tickets sin equipo: recomendación aceptada por Christopher a confirmar con el ingeniero. Los 7 días no aplican (son para devolver el equipo), pero EN ESPERA (30 días) y ARCHIVADO (3 meses) sí: un cable o un router también esperan repuesto. PENDIENTE y EN PROCESO sin equipo siguen sin plazo ("Abierto hace N días").
- Primero se hizo una 029 con los 30 días contados después de archivar; Christopher aclaró que eran por estado, así que se rehízo antes de subirla (en casa se quitó la vieja y se aplicó la nueva; respaldos `HelpDesk-antes-de-migracion-029_2026-11-02_2054.dump` y `HelpDesk-antes-de-rehacer-029_2026-11-02_2118.dump`).
- Migración `029_plazo_por_estado.sql`:
  - Estado 7 NO SOLUCIONADO (final) y transición ARCHIVADO a NO SOLUCIONADO.
  - Configuración `dias_repuesto` = 30 y `meses_archivado` = 3; funciones `dias_repuesto()`, `meses_archivado()`, `fin_espera_repuesto(en_espera_desde)` y `fin_archivado(archivado_en)`.
  - `archivar_vencidos()`: PENDIENTE y EN PROCESO con equipo a los 7 días pasan a ARCHIVADO (como antes); EN ESPERA ya no se archiva por los 7 días, sino a los 30 días en espera (con o sin equipo); ARCHIVADO a los 3 meses pasa a NO SOLUCIONADO si no hay equipo o ya se devolvió.
  - El equipo se puede devolver con el ticket EN ESPERA. Al llegar el repuesto, si el equipo ya salió, la persona lo trae de nuevo (quién y modelo) y los 7 días empiezan otra vez.
  - Notas del historial nuevas con la fecha real del vencimiento. Reglas `devolucion_de_equipo_recibido` y `motivo_devolucion_obligatorio` ajustadas. `usuario_app.sql` da permiso a las funciones nuevas.
  - 6 pruebas nuevas; la prueba vieja que archivaba un EN ESPERA a los 7 días ahora archiva desde EN PROCESO. 97 pruebas pasan.
- App:
  - Atención técnica: EN ESPERA muestra "Día N de 30" y aparte el equipo ("Equipo: día N de 7", "Devolver equipo" o "Equipo devuelto"). La pestaña y la pantalla "Equipos por devolver" y la campana incluyen los EN ESPERA con los 7 días cumplidos. En la orden: "Plazo en espera", botón "Equipo devuelto" en EN ESPERA, y "Llegó el repuesto" pide quién trae el equipo si ya se había devuelto.
  - Consulta de incidencias: "Incidencias del mes" = los EN ESPERA con "Día N de 30" y cuándo se archivan; "Esperando pieza" = los ARCHIVADOS con "Mes N de 3" y cuándo se cierran, más la pestaña "No solucionados". Pantalla `EtapaSinSolucion.tsx`, consulta `consulta:etapa`.
  - Reportes personalizados con "Personalizado / Por mes / Por trimestre" arriba (`ReportesConVistas.tsx`); el reporte por mes se titula "Reporte del mes".
  - `src/shared/etapas.ts` (con prueba): las mismas cuentas que la base (fin de mes como PostgreSQL) y cuándo hay que devolver el equipo.
  - NO SOLUCIONADO con su color en etiquetas y reportes; cuenta como cerrado para la hoja firmada, Hojas por firmar, la fecha de culminación y la impresión en Consulta.

### 2026-11-02 (PC de casa de Christopher) - Atención técnica muestra cuánto lleva abierto cada ticket
- El plazo "Día N de 7" solo existe cuando se deja el equipo en TICs (regla de la base desde la migración 011). Los demás tickets abiertos ahora muestran una etiqueta gris "Abierto hoy" o "Abierto hace N días", contados desde que se registró en Altas (`Atencion.tsx`).

### 2026-11-02 (PC de casa de Christopher) - "Buscar por nombre" solo en mayúsculas y letras
- En `CampoCedula.tsx` el cuadro de "Buscar por nombre" convierte lo escrito a mayúsculas y quita números y símbolos mientras se escribe (quedan letras, Ñ y tildes, con un solo espacio).

### 2026-11-02 (PC de casa de Christopher) - Error al registrar ticket con correo
- Al generar un ticket salía "error de sintaxis en o cerca de ,": en `src/main/datos/personal.ts` la consulta de `guardarCorreo` había quedado sin los parámetros (`guardar_correo(, , )`). Corregida a `$1, $2, $3`. Revisadas las demás consultas nuevas: sin el mismo problema.

### 2026-11-02 - Hoja firmada a mano y "Preparar correo" desde el correo del técnico (PC de casa (Cris))
- **Por qué:** puede que la FAE no entregue una cuenta de correo para la app, y un Gmail personal no sirve (límite de envíos, la red puede bloquearlo, datos del personal por una cuenta personal). Se agregaron dos caminos que no dependen de nadie; la cuenta o el relay institucional se piden por oficio (texto en la conversación del 2026-11-02).
- **Migración 028** `028_hoja_escaneada_y_correo_del_tecnico.sql`:
  - `hojas_firmadas.tipo` (ELECTRONICA o MANUSCRITA) y `formato` (pdf, jpg, png). La electrónica sigue exigiendo PDF con al menos una firma; la hecha a mano y escaneada puede ser PDF, JPG o PNG sin firma electrónica. La base revisa el formato real por los primeros bytes (`hoja_formato_real`). `adjuntar_hoja_firmada()` recibe el tipo y el formato, y el historial dice "(firma electrónica)" o "(firmada a mano, escaneada)".
  - `notificaciones.enviado_por` y `marcar_aviso_enviado()`: el técnico marca como ENVIADO el aviso de "solucionado" que mandó desde su correo.
- **App** (`HojaFirmadaPanel.tsx`, `main/ipc/hojas.ts`):
  - **"Preparar correo":** guarda la hoja de trabajo en PDF en `Documentos\HelpDesk\Hojas por enviar` con su nombre ("Hoja de trabajo 013-2026 - ..."), abre esa carpeta y muestra el destinatario, el asunto y el texto para copiar (`shared/avisoCorreo.ts`, con prueba). "Abrir mi programa de correo" lo abre con todo escrito (el mailto: lo arma el proceso principal); el PDF se adjunta a mano. "Ya lo envié" marca el aviso como enviado con el nombre del técnico. Si la persona no tiene correo, avisa que use la firma a mano.
  - **"Adjuntar hoja firmada"** pregunta cómo vino: "Firmada con FirmaEC (PDF)" o "Firmada a mano (escaneada: PDF, JPG o PNG)". La hoja se ve como "Firmada con FirmaEC" o "Firmada a mano (escaneada)". La de a mano se guarda como "... - FIRMADA A MANO".
- Casa: respaldo `HelpDesk-antes-de-migracion-028_2026-11-02_1732.dump`; aplicadas la 028 y `usuario_app.sql`. Base: 001 a 028.
- Verificación: `npm run typecheck` y `npm run lint` sin errores, `npm test` 38 de 38, `npm run test:db` 91 de 91. Revisión visual pendiente.
- **En la oficina y en la laptop de Rosa:** aplicar 026, 027, 028 y 029 en orden y después `usuario_app.sql`.

### 2026-11-02 - Correo del usuario, hoja de trabajo firmada y avisos por correo en espera (PC de casa (Cris))
- **Decisión de Christopher:** WhatsApp no es el medio oficial (celular personal, sin constancia). Como en los helpdesk (GLPI, osTicket), el usuario se entera por el **correo institucional** y devuelve la **hoja de trabajo firmada con FirmaEC** respondiendo el correo. Un chat no entra en las 2 semanas que quedan. Se hizo la parte que no depende del NOC; el envío de correos se conecta cuando haya cuenta y servidor (SMTP de Carbonio).
- **Migración 027** `027_correo_y_hojas_firmadas.sql`:
  - `personal.correo` (minúsculas, con forma de correo, revisado por la base). Se cambia solo con `guardar_correo()`, que lo anota en `personal_historial` (dato `correo`).
  - `hojas_firmadas`: el PDF firmado, uno por ticket. La base exige ticket SOLUCIONADO (o ARCHIVADO con el equipo devuelto), que empiece con `%PDF-`, de hasta 5 MB y con al menos una firma. Se guarda con `adjuntar_hoja_firmada()`, que lo anota en `ticket_historial` ("Hoja firmada adjuntada/reemplazada por ...").
  - `notificaciones`: el disparador `tickets_notificar` anota cada aviso que habría que mandar (ticket registrado, retirar el equipo, ticket solucionado) con el correo de la persona: PENDIENTE, o SIN_CORREO si no tiene. Cuando haya servidor, la app enviará los PENDIENTE.
  - `configuracion.hojas_firmadas_desde`: la fecha de la migración; los tickets cerrados antes no se piden.
  - `usuario_app.sql`: `helpdesk_app` lee `correo`, `hojas_firmadas` y `notificaciones`, y ejecuta las dos funciones nuevas.
- **App:**
  - **Altas:** campo "Correo institucional", opcional y siempre editable; se guarda antes de registrar el ticket, para que el aviso de "registrado" ya lo tenga. Se ve en la confirmación (`shared/correo.ts`, con prueba).
  - **Orden de trabajo** (Consulta, Modificación, Bajas, reportes, Equipos devueltos; `components/HojaFirmadaPanel.tsx`): con el ticket cerrado, "Hoja de trabajo firmada": aviso amarillo y "Adjuntar hoja firmada", o "Firmada" con cuántas firmas, cuándo y quién la adjuntó, y "Abrir" o "Reemplazar". Abajo, "Avisos por correo" con su estado (Por enviar, Sin correo...).
  - El PDF lo elige y lo lee el proceso principal (`main/ipc/hojas.ts`): revisa tamaño, que sea PDF y que tenga firma electrónica (`shared/firmas.ts` cuenta los `/ByteRange`, con prueba). No valida el certificado: eso se revisa con FirmaEC si hace falta.
  - **Menú Ingreso de tickets, "Hojas por firmar"** (`pages/admin/HojasPorFirmar.tsx`): los tickets cerrados sin hoja firmada, del más viejo al más nuevo, con "Adjuntar hoja".
- Casa: respaldo `HelpDesk-antes-de-migracion-027_2026-11-02_1659.dump`; aplicadas la 027 y `usuario_app.sql`. Base: 001 a 027.
- Verificación: `npm run typecheck` y `npm run lint` sin errores, `npm test` 35 de 35, `npm run test:db` 89 de 89. Revisión visual pendiente.
- **Falta (depende del NOC o del ingeniero):** la cuenta de correo del HelpDesk y los datos del servidor SMTP; el Excel de correos de Carbonio; saber si la FAE usa Quipux; quién más firma la hoja (técnico, jefe de TIC). Y decidir si se quita el botón de WhatsApp (se quitó el 2026-11-03).
- **Nombres de archivo** (`shared/nombres.ts`, con prueba): la hoja de trabajo se guarda como "Hoja de trabajo 013-2026 - GRADO NOMBRES" y la firmada como "... - FIRMADA", sin importar el nombre del archivo que devuelva el usuario; así no se confunde con otra. Lo usan el PDF de una sola orden (Consulta) y la hoja firmada guardada en el ticket (y su copia al abrirla).
- **Prueba real (2026-11-02):** ticket 013 de prueba ("[PRUEBA HOJA]") registrado y solucionado con correo: quedaron los avisos REGISTRADO y SOLUCIONADO "Por enviar". Se envió el correo de "ticket solucionado" con la hoja de trabajo en PDF adjunta desde un Gmail de Christopher (contraseña de aplicación, script de prueba fuera del repositorio) y llegó a la bandeja principal. El "usuario" respondió con la hoja firmada; se descargó y se adjuntó en Hojas por firmar: quedó "Firmada · 1 firma", el PDF llegó intacto (10 690 bytes, igual al enviado), el historial del ticket lo anota y el 013 salió de Hojas por firmar. Hoja firmada de prueba con un certificado propio (firma PAdES, igual que FirmaEC) para probar "Adjuntar hoja firmada"; los PDF de prueba quedaron en el Escritorio, carpeta "Prueba hoja firmada". Falta quitar el correo de prueba de la persona del ticket 013.
- **En la oficina y en la laptop de Rosa:** aplicar la 026 (si falta), la 027 y después `usuario_app.sql`.

### 2026-11-02 - Calendario de reportes con el día de hoy y atajos de día y semana (PC de casa (Cris))
- "Otro periodo" (Tickets anulados) y el periodo de Reportes personalizados usan un calendario propio (`reportes/RangoFechas.tsx`, estilos `.cal-*` en `main.css`): un solo mes a la vez, con el nombre del mes (letra normal, en negrita) y el año en una lista al lado; debajo, "‹ Mes anterior" y "Mes siguiente ›". Se elige con dos clics, primero el día desde y luego el día hasta (un solo día: dos clics en el mismo); mientras se elige se pinta el rango hasta el día bajo el mouse. A la izquierda, atajos: Hoy, Ayer, Esta semana, Semana anterior, Últimos 7 días y Últimos 30 días. Arriba, dos cajas "Desde" y "Hasta" con las fechas; las dos con color (azul claro la ya elegida, azul fuerte con letra blanca la que se está eligiendo). En el calendario, debajo del número dice "desde", "hasta" o "día". Abajo dice qué día es hoy y "Ir a hoy" vuelve al mes actual. Los días futuros no se eligen. Rango en azul, hoy en tomate y, si hoy es el desde o el hasta, azul con marco tomate. Reemplaza al calendario de dos meses de Ant Design, que confundía.
- En todos los calendarios de la app la casilla del día de hoy va rellena de color tomate con el número en blanco, sin marco, para no confundirla con los días elegidos, que son azules. Es solo un indicador: si hoy es el "desde" o el "hasta" del rango, la casilla va azul con un marco tomate (`main.css`).

### 2026-11-02 - "Tickets anulados" es solo un reporte (PC de casa (Cris))
- Pedido de Christopher: "Tickets anulados" (Consulta de incidencias) no hace ninguna acción, solo saca el reporte. Ahora es una vista de Reportes (`reportes/VistaAnulados.tsx`, `vista="anulados"`): periodo (Este mes, Mes anterior, Este trimestre, Trimestre anterior, Todas las fechas, Otro periodo), "Más filtros" (buscar en el motivo, categoría y técnico), la frase con cuántos son y "Exportar N anulados" a Excel o PDF. La tabla muestra el motivo de la anulación y "Ver detalle" en solo lectura.
- El Excel y el PDF agregan la columna "Motivo de la anulación" cuando el reporte trae anulados (`columnasDe` en `main/reportes.ts`).
- Se quitó el modo `soloConsulta` de `Bajas.tsx`, que ya no usa nadie. Anular sigue solo en Bajas.

### 2026-11-02 - "Atención de incidencias" pasa a llamarse "Atención técnica" (PC de casa (Cris))
- Pedido de Christopher: así el técnico sabe a dónde ir para atender. Cambia el menú, el título de la pantalla y el texto de ayuda de Modificación. La ruta (`/atencion`) y el código no cambian.

### 2026-11-02 - Mismo tamaño en todas las PC y letra un poco más chica (PC de casa (Cris))
- **Pedido de Christopher:** la app se veía distinta en la PC de casa (más grande), la de la oficina y la laptop de Rosa, porque cada una tiene otra resolución y otra escala de Windows.
- **Escala por monitor** (`src/main/escala.ts`): las pantallas se diseñaron para 1600 puntos de ancho; en un monitor más angosto todo se achica en proporción (mínimo 85 %), para que quepa igual en todas. Se recalcula al abrir, al mover la ventana a otro monitor y si cambia la escala de Windows. El bloqueo del zoom (`bloqueos.ts`) vuelve a ese tamaño y no a 100 %.
- La letra base se bajó a 13 pero quedó muy chica junto con la escala: se volvió a 14 y el mínimo de la escala subió de 75 % a 85 %. En la PC de casa (1536 de ancho) queda al 96 %.
- Verificación: `npm run typecheck` y `npm run lint` sin errores, `npm test` 31 de 31. Falta verlo en la oficina y en la laptop de Rosa.

### 2026-11-02 - Reportes más fáciles de exportar y "Equipos por devolver" con su propia pantalla (PC de casa (Cris))
- **Pedido de Christopher:** en Reportes no se sabía qué llevaba el archivo hasta abrirlo, y había que combinar filtros. Se hizo un prototipo con varios diseños en la misma pantalla para compararlos en la app con datos reales; Christopher eligió y los demás se borraron.
- **Incidencias del mes y Reporte trimestral** (`reportes/VistaEstados.tsx`): arriba los estados como botones con su cantidad (TODOS, PENDIENTE, SOLUCIONADO...), botones medianos, con el color de su estado de forma sutil: fondo blanco, borde suave y letra de su color; el elegido se rellena con su tono claro y va en negrita. Debajo, el periodo: en Incidencias del mes solo meses enteros (Este mes, Mes anterior, Otro mes) y en Reporte trimestral solo trimestres enteros (Este trimestre, Trimestre anterior, Otro trimestre), sin rangos sueltos y "Más filtros" (categoría y técnico) que se abre ahí mismo. Una frase dice lo que se ve ("12 tickets · SOLUCIONADO · del ... al ...") y el único botón azul es "Exportar 12 SOLUCIONADO", con Excel o PDF.
- **Reportes personalizados** (`reportes/VistaPasos.tsx`): tres pasos en la misma hoja: 1 qué estados (casillas, varios a la vez), 2 qué periodo, con el botón "Todas las fechas" para exportar todo lo registrado (y si hace falta, categoría y técnico), 3 Descargar Excel o PDF, con la frase "Se van a exportar N tickets: ...". La lista queda abajo, plegada.
- En los dos casos el archivo anota el periodo, los estados y los filtros usados. Se quitaron los botones "Exportar todo" y "Exportar lo filtrado" del mismo día. Los atajos de periodo quedan en 4; el calendario sigue sirviendo para cualquier otro rango.
- **"Equipos por devolver"** (menú Consulta de incidencias) abría Atención completa, con su título y todas las pestañas. Ahora es su propia pantalla (`Atencion` con `soloDevolver`): título "Equipos por devolver", una explicación corta y solo los archivados con el equipo en TICs, sin pestañas; la columna Estado sigue con ARCHIVADO, los días en rojo ("Día 9 de 7") y la etiqueta roja "Devolver equipo"; los días en rojo también salen en Atención. El botón de cada fila dice "Devolver" y la orden solo ofrece "Equipo devuelto" (sin "Reabrir": eso se hace desde Atención). Dos pestañas: "Por devolver" y "Ya devueltos" (`components/EquiposDevueltos.tsx`, canal `consulta:devueltos`, hasta 300): los devueltos no desaparecen y muestran cuándo se devolvieron y quién se llevó el equipo, con "Ver" para la orden completa.
- Incongruencias encontradas, por decidir con Christopher: el mismo hecho se llama "baja", "anulado" y "eliminado"; Altas se titula "Nuevo ticket"; "Fecha" y "Fecha de registro" para la misma fecha; el botón "Atender" en Equipos por devolver; Reportes personalizados dentro de Consulta de incidencias.
- Verificación: `npm run typecheck` y `npm run lint` sin errores, `npm test` 31 de 31. Revisión visual pendiente. Nada subido.

### 2026-11-02 - Exportar todo o exportar lo filtrado (Reportes) (PC de casa (Cris))
- Christopher: al exportar el reporte mensual o trimestral no se sabia si el archivo llevaria todo o solo lo de los filtros; se enteraba al abrir el Excel o el PDF ya guardado. Pidio botones bien visibles, sin ventanas ni casillas (como la de seleccion que se hizo y se deshizo antes de subir nada).
- Arriba quedan "Exportar todo (Excel)" y "Exportar todo (PDF)": siempre llevan todos los tickets del periodo, sin importar los filtros. En el archivo solo va el titulo y el rango de fechas.
- Abajo, junto a los filtros, aparecen "Exportar lo filtrado (Excel)" y "Exportar lo filtrado (PDF)" SOLO cuando hay filtro de estado, categoria o tecnico activo: llevan lo que dejo la busqueda y el archivo anota los filtros usados. Sin filtros, esa fila no existe y no se puede confundir.
- Quito la ventana de eleccion y las casillas de la tabla (se hicieron el mismo dia y se deshicieron ante revision de Christopher). Sin cambios en base.
- `rangoTrimestre` se quedo en `src/renderer/src/utils/fechas.ts` por la regla de fast-refresh; su prueba sigue en `reportes.test.ts`.
- Verificado: typecheck completo, lint 0 errores y 31 pruebas. Revision visual pendiente.

### 2026-11-02 - Saber qué se imprime antes de imprimir (Consulta) (PC de casa (Cris))
- Christopher: al pedir las ordenes de una persona no sabia si el PDF llevaria todo o solo lo resuelto; se enteraba al abrir el archivo ya guardado. La eleccion ya mostraba el estado de cada ticket, pero sin resumen ni atajos.
- El modal "Que ordenes de trabajo desea imprimir?" ahora resume lo marcado antes de confirmar: cuantas ordenes y, en un tag por estado, cuantas de cada una. Los tags usan los mismos colores que la lista.
- Botones rapidos de eleccion: Todas, Solo abiertas (pendiente, en proceso, en espera) y Solo cerradas (solucionado, archivado, anulado), encima de las casillas; las casillas siguen sirviendo para afinar una a una. El boton "Imprimir N ordenes" del modal no cambia.
- Cambio solo en `Consulta.tsx`; la impresion guarda y abre igual que antes, con el mismo PDF. Typecheck, lint y 31 pruebas aprobados. Revision visual pendiente.

### 2026-11-02 - Revision T5 y T6 del cierre del menu (PC de casa (Cris))
- T5 ya estaba integrada por las tareas del 2026-11-01: el menu "Consulta de incidencias" tiene los cinco accesos (Equipos por devolver, Incidencias del mes, Reporte trimestral, Tickets anulados, Reportes personalizados) y las cinco rutas son de administrador con `RutaProtegida`. Se reviso el codigo de `App.tsx` linea por linea en lugar de asumirlo.
- Comprobado en codigo: abrir la app en una ruta de esa seccion deja su seccion abierta (linea 97-99 de App.tsx); un tecnico no ve la seccion ni pasa por la ruta directa (Navigate al login); Altas sigue montada con `display:none` al navegar, asi que el ticket en curso no se pierde; la campana sigue abriendo Atencion con su ticket.
- Reportes.tsx revisado contra el plan: trimestre calendario (no ultimos 90 dias), titulo pasa a "Reporte por periodo" si las fechas se editan, base temporal es la fecha de registro, todos los estados visibles con anulados identificados, listas vacias con total cero y exportaciones con el periodo en los archivos. Sin cambios que hacer.
- T6: `rangoTrimestre` paso a ser exportada y recibe su prueba enfocada `reportes.test.ts` (bordes de trimestre, meses de 30 dias y cruce de anio) con vitest. Pruebas totales del repo: 31. Typecheck completo y lint 0 errores.
- Falta la revision visual en la app (vistas mensual y trimestral, y la navegacion con el menu), que hace Christopher.

### 2026-11-02 - Permisos de anulacion y de tecnico nuevo (C3 de la auditoria) (PC de casa (Cris))
- `bajas:anular` exige ahora administrador en el proceso principal (`exigirAdministrador`): la anulacion es irreversible y la tapa solo el que entra con clave, tambien por IPC sin pasar por la pantalla.
- `tecnicos:agregar` exige sesion activa (tecnico o administrador) con la nueva `exigirSesion` de `sesion.ts`: no se agregan nombres desde una ventana sin entrar. No pide administrador a proposito porque es el flujo diario del tecnico con el "+ Agregar..." del selector; que sea solo administrador queda como decision con el ingeniero (anotado en el codigo).
- Bajas queda coherente para el tecnico: donde el administrador ve "Dar de baja" el tecnico ve "Ver", y el detalle del ticket explica que solo el administrador anula. El modo soloConsulta (Tickets anulados) no cambia.
- Typecheck y lint sin errores; 28 pruebas pasando (las de hoy se suman en la otra entrada). Sin cambios de base. Revision visual pendiente.

### 2026-11-02 - Fixes A1 y A2 de la auditoria (PanelTicket y Atencion) (PC de casa (Cris))
- A1: el "quien se lleva el equipo" del modal "Equipo devuelto" ahora tiene estado propio y se limpia al abrir el modal (antes compartia la variable de la hoja y una devolucion podia confirmarse con la persona escrita para la solucion). La hoja sigue usando su propio valor al solucionar.
- A2: si otra PC soluciona o anula el ticket que se esta atendiendo, la orden ya no desaparece con lo escrito: Atencion guarda la ultima imagen del ticket abierto y muestra un aviso amarillo con la orden en modo solo lectura para copiar lo llenado (falla y solucion). Si la orden la cierra uno mismo con exito (solucionar o devolver equipo), el comportamiento sigue como antes: mensaje verde y de vuelta a la lista.
- Cambios solo en `Atencion.tsx` y `PanelTicket.tsx`. Typecheck completo, lint sin errores y 28 pruebas pasando en ese momento. Sin cambios en base. Se sugiere probarla con 2 PC con Rosa en la oficina.

### 2026-11-02 - Auditoria externa del proyecto (PC de casa (Cris))
- Se reviso todo el historial del 2026-10-12 al 2026-11-01, la bitacora completa y el codigo de `src/` y `db/` con ojo de auditoria. Informe guardado en `AUDITORIA_2026-11-02.md`: hallazgos por severidad (criticos, altos, medios y bajos), fallos humanos historicos y propuestas de agilizacion.
- Resumen: perfilado del proyecto fortalecido (parametros en todas las queries, sandbox, IPC con revision de remitente, bcrypt). Criticos para antes del uso real C1 (clave de postgres en texto plano en config.json), C2 (clave temporal GENERAL sembrada con aviso apagado) y C3 (anular sin administrador). C3 se corrigio el mismo dia.
- Por decision de Christopher: nada se sube a GitHub desde esta sesion; los cambios quedan locales a la espera de su revision, y las claves C1/C2 quedan como estan por ahora.


### 2026-11-01 - Fondos transparentes en logo y marca de agua (PC de casa (Cris))
- El fondo gris del logo y la linea horizontal venian incluidos en las imagenes originales, no en el marco de la hoja.
- Se prepararon versiones PNG con fondo transparente mediante imagegen: resources/hoja_logo_limpio.png y resources/hoja_marca_agua_limpia.png. Se conservan los archivos originales para comparacion.
- logosOrden usa las versiones nuevas tanto en pantalla como en PDF. Comprobado canal alfa transparente y revisadas visualmente ambas versiones; al tratarse de reconstruccion de imagen, los detalles finos requieren revision del usuario.
- Se mantiene el formato de cuadros y la opacidad de la marca de agua. Sin cambios en base. Typecheck aprobado y lint sin errores; ajustados saltos de linea. Vista previa revisada: sin rectangulo gris ni linea horizontal. La app se recompilo y reinicio automaticamente.

### 2026-11-01 - Correccion del formato de hoja y logos (PC de casa (Cris))
- Christopher aclara que se conserva el estilo de lineas y cuadros anterior; el pedido era ajustar estructura y logos, no cambiarlo por secciones de color.
- Restaurado el formato de cuadros negros, lineas de escritura y espacios de firma; se conserva la seccion de equipo con datos registrados. Cabecera con un solo logo de alas proporcionado por Christopher y escudo de Comunicaciones como marca de agua al 7 por ciento.
- Assets locales resources/hoja_logo.png y resources/hoja_marca_agua.png, disponibles sin internet. Se sustituyen los dos escudos en la hoja; los logos del menu y app no cambian. LogosOrden ahora usa campos logo y marcaAgua para expresar su funcion.
- Typecheck y lint aprobados. Muestra PDF regenerada con datos ficticios: una pagina A4; captura revisada con logo y marca de agua visibles y texto legible. Sin cambios en base.

### 2026-11-01 - Hoja de trabajo basada en referencia del ingeniero (PC de casa (Cris))
- Revisado Downloads/HOJA DE TRABAJO.docx: usuario, tecnico, problema, equipo y firmas; contiene dos imagenes y formato Carta. Se conserva A4 del sistema, con nuevo diseno institucional del PDF, cabecera con logos proporcionados y secciones numeradas.
- PDF incluye identidad, responsable tecnico, requerimiento, codigo/modelo del equipo, recepcion/retiro, diagnostico, solucion y observaciones, con cuatro espacios de firma. RAM, disco y serie no se inventan ni se agregan como datos disponibles: requieren el modulo de equipos.
- Logos como imagenes embebidas, manteniendo proporcion; se reutilizan logosOrden y sus respaldos. Textos largos pueden continuar en hojas adicionales, sin recortarse para forzar una sola pagina.
- Ajustado estilo del detalle en pantalla con cabecera y secciones mas ligeras; Volver permanece fuera de la hoja. El PDF y el detalle usan los datos existentes sin cambios de base.
- Vista previa con datos ficticios fuera del repositorio: HelpDesk-vista-previa/Hoja-de-trabajo-muestra.pdf. Primera muestra verificada visualmente en captura y PDF de una pagina A4; logos visibles. Escape de texto verificado. Typecheck y lint aprobados.
- La muestra es para revision de diseno; no se ha aprobado por el ingeniero ni se subieron cambios.

### 2026-11-01 - Aviso temporal oculto y Volver fijo fuera de la orden (PC de casa (Cris))
- A pedido de Christopher, se oculta temporalmente la franja de clave temporal con MOSTRAR_AVISO_CLAVE_TEMPORAL=false en App.tsx. El boton Cambiar clave de la cabecera y la autenticacion se conservan; la clave sigue marcada como temporal.
- OrdenConsulta ahora presenta Volver, WhatsApp y las acciones de impresion fuera de la hoja, en una barra sticky que permanece visible al bajar. Se aplica a las pantallas que reutilizan esta orden, incluidas las incidencias mensual y trimestral.
- Typecheck y lint aprobados. Revision visual pendiente; no se modifican base ni datos.

### 2026-11-01 - Contexto y detalle en consultas mensual y trimestral (PC de casa (Cris))
- Christopher senala que numero, fecha y estado no permiten entender las incidencias a un usuario nuevo. Se corrigen ambas vistas para mostrar solicitante, requerimiento, tecnico (Sin asignar cuando falta), estado y Ver detalle.
- Ver detalle reutiliza OrdenConsulta en modo lectura; volver conserva fechas y filtros. Reportes personalizados mantiene su tabla anterior.
- Se explica el periodo en lenguaje claro y que los estados son los actuales, no una foto historica al cierre del mes. Si las fechas no forman un mes o trimestre completo, el titulo dice periodo.
- Tabla al ancho disponible, textos largos acotados con texto completo al pasar el mouse y desplazamiento horizontal en ventanas estrechas.
- Criterio para siguientes cambios: revisar comprension de primer uso, informacion suficiente, accion siguiente, coherencia de nombres/fechas y estados vacios antes de dar una pantalla por terminada.
- Typecheck completo, lint del archivo y formato aprobados. Revision visual pendiente. Sin cambios en base ni datos.

### 2026-11-01 - Menu con una seccion abierta y desplazamiento gris (PC de casa (Cris))
- A pedido de Christopher, abrir una seccion del menu cierra la anterior; tambien se puede cerrar la unica abierta. Los avisos de tickets abren solo Ingreso y el del escalafon solo Actualizar la base.
- Barras nativas de desplazamiento de 6 px, grises, redondeadas y sin degradado azul; listas desplegables con barra gris de 5 px. Carril transparente y gris mas oscuro al pasar el mouse.
- Sin cambios en rutas, tickets ni base. Typecheck, lint del archivo cambiado y formato CSS aprobados. Revision visual pendiente.

### 2026-11-01 - Recuperacion de pantalla en blanco (PC de casa (Cris))
- Christopher reporto ventana blanca durante las pruebas. Se revisaron procesos y servidor de desarrollo; se reinicio el arranque completo.
- Diagnostico local temporal confirmo titulo HelpDesk TI, formulario de ingreso renderizado y window.api disponible, sin excepciones observadas en esa comprobacion. No se determino la causa inicial con certeza.
- Se retiro el diagnostico temporal al volver al arranque normal. Salidas de desarrollo en archivos locales helpdesk-dev-stdout.log y helpdesk-dev-stderr.log fuera del repositorio.
- Sin cambios en codigo ni datos. Los ocho tickets de prueba se conservan.

### 2026-11-01 - Registros de demostracion del menu (PC de casa (Cris))
- A pedido de Christopher se agregaron ocho tickets marcados [PRUEBA MENU], numeros 004 a 011, PC de registro PRUEBA_MENU_20261101, y el tecnico TECNICO PRUEBA MENU. Se conserva el ticket anterior y no se modifico personal.
- Cinco tickets actuales: pendiente, en proceso, en espera, solucionado y anulado; uno archivado con equipo por devolver; otro solucionado del mes anterior y otro del trimestre anterior.
- Conteos esperados solo de este lote: mes actual 5, trimestre actual 7, anulados 1 y por devolver 1. Los totales de pantalla pueden incluir el ticket preexistente.
- Respaldo previo: Documents/Respaldos-BasesDatos/PostgreSQL/HelpDesk-antes-pruebas-menu-1793570433247.dump. Carga en una transaccion; para fijar fechas historicas solo del lote se desactivo temporalmente tickets_antes bajo bloqueo de escritura y se reactivo antes de aplicar transiciones. Historial del lote ajustado a fechas de demostracion; no representa atenciones reales.
- Estos registros son para la prueba visual y no deben pasar a produccion. No reiniciar la numeracion al retirarlos ni borrar otros tickets.

### 2026-11-01 - Reporte trimestral (PC de casa (Cris))
- Implementada la propuesta aceptada: trimestre calendario actual y fechas editables, por fecha de registro del ticket. Acceso y ruta solo para administrador.
- Reutiliza Reportes y sus filtros, resumen y exportaciones. Agrega atajos Este trimestre y Trimestre anterior; se calculan con la fecha actual al renderizar, sin quedar fijados al inicio de la app.
- Si las fechas dejan de cubrir un trimestre completo, el titulo pasa a Reporte por periodo. El periodo efectivo aparece en pantalla y en los archivos exportados.
- Sin cambios de base, estados ni plazo de devolucion. Typecheck y lint aprobados; 25 comprobaciones del calculo trimestral, incluidos limites de anio, aprobadas. Revision visual pendiente.

### 2026-11-01 - Incidencias del mes (PC de casa (Cris))
- Christopher aprueba consultar tickets registrados durante el mes, no los que llevan un mes sin resolver. Se abre con el mes calendario actual y todos los estados; las fechas siguen editables.
- Nuevo acceso de administrador en Consulta de incidencias y ruta protegida. Reutiliza Reportes con filtros, resumen por estado, actualizacion en vivo y Excel/PDF. El periodo de registro se muestra expresamente y se conserva en las exportaciones.
- No cambia plazos, estados ni reglas de equipos. Reportes personalizados conserva su acceso. Cada entrada a la vista mensual inicia su propio periodo y filtros.
- Equipos por devolver y Tickets anulados fueron revisados y aprobados por Christopher en la app antes de esta tarea.
- Typecheck completo y lint de los archivos cambiados aprobados. Vista mensual pendiente de revision visual; no se modifico la base.

### 2026-11-01 - Consulta de Tickets anulados (PC de casa (Cris))
- Nuevo acceso de administrador en Consulta de incidencias. Reutiliza Bajas en modo solo consulta, su lista de anulados, actualizacion en vivo y OrdenConsulta.
- No muestra busqueda de tickets para dar de baja, formulario ni boton de anulacion. Al volver conserva la lista. La columna temporal se llama Fecha de registro para no confundirla con la fecha de anulacion.
- Bajas conserva sus operaciones actuales. No se modifican SQL, base ni reglas de estados. Typecheck completo y lint de los archivos cambiados aprobados. Pendiente comprobar visualmente en la app.

### 2026-11-01 - Acceso a Equipos por devolver (PC de casa (Cris))
- Nueva opcion en Consulta de incidencias, solo administrador: abre Atencion en su pestana existente Equipos por devolver. La ruta directa tambien esta protegida.
- Se reutilizan la bandeja, filtros, acciones, actualizacion en vivo y reglas actuales; no se cambia el plazo ni la base. Atencion normal sigue abriendo Todos y la campana conserva su apertura de tickets.
- Verificacion: typecheck completo aprobado; lint de los archivos cambiados aprobado. No se verifico visualmente la app ni se modifico la base.

### 2026-11-01 - Cierre del menu por tareas, conservando la base probada (PC de casa (Cris))
- Christopher confirma que las funciones existentes ya fueron probadas durante semanas. No repetir un diagnostico funcional general; avanzar sobre faltantes.
- Definicion en `PLAN_CIERRE_MENU.md`: cobertura del pedido del ingeniero, reutilizacion de Atencion, Bajas, Reportes y Escalafon, permisos y criterios de cierre.
- Se conservan las tres secciones y el flujo actuales. Faltan accesos de Equipos por devolver, Incidencias del mes, Reporte trimestral y Tickets anulados; no crear otra logica paralela.
- Mes y trimestre calendario son interpretaciones propuestas para revision; no son plazos nuevos de archivado ni requisitos confirmados. Resolver su significado antes de implementar las vistas dependientes.
- No se modificaron codigo ni base. Solo documentacion, sin repetir pruebas de la aplicacion.


### 2026-10-31 - Barra de la ventana y menú lateral en azul marino (PC de casa (Cris))
- La barra de la ventana (`.barra-titulo` en `main.css`) y el menú lateral (`siderBg` y `darkItemBg` en el `theme` de `App.tsx`) van del mismo azul marino `#051b38`, elegido por Christopher. Los submenús (Altas, Consulta...) quedan con su fondo de siempre.

### 2026-10-31 - Foto de un avión de la FAE en el ingreso (PC de casa (Cris))
- La parte izquierda del ingreso ya no es el cielo nocturno hecho con CSS: ahora es la foto del Hércules C-130 FAE 892 en la pista que eligió Christopher (`src/renderer/src/assets/ingreso.jpg`, 290 KB, pasada de PNG a JPG para que pese menos), con un velo azul que oscurece hacia abajo para que se lea "MESA DE AYUDA / FAE". Se quitaron las esferas y las estelas (`Login.tsx` y `.login-escena` en `main.css`).

### 2026-10-31 - Lista cerrada de directorías y secciones; se quita la pantalla "Directorías y secciones" (PC de casa (Cris))
- **Pedido de Christopher:** la pantalla "Directorías y secciones" (renombrar y unir las mal escritas, 019) se hizo cuando se escribían a mano. Con la lista de la matriz ya cargada (024) casi todas están, así que se buscó una manera mejor.
- **Cómo queda:** en Altas, la directoría, la sección y la subsección **se eligen de la lista**.
  - **El técnico** solo elige; ya no puede crear nombres nuevos, así que no nacen nombres mal escritos. Si falta una, la deja vacía (no es obligatoria) y avisa al administrador. La lista lo dice: "No está en la lista. Déjela vacía y avise al administrador para que la agregue."
  - **El administrador** puede agregar una nueva ahí mismo en Altas, como antes, con el aviso "¿Quiso decir…?" si se parece a otra.
  - El proceso principal lo exige también: `directorias:agregar`, `secciones:agregar` y `subsecciones:agregar` piden administrador (`exigirAdministrador` en `main/ipc/personal.ts`).
  - Si alguna vez hay que renombrar o unir (como DIRLOG con LOGISTICA), se hace con una migración, como la 026. Las funciones de la base de la 019 (`renombrar_*`, `unir_*`) se quedan para eso.
- **Código quitado:** `pages/admin/Catalogos.tsx`, `main/ipc/catalogos.ts`, `main/datos/catalogos.ts`, la opción del menú, la ruta `/catalogos`, los canales `catalogos:*` del preload y los tipos `NivelCatalogo` y `DirectoriaConSecciones`. `SelectorAbreviado.tsx` recibe `puedeAgregar`. No hace falta migración.
- Verificación: `npm run typecheck` y `npm run lint` sin errores, `npm test` 28 de 28.

### 2026-10-31 - Se quita DIRLOG: es lo mismo que LOGISTICA (PC de casa (Cris))
- **Pedido de Christopher:** DIRLOG es lo mismo que LOGISTICA; se borran DIRLOG y su sección GESCOMPUBL.
- **Migración 026** `026_quitar_dirlog.sql`: quien tenga DIRLOG pasa a LOGISTICA con la sección y la subsección vacías; luego se borran GESCOMPUBL (y sus subsecciones) y DIRLOG. Si en una PC no existen, no hace nada. No cambia permisos.
- En casa nadie las usaba (0 personas). Respaldo antes: `HelpDesk-antes-de-migracion-026_2026-10-31_1416.dump`. Aplicada. Base: 001 a 026.
- Prueba nueva en `migraciones.test.ts`: `npm run test:db` 86 de 86.
- **En la oficina y en la laptop de Rosa:** después del pull, aplicar la 026 (`psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/026_quitar_dirlog.sql`).

### 2026-10-31 - PC de casa al día con lo del viernes (PC de casa (Cris))
- `git pull`: los 2 commits del 30 de octubre de la oficina (migraciones 024 y 025, buscar por nombre, WhatsApp, quién deja y quién retira el equipo, estilo azul de vidrio).
- Base de casa: respaldo `Documents\Respaldos-BasesDatos\PostgreSQL\HelpDesk-antes-de-migraciones-024-025_2026-10-31_1409.dump`. Aplicadas la 024, la 025 y `usuario_app.sql` (conserva la clave de `helpdesk_app`). Base: 001 a 025.
- PostgreSQL estaba apagado: el servicio `postgresql-x64-18` arranca a mano en esta PC. Se encendió; conviene dejarlo en automático (`Set-Service postgresql-x64-18 -StartupType Automatic`, como administrador).
- Verificación: `npm run typecheck` sin errores, `npm test` 28 de 28, `npm run test:db` 85 de 85.

### 2026-10-30 - Quién deja y quién retira el equipo, con cédula (PC de la oficina)

- **Pedido del ingeniero:** que quede claro quién es responsable del equipo. El dueño es el solicitante del ticket, pero lo puede dejar o retirar otra persona (se lo prestaron, el dueño está de comisión).
- **Decisiones de Christopher:** si la persona no consta en el escalafón (un civil, alguien de otra unidad) se escriben su nombre y su cédula a mano. La firma no se hace en pantalla: firman con **FirmaEC** (firma electrónica). Eso queda para el siguiente paso: generar el PDF de la orden para firmarlo con FirmaEC y guardar el PDF firmado en el ticket.
- **Migración 025** `025_cedula_quien_deja_y_retira.sql`: `tickets.equipo_entregado_cedula` y `tickets.equipo_retirado_cedula`, con el dígito verificador revisado por la base (`cedula_valida` de la 021). El disparador `tickets_cedulas_equipo` quita la cédula cuando se borra o cambia el nombre sin una cédula nueva (por ejemplo, cuando la persona trae el equipo de nuevo). `registrar_ticket` recibe la cédula de quien deja. Aplicada en la oficina (respaldo antes: `HelpDesk_2026-10-30_antes_de_migracion_025.backup`) junto con `usuario_app.sql`. La cédula la exige la app; los tickets anteriores quedan sin cédula.
- **Campo nuevo `CampoPersonaEquipo.tsx`:** se escribe la cédula (empieza con la del solicitante) o se busca por nombre. Si consta, se pone su grado y nombre; si no consta, pide el nombre. Botón "Es el mismo solicitante".
  - Altas: "¿Quién deja el equipo?".
  - Atención: "¿Quién se lleva el equipo?" al solucionar, y también al marcar "Equipo devuelto" de un archivado (antes no se anotaba quién se lo llevaba).
  - Modificación: "¿Quién trae el equipo?" al reactivar un ticket cuyo equipo ya había salido.
  - La orden de Consulta (y la impresa) muestra "Lo dejó" y "Se lo llevó" con la cédula.
- El proceso principal vuelve a validar nombre y cédula (`main/ipc/personaEquipo.ts`).
- Pruebas: `npm run test:db` 85 de 85 (4 nuevas de la 025), `npm test` 28 de 28.
- **En casa y en la laptop de Rosa:** aplicar la 025 y después `usuario_app.sql`.

### 2026-10-30 - Avisar por WhatsApp (PC de la oficina)

- **Ideas del ingeniero de la tarde** (revisadas con Christopher): bodega (equipos que vienen de bodega, a nombre del bodeguero, con su propia tabla y en reportes), firma de quien retira el equipo (en pantalla primero y firma electrónica con FirmaEC después; la firma se pide al entregar, no al dejar el equipo), chat en vivo con la persona y correo institucional (@fae.mil.ec, desde un Excel de Carbonio que pediría el ingeniero al NOC). El chat en vivo necesitaría un portal para la persona: por ahora se reemplaza por el botón de WhatsApp. Orden acordado: 1) WhatsApp, 2) quién deja y quién retira el equipo con cédula y firma en pantalla, 3) tabla de equipos con bodega, 4) correo.
- **Hecho: "Avisar por WhatsApp"** en la orden de Atención (`PanelTicket.tsx`) y en la de Consulta, Modificación y Bajas (`OrdenConsulta.tsx`). Es un menú con los mensajes que tienen sentido según el estado: equipo listo para retirar, retirar el equipo (archivado con el equipo en TICs), ticket recibido, en espera (con el motivo), solucionado, y siempre "pedir que se comunique con TICs". Abre WhatsApp (la aplicación o WhatsApp Web) con el número y el mensaje ya escritos; el técnico revisa y pulsa enviar.
  - Solo celulares (09 + 8 dígitos, pasa a 593 9...). Con un fijo el botón queda desactivado y dice que se corrija en Altas.
  - La pantalla solo manda el teléfono y el texto; la dirección `https://wa.me/...` la arma el proceso principal (`main/ipc/whatsapp.ts`), así la pantalla no puede abrir otra página. Mensajes y número en `shared/whatsapp.ts`, con pruebas. No hace falta migración.
  - `npm test` 28 de 28.

### 2026-10-30 - Estilo azul de vidrio en todo el módulo y animaciones más rápidas (PC de la oficina)

- **Listas desplegables:** la lista que se abre es de vidrio (blanco translúcido con desenfoque, borde y sombra azul), cada opción es una cápsula redondeada, al pasar el mouse se ilumina en azul claro con una barra azul, y la elegida lleva el degradado del botón del ingreso (de azul noche a azul). La barra de desplazamiento es azul y delgada, y las opciones terminan antes para que no choque con la elegida. Si las opciones traen una etiqueta de color (los estados en Reportes), la elegida va en azul claro con barra azul, para que el color del estado no choque con el degradado.
- **Todo el módulo con el mismo estilo:** botones principales con el degradado, campos con halo azul, recuadros con borde y sombra azul suave, calendario, menús y campana de vidrio, cabecera de tablas en azul claro, paso actual y pestaña elegida con el degradado, opción elegida del menú lateral en cápsula con el degradado y barras de desplazamiento azules. Colores en `App.tsx` (theme de `ConfigProvider`) y el resto en `main.css` ("Listas desplegables" y "Estilo de todo el módulo"). El ingreso no cambia: ya tenía su estilo.
- **Animaciones más rápidas:** 0.06 s, 0.12 s y 0.18 s (antes 0.1, 0.2 y 0.3), con una curva que arranca rápido y frena suave.
- **Directorías y secciones:** el botón "Unir con…" ahora dice "Unir con otra" y la columna de botones es más ancha (se cortaba). El botón "Cambiar clave" del aviso amarillo ya no queda pegado al borde.
- **Buscar por nombre** se oculta en cuanto la cédula es válida y consta; con una sola palabra avisa la pantalla sin preguntar a la base.

### 2026-10-30 - Buscar por nombre a quien no sabe la cédula, y plan del parque informático (PC de la oficina)

- **Idea del ingeniero:** el HelpDesk es el primer paso del **parque informático**. Cada equipo (marca, modelo, serie, RAM, disco y código del bien) queda a cargo de una cédula. Al poner la cédula en Altas se cargan los datos de la persona y de su equipo. Si tiene 2 o 3 equipos, se elige cuál trae. Los datos de los equipos los recoge el ingeniero con **OCS Inventory** en las PC del edificio y nos los pasa, probablemente en Excel.
- **Caso que hay que cubrir:** alguien trae el equipo de otra persona (se lo prestaron, el dueño está de comisión) y no sabe su cédula. El ticket se genera a nombre del **dueño** y en "quién deja el equipo" queda quien lo trae.
- **Hecho hoy, punto 1: "¿No sabe la cédula? Buscar por nombre"**, debajo del campo de cédula (`CampoCedula.tsx`), así que sirve en Altas, Consulta, Modificación y Bajas. Se abre ahí mismo, sin ventana: se escribe nombre y apellido, sale una tabla con cédula, nombres, grado y reparto, y "Usar" pasa la cédula al campo.
  - Pide al menos 2 palabras de 2 letras o más, así no se puede recorrer todo el escalafón con una letra. Muestra hasta 20; si hay más, pide el segundo nombre o apellido.
  - Cada palabra tiene que estar al inicio de una palabra de los nombres, en cualquier orden y sin importar tildes; la Ñ se respeta (`shared/busquedaNombre.ts`, con prueba). La consulta va con parámetros (`buscarPersonasPorNombre` en `main/datos/personal.ts`, canal `personal:buscarNombre`). No hace falta migración: `helpdesk_app` ya puede leer `nombres`.
  - Probado con la base de la oficina: con nombre y apellido salen de 1 a 3 personas. `npm test` 24 de 24.
- **Siguientes puntos, en orden:** 2) "quién deja el equipo" con cédula y sus datos (grado, nombre, teléfono), no solo el nombre escrito; 3) tabla de equipos a cargo de una cédula, y en Altas elegir entre sus equipos en vez de escribir el código; 4) orden de trabajo en A4 con los datos del equipo; 5) importar los equipos del OCS Inventory cuando el ingeniero los entregue. La matriz del Comando General ya trae marca, modelo, serie, código del bien, RAM, disco, IP y MAC de unas 320 PC, y podría servir para empezar.

### 2026-10-30 - Lista inicial de directorías, secciones y subsecciones (PC de la oficina)

- **Pedido:** que en Altas la directoría, la sección y la subsección ya salgan para elegir y no haya que escribirlas, para evitar errores. Si alguna no está en la lista, se sigue pudiendo agregar ahí mismo, igual que antes, con el aviso "¿Quiso decir…?".
- **De dónde sale la lista:** de la matriz de equipos del Comando General (`matriz_principal_corregida.xlsx`, en Documentos de la PC de la oficina). Tiene datos personales, así que no se copió al proyecto: solo se usaron las columnas DIRECCIÓN y la de áreas. No sirve para asignar a cada persona, porque no tiene cédula y solo trae unas 320 personas del edificio.
- **Limpieza:** las formas distintas de la misma directoría se juntaron en una (RRHH y RR HH; DEFENSA AEREA, AERA y AREA; ADMINISTRACIÓN CENTRAL es DIRACE; ABASTOS es DIRABA). "DIRACE COMPRAS PUBLICAS" quedó como directoría DIRACE, sección COMPRAS, y el área como subsección. No entraron los puestos (APOYO, SUPERVISOR, JEFE, DIRECTOR…) ni los números sueltos. Las abreviaturas las propuso el asistente: las dudosas (COMGRAL, ESTMAYOR, DEFAEREA, INSPEC, INTELIG, RELINTER) hay que confirmarlas con el ingeniero, y si alguna está mal se renombra en "Directorías y secciones" sin perder nada.
- **Migración 024** `024_catalogo_directorias.sql`: 22 directorías, 59 secciones y 8 subsecciones. Borra las de prueba que no usaba nadie (BAMAS, DIRICE y la sección TICS de MANTO). Aplicada en la oficina (respaldo antes: `HelpDesk_2026-10-30_antes_de_migracion_024.backup`). No cambia permisos.
- `SelectorAbreviado.tsx`: el texto ahora dice "Elija la sección o escríbala si no está".
- Pruebas: `npm run test:db` 81 de 81.
- **En casa y en la laptop de Rosa:** después del pull, aplicar la 024 (`psql -U postgres -d HelpDesk -v ON_ERROR_STOP=1 -f db/migraciones/024_catalogo_directorias.sql`).

### 2026-10-29 - Pantalla de ingreso nueva en azul y blanco (PC de casa (Cris))
- `Login.tsx` y `main.css` (`.login-*`): el ingreso ocupa toda la ventana, en dos partes.
  - **Izquierda:** un cielo nocturno azul hecho solo con CSS (sin imágenes): degradado, estrellas, tres esferas azules con halo y dos estelas de luz. Abajo, en grande, "MESA DE AYUDA" y "FAE" con degradado azul claro. Sin sello ni nombre (pedido de Christopher).
  - **Derecha:** panel blanco con "INGRESO" en grande, los botones Técnico y Administrador (`Segmented`), campos con fondo gris e icono de persona y candado, botón "Ingresar" con degradado azul y, al pie, la nota de los técnicos y "Salir".
- "¿Olvidó su clave?" usa el mismo marco. El ingreso funciona igual que antes: solo cambió cómo se ve.
- Verificación: `npm run typecheck` y `npm run lint` sin errores, `npm test` 21 de 21.

### 2026-10-29 - Barra de la ventana, botones de vidrio, sello en el menú y aviso del escalafón en la campana (PC de casa (Cris))
- **Barra de la ventana propia:** sin la barra gris de Windows (`titleBarStyle: 'hidden'` en `main/index.ts`). La pantalla dibuja una barra de 32 px en azul oscuro (`#000c17`) con el sello y "HelpDesk TI", y una línea fina debajo para que no se vea pegada al menú lateral (`.barra-titulo` en `main.css`). Se arrastra para mover la ventana y con doble clic se maximiza.
- **Botones de minimizar, maximizar y cerrar con estilo de vidrio** (`components/BotonesVentana.tsx`): cápsula sin borde con un velo blanco muy tenue y símbolos finos en gris claro. Al pasar el mouse se iluminan en blanco translúcido; cerrar, en rojo. Van por IPC (`ventana:boton`, `ventana:maximizada`, aviso `ventana:cambio`) con la revisión de `ipcSeguro.ts`. Cerrar pasa por `close()`, así sigue preguntando si queda un ticket sin registrar. Sin los botones de Windows no sale el menú de acomodar ventanas de Windows 11; se usa Windows + flechas.
- **Menú lateral:** el sello de la FAE debajo de "HelpDesk TI". Los títulos de las secciones llevan el mismo estilo de vidrio al pasar el mouse; las opciones de adentro quedan como antes, con la elegida en azul. Las animaciones de resalte duran 0,08 s.
- **Aviso del escalafón en la campana:** ya no es una franja amarilla fija. Ahora es un aviso más de la campana ("Revisar si hay un escalafón nuevo"), solo para el administrador, porque el escalafón puede salir antes o después de los 6 meses. Al hacer clic lleva a "Actualizar escalafón" y se quita solo al aplicar uno nuevo (`CampanaAvisos.tsx`).
- **Imágenes y textos fijos:** las imágenes no se pueden arrastrar y los textos de la pantalla (menú, pestañas, títulos, botones) no se marcan al hacer clic. Sí se pueden seleccionar los campos, las filas de las tablas y los datos de un ticket o una persona.
- **Revisión de seguridad del código (sin cambios):** todo IPC pasa por `ipcSeguro.ts`, todas las consultas con parámetros, `sandbox`, CSP y clave cifrada. Quedan como propuesta, sin hacer: cerrar la sesión del administrador tras 15 minutos sin uso y que "Abrir reporte" abra solo archivos guardados por la app.
- Verificación: `npm run typecheck` y `npm run lint` sin errores.

### 2026-10-29 - Normas de seguridad: de forma normal, no formal (PC de casa (Cris))
- El ingeniero dijo que las normas se aplican de forma normal: es un módulo pequeño, lo usan los técnicos y no es un sistema del departamento de Desarrollo de Software.
- Se queda lo ya programado y probado. Se quitaron de "Pendientes" la seguridad de prioridad baja (firmar el instalador y Electronegativity) y las preguntas sobre EGSI, delegado de protección de datos y ciberdefensa.
- Sin cambios en el código ni en la base.

### 2026-10-29 - Para qué sirve cada paso pendiente en el servidor de la oficina (PC de casa (Cris))
- En "Pendientes" se explicó para qué sirve cada paso de la PC servidor (cifrado, frase de respaldo, copia afuera, respaldo programado, migración 023 y `servidor-ca.crt`) y por qué los plazos de conservación los confirma el ingeniero.
- Sin cambios en el código ni en la base.

### 2026-10-28 - Seguridad de prioridad media (PC de casa (Cris))
- Christopher pidió hacer lo de prioridad media de "Seguridad: normas y criterios".
- **Conexión cifrada (TLS)** (ISO 27002, controles 8.20 y 8.24):
  - `db/servidor/seguridad_servidor.ps1`, para correr como administrador en la PC servidor:
    - Crea una autoridad de certificados propia y el certificado del servidor (con el `openssl` de Git) en `C:\ProgramData\HelpDesk\tls`. Solo pueden leer SYSTEM, los administradores y el servicio de PostgreSQL.
    - Activa `ssl` con TLS 1.2 como mínimo y `password_encryption` SCRAM, con `ALTER SYSTEM`, sin reiniciar.
    - En `pg_hba.conf`, pasa las conexiones de red a `hostssl` y desactiva cualquier línea que deje entrar a postgres desde la red (CIS).
    - Copia `servidor-ca.crt` junto a `config.json`.
  - App (`configuracion.ts`, `datosTls()`): con `"ssl": { "ca": ... }` se conecta cifrada y solo acepta un servidor firmado por esa autoridad. No revisa la IP, porque la del servidor puede cambiar.
  - Errores encontrados y corregidos al probar:
    - `icacls /T` dejaba los certificados sin ningún permiso, y PostgreSQL decía "Input/output error". Ahora los permisos van en la carpeta y los archivos los heredan.
    - `SHOW ssl` dice "on" aunque el certificado no cargue. Ahora el script prueba una conexión cifrada de verdad.
  - Comprobado en casa: la app conecta como `helpdesk_app` con TLS 1.3. Con el certificado del HelpDesk conecta; con uno ajeno se rechaza.
- **Respaldos** (ISO 27002, control 8.13):
  - `cifrado.ps1`: AES-256 con clave de PBKDF2-SHA256 (200 000 vueltas, sal al azar) y sello HMAC-SHA256. Formato `HDRESP1`.
  - `guardar_clave_respaldo.ps1`: la frase se escribe 2 veces y se guarda con DPAPI en `C:\ProgramData\HelpDesk\respaldo.clave`. **Hay que anotarla en papel**: sin ella, los respaldos no se abren en otra PC.
  - `respaldo.ps1`:
    - Guarda `HelpDesk_....backup.cifrado` y borra el archivo sin cifrar.
    - Copia el respaldo a `respaldo.copiaEn` o a `-CopiaEn`.
    - Borra lo de más de 30 días en las dos carpetas.
    - Si todavía no hay frase, guarda sin cifrar y deja un AVISO en el registro.
  - `restaurar.ps1`: restaura en una base nueva, nunca sobre `HelpDesk`. Si no hay frase guardada, la pide.
  - `probar_restauracion.ps1`:
    - Descifra el último respaldo y lo restaura en `HelpDesk_prueba_restauracion`.
    - Lo compara con la base en uso: mismas migraciones y personal presente.
    - Borra la base de prueba y anota PRUEBA OK o PRUEBA ERROR en `respaldos.log`.
  - `programar_respaldo.ps1` agrega la tarea "HelpDesk - Prueba de restauración", cada 4 semanas.
  - Probado en una carpeta temporal, no en el disco D: (de Windows antiguo):
    - El respaldo se cifró (1,34 MB) y se copió a la "otra PC". La prueba de restauración dio OK con 8.113 personas.
    - Con una frase equivocada o con 1 byte alterado, no se abre.
    - El archivo cifrado no deja ver texto del escalafón.
    - Los archivos de prueba se borraron.
- **Migración 023** (`023_ingresos_y_conservacion.sql`):
  - Tabla `ingresos` (fecha, rol, usuario, evento ENTRADA, FALLIDO o SALIDA, y PC) y `registrar_ingreso()`. La app solo agrega, no lee ni borra.
  - `depurar_datos_vencidos()` (LOPDP):
    - Ingresos de más de 12 meses.
    - Detalle de las cargas del escalafón de más de 24 meses; quedan los conteos.
    - Cargas preparadas y nunca aplicadas, de más de 1 día: son una copia completa del Excel.
    - Los plazos están en `configuracion`. Los tickets no se borran.
  - App:
    - `sesion.ts`, `anotarIngreso()`: anota la entrada de técnico y administrador, la clave fallida y el cierre de sesión. Si no puede anotar, no impide entrar.
    - `automatico.ts`: depura al abrir y cada 6 horas.
  - 2 pruebas nuevas: `npm run test:db` 80 de 80.
  - Casa: respaldo `HelpDesk-antes-de-migracion-023_2026-10-28_2337.dump`. Aplicadas la 023 y `usuario_app.sql`. Base: 001 a 023.
- **postgres solo desde la misma PC:** en casa ya era así (`pg_hba.conf` solo tiene `127.0.0.1` y `::1`). El script lo revisa en cada servidor.
- **`npm audit`:**
  - Arreglados sin cambios grandes: `undici` y `fast-uri`, de las herramientas de compilación.
  - Quedan Electron 39 (subir a la 45: pendiente, con pruebas) y `exceljs`/`uuid`. Este último **no se arregla**: la falla está en funciones de `uuid` que `exceljs` no usa, y el arreglo baja `exceljs` a una versión vieja que rompe los reportes.
- Verificado: `typecheck` OK, lint 0 errores, `npm test` 21 de 21, `npm run test:db` 80 de 80. La app abre sin errores y conectada con TLS.
- Las personas externas pasan a ser la **migración 024**.

### 2026-10-28 - Seguridad de prioridad alta (PC de casa (Cris))
- Christopher pidió hacer ya lo de prioridad alta de "Seguridad: normas y criterios".
- **La app se conecta con `helpdesk_app`, no con postgres** (ISO 27002, control 8.2: mínimo privilegio):
  - `config.json` con 2 secciones: `db` (la app) y `admin` (postgres, solo para scripts y pruebas). `config.example.json` actualizado.
  - Pasaron a usar `admin`: `crear_admin.mjs`, `cargar_imagenes.mjs`, `respaldo.ps1` y `migraciones.test.ts`.
  - En casa, `helpdesk_app` tenía `search_path = prueba` (del prototipo 1) y su clave se perdió con el disco D. Se le puso una clave nueva al azar (solo está en `config.json`) y se le quitó el `search_path`.
  - Comprobado como `helpdesk_app`:
    - Las 25 funciones de lectura de la app funcionan, y también preparar y descartar una carga del escalafón.
    - Puede usar las funciones de la app y actualizar tickets.
    - **No** puede borrar ni insertar tickets directo, cambiar `personal`, leer `administradores`, leer la tabla de paso ni crear administradores.
- **Clave cifrada** (`src/main/configuracion.ts`):
  - `protegerClave()`: al abrir, si `db.password` está en texto plano, la cifra con `safeStorage` (DPAPI de Windows), la guarda en `db.passwordCifrada` y la borra del archivo.
  - `datosConexion()`: entrega a `pg` la clave como función, que se descifra recién al conectar.
  - Si el archivo viene de otra PC, avisa que hay que volver a escribir la clave.
- **`sandbox: true`**, con `contextIsolation: true` y `nodeIntegration: false` escritos a propósito (`main/index.ts`). La pantalla corre aislada, sin Node ni acceso a archivos. Comprobado: el proceso de la pantalla corre sin `--no-sandbox`.
- **Se quitó `window.electron`** del preload. Venía de la plantilla, ninguna pantalla lo usaba y dejaba enviar mensajes a cualquier canal. Era también lo que impedía el sandbox (cargaba `@electron-toolkit/preload` desde `node_modules`). La pantalla solo ve `window.api`.
- **Ventanas nuevas negadas:** `setWindowOpenHandler` devuelve `deny` siempre; antes abría cualquier dirección en el navegador.
- **Remitente de cada mensaje revisado** (`src/main/ipcSeguro.ts`, punto 17 de la lista de Electron):
  - `manejar()` y `escuchar()` reemplazan a `ipcMain.handle` y `ipcMain.on` en todos los archivos.
  - Solo atienden a la pantalla del HelpDesk (el servidor de desarrollo o el `index.html` instalado), en su marco principal. Lo demás se rechaza.
- **No se hizo:** cambiar la clave GENERAL. La escribe Christopher desde la app, con "Cambiar clave".
- Verificado: `typecheck` OK, lint 0 errores, `npm test` 21 de 21, `npm run test:db` 78 de 78. La app abre, cifra la clave y se conecta como `helpdesk_app`.
- **Pasos para la oficina y la laptop de Rosa:**
  1. `git pull`.
  2. Como postgres, ponerle clave a `helpdesk_app` (en la oficina ya tiene una) y revisar que no tenga `search_path` de una prueba:
     ```
     ALTER ROLE helpdesk_app PASSWORD '...';
     ALTER ROLE helpdesk_app IN DATABASE "HelpDesk" RESET search_path;
     ```
  3. En `config.json`: copiar la sección actual `db` (postgres) como `admin`, y dejar en `db` el usuario `helpdesk_app` con su clave en `password`. Guiarse por `config.example.json`.
  4. Abrir la app: la clave de `db` se cifra sola.

### 2026-10-28 - Normas de seguridad investigadas (PC de casa (Cris))
- Pedido de Christopher: investigar qué normas de seguridad usan los proyectos de este tipo, para tener criterios claros.
- Normas que aplican:
  - Obligatorias: EGSI 3, alineado con ISO 27001/27002:2022, y la LOPDP.
  - Para revisar el programa: OWASP ASVS 5.0 nivel 2, la lista de seguridad de Electron y el CIS Benchmark de PostgreSQL.
  - Para el servicio: ITIL 4 e ISO/IEC 20000-1.
- Quedó la sección fija "Seguridad: normas y criterios del proyecto": qué controles tocan al HelpDesk, cómo estamos (✅ y ⚠️) y 7 criterios para todo lo nuevo.
- Se revisó el código y se encontró:
  - `sandbox: false`.
  - `setWindowOpenHandler` abre cualquier enlace.
  - El IPC no revisa quién envía cada mensaje.
  - La clave en texto plano en `config.json`.
  - La app conecta como postgres (ya estaba en Pendientes).
  - Todo pasó a Pendientes por prioridad. No se cambió código.

### 2026-10-28 - Actualizar escalafón y código del equipo (PC de casa (Cris))
- Christopher aprobó el diseño (sección "Actualizar escalafón y código del equipo", antes de Pendientes) y pidió probarlo con una copia del escalafón.
- **Migración 021** (`021_actualizar_escalafon.sql`):
  - `personal`: `origen` (escalafon/externo), `vigente` y `no_vigente_desde`.
  - Tablas `cargas_escalafon` (cada carga, con conteos y administrador), `escalafon_nuevo` (tabla de paso) y `cargas_escalafon_detalle` (quién entró, cambió, se reactivó, quedó no vigente o se eliminó).
  - La carga del 22-dic-2025 queda anotada como la inicial, para el aviso de los 6 meses.
  - Funciones:
    - `cedula_valida()`: igual que `shared/cedula.ts`.
    - `persona_con_historia()`
    - `preparar_escalafon()`, `clasificar_escalafon()` (la misma regla para la vista previa y para aplicar), `vista_previa_escalafon()`, `aplicar_escalafon()` (todo o nada, con candado) y `descartar_escalafon()`.
  - Trigger `tickets_persona_vigente`: la base no deja registrar un ticket a quien no está vigente.
  - `configuracion`: `meses_actualizar_escalafon` = 6 y `minimo_escalafon_pct` = 80.
  - Cambio a la constante del 2026-10-16: quien ya no consta y **no tiene tickets ni historial se elimina** (pedido del ingeniero). Con historia sigue sin borrarse.
- **Migración 022** (`022_codigo_equipo.sql`): `tickets.equipo_codigo` (opcional, en MAYÚSCULAS, con índice) y `registrar_ticket()` con el código al final.
- `usuario_app.sql`: permisos de las funciones nuevas, lectura de las cargas, sin acceso a la tabla de paso.
- App:
  - `shared/escalafon.ts`: busca las columnas por su título (sirve si el Excel nuevo trae más columnas o en otro orden). Además limpia cada fila: el 0 de la cédula, teléfonos con O, guiones, varios números o basura, y nombres con espacios dobles. Separa las filas con error, con su número de fila. Tiene 7 pruebas.
  - `main/escalafonExcel.ts`: lee el Excel por partes (8.113 filas en 0,5 s; leerlo entero tardaba más de 2 minutos).
  - `datos/escalafon.ts` + `ipc/escalafon.ts`: todo exige administrador.
  - Pantalla **Actualizar escalafón** (`Escalafon.tsx`):
    - "Elegir el Excel…" muestra el resumen, quiénes cambian (con filtro) y las filas con error.
    - Si el Excel trae menos del 80 % del personal vigente, pide confirmar que está completo.
    - "Aplicar" y "Cancelar".
    - Debajo, el historial de cargas con "Ver detalle".
  - Aviso amarillo al administrador cuando pasaron más de 6 meses sin actualizar (`App.tsx`).
  - `CampoCedula`: en Altas, una persona no vigente sale en rojo y no deja seguir. En Consulta, Modificación y Bajas se encuentra con el aviso "ya no consta en el escalafón vigente".
  - Altas: campo **Código del equipo** (sirve con lector de código de barras), en la confirmación y en el ticket. Se ve en la orden de Consulta y en el panel de Atención.
- **Prueba con el Excel oficial del 22-dic-2025** (sin cambios), en una transacción deshecha:
  - Se leyeron las 8.113 filas, sin errores. Nombres, grados, repartos y sexo coinciden con la base.
  - Hubo 40 diferencias de teléfono: son fijos guardados mal en la base, con un 0 de más (`0029999999` en vez de `022999999`). La app ya los trataba como inválidos. La actualización los corrige.
- **Prueba con una copia modificada:**
  - Cambios hechos a la copia: 3 quitadas (1 con ticket), un cambio de grado, 2 nuevas, 1 cédula falsa y 1 repetida.
  - Resultado: 2 filas con error, NUEVO 2, ACTUALIZADO 41 (1 grado y 40 teléfonos), NO VIGENTE 1 y ELIMINADO 2.
  - Al no vigente no se le pudo registrar un ticket.
  - La vista previa fue igual a lo aplicado.
  - Tiempos: leer 0,6 s, revisar 0,4 s, aplicar 0,3 s.
- Rendimiento: sin `ANALYZE` de la tabla de paso, la revisión tardaba 6 s; con `ANALYZE`, 70 ms.
- **Casa:** respaldo `Documents\Respaldos-BasesDatos\PostgreSQL\HelpDesk-antes-de-migraciones-021-022_2026-10-28_2258.dump`. Aplicadas la 021, la 022 y `usuario_app.sql`. Base: 001 a 022.
- Verificado: `typecheck` OK, lint 0 errores, `npm test` 21 de 21, `npm run test:db` 78 de 78.
- Arreglo de diseño (Christopher vio que el botón Aplicar tapaba "Se eliminan" y que no se acomodaba al ancho): el resumen va en una grilla de casillas (6, 3 o 2 por fila según el ancho), Aplicar y Cancelar en la cabecera de la tarjeta y las tablas con el ancho fijo de la guía de estilo.
- Menú lateral y barra de arriba **fijos al bajar** (Christopher notó que en pantallas largas había que subir para ver el menú).
- Después, Christopher notó que la rueda sobre el menú también movía la pantalla. Se cambió a un **armazón de app**: la ventana no se desplaza, el menú y el área de la pantalla bajan cada uno por su cuenta, y la barra de arriba y los avisos quedan fijos.
- Las normas investigadas quedaron como constante en "Diseño que se adapta al ancho": puntos de quiebre de Ant Design, casillas en `Row`/`Col`, botones fuera de los resúmenes y tamaños de WCAG 2.2.

### 2026-10-28 - Diseño de Actualizar escalafón y código del equipo (PC de casa (Cris))
- Se revisó lo que explicó el ingeniero en la oficina. Christopher aclaró:
  - Los pasivos no generan tickets.
  - El escalafón lo maneja Desarrollo de Software.
  - Control de bienes es el módulo 2, para después.
  - En Altas falta el código (sticker) del equipo.
  - El ticket a veces no es de un equipo (red o cableado).
- Se escribió el "Diseño propuesto" (arriba, antes de Pendientes) con una revisión de la base pensada para 2 años de uso. No se cambió código: falta aprobarlo.

### 2026-10-28 - PC de casa reinstalada y puesta al día (PC de casa (Cris))
- Windows nuevo en la PC de casa. El proyecto ya no está en `D:\HelpDesk_TI` (ese disco se formateó; su copia está en Google Drive, "Disco D octubre 2026"): ahora se clona de GitHub en `C:\Users\Administrator\Proyectos\HelpDesk-FAE`.
- PostgreSQL 18.6 nuevo. La base `HelpDesk` se recuperó del servidor anterior (18.4) con sus datos: 38 repartos, 24 grados, 8.113 personas, 0 tickets. Estaba solo en la 001.
- Respaldo antes de migrar: `Documents\Respaldos-BasesDatos\PostgreSQL\HelpDesk-antes-de-migraciones-002-020.dump` (tiene datos personales, no se comparte).
- Aplicadas en orden la 002 a la 020, `usuario_app.sql` (`helpdesk_app` ya existía y conserva su clave), `datos_prueba.sql` y `cargar_imagenes.mjs`. Base: 001 a 020.
- `config.json` creado (postgres, `127.0.0.1:5432`, base `HelpDesk`).
- Node 26.13 LTS: npm 11.20 no corre los scripts de instalación por su cuenta (`allowScripts`) y el `install.js` de Electron 39 no extrae el binario con Node 26. Se extrajo a mano el zip de Electron 39.8.10 (checksum verificado) en `node_modules/electron/dist` y se escribió `path.txt`; esbuild se instaló corriendo su `install.js`.
- Verificado: `typecheck` OK, `npm test` 14 de 14, `npm run test:db` 70 de 70.
- Git en esta PC: el correo salía distinto al de la tabla de `pruebas/`; se corrigió. Archivo local de instrucciones creado de nuevo.
- ⏳ Probar en la app con `npm run dev`.

### 2026-10-28 - Rama `rosita-bajas-reportes` unida a `main` (PC de la oficina)
- Christopher pidió revisar lo que subió Rosa y unirlo con lo suyo. La rama `rosita-bajas-reportes` (3 commits del 27 y 28 de octubre; incluye `rosita-consulta-numero`) partía del `main` del 23-oct, **sin** los 4 commits de Christopher (Modificación con la 014, migraciones 015 a 020, menú, ingreso). Rosa no agregó migraciones.
- **Lo que trae Rosa:** Bajas (dar de baja con motivo, queda ANULADO), Reportes (filtros, resumen, Excel y PDF), orden de trabajo impresa con el escudo del Ecuador y el logo de la FAE (`main/ordenTrabajo.ts`, `main/reportes.ts`, `main/logos.ts`), Consulta y Modificación por cédula con listas de N.º, fecha y estado, y Atención donde el técnico llena todo en la hoja (sin ventanas para Tomar y Solucionar).
- **Choques resueltos:**
  - `consulta.ts`: los dos habíamos compartido la consulta de la orden. Queda la de Rosa (`SELECCION`, `aTicket`, `ticketPorNumero`, `ticketsEntreFechas`, `ticketsPorNumeros`, `ticketsAnulados`); `ordenPorNumero()` (mía) se reemplazó por su `ticketPorNumero()` en `ipc/modificacion.ts`.
  - `index.ts`, `preload/index.ts`, `preload/index.d.ts`: se dejaron las dos partes (IPC de Modificación, catálogos y sesión, y los de Bajas y Reportes).
  - **Reportes:** la pantalla de Rosa (la mía era solo el título), con el título "Reportes personalizados" del menú. En `ipc/reportes.ts` se agregó `exigirAdministrador()` a `reportes:tickets`, `reportes:excel` y `reportes:pdf` (son de la sección del administrador). Imprimir órdenes, los logos y abrir el archivo siguen libres porque los usa Consulta.
  - **Modificación:** se juntaron las dos. La **búsqueda** es la de Rosa (cédula y lista con N.º, fecha y estado, "Modificar"); la **orden** es la mía conectada a la base (cédula, fechas, corregir el trabajo realizado de los solucionados con confirmación, y "Reactivar orden"). El técnico designado se muestra pero no se corrige: en la versión de Rosa se podía cambiar, pero todavía no guardaba, y la 014 no permite cambiar nada más que la solución de un solucionado.
  - **PanelTicket (Atención):** la versión de Rosa, con lo mío de después: si entró un técnico y el ticket no tiene técnico, se propone él (también al reabrir).
  - **Atención:** quedan las columnas de Rosa (N.º, Fecha sin hora, Solicitante, Reparto, Estado). **Se perdió la columna Cédula** que pidió Christopher el 23-oct: ⏳ preguntarle si la quiere de vuelta.
  - Bitácora: se dejaron las dos partes.
- Commit de unión `a6931e7`, subido a `main`.
- **Oficina:** `node db/imagenes/cargar_imagenes.mjs` para cargar `escudo_ecuador` y `logo_fae` (las imágenes de Rosa para la orden impresa).
- Verificado con todo unido: `typecheck` OK, lint 0 errores, `npm test` 14 de 14, `npm run test:db` 70 de 70.
- ⏳ Probar en la app: Bajas, Reportes (con el administrador), imprimir órdenes desde Consulta, y Tomar y Solucionar desde la hoja.
- ⏳ **Laptop de Rosa:** `git pull` y aplicar de la 012 a la 020 (si le faltan) y `usuario_app.sql`; sin la 017 y la 018 no podrá entrar a la app.

### 2026-10-27 - Todo lo del día subido a GitHub (PC de la oficina)
- Commit `ebfca0d` "Directoria seccion y subseccion del personal con aviso de nombres parecidos menu en tres secciones e ingreso de tecnicos y administrador con las migraciones 015 a 020".
- Incluye: directoría, sección y subsección (015, 016, 020), corregir nombres mal escritos (019), menú en 3 secciones desplegables, ingreso de técnicos y administrador (017), clave temporal GENERAL y recuperación con código (018), bloqueos y textos sin flechas.
- Antes de subir: `typecheck` OK, `npm test` 14 de 14, `npm run test:db` 70 de 70, sin menciones a Claude en el código, sin flechas y sin archivos con datos personales.
- ⏳ **PC de casa y laptop de Rosa:** `git pull` y aplicar las migraciones que falten **en orden**, de la 009 a la 020, y luego `usuario_app.sql` (pasos en "Para la próxima vez en la PC de casa"). Sin la 015 Altas no encuentra a nadie, y sin la 017 y la 018 no se puede entrar a la app.

### 2026-10-27 - Subsección del personal (PC de la oficina)
- **Pedido de Christopher:** también puede haber **subsección**, dentro de la sección que se haya creado. Tercer nivel: directoría, sección y subsección.
- Se hizo con las mismas reglas que la directoría y la sección (no se preguntó aparte): abreviada, solo MAYÚSCULAS, sin números, máximo 10, **opcional**, aviso "¿Quiso decir…?" al agregar, y el administrador la renombra o la une.
- Migración `db/migraciones/020_subseccion.sql`:
  - Tabla `subsecciones` (`seccion_id`). En `personal`: `subseccion_id`, con la restricción de que sea de su sección.
  - `agregar_subseccion(sección, nombre)`. `actualizar_personal()` recibe al final la subsección (9 datos; las llamadas anteriores siguen igual). Si cambia la sección y no llega subsección, la anterior se borra.
  - `mover_subsecciones()` (interna): al unir secciones o directorías, las subsecciones pasan con el personal (si ya hay una con el mismo nombre se juntan). `unir_secciones()` y `unir_directorias()` la usan.
  - `renombrar_subseccion()` y `unir_subsecciones()` (solo dentro de la misma sección). `personal_historial` y `catalogo_historial` aceptan 'subseccion'.
  - `usuario_app.sql`: lectura de `subsecciones` y de `personal.subseccion_id`, y las funciones nuevas.
- App:
  - Altas: **Subsección** opcional. Primero iba siempre como tercera lista; Christopher pidió que aparezca **solo con un botón "+ Agregar subsección"** (debajo de Directoría y Sección, con "Modificar datos" y una sección elegida). Si la persona ya tiene subsección, se muestra directo. Mientras no se guarde, "Quitar subsección" la esconde de nuevo. Muestra solo las de la sección elegida y se borra si cambia la sección o la directoría. En el resumen del paso 2 y en la confirmación final sale solo si tiene una. Sale en la confirmación de "Actualizar datos" ("Subsección: de X a Y", o "MESA, ahora de la sección REDES" si se llama igual), en el resumen del paso 2 y en la confirmación final.
  - "Directorías y secciones": al abrir una sección se ven sus subsecciones, con Renombrar y Unir con…, y el aviso naranja de parecidas. Tipo `NivelCatalogo` ('directoria', 'seccion', 'subseccion').
- **Oficina:** respaldo `HelpDesk_2026-10-27_1109.backup`; aplicadas la 020 y `usuario_app.sql`. Base: 001 a 020.
- Pruebas: `npm run test:db` **70 de 70** (4 nuevas de la 020). `typecheck` OK, lint 0 errores, `npm test` 14 de 14.
- Las personas externas pasan a ser la **migración 021**.

### 2026-10-27 - Sin flechas en los textos (PC de la oficina)
- **Pedido de Christopher:** no usar flechas como "MANTO → DIRACE"; se ven como hechas por IA.
- Altas, confirmación de "Actualizar datos": ahora dice **"Directoría: de MANTO a DIRACE"**. Si la sección se llama igual en la otra directoría (TICS de MANTO y TICS de DIRACE), antes decía "TICS → TICS", que parecía que no cambiaba nada; ahora dice **"Sección: TICS, ahora de la directoría DIRACE"**.
- También se cambiaron por palabras las flechas de los comentarios del código (`atencion.ts`, `formato.ts`, `Consulta.tsx`, `Catalogos.tsx`, `NuevoTicket.tsx` y los comentarios de las migraciones 006 y 014, sin cambiar nada de la base). Quedan 0.
- Regla nueva en la "Guía de estilo": textos sin flechas.

### 2026-10-27 - Directorías y secciones mal escritas: aviso y corrección (PC de la oficina)
- **Pregunta de Christopher:** ¿qué pasa si alguien escribe mal una directoría o sección, por ejemplo BAMAS con B y VAMAS con V? Quedarían como dos distintas y el personal repartido entre las dos.
- **Decisiones:** **avisar si se parece** a una que ya existe y que el **administrador corrija y una**. No se eligió que solo el administrador pueda agregar.
- **Aviso al agregar** (`src/shared/parecido.ts`, con pruebas en `parecido.test.ts`):
  - `sonido()`: compara cómo suena el nombre, sin tildes ni H y con las letras que se confunden unificadas (B/V, S/Z/C delante de E o I, Y/LL, G/J delante de E o I, C/K/Q, letras repetidas).
  - `parecidos()`: avisa si suena igual o difiere en 1 letra (2 si el nombre tiene 7 o más).
  - `SelectorAbreviado.tsx`: antes de crear una nueva, si se parece a una existente pregunta **"¿Quiso decir…?"** con un botón **"Usar BAMAS"** por cada parecida, o "Crear VAMAS de todas formas".
  - `npm test` **14 de 14** (4 nuevas: VAMAS = BAMAS, DIJTIC ≈ DIGTIC, y que no avise por nombres distintos).
- Migración `db/migraciones/019_corregir_directorias.sql`:
  - `renombrar_directoria()` y `renombrar_seccion()`: corrigen el nombre (mismas reglas: abreviado, sin números, máximo 10). Si ya existe uno con ese nombre, piden usar "Unir".
  - `unir_directorias(mal, bien)`: el personal pasa a la correcta; sus secciones también (si ya hay una con el mismo nombre se juntan) y la mal escrita se borra. `unir_secciones(mal, bien)`: solo dentro de la misma directoría.
  - Tabla `catalogo_historial` (fecha, qué, acción, antes, después, cuántas personas, administrador, PC). El cambio de cada persona queda además en `personal_historial`.
  - `usuario_app.sql`: permiso para las 4 funciones y para leer `catalogo_historial`. **La app solo las deja usar al administrador** (`exigirAdministrador()` en el proceso principal); la base no distingue roles todavía.
- App: pantalla **"Directorías y secciones"** en "Actualizar la base" (`pages/admin/Catalogos.tsx`, solo administrador): tabla de directorías con sus personas, y al abrir cada una, sus secciones. Las que se parecen entre sí se marcan en naranja ("Se parece a BAMAS"). Botones **Renombrar** y **Unir con…** (propone la parecida y avisa cuántas personas pasan y que no se puede deshacer). IPC `catalogos:listar`, `catalogos:renombrar`, `catalogos:unir` (`ipc/catalogos.ts`).
- **Oficina:** respaldo `HelpDesk_2026-10-27_1029.backup`; aplicadas la 019 y `usuario_app.sql`. Base: 001 a 019.
- Pruebas: `npm run test:db` **66 de 66** (3 nuevas de la 019). `typecheck` OK, lint 0 errores.
- Las personas externas pasan a ser la **migración 020**.

### 2026-10-27 - Administrador GENERAL y recuperar la clave con código (PC de la oficina)
- **Pedido de Christopher:** por ahora el administrador es **GENERAL / GENERAL**, y tiene que haber un **"recuperar contraseña"**.
- **Decisiones (las recomendadas):**
  - GENERAL es una **clave temporal**: se puede usar mientras se desarrolla, sin obligar a cambiarla, pero la app **avisa** (franja amarilla) hasta que se cambie. Tiene 7 letras; por eso se carga directo en la migración y no pasa por el mínimo de 8.
  - Recuperar con **código de recuperación** (no hay correo en la red de la FAE): al cambiar la clave se muestra **una sola vez** un código tipo `K7M2-PQ9X-4TRB` para anotarlo en papel.
- Migración `db/migraciones/018_clave_temporal_y_recuperacion.sql`:
  - Columnas `administradores.clave_temporal` y `codigo_cifrado` (bcrypt, como la clave).
  - Código de 12 caracteres al azar (`gen_random_bytes`), sin los que se confunden (0/O, 1/I/L). Al recuperar se acepta en minúsculas y sin guiones.
  - `cambiar_clave(usuario, actual, nueva)` y `recuperar_clave(usuario, código, nueva)`: devuelven el código nuevo, o NULL si la clave o el código no son correctos (el intento fallido cuenta para el bloqueo de 5 intentos / 5 minutos). El código sirve **una sola vez**. La clave nueva debe tener 8 o más caracteres y ser distinta de la actual.
  - `guardar_administrador()` (el script) ahora devuelve el código, y `verificar_administrador()` dice si la clave es temporal.
  - Carga el administrador **general** con la clave temporal **GENERAL**, sin código (se crea al cambiar la clave). Si se pide recuperar sin código, dice que se cambia en la PC servidor con el script.
  - Las funciones internas (`poner_clave`, `contar_intento_fallido`, `nuevo_codigo_recuperacion`) no las puede usar la app. `usuario_app.sql`: `cambiar_clave()` y `recuperar_clave()`.
- `crear_admin.mjs`: al final muestra el código de recuperación.
- App:
  - `sesion.ts`: la sesión del administrador guarda su usuario y si usa la clave temporal. IPC `sesion:cambiar-clave` (solo administrador) y `sesion:recuperar`.
  - `components/CambiarClave.tsx`: ventana con clave actual, nueva y repetida. `utils/codigoRecuperacion.tsx`: `mostrarCodigo()` muestra el código grande, con botón de copiar y el aviso de anotarlo.
  - Ingreso, pestaña Administrador: enlace **"¿Olvidó su clave?"**, que abre "Recuperar clave del administrador" (usuario, código, clave nueva y repetida).
  - Pantalla principal del administrador: botón **"Cambiar clave"** arriba, y la franja amarilla "Está usando la clave temporal…" con su botón mientras siga con GENERAL.
- **Oficina:** respaldo `HelpDesk_2026-10-27_0945.backup`; aplicadas la 018 y `usuario_app.sql`. Comprobado: GENERAL/GENERAL entra y es temporal; la app puede verificar, cambiar y recuperar, pero no usar `poner_clave` directo. Base: 001 a 018.
- Pruebas: `npm run test:db` **63 de 63** (4 nuevas de la 018). `typecheck` OK, lint 0 errores, `npm test` 10 de 10.
- ⚠️ **Antes del uso real: cambiar la clave GENERAL** (es de prueba y está escrita en la migración).
- Las personas externas pasan a ser la **migración 019**.

### 2026-10-27 - Ingreso a la app: técnicos sin clave y administrador con clave (PC de la oficina)
- **Pedido de Christopher:** una pantalla de ingreso como la del sistema del ingeniero (pestañas "Usuario" y "Mantenimiento"): una para **técnicos, sin clave por ahora**, y otra para el **administrador, con clave**.
- **Decisiones (las recomendadas):**
  - El técnico ve solo **Ingreso de tickets**; el administrador ve **todo** (también Reportes y Actualizar escalafón).
  - El técnico entra **eligiendo su nombre de la lista** de técnicos. Así la app sabe quién trabaja y lo propone solo al Tomar, Solucionar, Reabrir y Reactivar.
  - El primer administrador se crea **con un script** en la PC servidor; la clave la escribe Christopher y no queda en ningún archivo.
- Migración `db/migraciones/017_administradores.sql`:
  - Extensión `pgcrypto`. Tabla `administradores` (usuario en minúsculas, nombre, `clave_cifrada` con bcrypt, activo, intentos fallidos, bloqueado hasta, último ingreso).
  - `guardar_administrador(usuario, nombre, clave)`: crea o cambia la clave (mínimo 8 caracteres) y desbloquea. Solo postgres (`REVOKE ... FROM PUBLIC`).
  - `verificar_administrador(usuario, clave)`: devuelve id y nombre si son correctos. El mensaje no dice si falló el usuario o la clave. **5 intentos fallidos bloquean ese usuario 5 minutos.**
  - `usuario_app.sql`: `helpdesk_app` solo puede ejecutar `verificar_administrador()`; no puede leer la tabla ni crear administradores (comprobado en la oficina).
- `db/admin/crear_admin.mjs`: pide usuario, nombre y clave (la clave no se ve al escribirla y se pide dos veces). **Uso:** `node db/admin/crear_admin.mjs`. Sirve también para cambiar la clave o desbloquear.
- App:
  - `src/main/sesion.ts`: la sesión vive en el proceso principal (la pantalla no la puede cambiar sola). IPC `sesion:obtener`, `sesion:tecnico`, `sesion:admin`, `sesion:cerrar`. `exigirAdministrador()` para proteger las funciones de Reportes y Escalafón cuando se hagan. Tipo `Sesion` en `shared/tipos.ts`.
  - `pages/Login.tsx`: tarjeta "Ingreso - HelpDesk TI" con pestañas **Técnico** (lista de técnicos) y **Administrador** (usuario y clave), botones **Ingresar** y **Salir** (cierra la app).
  - `App.tsx`: sin sesión se muestra el ingreso. El menú muestra solo las secciones del rol, y las rutas de administrador están protegidas con `RutaProtegida`. Arriba a la derecha: "Técnico: NOMBRE" o "Administrador: NOMBRE" y el botón **Cerrar sesión** (avisa si hay un ticket a medias en Altas). Contexto `useSesion()` (`utils/sesion.ts`).
  - Atención y Modificación proponen al técnico que entró si el ticket no tiene técnico.
- **Oficina:** respaldo `HelpDesk_2026-10-27_0930.backup`; aplicadas la 017 y `usuario_app.sql`. Base: 001 a 017.
- Pruebas: `npm run test:db` **59 de 59** (3 nuevas: clave cifrada y verificación, clave mínima, bloqueo a los 5 intentos). `typecheck` OK, lint 0 errores, `npm test` 10 de 10.
- ⏳ **Falta crear el primer administrador** con el script (lo hace Christopher, con su clave).
- Las personas externas pasan a ser la **migración 018**.

### 2026-10-27 - Menú en 3 secciones (PC de la oficina)
- **Pedido de Christopher:** organizar la app en 3 secciones:
  1. **Ingreso de tickets:** todos los módulos que ya existen.
  2. **Consulta de incidencias:** solo reportes personalizados.
  3. **Actualizar la base:** actualizar el escalafón, porque el personal se mueve mucho.
- **Decisiones:** primero se hicieron como grupos fijos, todos a la vista; Christopher pidió después que sean **desplegables**. Orden de trabajo: **menú, luego escalafón, luego reportes**.
- `App.tsx`: el menú es una lista de secciones desplegables de Ant Design ("Ingreso de tickets", "Consulta de incidencias", "Actualizar la base"). Al abrir la app se abre la sección de la pantalla actual; cada una se abre y cierra con un clic, y la campana de avisos abre "Ingreso de tickets" al llevar a Atención. "Reportes" pasa a llamarse **"Reportes personalizados"** y va en la sección 2. Ruta nueva `/escalafon`.
- Pantallas nuevas, por ahora solo con su título: `pages/admin/Escalafon.tsx` ("Actualizar escalafón"). `Reportes.tsx` pasó al estilo de la guía (`Card`).
- **Escalafón:** se hará como **pantalla** (antes estaba planeado como script en la semana 7 y pantalla en la Fase 2), con las reglas ya acordadas en "Personas externas y actualización del escalafón": resumen antes de aplicar, nunca se borra a nadie (quien no consta queda "no vigente"), todo o nada, y cada carga registrada. El Excel nuevo **trae muchos más campos** que el del 22-dic-2025: falta revisarlo.
- `typecheck` OK, lint 0 errores.

### 2026-10-27 - Directoría y sección: máximo 10 caracteres (PC de la oficina)
- **Pedido de Christopher:** que la directoría y la sección sean de máximo 10 caracteres, para que nadie escriba un texto larguísimo.
- La 015 ya estaba aplicada, así que no se cambió: migración nueva `db/migraciones/016_abreviado_maximo_10.sql`. Agrega al dominio `nombre_abreviado` la restricción `maximo_10` (vale también si alguien intenta guardar directo) y rehace `agregar_directoria()` y `agregar_seccion()` con el mensaje "solo letras, sin números y máximo 10".
- `SelectorAbreviado.tsx`: no deja escribir más de 10 caracteres y solo ofrece "+ Agregar" si el nombre es válido.
- En la oficina solo existía la directoría BAMAS (5 letras), así que no hubo que acortar nada. **Aplicada en la oficina.** Base: 001 a 016.
- **Pruebas:** la 015 hizo fallar `test:db` porque cambia `personal`, que está en el esquema principal y en la oficina ya tenía las columnas nuevas. Ahora la prueba crea **su propia copia del escalafón** (con las columnas originales) dentro del esquema temporal: no depende de qué migraciones tenga la base real y nunca toca el escalafón de verdad. Prueba nueva de la 016. `npm run test:db` **56 de 56**.
- Las personas externas pasan a ser la **migración 017**.

### 2026-10-27 - Directoría y sección del personal (PC de la oficina)
- **Requerimiento:** además del grado y el reparto, el personal pertenece a una **directoría** y a una **sección**, **abreviadas, solo en MAYÚSCULAS y sin números**.
  - Christopher dijo primero "dirección" y corrigió a "directoria"; no estaba seguro de cómo se escribe. Se usa **"Directoría"** (con tilde, como toda palabra en "-ía"); en la base, `directorias`, sin tilde. Si resulta ser otra palabra, el texto de la pantalla se cambia fácil.
- **Decisiones (las recomendadas):** se corrigen en **Altas con "Modificar datos"**, como el grado y el reparto; **cada sección pertenece a una directoría**; las listas **empiezan vacías** y se agregan desde la app.
- Migración `db/migraciones/015_directoria_seccion.sql` (requiere la 009):
  - Dominio `nombre_abreviado`: solo letras en MAYÚSCULAS (con tildes y Ñ), palabras separadas por un espacio, mínimo 2 letras, máximo 30, sin números.
  - Tablas `directorias` y `secciones` (`secciones.directoria_id`). En `personal`: `directoria_id` y `seccion_id`, con la restricción de que la sección sea de su directoría.
  - `agregar_directoria(nombre)` y `agregar_seccion(directoria, nombre)`: pasan el nombre a MAYÚSCULAS, rechazan números y no repiten uno que ya existe.
  - `actualizar_personal()` (009) recibe al final la directoría y la sección. Si llegan vacías se conservan (las llamadas anteriores siguen igual); si cambia la directoría sin sección, la sección anterior se borra. Cada cambio queda en `personal_historial` ('directoria', 'seccion').
  - `usuario_app.sql`: `helpdesk_app` puede leer las dos tablas, las columnas nuevas de `personal`, y ejecutar las dos funciones y la `actualizar_personal()` nueva.
- **Oficina:** respaldo `HelpDesk_2026-10-27_0858.backup`; aplicadas la **009** (por fin, la necesita la 015) y la **015**, y `usuario_app.sql` completo. Base: 001 a 015.
- App:
  - `datos/personal.ts` e `ipc/personal.ts`: la persona trae su directoría y sección; listas, agregar, y `actualizarPersona(cedula, datos)` con un objeto `DatosPersona`. Tipos `Seccion` y `DatosPersona`.
  - `components/SelectorAbreviado.tsx`: lista con búsqueda; si el nombre no existe, ofrece "+ Agregar … como directoría/sección nueva" (solo si es válido: letras, sin números).
  - Altas (`NuevoTicket.tsx`): Directoría y Sección debajo del reparto, bloqueadas hasta "Modificar datos". La sección muestra solo las de la directoría elegida y se borra al cambiar de directoría. Salen en la confirmación de "Actualizar datos", en el resumen del paso 2 y en la confirmación final.
- Pruebas: `npm run test:db` **55 de 55** (5 nuevas de la 015). `typecheck` OK, lint 0 errores, `npm test` 10 de 10.
- Las personas externas pasan a ser la **migración 016**.
- ⏳ Mostrar la directoría y la sección también en Atención, Consulta y Modificación, si hace falta.

### 2026-10-27 - Revisión al empezar y Modificación subida (PC de la oficina)
- Al abrir: VS Code con los archivos de Modificación y la app con `npm run dev` (tardó por poca memoria: 0,4 GB libres).
- Revisión de que todo esté al día:
  - GitHub: sin commits nuevos; las ramas de Rosa (`rosita-consulta` y `rosita-modificacion`) ya están unidas a `main`.
  - Base de la oficina: aplicadas de la 001 a la 014, **menos la 009** (sigue sin decidir).
  - Respaldo automático: corrió solo hoy a las 08:11 al encender la PC (`HelpDesk_2026-10-27_0811.backup`, sin errores). El jueves 23 no hubo respaldo de las 13:30, seguramente porque la PC ya estaba apagada; por eso corrió al encenderla.
- Christopher pidió subir Modificación sin probarla todavía en la app: commit `32478c9` "Modificacion conectada a la base corrige el trabajo realizado y reactiva ordenes con la migracion 014".
- ⏳ Probar Modificación en la app (orden 1: corregir el trabajo realizado y reactivar).
- ⏳ PC de casa y laptop de Rosa: `git pull` y aplicar las migraciones que falten hasta la 014 (pasos en "Para la próxima vez en la PC de casa").

### 2026-10-23 - Modificación conectada a la base: corregir el trabajo realizado y reactivar (PC de la oficina)
- **Decisiones de Christopher:**
  - El **"Trabajo realizado"** es la `solucion` que escribe el técnico al solucionar. Se corrige **solo en los SOLUCIONADOS** (en los demás estados todavía no hay trabajo hecho).
  - Se **reactivan** los **ARCHIVADOS** y los **SOLUCIONADOS** (el problema volvió a aparecer), con el mismo número y un motivo. Los ANULADOS no (fueron errores o duplicados).
- Migración `db/migraciones/014_modificacion.sql` (encima de las funciones de la 013 de Rosa):
  - Transición nueva SOLUCIONADO → EN PROCESO. Columna `tickets.motivo_reactivacion`.
  - De un SOLUCIONADO se puede cambiar **solo** la `solucion` (no vacía); cualquier otro cambio sigue dando "El ticket ya está cerrado". Historial: "Trabajo realizado corregido", con el texto anterior y el nuevo en `cambios`.
  - Reactivar un solucionado exige el motivo y borra categoría, falla y solución (quedan en el historial) para escribirlas al solucionar de nuevo. En los archivados el motivo es opcional para la base (Atención no lo pide; su Reabrir manda `motivo_reactivacion = NULL`).
  - Equipo, igual que la 011: si seguía en TICs, el plazo empieza de nuevo solo; si ya salió (devuelto o entregado), hay que indicar quién lo trae y el modelo, y se borran la devolución, su motivo y quién se lo llevó.
  - Historial: "Reactivado: <motivo> · <equipo>" o "Reabierto: <motivo> · <equipo>".
  - **Aplicada en la oficina** (respaldo `HelpDesk_2026-10-23_1203.backup`). Base: 001 a 008 y 010 a 014.
- App:
  - `datos/consulta.ts`: la consulta de la orden completa se comparte; nueva `ordenPorNumero(id)`.
  - `datos/modificacion.ts`: `corregirTrabajo()` y `reactivar()` (usan `cambiar()` de Atención, que avisa si otra PC ya cambió el ticket). Si el equipo ya salió, se mandan los datos nuevos aunque vengan vacíos, para que la base no dé por bueno el nombre anterior de Altas.
  - `ipc/modificacion.ts`: `modificacion:orden`, `modificacion:corregir`, `modificacion:reactivar` (validan los datos). Tipo `DatosReactivar`.
  - `pages/admin/Modificacion.tsx`: el diseño de Rosa con datos reales. Buscar por N.º, la orden con cédula, fechas de inicio y culminación (del historial). "Trabajo realizado" editable solo si está SOLUCIONADO, con confirmación antes y después; si no, un aviso de que se escribe al solucionar en Atención. Botón **"Reactivar orden"** en archivados y solucionados: motivo, técnico si no tiene, y quién trae el equipo y el modelo si ya había salido. Se actualiza sola si otra PC cambia la orden.
- Pruebas: `npm run test:db` **50 de 50** (5 nuevas de la 014). Además, en la oficina se probó el SQL real de la app con el ticket 001, dentro de una transacción que se deshizo.
- `typecheck` OK, lint 0 errores, `npm test` 10 de 10.
- Las personas externas pasan a ser la **migración 015**.
### 2026-10-28 - Resumen del 27 y 28 de octubre y subida a la rama `rosita-bajas-reportes` (PC de Rosa)
- Todo lo de estos dos días se subió a la rama nueva **`rosita-bajas-reportes`** (sale de `rosita-consulta-numero`), **no a `main`**. Falta que Christopher la revise.
- **Lo que se hizo** (detalle en las entradas de abajo):
  - **Bajas** (`Bajas.tsx`): los tickets eliminados. Se busca por N.º o cédula, se da de baja con motivo (queda ANULADO, nunca se borra) y abajo está la lista de los dados de baja. IPC `bajas:anular` y `bajas:listar`. Sin migración nueva.
  - **Reportes** (`Reportes.tsx`): filtros de fechas (con atajos Este mes, Mes anterior, Este año, Año anterior y Todos), estado, categoría y técnico; resumen por estado; tabla con N.º, Fecha y Estado; Excel y PDF de la lista con todas las columnas.
  - **Orden de trabajo impresa** con el formato de la hoja de TIC DIRACE (`main/ordenTrabajo.ts`), con el escudo del Ecuador y el logo de la FAE que dio Rosa (en la base: `escudo_ecuador` y `logo_fae`; respaldo dentro de la app en `resources/`). Se imprime en **Consulta**: "Imprimir orden" en la orden abierta, o el icono de impresora de arriba, que pregunta cuáles. Un PDF con una orden por hoja; el aviso da "Abrir".
  - **Consulta y Modificación:** búsqueda **solo por cédula**; las listas solo con N.º, fecha y estado; todo lo demás se ve al abrir.
  - **Modificación:** el técnico designado se puede cambiar (todavía no guarda).
  - **Atención de incidencias:** la lista con N.º, fecha, solicitante, reparto y estado; al atender, el técnico llena todo en la hoja (técnico designado en su fila, categoría, falla, trabajo realizado, quién se lleva el equipo) sin ventanas para Tomar y Solucionar.
- **Base de la laptop de Rosa limpia de tickets de prueba** (pedido de Rosa, 2026-10-28): se borraron los **8 tickets** de prueba (N.º 001, 002, 006, 007, 008, 009, 010 y 011, todos registrados desde la PC `rosita`), sus **13** registros de `ticket_historial` y las **11** filas de `ticket_reservas`, en una sola transacción. La secuencia de `tickets.id` volvió a empezar: **el próximo ticket es el 001**. No se tocaron el escalafón, los técnicos, las categorías ni las imágenes. Solo en esta PC; la oficina y la casa de Christopher tienen su propia base.
- **Pendientes de esta tanda:**
  - Probar en la app: dar de baja, guardar Excel y PDF, imprimir órdenes, tomar y solucionar desde la hoja (con tickets nuevos, porque la base quedó sin tickets).
  - Cargar las imágenes en cada PC: `node db/imagenes/cargar_imagenes.mjs`.
  - Preguntar a Rosa si el Excel y el PDF de Reportes también van solo con N.º, fecha y estado.
  - **Unir con `main`:** Christopher subió 4 commits (Modificación conectada con la 014, migraciones 015 a 020, menú en tres secciones, ingreso de técnicos y administrador). Toca las mismas pantallas (sobre todo Modificación): hay que unir con cuidado.

### 2026-10-28 - Reportes: la tabla solo con N.º, fecha y estado (PC de Rosa)
- **Pedido de Rosa:** en Reportes la tabla muestra **N.º, Fecha y Estado** (primero pidió categoría y luego la cambió por estado).
- `Reportes.tsx`: se quitaron Usuario, Reparto, Requerimiento, Categoría y Técnico de la tabla en pantalla. El estado va con su color. Tabla centrada, hasta 640 px. Siguen los filtros (fechas, estado, categoría, técnico), el resumen por estado y los botones.
- **El Excel y el PDF no cambiaron:** siguen con todas las columnas (N.º, Fecha, Usuario, Reparto, Requerimiento, Categoría, Técnico, Estado). ⏳ Preguntar a Rosa si también los quiere solo con N.º, fecha y estado.
- `typecheck` OK, lint 0 errores. Rama `rosita-consulta-numero`.

### 2026-10-28 - Atención: el técnico se escribe en "Técnico designado" (PC de Rosa)
- **Pedido de Rosa:** el nombre del técnico se pone **ahí mismo**, en la fila "Técnico designado" del bloque "Mantenimiento TIC DIRACE" (mandó la captura).
- `PanelTicket.tsx`: con el ticket PENDIENTE o EN PROCESO, esa fila tiene el `SelectorTecnico` (se elige o se escribe; si no existe, "+ Agregar"). Cerrado o archivado, solo se lee. Se quitó el campo repetido del bloque "Trabajo del técnico", que queda con Categoría, Falla, Trabajo realizado y quién se lleva el equipo.
- `SelectorTecnico.tsx`: acepta `style` (aquí, ancho completo).
- `typecheck` OK, lint 0 errores. Rama `rosita-consulta-numero`.
- **Ojo:** `origin/main` tiene 4 commits nuevos de Christopher (Modificación conectada con la 014, migraciones 015 a 020, menú en tres secciones, ingreso de técnicos y administrador). Esta rama todavía no los tiene y hay cambios sin commit en las mismas pantallas.

### 2026-10-27 - Atención: el técnico llena todo en la hoja, sin ventanas (PC de Rosa)
- **Pedido de Rosa:** al atender, quitar la ventana "Técnico que lo atiende"; entrar directo a la hoja de trabajo y llenar ahí el técnico y todo.
- `PanelTicket.tsx`:
  - Si el ticket está PENDIENTE o EN PROCESO, la hoja trae el bloque **"Trabajo del técnico"**: **Técnico designado** (solo si está PENDIENTE; `SelectorTecnico`), **Categoría**, **Falla encontrada**, **Trabajo realizado** (la solución) y **¿Quién se lleva el equipo?** (si el equipo está en TICs; empieza con el solicitante).
  - **Se quitaron las ventanas de "Tomar" y "Solucionar".** "Tomar" usa el técnico de la hoja (se activa al elegirlo). "Solucionar" se activa cuando todo lo obligatorio está lleno y pregunta antes "¿Solucionar el ticket N.º 007? … Ya no se puede cambiar." (es final).
  - Siguen en ventana, porque piden un motivo corto: "Poner en espera", "Equipo devuelto" y "Reabrir". Al abrirlas ya no se borra lo que se llenó en la hoja.
  - "Solución aplicada" ahora se llama **"Trabajo realizado"**, como en la hoja impresa. En la base sigue siendo `solucion`.
- `Atencion.tsx`: el panel se abre con `key` = N.º del ticket, para que la hoja empiece limpia al cambiar de ticket.
- **Después, Rosa pidió que el técnico esté siempre habilitado:** el campo "Técnico designado" sale también EN PROCESO (empieza con el que lo tomó) y se puede escribir otro nombre. Al solucionar se envía siempre el técnico de la hoja; `solucionar()` ya hacía `tecnico_id = coalesce($3, tecnico_id)`, así que no cambió la base.
- `typecheck` OK, lint 0 errores. **Falta probar** tomar y solucionar desde la hoja. Rama `rosita-consulta-numero`.

### 2026-10-27 - Atención: la lista solo con N.º, fecha, solicitante, reparto y estado (PC de Rosa)
- **Pedido de Rosa:** en Atención de incidencias la lista muestra **N.º, Fecha, Solicitante, Reparto y Estado**; al poner "Atender" se ve el problema y todo lo demás.
- `Atencion.tsx`: **las mismas columnas en todas las pestañas** (Todos, Pendientes, En proceso, En espera, Equipos por devolver). Se quitaron Cédula, Teléfono, Problema, Técnico, Motivo, Plazo y Archivado; todo eso lo muestra `PanelTicket` al atender.
  - En "Estado" se mantienen el semáforo del plazo ("Día 3 de 7") y "Devolver equipo", que antes también salían ahí o en la columna Plazo: el técnico los necesita ver sin abrir el ticket.
- `typecheck` OK, lint 0 errores. Rama `rosita-consulta-numero`.

### 2026-10-27 - Consulta: la lista solo con N.º, fecha y estado (PC de Rosa)
- **Pedido de Rosa:** en Consulta, igual que en Modificación, la lista muestra **solo N.º, Fecha y Estado**; todo lo demás se ve al abrir la orden.
- `Consulta.tsx`: se quitaron las columnas Problema, Equipo, Categoría y Técnico. Queda "Ver" para abrir la orden (`OrdenConsulta`), que muestra todo, incluida la etiqueta del equipo (Entregado, Devuelto, Por devolver, En TICs). Tabla centrada, hasta 640 px. La ventana de imprimir sigue mostrando el problema de cada ticket para elegir.
- `typecheck` OK, lint 0 errores. Rama `rosita-consulta-numero`.

### 2026-10-27 - Modificación: el requerimiento no va en la lista (PC de Rosa)
- **Pedido de Rosa:** en Modificación, el requerimiento **no se ve al buscar** el ticket, solo **al entrar** a la orden.
- `Modificacion.tsx`: se quitó la columna "Requerimiento" de la lista de la persona. En la orden sigue "Requerimiento / Reporte de falla".
- Luego Rosa pidió que la lista muestre **solo N.º, Fecha y Estado** (más el enlace "Modificar" para entrar): también se quitó "Técnico". Con tres columnas, la tabla va centrada y hasta 640 px de ancho. Se quitó `oGuion()`, que ya no se usaba.
- `typecheck` OK, lint 0 errores. Rama `rosita-consulta-numero`.

### 2026-10-27 - Icono de imprimir arriba en Consulta, con "¿Qué órdenes desea imprimir?" (PC de Rosa)
- **Pedido de Rosa:** el icono de imprimir va **arriba**, y al hacer clic **pregunta cuál imprimir**.
- `Consulta.tsx`:
  - Icono redondo de impresora en la cabecera de "Consulta de tickets", a la derecha (con la ayuda "Imprimir órdenes de trabajo"). Se activa cuando hay una persona con tickets en la lista.
  - Abre la ventana **"¿Qué órdenes de trabajo desea imprimir?"**: "Todas (N)" y la lista de los tickets de la tabla (N.º, fecha, estado y problema), todos marcados al abrir. El botón dice "Imprimir 1 orden" o "Imprimir N órdenes".
  - Se quitaron las casillas de la tabla y el botón "Imprimir todas las órdenes" de la fila de filtros. En la orden abierta sigue "Imprimir orden".
- `typecheck` OK, lint 0 errores. Rama `rosita-consulta-numero`.

### 2026-10-27 - Consulta y Modificación buscan solo por cédula (PC de Rosa)
- **Decisión de Rosa:** en Consulta y en Modificación la búsqueda es **solo por cédula**. Se quitó el selector "Por cédula / Por N.º de ticket" y el campo del número.
- `Consulta.tsx`: queda la cédula, los filtros de fecha y estado, la lista con casillas y la impresión de órdenes ("Imprimir orden" en la orden abierta con "Ver").
- `Modificacion.tsx`: queda la cédula y la lista con "Modificar"; al volver de la orden sigue la misma persona.
- **Bajas no cambió:** sigue por N.º o por cédula (Rosa no lo pidió). `ticketPorNumero()` y `consulta:numero` siguen porque los usa Bajas.
- `typecheck` OK, lint 0 errores. Rama `rosita-consulta-numero`.

### 2026-10-27 - Logos siempre en la orden y "Abrir" en vez de abrir solo (PC de Rosa)
- **Pedido de Rosa:** que la orden de trabajo lleve los escudos, y que al imprimir **no se abra sola** sino que dé la opción de abrirla.
- `main/logos.ts` (nuevo) → `logosOrden()`: escudo y logo de la FAE de la base; si esa PC todavía no los cargó, usa los de **respaldo dentro de la app** (`resources/escudo_ecuador.png` y `resources/logo_fae.png`, iguales a los de `db/imagenes/`). Así la orden **siempre** sale con los dos. Lo usan el PDF y la pantalla (IPC `orden:logos`, `window.api.logosOrden()`).
- `OrdenConsulta.tsx`: la orden en pantalla (Consulta y Bajas) tiene arriba el **mismo encabezado que la hoja**: escudo, "DIRECCIÓN DE LA ADMINISTRACIÓN CENTRAL FAE", "DEPARTAMENTO TIC - SOPORTE DIRACE", "ORDEN DE TRABAJO Nº 007 AÑO 2026" y logo de la FAE. Los logos se piden una sola vez.
- `Consulta.tsx`: al guardar las órdenes, aviso "Orden de trabajo guardada." con el enlace **"Abrir"** (10 segundos); ya no se abre sola.
- `typecheck` OK, lint 0 errores. Rama `rosita-consulta-numero`.

### 2026-10-27 - Las órdenes de trabajo se imprimen en Consulta, con los logos de Rosa (PC de Rosa)
- **Pedido de Rosa:** la impresión de la orden de trabajo **no va en Reportes sino en Consulta**: un botón para imprimir, o elegir los tickets a imprimir. Y usar **sus imágenes** del logo de la FAE y del escudo.
- `Consulta.tsx`:
  - Orden abierta (por N.º o con "Ver"): botón **"Imprimir orden"** junto a "Volver a la lista".
  - Por cédula: casillas para **marcar tickets** y botón **"Imprimir todas las órdenes (N)"** (las de la tabla, con los filtros de fecha y estado) o **"Imprimir órdenes marcadas (N)"**.
  - Sale un PDF con una orden por hoja; al guardarlo **se abre solo** para verlo e imprimirlo.
- `OrdenConsulta.tsx`: acepta `acciones` (botones junto al de volver).
- `Reportes.tsx`: **se quitó** todo lo de las órdenes (botón, casillas y columna "Orden"). Quedan los filtros, los atajos de fechas, el resumen, el Excel y el PDF de la lista. El IPC sigue llamándose `reportes:ordenes`.
- **Logos de Rosa** (venían en JPG; se pasaron a PNG porque la base solo acepta PNG o SVG):
  - `db/imagenes/escudo_ecuador.png` (407 x 491): reemplaza al de Wikimedia.
  - `db/imagenes/logo_fae.png` (528 x 580): **clave nueva `logo_fae`**, solo para la orden. El sello del menú (`sello_fae`) y el icono no cambian. Si `logo_fae` no está en la base, la orden usa el icono.
  - Probado fuera de la app: el encabezado queda con el escudo a la izquierda y el logo de la FAE a la derecha; 20 órdenes pesan 905 KB.
- ⏳ **En cada PC:** `node db/imagenes/cargar_imagenes.mjs` para cargar `escudo_ecuador` y `logo_fae`.
- `typecheck` OK, lint 0 errores. Rama `rosita-consulta-numero`.

### 2026-10-27 - Imprimir varias órdenes a la vez y escudo del Ecuador (PC de Rosa)
- **Pedido de Rosa:** las órdenes se deben poder imprimir todas o las que se quiera (las de un mes, las de un año…), con el sello de la FAE bien puesto y el **escudo del Ecuador** al otro lado.
- `Reportes.tsx`:
  - El rango de fechas tiene atajos: **Este mes, Mes anterior, Este año, Año anterior y Todos**.
  - Casillas para **marcar tickets**. Botón **"Imprimir todas las órdenes (N)"** (las de la tabla, con los filtros) o, si hay marcados, **"Imprimir órdenes marcadas (N)"**. Sale **un solo PDF, una orden por hoja**. El botón "Orden" de cada fila sigue para una sola.
- `main/ordenTrabajo.ts` (nuevo): el HTML de la hoja, separado de la base para poder probarlo. `htmlOrdenes()` arma todas las órdenes, una por hoja (`break-after: page`).
  - Logos del mismo tamaño (78 px, `object-fit: contain`): el sello ya no se deforma. Escudo a la izquierda, sello de la FAE a la derecha, como la hoja.
- `main/reportes.ts` → `ordenesPdf()` (reemplaza a `ordenPdf()`); nombre propuesto "Orden de trabajo 007" u "Ordenes de trabajo 001 a 045".
- Base: `ticketsPorNumeros()` (`consulta.ts`) y `historialDeVarios()` (`atencion.ts`): dos consultas para todas las órdenes, no dos por ticket. IPC `reportes:ordenes` (reemplaza a `reportes:orden`), con tope `MAX_ORDENES` = 1000 por PDF.
- **Escudo del Ecuador:** `db/imagenes/escudo_ecuador.png` (300 x 360), hecho del SVG de Wikimedia Commons (dominio público, "Coat of arms of Ecuador"). Clave nueva `escudo_ecuador` en `CLAVES_IMAGEN` y en `cargar_imagenes.mjs`. No hace falta migración: la tabla `imagenes` acepta claves nuevas.
- **Arreglos del mismo día (Rosa mandó los errores):**
  - "ERR_INVALID_URL" al imprimir órdenes: la hoja iba en una dirección `data:`, que no admite más de 2 MB, y cada orden repetía el escudo y el sello. Ahora `guardarPdf()` escribe el HTML en un archivo temporal (se borra al terminar) y cada logo va **una sola vez** en el estilo (`.escudo`, `.sello`).
  - Los logos de la orden van en **PNG**: escudo `escudo_ecuador` y sello `icono_app` (el mismo sello de la FAE en 256 x 256). Con los SVG cada hoja repetía el dibujo: 50 órdenes pesaban 11,6 MB; en PNG, 606 KB.
  - Al terminar, el PDF de las órdenes **se abre solo** para verlas e imprimirlas.
  - "Cannot find module 'exceljs'" no era de la app: era una ventana de una prueba de Claude que quedó abierta.
  - ⏳ **En cada PC hay que cargarlo:** `node db/imagenes/cargar_imagenes.mjs`. Hasta entonces, el lugar del escudo sale en blanco.
- Probado fuera de la app con datos inventados: 50 órdenes salen en un PDF de 50 hojas, con el encabezado, los bloques y las firmas igual que la hoja. `typecheck` OK, lint 0 errores. Rama `rosita-consulta-numero`.

### 2026-10-27 - Reporte de cada ticket con la hoja "Orden de trabajo" (PC de Rosa)
- **Pedido de Rosa:** en Reportes también va el **reporte de cada ticket**, y debe salir igual que la hoja impresa "Orden de trabajo" de TIC DIRACE (Rosa mandó la foto de la hoja).
- `Reportes.tsx`: cada fila tiene **"Orden"** (impresora). Pregunta dónde guardar ("Orden de trabajo 007.pdf") y da el enlace "Abrir" para imprimirla.
- `main/reportes.ts` → `ordenPdf()` (A4 vertical), con el orden de la hoja:
  - Encabezado: escudo a la izquierda, "DIRECCIÓN DE LA ADMINISTRACIÓN CENTRAL FAE", "DEPARTAMENTO TIC - SOPORTE DIRACE", "ORDEN DE TRABAJO Nº 007 AÑO 2026" y el sello de la FAE a la derecha (de la base).
  - "Identificación usuario solicitante": dirección/dpto./fono (reparto y teléfono), usuario, fecha, hora, requerimiento y el cuadro "Firma usuario" en blanco.
  - "Mantenimiento TIC DIRACE": técnico designado, fechas de inicio y culminación (del historial), "Trabajo realizado" (la solución) y "Observaciones / recomendaciones" (motivo de baja, de espera o de devolución, si hay; si no, líneas en blanco).
  - "Validación del trabajo terminado": técnico (con su nombre), supervisor y jefe Dpto. TIC, para firmar.
  - La hoja dice "ADMINISTRACCIÓN"; en el PDF quedó "ADMINISTRACIÓN".
  - El PDF de la lista y la orden comparten `guardarPdf()` (ventana oculta sin JavaScript).
- IPC `reportes:orden` (busca el ticket y su historial en el proceso principal) y `window.api.ordenPdf()`.
- ⏳ **Falta la imagen del escudo del Ecuador**: por ahora ese lugar sale en blanco. Cuando Rosa la consiga, se agrega (en la base, como el sello: migración nueva para la clave, o en `resources/`).
- `typecheck` OK, lint 0 errores. **Falta probar** que la hoja se vea igual a la impresa. Rama `rosita-consulta-numero`.

### 2026-10-27 - Pantalla Reportes con Excel y PDF (PC de Rosa)
- **Pedido de Rosa:** hacer Reportes. Como no había diseño, se hizo lo del cronograma (Excel con ExcelJS y PDF imprimible) con filtros; se ajusta cuando Rosa lo revise.
- `pages/admin/Reportes.tsx`:
  - Filtros: **fecha de registro** (rango; al abrir, el mes actual), **estado**, **categoría** y **técnico**. Categoría y técnico ofrecen los que tienen los tickets del rango, más "(sin asignar)". "Quitar filtros".
  - Resumen: total y cuántos hay de cada estado, con sus colores.
  - Tabla: N.º, Fecha, Usuario, Reparto, Requerimiento, Categoría, Técnico y Estado. Se actualiza sola si otra PC cambia un ticket.
  - **"Exportar a Excel"** y **"Exportar a PDF"** guardan **lo que se ve** (con los filtros). Preguntan dónde guardar ("Reporte HelpDesk AAAA-MM-DD") y luego dan un enlace "Abrir".
- Proceso principal (Christopher, **revisar**):
  - `datos/consulta.ts` → `ticketsEntreFechas()` con el mismo `SELECCION` (solo lee).
  - `main/reportes.ts`: el Excel tiene las hojas **Tickets** (título, filtros, total y fila de títulos fija) y **Resumen** (por estado). El PDF se arma en una ventana oculta sin JavaScript y se guarda con `printToPDF`: A4 horizontal, con el sello de la FAE de la base (si está) y "Página X de Y".
  - IPC nuevo `ipc/reportes.ts`: `reportes:tickets`, `reportes:excel`, `reportes:pdf` y `reportes:abrir` (solo abre `.xlsx` o `.pdf`). Tipo `DatosReporte` en `shared/tipos.ts`.
- `typecheck` OK, lint 0 errores. **Falta probar** guardar el Excel y el PDF en la app. Rama `rosita-consulta-numero`.

### 2026-10-27 - Pantalla Bajas: los tickets eliminados (PC de Rosa)
- **Decisión de Rosa:** en Bajas van los **tickets eliminados**. Dar de baja = pasar a ANULADO con motivo; nunca se borra de la base. Cambia lo que se había anotado del pedido del ingeniero (imprimir equipos dañados sin solución), que queda por hablar con él y Christopher.
- **Sin migración nueva:** la base ya tenía ANULADO, el motivo obligatorio (`baja_con_motivo`) y las transiciones PENDIENTE o EN PROCESO → ANULADO (001). El historial anota el motivo.
- Base (Christopher, **revisar**): `datos/atencion.ts` → `anular()` (con `cambiar()`, avisa si otra PC ya lo cambió); `datos/consulta.ts` → `ticketsAnulados()` con el mismo `SELECCION`. IPC nuevo `ipc/bajas.ts` (`bajas:anular`, que valida el número y el motivo, y `bajas:listar`), registrado en `main/index.ts`. `window.api.anularTicket()` y `ticketsAnulados()`.
- `pages/admin/Bajas.tsx`:
  - Arriba, "Baja de tickets" con el selector **"Por N.º de ticket" / "Por cédula"**, igual que Modificación.
  - El ticket se ve con `OrdenConsulta` (solo lectura) y debajo **"Motivo de la baja"** y **"Dar de baja"** (rojo), con confirmación "¿Dar de baja el ticket N.º 007? … No se puede deshacer.". Después se muestra ya como ANULADO.
  - Si el ticket no está PENDIENTE o EN PROCESO, en vez del formulario sale por qué no se puede; si ya está ANULADO, "Este ticket ya está dado de baja.".
  - Abajo, **"Tickets dados de baja"**: N.º, Fecha, Usuario, Requerimiento y Motivo, con "Ver". Se actualiza sola si otra PC cambia un ticket.
- `OrdenConsulta.tsx`: acepta `textoVolver` (en Bajas, "Buscar otro ticket") y contenido debajo de la orden. Consulta no cambia.
- `typecheck` OK, lint 0 errores. No se probó dar de baja en la base para no anular un ticket real. Rama `rosita-consulta-numero`.

### 2026-10-27 - Modificación también corrige el técnico (PC de Rosa)
- **Pedido de Rosa:** en Modificación se ingresa el **técnico designado**, además del "Trabajo realizado".
- `Modificacion.tsx`: "Técnico designado" ya no es solo un dato, es un campo con el mismo `SelectorTecnico` de Atención (se busca escribiendo y, si no existe, se agrega). Empieza con el técnico que ya tiene el ticket. Va arriba del "Trabajo realizado".
- `SelectorTecnico.tsx`: `value` y `onChange` ahora son opcionales para usarlo dentro de un `Form.Item`. Atención no cambia.
- Sigue sin guardar: el IPC de Modificación debe guardar también el técnico.
- `typecheck` OK, lint 0 errores. Rama `rosita-consulta-numero`.

### 2026-10-23 - Modificación busca tickets reales, por N.º o por cédula (PC de Rosa)
- **Pedido de Rosa:** en Modificación también se busca **por N.º de ticket o por cédula**, como en Consulta. Cambia la decisión del 22-oct (allí se había quitado la cédula de Modificación).
- `pages/admin/Modificacion.tsx`:
  - **Ya no usa los 4 ejemplos inventados:** busca tickets reales con las mismas funciones de Consulta (`ticketPorNumero()` y `ticketsDePersona()`). Con ejemplos no se podía buscar por cédula, porque `CampoCedula` revisa el escalafón real.
  - Arriba, centrado, el selector **"Por N.º de ticket" / "Por cédula"** (por número primero, como estaba).
  - Por N.º: se va directo a la orden. Si no existe, "No existe la orden de trabajo N.º 009.".
  - Por cédula: `CampoCedula` y la tabla de los tickets de esa persona (N.º, Fecha, Requerimiento, Estado, Técnico) con el enlace **"Modificar"**. Se actualiza sola si otra PC cambia un ticket.
  - La orden es la misma de Rosa (los mismos bloques y "Buscar otra orden"), ahora con los datos reales: el reparto en "Dirección / Dpto." y las fechas de inicio y culminación sacadas del historial. "Trabajo realizado" empieza con la solución que anotó el técnico.
  - Al volver de la orden, la búsqueda por cédula sigue con la misma persona (la búsqueda solo se oculta).
- **Sigue pendiente guardar:** "Guardar cambios" todavía no guarda (tampoco antes). Falta el IPC y decidir con Christopher en qué columna va el "Trabajo realizado" y cómo se corrige un ticket SOLUCIONADO, que la base no deja cambiar (es final).
- `typecheck` OK, lint 0 errores. Rama `rosita-consulta-numero`.

### 2026-10-23 - Consulta también por N.º de ticket (PC de Rosa)
- **Pedido de Rosa:** en Consulta se puede buscar **por cédula o por N.º de ticket**.
- Rama nueva `rosita-consulta-numero`, desde `main` ya con la revisión de Christopher.
- Pantalla `Consulta.tsx`: arriba, centrado, un selector **"Por cédula" / "Por N.º de ticket"**.
  - Por cédula: igual que antes (los tickets de la persona, con filtros de fecha y estado).
  - Por N.º de ticket: se escribe el número y Buscar (también con Enter). `7` o `007` abren la orden 007 en solo lectura (`OrdenConsulta`). Si no existe, aviso "No existe el ticket N.º 009.".
  - Cada modo guarda lo que se escribió al cambiar al otro y al volver de la orden.
- Base (de Christopher, **revisar**): `datos/consulta.ts` comparte el mismo `SELECT` (`SELECCION` + `aTicket()`) entre `ticketsDePersona()` y la nueva `ticketPorNumero()`. IPC `consulta:numero`, que valida que sea un entero positivo. `window.api.ticketPorNumero()`.
- Probado en la base de la laptop: el ticket 1 se encuentra y el 999 no. `typecheck` OK, lint 0 errores.

### 2026-10-23 - Rama `rosita-consulta` revisada y unida a `main` (PC de la oficina)
- Christopher pidió revisar lo que subió Rosa y dejarlo en `main`. Rama `rosita-consulta`, 3 commits sobre el último `main`: Consulta por cédula (solo lectura), categorías Red, Soporte y Mantenimiento (012) y entrega del equipo al solucionar (013).
- **Revisión:**
  - 012: desactiva las 6 categorías viejas sin borrarlas y agrega las 3 nuevas. Bien.
  - 013: hecha encima de las funciones de la 011 (no pierde el Reabrir nuevo). Al solucionar con el equipo en TICs exige quién se lo lleva; SOLUCIONADO sigue siendo final. Bien.
  - Código (`consulta.ts` solo con `SELECT`, IPC que valida la cédula, `PanelTicket` con "¿Quién se lleva el equipo?"): coherente con lo nuestro.
- Unión: el código se unió solo (también con los cambios de esta mañana: historial quitado de Atención y listas del más nuevo al más antiguo). Solo chocó la bitácora: se dejaron las dos partes.
- Verificado con todo unido: `typecheck` OK, lint 0 errores, `npm test` 10 de 10, `npm run test:db` **45 de 45**.
- Commit de unión `be33f5b`, subido a `main`.
- **Oficina:** respaldo `HelpDesk_2026-10-23_1150.backup` y aplicadas la **012** y la **013**. La base queda con 001 a 008 y 010 a 013 (la 009 no). Sin la 013, Solucionar y Consulta fallaban (usan `equipo_retirado_por`).
- Personas externas: **migración 014**.
- ✅ **Christopher confirmó las decisiones de Rosa:** solo 3 categorías (Red, Soporte, Mantenimiento) y Consulta solo para consultar (reactivar irá en Modificación).

### 2026-10-23 - Un solo marco en las pantallas (PC de la oficina)
- **Pedido de Christopher:** había demasiados "marcos" uno dentro de otro (fondo gris, recuadro blanco, `Card` con borde y tabla) y se perdía mucho espacio.
- `main.css`: `.contenido` ya no tiene fondo blanco, relleno ni bordes redondeados; solo 16 px de margen (antes 24 px de margen más 24 px de relleno). La `Card` de cada pantalla queda directo sobre el fondo gris. Se ganan unos 80 px a lo ancho y a lo alto, en todas las pantallas a la vez (también las de Rosa, sin tocar sus archivos).
- Anotado en la "Guía de estilo": un solo marco por pantalla.
- La tabla de Atención sigue necesitando unos 1.100 px; en pantallas angostas aparece la barra horizontal (respaldo de la guía de estilo).

### 2026-10-23 - Tickets de prueba borrados y numeración reiniciada (PC de la oficina)
- **Pedido de Christopher:** borrar todos los tickets de prueba.
- Antes, respaldo: `D:\Respaldos_HelpDesk\HelpDesk_2026-10-23_1129.backup` (por si hiciera falta recuperarlos).
- Como postgres, en una sola transacción: se borraron 12 tickets (002, 005, 007 a 012 y 014 a 017), 25 movimientos del historial y 16 reservas de número, y se reinició la numeración (`ALTER TABLE tickets ALTER COLUMN id RESTART WITH 1`).
- Segundos después se registró desde la app el ticket **001** ("gg", con equipo "gg", EN PROCESO). Parece otra prueba: si es así, hay que borrarlo igual antes del uso real.
- Siguen pendientes antes del uso real: borrar los tickets de prueba que se hagan desde ahora y el técnico "TÉCNICO DE PRUEBA".

### 2026-10-23 - Rama `rosita-consulta` unida con lo de Christopher y subida a GitHub (PC de Rosa)
- Al subir, `main` tenía 4 commits nuevos de Christopher, entre ellos **su migración 011** (`011_reabrir_con_equipo.sql`), que también redefine `tickets_antes` y `tickets_despues`.
- Para no pisarla, las de Rosa cambiaron de número: categorías **011 → 012** y entrega al solucionar **012 → 013**. La 013 se rehízo **encima de las funciones de su 011** (solo agrega lo de la entrega). Los externos pasan a la **014**.
- Se unió `origin/main` en la rama. Choques resueltos:
  - `datos/atencion.ts`: se respetó que Christopher quitó `recibirEquipo()`.
  - `PanelTicket.tsx`: él quitó la variable `sinEquipo`; se volvió a declarar para la ventana Solucionar.
  - `migraciones.test.ts` y la bitácora: se dejaron las dos partes.
- Base de la laptop: se renombraron en `migraciones` las versiones 011 y 012 de Rosa a 012 y 013, se aplicó la 011 de Christopher y se recargaron las funciones de la 013. Quedan 001 a 008 y 010 a 013.
- `typecheck` OK, lint 0 errores, `npm test` 10 de 10, `npx vitest run db` sin las 3 que necesitan `helpdesk_app`: **42 de 42**.
- Se subió **solo la rama `rosita-consulta`** (no `main`). **Christopher: revisarla y unirla.**

### 2026-10-23 - Al solucionar se entrega el equipo y se anota quién se lo lleva (PC de Rosa)
- **Pedido de Rosa:** cuando se soluciona un ticket con el equipo en TICs, en ese momento se entrega el equipo y se anota **quién se lo lleva**. Antes, al solucionar no se registraba nada del equipo (solo se "devolvía" el de los archivados).
- Se pensó primero una pestaña "Equipos por entregar" en Atención para entregarlo otro día; **Rosa prefirió que vaya en Solucionar**. Así SOLUCIONADO sigue siendo final del todo.
- Migración `db/migraciones/013_entrega_equipo_solucionado.sql` (era la 012; pasó a 013 porque Christopher usó la 011, y sus funciones se rehicieron encima de las de su 011, para no perder el Reabrir nuevo):
  - Columna nueva `tickets.equipo_retirado_por`. La fecha de entrega va en `equipo_devuelto_en` (la misma de la devolución de la 008), y la pone la base.
  - `devolucion_de_equipo_recibido` ahora acepta ARCHIVADO o SOLUCIONADO. El motivo (008) sigue obligatorio solo en ARCHIVADO; en SOLUCIONADO, la restricción nueva `retirado_por_obligatorio`.
  - `tickets_antes`: al pasar a SOLUCIONADO con el equipo en TICs exige quién se lo lleva ("Anote quién se lleva el equipo.") y lo guarda en mayúsculas. Sin equipo se soluciona igual que antes.
  - `tickets_despues`: la nota del historial queda "<solución> · Equipo entregado a <quién>".
  - Los tickets solucionados antes de la 013 no cambian. Requiere la 011; no depende de la 009 ni de la 012.
- App:
  - `DatosSolucion.retiradoPor`, `solucionar()` lo guarda y el IPC lo limpia.
  - Atención, ventana **Solucionar**: si el equipo está en TICs, campo obligatorio **"¿Quién se lleva el equipo?"**, que empieza con el grado y nombre del solicitante (si lo retira otra persona, se cambia). El mensaje queda "Ticket N.º 005 solucionado y equipo entregado".
  - Consulta: etiqueta **"Entregado"** (verde) y, en la orden, "Entregado" con la fecha y "Se lo llevó". Los archivados siguen con "Devuelto" y su motivo. `TicketConsulta.equipoRetiradoPor`.
- Pruebas nuevas en `migraciones.test.ts` (3): exige quién se lo lleva y lo anota en mayúsculas y en el historial; sin equipo se soluciona sin entrega; después de solucionar ya no se cambia. `npx vitest run db` sin las 3 que necesitan `helpdesk_app` (no existe en la laptop): **40 de 40**.
- **Aplicada en la laptop de Rosa.** Falta en la oficina y en casa. Las personas externas pasan a ser la **migración 014**.
- **Christopher: revisar** la 013 y los cambios en `datos/atencion.ts`, `ipc/atencion.ts` y `PanelTicket.tsx`.

### 2026-10-23 - Modificación sin el título "Lo que se puede corregir" (PC de Rosa)
- **Pedido de Rosa:** en `pages/admin/Modificacion.tsx` se quitó el separador "Lo que se puede corregir". El campo "Trabajo realizado" queda debajo de "Mantenimiento TIC DIRACE", con un espacio arriba. `Divider` ya no se usa en esa pantalla.
- `typecheck` OK, lint 0 errores.

### 2026-10-23 - Categorías: Red, Soporte y Mantenimiento (PC de Rosa)
- **Decisión de Rosa:** las categorías del problema son solo 3: **Red**, **Soporte** y **Mantenimiento**.
- Migración `db/migraciones/012_categorias_red_soporte_mantenimiento.sql` (era la 011; pasó a 012 porque Christopher usó la 011): desactiva las 6 de la 001 (no se borran, por si hay tickets que ya las usan, como los de prueba de la oficina) y agrega las 3 nuevas. Al solucionar en Atención solo salen las activas (`listarCategorias()` ya filtraba por `activa`).
- No depende de la 009 ni de la 010.
- Prueba nueva en `migraciones.test.ts`: solo las 3 quedan activas y las viejas siguen existiendo. `npx vitest run db -t "012|aplica todas"`: 2 de 2.
- **Aplicada en la laptop de Rosa** (ids 7, 8 y 9). Falta en la oficina y en casa.
- Las personas externas pasan a ser la **migración 014**.
- **Christopher: revisarla** (es de `db/`).

### 2026-10-23 - Consulta por cédula, solo para consultar (PC de Rosa)
- **Decisiones de Rosa:**
  - Consulta es **solo para consultar**. Se ve la lista y se abre la orden para leerla, sin botones que cambien el ticket (ni reabrir ni modificar). Por eso las ideas "Modificar en cada fila" y "reabrir archivados sin equipo desde Consulta" ya no van aquí.
  - **Se busca por cédula**: salen los tickets de esa persona, y se filtran por **rango de fechas** y **estado**. Sin N.º de orden (eso es de Modificación) ni categoría. Una primera versión con 6 filtros se descartó.
- **A pedido de Rosa se hizo también la parte de la base** (`src/main`, `src/preload`, `src/shared`), que es de Christopher. **Christopher: revisarla.**
  - `datos/consulta.ts`: `ticketsDePersona(cedula)`, un solo `SELECT` (sin `UPDATE`) con la cédula como parámetro. Trae todos los tickets de la persona, de cualquier estado, del más nuevo al más antiguo.
  - `ipc/consulta.ts`: IPC `consulta:persona`, que vuelve a validar la cédula con `validarCedula()`.
  - Tipo `TicketConsulta` en `shared/tipos.ts` (todo lo de la orden: categoría, falla, solución, motivos, equipo). `window.api.ticketsDePersona()`.
- Pantalla `pages/admin/Consulta.tsx` (guía de estilo):
  - Arriba, **centrado**, el mismo `CampoCedula` de Altas. Sin cédula no se muestra nada más (Rosa pidió quitar el aviso "Escriba la cédula…"). Al encontrar a la persona muestra su grado, nombres, reparto y cuántos tickets tiene.
  - Filtros de fecha de registro (día completo) y estado, con "Quitar filtros". Se aplican en la pantalla, al instante, sobre los tickets de la persona.
  - Tabla: N.º, Fecha, Problema, Estado, **Equipo**, Categoría, Técnico y el enlace **"Ver"**.
  - **Equipo** (pedido de Rosa): si el equipo que dejaron se devolvió o no, con `estadoEquipo()` de `utils/formato.ts`. "Entregado" (verde, solucionado, migración 013), "Devuelto" (verde, archivado), "Por devolver" (rojo, archivado y sin entregar) o "En TICs" (azul, ticket abierto). Guion si no dejaron equipo. La misma etiqueta va a la derecha del bloque "Equipo" en la orden. La devolución se sigue haciendo solo en Atención ("Equipo devuelto").
  - Se actualiza sola cuando otra PC cambia un ticket. Al volver de la orden sigue la misma cédula con sus filtros (la lista solo se oculta).
- `components/OrdenConsulta.tsx`: la orden en **solo lectura**, que reemplaza a la lista con "Volver a la lista". Bloques "Identificación del usuario solicitante", "Equipo" (si lo hay: modelo, quién lo dejó, recepción, devolución y motivo) y "Mantenimiento TIC DIRACE" (técnico, fechas de inicio y culminación sacadas del historial, categoría, falla, solución, espera, archivado, anulación). **Sin el historial** (pedido de Rosa): solo se lee para sacar las fechas de inicio y culminación.
- `typecheck` OK, lint 0 errores. Rama `rosita-consulta`.

### 2026-10-23 - Laptop al día con lo de Christopher y migraciones 005 a 010 (PC de Rosa)
- `git pull`: llegaron 3 commits de Christopher (migraciones 006 a 010, campana de avisos, sello de la FAE y Altas con quién deja el equipo). Sin cambios en las dependencias.
- Base `HelpDesk` (PostgreSQL 17): tenía 001 a 004. Se aplicaron como `postgres`, sin errores, `005`, `006`, `007`, `008` y `010`. La `009` no se aplicó, por decisión de Christopher (la está revisando).
- `node db/imagenes/cargar_imagenes.mjs`: `sello_fae` e `icono_app` cargados.
- `helpdesk_app` sigue sin existir en esta PC, así que no se corrió `usuario_app.sql` ni hizo falta el `GRANT` a mano. La app se conecta como `postgres` (`config.json`).
- `typecheck` OK, lint 0 errores (solo avisos de fin de línea de Windows).

### 2026-10-23 - Atención sin "Recibir equipo" y Reabrir coherente (PC de la oficina)
- **Pedido de Christopher:** Atención debe reflejar la lógica de Altas. Si el equipo ya se recibe al generar el ticket, Atención no debe volver a pedir "Recibir equipo".
- **Decisión (la recomendada):** el equipo se recibe **solo en Altas**. Se quitó "Recibir equipo" de Atención. Si la persona trae el equipo después de un ticket registrado sin equipo, se registra un ticket nuevo en Altas.
- **Errores de lógica encontrados y corregidos:**
  1. Al **reabrir** un archivado cuyo equipo **seguía en TICs**, la base borraba la fecha de recepción: el ticket quedaba sin plazo para siempre, y como ya no hay "Recibir equipo", no había forma de arreglarlo.
  2. Un ticket archivado estando **PENDIENTE** no tiene técnico, y la base exige técnico en EN PROCESO: **Reabrir fallaba**.
- Migración `db/migraciones/011_reabrir_con_equipo.sql` (`tickets_antes` y `tickets_despues` nuevos):
  - Reabrir con el equipo todavía en TICs: el plazo empieza de nuevo desde ahora, sin pedir nada. Historial: "Reabierto: el equipo seguía en TICs, el plazo empieza de nuevo".
  - Reabrir con el equipo ya devuelto: la persona tiene que traerlo de nuevo; exige quién lo trae y el modelo (como Altas), borra la devolución y su motivo y empieza el plazo. Historial: "Reabierto: X trajo de nuevo el equipo…". Atención no muestra los ya devueltos, así que este caso servirá para "reactivar" en Modificación (pedido del ingeniero).
  - No depende de la 009. **Aplicada en la oficina.**
- App:
  - `PanelTicket.tsx`: sin "Recibir equipo". "Reabrir" abre una ventana que explica que el plazo empieza de nuevo y, si el ticket no tiene técnico, pide elegir uno.
  - La orden de trabajo muestra **Modelo del equipo** y **Dejó el equipo** (de Altas), o "No se dejó el equipo en TICs (sin plazo)".
  - También muestra la **Cédula** del solicitante, debajo del nombre (pedido de Christopher). La cédula sale además en la lista de Atención (columna nueva) y en Altas: en el resumen del paso 2 y en la confirmación final.
  - Lista de Atención: la columna **Fecha** muestra solo la fecha en que se registró el ticket, sin la hora (`soloFecha` en `utils/formato.ts`). La hora sigue en la orden de trabajo.
  - **El historial ya no se muestra en la orden de trabajo de Atención** (a Christopher le parece innecesario ahí). La base lo sigue guardando (no se puede borrar), la "Fecha de inicio" sale de él y se mostrará en **Consulta**.
  - **Listas del más nuevo al más antiguo, siempre:** la lista de Atención (todas las pestañas) y la campana de avisos (`ORDER BY … DESC` en `datos/atencion.ts`).
  - Se quitaron `recibirEquipo` (datos, IPC `atencion:recibir` y preload). `reabrirTicket(id, tecnicoId)`.
- Pruebas: `npm run test:db` **41 de 41**. Nuevas: reabrir con el equipo en TICs empieza el plazo, archivado sin técnico pide técnico, y reabrir un devuelto exige los datos del equipo. La prueba de la 005 ahora acepta que `archivar_vencidos()` archive también tickets de pruebas anteriores (es lo correcto: tienen el equipo en TICs).
- `typecheck` OK, lint 0 errores, `npm test` 10 de 10.
- Las personas externas pasan a ser la **migración 012**.

### 2026-10-23 - Bloqueos contra errores humanos, una sola ventana, aviso sin conexión y respaldo diario (PC de la oficina)
- **Pedido de Christopher:** que el usuario no pueda abrir el código con Ctrl+Shift+I ni otras teclas, que no aparezca el menú, y evitar errores humanos que hagan fallar el programa. Se armó la lista "Fallos humanos y de entorno" (arriba) y se hicieron las 3 recomendadas.
- **Bloqueos** (`src/main/bloqueos.ts`), **solo en el programa instalado**. Con `npm run dev` todo queda libre para programar.
  - Sin herramientas de desarrollador (`devTools: false`), sin menú (`Menu.setApplicationMenu(null)`).
  - Teclas bloqueadas: F12, Ctrl+Shift+I/J/C, F5, Ctrl+R, Ctrl+W, zoom (Ctrl +, -, 0 y rueda), Ctrl+U, Ctrl+P, Ctrl+F.
  - En todas las versiones: arrastrar un archivo no cambia la pantalla, y si la pantalla falla por dentro se vuelve a abrir sola.
  - Para probar el bloqueo sin instalar: `$env:HELPDESK_BLOQUEO = '1'; npm run dev` (en PowerShell).
- **Una sola ventana por PC** (`index.ts`, `requestSingleInstanceLock`): si se abre otra vez, la segunda se cierra y la que estaba se trae al frente. Probado: la segunda copia se cerró sola.
- **Aviso sin conexión:**
  - `conexion.ts` revisa el servidor cada 10 segundos (`SELECT 1`). Si no responde, la pantalla muestra una franja roja "Sin conexión con el servidor: revise el cable de red o que la PC servidor esté encendida". Al volver, avisa "Se restableció la conexión" y actualiza las listas y la campana.
  - `db.ts`: espera máxima de 5 segundos al conectar y `pool.on('error')`, para que una caída del servidor no cierre la app.
  - Falta probarlo apagando el servicio de PostgreSQL (necesita permisos de administrador) o desde una laptop cliente desconectando la red.
- **Respaldo diario** (`db/respaldos/`):
  - `respaldo.ps1`: `pg_dump` comprimido a `D:\Respaldos_HelpDesk\HelpDesk_AAAA-MM-DD_HHMM.backup`, anota en `respaldos.log` y borra los de más de 30 días. Lee la conexión de `config.json`. Sin tildes, porque el PowerShell de Windows las lee mal.
  - `programar_respaldo.ps1`: crea la tarea de Windows **"HelpDesk - Respaldo diario"**, todos los días a las **13:30**; si la PC está apagada a esa hora, corre al encenderse.
  - En la oficina: primer respaldo hecho (0,39 MB, con todas las tablas, incluidos el escalafón y los tickets) y la tarea programada.
  - Restaurar: `pg_restore -U postgres -d HelpDesk --clean --if-exists "D:\Respaldos_HelpDesk\HelpDesk_....backup"`.
  - Los respaldos tienen datos personales: están fuera del proyecto y `*.backup` está en `.gitignore`.
  - ⏳ Copiarlos de vez en cuando a una USB u otra PC.
- `typecheck` OK, lint 0 errores, `npm test` 10 de 10.

### 2026-10-23 - Altas pide quién deja el equipo y el modelo (PC de la oficina)
- **Aclaración:** el 22-oct trabajó **Rosa** en la PC de la oficina (Christopher no vino). Lo de "corregir grado, reparto y teléfono" y la migración 009 son de ella; Christopher los está revisando.
- **Pedido de Christopher:** al marcar "La persona deja el equipo en TICs", que se despliegue **ahí mismo** (sin ventana emergente) un recuadro que pregunte **quién deja el equipo** y el **modelo del equipo**.
- Pantalla (`NuevoTicket.tsx`, paso 2):
  - El recuadro aparece debajo de la casilla. "¿Quién deja el equipo?" empieza con el grado y nombre del solicitante (casi siempre es él); si lo trae otra persona, se cambia. "Modelo del equipo", por ejemplo "HP ProDesk 400 G6".
  - Los dos son obligatorios: sin ellos, "Registrar ticket" queda desactivado. Salen también en la confirmación final.
- Migración `db/migraciones/010_quien_deja_equipo.sql`:
  - Columna nueva `tickets.equipo_entregado_por`. El modelo va en `equipo_marca_modelo`, que ya existía desde la 001.
  - `registrar_ticket()` con 2 parámetros más (8 en total). Si la persona deja el equipo, exige los dos datos; quién lo deja se guarda en mayúsculas. Sin equipo, no guarda esos datos.
  - **No depende de la 009** (se puede aplicar sin ella).
  - `usuario_app.sql`: permiso sobre la firma nueva.
- App: `registrarTicket(…, equipo)`, donde `equipo` es `{ entregadoPor, modelo }` o `null`. Tipo `DatosEquipo` en `shared/tipos.ts`. El proceso principal vuelve a validar los dos datos.
- Pruebas: `npm run test:db` **39 de 39** (3 nuevas de la 010; las de la 006 ahora mandan quién deja el equipo y el modelo).
- ⚠️ **Mientras la 010 no esté aplicada, Altas no puede registrar ningún ticket** (la app llama a la función nueva). Hay que aplicarla antes de usar Altas.
- **Aplicada en la oficina SOLO la 010** (la 009 de Rosa sigue sin aplicar, por decisión de Christopher). La base queda con 001 a 008 y 010.
  - `usuario_app.sql` no se corrió, porque ya nombra `actualizar_personal()` de la 009 y fallaría. El permiso de `helpdesk_app` sobre el `registrar_ticket()` nuevo se dio a mano con un `GRANT EXECUTE`.
  - En casa y en la laptop de Rosa: aplicar la 010 igual. Si no tienen la 009, dar el mismo `GRANT` a mano en vez de correr `usuario_app.sql`.
- **Subido a GitHub** (`main` al día con `origin/main`):
  - `e8fc0d3` y `fa3c07f` (los del 22-oct, que estaban sin push).
  - `d308c54` "Altas corrige grado reparto y telefono y pide quien deja el equipo y su modelo con las migraciones 009 y 010": a nombre de Christopher con **Rosa como coautora** (línea `Co-authored-by` con su correo noreply). Decisión de Christopher, porque los archivos tenían mezclado el trabajo de los dos. En GitHub sale "Christopher-Armas and RositaQuito".
- Se actualizaron los pasos de "Para la próxima vez en la PC de casa" y el pendiente de la PC de Rosa: migraciones hasta la 010 sin la 009, y 2 `GRANT` a mano en vez de `usuario_app.sql`.
- Las personas externas pasan a ser la **migración 011**.

### 2026-10-22 - Altas deja corregir grado, reparto y teléfono (PC de la oficina)
- **Puesta al día:** el trabajo del 19-oct (migraciones 006, 007 y 008, campana y sello) estaba sin commit. Se hizo el commit y se unió con lo de Rosa (Modificación por número). El conflicto de la bitácora se resolvió dejando las dos cosas: Modificación por número + reactivar (pedido del ingeniero), y Bajas según el pedido del ingeniero.
- **Pedido del usuario:** si la persona cambió de reparto (o ascendió, o cambió de número), en Altas se corrige y se actualiza en la base. Los nombres y la cédula no se tocan. Abajo de los datos van los botones **"Modificar datos"** y **"Actualizar datos"** (el usuario lo pidió así: guardar es un paso aparte, no al registrar el ticket).
- **Pidió no guardar nada en la base por ahora:** la 009 está escrita y probada, pero **no se aplicó** (la base de la oficina sigue en la 008). Las pruebas corren en un esquema temporal dentro de una transacción que se deshace.
- Migración `db/migraciones/009_actualizar_personal.sql`:
  - Tabla `personal_historial`: fecha, cédula, dato (`grado`, `reparto` o `telefono`), antes y después (con los nombres, no los id), PC y ticket.
  - Función `actualizar_personal(cedula, grado, reparto, telefono, pc, ticket)`: valida que existan el grado y el reparto y que el teléfono sea válido, anota cada dato que cambió y actualiza `personal`. Devuelve cuántos cambiaron (0 si nada). `helpdesk_app` sigue sin poder hacer `UPDATE personal` directo: solo con la función.
  - `usuario_app.sql`: lectura de `personal_historial` y permiso para la función.
- App:
  - IPC `grados:listar` y `repartos:listar`. `Persona` trae `gradoId` y `repartoId`.
  - IPC `personal:actualizar` → `actualizarPersona()` en `datos/personal.ts`, que llama a `actualizar_personal()` sin ticket.
  - Altas: los datos salen bloqueados. **"Modificar datos"** desbloquea grado y reparto (listas con búsqueda) y el teléfono. **"Actualizar datos"** muestra los cambios (antes → después), pide confirmar y los guarda; **"Cancelar"** deja todo como estaba. Mientras se edita, "Generar ticket" queda desactivado.
  - Si el escalafón no tiene teléfono, se sigue pudiendo escribir sin Modificar (lo completa la base al registrar, como antes). Se quitó el texto de ayuda "Si cambió de número…".
  - Registrar el ticket ya no toca el escalafón. Mientras la 009 no esté aplicada, **"Actualizar datos" da error** (falta la función); lo demás funciona igual.
- Pruebas: `npm run test:db` **36 de 36** (5 nuevas: cambio de reparto con historial, sin cambios no escribe nada, grado y teléfono a la vez, datos inválidos, y que la app no puede cambiar `personal` directo). `npm test` 10 de 10, `typecheck` OK, lint 0 errores.
- Las personas externas pasan a ser la **migración 010**.

### 2026-10-22 - Modificación va directo al ticket por su número (PC de Rosa)
- **Laptop de Rosa en una carpeta nueva:** `C:\Users\Rosita\HelpDesk-FAE`, clonada ya con el historial corregido del 19-oct (no hizo falta `reset --hard`). La carpeta vieja `C:\HelpDesk-FAE\HelpDesk-FAE-main` no tenía cambios sin subir.
  - Se copió `config.json` de la carpeta vieja, se creó el `CLAUDE.md` local (oculto en `.git/info/exclude`) y se corrió `npm install`.
  - Git: `user.name` y `user.email` estaban vacíos; se pusieron los de RositaQuito (tabla de `pruebas/CLAUDE.md`).
- **Decisión de Rosa:** en **Modificación** ya no se busca por cédula. Se escribe **el número de la orden** y se abre directo ese ticket. Buscar por cédula queda para **Consulta**.
- `pages/admin/Modificacion.tsx` (sigue con los 4 ejemplos, sin base):
  - Paso 1: solo el campo "N.º de orden de trabajo" + Buscar (también con Enter). Se quitó la tabla. `4` o `004` abren la orden 004.
  - Si no existe, aviso "No existe la orden de trabajo N.º 009."
  - En la orden, el botón de arriba pasa a "Buscar otra orden" (ya no hay lista). Cancelar hace lo mismo.
- Idea para Consulta: un enlace "Modificar" en cada fila que abra esa orden en Modificación.
- `typecheck` OK, lint 0 errores. Rama `rosita-modificacion`. A pedido de Rosa se unió **directo a `main`** (avance rápido, sin Pull Request). **Christopher: revisar al hacer `git pull`**, sobre todo `pages/admin/Modificacion.tsx`.
- Para Christopher (IPC): buscar una orden por su número (en vez de listar por cédula) y guardar el trabajo realizado.

### 2026-10-19 - Pedidos del ingeniero y motivo de devolución (PC de la oficina)
- **El ingeniero pidió:**
  1. **Modificación:** que se pueda **reactivar** un ticket. Pendiente, pantalla de Rosa.
  2. **Bajas:** imprimir **solo los equipos dañados que nunca tendrán solución** y por eso se dan de baja. Pendiente de diseñar.
  3. **Al devolver el equipo** (después del archivado), **anotar el motivo**. **Hecho.**
- Migración `db/migraciones/008_motivo_devolucion.sql`: columna `tickets.motivo_devolucion`, restricción `motivo_devolucion_obligatorio` (no se marca devuelto sin motivo) y la nota del historial queda "Equipo devuelto: <motivo>". Los 2 equipos de prueba ya devueltos quedaron con "Sin motivo: devuelto antes de la migración 008". Aplicada en la oficina.
- App: "Equipo devuelto" abre una ventana con "¿Por qué se devuelve el equipo?" (obligatorio).
- Pruebas: 31 de 31 (la prueba de la 005 ahora también comprueba que sin motivo falla).
- Las personas externas pasan a ser la **migración 009**.

### 2026-10-19 - Sello de la FAE como logo, guardado en la base (PC de la oficina)
- **Pedido del usuario:** usar el sello de la FAE (`Seal_of_the_Ecuadorian_Air_Force.svg`, de Descargas) como logo de la app, y que las imágenes que se usen estén **en la base, en binario**. No cifradas, pero seguras.
- Migración `db/migraciones/007_imagenes.sql`: tabla `imagenes` (`clave`, `descripcion`, `tipo`, `datos BYTEA`, `tamano` y `sha256` calculados solos, `actualizado_en`).
  - **Seguridad:**
    - Trigger `imagenes_validar`: un PNG debe empezar con la firma real de PNG; un SVG debe ser texto con `<svg` y **no puede traer** `<script>`, `<foreignObject>`, `javascript:`, eventos (`onload=`…) ni enlaces externos.
    - Máximo 2 MB por imagen.
    - Huella **SHA-256** guardada; la app la vuelve a calcular al leer y, si no coincide, no usa la imagen.
    - `helpdesk_app` solo puede **leer** (`usuario_app.sql`). Se cargan como postgres.
    - La app solo pide las claves de una lista (`sello_fae`, `icono_app`).
  - Imágenes cargadas: `sello_fae` (el SVG original, 302 585 bytes) e `icono_app` (PNG 256 x 256 sacado del SVG).
- `db/imagenes/`: los archivos originales y `cargar_imagenes.mjs`, que los sube o actualiza (`node db/imagenes/cargar_imagenes.mjs`). Para cambiar una imagen: reemplazar el archivo y volver a correr el script.
- App:
  - **Por ahora el sello solo se usa como icono de Windows** (decisión del usuario). Se probó también encima de "HelpDesk TI" en el menú lateral, pero estaba de más y se quitó.
  - Icono de la ventana y la barra de tareas: el de la base (`src/main/datos/imagenes.ts`). Si la base no responde, usa el de respaldo `resources/icon.png` (el mismo sello).
  - `sello_fae` (el SVG original) queda guardado en la base para cuando se necesite.
  - Instalador: `build/icon.ico` y `build/icon.png` con el sello (el `.exe` necesita su icono en archivo, no puede leerlo de la base).
  - Los PNG e ICO se generaron desde el SVG con el mismo Electron del proyecto (dibujado en un canvas, centrado en un cuadrado transparente).
- Aplicada en la PC de la oficina con `usuario_app.sql` y las imágenes cargadas.
- Pruebas: `npm run test:db` **31 de 31**. Las 3 nuevas comprueban que se guardan el sello y el icono reales con su huella, que se rechaza un archivo falso que dice ser PNG y que se rechaza un SVG con código.
- Las personas externas pasan a ser la **migración 008**.

### 2026-10-19 - Equipo recibido en Altas, todo automático y campana de avisos (PC de la oficina)
- **Idea del usuario:** aunque un arreglo sea rápido, puede haber otros equipos antes en la fila. El sistema debe hacer casi todo solo para que el técnico haga lo mínimo, y avisar cuando pasen los 7 días.
- **Decisiones (las 3 recomendadas):**
  1. **El equipo se recibe en Altas.** Quien registra marca "La persona deja el equipo en TICs" y el plazo empieza ahí. Se quitó la casilla al Tomar. "Recibir equipo" queda para cuando lo traen después (también en PENDIENTE).
  2. **Si nadie lo tomó** y se cumple el plazo, también se archiva para devolver el equipo.
  3. **Avisos.** Primero se hicieron como notificaciones de Windows, pero no se veían: en modo desarrollo Windows las descartaba. El usuario aclaró que **no deben ser de Windows, sino dentro del HelpDesk: una campana** que, al hacerle clic, muestre los avisos. Se quitaron las de Windows.
- **Campana de avisos** (`components/CampanaAvisos.tsx`), arriba a la derecha:
  - **Por ahora avisa solo una cosa: los equipos que hay que devolver** (se cumplió el plazo y se archivó). Decisión del usuario.
    - Primero también avisaba "quedan X días" y "sin tomar"; se quitaron.
  - Sin avisos: **campana gris** y sin número. Con avisos: **campana amarilla** (rellena) y **el número en rojo**.
  - Cada aviso se quita solo al marcar "Equipo devuelto": no hay que marcar nada como leído.
  - Clic en un aviso ("Devolver equipo · Ticket N.º 007 · hay que devolver el equipo a …"): abre ese ticket en Atención.
  - Se actualiza con cada cambio en los tickets (en tiempo real) y cada 2 minutos.
  - Datos: `listarAvisos()` en `datos/atencion.ts` (archivados con el equipo en TICs y sin devolver). IPC `avisos:listar`. Tipo `AvisoCampana` en `shared/tipos.ts`.
  - Para verla con avisos, se hizo vencer el plazo de los tickets de prueba **007 y 009**: `dias_espera` a 0, `archivar_vencidos()` y de nuevo a 7, todo en una transacción. Quedaron ARCHIVADOS con el equipo por devolver.
- Migración `db/migraciones/006_plazo_desde_altas_y_avisos.sql`:
  - Transición PENDIENTE → ARCHIVADO.
  - `tecnico_obligatorio` ya no aplica a ARCHIVADO (un pendiente se archiva sin técnico).
  - `registrar_ticket(…, p_equipo_en_tics)`.
  - `archivar_vencidos()` también archiva PENDIENTE.
  - `tickets_despues`:
    - Nota "Alta del ticket con el equipo en TICs" y nota "Equipo recibido en TICs".
    - El aviso `pg_notify` ahora lleva `estado_anterior`. Se pensó para las notificaciones de Windows; queda disponible.
- `usuario_app.sql`: permiso sobre `registrar_ticket` con la firma nueva (6 parámetros).
- Pruebas: `npm run test:db` 28 de 28. Las 3 nuevas comprueban:
  - Registrar con equipo empieza el plazo y queda en el historial.
  - Un pendiente sin técnico se archiva al vencer.
  - Registrar sin indicar el equipo sigue funcionando.
- Aplicada en la PC de la oficina, junto con `usuario_app.sql`.
- App:
  - `src/main/automatico.ts` (nuevo): **el archivado de los vencidos pasó al proceso principal** (al abrir la app y cada 2 minutos), así ya no depende de que la pantalla Atención esté abierta.
  - Identificador de Windows de la app `ec.fae.helpdesk`, el mismo `appId` en `electron-builder.yml` (antes `com.electron.app`).
  - Clic en un aviso: `App.tsx` navega a Atención con `ticketInicial`.
  - Altas: casilla "La persona deja el equipo en TICs" en el paso 2, también incluida en la confirmación.
  - Atención: columna Plazo también en Pendientes. Se recarga cada 2 minutos para que los días se actualicen.
  - Atención: "Tomar" solo pide el técnico.
- Pruebas en vivo: se registraron desde la base los tickets **009** y **010** como si fueran de "OTRA-PC-PRUEBA" ("PRUEBA DE NOTIFICACION…"). Son de prueba y aparecen en la campana como "Sin tomar".
- `typecheck` OK, lint 0 errores, `npm test` 10 de 10.

### 2026-10-19 - El plazo de 7 días corre desde que TICs recibe el equipo (PC de la oficina)
- **Idea del usuario:** cuando TICs recibe el equipo y empieza a trabajarlo, hay 7 días para solucionarlo. Mientras está EN ESPERA por un repuesto, también está en proceso. Si a los 7 días no hay solución, pasa a la entrega del equipo (archivado y "Devolver equipo").
- **Decisiones (las 2 recomendadas):**
  1. El plazo **solo corre si el equipo está físicamente en TICs**. Sin equipo (por ejemplo, una clave de correo) no hay plazo.
  2. Al **Tomar** hay una casilla "El equipo queda en TICs". Si lo traen después, el botón **"Recibir equipo"** (en EN PROCESO o EN ESPERA).
- Migración `db/migraciones/005_plazo_desde_recepcion.sql`:
  - Transición nueva **EN PROCESO → ARCHIVADO**.
  - `tickets_antes`: el archivado exige equipo en TICs y que se cumpla el plazo desde `equipo_recibido_en`; `archivado_en` = recepción + plazo.
  - `archivar_vencidos()`: archiva EN PROCESO y EN ESPERA con el equipo en TICs y el plazo vencido.
  - EN ESPERA ya no tiene plazo propio: no reinicia ni detiene el reloj.
  - Al reabrir, el equipo se vuelve a recibir y el plazo empieza de nuevo.
- Pruebas: `npm run test:db` 25 de 25. Las 3 nuevas comprueban:
  - Se archiva desde EN PROCESO.
  - Sin equipo no se archiva.
  - La espera no reinicia el reloj.
- Aplicada en la PC de la oficina. Ticket de prueba 007 (EN ESPERA, equipo recibido el 19/10 09:25): su plazo cuenta desde esa hora.
- App:
  - `tomar(…, equipoEnTics)` e IPC `atencion:recibir`.
  - "Poner en espera" ya no pregunta por el equipo.
  - `semaforo()` cuenta desde `equipoRecibidoEn`, en EN PROCESO y EN ESPERA (null si no hay equipo).
  - Atención:
    - "Todos" muestra el plazo junto al estado.
    - Columna **Plazo** en En proceso y En espera ("Sin equipo" si no hay).
    - En la orden: "Plazo del equipo en TICs" y el botón "Recibir equipo".
- `typecheck` OK, lint 0 errores, `npm test` 10 de 10.

### 2026-10-19 - Atención: la tabla ya no se descuadra (PC de la oficina)
- **Problema que notó el usuario:** con la pestaña "Todos" la tabla se salía del recuadro. El N.º se cortaba a la izquierda, el Técnico a la derecha y aparecía una barra horizontal. Era por `scroll={{ x: 'max-content' }}`, que no deja achicar las columnas.
- Arreglo en `Atencion.tsx`:
  - `tableLayout="fixed"` y anchos fijos: N.º 60, Fecha 140, Reparto 100, Teléfono 105, Estado 140, Técnico 140, Atender 90.
  - Solicitante, Reparto, Problema, Motivo y Técnico con `ellipsis` ("…"; al pasar el mouse se ve completo).
  - Las etiquetas de Estado bajan de línea si no caben.
  - `scroll={{ x: 1000 }}` solo como respaldo: con la ventana maximizada cabe entera, sin barra.
- El usuario lo revisó en pantalla: ya se ve bien.
- Se agregó la regla a la "Guía de estilo" (fila Tablas).

### 2026-10-19 - Atención: pestaña "Todos" (PC de la oficina)
- **Pedido del usuario:** una pestaña para ver de un vistazo en qué estado están todos los tickets, además de revisarlos por estado.
- Nueva pestaña **"Todos"**, la primera y la que se abre al entrar. Muestra todos los tickets **abiertos** con la columna **Estado** con su color:
  - En los que están EN ESPERA, también el semáforo ("Día X de 7").
  - En los archivados con equipo en TICs, la etiqueta roja "Devolver equipo".
  - Además, la columna Técnico.
- Los tickets **cerrados** (solucionados o dados de baja) no aparecen en Atención: se verán en **Consulta**.
- Las pestañas por estado siguen igual: Pendientes, En proceso, En espera y Equipos por devolver.

### 2026-10-19 - Atención de incidencias con el estilo de la pantalla de Rosa (PC de la oficina)
- **Pedido del usuario:** unificar los estilos tomando como base **la pantalla de Rosa** (Modificación).
- Primero se había hecho al revés (Modificación con el estilo de Atención, commit `89a9511`). Se corrigió: **`Modificacion.tsx` quedó exactamente como la hizo Rosa**.
- **Atención de incidencias** ahora sigue el estilo de Rosa:
  - Lista dentro de una `Card` titulada "Atención de incidencias", con las pestañas adentro. Cada fila tiene un enlace **"Atender"**, como su "Modificar". Ya no se abre con clic en la fila.
  - El ticket **se abre en lugar de la lista** (antes era un panel a la derecha): "Orden de trabajo N.º 001 - Año 2026", con "← Volver a la lista".
    - Bloques "Identificación del usuario solicitante" (usuario, reparto, teléfono, fecha, hora y requerimiento, con el estado a la derecha) y "Mantenimiento TIC DIRACE" (técnico designado, fecha de inicio tomada del historial, espera, plazo, equipo y archivado).
    - Debajo, "Acciones" con los botones y el "Historial", con los colores de estado.
  - Los mensajes de éxito o error ahora los muestra la pantalla, no la orden, para que se vean aunque la orden se cierre al solucionar.
- `utils/formato.ts`: `colorEstado()` (los **colores de Rosa**) y `fechaHora()`, compartidos.
- Se fijó la **"Guía de estilo de las pantallas"** (sección de arriba) con el estilo de Rosa como base.
- `typecheck` OK, lint 0 errores.

### 2026-10-19 - Autores de los commits corregidos: solo Christopher-Armas y RositaQuito (PC de la oficina)
- **Problema:** en GitHub aparecían otras cuentas. GitHub atribuye cada commit por el **correo**, no por el nombre:
  - 8 commits de Rosa con `alekeyarmadito@gmail.com`, el correo configurado en su laptop → cuenta `alekeyarmadito-svg`.
  - 39 de Christopher con `christopherarmas4@gmail.com` → cuenta `ChristxpherArmas` (con x), no `Christopher-Armas`.
  - 10 de Christopher (casa) con `christxpherarmas@github.com` → ninguna cuenta.
- **Arreglo:**
  - Se reescribió `main` con `git filter-branch --env-filter`: los commits de Rosa quedaron con su correo privado de GitHub y todos los demás con el de Christopher-Armas.
  - Resultado: 49 de **Christopher-Armas** y 8 de **RositaQuito**, verificado con la API de GitHub.
  - `git push --force-with-lease` y se borraron de GitHub las ramas `rosita` y `rosita-pantallas`, que ya estaban unidas y tenían los correos viejos.
- La lista "Contributors" de la página del repo todavía muestra los nombres viejos: es un caché de GitHub y se actualiza solo (horas o un día).
- PC de la oficina: `git config --global user.email "255790777+Christopher-Armas@users.noreply.github.com"`.
- Falta en la **laptop de Rosa** y en la **PC de casa**: ver las secciones "⚠️" al principio.
- Reglas nuevas en `pruebas/CLAUDE.md`:
  - Sección "Actualizar cada PC": cómo reconocer cada PC y el correo correcto de cada uno.
  - En la laptop de Rosa se le pide actualizar antes de cualquier otra cosa.
  - Confirmar el correo antes de cada commit.
  - Mensajes de commit sin símbolos.
- Queda en el historial el cuerpo del commit `518e1fd` con la línea "CLAUDE.md: instrucciones…". Solo se ve al abrir ese commit. Se dejó así.
- `main` también trae la pantalla Modificación de Rosa (16-oct), revisada: compila, lint 0 errores, 10 y 22 pruebas OK.

### 2026-10-16 - Rama `rosita-pantallas` al día con `main` (PC de Rosa)
- `git merge origin/main` en `rosita-pantallas`: llegaron Atención de incidencias, los cambios de Altas y las migraciones 002 a 004.
  - El código se unió sin conflictos. El menú quedó: Altas, Atención de incidencias, Modificación, Consulta, Bajas y Reportes.
  - Conflictos solo en la bitácora. Se conservó lo de los dos; en "Opciones del menú" queda la definición nueva de Modificación (solo el trabajo realizado) con el nombre "Atención de incidencias".
- Base de la PC de Rosa: aplicadas `002_categoria_al_solucionar.sql`, `003_reservar_numero.sql` y `004_agregar_tecnico.sql`. No había tickets; el escalafón sigue igual (8.113).
- Verificado: `typecheck` OK, `npm test` 10 de 10, lint 0 errores. `npm run test:db` 12 de 22: las 10 que fallan necesitan `helpdesk_app` (ver Pendientes).
- A pedido de Rosa, `rosita-pantallas` se unió **directo a `main`** (avance rápido, sin Pull Request). **Christopher: revisar al hacer `git pull`**, sobre todo `pages/admin/Modificacion.tsx` y la definición nueva de Modificación.

### 2026-10-16 - Pantalla Modificación, solo visual (PC de Rosa)
- Rosa trajo la **hoja física "Orden de trabajo N.º ___ Año 2026"** de TIC DIRACE (Dirección de la Administración Central FAE). La pantalla sigue sus bloques:
  1. **Identificación del usuario solicitante:** dirección/dpto./teléfono, usuario, fecha, hora (automática), requerimiento o reporte de falla y firma del usuario.
  2. **Mantenimiento TIC DIRACE:** técnico designado, fecha de inicio y fecha de culminación, **trabajo realizado** y observaciones/recomendaciones.
  3. **Validación del trabajo terminado:** firmas del técnico, del supervisor y del jefe del Dpto. TIC.
- **Decisión de Rosa: en Modificación solo se corrige el "Trabajo realizado".** No se modifican el teléfono, la descripción, la categoría, el equipo ni las observaciones. Esto reemplaza la definición anterior de la tabla "Opciones del menú".
- `pages/admin/Modificacion.tsx`, con 4 órdenes de ejemplo inventadas y sin conexión a la base:
  - **Paso 1:** lista de órdenes de trabajo (N.º, fecha, cédula, usuario, estado con color) con buscador **por cédula** y botón "Ver todos".
  - **Paso 2:** "Modificar" abre la "Orden de trabajo N.º ... - Año 2026":
    - Solo lectura: los bloques de identificación y de mantenimiento TIC.
    - Editable: "Trabajo realizado".
    - Botones Guardar cambios y Cancelar (todavía sin acción) y "Volver a la lista".
  - Sin avisos en pantalla. Que los datos son de ejemplo queda en un comentario del código.
- **Para Christopher (base y IPC):**
  - La tabla `tickets` tiene `falla_encontrada` y `solucion`. Hay que decidir en qué columna se guarda el "Trabajo realizado" (¿en `solucion`, o en una columna nueva `trabajo_realizado`?).
  - La hoja tiene datos que la base todavía no tiene: observaciones/recomendaciones (en la hoja, no en Modificación), fecha de inicio y de culminación (¿se sacan de `ticket_historial`?), y supervisor y jefe del Dpto. TIC que validan. Revisar si van en una migración 002.
  - Las firmas no van en la pantalla: se firman en la hoja impresa (el informe imprimible).
  - IPC (semana 4): listar las órdenes (filtradas por cédula) y guardar la corrección del trabajo realizado.

### 2026-10-16 - PC de Rosa al día con la migración 001 (PC de Rosa)
- `git pull`: el código quedó al día con `main` (hasta "Guion corto en todo el proyecto"). Se trabaja en la rama nueva `rosita-pantallas`.
- Base:
  - Respaldo de las tablas provisionales en `C:\HelpDesk-FAE\respaldos\` (fuera del repo; tenía 1 ticket de prueba).
  - `DROP TABLE tickets, tecnicos, estados, migraciones CASCADE;` y luego `db/migraciones/001_tablas_iniciales.sql`.
  - Quedaron 6 estados, 6 categorías y 0 técnicos. El escalafón no se tocó (8.113).
- `npm run test:db`: 10 de 11. La que falla necesita el usuario `helpdesk_app`, que crea `usuario_app.sql`. Falta elegir su clave en esta PC.
- `npm test` 10 de 10 y `typecheck` sin errores.

### 2026-10-16 - Qué pasa si se cierra el programa con un ticket a medias (PC de la oficina)
| Cómo se cierra | Qué pasa |
|---|---|
| Con la ✕ → "Volver al ticket" | No se cierra; el ticket sigue en pantalla |
| Con la ✕ → "Cerrar de todas formas" | Se cierra a propósito; el ticket no se crea y el número se salta |
| Corte de luz, PC colgada o cierre desde el Administrador de tareas | No hay aviso; el número se salta |
- En todos los casos la base queda bien: el ticket solo existe al presionar "Registrar". Los tickets ya registrados y las demás PCs no se ven afectados.
- Se pierde solo lo escrito en ese ticket. Hay que registrarlo de nuevo, con otro número.
- Queda constancia del número saltado en `ticket_reservas` (número, PC y hora), para explicarlo en una auditoría.
- Ideas anotadas en Pendientes: lista de **números saltados** en Reportes o Consulta, y la **opción C** si hubiera cortes de luz frecuentes.

### 2026-10-16 - Altas: el ticket a medias ya no se pierde (PC de la oficina)
- **Problema que notó el usuario:** con un ticket generado y sin registrar, si se iba a otra opción del menú y volvía, el ticket desaparecía. El número reservado quedaba saltado sin poder retomarlo.
- **Decisión (opción B):** conservar el ticket. Se descartaron bloquear la salida (A, molesto) y guardarlo en la base (C, más trabajo; se puede agregar si hace falta).
- `App.tsx`: Altas queda siempre montada y solo se oculta cuando se está en otra opción. Al volver, el ticket sigue con su número, la persona y lo escrito.
- **Punto rojo en "Altas"** del menú mientras haya un ticket generado sin registrar. `NuevoTicket` avisa con `alCambiarEnCurso(numero | null)` al generar, al registrar y al limpiar.
- **Al cerrar la app** con un ticket a medias, el proceso principal pregunta: *"Tiene el ticket N.º 007 sin registrar. Si cierra ahora, ese número no se usará."* con las opciones "Volver al ticket" / "Cerrar de todas formas".
  - La pantalla lo avisa por IPC `altas:en-curso` (`avisarTicketEnCurso`).
- Sigue habiendo un caso en que el número queda saltado: se va la luz o se cierra a la fuerza. Queda constancia en `ticket_reservas`.

### 2026-10-16 - Técnico: se busca escribiendo y se agrega si no existe (PC de la oficina)
- **Pregunta del usuario:** ¿el técnico no debería escribirse a mano?
- **Decisión:** ni lista cerrada ni texto libre, sino un campo con búsqueda:
  - Se escribe el nombre y la lista se filtra.
  - Si no existe, aparece **"+ Agregar "X" como técnico nuevo"** y queda guardado para la próxima vez.
  - Así no hay nombres repetidos mal escritos, y los reportes por técnico salen bien. También queda listo para el login de la Fase 2.
- Migración `db/migraciones/004_agregar_tecnico.sql`:
  - Normaliza los nombres a MAYÚSCULAS y sin espacios de más.
  - Índice único `tecnicos_nombre_unico`.
  - `agregar_tecnico(nombres)` (SECURITY DEFINER): si el nombre ya existe devuelve el mismo id y lo reactiva. Rechaza nombres de menos de 3 letras.
- `usuario_app.sql`: EXECUTE sobre `agregar_tecnico` para `helpdesk_app`.
- Pruebas: `npm run test:db` 22 de 22. Las 4 nuevas comprueban:
  - Mayúsculas y espacios ("juan pérez" → "JUAN PÉREZ", con tilde).
  - El mismo nombre escrito distinto es el mismo técnico.
  - Un técnico inactivo se reactiva.
  - Un nombre corto se rechaza.
- Aplicada en la oficina, junto con `usuario_app.sql`.
- App:
  - `components/SelectorTecnico.tsx` (Select con búsqueda).
  - IPC `tecnicos:agregar`.
  - Se usa en "Tomar" y en "Solucionar" de Atención.
- Las personas externas pasan a ser la **migración 005**.

### 2026-10-16 - Atención de incidencias (PC de la oficina)
- Decisiones del usuario: **pestañas**, **un técnico de prueba** y **panel a la derecha**.
- Pantalla `pages/admin/Atencion.tsx`:
  - Pestañas con contador: Pendientes, En proceso, En espera y Equipos por devolver (archivados con el equipo en TICs; contador en rojo si hay).
  - Tabla del más antiguo al más nuevo: N.º, fecha, solicitante, reparto, teléfono y problema. Según la pestaña se agregan técnico, motivo, semáforo ("Día X de 7": verde, amarillo cuando faltan 2 o menos, rojo al vencer) y fecha de archivado.
  - Al abrir la pantalla y cada 2 minutos llama a `archivar_vencidos()`.
  - Se actualiza sola con cada aviso de la base (`alCambiarTickets`).
- Panel `components/PanelTicket.tsx` (Drawer):
  - Detalle del ticket e historial completo (fecha, estado, nota, técnico, PC).
  - Botones según el estado:
    - PENDIENTE: Tomar · Solucionar (arreglo rápido).
    - EN PROCESO: Solucionar · Poner en espera.
    - EN ESPERA: Llegó el repuesto.
    - ARCHIVADO: Equipo devuelto · Reabrir.
  - Solucionar pide categoría (la elige el técnico), falla y solución, y el técnico si estaba PENDIENTE. Poner en espera pide qué falta y si el equipo se queda en TICs.
  - "Dar de baja" no está aquí: va en Bajas (pendiente del ingeniero).
- Proceso principal:
  - `datos/atencion.ts` y `ipc/atencion.ts`: bandeja, historial, técnicos, archivar, tomar, solucionar, espera, retomar, reabrir y equipo devuelto.
  - Cada acción hace `UPDATE … WHERE id AND estado_id = ANY(esperados)`. Si otra PC ya cambió el ticket, avisa en vez de pisarlo.
  - Cada acción anota la PC en el historial (`helpdesk.pc`).
- **Tiempo real en el proyecto real:** `src/main/avisos.ts` escucha `LISTEN tickets_cambios`, reenvía cada aviso a las ventanas y se reconecta cada 5 s. `db.ts` exporta `configDb`. Verificado en `pg_stat_activity`: 1 conexión escuchando.
- `utils/formato.ts`: `numeroTicket`, `limpiarError` y `semaforo`, compartidos por Altas y Atención. Tipos nuevos en `shared/tipos.ts`: `ESTADOS`, `TicketAtencion`, `BandejaAtencion`, `Tecnico`, `EventoHistorial` y `DatosSolucion`.
- `db/datos_prueba.sql`: técnico **"TÉCNICO DE PRUEBA"** (se puede repetir sin duplicar). Aplicado en la oficina.
- Probado en la base, con las mismas consultas de la app y en una transacción deshecha: registrar → tomar → espera con equipo → archivar → equipo devuelto → reabrir → solucionar. El historial quedó completo.
  - Ojo: esa prueba gastó el número 006; el contador no retrocede.
- Estado de la base en la oficina: tickets de prueba **002 y 005** (PENDIENTE), registrados por el usuario desde Altas. Saltados: 001, 003, 004 (reservados) y 006 (prueba).
  - Antes de usar el sistema de verdad: borrar los tickets de prueba y reiniciar la numeración, como postgres.
- `typecheck` OK, lint 0 errores.

### 2026-10-16 - La app abre maximizada (PC de la oficina)
- `src/main/index.ts`: la ventana abre **maximizada**, como el sistema del ingeniero.
- Tamaño normal 1280 × 800 al restaurar. **Mínimo 1024 × 700**, para que las tablas de Atención y Consulta no se desarmen.
- Antes era 900 × 670 (tamaño de la plantilla), demasiado chico para tablas.
- Verificado: al iniciar, la ventana queda maximizada.

### 2026-10-16 - "Incidencias" pasa a "Atención de incidencias" (PC de la oficina)
- **Decisión del usuario:** "Incidencias" no deja claro que ahí se **atienden** los tickets; habría que capacitar a cada técnico.
- Primero se puso "Atención" en el menú y "Atención de incidencias" como título. El usuario prefirió el **nombre completo también en el menú**.
- Menú y título: **"Atención de incidencias"**. Ruta `/atencion`.
- El menú lateral pasó de 200 a **230 px** de ancho para que el nombre entre completo.
- **Pasó a ser la 2.ª opción del menú**, justo después de Altas, siguiendo la vida del ticket: se registra y luego se atiende. Orden: Altas, Atención de incidencias, Modificación, Consulta, Bajas, Reportes.
- En la bitácora se cambió en el resumen, el menú, las acciones y los pendientes. El Historial se deja como estaba.
- Queda como pregunta para el ingeniero.

### 2026-10-16 - Altas: sin la casilla "Revisé…" (PC de la oficina)
- **Decisión del usuario:** en el paso 2 sobraba la casilla *"Revisé que los datos del solicitante y la descripción son correctos"*, porque los datos ya se confirmaron al generar.
- "Registrar ticket" se activa en cuanto hay descripción.
- Quedan dos confirmaciones:
  1. Al **generar**: datos del solicitante y *"¿Está seguro de generar el ticket?"*.
  2. Al **registrar**: resumen con el número y la descripción.

### 2026-10-16 - Numeración reiniciada (PC de la oficina)
- La prueba de Altas había reservado el número 1 sin registrarlo. Como no había ningún ticket, se borró esa reserva y se reinició la numeración: `ALTER TABLE tickets ALTER COLUMN id RESTART WITH 1`.
- Se hizo como postgres, en una transacción que se cancela sola si existe algún ticket o una reserva usada.
- El primer ticket real será el **001**.
- **No volver a hacerlo cuando haya tickets reales:** los números saltados son parte del registro.

### 2026-10-16 - Altas: sin marcha atrás después de generar (PC de la oficina)
- **Decisión del usuario:** una vez generado el ticket ya no hay marcha atrás. Se quitaron **Volver** y **Cancelar** del paso 2.
- La pregunta de seguridad pasó al paso 1. "Generar ticket" muestra el nombre del solicitante y *"¿Está seguro de generar el ticket?"* ("Sí, generar" / "Revisar los datos").
- En el paso 1 sigue **Cancelar**, que solo limpia el formulario porque todavía no se generó nada.
- Paso 2: solo "Registrar ticket", con la casilla "Revisé…" y la confirmación final.
- Queda un caso: si alguien genera y luego cierra la app o se va a otra opción del menú sin registrar, el número queda reservado sin usar (saltado). Se ve en `ticket_reservas` (`usado = false`). Más adelante se puede avisar al salir de Altas con un ticket a medias.

### 2026-10-16 - Altas en dos pasos y número de ticket desde el principio (PC de la oficina)
- **Pedido del ingeniero:** el número del ticket se tiene que ver primero.
- **Decisión (opción A):** al presionar "Generar ticket", la base **reserva** el número.
  - Nunca se repite, aunque 2 PCs generen a la vez.
  - Si se cancela, el número **se salta** y queda constancia.
  - Se descartó crear el ticket al generar (opción B, sin saltos), porque exigía un estado "en registro" sin descripción. **Preguntar al ingeniero** si acepta los saltos; si no, se cambia solo la base.
- Migración `db/migraciones/003_reservar_numero.sql`:
  - Tabla `ticket_reservas` (número, fecha, PC, usado). Los números reservados que quedan sin usar son los tickets cancelados.
  - `reservar_numero_ticket(pc)` usa la misma secuencia de los tickets.
  - `registrar_ticket(numero, cedula, telefono, descripcion, pc)`: exige un número reservado y sin usar, y lo inserta con `OVERRIDING SYSTEM VALUE`. Las dos funciones son SECURITY DEFINER.
- `usuario_app.sql`: `helpdesk_app` **ya no tiene INSERT** en `tickets`. Solo registra con `registrar_ticket()`, que exige un número reservado.
- Pruebas: `npm run test:db` 18 de 18. Las 5 nuevas comprueban:
  - Números distintos y seguidos desde 2 PCs.
  - El ticket se registra con el número mostrado.
  - No se puede usar un número 2 veces ni uno no reservado.
  - Un ticket cancelado deja su número saltado.
  - La app no puede insertar directo.
- Aplicada en la PC de la oficina, junto con `usuario_app.sql`.
- App:
  - IPC `tickets:reservar` y `tickets:registrar(numero, cedula, telefono, descripcion)`.
  - `NuevoTicket.tsx` en 2 pasos (`Steps` de Ant Design):
    1. **Solicitante:** cédula, datos bloqueados y teléfono → "Generar ticket".
    2. **Problema:** título grande "Ticket N.º 005" + PENDIENTE, resumen del solicitante, descripción, casilla "Revisé…" y Registrar / Volver / Cancelar.
  - "Volver" conserva el número. "Cancelar" pide confirmación y avisa que el número se saltará.
  - Sin datos del equipo por ahora (decisión del usuario).
- Las personas externas pasan a ser la **migración 004**.

### 2026-10-16 - Altas: botones arriba (PC de la oficina)
- `NuevoTicket.tsx`:
  - "Registrar ticket" y "Cancelar" pasaron a la cabecera de la tarjeta, junto al título, para que se vean siempre sin bajar.
  - "Registrar" sigue desactivado hasta tener persona, teléfono válido, descripción y la casilla "Revisé…" marcada. La casilla quedó abajo, después de la descripción.
- Es parte de `src/renderer` (área de Rosa): que haga `git pull` antes de seguir con Altas.

### 2026-10-16 - Personas externas y actualización del escalafón (PC de la oficina)
- Se acordó cómo registrar a quien no está en el escalafón y cómo actualizarlo con un Excel nuevo. Queda como **constante del proyecto** en la sección "Personas externas y actualización del escalafón".
- Se descartaron agregarlos al escalafón sin marca (mezcla datos oficiales), una tabla aparte (complica los tickets y la actualización) y datos sueltos en cada ticket (se repiten y quedan distintos).
- Sin programar todavía: queda como migración 004 y un script de actualización en la semana 7. Se agregaron 2 preguntas para la demo: pasaportes y escalafón 2026.

### 2026-10-16 - Categoría al solucionar, no en Altas (PC de la oficina)
- **Decisión del usuario:** quien registra no sabe si el problema es de Hardware o de Software. Eso lo sabe el técnico al revisar. La categoría **ya no se pide en Altas** y pasa a ser **obligatoria al solucionar**, junto con la falla encontrada y la solución. Los reportes de "qué falla más" usan la categoría real.
- Migración `db/migraciones/002_categoria_al_solucionar.sql` (la 001 no se edita porque ya está aplicada):
  - `categoria_id` acepta null al registrar.
  - `solucion_completa` ahora exige también la categoría.
- Las pruebas se renombraron a `db/migraciones/migraciones.test.ts`. Aplican **todas** las migraciones en orden. `npm run test:db`: 13 de 13.
- Aplicada en la PC de la oficina.
- App:
  - `tickets:registrar(cedula, telefono, descripcion)`, sin categoría.
  - Altas volvió a no tener la lista de categoría.
  - Se mantiene `categorias:listar` para Incidencias.
- Diagrama `db/modelo_base.drawio`:
  - Actualizado a las migraciones 001 y 002.
  - Se generó de nuevo porque el anterior (del 13 oct) mostraba 4 estados y tenía acentos dañados.
  - Para verlo en VS Code: extensión "Draw.io Integration" (`hediet.vscode-drawio`), instalada en la PC de la oficina.
- `npm test` 10 de 10, `typecheck` OK, lint 0 errores.

### 2026-10-15 - Sin guiones largos en el proyecto (PC de casa (Cris))
- Se cambiaron todos los guiones largos y medios por el guion corto (-): título de la app, título de la ventana de la prueba 2, bitácora, cronograma e instrucciones de `pruebas/`.
- Regla nueva en las instrucciones de `pruebas/`: siempre guion corto.

### 2026-10-15 - Menú solo con texto (PC de casa (Cris))
- `App.tsx`: se quitaron los iconos del menú lateral. Por ahora solo texto; los iconos se dejan para el final.
- Título de arriba: `Mesa de ayuda - FAE`, con guion corto (en la app no se usa el guion largo).
- Los iconos de estado del campo de cédula (✓, ✗, cargando) se mantienen porque indican el resultado de la búsqueda.
- Es parte de `src/renderer` (área de Rosa): que haga `git pull` antes de seguir con el menú.

### 2026-10-15 - PC de casa (Cris) al día con la oficina
- Git: `reset --hard origin/main`. Lo que había sin subir quedó en la rama local `respaldo-casa-12oct` (sistema `npm run migrar`, reemplazado por el de la oficina) y en un `stash`.
- Nombre de git corregido a "Christopher Armas". Archivo local de instrucciones creado y oculto a git.
- Base de casa:
  - Se borró la tabla `migraciones` vieja (de `npm run migrar`, solo 1 fila de control) porque chocaba con la 001 nueva.
  - Aplicadas `001_tablas_iniciales.sql` y `usuario_app.sql`.
- Comprobado: `npm install`, `npm run typecheck`, `npm test` 10 de 10 y `npm run test:db` 11 de 11.

### 2026-10-15 - Migración 001 del diseño acordado (aplicada en la PC de la oficina)
- `db/migraciones/001_tablas_iniciales.sql` crea estas tablas:
  - `migraciones`
  - `configuracion` (`dias_espera = 7`, `servidor_id` único)
  - `estados` (6, con marca de final)
  - `transiciones` (9 pasos)
  - `categorias` (6)
  - `tecnicos`
  - `tickets` (con teléfono, categoría, equipo, motivos de espera y de baja, PC de registro)
  - `ticket_historial` (con `cambios` en JSONB para las correcciones)
- **Reglas en la base:**
  - Trigger `tickets_antes`:
    - Todo ticket nace PENDIENTE.
    - Solo se permiten los pasos de `transiciones`.
    - Los estados finales no cambian.
    - La cédula, la PC y la fecha de registro no se pueden cambiar.
    - Todas las fechas las pone el servidor.
    - Solo se archiva al vencer el plazo, y `archivado_en` = vencimiento real.
    - Al reabrir se limpia el equipo recibido/devuelto.
  - Trigger `tickets_despues` (SECURITY DEFINER):
    - Escribe el historial: alta, cambios de estado y correcciones con el antes y el después.
    - Completa el teléfono del escalafón solo si estaba vacío o inválido.
    - Avisa por `pg_notify('tickets_cambios')`.
  - La app manda su PC con `set_config('helpdesk.pc', …, true)`.
  - `archivar_vencidos()`: se puede llamar muchas veces sin daño. Devuelve cuántos archivó.
- `db/migraciones/usuario_app.sql`: permisos de `helpdesk_app`.
  - Lee el escalafón (con teléfono, sin sexo), los catálogos y el historial.
  - Hace SELECT, INSERT y UPDATE en tickets. **Sin DELETE.**
  - Se puede repetir; conserva la clave si el usuario ya existe.
- **Pruebas** (`npm run test:db`): 11 de 11.
  - Corren la migración en un esquema temporal `verif_001`, dentro de una transacción que se deshace.
  - Verificado: el escalafón queda idéntico (misma huella md5 antes y después).
- Aplicada en la base real de esta PC. La app sigue conectándose como `postgres` (pendiente cambiar a `helpdesk_app`).
- **Altas adaptada:**
  - IPC `categorias:listar`.
  - `tickets:registrar(cedula, telefono, categoriaId, descripcion)`, con la PC tomada de `os.hostname()`.
  - Se quitó el `UPDATE personal` de la app: ahora lo hace la base.
  - `NuevoTicket` tiene la lista de categoría, que también aparece en la confirmación.
- Se borraron `db/001_tickets.sql` y `db/002_telefono_ticket.sql` de Rosa: los reemplaza esta migración.
- `npm test` 10 de 10, `typecheck` OK, lint 0 errores (594 avisos de formato CRLF).

### 2026-10-15 - Rama `rosita` unida a `main`
- En la oficina: Rosa hizo sus 2 commits en su laptop y Christopher los unió a `main` desde la PC de la oficina.
- Merge de los 2 commits de Rosa: menú con los nombres del ingeniero, Altas con `CampoCedula` que guarda el ticket, teléfono obligatorio (`src/shared/telefono.ts` con pruebas), pantallas vacías y limpieza de la plantilla.
- El único conflicto fue en esta bitácora; se conservó lo de los dos.
- Sus `db/001_tickets.sql` y `002_telefono_ticket.sql` entran al repo, pero **son provisionales**: los reemplaza la migración del diseño acordado. No se aplican en las PCs de Christopher.
- Mientras no exista la tabla `tickets` en la base de esta PC, **Altas no puede guardar** en la oficina. Buscar por cédula sí funciona.

### 2026-10-15 - PC de la compañera conectada a GitHub y unión con los cambios de Christopher
- La carpeta `C:\HelpDesk-FAE\HelpDesk-FAE-main` (ZIP sin historial) se convirtió en repositorio:
  - `git init`, `origin` apuntando al repo y `git reset 05fbd7e`, sin `--hard`. El ZIP coincidía con ese commit.
  - Commit con el trabajo de la compañera y `git merge origin/main` (incluye el campo de cédula de Christopher, de las 09:42).
  - git local: `user.name = RositaQuito`.
- Cómo se resolvieron los conflictos:
  - `App.tsx`: queda el menú de la compañera. El `App.tsx` de Christopher era provisional.
  - `NuevoTicket.tsx`: usa `CampoCedula` de Christopher, que busca solo al completar 10 dígitos. Debajo van el teléfono, la descripción, la doble confirmación y el guardado de la compañera.
  - IPC: se siguió la estructura de Christopher (`datos/` + `ipc/` + `shared/`):
    - `personal:buscar` es el de Christopher, ahora con el teléfono.
    - `tickets:registrar` pasó a `datos/tickets.ts` + `ipc/tickets.ts` y revalida con `revisarCedula` y `telefonoValido`.
    - Se quitó el `personal:buscar` duplicado de la compañera.
  - Tipos: `Persona` (con `telefono`) y `TicketRegistrado` en `src/shared/tipos.ts`. El preload usa esos tipos.
  - `main.tsx` vuelve a cargar `assets/main.css`, que ahora tiene los estilos del menú y no los de la plantilla.
- ⚠️ El esquema de `db/001` + `002` y el menú de 6 opciones no coinciden con el "Diseño acordado de tickets" ni con las "Opciones del menú". Queda como pendiente decidirlo entre los dos.

### 2026-10-15 - Menú principal nuevo (PC de la compañera)
- El menú ahora tiene: **Altas**, **Modificación**, **Consulta**, **Bajas**, **Reportes** e **Incidencias**.
  - Altas (`/altas`, pantalla inicial) → `NuevoTicket.tsx`.
  - Modificación → `pages/admin/Modificacion.tsx` (nueva, vacía).
  - Bajas → `pages/admin/Bajas.tsx` (nueva, vacía). Es la anulación con motivo de la semana 4.
  - Incidencias → `Atencion.tsx`. Es la atención del técnico de la semana 3.
- Falta confirmar con el ingeniero qué va en Modificación y en Incidencias.
- La descripción del ticket ya no tiene límite de caracteres. El cuadro crece con el texto.
- Verificado: `npm run typecheck` pasa, `eslint src` 0 errores.

### 2026-10-15 - Teléfono obligatorio en el registro (PC de la compañera)
- Migración `db/002_telefono_ticket.sql`, aplicada en esta PC:
  - `tickets.telefono` es obligatorio. Acepta celular `09` + 8 dígitos o fijo `0[2-7]` + 7 dígitos.
  - El ticket 001, que ya existía, tomó el teléfono del escalafón.
- En el escalafón de esta PC hay 940 personas sin teléfono y 93 con un formato inválido (91 empiezan con `00`). Viene del Excel antiguo.
- Registro:
  - Si el escalafón tiene un teléfono válido, se muestra bloqueado.
  - Si no lo tiene, o es inválido, el campo es obligatorio. Al guardar se completa `personal.telefono` en la misma transacción. Solo se escribe si estaba vacío o era inválido; nunca se sobrescribe uno válido.
- Probado en una transacción revertida: se completa el escalafón y se rechaza un teléfono inválido. El contador de tickets quedó en 2.

### 2026-10-15 - Pantalla Registro conectada a la base (semana 2, PC de la compañera)
- IPC nuevo en `src/main/ipc/tickets.ts` (se registra en `main/index.ts`; se quitó el `ping` de la plantilla):
  - `personal:buscar`: cédula → grado, nombres y reparto. No devuelve el teléfono.
  - `tickets:registrar`: inserta en `tickets`. La base pone el número, el estado PENDIENTE y la fecha y hora. Revalida la cédula y la descripción.
- `preload`: `window.api.buscarPersona` y `window.api.registrarTicket`, con tipos `Persona`, `TicketRegistrado` y `Api` en `preload/index.d.ts`.
- `pages/usuario/NuevoTicket.tsx`:
  - Cédula validada con `validarCedula` y botón Buscar (o Enter).
  - Grado, nombres y reparto bloqueados.
  - Descripción de hasta 1000 caracteres.
  - Doble confirmación: casilla "Revisé que los datos…" y luego un diálogo con el resumen.
  - Al guardar muestra "Ticket N.º 001 registrado" con la fecha y la hora.
- Verificado: `npm run typecheck` pasa, `eslint src` 0 errores, `npm run dev` arranca.

### 2026-10-15 - Tablas de tickets en `HelpDesk` (PC de la compañera)
- Nueva migración `db/001_tickets.sql`. Es el diseño de `pruebas/db/prueba2.sql` pasado a `public`, con comentarios:
  - `migraciones`: registra `001_tickets`.
  - `estados`: PENDIENTE, EN ATENCIÓN, SOLUCIONADO y ANULADO.
  - `tecnicos`: cédula opcional enlazada a `personal`, pensada para el login de la Fase 2.
  - `tickets`: id identity (número del ticket), fechas `timestamptz`, índices por estado, cédula y fecha.
- Se aplicó en la base `HelpDesk` de esta PC. Las reglas se probaron dentro de una transacción que se deshizo: se bloquean anular sin motivo, solucionar sin técnico, la descripción vacía y una cédula que no existe.
- Ojo: un `ROLLBACK` no devuelve los números identity. Después de la prueba se usó `ALTER TABLE tickets ALTER COLUMN id RESTART WITH 1`, así que el primer ticket real será el 1.
- Sigue pendiente revisar los estados y los campos con el ingeniero. Si cambian, se hace una migración `002_...sql`; la 001 no se edita.

### 2026-10-15 - Base `HelpDesk` en la PC de la compañera (desde el Excel)
- PC de la compañera: PostgreSQL **17** (no 18). Se restableció la clave del usuario `postgres`: se habilitó `trust` por un momento y luego `pg_hba.conf` volvió a quedar igual al original. Respaldo en `pg_hba.conf.antes_cambio_clave`. La clave no se anota aquí.
- No había `HelpDesk.backup`. La base se armó así:
  - `CREATE DATABASE "HelpDesk"` y luego `db/schema.sql`.
  - Carga desde `Downloads\escalafon_personal_limpio.xlsx`, con un script de Node (exceljs + pg) en una transacción.
- Verificado: 38 repartos, 24 grados, 8.113 personas, 3.470 cédulas con su 0 inicial.
  - 7.173 personas tienen teléfono. 3 valores no válidos quedaron vacíos.
  - Este Excel es anterior al CSV corregido del 2026-10-12, por eso los teléfonos no coinciden exactamente con los conteos de esa entrada.
- `config.json` creado (no se sube a git).
- Ojo: en PowerShell 5.1, `psql -c 'CREATE DATABASE "HelpDesk"'` pierde las comillas y crea `helpdesk` en minúsculas. Usar un archivo `.sql` con `-f`.
- En esta PC también existe `helpdesk_fae`, una base de otra práctica que no se usa en el proyecto.

### 2026-10-15 - Menú principal del HelpDesk (compañera, semana 1)
- PC de la compañera: proyecto descargado como ZIP desde GitHub en `C:\HelpDesk-FAE\HelpDesk-FAE-main`. No tiene `.git`. `npm install` OK.
- `App.tsx`: se quitó la plantilla de electron-vite. Ahora tiene:
  - `ConfigProvider` de Ant Design en español (`es_ES`).
  - `HashRouter`, que funciona con `file://` en la app empaquetada.
  - Menú lateral: Registro (`/registro`, pantalla inicial), Atención, Consulta y Reportes.
- Pantallas nuevas vacías: `pages/admin/Atencion.tsx`, `Consulta.tsx` y `Reportes.tsx`. `pages/usuario/NuevoTicket.tsx` pasó a llamarse "Registro de ticket". Cada una anota en un comentario la semana del cronograma en la que se completa.
- Se borraron los archivos de la plantilla: `Versions.tsx`, `base.css`, `electron.svg` y `wavy-lines.svg`. `main.css` quedó solo con los estilos del menú. El título de la ventana es "HelpDesk TI".
- Verificado: `npm run typecheck` pasa, `npm run lint` 0 errores y 0 avisos, `electron-vite build` OK.

### 2026-10-15 - Campo de cédula con dígito verificador y búsqueda en la base (proyecto real)
- Desde casa no se subió nada; se siguió en la PC de la oficina.
- `src/shared/cedula.ts`:
  - `revisarCedula()` dice por qué falla: solo números, cuántos dígitos faltan, provincia 01-24 o dígito verificador (módulo 10). `validarCedula()` se mantiene.
  - `src/shared/` se agregó a `tsconfig.node.json` y `tsconfig.web.json`.
- Proceso principal:
  - `src/main/datos/personal.ts`: `buscarPersonaPorCedula()` une `personal`, `grados` y `repartos`.
  - `src/main/ipc/personal.ts`: handler `personal:buscar`. Vuelve a validar la cédula antes de consultar.
  - Se registra en `index.ts`; se quitó el `ping` de la plantilla.
- Preload: `window.api.buscarPersona(cedula)`, con su tipo en `index.d.ts`. Tipo `Persona` en `src/shared/tipos.ts`.
- Pantalla:
  - `CampoCedula.tsx`, un campo grande estilo banco:
    - Solo acepta números, máximo 10. Muestra el contador `n/10`.
    - Ícono rojo si la cédula no es válida, con el motivo.
    - Al tener 10 dígitos válidos busca solo en el escalafón: ícono verde si consta, ámbar si no consta. Si la base falla, muestra el error.
    - Si se cambia la cédula antes de que la base responda, ignora la respuesta vieja.
  - `NuevoTicket.tsx`: la cédula y los campos Nombres, Grado y Reparto, bloqueados.
  - `App.tsx`: se quitó la plantilla de electron-vite. Ahora es Ant Design en español, con una cabecera y NuevoTicket. El router con rutas por rol queda pendiente.
  - `main.tsx` ya no carga el CSS de la plantilla. Título de la ventana: "HelpDesk TI".
- Pruebas:
  - `npm test` (`vitest run src`): 6 de 6 en `src/shared/cedula.test.ts`, con cédulas inventadas, no reales.
  - `typecheck` y `lint` sin errores.
- Por ahora el proceso principal se conecta como `postgres` (`config.json`). El usuario limitado para el proyecto real queda pendiente.
- El usuario cambió el mensaje del dígito verificador a "No se pudo verificar, la cédula no es válida." y se actualizó la prueba.
- Se cerró el **diseño de tickets** con una sesión de preguntas por rondas (ver "Diseño acordado de tickets" arriba). Todavía no se implementa: se sigue revisando.
- VS Code: `.vscode/settings.json` oculta `node_modules`, `out`, `dist` y `.eslintcache` del explorador y de las búsquedas.
- **Rama `rosita`** (2 commits de Rosa, hoy 09:52 y 09:55), revisada sin unir:
  - Hizo el menú (Altas, Modificación, Consulta, Bajas, Reportes, Incidencias), Altas con `CampoCedula` que guarda el ticket, teléfono obligatorio, tablas propias y limpieza de la plantilla.
  - Diferencias con lo acordado: 4 estados, sin historial ni categorías, toca la base y el proceso principal.
  - Decisión: se mantienen los **nombres del menú del ingeniero**; Bajas queda pendiente. El **teléfono** se guarda en el escalafón solo si no tiene uno válido.
- **`CRONOGRAMA.md` reescrito:**
  - Prácticas del 5 oct al 11 dic, de 08:00 a 14:00 (6 h/día), 10 semanas y 282 h.
  - Fase 1 completa el **13 nov**. Piloto real y Fase 2 (si hay luz verde) del 16 nov al 4 dic. Documentación de la ESPE del 7 al 11 dic.
  - El 9 oct no se trabajó (confirmado). Por confirmar: si el 7 dic es feriado.
  - El texto del cronograma para el inge de la ESPE se dio en el chat; después se pasa a documento.
- Se acordó el **plan de instalación** (ver la sección "Plan de instalación"): dos instaladores, el servidor con PostgreSQL por dentro, y 3 candados contra 2 servidores en la misma red.
  - Al revisarlo se encontró que `electron-builder.yml` metería `config.json` y `pruebas/` en el `.exe`. Queda como pendiente, no urgente: todavía no se genera el `.exe`.

### 2026-10-13 - Historial de git reescrito
- Se corrigieron los mensajes de los commits (`git filter-branch` + `push --force-with-lease`).
- Cambiaron los códigos de los commits desde el segundo en adelante. **En la PC de casa, la primera vez no usar `git pull`:**
  1. `git status`: revisar que no haya cambios sin subir.
  2. `git fetch` y luego `git reset --hard origin/main`.

### 2026-10-13 - Pruebas separadas del proyecto
- Todo lo de pruebas va en la carpeta aislada **`pruebas/`** (`pruebas/HelpDesk_Prueba2/` y `pruebas/db/`). No se mezcla con el proyecto que se presenta a la empresa (`src/`, `db/`).
- Los archivos de `pruebas/` se subieron sin comentarios ni líneas en blanco, a pedido del usuario. Después de limpiarlos: `npm test` 6 de 6, y los 2 scripts SQL corren.
- Quedan fuera de git: `config.json`, `config-incluida.json` (claves), `node_modules` y `dist` (el `.exe`).

### 2026-10-13 - PC de la oficina conectada a GitHub + esquema `prueba2`
- PC de la oficina (`192.168.0.246`): `gh auth login`, remoto `origin` agregado y `main` sigue a `origin/main`. Está al día.
- En `D:` solo queda el proyecto `D:\HelpDesk_TI`. Las copias auxiliares (`HelpDesk`, `HelpDesk_TI_subir`) se movieron a `D:\viejos`.
- En esta PC no están el prototipo `HelpDesk_Prueba`, el esquema `prueba`, el usuario `helpdesk_app` ni `HelpDesk.backup`. Se hicieron en la otra PC.
- `npm run typecheck` pasa. `npm run lint`: 0 errores y 18 avisos de fin de línea (CRLF).
- Se creó el esquema **`prueba2`** en la base `HelpDesk` para diseñar las tablas nuevas sin tocar `public`. Para quitarlo: `DROP SCHEMA prueba2 CASCADE;`
- `pruebas/db/prueba2.sql` (en una transacción) crea:
  - `migraciones`, con `001_tablas_iniciales` registrada.
  - `estados`: PENDIENTE, EN ATENCIÓN, SOLUCIONADO, ANULADO.
  - `tecnicos`.
  - `tickets`: id identity, que se muestra como 001; `timestamptz`; FK a `public.personal`.
- Reglas comprobadas con inserts de prueba (luego revertidos, id reiniciado a 1):
  - Rechaza la descripción vacía y las cédulas que no están en `personal`.
  - ANULADO exige motivo. SOLUCIONADO exige técnico y solución.
  - `prueba2.tickets` queda vacía.
- **Prueba de red 2**:
  - `pruebas/db/prueba2_red.sql`:
    - Crea el usuario `helpdesk_app` si no existe. Si ya existe, como en la otra PC, conserva su clave.
    - Permisos: SELECT, INSERT y UPDATE en tickets; sin DELETE. De `personal` solo ve cédula, nombres, grado y reparto, sin teléfono.
    - Triggers: `actualizado_en` y aviso `pg_notify('prueba2_tickets')`. Agrega un técnico de prueba y registra la migración `002_red_y_avisos`.
  - App `pruebas/HelpDesk_Prueba2/`, en Electron + `pg` con JS plano:
    - Registro por cédula con datos bloqueados y confirmación.
    - Lista en vivo y acciones Atender, Solucionar y Anular con motivo. Ctrl+N abre otra ventana.
    - Botón **Servidor…** para cambiar la IP.
    - `config.json` va junto al proyecto o junto al `.exe` portable; no se sube a git.
  - `npm test`: 5 de 5 pasan.
    - 50 tickets a la vez sin números repetidos.
    - El aviso llega a otra conexión.
    - Atender → solucionar, y después ya no se puede anular.
    - Anular exige motivo.
    - `helpdesk_app` no puede borrar ni ver teléfonos.
    - Al final borra sus tickets y reinicia la numeración.
  - npm 11 bloquea los scripts de instalación: se aprobó `electron` (`allowScripts` en `package.json`).
  - `eslint.config.mjs` ignora `pruebas/`.
  - Simplificada a pedido del usuario: solo **Problema** + **Registrar ticket** + lista con la PC de origen. Usa la tabla `prueba2.red_prueba`, sin cédula; aviso por el canal `prueba2_red`. `npm test`: 4 de 4.
  - `.exe` portable: `pruebas\HelpDesk_Prueba2\dist\Para la otra PC\`, junto con su `config.json` (host `192.168.0.246`).
  - Servidor (PC de la oficina, `192.168.0.246`):
    - `listen_addresses = '*'` (ya estaba).
    - `pg_hba.conf`: `host HelpDesk helpdesk_app 192.168.0.0/24 scram-sha-256`. Respaldo en `pg_hba.conf.antes_prueba2`.
    - Regla de firewall "PostgreSQL HelpDesk Prueba2 (red oficina)": TCP 5432, solo desde `192.168.0.0/24`.
    - Probada la conexión por la IP de red: OK.
  - **Simular 2 PCs en una:** `pruebas\HelpDesk_Prueba2\Abrir 2 PCs.bat` abre 2 procesos separados.
    - PC-1 por `127.0.0.1`; PC-2 por `192.168.0.246`, la IP de red.
    - Cada uno en media pantalla. Opciones: `--equipo`, `--servidor` y `--lado`.
    - Verificado en `pg_stat_activity`: hay 2 conexiones `LISTEN`, una desde cada dirección.
    - El usuario registró un ticket desde cada "PC" y cada uno llegó a la otra.
  - Corregido: `renderer.js` volvía a declarar `api`, que ya expone el preload. La pantalla no arrancaba y se quedaba en "Conectando…".
  - **Estados** en `red_prueba`: PENDIENTE → EN PROCESO → ARCHIVADO.
    - También se puede archivar directo desde PENDIENTE. No se retrocede.
    - `helpdesk_app` solo puede cambiar la columna `estado`.
    - El aviso también sale al cambiar de estado.
    - En pantalla: etiqueta de color, botones y filtros con contador.
    - `npm test`: 5 de 5.
  - Laptop por Wi-Fi (`192.168.0.248`): `Test-NetConnection 192.168.0.246 -Port 5432` da True, pero la app no conectaba. En el log no había ningún intento de login. Causa probable: `config.json` no estaba junto al `.exe`.
  - **Búsqueda automática** (`src/buscar.js`):
    - Orden de búsqueda: primero la última IP, luego `127.0.0.1`, luego las redes /24 de la PC (las reales primero), con 64 a la vez y 500 ms por intento.
    - Valida cada candidato entrando con las credenciales y comprobando que exista `prueba2.red_prueba`.
    - Se lanza tras 2 fallos seguidos, cada ~30 s si no aparece el servidor, o con el botón **Buscar servidor**. Guarda la IP encontrada.
    - El `.exe` lleva `src/config-incluida.json` (credenciales sin IP; está en `.gitignore`). Ya no necesita `config.json` al lado.
    - El motivo del error se ve escrito bajo la cabecera.
    - Probado: el `.exe` solo, con IP falsa `192.168.0.250`, encontró el servidor y se conectó. `npm test`: 6 de 6.
  - **Probado en 2 PCs reales de la oficina: FUNCIONA.**
    - La laptop por Wi-Fi (`192.168.0.248`) encontró sola el servidor `192.168.0.246` y se conectó.
    - Registró tickets que llegaron a las otras ventanas, y el cambio de estado también.

### 2026-10-12 - Subido a GitHub
- Repo privado `Christopher-Armas/HelpDesk-FAE`. Push de `main` con 2 commits: proyecto inicial + bitácora/cronograma/arreglo de cédula.
- En otra PC: `git clone https://github.com/Christopher-Armas/HelpDesk-FAE.git`, copiar `config.example.json` como `config.json`, `npm install`.

### 2026-10-12 - Cronograma
- Se creó `CRONOGRAMA.md`. Trabajo en pareja con demo al ingeniero cada viernes.
  - **Fase 1**, proyecto básico: 7 semanas, del 13 oct al **27 nov 2026**.
  - **Fase 2**, si el ingeniero la pide (login individual, roles, panel de control): diciembre en adelante.
  - Horario: lunes a viernes en la mañana (unas 4 h). Feriados del 2 y 3 de noviembre considerados: la semana 4 es más corta.

### 2026-10-12 - Búsqueda automática del servidor + instalador 0.2.0
- `src/buscar.js`: si la app no conecta 2 veces seguidas, recorre las redes /24 de la PC (puerto 5432).
  - Orden: primero la red de la última IP conocida, luego las redes reales, al final las virtuales.
  - Valida cada candidato entrando con las credenciales de `config.json` y comprobando que exista `tickets`.
  - Si lo encuentra, guarda la IP nueva y se reconecta sin reiniciar. Si no, reintenta y vuelve a buscar cada 30 s.
- UI: estado amarillo "Buscando el servidor en la red…" y botón **Servidor… → Buscar en la red**.
- La escucha ahora tiene un límite de 5 s por intento de conexión; antes, con una IP inexistente, Windows tardaba unos 21 s.
- Probado con el `.exe` empaquetado y una IP falsa (`192.168.1.250`): encontró `192.168.1.82` en unos 16 s y se conectó solo.
- Pruebas: 8 de 8 pasan (se agregó `test/buscar.test.js`).
- Instalador nuevo: `dist\HelpDesk Prueba Setup 0.2.0.exe`. Se instala encima del 0.1.0.
- Corrección: la config de la app instalada está en `%APPDATA%\helpdesk-prueba\config.json`.
- Ojo: `npm test` crea unos 100 tickets "Prueba …". Después se limpian con `DELETE FROM prueba.tickets WHERE titulo LIKE 'Prueba %'` (como `postgres`).

### 2026-10-12 - Prueba en 2 PCs reales: FUNCIONA
- PC servidor (laptop, `192.168.1.82`) y PC de escritorio (`192.168.1.3`) con el `.exe` instalado, ambas conectadas a la base `HelpDesk`.
- El ticket 001 creado en una PC apareció automáticamente en la otra, y el cambio de estado también.
- Queda demostrado el requisito del instructor: varias PCs, una sola base, avisos en tiempo real con LISTEN/NOTIFY.

### 2026-10-12 - Instalador del prototipo y servidor en red
- Instalador NSIS: `D:\HelpDesk_TI\HelpDesk_Prueba\dist\HelpDesk Prueba Setup 0.1.0.exe` (~90 MB).
  - Acceso directo en el escritorio y en el menú Inicio.
  - Lleva `config-instalador.json` con host `192.168.1.82`.
- La app instalada guarda su config en `%APPDATA%\helpdesk-prueba\config.json`. El botón **Servidor…** cambia la IP y reinicia.
- Servidor (esta PC, Wi-Fi `192.168.1.82`):
  - Línea en `pg_hba.conf`: `host HelpDesk helpdesk_app 192.168.1.0/24 scram-sha-256`. Respaldo en `pg_hba.conf.antes_multipc`.
  - Se recargó con `pg_reload_conf()` y se probó la conexión por la IP de red: OK.
- Regla de firewall "PostgreSQL HelpDesk (red local)" creada por el usuario: TCP 5432, solo desde 192.168.1.0/24.

### 2026-10-12 - Prototipo multi-PC (Tarea 1 del instructor)
- Carpeta aparte, sin tocar el proyecto real: `D:\HelpDesk_TI\HelpDesk_Prueba`.
- Stack: Electron + `pg`, JS plano sin React, con sandbox y contextIsolation. Pantalla con "Crear ticket" y lista de tickets.
- Base `helpdesk_prueba`:
  - Tabla `tickets` con `id GENERATED ALWAYS AS IDENTITY` y `creado_en timestamptz`.
  - Trigger con `pg_notify('tickets_cambios')`.
- Proceso principal: una conexión dedicada con `LISTEN` (reconecta cada 3 s) que reenvía los avisos por IPC a las ventanas.
- `config.json` va junto al .exe; la plantilla es `config.example.json`. Usuario limitado `helpdesk_app` con solo SELECT, INSERT y UPDATE.
- README con los pasos para 2 PCs: `listen_addresses`, `pg_hba.conf`, firewall 5432 y la IP en el config de la PC B.
- Usa la base `HelpDesk`, pero en el esquema aparte **`prueba`** (`prueba.tickets`), sin tocar `personal`, `grados` ni `repartos`. Para quitarlo: `DROP SCHEMA prueba CASCADE;`
- Se restableció la clave del usuario `postgres` en esta PC (ver con el usuario; no se anota aquí). `pg_hba.conf` quedó igual al original.
- Base `HelpDesk` creada y restaurada desde `HelpDesk.backup` (lo corrió el usuario). Verificado: 38 repartos, 24 grados, 8.113 personas, cédulas con su 0.
- El usuario borró a propósito las bases de prueba `helpdesk_ti` y `espe_itiv`. En esta PC `HelpDesk` es la única base del proyecto.
- `preparar-base` corrido: usuario `helpdesk_app` creado y esquema `prueba` listo. **`npm test`: 5 de 5 pasan** (100 tickets concurrentes sin repetir; NOTIFY llega a la otra conexión; no puede borrar).
- Verificado: `helpdesk_app` no puede leer `public.personal`. Tickets de prueba borrados (`TRUNCATE ... RESTART IDENTITY`), así que la app empieza en 001.
- Pruebas: formato 001 y título vacío pasan. Las 3 de base de datos (sin números repetidos con 100 inserts concurrentes, NOTIFY llega a la otra conexión, el usuario limitado no puede borrar) **esperan a que se corra `preparar-base`**.

### 2026-10-12 - Arreglo en validación de cédula
- `src/renderer/src/utils/cedula.ts`: se eliminó `if (Number(cedula[2]) >= 6) return false`.
  - Guayas ya emite cédulas `096…` y en el escalafón hay 3 así.
  - Con el cambio, las **8.113 cédulas** del escalafón pasan la validación.
- Pendiente: la provincia `30` (ecuatorianos registrados en el exterior) sigue rechazada; en el escalafón no hay ninguna.

### 2026-10-12 - Bitácora creada
- Se creó `BITACORA.md` en la raíz del proyecto, con la regla de leer y actualizar la bitácora en cada sesión.

### 2026-10-11/12 - Limpieza del escalafón de personal
- Se validó el CSV del escalafón contra el Excel oficial `escalafonPersonal 22-DIC-2025(2).xlsx`: **las 8.113 cédulas coinciden**.
- Se restauraron los ceros iniciales: 3.470 cédulas pasaron de 9 a 10 dígitos. Todas pasan el módulo 10 y no hay duplicadas.
- Teléfonos normalizados desde el Excel: 7.084 celulares (`09…`, 10 dígitos), 79 fijos (`0X…`, 9 dígitos), 945 vacíos.
  - Se corrigió la `O` usada como cero, espacios, guiones y letras.
  - Se vaciaron valores basura: `SN`, `S/N`, `NA`, `-1`, `0000000`.
- Se quitaron espacios dobles en 4 nombres.
- Archivo final: `C:\Users\Administrator\Downloads\escalafon_personal_corregido.csv`.
  - Columnas `reparto;grado;nombres;sexo;cedula;telefono`. Separador `;`, UTF-8 sin BOM, con encabezado.
  - Los Excel de origen están en `Downloads\exel\`.
- **Ojo:** Excel oculta los ceros al abrir el CSV. **No guardarlo desde Excel.** Revisarlo con el Bloc de notas.
- Para recargar `personal` desde el CSV, respetando el esquema normalizado:
  ```sql
  CREATE TEMP TABLE carga (reparto text, grado text, nombres text, sexo text, cedula text, telefono text);
  \copy carga FROM 'C:/Users/Administrator/Downloads/escalafon_personal_corregido.csv' WITH (FORMAT csv, DELIMITER ';', HEADER true, ENCODING 'UTF8')
  INSERT INTO repartos (nombre) SELECT DISTINCT reparto FROM carga ON CONFLICT (nombre) DO NOTHING;
  INSERT INTO grados   (nombre) SELECT DISTINCT grado   FROM carga ON CONFLICT (nombre) DO NOTHING;
  INSERT INTO personal (cedula, nombres, sexo, telefono, reparto_id, grado_id)
  SELECT c.cedula, c.nombres, c.sexo, NULLIF(c.telefono, ''), r.id, g.id
  FROM carga c JOIN repartos r ON r.nombre = c.reparto JOIN grados g ON g.nombre = c.grado
  ON CONFLICT (cedula) DO UPDATE SET nombres = EXCLUDED.nombres, sexo = EXCLUDED.sexo,
    telefono = EXCLUDED.telefono, reparto_id = EXCLUDED.reparto_id, grado_id = EXCLUDED.grado_id;
  ```

### 2026-11-20 - Celdas en la hoja editable del ticket
- A pedido del usuario se recuperan bordes y celdas alineadas para datos del solicitante y equipo en NuevoTicket.css.
- Se conservan los campos celestes de llenado, encabezado institucional y flujo de registro. Se enmarcan los bloques del técnico y problema.
- Vista previa del componente real con datos ficticios revisada visualmente. Cambio de estilos; sin modificaciones de base de datos ni del PDF impreso.
