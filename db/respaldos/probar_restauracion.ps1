# Prueba que el ultimo respaldo se puede restaurar (ISO 27002, control 8.13: los respaldos se
# prueban). La programa programar_respaldo.ps1 cada 4 semanas; tambien se puede correr a mano:
#   powershell -ExecutionPolicy Bypass -File db\respaldos\probar_restauracion.ps1
# 1. Toma el respaldo mas nuevo de la carpeta y lo descifra con la frase guardada.
# 2. Lo restaura en una base aparte (HelpDesk_prueba_restauracion), nunca en HelpDesk.
# 3. Compara con la base en uso: las mismas migraciones y el personal, los tickets y su historial
#    presentes (pueden ser menos que ahora: el respaldo es de antes).
# 4. Borra la base de prueba y el archivo descifrado, y anota el resultado en respaldos.log.
# Sin tildes: el PowerShell de Windows las lee mal.

param(
  [string]$Config = (Join-Path $PSScriptRoot '..\..\config.json'),
  [string]$Carpeta = '',
  [string]$ArchivoClave = 'C:\ProgramData\HelpDesk\respaldo.clave'
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'cifrado.ps1')
$prueba = 'HelpDesk_prueba_restauracion'

function Anotar([string]$texto) {
  $linea = '{0}  {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $texto
  Add-Content -Path $registro -Value $linea -Encoding UTF8
  Write-Output $linea
}

. (Join-Path $PSScriptRoot 'comun.ps1')
$Config = Resolve-ConfigHelpDesk $Config
$todo = Get-Content $Config -Raw -Encoding UTF8 | ConvertFrom-Json
$db = if ($todo.admin) { $todo.admin } else { $todo.db }
$Carpeta = Resolve-CarpetaRespaldos $Carpeta $Config
# Despues de saber la carpeta: la tarea programada no la pasa
$registro = Join-Path $Carpeta 'respaldos.log'
$bin = Find-BinPostgres
if (-not $bin) { throw 'En esta PC no se encontro PostgreSQL (pg_dump, pg_restore y psql).' }
$psql = Join-Path $bin 'psql.exe'

function Contar([string]$base) {
  $consulta = "SELECT (SELECT string_agg(version, ',' ORDER BY version) FROM migraciones) || '|' ||
    (SELECT count(*) FROM personal) || '|' || (SELECT count(*) FROM tickets) || '|' ||
    (SELECT count(*) FROM ticket_historial)"
  $r = & $psql -w -h $db.host -p $db.port -U $db.user -d $base -At -c $consulta
  if ($LASTEXITCODE -ne 0) { throw "No se pudo contar en $base." }
  $c = $r -split '\|'
  return @{ Migraciones = $c[0]; Personal = [int]$c[1]; Tickets = [int]$c[2]; Historial = [int]$c[3] }
}

$temporal = $null
$env:PGPASSWORD = $db.password
try {
  $ultimo = Get-ArchivosRespaldo $Carpeta 'HelpDesk_*.backup*' |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if (-not $ultimo) { throw "No hay respaldos en $Carpeta." }
  $origen = $ultimo.FullName
  if ($origen -like '*.cifrado') {
    $frase = Read-FraseGuardada $ArchivoClave
    if (-not $frase) { throw 'No hay frase de respaldo guardada en esta PC (guardar_clave_respaldo.ps1).' }
    $temporal = Join-Path $env:TEMP ('prueba_{0}.backup' -f [guid]::NewGuid())
    Unprotect-Respaldo $origen $temporal $frase
    $origen = $temporal
  }

  & (Join-Path $bin 'dropdb.exe') -w -h $db.host -p $db.port -U $db.user --if-exists $prueba
  & (Join-Path $bin 'createdb.exe') -w -h $db.host -p $db.port -U $db.user $prueba
  if ($LASTEXITCODE -ne 0) { throw "No se pudo crear la base $prueba." }
  & (Join-Path $bin 'pg_restore.exe') -w -h $db.host -p $db.port -U $db.user -d $prueba $origen
  if ($LASTEXITCODE -ne 0) { throw "pg_restore termino con el codigo $LASTEXITCODE." }

  $restaurada = Contar $prueba
  $actual = Contar $db.database
  $problemas = @()
  if ($restaurada.Migraciones -ne $actual.Migraciones) { $problemas += 'las migraciones no son las mismas' }
  # En un servidor nuevo todavia no hay personal: solo es una falla si la base en uso si lo tiene
  if ($restaurada.Personal -le 0 -and $actual.Personal -gt 0) { $problemas += 'el personal esta vacio' }
  if ($restaurada.Tickets -gt $actual.Tickets) { $problemas += 'tiene mas tickets que la base en uso' }
  $resumen = "personal $($restaurada.Personal), tickets $($restaurada.Tickets) (ahora $($actual.Tickets)), historial $($restaurada.Historial)"
  if ($problemas) {
    Anotar "PRUEBA ERROR  $($ultimo.Name): $($problemas -join '; '). $resumen"
    exit 1
  }
  Anotar "PRUEBA OK  $($ultimo.Name) se restaura bien: $resumen"
} catch {
  Anotar "PRUEBA ERROR  $($_.Exception.Message)"
  exit 1
} finally {
  & (Join-Path $bin 'dropdb.exe') -w -h $db.host -p $db.port -U $db.user --if-exists $prueba 2>$null
  Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue
  if ($temporal -and (Test-Path $temporal)) { Remove-Item $temporal -Force }
}
