# Restaura un respaldo (cifrado o no) en una base NUEVA. Nunca pisa la base HelpDesk en uso.
#   powershell -ExecutionPolicy Bypass -File db\respaldos\restaurar.ps1 -Archivo "D:\Respaldos_HelpDesk\HelpDesk_....backup.cifrado"
# - Si el archivo esta cifrado, usa la frase guardada en esta PC; si no hay (por ejemplo, en otra
#   PC porque el servidor se dano), la pide (no se ve al escribirla).
# - Crea la base -Base (por omision HelpDesk_restaurada) y restaura ahi. Para usarla de verdad:
#   revisarla y luego cambiar los nombres (ALTER DATABASE ... RENAME) con la app cerrada.
# Sin tildes: el PowerShell de Windows las lee mal.

param(
  [Parameter(Mandatory = $true)][string]$Archivo,
  [string]$Base = 'HelpDesk_restaurada',
  [string]$Config = (Join-Path $PSScriptRoot '..\..\config.json'),
  [string]$ArchivoClave = 'C:\ProgramData\HelpDesk\respaldo.clave',
  # Para un respaldo de antes de cambiar la frase: pide la anterior
  [switch]$PedirFrase
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'cifrado.ps1')
if ($Base -eq 'HelpDesk') { throw 'No se restaura sobre la base en uso. Elija otro nombre con -Base.' }

. (Join-Path $PSScriptRoot 'comun.ps1')
$Config = Resolve-ConfigHelpDesk $Config
$todo = Get-Content $Config -Raw -Encoding UTF8 | ConvertFrom-Json
$db = if ($todo.admin) { $todo.admin } else { $todo.db }
# La clave de postgres esta en config.json o, desde el 2026-11-09, en pgpass.conf (-w la lee sola).
# Para una persona que no sabe de bases de datos esta el asistente (asistente_restaurar.ps1), que
# se abre desde la app en Backup y restauracion.
$bin = Find-BinPostgres
if (-not $bin) { throw 'En esta PC no se encontro PostgreSQL (pg_dump, pg_restore y psql).' }

$temporal = $null
try {
  $origen = $Archivo
  if ($Archivo -like '*.cifrado') {
    $frase = $null
    if (-not $PedirFrase) { $frase = Read-FraseGuardada $ArchivoClave }
    if (-not $frase) {
      $segura = Read-Host 'Frase de respaldo' -AsSecureString
      $p = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($segura)
      try { $frase = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($p) }
      finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p) }
    }
    $temporal = Join-Path $env:TEMP ('restaurar_{0}.backup' -f [guid]::NewGuid())
    Unprotect-Respaldo $Archivo $temporal $frase
    $origen = $temporal
  }

  if ($db.password) { $env:PGPASSWORD = $db.password }
  & (Join-Path $bin 'createdb.exe') -w -h $db.host -p $db.port -U $db.user $Base
  if ($LASTEXITCODE -ne 0) { throw "No se pudo crear la base $Base (puede que ya exista)." }
  & (Join-Path $bin 'pg_restore.exe') -w -h $db.host -p $db.port -U $db.user -d $Base $origen
  if ($LASTEXITCODE -ne 0) { throw "pg_restore termino con el codigo $LASTEXITCODE." }
  Write-Output "Restaurado en la base $Base."
} finally {
  Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue
  if ($temporal -and (Test-Path $temporal)) { Remove-Item $temporal -Force }
}
