# Seguridad de PostgreSQL en la PC servidor (seguridad de prioridad media, 2026-10-28).
# Se corre UNA vez en la PC servidor, en un PowerShell como administrador, desde la carpeta del
# proyecto:
#   powershell -ExecutionPolicy Bypass -File db\servidor\seguridad_servidor.ps1
# Hace:
# 1. Crea una autoridad de certificados propia del HelpDesk y el certificado del servidor
#    (con el openssl que trae Git), en C:\ProgramData\HelpDesk\tls. Solo SYSTEM, los
#    administradores y el servicio de PostgreSQL pueden leer esa carpeta.
# 2. Activa TLS en PostgreSQL (ssl = on, TLS 1.2 como minimo) y deja las claves con SCRAM-SHA-256.
# 3. En pg_hba.conf: las conexiones por la red pasan de "host" a "hostssl" (sin cifrar se
#    rechazan) y se desactiva cualquier linea que deje entrar a postgres desde la red: postgres solo
#    entra desde la misma PC (CIS Benchmark de PostgreSQL). Antes guarda una copia del archivo.
# 4. Copia el certificado de la autoridad como servidor-ca.crt junto a config.json. Ese archivo
#    (no es secreto) se copia a cada PC cliente y en su config.json se agrega:
#      "db": { ..., "ssl": { "ca": "servidor-ca.crt" } }
# Se puede volver a correr: no rehace los certificados si ya existen.
# Sin tildes: el PowerShell de Windows las lee mal.

param(
  [string]$Config = (Join-Path $PSScriptRoot '..\..\config.json'),
  [string]$Carpeta = 'C:\ProgramData\HelpDesk\tls',
  # Usuario de Windows que abre el HelpDesk en esta PC: necesita leer el certificado y la clave del
  # servidor para la conexion automatica (inicioServidor.ts). No recibe la clave de la autoridad.
  [string]$UsuarioHelpDesk = "$env:USERDOMAIN\$env:USERNAME"
)

$ErrorActionPreference = 'Stop'

$todo = Get-Content $Config -Raw -Encoding UTF8 | ConvertFrom-Json
$admin = if ($todo.admin) { $todo.admin } else { $todo.db }
# La clave de postgres puede estar en config.json o en pgpass.conf de este usuario de Windows
# (guardar_clave_postgres.ps1); psql -w la lee de ahi
if ($admin.user -ne 'postgres') {
  throw 'Falta la seccion admin (usuario postgres) en config.json.'
}

$psql = Get-ChildItem 'C:\Program Files\PostgreSQL\*\bin\psql.exe' |
  Sort-Object { [int]$_.Directory.Parent.Name } -Descending |
  Select-Object -First 1 -ExpandProperty FullName
if (-not $psql) { throw 'No se encontro psql.exe de PostgreSQL.' }

$openssl = @(
  'C:\Program Files\Git\usr\bin\openssl.exe',
  'C:\Program Files\Git\mingw64\bin\openssl.exe'
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $openssl) { $openssl = (Get-Command openssl.exe -ErrorAction SilentlyContinue).Source }
if (-not $openssl) { throw 'No se encontro openssl.exe. Instale Git para Windows (lo trae).' }

# openssl escribe su progreso en la salida de errores: PowerShell 5.1 lo tomaria como error
function Openssl([string]$queHace) {
  $antes = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  & $openssl @args 2>&1 | Out-Null
  $codigo = $LASTEXITCODE
  $ErrorActionPreference = $antes
  if ($codigo -ne 0) { throw "No se pudo $queHace." }
}

function Sql([string]$consulta) {
  if ($admin.password) { $env:PGPASSWORD = $admin.password }
  try {
    $r = & $psql -w -h $admin.host -p $admin.port -U $admin.user -d $admin.database -At -c $consulta
    if ($LASTEXITCODE -ne 0) { throw "psql fallo: $consulta" }
    return $r
  } finally {
    Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue
  }
}

