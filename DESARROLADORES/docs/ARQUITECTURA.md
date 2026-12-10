# HelpDesk TI: como funciona

Guia tecnica para el equipo de desarrollo que recibe el sistema. Explica las piezas, donde esta cada
regla y como se arma, se instala y se mantiene. Para publicarlo en la red o en la nube, ver
`PASO_A_LA_WEB.md`. Para el uso diario, el manual de usuario. Para preparar un servidor,
`INSTALACION.md`.

Version descrita: 1.1.10, base con migraciones hasta `085_carga_inteligente_parque` (`db/base_completa.sql`).

## 1. Vista general

- **Aplicacion de escritorio para Windows** hecha con Electron 45, React 19, Ant Design 6 y
  TypeScript 5.9. Un solo instalador para todos los roles.
- **Base de datos PostgreSQL 18** en una PC servidor. Toda la informacion vive ahi; las PCs no
  guardan datos (solo su configuracion y su registro de errores).
- **Las reglas del negocio estan en la base**: estados del ticket, plazos, numeracion, permisos de
  cada operacion. La aplicacion las llama con funciones SQL; si alguien saltara la aplicacion, la
  base igual rechaza lo que no cumple sus reglas.
- Cada PC se conecta **directo a PostgreSQL** con la cuenta limitada `helpdesk_app`, cifrado con TLS.
  Esto sirve en una red interna; para internet hace falta una API en medio (`PASO_A_LA_WEB.md`).

```
PC de trabajo (Electron)                 PC servidor
 pantalla (React)                         PostgreSQL 18 (base HelpDesk)
   | IPC (canales con nombre)              ^
 proceso principal (Node) -- TLS 5432 -----+
   - revisa permisos por canal             HelpDesk abierto en el servidor:
   - llama funciones SQL                    - descubrimiento UDP 5444
                                            - primer ingreso HTTPS 5443
                                            - archivado automatico
```

## 2. Estructura del codigo

| Carpeta | Que tiene |
|---|---|
| `src/main` | Proceso principal (Node): conexion, sesion, permisos, canales IPC, PDF, Excel, respaldos, conexion automatica. |
| `src/main/ipc` | Un archivo por modulo con sus canales (`manejar('modulo:accion', ...)`). |
| `src/main/datos` | Consultas SQL por modulo (tickets, atencion, consulta, equipos, escalafon...). |
| `src/preload` | Puente seguro: lo unico que la pantalla puede llamar (`window.api`). |
| `src/renderer/src` | Pantallas en React. `App.tsx` arma el menu y las rutas. |
| `src/shared` | Tipos y funciones que usan los dos lados (formato del N.o, cedula, claves...). |
| `db/base_completa.sql` | La base entera en un archivo (equivale a las migraciones 001 a 085). |
| `db/usuario_app.sql` | Permisos de la cuenta limitada `helpdesk_app`. |
| `db/respaldos` | Scripts PowerShell de respaldo, copia a USB, restauracion y revision de la PC. |
| `db/servidor` | `seguridad_servidor.ps1`: certificados TLS y reglas de acceso de PostgreSQL. |
| `db/imagenes` | Logos institucionales que se cargan en la base. |
| `db/admin` | `crear_admin.mjs`: primer administrador. |
| `scripts` | Preparar el certificado publico del instalador y el paquete de entrega. |
| `build` | Pagina propia del instalador (NSIS): actualizar, reparar, desinstalar. |
| `docs` | Esta guia, la instalacion, la guia corta del personal y los manuales en Word. |

## 3. Proceso principal y pantalla

- La pantalla no tiene acceso a Node ni a la base (`sandbox`, `contextIsolation`, CSP). Solo llama a
  `window.api.*`, definido en `src/preload/index.ts`.
- Cada llamada es un **canal IPC** registrado con `manejar` (`src/main/ipcSeguro.ts`). Antes de
  atenderlo se revisa:
  1. que venga de la pantalla del HelpDesk (no de otro marco o pagina);
  2. **permisos por canal** (`src/main/permisosIpc.ts`): lista de canales publicos (antes de entrar),
     canales del solicitante, y todo lo demas exige sesion de tecnico o administrador. Un canal nuevo
     queda cerrado hasta que se decida lo contrario;
  3. dentro de cada canal, `exigirAdministrador()` o `exigirMaestro()` cuando corresponde
     (`src/main/sesion.ts`). `exigirMaestro` pregunta a la base cada vez.
- Despues de una accion que cambia datos, `src/main/actividad.ts` la anota en el **registro de
  actividad** (quien, que, PC, hora). Las consultas no se anotan.
- La sesion vive en el proceso principal: la pantalla no puede cambiarla.

## 4. Base de datos

### Cuentas
- `postgres`: administracion, migraciones y respaldos. Solo entra desde la propia PC servidor.
- `helpdesk_app`: la usan todas las PCs. Solo ejecuta las funciones permitidas y lee las tablas
  necesarias (`db/usuario_app.sql`). No puede leer claves ni administradores, ni borrar el
  registro de actividad.

