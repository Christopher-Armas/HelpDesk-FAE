# Programa en Windows el respaldo diario de la base (respaldo.ps1). Se corre UNA vez en la PC servidor:
#   powershell -ExecutionPolicy Bypass -File db\respaldos\programar_respaldo.ps1
# Crea la tarea "HelpDesk - Respaldo diario": todos los dias a las 13:30 (antes de la salida).
# Si a esa hora la PC esta apagada, corre apenas se encienda.
# Para quitarla:  Unregister-ScheduledTask -TaskName 'HelpDesk - Respaldo diario'

param([string]$Hora = '13:30')

$script = Join-Path $PSScriptRoot 'respaldo.ps1'
$accion = New-ScheduledTaskAction -Execute 'powershell.exe' `
  -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$script`""
$cuando = New-ScheduledTaskTrigger -Daily -At $Hora
$opciones = New-ScheduledTaskSettingsSet -StartWhenAvailable -DontStopIfGoingOnBatteries `
  -AllowStartIfOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 30)

Register-ScheduledTask -TaskName 'HelpDesk - Respaldo diario' -Action $accion -Trigger $cuando `
  -Settings $opciones -Description 'Respaldo diario de la base HelpDesk (db\respaldos\respaldo.ps1)' `
  -Force | Out-Null

Get-ScheduledTask -TaskName 'HelpDesk - Respaldo diario' |
  Select-Object TaskName, State, @{ n = 'Hora'; e = { $Hora } }
