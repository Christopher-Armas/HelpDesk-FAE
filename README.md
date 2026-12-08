# HelpDesk TI

Aplicacion de escritorio para gestionar solicitudes de soporte tecnico, tickets,
inventario de equipos, responsables, movimientos e informes. Desarrollada con
Electron, React, TypeScript y PostgreSQL.

## Uso e instalacion

Consultar [docs/INSTALACION.md](docs/INSTALACION.md) para servidor, clientes y el orden de despliegue.
El personal tiene una [guia corta de uso](docs/COMO_USAR_HELPDESK.md); la preparacion de las PCs queda a cargo de TICs.

Un solo instalador de Windows para todos los roles. La primera vez se elige si la PC es
cliente o servidor. En el servidor TICs escribe una vez la clave de conexion; las PCs
cliente encuentran solas el servidor en la red. La configuracion privada y los respaldos de una instalacion se
entregan por separado del codigo fuente.

## Documentacion tecnica

- [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md): como funciona todo (procesos, base de
  datos, permisos, numeracion por reparto, conexion, respaldos, compilacion).
- [docs/PASO_A_LA_WEB.md](docs/PASO_A_LA_WEB.md): que construir para publicarlo en la red
  de la Fuerza o en la nube, con lista de verificacion.
- [docs/manuales](docs/manuales): manual de usuario, manual tecnico y especificacion de
  requisitos (SRS), en Word.

## Preparar el codigo fuente

Se requieren Node.js con npm y una base PostgreSQL configurada por TICs.

```powershell
npm install
npm run dev
```

`config.example.json` documenta el formato de configuracion. Los datos de conexion
reales se configuran localmente; no se incluyen en este codigo fuente.

## Compilacion

```powershell
npm run build
npm run build:win
```

Los instaladores se generan en `dist`. `build:win` prepara el instalador, no instala
el programa ni modifica la base de datos.

## Mantenimiento

- `src`: codigo de la aplicacion y pruebas de mantenimiento.
- `db/base_completa.sql`: la base entera en un solo archivo (estructura, funciones y
  catalogos iniciales, sin personas ni tickets). Equivale a las migraciones 001 a 075.
- `db/migraciones`: cambios para una base que ya existe (ver su `LEEME.md`).
- `db/usuario_app.sql`: permisos de la cuenta limitada con la que se conecta el programa.
- `db/respaldos`: herramientas de respaldo y restauracion.
- `db/servidor`: preparacion del servidor.
- `resources`: icono de arranque; `plantillas`: modelos de documentos.
- `db/imagenes`: lote y procedimiento de carga de las imagenes institucionales
  en PostgreSQL. Cargarlo en el servidor antes de activar esta version del cliente.
- `scripts`: certificado publico del instalador (`perfil:conexion`) y paquete de entrega.

Antes de actualizar una base existente, hacer y verificar un respaldo, ensayar en
una copia y aplicar los cambios con el procedimiento de TICs. No restaurar datos
sobre una base en uso sin coordinarlo con su responsable.

```powershell
npm run typecheck
npm run lint
```

Las pruebas de codigo se ejecutan con `npm test`. Las pruebas de la base usan
configuracion local de PostgreSQL: revisar `db/base_completa.test.ts` antes de
ejecutar `npm run test:db`.