### Tablas principales
| Tema | Tablas |
|---|---|
| Tickets | `tickets`, `ticket_historial`, `ticket_reservas`, `numeracion_anual`, `estados`, `transiciones`, `categorias`, `cierres_anio` |
| Personal | `personal` (escalafon), `personal_historial`, `grados`, `repartos`, `directorias`, `secciones`, `subsecciones`, `cargas_escalafon*` |
| Cuentas | `administradores` (con `maestro`), `tecnicos` (con cedula), `usuarios_solicitantes`, `ingresos` |
| Equipos | `equipos`, `equipos_historial`, `equipos_movimientos`, `ubicaciones`, `cargas_inventario`, `formatos_inventario` |
| Informes | `informes_tecnicos`, `numeracion_informes` |
| Sistema | `configuracion` (plazos, firmas de la orden, identidad del servidor), `actividad`, `imagenes`, `presencia_clientes`, `pcs_bloqueadas`, `migraciones` |

Las tablas `versiones_app*` y `claves_firma` quedaron de la actualizacion desde el programa, que se
quito (las versiones nuevas se instalan con el `.exe`).

### Funciones
- 147 funciones; unas 100 son `SECURITY DEFINER` (las que la app puede llamar). Cada una revisa
  sus reglas y lanza un mensaje en espanol que la pantalla muestra tal cual.
- Los disparadores de `tickets` controlan los cambios de estado permitidos, plazos, que un ticket
  cerrado no se modifique, el historial y que el N.o y el reparto no cambien.

### Base completa y migraciones
- `db/base_completa.sql` crea una base nueva y vacia de una vez (estructura, funciones, bloqueos de
  funciones y catalogos iniciales). No trae personas, tickets ni equipos. Cada base nueva recibe su
  propio `servidor_id`. Despues se ejecuta `usuario_app.sql` (permisos de `helpdesk_app`).
- La tabla `migraciones` sigue diciendo hasta que cambio esta la base (001 a 085). Los archivos de cada
  cambio, del 001 al 085, quedan como historial en `DESARROLADORES/migraciones` del repositorio
  (`db/migraciones` en el paquete para Desarrollo de Software).
- Un cambio nuevo de la base va en un archivo numerado desde `086`, se aplica en orden, una sola vez,
  con `postgres`, y luego se vuelve a generar `base_completa.sql` con `pg_dump` desde una base
  construida solo con los cambios (sin datos reales). Un cambio aplicado **no se modifica**.
- `npm run test:db` prueba la base completa en un esquema temporal (ver `db/base_completa.test.ts`).
- `db/datos_prueba.sql` es para desarrollo (un tecnico de prueba).

## 5. Tickets

- **Estados** (tabla `estados`): 1 esperando atencion, 2 siendo atendido, 3 en espera, 4 archivado,
  5 solucionado, 6 anulado, 7 no solucionado (cierre de ano). Los pasos permitidos estan en
  `transiciones`.
- **Numeracion por reparto** (063 a 065): cada reparto tiene su contador por ano y el N.o se muestra
  con sus siglas: `BAMAS-001/2026`. Cada ano todos vuelven a 001. El id interno es unico y no se
  muestra.
  - Al pulsar "Generar ticket" se **reserva** el N.o (`reservar_ticket_del_anio`), asi se ve desde el
    principio y nunca se repite aunque varias PCs generen a la vez.
  - El N.o sale del **reparto de la persona segun el escalafon**, en Altas y en el portal. Lo busca
    el proceso principal en la base al reservar (`tickets:reservar`); nadie lo elige a mano, para
    evitar errores. Si la persona cambio de reparto, se corrige antes con "Modificar datos".
  - Las pantallas con tickets tienen el selector "Filtrar por reparto" (un reparto o todos agrupados), que
    solo filtra lo que se ve (`utils/repartoVista.ts`).
  - Para auditorias: "Resumen por reparto" (tickets por reparto y estado) y "Auditoria
    de secuencia" (`src/main/datos/numeracion.ts`): cada N.o dado es un ticket registrado o una
    reserva sin usar (`ticket_reservas`, con PC y hora); los faltantes sin explicacion deben ser 0.
  - El ticket guarda su reparto (`tickets.reparto_id`) y no cambia despues.
- **Plazos** (tabla `configuracion`): `dias_atencion` 7, `dias_espera` 7 (equipo en TICs),
  `dias_repuesto` 30, `meses_archivado` 3, `dias_sin_recibir_fin_anio` 7. El archivado lo hace el HelpDesk abierto en el servidor (`src/main/automatico.ts`).
- **Orden de trabajo**: `src/main/ordenTrabajo.ts` arma el HTML de la hoja y Electron lo pasa a PDF.
  En Modificacion se pueden llenar los espacios en blanco solo para imprimir. Las firmas del
  supervisor y del jefe salen de "Pies de firma" (059 y 060).
- **Encerar el sistema** (061 y 062): borra tickets, tecnicos e informes y la numeracion vuelve a 001.
  Solo el maestro, con su clave y el motivo. En la PC servidor saca un respaldo antes de borrar; desde
  otra PC no puede sacarlo y lo avisa.
