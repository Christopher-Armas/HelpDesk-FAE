# Bitácora — Proyecto HelpDesk TI

Registro de avances del proyecto. **Leer al empezar, actualizar al terminar cada sesión.**
Las entradas nuevas van arriba en el Historial (la más reciente primero).

---

## Estado actual (resumen rápido)

- **Stack:** Electron + React + TypeScript (electron-vite), Ant Design, Recharts, `pg` → **PostgreSQL 18**.
- **Base de datos:** `HelpDesk` en `127.0.0.1:5432`, usuario `postgres`. Conexión en `config.json`, que no se sube a git; la plantilla es `config.example.json`.
  - Esquema en `db/schema.sql`: `repartos` (38), `grados` (24), `personal` (8.113) con claves foráneas.
  - Respaldo con datos: `D:\HelpDesk_TI\HelpDesk.backup`. Tiene datos personales y no se comparte.
- **Instalar en otra PC:** `D:\HelpDesk_TI\LEEME - Como instalar en casa.txt`. Instaladores en `E:\HelpDesk-T\Instaladores`.
- **Git:** remoto privado `https://github.com/Christopher-Armas/HelpDesk-FAE` (rama `main`). El prototipo `HelpDesk_Prueba` no se sube: fue solo para comprobar la viabilidad.
- **Código hecho:**
  - `src/main/db.ts`: pool de `pg`.
  - `src/main/sesion.ts`: sesión con rol `usuario`/`admin`.
  - `utils/cedula.ts`: validación de cédula.
  - `routes/RutaProtegida.tsx`.
- **Pantallas vacías (solo título):** Login, NuevoTicket, TablaTickets, Graficos, InformeImprimible. `App.tsx` aún es la plantilla de electron-vite.

### Pendientes
- [ ] Diseñar las tablas `usuarios` y `tickets` en `db/schema.sql`.
- [ ] Pantallas: Login, NuevoTicket, panel admin, tabla de tickets, gráficos, informe imprimible.
- [ ] Reemplazar `App.tsx` de plantilla por el router con rutas protegidas por rol.
- [ ] Handlers IPC en `src/main/ipc/` y servicios en `renderer/src/services/`.
- [x] `validarCedula`: se quitó la regla del tercer dígito < 6, que rechazaba 3 cédulas reales `096…`.
- [ ] Correr `npm install` y luego `npm run typecheck` (no se pudo verificar porque falta `node_modules`).
- [ ] Revisar a mano 9 teléfonos raros del escalafón (ORD. 181, 1061, 1103, 1294, 2586, 3639, 4739, 6377, 7838).
- [x] Prototipo multi-PC: base lista y pruebas automáticas pasan.
- [x] Probado con 2 ventanas en la misma PC: el ticket aparece en ambas.
- [x] Firewall 5432 abierto para la red local.
- [x] **Probado en 2 PCs reales**: ticket creado en una aparece solo en la otra, también el cambio de estado.
- [ ] Instalar el 0.2.0 en la PC de escritorio.
- [ ] Mostrar el prototipo al ingeniero y aclarar las preguntas abiertas (offline, estados, numeración, etc.).
- [ ] Tarea 2: pasar multi-PC al proyecto real (tickets en `public`, migraciones, borrar esquema `prueba`).
- [x] Repo subido a GitHub (privado): `Christopher-Armas/HelpDesk-FAE`.
- [ ] Invitar a la compañera (y al ingeniero si quiere) en Settings → Collaborators.

---

## Historial

### 2026-10-12 — Subido a GitHub
- Repo privado `Christopher-Armas/HelpDesk-FAE`. Push de `main` con 2 commits: proyecto inicial + bitácora/cronograma/arreglo de cédula.
- En otra PC: `git clone https://github.com/Christopher-Armas/HelpDesk-FAE.git`, copiar `config.example.json` como `config.json`, `npm install`.

### 2026-10-12 — Cronograma
- Se creó `CRONOGRAMA.md`. Trabajo en pareja con demo al ingeniero cada viernes.
  - **Fase 1**, proyecto básico: 7 semanas, del 13 oct al **27 nov 2026**.
  - **Fase 2**, si el ingeniero la pide (login individual, roles, panel de control): diciembre en adelante.
  - Horario: lunes a viernes en la mañana (unas 4 h). Feriados del 2 y 3 de noviembre considerados: la semana 4 es más corta.

### 2026-10-12 — Búsqueda automática del servidor + instalador 0.2.0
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

### 2026-10-12 — Prueba en 2 PCs reales: FUNCIONA
- PC servidor (laptop, `192.168.1.82`) y PC de escritorio (`192.168.1.3`) con el `.exe` instalado, ambas conectadas a la base `HelpDesk`.
- El ticket 001 creado en una PC apareció automáticamente en la otra, y el cambio de estado también.
- Queda demostrado el requisito del instructor: varias PCs, una sola base, avisos en tiempo real con LISTEN/NOTIFY.

### 2026-10-12 — Instalador del prototipo y servidor en red
- Instalador NSIS: `D:\HelpDesk_TI\HelpDesk_Prueba\dist\HelpDesk Prueba Setup 0.1.0.exe` (~90 MB).
  - Acceso directo en el escritorio y en el menú Inicio.
  - Lleva `config-instalador.json` con host `192.168.1.82`.
- La app instalada guarda su config en `%APPDATA%\helpdesk-prueba\config.json`. El botón **Servidor…** cambia la IP y reinicia.
- Servidor (esta PC, Wi-Fi `192.168.1.82`):
  - Línea en `pg_hba.conf`: `host HelpDesk helpdesk_app 192.168.1.0/24 scram-sha-256`. Respaldo en `pg_hba.conf.antes_multipc`.
  - Se recargó con `pg_reload_conf()` y se probó la conexión por la IP de red: OK.
- Regla de firewall "PostgreSQL HelpDesk (red local)" creada por el usuario: TCP 5432, solo desde 192.168.1.0/24.

### 2026-10-12 — Prototipo multi-PC (Tarea 1 del instructor)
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

### 2026-10-12 — Arreglo en validación de cédula
- `src/renderer/src/utils/cedula.ts`: se eliminó `if (Number(cedula[2]) >= 6) return false`.
  - Guayas ya emite cédulas `096…` y en el escalafón hay 3 así.
  - Con el cambio, las **8.113 cédulas** del escalafón pasan la validación.
- Pendiente: la provincia `30` (ecuatorianos registrados en el exterior) sigue rechazada; en el escalafón no hay ninguna.

### 2026-10-12 — Bitácora creada
- Se crearon `BITACORA.md` y `CLAUDE.md` en la raíz del proyecto, con la regla de leer y actualizar la bitácora en cada sesión.

### 2026-10-11/12 — Limpieza del escalafón de personal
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
