# Preparacion de HelpDesk TI 1.1.0 para TICs

El personal recibe un solo instalador. Abre HelpDesk, espera la conexion e ingresa
con su cuenta habitual. La primera vez se elige **Cliente**; no escribe direccion,
puerto ni clave de base.
Su guia corta es `COMO_USAR_HELPDESK.md`. El funcionamiento interno esta en
`docs/ARQUITECTURA.md`.

Esta guia es para el responsable que prepara una vez el equipo principal y el
instalador de la institucion. La conexion automatica esta implementada; falta
activarla y comprobarla entre PCs antes de aprobar el despliegue en oficina.

## Distribucion

- `CLIENTES/HelpDesk-TI-Instalador.exe`: el mismo programa para usuarios, tecnicos
  y administradores, Windows Intel/AMD de 64 bits.
- `SERVIDOR`: esta guia, el acceso para preparar el equipo principal, SQL y
  herramientas de respaldo. El personal no utiliza esta carpeta.
- El kit no contiene datos personales, respaldos, claves privadas ni contrasenas.

La edicion exacta de Windows Server de la oficina sigue pendiente de confirmar.
El instalador no restaura ni migra una base. PostgreSQL lo instala el asistente, solo en un servidor nuevo.
No se ha ejecutado ni verificado en ese Windows Server.

## Servidor nuevo con el asistente

Para una PC de 64 bits con Windows 10, 11 o Windows Server 2019 en adelante, **sin PostgreSQL**:

1. Armar el kit con el instalador oficial de PostgreSQL 18:
   `npm run entrega:instalacion -- "RUTA\postgresql-18.x-windows-x64.exe"`.
2. Instalar HelpDesk desde la carpeta CLIENTES del kit, abrirlo y elegir **Servidor**.
3. Pulsar **Preparar esta PC** y aceptar el permiso de Windows. Instala PostgreSQL y crea la base, las
   claves, los certificados y las reglas del firewall (solo red local).
4. Anotar las dos claves en la Hoja de claves.
5. Pulsar **Guardar instalador para las demas PCs** y usar esa carpeta en cada PC cliente. Lleva
   `helpdesk-conexion.json`, la parte publica del certificado de ese servidor: no hace falta volver a
   compilar el instalador. Los dos archivos van siempre juntos.

Si la PC ya tiene PostgreSQL, el asistente no cambia nada y se siguen las secciones 1 a 3. Para
actualizar un servidor en uso, como el de la oficina, tampoco se usa el asistente.

## 1. Preparar la informacion y los certificados

1. Elegir el equipo principal, responsable de mantenimiento y horarios de respaldo.
2. Respaldar la base vigente de la oficina y ensayar los cambios sobre una copia.
   No reemplazarla con la base de casa, que puede contener datos de ensayo.
3. Revisar PostgreSQL y la tabla `migraciones` de la base. Esta version requiere
   hasta `085_carga_inteligente_parque` y despues `db/usuario_app.sql`. Una base que ya
   existe se actualiza con las migraciones pendientes, en orden y con autorizacion:
   ver `DESARROLADORES/migraciones/LEEME.md` en el repositorio (`db/migraciones` en el paquete para
   Desarrollo de Software). Si la base va atrasada, la app lo avisa al entrar. Una base nueva y vacia se crea con un
   solo archivo:

   ```powershell
   createdb -U postgres -E UTF8 -T template0 HelpDesk
   psql -U postgres -d HelpDesk -X -v ON_ERROR_STOP=1 --single-transaction -f db/base_completa.sql
   psql -U postgres -d HelpDesk -X -v ON_ERROR_STOP=1 -v clave='...' -f db/usuario_app.sql
   ```

   La base nueva trae el administrador `general` con clave temporal `GENERAL`, que
   pide cambiarla al entrar. El escalafon se carga despues desde el programa. Para
   recuperar datos reales se restaura un respaldo, no este archivo.
4. Comprobar las quince imagenes de `db/imagenes/imagenes.json`. Si faltan, cargar
   el lote primero en la copia. Desde `SERVIDOR`, con credenciales bajo custodia:

   ```powershell
   psql -X -v ON_ERROR_STOP=1 --single-transaction -d HelpDesk -f db/imagenes/imagenes.sql
   ```

5. Preparar TLS con el procedimiento de `db/servidor/seguridad_servidor.ps1`.
   Revisar el script antes de autorizar cambios del servidor. El programa de
   escritorio no lo ejecuta ni modifica servicios, registro, red o firewall.