# 1. Certificados
New-Item -ItemType Directory -Force $Carpeta | Out-Null
$ca = Join-Path $Carpeta 'ca.crt'
$caClave = Join-Path $Carpeta 'ca.key'
$crt = Join-Path $Carpeta 'servidor.crt'
$clave = Join-Path $Carpeta 'servidor.key'
if (-not (Test-Path $crt)) {
  # openssl de Git no encuentra su archivo de configuracion: se le da uno minimo
  $cnf = Join-Path $env:TEMP 'helpdesk_openssl.cnf'
  Set-Content $cnf "[req]`ndistinguished_name = dn`n[dn]`n" -Encoding ASCII
  $env:OPENSSL_CONF = $cnf
  try {
    Openssl 'crear la autoridad de certificados' req -x509 -newkey rsa:3072 -nodes -sha256 `
      -days 3650 -keyout $caClave -out $ca -subj '/CN=HelpDesk TI FAE - autoridad del servidor' `
      -addext 'basicConstraints=critical,CA:TRUE' -addext 'keyUsage=critical,keyCertSign,cRLSign'
    $csr = Join-Path $Carpeta 'servidor.csr'
    Openssl 'crear la clave del servidor' req -newkey rsa:3072 -nodes -sha256 -keyout $clave `
      -out $csr -subj "/CN=$env:COMPUTERNAME"
    $ext = Join-Path $env:TEMP 'helpdesk_ext.cnf'
    Set-Content $ext ("subjectAltName = DNS:$env:COMPUTERNAME,DNS:localhost,IP:127.0.0.1`n" +
      "extendedKeyUsage = serverAuth`nkeyUsage = critical,digitalSignature,keyEncipherment") -Encoding ASCII
    Openssl 'firmar el certificado del servidor' x509 -req -sha256 -days 1825 -in $csr -CA $ca `
      -CAkey $caClave -CAcreateserial -out $crt -extfile $ext
    Remove-Item $csr, $ext -ErrorAction SilentlyContinue
  } finally {
    Remove-Item $cnf -ErrorAction SilentlyContinue
    Remove-Item Env:\OPENSSL_CONF -ErrorAction SilentlyContinue
  }
  Write-Output 'Certificados creados (autoridad por 10 anios, servidor por 5 anios).'
} else {
  Write-Output 'Los certificados ya existian: no se rehacen.'
}

# 4. El certificado de la autoridad (no es secreto) para las PC clientes. Se copia antes de cerrar
# la carpeta, que despues solo pueden leer SYSTEM, los administradores y PostgreSQL.
$destino = Join-Path (Split-Path $Config -Parent) 'servidor-ca.crt'
Copy-Item $ca $destino -Force

# Permisos de la carpeta: SYSTEM, administradores y la cuenta del servicio de PostgreSQL
$servicio = Get-CimInstance Win32_Service | Where-Object Name -like 'postgresql*' |
  Sort-Object Name -Descending | Select-Object -First 1
$cuenta = if ($servicio) { $servicio.StartName } else { 'NT AUTHORITY\NetworkService' }
# Los permisos se ponen solo en la carpeta y los archivos los heredan (/reset). Con /T, icacls les
# quitaba la herencia a los archivos sin darles permisos: nadie, ni PostgreSQL, podia leerlos.
& icacls $Carpeta /inheritance:r /grant:r '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-544:(OI)(CI)F' `
  "${cuenta}:(OI)(CI)R" /Q | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'No se pudieron poner los permisos de la carpeta de certificados.' }
& icacls (Join-Path $Carpeta '*') /reset /Q | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'No se pudieron poner los permisos de los certificados.' }
# El HelpDesk de esta PC lee el certificado y la clave del servidor (no la de la autoridad, ca.key)
foreach ($f in $crt, $clave) {
  & icacls $f /grant "${UsuarioHelpDesk}:R" /Q | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "No se pudo dar lectura de $f a $UsuarioHelpDesk." }
}

# 2. TLS en PostgreSQL. ALTER SYSTEM lo guarda en postgresql.auto.conf; se aplica sin reiniciar.
$crtSql = $crt -replace '\\', '/'
$claveSql = $clave -replace '\\', '/'
Sql "ALTER SYSTEM SET ssl_cert_file = '$crtSql'" | Out-Null
Sql "ALTER SYSTEM SET ssl_key_file = '$claveSql'" | Out-Null
Sql "ALTER SYSTEM SET ssl_min_protocol_version = 'TLSv1.2'" | Out-Null
Sql "ALTER SYSTEM SET password_encryption = 'scram-sha-256'" | Out-Null
Sql "ALTER SYSTEM SET ssl = 'on'" | Out-Null
Sql 'SELECT pg_reload_conf()' | Out-Null
Start-Sleep -Seconds 2
# Se prueba con una conexion cifrada de verdad: "SHOW ssl" dice "on" aunque PostgreSQL no haya
# podido leer el certificado
$env:PGSSLMODE = 'require'
try {
  $cifrada = Sql 'SELECT ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid()'
} catch {
  $cifrada = $null
} finally {
  Remove-Item Env:\PGSSLMODE -ErrorAction SilentlyContinue
}
if ($cifrada -ne 't') {
  throw 'PostgreSQL no activo TLS. Revise el registro del servidor (carpeta log de PostgreSQL).'
}

# 3. pg_hba.conf
$hba = Sql 'SHOW hba_file'
$lineas = Get-Content $hba -Encoding UTF8
$cambios = 0
$nuevas = foreach ($linea in $lineas) {
  $campos = ($linea.Trim() -split '\s+')
  $esRed = $campos.Count -ge 5 -and $campos[0] -eq 'host' -and
    $campos[3] -notin @('127.0.0.1/32', '::1/128')
  if ($esRed -and ($campos[2] -in @('postgres', 'all'))) {
    $cambios++
    "# Desactivada por seguridad_servidor.ps1 (postgres solo desde esta PC): $linea"
  } elseif ($esRed) {
    $cambios++
    $linea -replace '^\s*host\b', 'hostssl'
  } else {
    $linea
  }
}
if ($cambios -gt 0) {
  Copy-Item $hba "$hba.antes_tls_$(Get-Date -Format 'yyyyMMdd_HHmm')"
  # Sin BOM: con BOM, PostgreSQL leeria mal la primera linea
  [IO.File]::WriteAllLines($hba, [string[]]$nuevas, (New-Object Text.UTF8Encoding($false)))
  Sql 'SELECT pg_reload_conf()' | Out-Null
  Write-Output "pg_hba.conf: $cambios linea(s) cambiadas (hay una copia del original)."
} else {
  Write-Output 'pg_hba.conf: no habia conexiones de red sin cifrar ni postgres desde la red.'
}

Write-Output "Listo. TLS activado. Copie $destino a cada PC cliente, junto a su config.json."
