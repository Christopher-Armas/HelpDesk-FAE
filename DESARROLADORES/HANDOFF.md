# Estado para retomar - HelpDesk TI

Actualizado: 2026-12-10 (PC de la oficina), con las migraciones 084 (siglas del informe tecnico) y 085 (carga inteligente del parque) y la version 1.1.10.
Leer esto primero. El detalle y el historial estan en `BITACORA.md`, que es muy
grande: buscar en ella por tema o fecha, no leerla entera.

## Donde estamos

- Etapa final: el sistema se presento y gusto. Solo quedan ajustes, la entrega
  definitiva a TICs y la documentacion de la ESPE (7 al 11 de diciembre).
- Se trabaja en `main`. `diseno-helpdesk` quedo en `a6a8990` (2026-12-05).
- El proyecto compila, pasa las pruebas y arma el instalador sin esta carpeta (comprobado el 2026-12-07).
- Version en `package.json`: 1.1.10. Electron 45.4.1.
- Ultima migracion: 085 (carga inteligente del parque y directorias por reparto). La siguiente es la 086.
- De la 071 a la 073 estan aplicadas en la base de casa desde el 2026-12-07. Faltan la oficina y la laptop de Rosa.
- El codigo nuevo necesita la 071: sin ella fallan las busquedas de equipos. Orden en cada PC:
  respaldo, migracion 071, `db/usuario_app.sql` y despues la app.

| PC | Base | Codigo |
|---|---|---|
| Casa (Christopher) | 083 desde el 2026-12-10; faltan la 084 y la 085 | Falta la 1.1.10 |
| Oficina (servidor) | 085 desde el 2026-12-10 (tiene tambien la 081 vieja de la oficina, sin efecto) | Al dia |
| Laptop de Rosa | 070 desde el 2026-12-03 (`HelpDesk_prueba_respaldo`) | Falta traer la renovacion visual del 5 |

## Mapa rapido

- App Electron + React + TypeScript + Ant Design, conectada por la red a PostgreSQL.
- `src/main/ipc`: acciones por tema (atencion, tickets, solicitudes, equipos...).
- `src/main/permisosIpc.ts`: que puede hacer cada rol.
- `src/renderer/src/pages`: pantallas. `components/RegistroTicket.tsx`: piezas
  comunes del registro de tickets para los 3 roles.
- `db/base_completa.sql`: base nueva. Para una base que ya existe, los cambios que falten estan en
  `DESARROLADORES/migraciones` (001 a 076); despues de aplicarlos se corre `db/usuario_app.sql`.
- Explicacion completa: `docs/ARQUITECTURA.md`.

## Decisiones vigentes

- Tres roles: usuario, tecnico y administrador. El registro del ticket sigue la
  misma logica en los tres.
- El ticket va a nombre de quien necesita la atencion, no de quien lleva el equipo.
- El numero del ticket sale del reparto de la persona.
- En el portal, registrar o asignar un equipo queda como solicitud: el usuario no
  cambia el inventario.
- Se puede generar el ticket sin directoria o seccion, con confirmacion previa.
- Consulta es solo para ver.
- Cargar parque informatico (071): la carga no cambia el custodio que un equipo ya tiene, no toca
  los dados de baja y solo mueve de reparto si el administrador lo marca. El usuario de Windows
  (USERID) nunca es el responsable. Nombre e IP no unen equipos con otra serie o MAC.
- Deshacer una carga (074, solo administrador): quita los equipos que agrego y devuelve los datos de los que cambio.
  No toca los que cambiaron despues o ya tienen ticket. No sirve para cargas hechas antes de la 074.
- Pases (075): tecnicos y administradores registran y entregan equipos; solo el administrador completa o anula.
  La persona sigue en su reparto hasta completar. Se completa solo si el escalafon la trae en su destino.
- Un tecnico eliminado queda inactivo y con registro; no se borra su fila.
- Diseno aprobado el 2026-12-05: ingreso sencillo con ondas en capas y paletas clara
  y oscura. Partir de ahi y cambiar poco a la vez.
- Ayudas en nota gris al pasar el mouse, sin recuadros azules.

## Asistente del servidor (rama `asistente-servidor`, sin unir a `main`)

- Prepara un servidor nuevo desde la app: `src/main/prepararServidor.ts` y `db/servidor/preparar_servidor.ps1`.
  No toca una PC que ya tiene PostgreSQL.
