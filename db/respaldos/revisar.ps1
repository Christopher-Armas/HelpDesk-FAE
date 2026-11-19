# Revision de esta PC para Backup y restauracion de la app (2026-11-18): comprueba todo lo que
# necesitan los scripts de respaldo y devuelve los datos en JSON. Los textos para la persona los
# arma la app (src/main/revisionRespaldo.ts). No cambia nada en la PC; solo prueba escribir y borrar
# un archivo en la carpeta de respaldos.
# Sin tildes: el PowerShell de Windows las lee mal.

param(
  [string]$Config = (Join-Path $PSScriptRoot '..\..\config.json'),
  [string]$Carpeta = ''
)

$ErrorActionPreference = 'Continue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
. (Join-Path $PSScriptRoot 'comun.ps1')
$Config = Resolve-ConfigHelpDesk $Config
$r = [ordered]@{}

# Modo del lenguaje: si un antivirus o una politica deja PowerShell "restringido", las ventanas y el
# cifrado no funcionan
$r.lenguaje = [string]$ExecutionContext.SessionState.LanguageMode
$r.politica = [string](Get-ExecutionPolicy -Scope MachinePolicy)
try { Add-Type -AssemblyName System.Windows.Forms; $r.ventanas = $true } catch { $r.ventanas = $false }

# config.json con la conexion "admin"
$db = $null
if (-not (Test-Path $Config)) { $r.config = 'falta' } else {
  try {
    $todo = Get-Content $Config -Raw -Encoding UTF8 | ConvertFrom-Json
    $db = $todo.admin
    $r.config = if ($db) { 'ok' } else { 'sinAdmin' }
    $r.claveEnConfig = [bool]($db -and $db.password)
  } catch { $r.config = 'ilegible' }
}
$r.pgpass = Test-Path (Join-Path $env:APPDATA 'postgresql\pgpass.conf')

# PostgreSQL: programas, servicio y conexion
$bin = Find-BinPostgres
$r.bin = $bin
$servicios = @(Get-Service -Name 'postgresql*' -ErrorAction SilentlyContinue)
$r.servicio = if (-not $servicios) { 'noEncontrado' }
  elseif ($servicios | Where-Object { $_.Status -eq 'Running' }) { 'corriendo' } else { 'detenido' }
$r.conexion = 'sinProbar'
if ($bin -and $db) {
  $env:PGCONNECT_TIMEOUT = '5'
  if ($db.password) { $env:PGPASSWORD = [string]$db.password }
  $salida = & (Join-Path $bin 'psql.exe') -w -h $db.host -p $db.port -U $db.user -d $db.database -At -c 'SELECT 1' 2>&1
  Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
  $r.conexion = if ($LASTEXITCODE -eq 0) { 'ok' } else { 'error' }
  $r.conexionDetalle = (($salida | Out-String).Trim() -split "`n")[0]
}

# Carpeta de respaldos: que exista (o se pueda crear), que se pueda escribir y cuanto espacio queda
$Carpeta = Resolve-CarpetaRespaldos $Carpeta $Config
$r.carpeta = $Carpeta
$r.carpetaEscribible = $false
try {
  New-Item -ItemType Directory -Force $Carpeta -ErrorAction Stop | Out-Null
  $prueba = Join-Path $Carpeta ('.prueba_' + [guid]::NewGuid().ToString('N'))
  Set-Content -Path $prueba -Value 'x' -ErrorAction Stop
  Remove-Item $prueba -Force -ErrorAction Stop
  $r.carpetaEscribible = $true
} catch { $r.carpetaError = $_.Exception.Message }
$r.libreMB = $null
try {
  $unidad = New-Object System.IO.DriveInfo ([IO.Path]::GetPathRoot($Carpeta))
  if ($unidad.IsReady) { $r.libreMB = [math]::Round($unidad.AvailableFreeSpace / 1MB) }
} catch { }

# Ultimo respaldo
$ultimo = Get-ArchivosRespaldo $Carpeta |
  Sort-Object LastWriteTime -Descending | Select-Object -First 1
if ($ultimo) {
  $r.ultimo = $ultimo.Name
  $r.ultimoHoras = [math]::Round(((Get-Date) - $ultimo.LastWriteTime).TotalHours, 1)
}

# Frase del respaldo guardada para este usuario de Windows (sin ella no se cifra el respaldo)
$archivoClave = 'C:\ProgramData\HelpDesk\respaldo.clave'
if (-not (Test-Path $archivoClave)) { $r.frase = 'falta' } else {
  try {
    . (Join-Path $PSScriptRoot 'cifrado.ps1')
    $f = Read-FraseGuardada $archivoClave
    $r.frase = if ($f) { 'ok' } else { 'ilegible' }
  } catch { $r.frase = 'ilegible' }
}

# Respaldo automatico programado
$r.tarea = [bool](Get-ScheduledTask -TaskName 'HelpDesk - Respaldo diario' -ErrorAction SilentlyContinue)

# Memorias USB o discos externos conectados
$r.usb = @([IO.DriveInfo]::GetDrives() | Where-Object { $_.IsReady -and $_.DriveType -eq 'Removable' }).Count

# usuario_app.sql (lo corre el asistente al restaurar)
$r.permisos = Test-Path (Join-Path $PSScriptRoot '..\migraciones\usuario_app.sql')

$r | ConvertTo-Json -Compress
