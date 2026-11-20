# Auditoría HelpDesk-FAE — 2026-11-02

Origen: lectura de BITACORA.md (2.283 líneas, completa), CRONOGRAMA.md, PLAN_CIERRE_MENU.md, la
conversación Claude Code 498fe421 (17,56 MB, del 2026-10-12 al 2026-11-01) y el código fuente de
src/, db/ y configuración. Este archivo es externo al flujo del proyecto: no reemplaza la bitácora.

---

## 1. Qué es el proyecto (comprensión)

- **HelpDesk TI para el Depto. TIC – Soporte DIRACE, FAE (Ecuador).** App de escritorio
  Electron + React + TypeScript + PostgreSQL 18 (TLS, rol limitado `helpdesk_app`, sandbox,
  migraciones numeradas 001–026 con 86 pruebas).
- **Función:** tickets por cédula (escalafón de 8.113 personas del Excel oficial 22-dic-2025),
  flujo de estados PENDIENTE → EN PROCESO → EN ESPERA → SOLUCIONADO/ARCHIVADO (a los 7 días de
  recibido el equipo) → ANULADO como final; reglas en la base (triggers), no en pantallas.
  Órdenes de trabajo impresas con hoja institucional, reportes Excel/PDF, WhatsApp, actualización
  del escalafón por Excel con tabla de paso y freno del 80 %.
- **Roles hoy:** Técnico (elige su nombre, sin clave) y Administrador (bcrypt + bloqueo a los 5
  intentos). Login individual: Fase 2.
- **Equipo:** Christopher (BD, main, servidor) y Rosa (pantallas, reportes). 3 PC: casa, oficina,
  laptop de Rosa. Fase 1 completa: 13 nov. Demo cada viernes.

## 2. Qué se hizo (cronología condensada)

