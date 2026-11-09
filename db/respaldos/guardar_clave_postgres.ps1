# Guarda la clave del usuario de PostgreSQL para el respaldo diario (2026-11-09). Se corre UNA vez
# en la PC servidor, con el mismo usuario de Windows que corre la tarea del respaldo:
#   powershell -ExecutionPolicy Bypass -File db\respaldos\guardar_clave_postgres.ps1
# - La clave se escribe aqui (no se ve en pantalla). Antes de guardarla se prueba la conexion.
# - Se guarda en el archivo de claves de PostgreSQL de ese usuario de Windows
#   (%APPDATA%\postgresql\pgpass.conf): pg_dump lo lee solo y nadie mas que ese usuario lo puede
#   leer. Asi la clave no queda escrita en config.json.
# Sin tildes: el PowerShell de Windows las lee mal.

param([string]$Config = (Join-Path $PSScriptRoot '..\..\config.json'))

$ErrorActionPreference = 'Stop'

function Texto([Security.SecureString]$s) {
  $p = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($p) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p) }
}

# En pgpass.conf los ":" y "\" de cada dato van con "\" delante
function Escapar([string]$t) { $t.Replace('\', '\\').Replace(':', '\:') }

try {
  $todo = Get-Content $Config -Raw -Encoding UTF8 | ConvertFrom-Json
  $db = if ($todo.admin) { $todo.admin } else { $todo.db }
  $psql = Get-ChildItem 'C:\Program Files\PostgreSQL\*\bin\psql.exe' |
    Sort-Object { [int]$_.Directory.Parent.Name } -Descending |
    Select-Object -First 1 -ExpandProperty FullName
  if (-not $psql) { throw 'No se encontro psql.exe de PostgreSQL.' }

  Write-Host ''
  Write-Host 'Clave de PostgreSQL para el respaldo diario' -ForegroundColor Cyan
  Write-Host "Servidor $($db.host), puerto $($db.port), usuario $($db.user)"
  Write-Host 'La clave no se ve al escribirla.'
  Write-Host ''

  while ($true) {
    $clave = Texto (Read-Host "Clave del usuario $($db.user)" -AsSecureString)
    $env:PGPASSWORD = $clave
    & $psql -w -h $db.host -p $db.port -U $db.user -d $db.database -At -c 'SELECT 1' 2>$null | Out-Null
    $ok = $LASTEXITCODE -eq 0
    Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue
    if ($ok) { break }
    Write-Host 'No se pudo entrar con esa clave. Otra vez.' -ForegroundColor Yellow
  }

  $carpeta = Join-Path $env:APPDATA 'postgresql'
  New-Item -ItemType Directory -Force $carpeta | Out-Null
  $archivo = Join-Path $carpeta 'pgpass.conf'
  $inicio = '{0}:{1}:*:{2}:' -f (Escapar $db.host), (Escapar "$($db.port)"), (Escapar $db.user)
  # Se reemplaza la linea de este servidor y usuario, si ya habia una
  $lineas = @()
  if (Test-Path $archivo) { $lineas = @(Get-Content $archivo | Where-Object { $_ -and -not $_.StartsWith($inicio) }) }
  $lineas += $inicio + (Escapar $clave)
  Set-Content -Path $archivo -Value $lineas -Encoding ASCII
  $clave = $null

  Write-Host ''
  Write-Host "Listo: clave guardada para el usuario de Windows $env:USERNAME." -ForegroundColor Green
  Write-Host 'Vuelva al chat y escriba "listo".'
} catch {
  Write-Host "ERROR: $($_.Exception.Message)" -ForegroundColor Red
}
Read-Host 'Enter para cerrar'
