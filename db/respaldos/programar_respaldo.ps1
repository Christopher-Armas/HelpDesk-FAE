# Programa en Windows el respaldo diario y la prueba de restauracion, en la PC servidor. Lo normal es
# que lo haga la app (con -DesdeApp): al poner la frase de los respaldos, o con "Programar ahora" en
# Backup y restauracion. A mano, con el mismo usuario que guardo la frase:
#   powershell -ExecutionPolicy Bypass -File db\respaldos\programar_respaldo.ps1
# Crea dos tareas:
# - "HelpDesk - Respaldo diario": todos los dias a las 10:00 y a las 13:30 (dos veces al dia desde el
#   2026-11-18: ante una falla se pierde a lo mas media manana de trabajo).
# - "HelpDesk - Prueba de restauracion": cada 4 semanas, el lunes a las 14:00
#   (probar_restauracion.ps1).
# Corren con la sesion de Windows de ese usuario iniciada (puede estar bloqueada). Si a esa hora la PC
# esta apagada, corren cuando se pueda.
# Para quitarlas:
#   Unregister-ScheduledTask -TaskName 'HelpDesk - Respaldo diario'
#   Unregister-ScheduledTask -TaskName 'HelpDesk - Prueba de restauracion'
# Sin tildes: el PowerShell de Windows las lee mal.

param(
  [string[]]$Horas = @('10:00', '13:30'),
  [string]$HoraPrueba = '14:00',
  # config.json que usaran las tareas. Vacio: lo busca cada script (comun.ps1)
  [string]$Config = '',
  [string]$ArchivoClave = 'C:\ProgramData\HelpDesk\respaldo.clave',
  # Desde la app solo se crean las tareas que falten, para no cambiar un horario puesto por TICs.
  # Responde con una palabra: PROGRAMADO, SIN_FRASE, SIN_PERMISO o ERROR.
  [switch]$DesdeApp
)

$ErrorActionPreference = 'Stop'

function Programar([string]$Nombre, [string]$Script, $Cuando, [string]$Descripcion) {
  if ($DesdeApp -and (Get-ScheduledTask -TaskName $Nombre -ErrorAction SilentlyContinue)) { return }
  $argumentos = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$Script`""
  if ($Config) { $argumentos += " -Config `"$Config`"" }
  $accion = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument $argumentos
  $opciones = New-ScheduledTaskSettingsSet -StartWhenAvailable -DontStopIfGoingOnBatteries `
    -AllowStartIfOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 30)
  # -ErrorAction va aqui: este comando no toma el $ErrorActionPreference del script
  Register-ScheduledTask -TaskName $Nombre -Action $accion -Trigger $Cuando -Settings $opciones `
    -Description $Descripcion -Force -ErrorAction Stop | Out-Null
}

function Programar-Todo {
  Programar 'HelpDesk - Respaldo diario' (Join-Path $PSScriptRoot 'respaldo.ps1') `
    @($Horas | ForEach-Object { New-ScheduledTaskTrigger -Daily -At $_ }) `
    'Respaldo cifrado de la base HelpDesk, dos veces al dia (db\respaldos\respaldo.ps1)'
  Programar 'HelpDesk - Prueba de restauracion' (Join-Path $PSScriptRoot 'probar_restauracion.ps1') `
    (New-ScheduledTaskTrigger -Weekly -WeeksInterval 4 -DaysOfWeek Monday -At $HoraPrueba) `
    'Prueba que el ultimo respaldo se puede restaurar (db\respaldos\probar_restauracion.ps1)'
}

if ($DesdeApp) {
  # Las tareas corren con este usuario: tiene que poder leer la frase
  . (Join-Path $PSScriptRoot 'cifrado.ps1')
  $frase = $null
  try { $frase = Read-FraseGuardada $ArchivoClave } catch { }
  if (-not $frase) { Write-Output 'SIN_FRASE'; exit 2 }
  try {
    Programar-Todo
    Write-Output 'PROGRAMADO'
    exit 0
  } catch {
    if ($_.Exception -is [UnauthorizedAccessException] -or $_.FullyQualifiedErrorId -like '*0x80070005*') {
      Write-Output 'SIN_PERMISO'
    } else { Write-Output "ERROR $($_.FullyQualifiedErrorId)" }
    exit 1
  }
}

Programar-Todo
Get-ScheduledTask -TaskName 'HelpDesk - *' | Select-Object TaskName, State
