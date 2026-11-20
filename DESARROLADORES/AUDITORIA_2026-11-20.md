# Auditoría de HelpDesk TI - 20 de noviembre de 2026

PC de casa. Base de comparación: `7f225383ed54cc8fdc5906e48152830296fe4fd6`, igual a `origin/main` después de consultar el remoto. Se revisó el código actual y, en particular, los 24 archivos de código modificados sin commit por la revisión anterior.

## Resultado

Las 127 pruebas existentes de `src/`, las 133 pruebas de migraciones en una base ficticia, TypeScript y la compilación de producción pasan. No se encontró una regresión demostrada que impida abrir la aplicación o completar los casos cubiertos por esas pruebas. Sí se reprodujo una regresión en el ocultamiento de correos del registro. También se identificaron problemas anteriores de autorización, TLS y manejo de errores de descarga, además de dependencias con avisos de seguridad.

Pasar estas comprobaciones no demuestra que todos los flujos de la aplicación funcionen: faltan pruebas de interfaz y de varias PCs. Los hallazgos descritos abajo necesitan atención aunque los analizadores no los señalen.

## Hallazgos reproducidos

### 1. Alta - Acciones sobre tickets sin exigir una sesión

Referencias: `src/main/ipc/atencion.ts:63`, `src/main/ipc/atencion.ts:66`, `src/main/ipc/modificacion.ts:33` y `src/main/ipc/modificacion.ts:48`.

Los handlers de tomar y solucionar tickets, corregir trabajos y guardar cambios de tickets abiertos no llaman a `exigirSesion()`. El filtro de `ipcSeguro.ts` valida el origen de la pantalla, pero no comprueba quién inició sesión. Estas funciones permanecen expuestas en el preload desde la pantalla de entrada y después de cerrar sesión.

Se ejecutaron los callbacks reales de `atencion:tomar` y `modificacion:corregir` con la capa de datos sustituida por un registro de llamadas y una sesión ausente. Ambos llegaron a la operación de datos sin rechazo. No se cambiaron tickets. Evidencia: `pruebas/auditoria-2026-11-20/permisos.json` y `comprobar_permisos.cjs`.

Impacto: una llamada desde código que se ejecute en el renderer propio puede modificar tickets sin haber iniciado sesión. Esto no demuestra acceso remoto directo desde una página cualquiera: la validación del remitente sigue activa. La autorización debe comprobarse también en cada operación del proceso principal.

Propuesta: exigir sesión en las operaciones protegidas y comprobar los permisos requeridos por cada acción. Añadir casos que rechacen esas llamadas antes de iniciar sesión y después de cerrarla. Estas omisiones ya existen en `HEAD`; no las introdujeron los cambios locales auditados.

### 2. Alta - Configuración y búsqueda automática incompatibles con servidores que exigen TLS

Referencias: `src/main/configuracionInicial.ts:66`, `src/main/configuracionInicial.ts:106`, `src/main/conexion.ts:31` y `src/main/buscarServidor.ts:41`.

La conexión normal soporta certificados mediante `configuracion.ts`, pero el asistente inicial crea el cliente de PostgreSQL sin `ssl` y guarda una configuración sin certificado. El redescubrimiento de servidor tampoco transmite `configDb.ssl`: entrega únicamente base, usuario, contraseña y puerto.

Esto contradice el despliegue previsto por `db/servidor/seguridad_servidor.ps1`, que convierte las conexiones de red en `hostssl`. En ese despliegue, el asistente no conecta y una PC con TLS no recupera automáticamente el servidor si cambia de IP. Además, el error de falta de cifrado se presenta como un problema de permisos de red.

Se ejecutó `probarConexion()` con un cliente simulado que exige TLS y se activaron tres fallos consecutivos de la vigilancia de conexión. Ambos caminos omitieron `ssl`. Evidencia: `modulos.json`, apartados `configuracionTls` y `redescubrimientoTls`, y `comprobar_modulos.cjs`. No se inspeccionó ni modificó la configuración real de PostgreSQL de esta PC; el impacto es condicional a exigir TLS.

Propuesta: reutilizar la configuración TLS y la autoridad de confianza en ambos caminos, facilitar la selección del certificado en el asistente y distinguir los errores de cifrado. No resolverlo desactivando la verificación del certificado. Los caminos afectados ya existían en `HEAD`.

### 3. Alta - Dependencias con avisos de seguridad publicados

Referencias: `package.json:47`, `package-lock.json` y `pruebas/auditoria-2026-11-20/npm-audit.json`.

La consulta actual a npm informa 16 paquetes afectados: 2 de severidad alta y 14 moderada, sin críticos. Son paquetes afectados, no necesariamente 16 fallos independientes ni explotables en esta aplicación.

- `electron` resuelve a `39.8.10` y recibe varios avisos sobre aislamiento, orígenes y certificados. Aunque figure como dependencia de desarrollo, Electron forma parte del programa distribuido. Los bloqueos de navegación, ventanas nuevas, Node y el sandbox reducen algunas superficies, pero no equivalen a actualizar el runtime.
- `extract-zip` resuelve a `2.0.1`: avisos de escritura fuera del destino al extraer archivos con enlaces. Su uso pertenece principalmente a la cadena de instalación y construcción; no se demostró una explotación desde los tickets.
- Los moderados incluyen dependencias de ESLint, empaquetado y ExcelJS. Algunos resultados se propagan desde la misma dependencia transitiva.

