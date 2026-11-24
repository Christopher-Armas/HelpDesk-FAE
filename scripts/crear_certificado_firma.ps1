# Crea el certificado de firma de código de la oficina, "TICs FAE" (2026-11-19). Se corre UNA vez
# en la PC de TICs:
#   npm run certificado-firma
# - Con él se firman el programa y el instalador (scripts\armar_instalador.ps1). Al pedir permiso,
#   Windows muestra "Editor comprobado: TICs FAE" en vez de "Editor desconocido".
# - Es propio (gratis): Windows lo acepta porque el instalador del HelpDesk lo deja instalado en
#   cada PC (build\installer.nsh). NO sirve para el Control Inteligente de Aplicaciones de
#   Windows 11: ese solo acepta firmas de empresas que reconoce Microsoft (son pagadas).
# - Solo sirve para firmar programas y no puede crear otros certificados (no es una autoridad).
# - La parte privada se guarda en D:\HelpDesk_firma\certificado_firma.pfx, protegida con una frase
#   que se escribe aquí (no se muestra). Va FUERA del proyecto: cópiela a una USB con la clave de
#   las actualizaciones. La parte pública (build\certificado_firma.cer) va en el proyecto.
# - No sobrescribe un certificado que ya existe.
# Sin tildes en los textos de pantalla: el PowerShell de Windows las lee mal.

param([string]$Destino = 'D:\HelpDesk_firma\certificado_firma.pfx')

$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot
$publico = Join-Path $raiz 'build\certificado_firma.cer'

if ((Resolve-Path -LiteralPath (Split-Path $Destino) -ErrorAction SilentlyContinue) -and
    ([IO.Path]::GetFullPath($Destino)).StartsWith([IO.Path]::GetFullPath($raiz), 'OrdinalIgnoreCase')) {
  Write-Host 'La parte privada no puede ir dentro del proyecto. Elija otra carpeta.' -ForegroundColor Red
  exit 1
}
if (Test-Path -LiteralPath $Destino) {
  Write-Host "Ya existe $Destino. No se sobrescribe: si de verdad quiere otro, muevalo primero." -ForegroundColor Red
  exit 1
}

Write-Host 'Certificado de firma de codigo "TICs FAE" del HelpDesk' -ForegroundColor Cyan
Write-Host "La parte privada se guardara en: $Destino`n"
$frase = Read-Host 'Frase para protegerlo (12 caracteres o mas)' -AsSecureString
$otra = Read-Host 'Escribala otra vez' -AsSecureString
$texto = { param($s) [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)) }
if ((& $texto $frase) -ne (& $texto $otra)) { Write-Host 'Las frases no coinciden.' -ForegroundColor Red; exit 1 }
if ((& $texto $frase).Length -lt 12) { Write-Host 'La frase es muy corta: use 12 caracteres o mas.' -ForegroundColor Red; exit 1 }

# Solo firma de codigo (EKU 1.3.6.1.5.5.7.3.3) y "no es autoridad" (2.5.29.19 = CA falso): aunque
# se confie en el en cada PC, no sirve para crear otros certificados. Vale 5 anios.
$cert = New-SelfSignedCertificate -Type CodeSigningCert -Subject 'CN=TICs FAE' `
  -FriendlyName 'HelpDesk TI - firma de codigo' -KeyAlgorithm RSA -KeyLength 3072 `
  -HashAlgorithm SHA256 -KeyExportPolicy Exportable -NotAfter (Get-Date).AddYears(5) `
  -TextExtension @('2.5.29.19={critical}{text}ca=0') -CertStoreLocation 'Cert:\CurrentUser\My'
try {
  New-Item -ItemType Directory -Force (Split-Path $Destino) | Out-Null
  Export-PfxCertificate -Cert $cert -FilePath $Destino -Password $frase | Out-Null
  Export-Certificate -Cert $cert -FilePath $publico -Type CERT | Out-Null
} finally {
  # La parte privada queda solo en el .pfx (con su frase), no suelta en Windows
  Remove-Item -LiteralPath "Cert:\CurrentUser\My\$($cert.Thumbprint)" -Force
}

Write-Host "`nListo." -ForegroundColor Green
Write-Host "- Parte privada (con su frase): $Destino"
Write-Host '  Copiela a una USB junto con la clave de las actualizaciones, y guarde la frase aparte.'
Write-Host "- Parte publica: build\certificado_firma.cer (huella $($cert.Thumbprint.Substring(0,16)))"
Write-Host '  Desde ahora, "npm run instalador" arma el instalador firmado.'