- **Prioridad** (067): sale del grado del solicitante ("Prioridad por grado"); un caso prioritario pasa
  a critica y sale primero en Atencion.

## 6. Roles

| Rol | Entra con | Puede |
|---|---|---|
| Usuario solicitante | Cedula y clave | Registrar su orden e imprimirla (portal). |
| Tecnico | Su nombre y clave | Tickets, control y rastreo de equipos, problemas comunes. |
| Administrador | Usuario y clave | Todo, menos manejar administradores, controlar PCs, backup, registro de actividad y encerar. |
| Administrador maestro | Usuario y clave | Todo (057). Siempre queda al menos uno activo. |

Claves con bcrypt en la base; 5 intentos fallidos bloquean 5 minutos; claves temporales de cambio
obligatorio. Hoy todos los tecnicos ven todos los tickets (no hay ambito por reparto todavia).

## 7. Conexion y red

- Puertos: **TCP 5432** (PostgreSQL con TLS), **TCP 5443** (primer ingreso de una PC nueva),
  **UDP 5444** (descubrimiento en la red local, grupo 239.192.77.77).
- Al abrir sin configuracion se pregunta si la PC es **cliente** o **servidor** (`TipoDePc.tsx`).
- **PC servidor**: se escribe una vez la clave de `helpdesk_app`.
- **PC nueva**: busca el servidor por UDP (o revisa la red local por 5443), comprueba el certificado
  y la identidad de la base (`servidor_id`), la persona entra con su cuenta y el servidor le entrega
  los datos de conexion. La clave queda cifrada con DPAPI de Windows.
- **TLS**: autoridad de certificados propia (`db/servidor/seguridad_servidor.ps1`). El instalador
  lleva solo el certificado publico (`resources/conexion-publica.json`, con `npm run perfil:conexion`).
- `pg_hba.conf`: solo `helpdesk_app`, con SSL y desde la red de la oficina; `postgres` solo local.
- **Control de PCs** (072 y 073, `src/main/identidadPc.ts` y `src/shared/conexiones.ts`): cada conexion
  dice que PC es (`helpdesk.cliente`) y las funciones de ingreso y recuperacion llaman a
  `exigir_pc_permitida()`. El maestro bloquea, permite, cierra la sesion o quita de la lista una PC desde
  "Conexiones en red". La PC servidor nunca queda bloqueada. Como todas las PCs usan la misma cuenta de la
  base, esto no reemplaza al firewall ni a `pg_hba.conf`.
- El descubrimiento no cruza a otras redes o VLAN: otros repartos necesitan la direccion del servidor.

## 8. Archivos de cada PC

En `%APPDATA%\helpdesk-ti`:
- `config.json`: conexion (`db`) y, en el servidor, la cuenta `admin` (postgres) y la carpeta de
  respaldos. Formato en `config.example.json`. Nunca va a git.
- `inicio-servidor.json`: si la conexion automatica esta activada (solo el servidor).
- `registros/`: registro de errores por mes, sin datos personales.

En el servidor, `C:\ProgramData\HelpDesk\tls` tiene los certificados y la clave del servidor.

## 9. Respaldos

- Tarea programada (`programar_respaldo.ps1`): respaldos a las 10:00 y 13:30 con `pg_dump`, cifrados con
  AES-256 (frase guardada con DPAPI), 30 dias. Prueba de restauracion cada 4 semanas.
- La app crea esas tareas al poner la frase de los respaldos, o con "Programar ahora" en Backup y
  restauracion. Corren con la sesion de Windows de ese usuario iniciada.
- Desde la app (maestro): revisar la PC, copia a USB y restaurar en una base aparte.
- Encerar saca un respaldo antes de borrar (`respaldoAhora` en `src/main/restaurar.ts`).

## 10. Compilar, probar e instalar

```powershell
npm install
npm run dev              # desarrollo (usa config.json de la raiz)
npm run typecheck        # tipos
npm run lint             # estilo
npm test                 # pruebas del codigo
npm run test:db          # pruebas de la base (base local)
npm run perfil:conexion -- "RUTA\servidor-ca.crt"   # certificado publico del servidor de destino
npm run build:win        # instalador en dist\HelpDesk-TI-Instalador.exe
```

- El instalador es por equipo (Archivos de programa), con pagina propia para actualizar, reparar o
  desinstalar. No instala PostgreSQL ni migra la base.
- Una version nueva se instala abriendo el `.exe` nuevo; conserva configuracion y datos.
- El instalador no tiene firma de codigo: Windows puede avisar "Editor desconocido".

## 11. Pendientes conocidos

- Ambito por reparto de tecnicos y administradores (manual tecnico, capitulo 16).
- Clave inicial del solicitante = su cedula (temporal y de cambio obligatorio, pero no es secreta).
- Firma de codigo del instalador.
- `safeStorage.decryptString` marcada como antigua en Electron 45 (`src/main/configuracion.ts`).
- Pruebas de carga con muchos usuarios a la vez.