6. Conservar las claves privadas solo en el equipo principal. La conexion
   automatica utiliza `C:\ProgramData\HelpDesk\tls\servidor.crt` y `servidor.key`.
   La cuenta de Windows que ejecute HelpDesk debe tener acceso autorizado a esos
   archivos. No copiar las claves privadas a las PCs cliente.

## 2. Preparar el instalador para la red de destino

El instalador contiene solamente el certificado publico de confianza en
`resources/conexion-publica.json`. Nunca incluye la clave de conexion.

Desde el codigo fuente del despliegue, el equipo de desarrollo prepara la version
con la CA publica del servidor de la institucion:

```powershell
npm run perfil:conexion -- "RUTA\servidor-ca.crt"
npm run build:win
npm run entrega:instalacion
```

`perfil:conexion` no lee config privada ni claves: acepta un certificado publico
de autoridad. Los instaladores y clientes deben corresponder a esa misma CA.
El instalador generado en casa confia en la CA del entorno de casa; antes de la
entrega de oficina se debe reconstruir con la CA de su servidor. No basta con
cambiar la direccion ni se desactiva TLS para aceptar otro servidor.

No entregar copias manuales de la carpeta de trabajo ni su historial Git.

## 3. Activar el equipo principal una vez

1. Instalar HelpDesk en el equipo que tiene PostgreSQL y la base preparada.
2. Si esa PC ya tiene conexion valida, abrir HelpDesk normalmente.
3. Si es una instalacion nueva, abrir HelpDesk normalmente. En **¿Cómo se usará esta
   computadora?** se elige **Servidor**. El responsable escribe una sola vez la clave de conexion
   (helpdesk_app) y pulsa **Guardar y entrar**. No hace falta abrir ningun
   script (`SERVIDOR/Preparar equipo principal.bat` queda solo como respaldo).
4. Al guardar como PC servidor, la conexion automatica para las PCs nuevas
   queda activada y arranca sola. Ingresar como administrador y revisar en
   **Administración > Conexiones en red** que indique que las PCs
   nuevas pueden encontrar HelpDesk. Si dice que no se pudo activar, revisar
   los certificados (paso 5 de la seccion 1).
5. Si se desactivo, se vuelve a activar ahi con **Activar en el equipo principal**.
6. Mantener HelpDesk abierto en el equipo principal durante el uso. El servicio
   de descubrimiento se recuerda para la siguiente apertura, pero no es un
   servicio de Windows y no funciona si el programa esta cerrado.

Solo el administrador puede activar esa opcion. Se admite un servidor con base
local, cuenta limitada `helpdesk_app` y certificado correspondiente al instalador.
El acceso administrativo de PostgreSQL no se distribuye a los clientes.

### Red necesaria

El responsable permite solo en las redes internas autorizadas:

| Puerto   | Uso                                              |
| -------- | ------------------------------------------------ |
| UDP 5444 | Descubrimiento del equipo principal              |
| TCP 5443 | Ingreso inicial cifrado y preparacion automatica |
| TCP 5432 | Conexion habitual de los clientes a PostgreSQL   |

Los anuncios usan multicast local `239.192.77.77`, con alcance de una red.
Si multicast no llega, hay una busqueda alternativa del servicio cifrado en
la subred local, incluida esta misma PC. Se limita a 512 direcciones, tandas
de 16 y un presupuesto de aproximadamente 30 segundos; se reintenta con pausa.
No se escanea Internet. Redes distintas, VLAN, VPN o aislamiento Wi-Fi pueden
impedir el descubrimiento y requieren preparacion del responsable.

El programa no abre puertos de Windows ni cambia adaptadores. Un timeout no
identifica por si solo si la causa es firewall, Windows, servidor apagado o cable.
No anunciar que puede reparar cualquier problema externo automaticamente.

## 4. Usar las PCs cliente

1. Instalar el mismo EXE del despliegue. No instalar PostgreSQL, Node.js, Git o Docker.
2. Abrir HelpDesk en la red autorizada y elegir **Cliente**. El programa busca el servidor.
3. Cuando encuentre la conexion, ingresar con la cuenta habitual. Usuario:
   cedula y clave. Tecnico: nombre y clave existente. Administrador: usuario y clave.
4. La conexion se guarda protegida para ese usuario de Windows y la persona
   entra directamente; no vuelve a escribir sus credenciales para este paso.
