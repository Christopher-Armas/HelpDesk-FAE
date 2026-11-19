# Respaldo de la base HelpDesk con pg_dump (formato comprimido de PostgreSQL).
# Se corre en la PC servidor. Lo programa programar_respaldo.ps1 para que corra solo cada dia.
# - Guarda HelpDesk_AAAA-MM-DD_HHMM.backup.cifrado en la carpeta de respaldos: cifrado con la frase
#   de respaldo (cifrado.ps1; la frase la guarda guardar_clave_respaldo.ps1). Si todavia no hay
#   frase, guarda el .backup sin cifrar y lo anota como AVISO.
# - Si hay una copia fuera del servidor (-CopiaEn, o "respaldo": { "copiaEn": "..." } en
#   config.json), por ejemplo \\OTRA-PC\Respaldos o un disco externo, deja ahi una copia del archivo.
# - Borra los de mas de 30 dias, en las dos carpetas.
# - Cierre de año (migracion 031): el primer respaldo de enero se guarda como
#   HelpDesk_cierre_AAAA (el año que termino) y no se borra nunca. Tiene todo el año cerrado.
# Los respaldos tienen datos personales del escalafon: nunca van a git.
# Para restaurar uno: restaurar.ps1. Para probar que se puede restaurar: probar_restauracion.ps1.
# Uso manual:
#   powershell -ExecutionPolicy Bypass -File db\respaldos\respaldo.ps1
# Sin tildes: el PowerShell de Windows las lee mal.

param(
  [string]$Config = (Join-Path $PSScriptRoot '..\..\config.json'),
  # Vacia: la de config.json, D:\Respaldos_HelpDesk o C:\Respaldos_HelpDesk (comun.ps1)
  [string]$Carpeta = '',
  [string]$CopiaEn = '',
  [string]$ArchivoClave = 'C:\ProgramData\HelpDesk\respaldo.clave',
  [int]$Dias = 30
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'cifrado.ps1')
. (Join-Path $PSScriptRoot 'comun.ps1')
$Config = Resolve-ConfigHelpDesk $Config
$Carpeta = Resolve-CarpetaRespaldos $Carpeta $Config
New-Item -ItemType Directory -Force $Carpeta | Out-Null
$registro = Join-Path $Carpeta 'respaldos.log'

function Anotar([string]$texto) {
  $linea = '{0}  {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $texto
  Add-Content -Path $registro -Value $linea -Encoding UTF8
  Write-Output $linea
}

# Borra los respaldos viejos de una carpeta (siempre deja al menos el de hoy). Los de cierre de año
# no se borran nunca.
function Borrar-Viejos([string]$Donde) {
  Get-ChildItem $Donde -Filter 'HelpDesk_*.backup*' |
    Where-Object { $_.Name -notlike 'HelpDesk_cierre_*' } |
    Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$Dias) } |
    ForEach-Object {
      Remove-Item $_.FullName -Force
      Anotar "Borrado por viejo: $($_.FullName)"
    }
}

$plano = $null
try {
  # Con que usuario se conecta: la seccion "admin" de config.json o, si no hay, la de "db".
  # La clave: "password" de esa seccion o, si no esta (lo normal: config.json solo la tiene cifrada
  # para la app), el archivo de claves de PostgreSQL del usuario de Windows que corre la tarea
  # (%APPDATA%\postgresql\pgpass.conf, solo ese usuario lo puede leer; 2026-11-09).
  $todo = Get-Content $Config -Raw -Encoding UTF8 | ConvertFrom-Json
  $db = if ($todo.admin) { $todo.admin } else { $todo.db }
  $pgpass = Join-Path $env:APPDATA 'postgresql\pgpass.conf'
  if (-not $db.password -and -not (Test-Path $pgpass)) {
    throw "Falta la clave de PostgreSQL: no esta en config.json ni en $pgpass."
  }
  if (-not $CopiaEn -and $todo.respaldo -and $todo.respaldo.copiaEn) { $CopiaEn = $todo.respaldo.copiaEn }

  # pg_dump de la version de PostgreSQL mas nueva instalada
  $binPg = Find-BinPostgres
  if (-not $binPg) { throw 'No se encontro pg_dump.exe de PostgreSQL.' }
  $pgDump = Join-Path $binPg 'pg_dump.exe'

  # En enero, si todavia no hay respaldo de cierre del año anterior, este es el de cierre
  $hoy = Get-Date
  $anioCerrado = $hoy.Year - 1
  $yaHayCierre = Get-ChildItem $Carpeta -Filter "HelpDesk_cierre_$anioCerrado.backup*" -ErrorAction SilentlyContinue
  $nombre = if ($hoy.Month -eq 1 -and -not $yaHayCierre) {
    "HelpDesk_cierre_$anioCerrado.backup"
  } else {
    'HelpDesk_{0}.backup' -f ($hoy.ToString('yyyy-MM-dd_HHmm'))
  }
  $plano = Join-Path $Carpeta $nombre
  if ($db.password) { $env:PGPASSWORD = $db.password }
  # Sin los instaladores de las actualizaciones (047, unos 120 MB cada uno): la tabla va vacia. El
  # respaldo sigue pesando poco; despues de restaurar, la version se vuelve a subir desde la app.
  & $pgDump -w -h $db.host -p $db.port -U $db.user -F c -f $plano `
    --exclude-table-data=versiones_app_partes $db.database
  if ($LASTEXITCODE -ne 0) { throw "pg_dump termino con el codigo $LASTEXITCODE." }

  $frase = Read-FraseGuardada $ArchivoClave
  if ($frase) {
    $archivo = "$plano.cifrado"
    Protect-Respaldo $plano $archivo $frase
    Remove-Item $plano -Force
    $plano = $null
  } else {
    $archivo = $plano
    $plano = $null
    Anotar 'AVISO  Sin frase de respaldo: este respaldo NO esta cifrado. Corra guardar_clave_respaldo.ps1.'
  }
  $tamano = [math]::Round((Get-Item $archivo).Length / 1MB, 2)
  Anotar "OK  $archivo ($tamano MB)"

  if ($CopiaEn) {
    try {
      New-Item -ItemType Directory -Force $CopiaEn | Out-Null
      Copy-Item $archivo $CopiaEn -Force
      Anotar "Copia fuera del servidor: $CopiaEn"
      Borrar-Viejos $CopiaEn
    } catch {
      Anotar "ERROR  No se pudo copiar a ${CopiaEn}: $($_.Exception.Message)"
    }
  } else {
    Anotar 'AVISO  Sin copia fuera del servidor (falta -CopiaEn o "respaldo.copiaEn" en config.json).'
  }

  Borrar-Viejos $Carpeta
} catch {
  Anotar "ERROR  $($_.Exception.Message)"
  exit 1
} finally {
  Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue
  # Si algo fallo despues del pg_dump, no deja el respaldo sin cifrar tirado
  if ($plano -and (Test-Path $plano)) { Remove-Item $plano -Force }
}
