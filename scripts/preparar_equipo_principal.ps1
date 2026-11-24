# Abre el asistente local una vez en el equipo principal. No cambia Windows ni la red.
$ErrorActionPreference = 'Stop'
$candidatos = @(
  (Join-Path $env:ProgramFiles 'helpdesk-ti\helpdesk-ti.exe'),
  (Join-Path $env:LOCALAPPDATA 'Programs\helpdesk-ti\helpdesk-ti.exe')
)
$accesos = @(
  (Join-Path ([Environment]::GetFolderPath('CommonDesktopDirectory')) 'HelpDesk TI.lnk'),
  (Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) 'HelpDesk TI.lnk'),
  (Join-Path ([Environment]::GetFolderPath('CommonPrograms')) 'HelpDesk TI.lnk')
)
foreach ($acceso in $accesos) {
  if (Test-Path -LiteralPath $acceso) {
    $shellAcceso = New-Object -ComObject WScript.Shell
    $destino = $shellAcceso.CreateShortcut($acceso).TargetPath
    if ($destino) { $candidatos = @($destino) + $candidatos }
  }
}
$programa = $candidatos | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if (-not $programa) {
  Write-Host 'Instale primero HelpDesk TI desde la carpeta CLIENTES.'
  Read-Host 'Pulse Entrar para cerrar'
  exit 1
}
Start-Process -FilePath $programa -ArgumentList '--preparar-servidor' -WindowStyle Hidden