5. Las cuentas temporales deben elegir su clave propia antes de generar ordenes.

El administrador habilita las cuentas desde Administracion: Cuentas del personal
o Cuentas de TICs. Un tecnico sin
clave debe establecerla desde una PC ya preparada antes de usar un cliente nuevo.
La recuperacion de cuentas sigue disponible en las PCs ya preparadas.

La configuracion reside por usuario en `%APPDATA%\helpdesk-ti`. Su proteccion
DPAPI no se copia entre PCs o perfiles. La preparacion automatica evita pedirla
a la persona: cada perfil se prepara despues de verificar su cuenta.

### Seguridad y alcance del mecanismo

- Los anuncios UDP no contienen cuentas, claves ni datos del personal.
- Cada candidato se comprueba por HTTPS con la CA incluida en el instalador.
  Un anuncio de red no establece confianza ni aporta certificados aceptados.
- Dos identidades de servidor validas impiden elegir una al azar.
- El servicio valida la cuenta con las funciones existentes de la base y limita
  los intentos. No cambia la sesion del administrador que usa el equipo principal.
- Despues de autenticar, entrega por TLS la conexion limitada exclusivamente al
  proceso principal de ese cliente. Ese proceso verifica tambien la identidad de
  PostgreSQL y protege la clave antes de guardarla. La pantalla no recibe esa clave.
- Se conserva la arquitectura existente de clientes conectados directamente a
  PostgreSQL. Este servicio no es una API para todas las operaciones ni elimina
  la credencial compartida de la arquitectura actual. Un cliente autorizado
  conserva la conexion limitada; para otra separacion de confianza haria falta
  trasladar las operaciones a una API central.
- Al encontrar otra direccion para el servidor habitual, la recuperacion conserva
  TLS e identidad. No reenvia automaticamente operaciones que generen ordenes.

## 5. Respaldos, mantenimiento y piloto

- En la PC servidor, poner la frase en Backup y restauracion > Frase de los respaldos: la app programa
  sola el respaldo diario. Revisar antes sus credenciales, rutas y cuenta de Windows. Ensayar restauracion en otra base.
- Conservar una copia fuera del servidor. Confirmar que las tareas funcionan en
  las condiciones reales de la oficina, tambien sin una sesion interactiva.
- El archivado de `automatico.ts` requiere una instancia de HelpDesk abierta.
- Comprobar primero dos PCs: descubrimiento, ingreso de cada rol, cambio de
  clave temporal, registro de una orden, logos y reconexion tras una caida.
- Las cuentas habilitadas no equivalen a conexiones simultaneas. Medir el uso
  antes de extenderlo a todo el personal; no se ha comprobado carga masiva.
- Para pasar a una version nueva se abre el instalador nuevo en cada PC y se
  pulsa Actualizar (cierra el HelpDesk abierto y conserva configuracion y datos).
  No hay actualizacion desde el programa ni claves de firma. El instalador no
  aplica migraciones SQL.
- El instalador no tiene firma de codigo. El instalador generado no tiene
  certificado de editor de Windows; verificar su origen y huella al distribuirlo.

Las pruebas entre PCs y el piloto de oficina siguen pendientes hasta su ejecucion y
revision; compilar no demuestra que la red permita conectarse.

## 6. Controlar que PCs entran

En **Administración > Conexiones en red** el administrador maestro ve las PCs que
abrieron HelpDesk en los ultimos 30 dias y puede:

- **Bloquear**: nadie entra desde esa PC hasta que se la permita. Pide un motivo.
- **Permitir**: quita el bloqueo.
- **Cerrar sesión**: saca a la persona en un minuto como maximo. Necesita la version
  nueva del programa en esa PC.
- **Eliminar**: quita de la lista una PC sin contacto y sin bloqueo. Si vuelve a abrir
  HelpDesk, aparece otra vez.

La PC servidor no se puede bloquear. Todas las PCs usan la misma cuenta de la base:
este control no reemplaza al firewall ni a `pg_hba.conf`. Falta probarlo con dos PCs.

## Referencia del descubrimiento

El mecanismo se inspira en los anuncios UDP y el metodo alternativo descritos
en el [protocolo publico de LocalSend](https://github.com/localsend/protocol).
Usa un protocolo y puertos propios de HelpDesk; no requiere instalar LocalSend
ni permite intercambiar archivos con esa aplicacion.
