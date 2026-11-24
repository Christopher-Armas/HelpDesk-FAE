# Imagenes institucionales en PostgreSQL

Las hojas, actas, reportes, menu e ilustraciones del informe tecnico leen sus
imagenes de la tabla `imagenes`. No necesitan archivos PNG o SVG en las PCs
cliente. El icono de arranque de Windows sigue incluido en el instalador.

## Antes de activar esta version

TICs debe hacer y verificar un respaldo, ensayar la carga en una copia y autorizar
la carga en el servidor real. La tabla `imagenes` y sus permisos deben existir.
No hay un cambio de esquema nuevo: es una carga de datos sobre la tabla existente.

Desde la raiz del proyecto, revisar el lote sin conectar a ninguna base:

```powershell
node db/imagenes/cargar_imagenes.mjs --revisar
```

El lote tiene quince claves y aproximadamente 3,8 MB de imagenes. La carga crea
las claves ausentes y actualiza las que coinciden con las del lote. No elimina
otras imagenes ni modifica personas, cuentas, tickets o equipos.

Una vez autorizado, el responsable configura la conexion de administracion
mediante las variables habituales de PostgreSQL (`PGHOST`, `PGPORT`, `PGDATABASE`,
`PGUSER` y su mecanismo de autenticacion) o la seccion `admin` de su configuracion
local. No incluir credenciales en el repositorio ni en documentos de entrega.

```powershell
node db/imagenes/cargar_imagenes.mjs --cargar
```

El script aplica `imagenes.sql` dentro de una transaccion y comprueba las claves,
tipos, tamanos y huellas SHA-256 de `imagenes.json` antes de confirmar. Si la carga
falla, solicita revision a TICs. Tras cargar, reiniciar HelpDesk y comprobar las
hojas y PDF antes de distribuir el nuevo cliente.

Un respaldo posterior de la base incluye las imagenes. En otro servidor se
restaura ese respaldo con el procedimiento habitual; no se copian fotos sueltas
a cada cliente. Conservar acceso de escritura a estas imagenes solo para TICs.

## Mantenimiento

`imagenes.sql` contiene los datos binarios de la carga inicial; `imagenes.json`
describe su integridad. Ambos son archivos de provision del servidor y no son
imagenes locales usadas por el programa. No editar uno sin regenerar el otro.
La huella del SQL se calcula normalizando los saltos de linea a LF para que las
copias de Git en Windows con CRLF tambien se puedan cargar.

La aplicacion mantiene una cache de imagenes de hasta un minuto para evitar
transferencias repetidas. Si falta una imagen o su huella no coincide, muestra
un aviso; no genera un PDF con el logo ausente. Revisar la conexion y la carga.
