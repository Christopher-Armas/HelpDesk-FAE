# Material de Christopher y Rosa

Esta carpeta concentra el material interno. Guarden una copia para ustedes al
entregar el programa. Puede retirarse sin afectar la aplicacion.

## Contenido

- `BITACORA.md` y `CRONOGRAMA.md`: historial, estado y plan de practicas.
- `documentos/generador`: genera los Word de `docs/manuales`, con sus capturas y diagramas.
- `migraciones`: todos los cambios de la base, del 001 al 080 (historial; la base nueva se crea con `db/base_completa.sql`).
- `AGENTS.md`, `CLAUDE.md` y `docs/agents`: instrucciones y procedimientos internos.
- `docs`: guias en texto que salieron del proyecto entregado (arquitectura, instalacion, guia de uso,
  paso a la web e imagenes). Lo vigente para la entrega esta en los manuales Word de `docs/manuales`.
- `AUDITORIA*.md`, `CORRECCIONES_SONARQUBE.md`, `PLAN_CIERRE_MENU.md`: revisiones y planes.
- `pruebas`: prototipos, ensayos locales, capturas y evidencia historica.
- `.vscode` y `HelpDesk.code-workspace`: configuracion del editor.
- `modelos/modelo_base.drawio`: diagrama interno usado al disenar la base de datos.
- `imagenes_fuente`: originales de logos e ilustraciones; no se entregan a los clientes.
- `preparar_imagenes.mjs`: regenera el SQL y manifiesto de carga en `db/imagenes`.
- `historial/antes_de_limpiar_comentarios`: originales antes de normalizar comentarios.
- `TRASLADOS.json` y `NORMALIZACION_COMENTARIOS.json`: registro de la organizacion.

Las pruebas automatizadas de mantenimiento del codigo siguen en `src` y `db`.
Los archivos necesarios para compilar, instalar, respaldar y mantener el sistema
siguen en sus carpetas operativas.

## Trabajar

Abrir `HelpDesk.code-workspace` en el editor. Ejecutar los comandos desde la raiz,
no desde esta carpeta. Al comenzar una sesion, indicar que se lean
`DESARROLADORES/AGENTS.md` y `DESARROLADORES/BITACORA.md`.

Los scripts de activacion y restauracion historicos requieren revisar su alcance
y autorizacion antes de usarlos contra datos reales. Las rutas de logs antiguos
son evidencia historica, no instrucciones de ejecucion.

## Crear una entrega limpia del codigo fuente

Desde la raiz:

```powershell
node DESARROLADORES/preparar_entrega.mjs
```

Crea una carpeta nueva `dist/entrega-fuente-*`, sin sobrescribir versiones previas.
El script muestra la ruta exacta. Esa es la carpeta de codigo fuente para entregar;
no necesita esta carpeta interna para compilar.

Incluye codigo, migraciones, recursos, scripts operativos, plantillas, pruebas de
mantenimiento y configuracion de compilacion. Excluye esta carpeta, `.git`,
dependencias descargadas, salidas anteriores, configuracion privada, certificados
locales, respaldos, logs, archivos de entorno y diagramas de Draw.io.

No copiar toda la raiz a mano: `.git` conserva el historial y la configuracion
local contiene datos que no corresponden a la entrega.

Para el instalador se sigue usando `npm run build:win` desde la raiz; su lista
de archivos tambien excluye `DESARROLADORES`.
