# HelpDesk TI

Aplicacion de escritorio para gestionar solicitudes de soporte tecnico, tickets,
inventario de equipos, responsables, movimientos e informes. Desarrollada con
Electron, React, TypeScript y PostgreSQL.

## Documentacion

Los manuales estan en [docs/manuales](docs/manuales), en Word:

- `Manual_de_usuario_HelpDesk_TI.docx`: uso diario del programa.
- `Manual_tecnico_HelpDesk_TI.docx`: funcionamiento interno, instalacion del servidor y de los
  clientes, respaldos y mantenimiento.
- `SRS_HelpDesk_TI.docx`: especificacion de requisitos.
- `Hoja_de_claves_HelpDesk_TI.docx`: hoja en blanco para anotar las claves del servidor.

## Instalacion

Un solo instalador de Windows para todos los roles. La primera vez se elige si la PC es
cliente o servidor. En un servidor nuevo, "Preparar esta PC" instala PostgreSQL 18, crea la base,
los certificados y la conexion cifrada; las PCs cliente encuentran solas el servidor en la red.
La configuracion privada y los respaldos de una instalacion se entregan por separado del codigo
fuente.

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
npm run build:win
npm run entrega:instalacion -- "RUTA\postgresql-18.x-windows-x64.exe"
```

`build:win` genera `dist\HelpDesk-TI-Instalador.exe`. `entrega:instalacion` arma en `dist` el
paquete de entrega con el instalador, PostgreSQL y los manuales. Ninguno instala el programa ni
modifica la base de datos.

## Estructura

- `src`: codigo de la aplicacion (`main`, `preload`, `renderer`, `shared`) y sus pruebas.
- `db/base_completa.sql`: la base entera en un solo archivo (estructura, funciones y
  catalogos iniciales, sin personas ni tickets).
- `db/usuario_app.sql`: permisos de la cuenta limitada con la que se conecta el programa.
- `db/servidor`: preparacion del servidor y certificados.
- `db/respaldos`: respaldo diario, copia, restauracion y su prueba.
- `db/imagenes`: imagenes institucionales que usan las hojas y los informes.
- `build`, `resources`: iconos, asistente del instalador y perfil publico de conexion.
- `plantillas`: modelos de documentos.
- `scripts`: preparacion de la conexion publica y del paquete de entrega.

Antes de actualizar una base existente, hacer y verificar un respaldo, ensayar en
una copia y aplicar los cambios con el procedimiento de TICs.

## Verificacion

```powershell
npm run typecheck
npm run lint
npm test
npm run test:db
```

Las pruebas de la base usan la configuracion local de PostgreSQL (ver `db/base_completa.test.ts`).
