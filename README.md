# HelpDesk TI

Aplicacion de escritorio para gestionar solicitudes de soporte tecnico, tickets,
inventario de equipos, responsables, movimientos e informes. Desarrollada con
Electron, React, TypeScript y PostgreSQL.

## Uso e instalacion

El instalador de Windows permite elegir la carpeta y el tipo de PC. TICs configura
la conexion al servidor y habilita las cuentas. La configuracion privada y los
respaldos de una instalacion se entregan por separado del codigo fuente.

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
- `db/migraciones`: cambios de la base, numerados en orden; las funciones operativas
  requieren las migraciones y los permisos correspondientes de `usuario_app.sql`.
- `db/respaldos`: herramientas de respaldo y restauracion.
- `db/servidor`: preparacion del servidor.
- `resources` y `plantillas`: recursos y modelos de documentos.
- `scripts/crear_clave_firma.mjs`: preparacion de la firma de actualizaciones.

Antes de actualizar una base existente, hacer y verificar un respaldo, ensayar en
una copia y aplicar los cambios con el procedimiento de TICs. No restaurar datos
sobre una base en uso sin coordinarlo con su responsable.

```powershell
npm run typecheck
npm run lint
```

Las pruebas de codigo se ejecutan con `npm test`. Las pruebas de migraciones usan
configuracion local de PostgreSQL: revisar `db/migraciones/migraciones.test.ts`
antes de ejecutar `npm run test:db`.
