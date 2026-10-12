# Cronograma — HelpDesk TI

Trabajo en la oficina en pareja. **Yo** = base de datos, proceso principal y servidor. **Compañera** = pantallas (React) y reportes.
Cada viernes se hace una **demo corta al ingeniero** con lo que ya funciona.
**Horario:** lunes a viernes, en la mañana (unas 4 h por día, unas 20 h por semana cada uno).

---

## Fase 1 — Proyecto básico (13 oct – 27 nov 2026)

Los puntos 1 a 7 del ingeniero, una semana por bloque, con margen al final.

| Semana | Yo | Compañera | Demo del viernes |
|---|---|---|---|
| **1** · 13–16 oct | Migraciones numeradas (`001_...sql` + tabla `migraciones`). Usuario limitado en vez de Admin/Admin. Tablas `tecnicos`, `estados`, `tickets` (timestamptz, identity). | Reemplazar `App.tsx` de plantilla por el menú y las pantallas vacías del HelpDesk. | **Mar 13:** prototipo multi-PC en 2 PCs + preguntas abiertas. **Vie 16:** esquema de la base revisado. |
| **2** · 19–23 oct | IPC: buscar persona por cédula y guardar ticket (fecha y hora automáticas, número 001). | Pantalla **Registro**: cédula, datos bloqueados del personal, descripción, doble confirmación. | Registrar un ticket real. |
| **3** · 26–30 oct | IPC de **atención**: falla encontrada, observaciones, solución, cambio de estado, técnico. | Pantalla **Atención**: lista de pendientes y detalle del ticket. | Registrar → atender → solucionar. |
| **4** · 4–6 nov ⚠️ | **Anulación** (estado ANULADO, nunca se borra). **Tiempo real** (LISTEN/NOTIFY) en el proyecto real. | Avisos en pantalla al llegar o cambiar un ticket. Botón anular con motivo. | Lo mismo en **2 PCs a la vez**. |
| **5** · 9–13 nov | Consultas SQL con filtros e índices. | Pantalla **Consulta**: número, cédula, usuario, fechas, estado. | Buscar tickets con filtros. |
| **6** · 16–20 nov | **Auditoría** simple (quién cambió qué y cuándo). Firma final solo al terminar. | **Reportes**: Excel (ExcelJS) y PDF imprimible. | Reporte del mes en Excel y PDF. |
| **7** · 23–27 nov | Script **Configurar servidor**, respaldos automáticos (`pg_dump`), instalador del cliente. | Manual de usuario e instalación. Pruebas en varias PCs. | **Entrega del proyecto básico.** |

**Feriados:** lunes 2 y martes 3 de noviembre (Difuntos e Independencia de Cuenca). La semana 4 tiene solo 3 días, por eso lleva menos carga. Confirmar si la oficina cierra esos días.

**Margen:** si algo se atrasa, la semana 7 y los últimos días de noviembre sirven de colchón.

---

## Fase 2 — Si el ingeniero pide algo más grande (diciembre en adelante)

Ideas ya previstas. **No se empiezan antes de entregar la Fase 1.**

| Bloque | Qué incluye |
|---|---|
| **Login individual** | Cada técnico o usuario con su propia cuenta y clave (scrypt). Reemplaza la clave general. |
| **Roles y permisos** | Usuario (solo registra y ve lo suyo), Técnico (atiende), Administrador (todo). Verificado en cada handler IPC. |
| **Panel de control** | Gráficos (Recharts): tickets por estado, por reparto, por técnico, tiempos de atención. |
| **Administración** | Pantallas para gestionar técnicos, usuarios, estados y catálogos. |
| **Extras** | Notificaciones, adjuntar fotos de la falla, historial por equipo, etc. |

**Preparación desde la Fase 1:** la tabla `tecnicos` y la auditoría se diseñan pensando en el login futuro. Así la Fase 2 agrega sobre lo que ya hay y no obliga a rehacerlo.

---

## Rutina de cada mañana

| Hora | Qué |
|---|---|
| Inicio (10 min) | Leer la bitácora y decidir juntos qué toca hoy. |
| Bloque 1 (~1 h 45) | Trabajo en la tarea del día; cada uno en su parte. |
| Pausa (15 min) | — |
| Bloque 2 (~1 h 30) | Seguir y **probar juntos** lo que se unió (pantalla + base). |
| Cierre (15 min) | Actualizar `BITACORA.md`, hacer commit y anotar dudas para el ingeniero. |

## Reglas para que funcione

- Al terminar cada día: actualizar `BITACORA.md` (qué se hizo y qué falta) y hacer commit.
- Lo que se muestre en la demo lo tienen que poder explicar **los dos**: cómo funciona y por qué se hizo así.
- Si una tarea se atrasa, se mueve y se avisa en la demo del viernes. No se esconde.