| Fecha | Hito |
|---|---|
| 5–11 oct | Inducción, requisitos, limpieza del escalafón (ceros de cédulas/teléfonos), fix de validarCedula |
| 12 oct | Bitácora + cronograma, prototipo multi-PC (LISTEN/NOTIFY, 2 PC reales), migración 001, GitHub privado |
| 13–23 oct | Migraciones 002–020: estados/categorías, técnicos, equipos, archivado automático, campana, bloqueos, WhatsApp-ready, Bajas/Reportes de Rosa |
| 27–28 oct | Migraciones 015–023 + paquete de seguridad (helpdesk_app, safeStorage, TLS con CA propia, respaldos cifrados AES-256), Actualizar escalafón (021), código de equipo (022), LOPDP (023). PC de casa reinstalada → proyecto pasa de D:\HelpDesk_TI a C:\Users\Administrator\Proyectos\HelpDesk-FAE |
| 29–31 oct | Migraciones 024–026 (catálogo cerrado de directorías, cédula de quien deja/retira, fuera DIRLOG), estética (login azul, menú marino #051b38), orden de trabajo con escudos (fix de data: > 2 MB) |
| 1 nov | PLAN_CIERRE_MENU: T1–T4 hechas (Equipos por devolver, Tickets anulados, Incidencias del mes, Reporte trimestral reutilizando pantallas existentes). Corte por límite a las 20:04 |

**Quedó pendiente:** T5 (integrar accesos en "Consulta de incidencias" y comprobar navegación y
permisos), T6 (probar solo los cambios + typecheck/lint), T7 (bitácora y commit revisable), y
aplicar 021–026 + seguridad en oficina y laptop de Rosa, cambiar la clave GENERAL.

## 3. Hallazgos de la auditoría del código

### 🔴 Críticos (antes de usar en producción)

- **C1. Contraseña de postgres en texto plano en `config.json` (sección admin).**
  La app no la usa, pero scripts y cualquier persona con acceso a la PC sí. Cifrar con DPAPI
  (safeStorage) o variables de entorno solo en el servidor; rotar la clave actual.
- **C2. Clave temporal `GENERAL` sembrada en la migración 018 y aviso de cambio desactivado
  (`App.tsx:38` MOSTRAR_AVISO_CLAVE_TEMPORAL = false).** Verificar y rotar antes del uso real;
  reactivar el aviso hasta que se cambie.
- **C3. Técnicos sin clave y acciones sensibles sin exigir administrador:**
  `tecnicos:agregar` (ipc/atencion.ts:48–50) y `bajas:anular` (anulación irreversible,
  ipc/bajas.ts:10–15). Sin timeout de sesión inactiva. Bloquear antes del despliegue.

### 🟠 Alto (riesgo de daño a datos/personas)

- **A1. Estado `retirado` compartido** entre la hoja de solución y el modal de devolución en
  PanelTicket.tsx (líneas 71/386–391/497–501): puede registrarse el retiro con una persona que no
  se confirmó en ese contexto. Separar l estado.
- **A2. Ticket en edición desaparece si otra PC (o el archivado automático de automatico.ts, cada
  2 min) lo archiva:** la bandeja devuelve al técnico a la lista y pierde lo escrito
  (Atencion.tsx:63–66). Avisar y permitir reabrir por número sin perder datos.
- **A3. Aplicar escalafón y migraciones 024/026 sin respaldo previo dentro del flujo:**
  `aplicar_escalafon` hace UPDATE/DELETE masivo; exigir pg_dump previo o incluirlo en el botón.
- **A4. TLS con `checkServerIdentity: () => undefined`** (configuracion.ts:37–45): la confianza se
  ancla solo a la CA; si la clave CA del servidor se filtra hay MITM total. Añadir fingerprint
  fijo o revisar si la IP ya es fija.

### 🟡 Medio (procesos y lógica)

- **M1.** `shell.openPath` acepta cualquier xlsx/pdf del disco (ipc/reportes.ts:65–69): restringir
  a la carpeta de reportes.
- **M2.** Cédula impresa en órdenes/PDF y pantallas "Ver" de Bajas que exponen toda la historia de
  una persona a cualquier técnico sin clave (LOPDP).
- **M3.** Búsqueda por nombre (datos/personal.ts:43–58) permite enumerar el escalafón: pedir ≥3
  caracteres y/o registrar en `ingresos`.
- **M4.** Vigencia no se revalida en el paso 2 de Altas (NuevoTicket.tsx:352–371): si la persona
  quedó no vigente entre pasos, el número reservado se quema. Revalidar en el IPC.
- **M5.** Rangos de reportes calculados con el reloj local de cada PC (Reportes.tsx:104–106):
  calcular "este mes/trimestre" en la base o validar zona.
- **M6.** Semáforo de plazo duplicado en utils/formato.ts:7–18 vs. criterio de la base:
  que `listarBandeja` traiga el día de plazo calculado por la base.
- **M7.** `atencion:tomar/solucionar` no valida que el técnico esté activo (ipc/atencion.ts:53–70).

### 🔵 Bajo (redundancia y limpieza)

- `recharts` en package.json sin usarse; stubs muertos Graficos.tsx, TablaTickets.tsx, InformeImprimible.tsx.
- Helpers duplicados: `limpiarError`, `entero/texto` (3 archivos ipc), `dos/fechaHora`,
  `oGuion`, y 3 versiones de la lógica de fechas del historial (PanelTicket 143, OrdenConsulta 79–82, ordenTrabajo 25–28). Extraer a un módulo compartido.
- Errores tragados sin registro: pool.on('error') vacío (db.ts:13), catch(() => {}) en sesion.ts:23,
  automatico.ts, index.ts:91, configuracion.ts:83–84, Escalafon.tsx:151–153. Falta el "registro de
  errores en archivo" que ya está listado como pendiente.
- Sin pruebas: escalafonExcel.ts (lo más frágil), utils/formato.ts (semaforo/estadoEquipo), ordenTrabajo (escapar/HTML), ipcSeguro.
- `revisarFilas` (shared/escalafon.ts:133–134): ante cédula repetida conserva la primera; valora
  con Desarrollo de Software cuál fila es la buena.

## 4. Procesos: lógica de riesgo humano (de la bitácora y la conversación)

Buenas ya implementadas: reglas en la base (no en pantallas), número reservado sin marcha atrás con
constancia, freno del 80 % en el escalafón, bloqueo optimista con transacción, telefono/cedula como
texto (contra el borrado de ceros), respaldos cifrados con prueba de restauración.

Dedos que han causado daño real (para reforzar procesos, no culpables):
1. Formateo del disco D (28-oct) perdió proyecto local y clave → ya migrado a C:\ y GitHub, pero
   oficina y Rosa aún sin respaldo protegido ni TLS: prioridad 1 antes del piloto.
2. Colisión de numeración de migraciones (011 de Rosa vs 011 de Christopher) dejó la 009 sin
   aplicar semanas en la oficina → regla: acordar el número de migración en la bitácora antes de
   crearla, o dividir rangos por persona (Christopher impares, Rosa pares).
3. Commits con cuentas equivocadas → reescrituras de historial (riesgo en sí). Mantener el ajuste
   local de autor por PC y verificar `git log --format='%an %ae' -1` antes de push.
4. Tickets de prueba mezclados con reales y numeración reiniciada dos veces → procedimiento
   escrito de "modo prueba" (base aparte o esquema `prueba`)? Ya existe parcialmente; exigirlo.
5. Máquina apagada en la noche del 23-oct, respaldo no corrió → programar el respaldo al encender
   (ya funciona a mano) o en el arranque del proceso principal.

## 5. Propuestas de agilización (sin saturar)

1. **No agregar pantallas nuevas para lo pedido:** el plan de cierre ya lo hace bien
   (reutilizar Atención/Bajas/Reportes). Solo falta T5/T6/T7: ½ día de trabajo.
2. **Un criterio, un lugar:** mover el semáforo y las fechas de historial a la base o a
   src/shared/, y eliminar las copias (M6/B1/B4). Menos lugares donde equivocarse.
3. **Windows de riesgos técnicos:** sustituir 22 directorías → secciones → subsecciones en cascada
   por autocompletado con las mismas listas (menos clics en Altas, menos error de dedo).
4. **Registro de errores en un solo logger** (archivo rotativo) reutilizado por main y renderer:
   de paso resuelve el pendiente del entorno y diagnosticará fallos de RAM/Conexión.
5. **Scripts de oficina en un solo `instalar_servidor.ps1` idempotente** (TLS + respaldos + fuera
   de copia + prueba de restauración) que se ejecute y verifique en un paso: es el pendiente que
   bloquea el piloto.
6. **Borrar del repo lo que se empaquetará:** ajustar electron-builder.yml (la bitácora ya lo
   marcó: config.json, pruebas/, db/ y .md no deben ir dentro del .exe) — obligatorio antes de
   generar instaladores; hacerlo una vez, no en cada entrega.

## 6. Orden de trabajo sugerido

1. C1/C2 (claves): rotar postgres + GENERAL, cifrar config, reactivar aviso.
2. Scripts del servidor de oficina (bloquea el piloto; la app de casa ya está probada).
3. A1/A2 (PanelTicket y Atencion): los dos únicos bugs que dañan trabajo humano directo.
4. T5–T7 del plan de cierre para cerrar Fase 1 el 13-nov.
5. Respaldo previo en Aplicar escalafón (A3) y timeout de sesión (C3) antes del despliegue.
6. Limpieza/redundancia (sección 5) cuando Fase 1 esté cerrada.
