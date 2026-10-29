# Cifrado de los respaldos (seguridad de prioridad media, 2026-10-28). Lo usan respaldo.ps1,
# restaurar.ps1 y probar_restauracion.ps1 (con ". $PSScriptRoot\cifrado.ps1").
# - AES-256 (CBC) con una clave sacada de la frase de respaldo con PBKDF2-SHA256 (200 000 vueltas y
#   una sal al azar por archivo).
# - Al final, un sello HMAC-SHA256 de todo lo anterior: si el archivo se altera o la frase no es la
#   correcta, no se descifra (cifrar y luego sellar).
# Formato: "HDRESP1" | sal (16) | IV (16) | datos cifrados | sello (32).
# La frase la guarda guardar_clave_respaldo.ps1, protegida para el usuario de Windows (DPAPI).
# Sin tildes: el PowerShell de Windows las lee mal.

$script:Cabecera = [Text.Encoding]::ASCII.GetBytes('HDRESP1')
$script:Vueltas = 200000

function Get-ClavesRespaldo([string]$Frase, [byte[]]$Sal) {
  $kdf = New-Object Security.Cryptography.Rfc2898DeriveBytes(
    $Frase, $Sal, $script:Vueltas, [Security.Cryptography.HashAlgorithmName]::SHA256)
  $todo = $kdf.GetBytes(64)
  $kdf.Dispose()
  return @{ Cifrar = [byte[]]$todo[0..31]; Sellar = [byte[]]$todo[32..63] }
}

function Protect-Respaldo([string]$Entrada, [string]$Salida, [string]$Frase) {
  $sal = New-Object byte[] 16
  $iv = New-Object byte[] 16
  $azar = [Security.Cryptography.RandomNumberGenerator]::Create()
  $azar.GetBytes($sal)
  $azar.GetBytes($iv)
  $claves = Get-ClavesRespaldo $Frase $sal
  $aes = [Security.Cryptography.Aes]::Create()
  $aes.Mode = 'CBC'
  $aes.Padding = 'PKCS7'
  $aes.Key = $claves.Cifrar
  $aes.IV = $iv
  $plano = [IO.File]::ReadAllBytes($Entrada)
  $cifrado = $aes.CreateEncryptor().TransformFinalBlock($plano, 0, $plano.Length)
  $aes.Dispose()

  $cuerpo = New-Object IO.MemoryStream
  $cuerpo.Write($script:Cabecera, 0, $script:Cabecera.Length)
  $cuerpo.Write($sal, 0, 16)
  $cuerpo.Write($iv, 0, 16)
  $cuerpo.Write($cifrado, 0, $cifrado.Length)
  $hmac = New-Object Security.Cryptography.HMACSHA256(, $claves.Sellar)
  $sello = $hmac.ComputeHash($cuerpo.ToArray())
  $cuerpo.Write($sello, 0, 32)
  [IO.File]::WriteAllBytes($Salida, $cuerpo.ToArray())
}

function Unprotect-Respaldo([string]$Entrada, [string]$Salida, [string]$Frase) {
  $todo = [IO.File]::ReadAllBytes($Entrada)
  $n = $script:Cabecera.Length
  if ($todo.Length -lt $n + 32 + 16 + 32 -or
      [Text.Encoding]::ASCII.GetString($todo, 0, $n) -ne 'HDRESP1') {
    throw 'El archivo no es un respaldo cifrado del HelpDesk.'
  }
  $sal = [byte[]]$todo[$n..($n + 15)]
  $iv = [byte[]]$todo[($n + 16)..($n + 31)]
  $finCuerpo = $todo.Length - 32
  $claves = Get-ClavesRespaldo $Frase $sal
  $hmac = New-Object Security.Cryptography.HMACSHA256(, $claves.Sellar)
  $esperado = $hmac.ComputeHash($todo, 0, $finCuerpo)
  # Comparacion sin cortar al primer byte distinto
  $diferencia = 0
  for ($i = 0; $i -lt 32; $i++) { $diferencia = $diferencia -bor ($esperado[$i] -bxor $todo[$finCuerpo + $i]) }
  if ($diferencia -ne 0) {
    throw 'La frase de respaldo no es la correcta o el archivo fue alterado.'
  }
  $aes = [Security.Cryptography.Aes]::Create()
  $aes.Mode = 'CBC'
  $aes.Padding = 'PKCS7'
  $aes.Key = $claves.Cifrar
  $aes.IV = $iv
  $inicio = $n + 32
  $plano = $aes.CreateDecryptor().TransformFinalBlock($todo, $inicio, $finCuerpo - $inicio)
  $aes.Dispose()
  [IO.File]::WriteAllBytes($Salida, $plano)
}

# La frase guardada por guardar_clave_respaldo.ps1 (solo la puede leer el mismo usuario de Windows)
function Read-FraseGuardada([string]$Archivo) {
  if (-not (Test-Path $Archivo)) { return $null }
  # Trim: el salto de linea del final haria fallar ConvertTo-SecureString
  $segura = (Get-Content $Archivo -Raw).Trim() | ConvertTo-SecureString
  $puntero = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($segura)
  try {
    return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($puntero)
  } finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($puntero)
  }
}
