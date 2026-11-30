# Cronograma - HelpDesk TI

Prácticas preprofesionales (ESPE) en el área de TICs. Trabajo en pareja: **Yo** = base de datos, proceso principal y servidor. **Compañera** = pantallas (React) y reportes.
Cada viernes se hace una **demo corta al ingeniero** con lo que ya funciona.

- **Período:** lunes 5 de octubre - viernes 11 de diciembre de 2026 (10 semanas).
- **Horario:** lunes a viernes, de 08:00 a 14:00 (6 h diarias).
- **Meta:** Fase 1 completa el **viernes 13 de noviembre**; después, piloto real, Fase 2 si el ingeniero la aprueba, y la última semana para la documentación de la ESPE.

> **Cambio del 2026-11-30:** se presento el sistema y gusto. Dieron **esta semana (30 de noviembre al 4 de diciembre)** para pulir detalles de diseno y uso antes de la entrega definitiva. Plan: correcciones del modo oscuro, textos mas claros y mejoras de la auditoria de UX (botones peligrosos en rojo, notas de ayuda en vez de parrafos largos, barra fija en el Reporte de equipos, plazos en palabras, contadores que filtran y firmas con busqueda en el escalafon). Despues, manuales y SRS con los nombres nuevos, instalador final y limpieza de la base de la oficina.

> **Cambio del 2026-11-23:** el proceso se redujo y la **entrega es el lunes 30 de noviembre**. Quedan 5 días de trabajo (23 al 27 de noviembre). Plan corto:
>
> | Día | Qué |
> |---|---|
> | Lun 23 | Probar la conexión automática con la laptop. Commit del trabajo pendiente y subirlo. |
> | Mar 24 | Preparar el servidor de la oficina: respaldo, migraciones, imágenes, `usuario_app.sql`, `pg_hba`, firewall y certificado de la oficina. Instalador para la oficina. |
> | Mié 25 | Instalar en 2 o 3 PCs de TICs y arrancar el piloto corto con tickets reales. |
> | Jue 26 | Corregir lo que salga del piloto. Cambiar la clave GENERAL y borrar los tickets de prueba. |
> | Vie 27 | Congelar la versión. Manual de usuario e instalación, capturas y evidencia del piloto. |
> | Lun 30 | Entrega a TICs y demo. |
>
> Nada nuevo entra después del jueves 26: solo correcciones.

---

## Resumen por semana

| Sem. | Fechas | Qué | Días | Horas |
|---|---|---|---|---|
| 1 | 5 - 9 oct | Inducción, requisitos, herramientas, revisión del escalafón, primer prototipo | 4 (feriado 9 oct) | 24 |
| 2 | 12 - 16 oct | Escalafón depurado, prototipo en red, validación de cédula, diseño de tickets ✅ | 5 | 30 |
| 3 | 19 - 23 oct | Tablas de tickets + **Registro** | 5 | 30 |
| 4 | 26 - 30 oct | **Atención** + tiempo real + espera y archivado | 5 | 30 |
| 5 | 4 - 6 nov | **Consulta** | 3 (feriados 2 y 3 nov) | 18 |
| 6 | 9 - 13 nov | **Reportes** + **instaladores** → 🎯 **Fase 1 terminada** | 5 | 30 |
| 7 | 16 - 20 nov | **Piloto real** en TICs + correcciones; Fase 2 si hay luz verde | 5 | 30 |
| 8 | 23 - 27 nov | Piloto + Fase 2 | 5 | 30 |
| 9 | 30 nov - 4 dic | Cierre de Fase 2 o pulido; **entrega final a TICs** | 5 | 30 |
| 10 | 7 - 11 dic | **Documentación para la ESPE** (informe, anexos, firmas) | 5 | 30 |
| | | | **47** | **282 h** |

**Confirmado:** el viernes 9 de octubre no se trabajó (feriado).
**Por confirmar:** si el lunes 7 de diciembre será feriado por la Fundación de Quito (-6 h).

---

## Fase 1 - Sistema completo (19 oct - 13 nov)

Sigue el diseño acordado en `BITACORA.md` ("Diseño acordado de tickets", "Opciones del menú", "Plan de instalación").

