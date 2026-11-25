# Seguridad del HelpDesk TI (estado al 2026-11-24)

Documento interno. La version para la entrega es el capitulo 19 del manual tecnico
(`documentos/generador/manual_tecnico.js`), que solo cuenta lo implementado. Aqui va todo, con
los pendientes que hay que cerrar antes de entregar. Cada medida se comprobo en el codigo de la
version 1.0.7 (`main` en `bccbbaf`).

## Implementado

### Acceso y cuentas
| Medida | Donde |
|---|---|
| Roles administrador, tecnico y usuario solicitante | 017, 032, 049, 050; `src/main/sesion.ts` |
| Claves con bcrypt (`gen_salt('bf', 10)`); la app no puede leerlas, solo verificarlas | 017, 018, 032, 049 |
| Reglas de clave segura en la base (8+, mayuscula, minuscula, numero, sin espacios, distinta de la anterior) | 032 `revisar_clave_segura` |
| 5 intentos fallidos bloquean 5 minutos; el administrador desbloquea | 032 |
| Clave temporal de cambio obligatorio | 018, 032, 049 |
| Registro de ingresos (entrada, fallido, salida, PC), 12 meses | 023 `registrar_ingreso` |

### Base de datos
| Medida | Donde |
|---|---|
| Cuenta limitada `helpdesk_app`: funciones `SECURITY DEFINER` y lecturas permitidas; sin acceso a claves ni a `administradores` | `db/migraciones/usuario_app.sql` |
| Reglas del negocio en funciones de PostgreSQL | migraciones 001 a 054 |
| `postgres` solo desde el propio servidor; `helpdesk_app` desde la red de la oficina (`192.168.0.0/24`, scram-sha-256) | `pg_hba.conf` de la oficina |
| TLS 1.2+ con CA propia, `hostssl` y SCRAM-SHA-256 | `db/servidor/seguridad_servidor.ps1` (**no aplicado aun en la oficina**, ver pendientes) |

