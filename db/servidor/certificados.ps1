# Certificados del servidor sin programas aparte (openssl no viene con Windows ni con PostgreSQL). Usa
# .NET 4.7.2 o mas nuevo, que ya traen Windows 10, 11 y Windows Server 2019 en adelante.
# Lo carga preparar_servidor.ps1. Sin tildes: el PowerShell de Windows las lee mal.

function ConvertTo-Pem([string]$Tipo, [byte[]]$Datos) {
  $lineas = [Convert]::ToBase64String($Datos, 'InsertLineBreaks') -replace "`r", ''
  return "-----BEGIN $Tipo-----`n$lineas`n-----END $Tipo-----`n"
}

# Un dato en formato DER: tipo, largo y contenido
function ConvertTo-Der([byte]$Tipo, [byte[]]$Datos) {
  $n = $Datos.Length
  $largo = if ($n -lt 128) { [byte[]]@($n) }
    elseif ($n -lt 256) { [byte[]]@(0x81, $n) }
    else { [byte[]]@(0x82, [math]::Floor($n / 256), ($n % 256)) }
  return , ([byte[]](@($Tipo) + $largo + $Datos))
}

function ConvertTo-DerEntero([byte[]]$Numero) {
  $i = 0
  while ($i -lt $Numero.Length - 1 -and $Numero[$i] -eq 0) { $i++ }
  $n = [byte[]]$Numero[$i..($Numero.Length - 1)]
  # Con el primer bit en 1 seria negativo: se pone un cero delante
  if ($n[0] -ge 128) { $n = [byte[]](@(0) + $n) }
  return , (ConvertTo-Der 0x02 $n)
}

function ConvertTo-PemClave($Rsa) {
  $p = $Rsa.ExportParameters($true)
  $cuerpo = New-Object System.Collections.Generic.List[byte]
  foreach ($n in @(, [byte[]]@(0)) + @(, $p.Modulus) + @(, $p.Exponent) + @(, $p.D) + @(, $p.P) +
    @(, $p.Q) + @(, $p.DP) + @(, $p.DQ) + @(, $p.InverseQ)) {
    $cuerpo.AddRange([byte[]](ConvertTo-DerEntero $n))
  }
  return ConvertTo-Pem 'RSA PRIVATE KEY' (ConvertTo-Der 0x30 $cuerpo.ToArray())
}

# Crea la autoridad propia (10 anios) y el certificado del servidor (5 anios), en texto PEM
function New-CertificadosHelpDesk([string]$Nombre) {
  $x = 'System.Security.Cryptography.X509Certificates'
  $sha = [Security.Cryptography.HashAlgorithmName]::SHA256
  $relleno = [Security.Cryptography.RSASignaturePadding]::Pkcs1
  $desde = [DateTimeOffset]::UtcNow.AddDays(-1)

  $claveCa = New-Object Security.Cryptography.RSACng 3072
  $pedidoCa = New-Object "$x.CertificateRequest" 'CN=HelpDesk TI - autoridad del servidor', $claveCa, $sha, $relleno
  $pedidoCa.CertificateExtensions.Add((New-Object "$x.X509BasicConstraintsExtension" $true, $true, 0, $true))
  $pedidoCa.CertificateExtensions.Add((New-Object "$x.X509KeyUsageExtension" 'KeyCertSign, CrlSign', $true))
  $pedidoCa.CertificateExtensions.Add((New-Object "$x.X509SubjectKeyIdentifierExtension" $pedidoCa.PublicKey, $false))
  $ca = $pedidoCa.CreateSelfSigned($desde, $desde.AddYears(10))

  $clave = New-Object Security.Cryptography.RSACng 3072
  $pedido = New-Object "$x.CertificateRequest" "CN=$Nombre", $clave, $sha, $relleno
  $pedido.CertificateExtensions.Add((New-Object "$x.X509BasicConstraintsExtension" $false, $false, 0, $true))
  $pedido.CertificateExtensions.Add((New-Object "$x.X509KeyUsageExtension" 'DigitalSignature, KeyEncipherment', $true))
  $usos = New-Object Security.Cryptography.OidCollection
  [void]$usos.Add((New-Object Security.Cryptography.Oid '1.3.6.1.5.5.7.3.1'))
  $pedido.CertificateExtensions.Add((New-Object "$x.X509EnhancedKeyUsageExtension" $usos, $false))
  $nombres = New-Object "$x.SubjectAlternativeNameBuilder"
  $nombres.AddDnsName($Nombre)
  $nombres.AddDnsName('localhost')
  $nombres.AddIpAddress([Net.IPAddress]::Loopback)
  $pedido.CertificateExtensions.Add($nombres.Build())
  # Que autoridad lo firmo: el identificador de la CA, sin los 2 bytes del principio
  $idCa = $ca.Extensions['2.5.29.14'].RawData
  $idCa = [byte[]]$idCa[2..($idCa.Length - 1)]
  $pedido.CertificateExtensions.Add((New-Object "$x.X509Extension" '2.5.29.35', (ConvertTo-Der 0x30 (ConvertTo-Der 0x80 $idCa)), $false))
  $serie = New-Object byte[] 16
  $azar = [Security.Cryptography.RandomNumberGenerator]::Create()
  $azar.GetBytes($serie)
  $serie[0] = ($serie[0] -band 0x7F) -bor 0x01
  $servidor = $pedido.Create($ca, $desde, $desde.AddYears(5), $serie)

  return @{
    Ca = ConvertTo-Pem 'CERTIFICATE' $ca.RawData
    CaClave = ConvertTo-PemClave $claveCa
    Servidor = ConvertTo-Pem 'CERTIFICATE' $servidor.RawData
    ServidorClave = ConvertTo-PemClave $clave
  }
}
