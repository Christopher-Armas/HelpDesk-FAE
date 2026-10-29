# Respaldo de la base HelpDesk con pg_dump (formato comprimido de PostgreSQL).
# Se corre en la PC servidor. Lo programa programar_respaldo.ps1 para que corra solo cada dia.
# Guarda HelpDesk_AAAA-MM-DD_HHMM.backup en la carpeta de respaldos y borra los de mas de 30 dias.
# Los respaldos tienen datos personales del escalafon: nunca van a git.
# Para restaurar uno (como postgres, en una base vacia):
#   pg_restore -U postgres -d HelpDesk --clean --if-exists "D:\Respaldos_HelpDesk\HelpDesk_....backup"
# Uso manual:
#   powershell -ExecutionPolicy Bypass -File db\respaldos\respaldo.ps1

param(
  [string]$Config = (Join-Path $PSScriptRoot '..\..\config.json'),
  [string]$Carpeta = 'D:\Respaldos_HelpDesk',
  [int]$Dias = 30
)

$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force $Carpeta | Out-Null
$registro = Join-Path $Carpeta 'respaldos.log'

function Anotar([string]$texto) {
  $linea = '{0}  {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $texto
  Add-Content -Path $registro -Value $linea -Encoding UTF8
  Write-Output $linea
}

try {
  # Seccion "admin" (postgres): la de "db" es de la app, con usuario limitado y clave cifrada
  $todo = Get-Content $Config -Raw -Encoding UTF8 | ConvertFrom-Json
  $db = if ($todo.admin) { $todo.admin } else { $todo.db }
  if (-not $db.password) { throw 'Falta la seccion admin (usuario postgres con su clave) en config.json.' }

  # pg_dump de la version de PostgreSQL mas nueva instalada
  $pgDump = Get-ChildItem 'C:\Program Files\PostgreSQL\*\bin\pg_dump.exe' |
    Sort-Object { [int]$_.Directory.Parent.Name } -Descending |
    Select-Object -First 1 -ExpandProperty FullName
  if (-not $pgDump) { throw 'No se encontro pg_dump.exe de PostgreSQL.' }

  $archivo = Join-Path $Carpeta ('HelpDesk_{0}.backup' -f (Get-Date -Format 'yyyy-MM-dd_HHmm'))
  $env:PGPASSWORD = $db.password
  & $pgDump -w -h $db.host -p $db.port -U $db.user -F c -f $archivo $db.database
  if ($LASTEXITCODE -ne 0) { throw "pg_dump termino con el codigo $LASTEXITCODE." }

  $tamano = [math]::Round((Get-Item $archivo).Length / 1MB, 2)
  Anotar "OK  $archivo ($tamano MB)"

  # Borra los respaldos viejos (siempre deja al menos el de hoy)
  Get-ChildItem $Carpeta -Filter 'HelpDesk_*.backup' |
    Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$Dias) } |
    ForEach-Object {
      Remove-Item $_.FullName -Force
      Anotar "Borrado por viejo: $($_.Name)"
    }
} catch {
  Anotar "ERROR  $($_.Exception.Message)"
  exit 1
} finally {
  Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue
}