### Programa instalado
| Medida | Donde |
|---|---|
| `sandbox`, `contextIsolation`, sin `nodeIntegration`, ventanas emergentes bloqueadas | `src/main/index.ts` |
| CSP: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:` | `src/renderer/index.html` |
| Validacion del remitente de cada IPC | `src/main/ipcSeguro.ts` |
| `exigirAdministrador` en funciones de administracion | `src/main/ipc/*` |
| Permisos centrales por canal (lista de permitidos): sin sesion solo los canales del ingreso; el usuario solicitante solo los suyos; todo lo demas exige sesion de tecnico o administrador, tambien los canales nuevos | `src/main/permisosIpc.ts` (desde el 2026-11-20), aplicado en `manejar` de `ipcSeguro.ts`; pruebas en `src/main/permisosIpc.test.ts` |
| Fusibles: sin runAsNode, sin NODE_OPTIONS, sin inspect, integridad del asar, solo desde asar, cookies cifradas | `electron-builder.yml` |
| Bloqueo de teclas de desarrollo y menu en el instalado | `src/main/bloqueos.ts` |
| Clave de conexion cifrada con safeStorage (DPAPI) en `%APPDATA%\helpdesk-ti\config.json` | `src/main/configuracion.ts` |
| Instalador con lista cerrada (sin config, claves, respaldos ni datos) | `electron-builder.yml` `files` |
| Registro de errores sin datos personales (tapa cedulas, telefonos, correos) | `src/shared/registroErrores.ts` |

### Respaldos
| Medida | Donde |
|---|---|
| 2 respaldos diarios (10:00 y 13:30), AES-256-CBC, PBKDF2-SHA256 200 000, HMAC-SHA256, frase con DPAPI, 30 dias | `db/respaldos/respaldo.ps1`, `cifrado.ps1`, tarea "HelpDesk - Respaldo diario" |
| Copia externa a USB con comprobacion | `copiar_a_usb.ps1`, Backup y restauracion |
| Restauracion en base aparte, con confirmacion; la base anterior se conserva renombrada | `asistente_restaurar.ps1` |
| Prueba de restauracion cada 4 semanas | tarea "HelpDesk - Prueba de restauracion" (activa en la oficina) |
| Revision de la PC antes de usar backup o restauracion | `revisar.ps1`, `src/shared/revisionRespaldo.ts` |

### Actualizaciones
| Medida | Donde |
|---|---|
| Firma Ed25519 de "helpdesk-ti, version, SHA-256"; cada PC verifica antes de instalar | `src/main/firmaActualizacion.ts`, `actualizador.ts`, 047 |
| Clave privada cifrada con frase, fuera del proyecto (`D:\HelpDesk_firma` y la USB en `E:\HelpDesk_firma`). La primera clave se crea con `scripts/crear_clave_firma.mjs` (desarrollo); la del 2026-11-19 se abandono por frase olvidada y quedo en `clave_vieja_del_2026-11-19` | `scripts/crear_clave_firma.mjs` |
| Rotacion de clave desde la app (055): la clave vigente firma la nueva (`helpdesk-ti|clave|<pem>`); cada PC sigue la cadena desde la clave del programa y verifica las versiones con la ultima valida. Filas falsas se ignoran; la clave anterior deja de servir para publicar. `helpdesk_app` solo registra por `registrar_clave_firma` | `db/migraciones/055_rotacion_clave_firma.sql`, `claveVigenteDeLaCadena`, `cambiarClaveFirma` |
| Claves documentadas sin valores (manual tecnico 19.7) y Hoja de claves para llenar a mano y entregar en sobre cerrado | `documentos/generador/hoja_claves.js` (la hoja se genera fuera del repositorio) |
| Para publicar: la clave se guarda una vez en la PC del administrador, cifrada con safeStorage asincrono (DPAPI) en `%APPDATA%\helpdesk-ti\firma-actualizaciones.dat`; despues basta la sesion de administrador. El instalador y el .pem elegidos los recuerda el proceso principal (la pantalla no puede mandar rutas). Subida de 4 partes a la vez | `src/main/actualizador.ts` |
| Ver y cambiar la frase del .pem (o copia nueva si se olvido) con la sesion de administrador. La frase se guarda cifrada con DPAPI en `%APPDATA%\helpdesk-ti\firma-frase.dat`; se ve oculta, con "Ver" que se oculta a los 30 s, y cada vista o cambio queda en el registro. Frase de 12+ y destino elegido en la ventana de Windows. **Riesgo aceptado (decision de Christopher):** con la sesion de administrador abierta y sin vigilar, se puede ver la frase; cerrar sesion al dejar la PC | `src/main/actualizador.ts` `cambiarFrase`, `verFrase` |

### Datos personales y repositorio
| Medida | Donde |
|---|---|
| Depuracion LOPDP: ingresos 12 meses, detalle del escalafon 24 meses, cargas sin aplicar al dia siguiente | 023 `depurar_datos_vencidos` |
| Sin config, respaldos ni Excel con datos en git; capturas difuminadas | `.gitignore`, `documentos/generador/lote.js` |
| Comentarios del codigo sin nombres de personas (2026-11-24) | bitacora del 2026-11-24 |
| Revisiones: auditorias del 2026-11-02 y 2026-11-20, Semgrep, Gitleaks, SonarQube | `AUDITORIA_*.md`, `CORRECCIONES_SONARQUBE.md` |

## Pendientes antes de la entrega

1. ~~Acciones de tickets sin exigir sesion~~ (auditoria 2026-11-20, hallazgo 1). **Ya estaba corregido en casa el 2026-11-20 a las 15:16** (commit `03190de`) con `permisosIpc.ts`: una lista de permitidos aplicada a todos los canales en `ipcSeguro.ts`. El 2026-11-24 se reviso mal (solo el cuerpo de cada canal), se dio por abierto y se agrego una comprobacion repetida en 36 canales que rompia el ingreso de los tecnicos (`tecnicos:listar` es publico: la pantalla de ingreso lista los nombres). Se deshizo el mismo dia. Pruebas agregadas: `src/main/permisosIpc.test.ts` (8), que tambien revisan que todo canal registrado que no sea publico se rechace sin sesion.
2. ~~Dependencias con avisos~~ (hallazgo 3). **Corregido el 2026-11-24:** Electron 39.8.10 (sin soporte; 13 avisos, 2 altos con extract-zip) pasa a **45.4.1**, la ultima con soporte (43, 44 y 45). `exceljs` usa `uuid` 11.1.1 por un `overrides` de package.json (el aviso de uuid no se podia aprovechar: exceljs solo llama a `v4()` sin buffer). `npm audit --omit=dev`: 0. Quedan 12 moderados en herramientas de desarrollo, que no van en el instalador. Probado: tipos, lint, 135 pruebas, la app en desarrollo y la empaquetada (ventana visible, clave de config.json descifrada, conexion a la base). Pendiente para la proxima version de Electron: `safeStorage.decryptString` quedo marcada como antigua (aviso en consola); pasar a `decryptStringAsync`.
3. ~~TLS en la oficina~~. **Hecho el 2026-11-25:** `seguridad_servidor.ps1` con autorizacion de Christopher (respaldos antes en `D:\Respaldos_HelpDesk\antes_tls_*`). `ssl = on`, TLS 1.2 minimo, `hostssl` para helpdesk_app desde 192.168.0.0/24; postgres y las conexiones sin cifrar desde la red se rechazan (comprobado). Certificados en `C:\ProgramData\HelpDesk\tls`; el usuario que abre el HelpDesk lee solo `servidor.crt` y `servidor.key`, no `ca.key`. El instalador 1.0.8 lleva la CA de la oficina (`resources/conexion-publica.json`). Las PCs con instaladores anteriores ya no se conectan: reinstalar con la 1.0.8.
4. **La PC servidor de la oficina se conecta como `postgres`** en la seccion "db" de su config.json. Pasarla a `helpdesk_app`.
5. **Hallazgos 2 (TLS en la configuracion y la busqueda) y 4 (actualizacion pendiente por un error de escritura):** no se comprobo si se corrigieron despues del 2026-11-20.
6. **Usuarios solicitantes:** la clave inicial es la cedula (049, `habilitar_solicitante`), temporal y de cambio obligatorio. La cedula no es secreta: conviene una clave temporal al azar o limitar lo que se puede hacer antes de cambiarla.
7. **Administrador "general"** con la clave de desarrollo: cambiarla antes del uso real.
8. **Copia de respaldos fuera del servidor:** `respaldo.copiaEn` no esta configurado; hoy depende de la USB semanal.
9. **Firma del instalador:** sin firma de codigo reconocida. El Control Inteligente de Aplicaciones de Windows 11 lo bloquea; Windows 10 muestra "Editor desconocido". La firma propia "TICs FAE" esta en la rama `respaldo-oficina-2026-11-23`, sin pasar.