Propuesta: preparar una actualización controlada del runtime y las dependencias afectadas, revisar la compatibilidad y repetir las comprobaciones y las pruebas del instalador. `npm audit` propone también cambios de versión mayor y algunos retrocesos de paquetes; no se deben aplicar automáticamente. No se ejecutó `npm audit fix` ni se modificaron los archivos de dependencias. Estos paquetes ya estaban en `HEAD`.

### 4. Media - Un error de escritura puede dejar la actualización pendiente indefinidamente

Referencias: `src/main/actualizador.ts:95`, `src/main/actualizador.ts:108` y `src/main/actualizador.ts:113`.

La descarga crea un `WriteStream` sin manejar su evento `error`. Si `write()` devuelve `false`, espera únicamente `drain`; el cierre espera el callback de `end()`. Cuando el disco se llena o falla la escritura, el stream puede emitir `error` sin emitir `drain` y la promesa de instalación queda pendiente. El indicador `ocupado` no se libera mientras esa operación no termina.

Se ejecutó el handler real de instalación con un stream ficticio que falla con `ENOSPC`. El resultado fue un error global y una promesa que seguía pendiente después del fallo. No se descargó ni ejecutó un instalador y no se escribió en una ruta real de actualización. Evidencia: `modulos.json`, apartado `actualizacionSinEspacio`.

Propuesta: propagar los errores del stream mediante una operación que resuelva o rechace de manera definida, limpiar el archivo incompleto y liberar el estado de instalación. Añadir un caso de disco lleno y otro de escritura denegada. El problema ya existe en `HEAD`.

### 5. Media - Regresión en el ocultamiento de correos del registro

Referencia: `src/shared/registroErrores.ts:40`.

El nuevo recorrido descarta el candidato completo cuando encuentra una etiqueta vacía entre puntos. Para un texto como `tecnico@ejemplo.test..otro`, la versión anterior devuelve `[correo]..otro`, mientras que la actual deja visible todo el texto. Un mensaje con ese sufijo puede conservar una dirección que antes se ocultaba.

Es una regresión introducida por los cambios locales. Afecta la promesa de que los registros se puedan entregar a soporte con las direcciones ocultas; no impide operar los tickets. Evidencia: `comparacion.json`, apartado `registros`, generado ejecutando tanto el módulo de `HEAD` como el actual.

Propuesta: conservar el ocultamiento del prefijo de dirección reconocible cuando aparece puntuación o una etiqueta inválida después, y añadir el caso como prueba de regresión. No se modificó el módulo durante la auditoría.

## Comprobación de los cambios anteriores

- Los cambios con `void` conservan la ejecución de las llamadas. `void` no maneja por sí mismo los rechazos; se revisaron los manejadores internos de las llamadas modificadas, incluyendo cargas, logos, búsquedas e impresión.
- Los manejadores añadidos al arranque, carga de ventana, zoom y vigilancia de conexión no produjeron errores de tipos ni de compilación.
- La máscara `0xffffff00` conserva el valor de la máscara mínima `/24` anterior. Las pruebas de búsqueda del servidor pasan.
- La reescritura de los formatos de informe pasa las pruebas existentes. No se realizó una comparación visual de los PDF ni de la campana convertida en botones.
- Las validaciones de plantilla no son idénticas a las anteriores. En 15.000 direcciones IPv4 generadas de forma determinista hubo 4.450 diferencias, por octetos con ceros iniciales que ahora se aceptan. PostgreSQL aislado aceptó el ejemplo `188.94.096.42` y lo normalizó a `188.94.96.42`; no se clasificó esa diferencia como fallo de almacenamiento.
- Los ejemplos iniciales de correos con puntos al final también eran aceptados por la validación anterior. No se atribuyó ese comportamiento a esta revisión. El correo con un punto al inicio del dominio ahora se rechaza.

## Herramientas y resultados

| Comprobación | Resultado | Evidencia |
|---|---|---|
| TypeScript principal y renderer | Pasa | `typecheck.log` |
| Vitest de `src/` | 127 de 127 pasan, 22 archivos | `vitest.log` |
| Migraciones 001 a 047 | 133 de 133 pasan, PostgreSQL 18.6 aislado | `migraciones-icu.log` |
| Compilación de Electron y React | Pasa; aviso por tamaño del bundle | `compilacion.log` |
| ESLint sin caché | 0 errores; 25.773 avisos de Prettier | `eslint.json` |
| Semgrep Community | 74 reglas, 161 archivos, 0 hallazgos | `semgrep.json` |
| Gitleaks del historial | 244 commits, 0 hallazgos | `gitleaks-historial.json` |
| Gitleaks del código actual | 0 hallazgos en la copia de los archivos de código versionados | `gitleaks-actual.json` |
| npm audit | 16 paquetes afectados: 2 altos, 14 moderados | `npm-audit.json` |
| Squawk | 386 avisos en 44 archivos de migraciones y permisos | `squawk.json` |
| SQLFluff PostgreSQL | 1.753 observaciones en 50 archivos SQL | `sqlfluff-completo.json` |
| SonarQube local, nuevo análisis | 0 bugs, 0 code smells, 1 alerta CSP; gate en ERROR por cobertura no importada | `sonar-metricas-final.json`, `sonar-gate-final.json` |
| Diferencias de Git | Sin errores de espacios | `diff-check.log` |