- Probado completo el 2026-12-07 en dos maquinas virtuales limpias con Windows Server 2022 (servidor y cliente).
- [ ] Probarlo en Windows 10 u 11 y en dos PCs fisicas. Despues, decidir si se une a `main`.
- Para armar el instalador desde otra copia del repositorio, `node_modules` debe ser una carpeta real: con un enlace
  a la de otra copia, el instalador sale sin todos los modulos y la app no abre.

## Pendientes para cerrar

### Parque informatico por reparto (071)
- [ ] Aplicar la 071 en la oficina y en la laptop de Rosa, y generar el instalador nuevo.
- [ ] Probar con una exportacion real de OCS de otro reparto: los titulos pueden ser otros.
- [ ] Borrar la base `HelpDesk_prueba_071` cuando termine la revision.

### Control de PCs (072 y 073)
- [ ] Aplicar la 072, la 073 y `db/usuario_app.sql` en la oficina y en la laptop de Rosa, con respaldo.
- [ ] Probar con dos PCs reales: bloquear, permitir y cerrar la sesion.

### Deshacer carga y pases (074 y 075)
- [ ] Aplicar la 074, la 075 y `db/usuario_app.sql` en cada PC, con respaldo y despues de la 073.
- [ ] Probar con datos reales y agregar las dos opciones a los manuales.

### Probar en la app
- Backup y restauracion > Frase de los respaldos (2026-12-07): cambiar la frase en la PC servidor, ver que saque un respaldo y que el asistente pida la anterior con un respaldo viejo. Antes, anotar la frase actual. Llenar a mano la Hoja de claves.
- [ ] Respaldo automatico desde la app (2026-12-07): en la PC servidor, con el HelpDesk instalado y sin abrirlo
      como administrador, poner la frase o pulsar "Programar ahora". Ver las dos tareas en Windows y que
      salga el respaldo de las 10:00 o 13:30. Solo corren con la sesion de ese usuario iniciada.
- [ ] Portal entrando como usuario: "¿Deja el equipo en TICs?" y las tarjetas de
      registrar y asignar equipo.
- [ ] Altas con una cuenta de TICs: piezas comunes, tarjetas de equipo y categoria
      sugerida.
- [ ] Eliminar un tecnico (solo administrador maestro y sin tickets abiertos).
- [ ] Encerar el sistema, solo en una base de prueba: borra datos.

### Decidir
- [ ] Si se quita el asterisco de directoria y seccion, porque ya no son obligatorias.

### Entrega en la oficina
- [ ] Traer los ultimos cambios.
- [ ] Rehacer el instalador con el certificado de la oficina e instalarlo. El 1.0.11
      del 2026-11-30 no incluye los cambios de diciembre; conviene subir la version.
- [ ] Cambiar la clave del administrador general. La escribe Christopher.
- [ ] Limpiar los datos de prueba, con respaldo y autorizacion expresa.
- [ ] Configurar `respaldo.copiaEn` para tener una copia fuera del servidor.

### Documentos
- [ ] Manual de usuario, manual tecnico y SRS (`docs/manuales`, al 2026-12-07): revisar
      los nombres de la seccion 1.3 del SRS.
- [ ] Informe de practicas y anexos para la ESPE.

### Confirmar si sigue pendiente
- La PC servidor de la oficina se conecta con `helpdesk_app` y no con `postgres`.
  El 2026-11-26 ya activaba la conexion automatica, que exige esa cuenta, pero
  `SEGURIDAD.md` todavia lo marca abierto.
- Cedula de cada tecnico cargada en la base de la oficina.
- Plazos de conservacion de datos, por confirmar con el ingeniero.
- Hallazgos 2 y 4 de la auditoria del 2026-11-20 (ver `SEGURIDAD.md`).

La seccion "Pendientes" de `BITACORA.md` mezcla tareas viejas ya resueltas, como
subir Electron a la 45, el TLS de la oficina o las migraciones 012 a 024. Comprobar
en el codigo o en el Historial antes de trabajar en una de ellas.

## Cuidados

- No tocar datos reales, claves, migraciones aplicadas ni Windows sin autorizacion.
- Respaldo antes de cualquier cambio en la base de la oficina.
- No hacer push sin permiso.

## Mantener este archivo

Al terminar, cambiar aqui solo lo que ya no sea cierto: fecha, estado, decisiones y
pendientes. Maximo dos paginas. El detalle de cada sesion va en `BITACORA.md`.