| Semana | Yo | Compañera | Demo del viernes |
|---|---|---|---|
| **2** · 12-16 oct | Escalafón, prototipo en red en 2 PCs, búsqueda automática del servidor. IPC `personal:buscar` y validación de cédula (módulo 10). Diseño de tickets. | Instalar el entorno y clonar el repo. Menú (Registro, Atención, Consulta, Reportes, Administración desactivada) con `react-router`. | **Vie 16:** prototipo en red, cédula con búsqueda en el escalafón y diseño de la base. |
| **3** · 19-23 oct | Migración `001`: `migraciones`, `configuracion`, `estados`, `transiciones`, `categorias`, `tecnicos`, `tickets`, `ticket_historial`. Usuario limitado `helpdesk_app`. IPC para guardar el ticket (número y fecha automáticos). | Pantalla **Registro**: categoría, descripción, equipo opcional, doble confirmación. | Registrar un ticket real. |
| **4** · 26-30 oct | IPC de **atención**: tomar, poner en espera, solucionar, anular, reabrir y equipo devuelto. Archivado automático a los 7 días. **Tiempo real** (LISTEN/NOTIFY). | Pantalla **Atención**: lista de abiertos, semáforo de EN ESPERA, "Equipos por devolver" y avisos en vivo. | Registrar → atender → espera → solucionar, en **2 PCs a la vez**. |
| **5** · 4-6 nov ⚠️ | Consultas SQL con filtros e índices. | Pantalla **Consulta**: número, cédula, fechas, estado y categoría. | Buscar tickets con filtros. |
| **6** · 9-13 nov | Instaladores **Servidor** (PostgreSQL por dentro) y **Cliente**, con los 3 candados contra 2 servidores. Respaldo diario (`pg_dump`). Corregir `electron-builder.yml`. | **Reportes**: Excel (ExcelJS) y PDF imprimible. Manual de usuario. | 🎯 **Fase 1 completa e instalada.** |

---

## Piloto y Fase 2 (16 nov - 4 dic)

- **Piloto real (semanas 7-8):** los técnicos de TICs usan el sistema en su trabajo diario. Se corrige lo que salga. Esto sirve como evidencia para el informe de la ESPE.
- **Fase 2 (semanas 7-9), solo si el ingeniero da luz verde:**

| Bloque | Qué incluye |
|---|---|
| **Login individual** | Cada técnico o usuario con su propia cuenta y clave (scrypt). |
| **Roles y permisos** | Usuario (registra y ve lo suyo), Técnico (atiende), Administrador (todo). Verificado en cada handler IPC. |
| **Panel de control** | Gráficos (Recharts): tickets por estado, por reparto, por técnico y tiempos de atención. |
| **Administración** | Pantallas para técnicos, categorías, días de espera, respaldos y usuarios. |
| **Extras** | Fotos de la falla, historial por equipo, etc. |

**Preparación desde la Fase 1:** `tecnicos`, `configuracion` y `ticket_historial` se diseñan pensando en el login futuro. La Fase 2 agrega sobre lo que ya hay.

- **Semana 9:** cierre de la Fase 2 (o pulido, si no hubo Fase 2) y **entrega final a TICs**.

---

## Semana 10 - Documentación para la ESPE (7 - 11 dic)

Sin programar: informe de prácticas, anexos (capturas, manual de usuario e instalación, evidencia del piloto), firmas y trámites.

---

## Rutina de cada día (08:00 - 14:00)

| Hora | Qué |
|---|---|
| 08:00 - 08:15 | Leer la bitácora, hacer `git pull` y decidir juntos qué toca hoy. |
| 08:15 - 10:30 | Bloque 1: trabajo en la tarea del día, cada uno en su parte. |
| 10:30 - 10:45 | Pausa. |
| 10:45 - 13:30 | Bloque 2: seguir y **probar juntos** lo que se unió (pantalla + base). |
| 13:30 - 14:00 | Cierre: actualizar `BITACORA.md`, commit, `git push` y anotar dudas para el ingeniero. |

## Reglas para que funcione

- Al terminar cada día: actualizar `BITACORA.md` (qué se hizo y qué falta), hacer commit y `git push`.
- Lo que se muestre en la demo lo tienen que poder explicar **los dos**: cómo funciona y por qué se hizo así.
- Si una tarea se atrasa, se mueve y se avisa en la demo del viernes. No se esconde.
- No se prometen fechas más cortas al ingeniero hasta cumplir la Fase 1.