Las evidencias están bajo `pruebas/auditoria-2026-11-20/`. Semgrep descargó reglas públicas de TypeScript, React y Node; ejecutó el motor local con métricas desactivadas. El paquete de reglas `p/electron` no existía y devolvió 404: se descartó esa configuración y se repitió el análisis completo con las otras tres. No hubo cobertura de reglas específicas de Electron por ese paquete. npm audit consultó el registro con el árbol de dependencias. SonarQube recibió el análisis en `localhost`, con token temporal revocado al terminar.

Los avisos de ESLint son de formato, por ejemplo finales de línea CRLF. No se reformateó el proyecto. Las observaciones SQL tampoco representan miles de bugs: predominan formato, nombres y recomendaciones conservadoras sobre migraciones. Squawk solicita límites de espera de bloqueos y ejecución; conviene establecerlos para futuros despliegues sobre datos reales, con respaldo y planificación.

Los tres errores de parseo de Squawk y el de SQLFluff se concentran en `usuario_app.sql`, por la sintaxis propia de psql (`:'clave'`, `\if` y `\gset`). No se interpretaron como errores confirmados de PostgreSQL. Ese script de permisos no se ejecutó completo en esta auditoría. El segundo análisis de SQLFluff incluyó también la migración 031, que el primer intento omitía por tamaño.

SonarQube conserva `Web:S7039` por `style-src 'unsafe-inline'`. Esa política ya estaba en `HEAD` y la revisión anterior añadió un comentario explicativo. Requiere revisar estilos y compatibilidad antes de endurecerla. El 0 % de cobertura mostrado significa que no se importó un informe de cobertura; no significa que las 260 pruebas ejecutadas hayan fallado. El análisis excluyó los archivos de pruebas y no debe compararse directamente con recuentos anteriores que los incluían.

## Aislamiento, integridad y límites

Se registró el hash SHA-256 de 298 archivos versionados y se guardó el parche inicial. Antes de redactar este informe, todos conservaban su contenido inicial. Al cerrar, la única modificación adicional prevista sobre archivos versionados es la entrada de esta auditoría en `BITACORA.md`; se añaden este informe y las evidencias de pruebas. No se corrigió código de producción, se cambiaron dependencias, se aplicaron migraciones a la base real ni se publicaron commits.

La base de prueba se creó dentro de `pruebas/auditoria-2026-11-20/`, escuchó solamente en `127.0.0.1:55439` y recibió 100 personas ficticias. Se reutilizó la suite existente con las rutas de configuración e imágenes adaptadas en una copia. La primera ejecución con locale C dio seis diferencias de mayúsculas con tildes y una ruta de imagen ausente; corregido el entorno de prueba con ICU español y las imágenes, las 133 pruebas pasaron. Esos fallos iniciales no se atribuyeron al programa. El servidor temporal se detuvo al terminar y se retiraron sus archivos de datos.

No se abrió ni manejó la interfaz del usuario ni se probó el instalador, la actualización instalada, una restauración real o la concurrencia entre PCs. Los ensayos de permisos, TLS y error de escritura ejecutan el código real con dependencias simuladas; documentan esos caminos y no sustituyen una prueba completa de despliegue. Gitleaks revisó historial y archivos de código, no los archivos privados de configuración ni las claves del usuario.

Orden propuesto de corrección: autorización de tickets, compatibilidad TLS, revisión de dependencias, manejo del stream de actualización y regresión de ocultamiento de correos. Cada cambio necesita su caso de regresión y una revisión de alcance antes de incorporarlo.

## Seguimiento posterior - Base local desactualizada

Al abrir el panel, la base local real reprodujo PostgreSQL 42883 por funciones de la migracion 041 ausentes. Se consulto con autorizacion y se comprobo que solo tenia 001-039. Esto no fue detectado por la suite anterior, que crea todas las migraciones en una base ficticia.

Christopher eligio usar el respaldo de la oficina publicado en GitHub el 16 de noviembre. Se verifico el archivo, se restauro en una base separada, se aplicaron 044-047 mas permisos y se comprobaron las consultas reales del panel como helpdesk_app. La base activa HelpDesk tiene 316 equipos, 9 tickets y 001-047. La base local anterior se conserva como `HelpDesk_casa_antes_20261120_1795154463265`, con sus 270 equipos y 27 tickets, ademas del respaldo verificado en disco. Se reinicio la aplicacion. Los conteos se verificaron despues de la activacion; no se hizo una comprobacion visual del panel iniciando sesion. Los hallazgos de codigo del informe siguen pendientes.
