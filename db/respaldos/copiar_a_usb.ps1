# Copia los respaldos del HelpDesk a una memoria USB o disco externo (pedido de Christopher,
# 2026-11-18). Es la copia que no queda conectada a la PC: si un virus cifra el servidor, la USB
# guardada en el cajón se salva. Se abre con doble clic en "Copiar respaldos a USB.bat" (una vez a
# la semana, por ejemplo el viernes).
# - Busca las memorias USB conectadas; si hay una sola la usa, si hay varias o ninguna pregunta.
# - Copia a <USB>\Respaldos_HelpDesk los respaldos cifrados que todavía no tiene y comprueba que
#   cada copia sea igual al original. En la USB se dejan los de los últimos 90 días.
# - Avisa cuántos copió y cuál es el más reciente, y lo anota en respaldos.log.
# Los respaldos van cifrados: sin la frase nadie puede leerlos, aunque se pierda la USB.
# Este archivo va en UTF-8 con BOM para que el PowerShell de Windows lea bien las tildes.

param(
  [string]$Carpeta = 'D:\Respaldos_HelpDesk',
  [int]$DiasEnUsb = 90
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
[Windows.Forms.Application]::EnableVisualStyles()
$TITULO = 'Copiar respaldos a la USB'
$registro = Join-Path $Carpeta 'respaldos.log'

function Aviso([string]$texto, [string]$tipo = 'Information') {
  [void][Windows.Forms.MessageBox]::Show($texto, $TITULO, 'OK', $tipo)
}
function Anotar([string]$texto) {
  try {
    Add-Content -Path $registro -Value ('{0}  {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $texto) -Encoding UTF8
  } catch { }
}

try {
  $respaldos = @(Get-ChildItem $Carpeta -File -Filter 'HelpDesk_*.backup.cifrado' -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTime)
  if ($respaldos.Count -eq 0) { throw "No hay respaldos en $Carpeta." }

  # La USB: las unidades extraíbles conectadas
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
    if ($d.ShowDialog() -ne 'OK') { exit 0 }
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

  # En la USB, solo los de los últimos días (los más viejos ya no hacen falta)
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
