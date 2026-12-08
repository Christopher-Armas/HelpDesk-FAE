# Guarda la frase con la que se cifran los respaldos. Lo normal es hacerlo desde la app: Backup y
# restauracion, Frase de los respaldos (usa este script con -DesdeApp). A mano, en la PC servidor y con
# el mismo usuario de Windows que corre la tarea del respaldo diario:
#   powershell -ExecutionPolicy Bypass -File db\respaldos\guardar_clave_respaldo.ps1
# - La frase se escribe aqui (no se ve en pantalla) y se pide dos veces.
# - Se guarda protegida con DPAPI: solo ese usuario, en esa PC, la puede leer. Copiada a otra PC no
#   sirve.
# - ANOTE LA FRASE EN PAPEL Y GUARDELA BAJO LLAVE: sin ella, los respaldos cifrados no se pueden
#   abrir (por ejemplo, si el servidor se dana y hay que restaurar en otra PC con restaurar.ps1).
# - Los respaldos anteriores siguen con la frase anterior: conservarla tambien.
# Sin tildes: el PowerShell de Windows las lee mal.

param(
  [string]$Archivo = 'C:\ProgramData\HelpDesk\respaldo.clave',
  # La app manda la frase por la entrada estandar, en base64: nunca en la linea de comandos, que otros
  # programas pueden ver. Responde con una palabra: GUARDADA, OTRO_USUARIO, SIN_PERMISO o ERROR.
  [switch]$DesdeApp
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'cifrado.ps1')

function Texto([Security.SecureString]$s) {
  $p = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($p) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p) }
}

# La frase solo la lee quien la guarda. Si el respaldo diario corre con otro usuario de Windows,
# guardarla con este lo dejaria sin poder cifrar.
function Test-MismoUsuario {
  $yo = [Security.Principal.WindowsIdentity]::GetCurrent().User.Value
  $tarea = Get-ScheduledTask -TaskName 'HelpDesk - Respaldo diario' -ErrorAction SilentlyContinue
  if ($tarea) {
    $dueno = $tarea.Principal.UserId
    if ($dueno -notlike 'S-1-*') {
      $dueno = (New-Object Security.Principal.NTAccount $dueno).Translate([Security.Principal.SecurityIdentifier]).Value
    }
    return $dueno -eq $yo
  }
  # Sin tarea a la vista: si hay una frase que este usuario no puede leer, es de otro
  try { [void](Read-FraseGuardada $Archivo) } catch { return $false }
  return $true
}

# Primero en un archivo aparte, que se vuelve a leer para comprobarlo: si algo falla, queda la anterior
function Save-Frase([Security.SecureString]$Frase) {
  New-Item -ItemType Directory -Force (Split-Path $Archivo -Parent) | Out-Null
  $nuevo = "$Archivo.nueva"
  try {
    $Frase | ConvertFrom-SecureString | Set-Content $nuevo -Encoding ASCII
    if ((Read-FraseGuardada $nuevo) -cne (Texto $Frase)) { throw 'La frase no se guardo bien.' }
    if (Test-Path $Archivo) { [IO.File]::Replace($nuevo, $Archivo, [NullString]::Value) }
    else { Move-Item $nuevo $Archivo }
  } finally {
    if (Test-Path $nuevo) { Remove-Item $nuevo -Force }
  }
}

if ($DesdeApp) {
  try {
    $texto = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([Console]::In.ReadLine()))
    if ($texto.Length -lt 12) { throw 'Frase corta.' }
    if (-not (Test-MismoUsuario)) { Write-Output 'OTRO_USUARIO'; exit 2 }
    Save-Frase (ConvertTo-SecureString $texto -AsPlainText -Force)
    Write-Output 'GUARDADA'
    exit 0
  } catch {
    # Solo el tipo de falla: el mensaje no debe llevar nunca la frase
    $falla = $_.Exception
    while ($falla.InnerException) { $falla = $falla.InnerException }
    if ($falla -is [UnauthorizedAccessException]) { Write-Output 'SIN_PERMISO' }
    else { Write-Output "ERROR $($falla.GetType().Name)" }
    exit 1
  }
}

$frase = Read-Host 'Frase de respaldo (12 o mas caracteres)' -AsSecureString
$repetida = Read-Host 'Repita la frase' -AsSecureString
$t1 = Texto $frase
if ($t1.Length -lt 12) { throw 'La frase debe tener 12 o mas caracteres.' }
if ($t1 -cne (Texto $repetida)) { throw 'Las dos frases no son iguales.' }
if (-not (Test-MismoUsuario)) {
  throw 'El respaldo diario corre con otro usuario de Windows. Entre con ese usuario y vuelva a abrir este script.'
}
Save-Frase $frase
Write-Output "Frase guardada en $Archivo (protegida para el usuario $env:USERNAME)."
Write-Output 'Anotela en papel y guardela bajo llave: sin ella no se pueden abrir los respaldos.'
