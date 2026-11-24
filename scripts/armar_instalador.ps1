# Arma el instalador del HelpDesk firmado con el certificado "TICs FAE" (2026-11-19):
#   npm run instalador
# Pide la frase del certificado (no se muestra ni se guarda) y corre "npm run build:win" con ella.
# El instalador queda en dist\helpdesk-ti-X.Y.Z-setup.exe. Si todavia no se creo el certificado
# ("npm run certificado-firma"), lo dice y no arma nada.
# Sin tildes en los textos de pantalla: el PowerShell de Windows las lee mal.

param([string]$Certificado = 'D:\HelpDesk_firma\certificado_firma.pfx')

$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot

if (-not (Test-Path -LiteralPath $Certificado)) {
  Write-Host "No se encontro el certificado de firma ($Certificado)." -ForegroundColor Red
  Write-Host 'Creelo una vez con "npm run certificado-firma" (o conecte la USB donde lo guardo).'
  exit 1
}

$frase = Read-Host 'Frase del certificado de firma' -AsSecureString
$texto = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($frase))

# Se prueba la frase antes de armar (armar tarda unos minutos)
try {
  $null = New-Object Security.Cryptography.X509Certificates.X509Certificate2($Certificado, $texto)
} catch {
  Write-Host 'La frase no es la correcta.' -ForegroundColor Red
  exit 1
}

# electron-builder firma con estas variables (solo para este armado; no quedan guardadas)
$env:CSC_LINK = $Certificado
$env:CSC_KEY_PASSWORD = $texto
try {
  Push-Location $raiz
  npm run build:win
  if ($LASTEXITCODE -ne 0) { throw "El armado termino con el codigo $LASTEXITCODE." }
} finally {
  Pop-Location
  Remove-Item Env:CSC_LINK, Env:CSC_KEY_PASSWORD -ErrorAction SilentlyContinue
}

$version = (Get-Content (Join-Path $raiz 'package.json') -Raw | ConvertFrom-Json).version
$exe = Join-Path $raiz "dist\helpdesk-ti-$version-setup.exe"
$firma = Get-AuthenticodeSignature $exe
Write-Host "`nInstalador: $exe" -ForegroundColor Green
Write-Host "Firmado por: $($firma.SignerCertificate.Subject)"
