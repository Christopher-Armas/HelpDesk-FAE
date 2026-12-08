# Prepara una PC servidor nueva, de principio a fin. Lo abre la app (Servidor, Preparar esta PC) con
# permiso de administrador; no hace falta correrlo a mano.
# 1. Revisa la PC.             2. Instala PostgreSQL 18 (instalador oficial, sin preguntas).
# 3. Crea la base HelpDesk, la cuenta limitada helpdesk_app y las imagenes.
# 4. Crea los certificados.    5. Activa la conexion cifrada para la red local.
# 6. Firewall y energia.       7. Comprueba todo entrando como lo hara una PC cliente.
# Nunca toca un PostgreSQL que no instalo: si ya hay uno, se detiene. La marca (preparacion.json, en una
# carpeta que solo cambia un administrador) dice que lo instalo este script; con ella se puede volver a
# correr y sigue donde quedo.
# Sin tildes: el PowerShell de Windows las lee mal.

param(
  # JSON con las claves, el instalador de PostgreSQL y el usuario de Windows. Se borra al leerlo
  [Parameter(Mandatory = $true)][string]$Pedido,
  # Aqui se escribe por que paso va; lo lee la app
  [Parameter(Mandatory = $true)][string]$Avance,
  # Solo para las pruebas: usa un PostgreSQL de ensayo ya abierto y no cambia nada de Windows
  [string]$EnsayoBin = '',
  [int]$Puerto = 5432,
  [string]$CarpetaTls = (Join-Path $env:ProgramData 'HelpDesk\tls'),
  [string]$CarpetaComun = (Join-Path $env:CommonProgramFiles 'HelpDesk TI')
)

$ErrorActionPreference = 'Stop'
$sinBom = New-Object Text.UTF8Encoding($false)
$ensayo = [bool]$EnsayoBin
$marca = Join-Path $CarpetaComun 'preparacion.json'
$raizDb = Split-Path $PSScriptRoot -Parent
# Instaladores revisados: en una PC sin internet Windows a veces no puede comprobar la firma
$conocidos = @('44b8187d2db7e866495952d8260a1d7252cbb5125843142e1f0bf30115d23279') # 18.4
$script:paso = 'revisar'

function Avisar([string]$Estado, [string]$Codigo = '', [string]$Detalle = '') {
  $texto = @{ paso = $script:paso; estado = $Estado; codigo = $Codigo; detalle = $Detalle } | ConvertTo-Json -Compress
  # La app puede estar leyendolo justo en ese momento
  for ($i = 0; $i -lt 20; $i++) {
    try { [IO.File]::WriteAllText($Avance, $texto, $sinBom); return } catch { Start-Sleep -Milliseconds 100 }
  }
}
function Paso([string]$Nombre) { $script:paso = $Nombre; Avisar 'haciendo' }
# Una falla con un codigo que la app explica en palabras simples
function Fallar([string]$Codigo, [string]$Detalle = '') {
  $e = New-Object Exception $Detalle
  $e.Data['codigo'] = $Codigo
  throw $e
}

function Leer-Marca { if (Test-Path $marca) { Get-Content $marca -Raw -Encoding UTF8 | ConvertFrom-Json } }
function Escribir-Marca([bool]$Lista) {
  [IO.File]::WriteAllText($marca, (@{ version = 1; lista = $Lista } | ConvertTo-Json -Compress), $sinBom)
}

# Programas de PostgreSQL: lo que escriben como aviso no es una falla; manda el codigo de salida
function Correr([string]$Programa, [string[]]$Datos, [string]$Entrada = $null) {
  $ErrorActionPreference = 'Continue'
  $ruta = Join-Path $script:bin $Programa
  $salida = if ($Entrada) { $Entrada | & $ruta @Datos 2>&1 } else { & $ruta @Datos 2>&1 }
  $codigo = $LASTEXITCODE
  $texto = ($salida | ForEach-Object { "$_" }) -join "`n"
  if ($codigo -ne 0) { Fallar 'BASE' "${Programa}: $($texto.Substring(0, [math]::Min(400, $texto.Length)))" }
  return $texto.Trim()
}
function Sql([string]$Consulta, [string]$Base = 'postgres') {
  return Correr 'psql.exe' @('-X', '-w', '-h', '127.0.0.1', '-p', "$Puerto", '-U', 'postgres', '-d', $Base,
    '-At', '-v', 'ON_ERROR_STOP=1', '-c', $Consulta)
}
# Archivos de db\. La clave de helpdesk_app va por una variable de entorno, no en la linea de comandos
function SqlArchivo([string]$Archivo, [string[]]$Antes = @(), [switch]$Junto) {
  $datos = @('-X', '-q', '-w', '-h', '127.0.0.1', '-p', "$Puerto", '-U', 'postgres', '-d', 'HelpDesk', '-v', 'ON_ERROR_STOP=1')
  if ($Junto) { $datos += '--single-transaction' }
  foreach ($a in $Antes) { $datos += @('-c', $a) }
  [void](Correr 'psql.exe' ($datos + @('-f', (Join-Path $raizDb $Archivo))))
}
function Esperar-Postgres {
  for ($i = 0; $i -lt 60; $i++) {
    try { [void](Sql 'SELECT 1'); return } catch { $ultimo = $_.Exception.Message; Start-Sleep -Seconds 1 }
  }
  Fallar 'POSTGRES_NO_RESPONDE' $ultimo
}
function Permisos([string[]]$Datos) {
  & icacls.exe @Datos /Q | Out-Null
  if ($LASTEXITCODE -ne 0) { Fallar 'PERMISOS' $Datos[0] }
}

