# Programa en Windows el respaldo diario y la prueba de restauracion. Se corre UNA vez en la PC
# servidor, con el mismo usuario que corrio guardar_clave_respaldo.ps1:
#   powershell -ExecutionPolicy Bypass -File db\respaldos\programar_respaldo.ps1
# Crea dos tareas:
# - "HelpDesk - Respaldo diario": todos los dias a las 10:00 y a las 13:30 (dos veces al dia desde el
#   2026-11-18: ante una falla se pierde a lo mas media manana de trabajo).
# - "HelpDesk - Prueba de restauracion": cada 4 semanas, el lunes a las 14:00
#   (probar_restauracion.ps1).
# Si a esa hora la PC esta apagada, corren apenas se encienda.
# Para quitarlas:
#   Unregister-ScheduledTask -TaskName 'HelpDesk - Respaldo diario'
#   Unregister-ScheduledTask -TaskName 'HelpDesk - Prueba de restauracion'
# Sin tildes: el PowerShell de Windows las lee mal.

param(
  [string[]]$Horas = @('10:00', '13:30'),
  [string]$HoraPrueba = '14:00'
)

function Programar([string]$Nombre, [string]$Script, $Cuando, [string]$Descripcion) {
  $accion = New-ScheduledTaskAction -Execute 'powershell.exe' `
    -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$Script`""
  $opciones = New-ScheduledTaskSettingsSet -StartWhenAvailable -DontStopIfGoingOnBatteries `
    -AllowStartIfOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 30)
  Register-ScheduledTask -TaskName $Nombre -Action $accion -Trigger $Cuando -Settings $opciones `
    -Description $Descripcion -Force | Out-Null
}

Programar 'HelpDesk - Respaldo diario' (Join-Path $PSScriptRoot 'respaldo.ps1') `
  @($Horas | ForEach-Object { New-ScheduledTaskTrigger -Daily -At $_ }) `
  'Respaldo cifrado de la base HelpDesk, dos veces al dia (db\respaldos\respaldo.ps1)'
Programar 'HelpDesk - Prueba de restauracion' (Join-Path $PSScriptRoot 'probar_restauracion.ps1') `
  (New-ScheduledTaskTrigger -Weekly -WeeksInterval 4 -DaysOfWeek Monday -At $HoraPrueba) `
  'Prueba que el ultimo respaldo se puede restaurar (db\respaldos\probar_restauracion.ps1)'

Get-ScheduledTask -TaskName 'HelpDesk - *' | Select-Object TaskName, State
