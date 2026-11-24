# Copia los respaldos del HelpDesk a una memoria USB o disco externo (pedido de Christopher,
# 2026-11-18). Es la copia que no queda conectada a la PC: si un virus cifra el servidor, la USB
# guardada en el cajon se salva. Se abre desde la app (Actualizar la base, Backup y
# restauracion, Hacer Backup externo), una vez a la semana, por ejemplo el viernes.
# - Busca las memorias USB conectadas; si hay una sola la usa, si hay varias o ninguna pregunta.
# - Copia a <USB>\Respaldos_HelpDesk los respaldos cifrados que todavia no tiene y comprueba que
#   cada copia sea igual al original. En la USB se dejan los de los ultimos 90 dias.
# - Avisa cuantos copio y cual es el mas reciente, y lo anota en respaldos.log.
# Los respaldos van cifrados: sin la frase nadie puede leerlos, aunque se pierda la USB.
# Este archivo va en UTF-8 con BOM para que el PowerShell de Windows lea bien las tildes.

param(
  [string]$Config = (Join-Path $PSScriptRoot '..\..\config.json'),
  # Vacia: la de config.json, D:\Respaldos_HelpDesk o C:\Respaldos_HelpDesk (comun.ps1)
  [string]$Carpeta = '',
  # Desde la app: archivo que se escribe apenas arranca, para que la app sepa que de verdad se abrio
  [string]$Senal = '',
  [int]$DiasEnUsb = 90,
  # Desde la app (Respaldo en USB o disco): antes de copiar, saca un respaldo en ese momento
  [switch]$RespaldarAntes
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[Windows.Forms.Application]::EnableVisualStyles()
. (Join-Path $PSScriptRoot 'comun.ps1')
$Config = Resolve-ConfigHelpDesk $Config
$Carpeta = Resolve-CarpetaRespaldos $Carpeta $Config

# Aviso a la app de que el script arranco (si no llega en 30 s, la app dice como abrirlo a mano)
if ($Senal) { try { Set-Content -Path $Senal -Value $PID -Encoding ASCII } catch { } }
$TITULO = 'Copiar respaldos a la USB'
$registro = Join-Path $Carpeta 'respaldos.log'

# Ventana invisible que siempre esta adelante: los avisos y la eleccion de carpeta se abren encima
# de la app (abiertas desde la app, Windows las dejaba detras)
$script:dueno = New-Object Windows.Forms.Form -Property @{ TopMost = $true; ShowInTaskbar = $false }

function Aviso([string]$texto, [string]$tipo = 'Information') {
  [void][Windows.Forms.MessageBox]::Show($script:dueno, $texto, $TITULO, 'OK', $tipo)
}
function Anotar([string]$texto) {
  try {
    Add-Content -Path $registro -Value ('{0}  {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $texto) -Encoding UTF8
  } catch { }
}

try {
  # Un respaldo en este momento, para que la USB se lleve lo de hoy hasta este minuto
  if ($RespaldarAntes) {
    $espera = New-Object Windows.Forms.Form -Property @{
      Text = $TITULO; Size = New-Object Drawing.Size(420, 130); StartPosition = 'CenterScreen'
      FormBorderStyle = 'FixedDialog'; ControlBox = $false; TopMost = $true
    }
    $l = New-Object Windows.Forms.Label -Property @{
      Text = 'Sacando un respaldo de este momento...'; AutoSize = $true
      Location = New-Object Drawing.Point(20, 35); Font = New-Object Drawing.Font('Segoe UI', 10)
    }
    $espera.Controls.Add($l)
    $espera.Show(); $espera.Refresh()
    $antes = Get-Date
    $r = Start-Process powershell.exe -Wait -PassThru -WindowStyle Hidden -ArgumentList @(
      '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$(Join-Path $PSScriptRoot 'respaldo.ps1')`"",
      '-Config', "`"$Config`"", '-Carpeta', "`"$Carpeta`"")
    $espera.Close()
    $nuevo = Get-ArchivosRespaldo $Carpeta |
      Where-Object { $_.LastWriteTime -ge $antes.AddSeconds(-5) }
    if ($r.ExitCode -ne 0 -or -not $nuevo) {
      throw 'No se pudo sacar el respaldo de este momento (vea respaldos.log). No se copió nada.'
    }
  }

  $respaldos = @(Get-ArchivosRespaldo $Carpeta |
    Sort-Object LastWriteTime)
  if ($respaldos.Count -eq 0) { throw "No hay respaldos en $Carpeta." }

  # La USB: las unidades extraibles conectadas
  $usbs = @(Get-CimInstance Win32_LogicalDisk -Filter 'DriveType = 2' | Where-Object { $_.Size })
  $destino = $null
  if ($usbs.Count -eq 1) {
    $destino = $usbs[0].DeviceID + '\'
  } else {
    $d = New-Object Windows.Forms.FolderBrowserDialog
    $d.Description = if ($usbs.Count -eq 0) {
      'No se encontró una memoria USB. Conéctela, o elija la carpeta del disco externo donde copiar los respaldos.'
    } else {
      'Hay varias memorias conectadas. Elija en cuál copiar los respaldos.'
    }
    if ($d.ShowDialog($script:dueno) -ne 'OK') { exit 0 }
    $destino = $d.SelectedPath
  }
  $carpetaUsb = Join-Path $destino 'Respaldos_HelpDesk'
  New-Item -ItemType Directory -Force $carpetaUsb | Out-Null

  # Copiar los que faltan y comprobar que la copia sea igual
  $copiados = 0
  foreach ($r in $respaldos) {
    $copia = Join-Path $carpetaUsb $r.Name
    if ((Test-Path $copia) -and (Get-Item $copia).Length -eq $r.Length) { continue }
    Copy-Item $r.FullName $copia -Force
    if ((Get-FileHash $copia).Hash -ne (Get-FileHash $r.FullName).Hash) {
      throw "La copia de $($r.Name) salió distinta. Pruebe con otra USB."
    }
    $copiados++
  }

  # En la USB, solo los de los ultimos dias (los mas viejos ya no hacen falta)
  $limite = (Get-Date).AddDays(-$DiasEnUsb)
  Get-ChildItem $carpetaUsb -File -Filter 'HelpDesk_*.backup.cifrado' |
    Where-Object { $_.LastWriteTime -lt $limite } | Remove-Item -Force

  $ultimo = $respaldos[-1]
  $espacio = [math]::Round((Get-ChildItem $carpetaUsb -File | Measure-Object Length -Sum).Sum / 1MB, 1)
  Anotar "COPIA USB  $copiados respaldos copiados a $carpetaUsb (el mas reciente: $($ultimo.Name))."
  Aviso ("Listo. Se copiaron $copiados respaldos nuevos a $carpetaUsb.`n`n" +
    "El más reciente es del $($ultimo.LastWriteTime.ToString('dd/MM/yyyy HH:mm')).`n" +
    "La carpeta de la USB ocupa $espacio MB.`n`n" +
    "Ahora quite la USB con 'Expulsar' y guárdela en un lugar seguro, lejos de la PC servidor.")
} catch {
  Anotar "COPIA USB ERROR  $($_.Exception.Message)"
  Aviso "No se pudieron copiar los respaldos:`n`n$($_.Exception.Message)" 'Error'
  exit 1
}