$temporales = @()
try {
  Paso 'revisar'
  $p = Get-Content -LiteralPath $Pedido -Raw -Encoding UTF8 | ConvertFrom-Json
  Remove-Item -LiteralPath $Pedido -Force
  foreach ($c in $p.postgres, $p.conexion) {
    if ($c -notmatch '^[A-Z0-9-]{20,60}$') { Fallar 'PEDIDO' }
  }
  if ($p.usuario -notmatch '^S-1-[0-9-]+$') { Fallar 'PEDIDO' }

  foreach ($a in 'base_completa.sql', 'usuario_app.sql', 'imagenes\imagenes.sql') {
    if (-not (Test-Path (Join-Path $raizDb $a))) { Fallar 'ARCHIVOS' $a }
  }
  $net = (Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\NET Framework Setup\NDP\v4\Full' -ErrorAction SilentlyContinue).Release
  if (-not $net -or $net -lt 461808) { Fallar 'WINDOWS_VIEJO' }

  if (-not $ensayo) {
    $yo = New-Object Security.Principal.WindowsPrincipal ([Security.Principal.WindowsIdentity]::GetCurrent())
    if (-not $yo.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { Fallar 'SIN_PERMISO' }
    if (-not [Environment]::Is64BitOperatingSystem) { Fallar 'WINDOWS_VIEJO' }
    $libre = (New-Object IO.DriveInfo $env:SystemDrive).AvailableFreeSpace
    if ($libre -lt 5GB) { Fallar 'ESPACIO' "$([math]::Round($libre / 1GB, 1)) GB" }
  }

  $estado = Leer-Marca
  if ($estado -and $estado.lista) { Fallar 'YA_PREPARADO' }
  $servicio = @(Get-Service -Name 'postgresql*' -ErrorAction SilentlyContinue)
  if (-not $estado -and -not $ensayo) {
    $datosViejos = @(Get-ChildItem (Join-Path $env:ProgramFiles 'PostgreSQL\*\data\PG_VERSION') -ErrorAction SilentlyContinue)
    $ocupado = @(Get-NetTCPConnection -State Listen -LocalPort $Puerto -ErrorAction SilentlyContinue)
    if ($servicio -or $datosViejos) { Fallar 'YA_HAY_POSTGRES' }
    if ($ocupado) { Fallar 'PUERTO_OCUPADO' }
  }
  New-Item -ItemType Directory -Force $CarpetaComun | Out-Null

  Paso 'postgres'
  $env:PGPASSWORD = $p.postgres
  $env:PGCLIENTENCODING = 'UTF8'
  $env:PGCONNECT_TIMEOUT = '5'
  if ($ensayo) { $script:bin = $EnsayoBin } else {
    $script:bin = Join-Path $env:ProgramFiles 'PostgreSQL\18\bin'
    if (-not $servicio) {
      if (-not $p.instalador -or -not (Test-Path -LiteralPath $p.instalador)) { Fallar 'FALTA_INSTALADOR' }
      # Se copia a una carpeta que solo cambia un administrador y se revisa esa copia: asi nadie la
      # cambia entre la revision y la instalacion
      $copia = Join-Path $CarpetaComun 'postgresql-instalador.exe'
      $opciones = Join-Path $CarpetaComun 'postgresql-opciones.txt'
      $temporales += $copia, $opciones
      Copy-Item -LiteralPath $p.instalador $copia -Force
      $firma = Get-AuthenticodeSignature -LiteralPath $copia
      $firmado = $firma.Status -eq 'Valid' -and $firma.SignerCertificate.Subject -match '(^|, )O=EnterpriseDB Corporation(,|$)'
      $huella = (Get-FileHash -LiteralPath $copia -Algorithm SHA256).Hash.ToLower()
      if (-not $firmado -and $huella -notin $conocidos) { Fallar 'INSTALADOR_NO_VALIDO' "$($firma.Status)" }
      $info = (Get-Item -LiteralPath $copia).VersionInfo
      if ("$($info.ProductName)".Trim() -ne 'PostgreSQL' -or "$($info.ProductVersion)".Trim() -notmatch '^18(\.|$)') {
        Fallar 'OTRA_VERSION' "$($info.ProductName) $($info.ProductVersion)"
      }
      [IO.File]::WriteAllLines($opciones, [string[]]@('mode=unattended', 'unattendedmodeui=none',
          'disable-components=pgAdmin,stackbuilder', 'create_shortcuts=0', "serverport=$Puerto",
          "superpassword=$($p.postgres)"), $sinBom)
      # Solo los administradores leen la clave mientras dura la instalacion
      Permisos @($opciones, '/inheritance:r', '/grant:r', '*S-1-5-18:F', '*S-1-5-32-544:F')
      Escribir-Marca $false
      $i = Start-Process -FilePath $copia -ArgumentList "--optionfile `"$opciones`"" -PassThru -WindowStyle Hidden
      [void]$i.Handle
      if (-not $i.WaitForExit(30 * 60000)) { Fallar 'INSTALACION' 'Tardo mas de 30 minutos' }
      if ($i.ExitCode -ne 0) { Fallar 'INSTALACION' "Codigo $($i.ExitCode)" }
      $servicio = @(Get-Service -Name 'postgresql*' -ErrorAction SilentlyContinue)
      if (-not $servicio) { Fallar 'INSTALACION' 'No quedo el servicio' }
    }
    if ($servicio[0].Status -ne 'Running') { Start-Service $servicio[0].Name }
  }
  if ($ensayo) { Escribir-Marca $false }
  Esperar-Postgres

  Paso 'base'
  if ((Sql "SELECT count(*) FROM pg_database WHERE datname = 'HelpDesk'") -eq '0') {
    [void](Correr 'createdb.exe' @('-w', '-h', '127.0.0.1', '-p', "$Puerto", '-U', 'postgres', '-E', 'UTF8', '-T', 'template0', 'HelpDesk'))
  }
  # base_completa.sql entra toda o nada: sin tablas, falta; con tablas, ya esta
  if ((Sql "SELECT count(*) FROM pg_tables WHERE schemaname = 'public'" 'HelpDesk') -eq '0') {
    SqlArchivo 'base_completa.sql' -Junto
  }
  $env:HD_CLAVE = $p.conexion
  SqlArchivo 'usuario_app.sql' -Antes '\getenv clave HD_CLAVE'
  # Si el rol ya estaba de un intento anterior, queda con la clave de este
  [void](Correr 'psql.exe' @('-X', '-q', '-w', '-h', '127.0.0.1', '-p', "$Puerto", '-U', 'postgres', '-d', 'HelpDesk',
      '-v', 'ON_ERROR_STOP=1', '-f', '-') "\getenv clave HD_CLAVE`nALTER ROLE helpdesk_app PASSWORD :'clave';")
  Remove-Item Env:\HD_CLAVE
  SqlArchivo 'imagenes\imagenes.sql' -Junto

  Paso 'certificados'
  $ca = Join-Path $CarpetaTls 'ca.crt'
  $crt = Join-Path $CarpetaTls 'servidor.crt'
  $clave = Join-Path $CarpetaTls 'servidor.key'
  $publico = Join-Path $CarpetaComun 'conexion-publica.json'
  # conexion-publica.json se escribe al final: si existe, los certificados estan completos
  if (-not (Test-Path $publico)) {
    . (Join-Path $PSScriptRoot 'certificados.ps1')
    # Los de un servidor anterior no se borran: se apartan
    if (Test-Path $CarpetaTls) { Rename-Item $CarpetaTls ('{0}.anterior-{1}' -f (Split-Path $CarpetaTls -Leaf), (Get-Date -Format 'yyyyMMdd_HHmmss')) }
    New-Item -ItemType Directory -Force $CarpetaTls | Out-Null
    # Primero los permisos y despues las claves: nunca quedan a la vista
    Permisos @($CarpetaTls, '/inheritance:r', '/grant:r', '*S-1-5-18:(OI)(CI)F', '*S-1-5-32-544:(OI)(CI)F')
    $c = New-CertificadosHelpDesk $env:COMPUTERNAME
    [IO.File]::WriteAllText((Join-Path $CarpetaTls 'ca.key'), $c.CaClave, $sinBom)
    [IO.File]::WriteAllText($ca, $c.Ca, $sinBom)
    [IO.File]::WriteAllText($clave, $c.ServidorClave, $sinBom)
    [IO.File]::WriteAllText($crt, $c.Servidor, $sinBom)
    # PostgreSQL (NetworkService) y quien abre el HelpDesk leen los del servidor, no la clave de la autoridad
    foreach ($f in $crt, $clave) { Permisos @($f, '/grant', '*S-1-5-20:R', "*$($p.usuario):R") }
    # La parte publica: con ella las PCs cliente reconocen a este servidor
    [IO.File]::WriteAllText($publico, (@{ version = 1; ca = $c.Ca } | ConvertTo-Json), $sinBom)
    $c = $null
  }

  Paso 'conexion'
  foreach ($o in "ssl_cert_file = '$($crt -replace '\\', '/')'", "ssl_key_file = '$($clave -replace '\\', '/')'",
    "ssl_min_protocol_version = 'TLSv1.2'", "password_encryption = 'scram-sha-256'", "ssl = 'on'") {
    [void](Sql "ALTER SYSTEM SET $o")
  }
  # Primero el cifrado activo: sin el, PostgreSQL da por mala la linea hostssl
  [void](Sql 'SELECT pg_reload_conf()')
  for ($i = 0; $i -lt 20 -and (Sql 'SHOW ssl') -ne 'on'; $i++) { Start-Sleep -Milliseconds 500 }
  # Desde la red solo entra helpdesk_app, a esta base, cifrado y desde la misma red (samenet)
  $hba = Sql 'SHOW hba_file'
  $linea = 'hostssl  "HelpDesk"  helpdesk_app  samenet  scram-sha-256'
  $lineas = [IO.File]::ReadAllLines($hba)
  if ($lineas -notcontains $linea) {
    [IO.File]::WriteAllLines($hba, [string[]]($lineas + '# HelpDesk: PCs de la red local' + $linea), $sinBom)
  }
  if ((Sql 'SELECT count(*) FROM pg_hba_file_rules WHERE error IS NOT NULL') -ne '0') { Fallar 'CONEXION' 'pg_hba.conf' }
  if (-not $ensayo -and (Sql 'SHOW listen_addresses') -ne '*') {
    [void](Sql "ALTER SYSTEM SET listen_addresses = '*'")
    Restart-Service $servicio[0].Name -Force
    Esperar-Postgres
  } else { [void](Sql 'SELECT pg_reload_conf()') }

  Paso 'windows'
  if (-not $ensayo) {
    # Solo desde la misma red local, aunque Windows la tenga marcada como publica
    foreach ($r in @('TCP', 5432, 'base'), @('TCP', 5443, 'ingreso de PCs nuevas'), @('UDP', 5444, 'busqueda del servidor')) {
      $id = "HelpDesk-TI-$($r[0])-$($r[1])"
      Get-NetFirewallRule -Name $id -ErrorAction SilentlyContinue | Remove-NetFirewallRule
      New-NetFirewallRule -Name $id -DisplayName "HelpDesk TI: $($r[2])" -Direction Inbound -Action Allow `
        -Protocol $r[0] -LocalPort $r[1] -RemoteAddress LocalSubnet -Profile Any -ErrorAction Stop | Out-Null
    }
    # Enchufada, la PC servidor no se suspende: las demas se quedarian sin sistema
    & powercfg.exe /change standby-timeout-ac 0
    & powercfg.exe /change hibernate-timeout-ac 0
  }

  Paso 'comprobar'
  $env:PGPASSWORD = $p.conexion
  $env:PGSSLMODE = 'verify-ca'
  $env:PGSSLROOTCERT = $ca
  $bien = $false
  for ($i = 0; $i -lt 10 -and -not $bien; $i++) {
    try {
      $r = Correr 'psql.exe' @('-X', '-w', '-h', '127.0.0.1', '-p', "$Puerto", '-U', 'helpdesk_app', '-d', 'HelpDesk', '-At', '-c',
        "SELECT (SELECT ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid())::text || ' ' || (SELECT length(valor) FROM configuracion WHERE clave = 'servidor_id')")
      $bien = $r -eq 'true 36'
    } catch { $r = $_.Exception.Message }
    if (-not $bien) { Start-Sleep -Seconds 1 }
  }
  if (-not $bien) { Fallar 'CONEXION' $r }
  Escribir-Marca $true
  Avisar 'listo'
  $salida = 0
} catch {
  $codigo = $_.Exception.Data['codigo']
  if (-not $codigo) { $codigo = 'OTRO' }
  Avisar 'error' $codigo $_.Exception.Message
  $salida = 1
} finally {
  foreach ($v in 'PGPASSWORD', 'HD_CLAVE', 'PGSSLMODE', 'PGSSLROOTCERT') { Remove-Item "Env:\$v" -ErrorAction SilentlyContinue }
  foreach ($t in $temporales) { Remove-Item -LiteralPath $t -Force -ErrorAction SilentlyContinue }
  Remove-Item -LiteralPath $Pedido -Force -ErrorAction SilentlyContinue
}
exit $salida
