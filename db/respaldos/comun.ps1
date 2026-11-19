# Busquedas comunes de los scripts de respaldo (2026-11-18): no dar nada por hecho de la PC.
# Lo cargan con ". (Join-Path $PSScriptRoot 'comun.ps1')" respaldo.ps1, copiar_a_usb.ps1,
# asistente_restaurar.ps1, restaurar.ps1, probar_restauracion.ps1, guardar_clave_postgres.ps1 y
# revisar.ps1 (la Revision de esta PC de la app).
# Sin tildes: el PowerShell de Windows las lee mal.

# Version de una carpeta de PostgreSQL ("18", "16.2", "15-beta"): solo los numeros del principio.
# Con [int] directo, un nombre como "18beta" hacia caer el script.
function Get-VersionPostgres([string]$Nombre) {
  if ($Nombre -match '^(\d+)(?:\.(\d+))?') {
    return [double]("{0}.{1}" -f $Matches[1], $(if ($Matches[2]) { $Matches[2] } else { '0' }))
  }
  return 0
}

# Carpeta bin de PostgreSQL con pg_dump, pg_restore y psql, la de version mas nueva. Busca en:
# - Archivos de programa (64 y 32 bits, en el disco que tenga Windows),
# - el registro de Windows (donde lo anota el instalador de PostgreSQL, aunque este en otro disco),
# - las carpetas del PATH.
# Si no la encuentra, devuelve $null.
function Find-BinPostgres {
  $candidatas = New-Object System.Collections.Generic.List[string]
  foreach ($pf in @($env:ProgramFiles, ${env:ProgramFiles(x86)}, $env:ProgramW6432) | Where-Object { $_ }) {
    Get-ChildItem (Join-Path $pf 'PostgreSQL') -Directory -ErrorAction SilentlyContinue |
      ForEach-Object { $candidatas.Add((Join-Path $_.FullName 'bin')) }
  }
  foreach ($clave in 'HKLM:\SOFTWARE\PostgreSQL\Installations', 'HKLM:\SOFTWARE\WOW6432Node\PostgreSQL\Installations') {
    Get-ChildItem $clave -ErrorAction SilentlyContinue | ForEach-Object {
      $base = (Get-ItemProperty $_.PSPath -ErrorAction SilentlyContinue).'Base Directory'
      if ($base) { $candidatas.Add((Join-Path $base 'bin')) }
    }
  }
  $enPath = Get-Command pg_dump.exe -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($enPath) { $candidatas.Add((Split-Path $enPath.Source)) }

  $validas = $candidatas | Select-Object -Unique | Where-Object {
    (Test-Path (Join-Path $_ 'pg_dump.exe')) -and (Test-Path (Join-Path $_ 'pg_restore.exe')) -and
    (Test-Path (Join-Path $_ 'psql.exe'))
  }
  return $validas | Sort-Object { Get-VersionPostgres (Split-Path (Split-Path $_) -Leaf) } -Descending |
    Select-Object -First 1
}

# Los archivos de respaldo de una carpeta; si la carpeta (o su unidad) no existe, ninguno. Con
# Get-ChildItem directo, una unidad que no existe daba un error confuso ("parametro File").
function Get-ArchivosRespaldo([string]$Carpeta, [string]$Filtro = 'HelpDesk_*.backup.cifrado') {
  if (-not $Carpeta -or -not (Test-Path -LiteralPath $Carpeta -PathType Container)) { return @() }
  return @(Get-ChildItem -LiteralPath $Carpeta -File -Filter $Filtro -ErrorAction SilentlyContinue)
}

# config.json del HelpDesk (2026-11-19). En desarrollo esta junto al codigo (..\..\config.json, el
# valor por defecto de -Config). Con el HelpDesk instalado esta en la carpeta de datos del usuario
# (%APPDATA%\helpdesk-ti) o junto al .exe; desde la app se pasa siempre con -Config.
function Resolve-ConfigHelpDesk([string]$Config) {
  if ($Config -and (Test-Path -LiteralPath $Config)) { return $Config }
  $candidatas = @(
    (Join-Path $env:APPDATA 'helpdesk-ti\config.json'),
    (Join-Path $PSScriptRoot '..\..\..\..\config.json')
  )
  foreach ($c in $candidatas) { if (Test-Path -LiteralPath $c) { return $c } }
  return $Config
}

# Carpeta de los respaldos. En orden:
# 1. la que se pase al script (-Carpeta),
# 2. "respaldo.carpeta" de config.json,
# 3. D:\Respaldos_HelpDesk si D: es un disco fijo de la PC (no una USB ni un lector de CD),
# 4. Respaldos_HelpDesk en el disco de Windows (C:).
# Asi una PC sin disco D: igual respalda, y si D: es una USB no se respalda en ella por error.
function Resolve-CarpetaRespaldos([string]$Carpeta, [string]$Config) {
  if ($Carpeta) { return $Carpeta }
  if ($Config -and (Test-Path $Config)) {
    try {
      $todo = Get-Content $Config -Raw -Encoding UTF8 | ConvertFrom-Json
      if ($todo.respaldo -and $todo.respaldo.carpeta) { return [string]$todo.respaldo.carpeta }
    } catch { }
  }
  try {
    $d = New-Object System.IO.DriveInfo 'D'
    if ($d.IsReady -and $d.DriveType -eq 'Fixed') { return 'D:\Respaldos_HelpDesk' }
  } catch { }
  return (Join-Path $env:SystemDrive 'Respaldos_HelpDesk')
}
