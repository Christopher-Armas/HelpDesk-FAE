# Guarda la frase con la que se cifran los respaldos. Se corre UNA vez en la PC servidor, con el
# mismo usuario de Windows que corre la tarea del respaldo diario:
#   powershell -ExecutionPolicy Bypass -File db\respaldos\guardar_clave_respaldo.ps1
# - La frase se escribe aqui (no se ve en pantalla) y se pide dos veces.
# - Se guarda protegida con DPAPI: solo ese usuario, en esa PC, la puede leer. Copiada a otra PC no
#   sirve.
# - ANOTE LA FRASE EN PAPEL Y GUARDELA BAJO LLAVE: sin ella, los respaldos cifrados no se pueden
#   abrir (por ejemplo, si el servidor se dana y hay que restaurar en otra PC con restaurar.ps1).
# Sin tildes: el PowerShell de Windows las lee mal.

param([string]$Archivo = 'C:\ProgramData\HelpDesk\respaldo.clave')

$ErrorActionPreference = 'Stop'

function Texto([Security.SecureString]$s) {
  $p = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($p) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p) }
}

$frase = Read-Host 'Frase de respaldo (12 o mas caracteres)' -AsSecureString
$repetida = Read-Host 'Repita la frase' -AsSecureString
$t1 = Texto $frase
if ($t1.Length -lt 12) { throw 'La frase debe tener 12 o mas caracteres.' }
if ($t1 -ne (Texto $repetida)) { throw 'Las dos frases no son iguales.' }

New-Item -ItemType Directory -Force (Split-Path $Archivo -Parent) | Out-Null
$frase | ConvertFrom-SecureString | Set-Content $Archivo -Encoding ASCII
Write-Output "Frase guardada en $Archivo (protegida para el usuario $env:USERNAME)."
Write-Output 'Anotela en papel y guardela bajo llave: sin ella no se pueden abrir los respaldos.'
