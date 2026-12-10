# Paso a la web o a la nube

Guia para el equipo que publique HelpDesk TI en la red de la Fuerza o en la nube, para que los
usuarios de todos los repartos generen sus tickets desde una pagina y los TICs los atiendan. Los
practicantes no lo publican: dejan el sistema preparado y esta guia con lo que hay que construir.
Leer antes `ARQUITECTURA.md`.

## 1. Lo que se conserva tal cual

- **La base de datos** (PostgreSQL 18, migraciones 001 a 085): tablas, funciones, disparadores,
  numeracion por reparto, registro de actividad, conservacion de datos (LOPDP). Es el nucleo y no
  depende de Electron.
- **Las consultas** de `src/main/datos/*.ts` y el cuerpo de cada canal de `src/main/ipc/*.ts`: son
  TypeScript con `pg`, se pueden mover a un servidor Node casi sin cambios.
- **Las pantallas** (`src/renderer/src`, React y Ant Design). Solo hablan con `window.api`.
- **El contrato `window.api`** (`src/preload/index.ts` y `index.d.ts`): unas 150 funciones con
  nombre y tipos. Una version web puede implementar la misma interfaz con `fetch` a la API y las
  pantallas casi no cambian.
- **La orden de trabajo y los reportes**: `ordenTrabajo.ts` y `reportes.ts` arman HTML y Excel en
  Node; en el servidor el HTML se pasa a PDF con un navegador sin ventana (Playwright o Puppeteer).

## 2. Lo que hay que construir

### 2.1 Una API entre las pantallas y la base (obligatorio)
Hoy cada PC se conecta directo a PostgreSQL con la cuenta compartida `helpdesk_app`, y los permisos
(rol, maestro) los revisa el programa de cada PC. En una red interna se tolera; **en internet la base
nunca se expone** y los permisos se revisan en el servidor.

- Servidor Node (TypeScript) con HTTPS detras de un proxy (por ejemplo nginx).
- Un endpoint por canal o por modulo. `src/main/permisosIpc.ts` ya dice que canales son publicos,
  cuales del solicitante y cuales de tecnico o administrador: es la tabla de permisos de la API.
- La sesion la guarda el servidor (cookie segura o token). **Los datos de quien pide salen de la
  sesion, nunca de la pantalla.** Hoy varias funciones reciben `p_quien` (el id del administrador) que
  manda el programa: en la API ese valor lo pone el servidor.
- Solo la API se conecta a PostgreSQL (`pg_hba.conf` solo desde la IP de la API).
- Limite de pedidos por IP y por cuenta, y bloqueo de bots en el portal.

### 2.2 Pagina del portal de solicitantes
- La pantalla `src/renderer/src/pages/usuario` (portal) ya existe. Se publica como pagina web usando
  la API. El N.o del ticket sale del reparto de la persona (ya implementado en
  `src/main/ipc/solicitudes.ts`).

### 2.3 Ingreso seguro
- Hoy la clave inicial del solicitante es su cedula (temporal, de cambio obligatorio). En internet
  no alcanza: usar la cuenta institucional (Directorio Activo o el proveedor de identidad de la FAE)
  o, si no hay, clave temporal al azar enviada al correo institucional.
- Segundo factor para administradores.
- Las reglas actuales se conservan: bcrypt, 5 intentos, bloqueo, registro de ingresos.

### 2.4 Tecnicos y administradores por reparto
Disenado en el manual tecnico, capitulo 16.
- Ya hecho (076): `tecnicos.reparto_id` y `administradores.reparto_id` (reparto de trabajo, vacio =
  nivel Fuerza). El programa de escritorio ya filtra los tickets del tecnico por su reparto
  (`src/main/repartoTrabajo.ts`); en la web ese filtro va en la API.
- Las funciones SQL de Atencion, Consulta, Modificacion, Bajas, incidencias, reportes y equipos
  reciben la cuenta y devuelven solo su ambito; la API lo vuelve a revisar con la sesion.
- El N.o de los tickets ya sale del reparto de la persona (escalafon), asi que no cambia en la web.

### 2.5 Que TICs atiende a cada reparto
Un reparto sin TICs propio necesita una regla "el reparto X lo atiende el TICs Y"
(`tickets.reparto_atiende_id` o una tabla de atencion), para que el ticket del portal le llegue a
alguien.

### 2.6 Avisos en tiempo real
Hoy la campana y Atencion se actualizan con `LISTEN/NOTIFY` de PostgreSQL leidos por cada PC. En la
web la API escucha esos avisos y los reenvia por WebSocket o Server-Sent Events.

### 2.7 Tareas del servidor
- Archivado automatico (`src/main/automatico.ts`): hoy lo hace el HelpDesk abierto en el servidor.
  En la web, una tarea programada de la API.
- Respaldos: los scripts de `db/respaldos` son PowerShell para Windows. En un servidor Linux,
  `pg_dump` programado con cifrado y copia fuera del servidor; prueba de restauracion periodica.

## 3. Lo que se deja de usar en la web

| Pieza de escritorio | En la web |
|---|---|
| Descubrimiento UDP 5444 y primer ingreso 5443 (`inicioServidor.ts`, `inicioCliente.ts`) | La direccion de la pagina |
| Clave de conexion por PC con DPAPI (`configuracion.ts`) | La API tiene la unica conexion |
| Certificado propio en el instalador | Certificado HTTPS del dominio de la institucion |
| `reparto-pc.json` | Reparto de la cuenta (2.4) |
| Backup a USB y restaurar desde la app | Procedimiento del servidor |
| Registro de errores por PC | Registro central de la API |

El programa de escritorio puede seguir para los TICs mientras tanto; si se reemplaza por la web,
las mismas pantallas sirven.

## 4. Alojamiento y datos personales
- El escalafon tiene datos personales de toda la Fuerza (Ley Organica de Proteccion de Datos
  Personales). Recomendado: servidor de la FAE (por ejemplo la DIRTIC), publicado con HTTPS. Una nube
  publica requiere convenio y analisis de transferencia de datos.
- Un solo servidor central para todos los repartos: un escalafon, un inventario y reportes
  consolidados. No un servidor por reparto.

## 5. Orden sugerido
1. Ambito por reparto (2.4) y que TICs atiende (2.5) en la base, con sus pruebas (`npm run test:db`).
2. API con los permisos de `permisosIpc.ts` y la sesion en el servidor (2.1).
3. Ingreso seguro (2.3).
4. Version web de las pantallas con `window.api` sobre `fetch` (2.2) y avisos en tiempo real (2.6).
5. Tareas del servidor y respaldos (2.7).
6. Pruebas de permisos (un tecnico no ve ni cambia tickets de otro reparto) y pruebas de carga.
7. Piloto con dos repartos antes de extenderlo a nivel nacional.

## 6. Lista de verificacion antes de publicar
- [ ] PostgreSQL no se ve desde internet; solo la API se conecta.
- [ ] HTTPS con certificado valido; cookies seguras.
- [ ] Cada endpoint revisa la sesion y el rol en el servidor.
- [ ] Ningun dato de identidad (`p_quien`, reparto, rol) viene de la pantalla.
- [ ] Ingreso con cuenta institucional o clave al azar; segundo factor para administradores.
- [ ] Limites de pedidos e intentos; bloqueo de bots en el portal.
- [ ] Ambito por reparto probado.
- [ ] Respaldos cifrados, fuera del servidor, con prueba de restauracion.
- [ ] Registro de actividad y de errores centralizados.
- [ ] Prueba de carga y piloto con dos repartos.
