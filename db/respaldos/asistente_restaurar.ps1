# Asistente para restaurar la base del HelpDesk, para una persona que no sabe de bases de datos
#. Se abre desde la app (Actualizar la base, Backup y
# restauracion) o desde la pantalla de entrada si no hay conexion, en la PC servidor. Todo con ventanas, sin escribir comandos:
# 1. Elegir el respaldo: la lista de D:\Respaldos_HelpDesk con la fecha en palabras, o "Buscar en
#    otra carpeta o USB".
# 2. La frase del respaldo: la guardada en esta PC; si no hay (PC nueva) o el respaldo es de antes de
#    cambiarla, se pide.
# 3. Se restaura APARTE (base HelpDesk_restaurada) y se muestra que trae: tickets, equipos,
#    personas y hasta que fecha. Hasta aqui no se toco nada.
# 4. Si se confirma: se cierra el HelpDesk en esta PC, se cortan las conexiones de las otras PCs,
#    la base en uso se GUARDA con otro nombre (HelpDesk_antes_restaurar_FECHA, nunca se borra) y la
#    restaurada pasa a llamarse HelpDesk. Despues se dan los permisos de la app (usuario_app.sql).
# 5. Se anota en respaldos.log y se avisa: "Listo, abra el HelpDesk".
# Usa la conexion "admin" de config.json (postgres; la clave en pgpass.conf, como el respaldo).
# Este archivo va en UTF-8 con BOM para que el PowerShell de Windows lea bien las tildes.

param(
  [string]$Config = (Join-Path $PSScriptRoot '..\..\config.json'),
  # Vacia: la de config.json, D:\Respaldos_HelpDesk o C:\Respaldos_HelpDesk (comun.ps1)
  [string]$Carpeta = '',
  # Desde la app: archivo que se escribe apenas arranca, para que la app sepa que de verdad se abrio
  [string]$Senal = '',
  [string]$ArchivoClave = 'C:\ProgramData\HelpDesk\respaldo.clave',
  # Desde la pantalla de inicio de la app (sin sesion): se pide siempre la frase
  [switch]$PedirFrase
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[Windows.Forms.Application]::EnableVisualStyles()
. (Join-Path $PSScriptRoot 'cifrado.ps1')
. (Join-Path $PSScriptRoot 'comun.ps1')
$Config = Resolve-ConfigHelpDesk $Config
$Carpeta = Resolve-CarpetaRespaldos $Carpeta $Config

# Aviso a la app de que el script arranco (si no llega en 30 s, la app dice como abrirlo a mano)
if ($Senal) { try { Set-Content -Path $Senal -Value $PID -Encoding ASCII } catch { } }

$TITULO = 'Restaurar el HelpDesk'
$BASE = 'HelpDesk'
$RESTAURADA = 'HelpDesk_restaurada'
$registro = Join-Path $Carpeta 'respaldos.log'
$cultura = [Globalization.CultureInfo]::GetCultureInfo('es-EC')

# Ventana invisible que siempre esta adelante: los avisos se abren encima de la app (abierto desde
# la app, Windows dejaba las ventanas del asistente detras)
$script:dueno = New-Object Windows.Forms.Form -Property @{ TopMost = $true; ShowInTaskbar = $false }

function Aviso([string]$texto, [string]$tipo = 'Information') {
  [void][Windows.Forms.MessageBox]::Show($script:dueno, $texto, $TITULO, 'OK', $tipo)
}
function Pregunta([string]$texto) {
  return [Windows.Forms.MessageBox]::Show($script:dueno, $texto, $TITULO, 'YesNo', 'Warning') -eq 'Yes'
}
function Anotar([string]$texto) {
  try {
    $linea = '{0}  {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $texto
    Add-Content -Path $registro -Value $linea -Encoding UTF8
  } catch { }
}
function FechaEnPalabras([datetime]$f) {
  $t = $f.ToString("dddd dd/MM/yyyy, HH:mm", $cultura)
  return $t.Substring(0, 1).ToUpper() + $t.Substring(1)
}

# Ventana con una lista de respaldos para elegir uno
function Elegir-Respaldo {
  $archivos = @()
  if (Test-Path $Carpeta) {
    $archivos = @(Get-ChildItem $Carpeta -File -Filter 'HelpDesk_*.backup*' |
      Sort-Object LastWriteTime -Descending)
  }
  $forma = New-Object Windows.Forms.Form
  $forma.Text = $TITULO
  $forma.Size = New-Object Drawing.Size(640, 480)
  $forma.StartPosition = 'CenterScreen'
  $forma.TopMost = $true
  $forma.Font = New-Object Drawing.Font('Segoe UI', 10)
  $forma.FormBorderStyle = 'FixedDialog'
  $forma.MaximizeBox = $false

  $titulo = New-Object Windows.Forms.Label
  $titulo.Text = "Paso 1 de 3: elija el respaldo que quiere recuperar.`nLo normal es el más reciente (el primero de la lista)."
  $titulo.Location = New-Object Drawing.Point(16, 12)
  $titulo.Size = New-Object Drawing.Size(600, 44)
  $forma.Controls.Add($titulo)

  $lista = New-Object Windows.Forms.ListBox
  $lista.Location = New-Object Drawing.Point(16, 62)
  $lista.Size = New-Object Drawing.Size(592, 300)
  foreach ($a in $archivos) {
    [void]$lista.Items.Add(('{0}   ({1:N1} MB)' -f (FechaEnPalabras $a.LastWriteTime), ($a.Length / 1MB)))
  }
  if ($archivos.Count -gt 0) { $lista.SelectedIndex = 0 }
  $forma.Controls.Add($lista)

  $elegido = $null
  $buscar = New-Object Windows.Forms.Button
  $buscar.Text = 'Buscar en otra carpeta o USB...'
  $buscar.Location = New-Object Drawing.Point(16, 376)
  $buscar.Size = New-Object Drawing.Size(250, 34)
  $buscar.Add_Click({
    $d = New-Object Windows.Forms.OpenFileDialog
    $d.Title = 'Elija el respaldo del HelpDesk'
    $d.Filter = 'Respaldos del HelpDesk|HelpDesk_*.backup*;*.backup.cifrado;*.backup|Todos los archivos|*.*'
    if ($d.ShowDialog() -eq 'OK') {
      $script:elegido = Get-Item $d.FileName
      $forma.DialogResult = 'OK'
      $forma.Close()
    }
  })
  $forma.Controls.Add($buscar)

  $siguiente = New-Object Windows.Forms.Button
  $siguiente.Text = 'Siguiente'
  $siguiente.Location = New-Object Drawing.Point(398, 376)
  $siguiente.Size = New-Object Drawing.Size(100, 34)
  $siguiente.Add_Click({
    if ($lista.SelectedIndex -ge 0) {
      $script:elegido = $archivos[$lista.SelectedIndex]
      $forma.DialogResult = 'OK'
      $forma.Close()
    }
  })
  $forma.Controls.Add($siguiente)
  $forma.AcceptButton = $siguiente

  $cancelar = New-Object Windows.Forms.Button
  $cancelar.Text = 'Cancelar'
  $cancelar.Location = New-Object Drawing.Point(508, 376)
  $cancelar.Size = New-Object Drawing.Size(100, 34)
  $cancelar.DialogResult = 'Cancel'
  $forma.Controls.Add($cancelar)
  $forma.CancelButton = $cancelar

  $script:elegido = $null
  if ($archivos.Count -eq 0) {
    $titulo.Text = "Paso 1 de 3: no hay respaldos en $Carpeta.`nPulse 'Buscar en otra carpeta o USB' para elegir uno."
  }
  [void]$forma.ShowDialog()
  return $script:elegido
}

# Ventana para escribir la frase sin que se vea
function Pedir-Frase([string]$Texto = "Paso 2 de 3: escriba la frase del respaldo.`nEs la que se anotó en papel al instalar el HelpDesk (la guarda el jefe de TICs).") {
  $forma = New-Object Windows.Forms.Form
  $forma.Text = $TITULO
  $forma.Size = New-Object Drawing.Size(520, 220)
  $forma.StartPosition = 'CenterScreen'
  $forma.TopMost = $true
  $forma.Font = New-Object Drawing.Font('Segoe UI', 10)
  $forma.FormBorderStyle = 'FixedDialog'
  $forma.MaximizeBox = $false
  $l = New-Object Windows.Forms.Label
  $l.Text = $Texto
  $l.Location = New-Object Drawing.Point(16, 12)
  $l.Size = New-Object Drawing.Size(480, 48)
  $forma.Controls.Add($l)
  $t = New-Object Windows.Forms.TextBox
  $t.UseSystemPasswordChar = $true
  $t.Location = New-Object Drawing.Point(16, 70)
  $t.Size = New-Object Drawing.Size(470, 28)
  $forma.Controls.Add($t)
  $ok = New-Object Windows.Forms.Button
  $ok.Text = 'Siguiente'
  $ok.Location = New-Object Drawing.Point(276, 120)
  $ok.Size = New-Object Drawing.Size(100, 34)
  $ok.DialogResult = 'OK'
  $forma.Controls.Add($ok)
  $forma.AcceptButton = $ok
  $no = New-Object Windows.Forms.Button
  $no.Text = 'Cancelar'
  $no.Location = New-Object Drawing.Point(386, 120)
  $no.Size = New-Object Drawing.Size(100, 34)
  $no.DialogResult = 'Cancel'
  $forma.Controls.Add($no)
  $forma.CancelButton = $no
  if ($forma.ShowDialog() -ne 'OK') { return $null }
  return $t.Text
}

# Ventana de "trabajando" mientras se restaura
function Mostrar-Espera([string]$texto) {
  $f = New-Object Windows.Forms.Form
  $f.Text = $TITULO
  $f.Size = New-Object Drawing.Size(440, 140)
  $f.StartPosition = 'CenterScreen'
  $f.TopMost = $true
  $f.FormBorderStyle = 'FixedDialog'
  $f.ControlBox = $false
  $f.Font = New-Object Drawing.Font('Segoe UI', 10)
  $l = New-Object Windows.Forms.Label
  $l.Text = $texto
  $l.Location = New-Object Drawing.Point(20, 30)
  $l.Size = New-Object Drawing.Size(390, 50)
  $f.Controls.Add($l)
  $f.Show()
  $f.Refresh()
  return $f
}

# --- Datos de conexion (postgres) ---
try {
  $todo = Get-Content $Config -Raw -Encoding UTF8 | ConvertFrom-Json
  $db = if ($todo.admin) { $todo.admin } else { $todo.db }
  $bin = Find-BinPostgres
  if (-not $bin) { throw 'En esta PC no se encontró PostgreSQL (pg_dump, pg_restore y psql).' }
} catch {
  Aviso "No se puede restaurar en esta PC:`n`n$($_.Exception.Message)`n`nEste asistente se usa en la PC servidor del HelpDesk." 'Error'
  exit 1
}
$psql = Join-Path $bin 'psql.exe'
if ($db.password) { $env:PGPASSWORD = $db.password }
$conexion = @('-w', '-h', $db.host, '-p', $db.port, '-U', $db.user)

# El PowerShell de Windows quita las comillas dobles al pasar argumentos a un programa: sin la
# barra, "HelpDesk" llegaba como helpdesk (otra base). Y los avisos de PostgreSQL por la salida de
# errores no deben cortar el asistente: aqui manda el codigo de salida.
function Sql([string]$base, [string]$consulta) {
  $ErrorActionPreference = 'Continue'
  $r = & $psql @conexion -d $base -At -v ON_ERROR_STOP=1 -c $consulta.Replace('"', '\"') 2>&1
  if ($LASTEXITCODE -ne 0) { throw "La base respondió con un error: $r" }
  return ($r | Out-String).Trim()
}

$temporal = $null
$espera = $null
try {
  Anotar "ASISTENTE  Se abrio el asistente de restauracion$(if ($PedirFrase) { ' (desde la pantalla de inicio)' } else { '' })."
  # Paso 1: el respaldo
  $archivo = Elegir-Respaldo
  if (-not $archivo) { exit 0 }

  # Paso 2: la frase (si esta cifrado)
  $origen = $archivo.FullName
  if ($origen -like '*.cifrado') {
    # Una frase guardada por otro usuario de Windows no se puede leer: se pide
    $frase = $null
    if (-not $PedirFrase) { try { $frase = Read-FraseGuardada $ArchivoClave } catch { $frase = $null } }
    $guardada = [bool]$frase
    if (-not $frase) {
      $frase = Pedir-Frase
      if (-not $frase) { exit 0 }
    }
    $temporal = Join-Path $env:TEMP ('restaurar_{0}.backup' -f [guid]::NewGuid())
    $espera = Mostrar-Espera 'Abriendo el respaldo...'
    $abierto = $false
    try { Unprotect-Respaldo $origen $temporal $frase; $abierto = $true } catch { $abierto = $false }
    if (-not $abierto -and $guardada) {
      # El respaldo puede ser de antes de cambiar la frase
      $espera.Close(); $espera = $null
      $frase = Pedir-Frase "Este respaldo no se abre con la frase actual.`nEscriba la frase anterior, la que se usaba en la fecha del respaldo."
      if (-not $frase) { exit 0 }
      $espera = Mostrar-Espera 'Abriendo el respaldo...'
      try { Unprotect-Respaldo $origen $temporal $frase; $abierto = $true } catch { $abierto = $false }
    }
    if (-not $abierto) {
      $espera.Close(); $espera = $null
      throw 'La frase no es la correcta, o el archivo no es un respaldo del HelpDesk o está dañado.'
    }
    $origen = $temporal
  }

  # Se restaura aparte: hasta aqui no se toca la base en uso
  if (-not $espera) { $espera = Mostrar-Espera 'Preparando el respaldo...' }
  [void](Sql 'postgres' "DROP DATABASE IF EXISTS `"$RESTAURADA`"")
  [void](Sql 'postgres' "CREATE DATABASE `"$RESTAURADA`"")
  $ErrorActionPreference = 'Continue'
  $salida = & (Join-Path $bin 'pg_restore.exe') @conexion -d $RESTAURADA --no-owner --no-acl $origen 2>&1
  $ErrorActionPreference = 'Stop'
  if ($LASTEXITCODE -ne 0) { throw "No se pudo leer el respaldo: $($salida | Select-Object -Last 3 | Out-String)" }

  $c = (Sql $RESTAURADA "SELECT (SELECT count(*) FROM tickets) || '|' ||
      coalesce((SELECT to_char(max(creado_en) AT TIME ZONE 'America/Guayaquil', 'DD/MM/YYYY HH24:MI') FROM tickets), '-') || '|' ||
      (SELECT count(*) FROM personal) || '|' ||
      coalesce((SELECT count(*)::text FROM equipos), '0') || '|' ||
      (SELECT max(version) FROM migraciones)") -split '\|'
  $espera.Close(); $espera = $null

  # Paso 3: confirmar
  $existe = (Sql 'postgres' "SELECT count(*) FROM pg_database WHERE datname = '$BASE'") -eq '1'
  $guardada = 'HelpDesk_antes_restaurar_' + (Get-Date -Format 'yyyyMMdd_HHmm')
  $texto = "Paso 3 de 3: revise lo que trae el respaldo del $(FechaEnPalabras $archivo.LastWriteTime):`n`n" +
    "   - Tickets: $($c[0]) (el último registrado el $($c[1]))`n" +
    "   - Equipos: $($c[3])`n" +
    "   - Personas del escalafón: $($c[2])`n`n"
  if ($existe) {
    $texto += "¿Reemplazar los datos actuales del HelpDesk por estos?`n`n" +
      "- Lo que se registró después de esa fecha NO estará (habrá que volver a registrarlo con las órdenes impresas).`n" +
      "- Los datos actuales NO se borran: se guardan aparte con el nombre $guardada.`n" +
      "- El HelpDesk se cerrará en esta PC y se desconectarán las demás PCs por un momento."
  } else {
    $texto += "En esta PC todavía no hay una base del HelpDesk. ¿Dejar esta como la base del HelpDesk?"
  }
  if (-not (Pregunta $texto)) {
    [void](Sql 'postgres' "DROP DATABASE IF EXISTS `"$RESTAURADA`"")
    Aviso 'No se cambió nada.'
    exit 0
  }

  # Cambio: se cierra la app, se cortan las conexiones y se cambian los nombres
  $espera = Mostrar-Espera 'Restaurando... no apague la PC.'
  Get-Process electron, 'HelpDesk TI' -ErrorAction SilentlyContinue | Stop-Process -Force
  if ($existe) {
    [void](Sql 'postgres' "ALTER DATABASE `"$BASE`" WITH ALLOW_CONNECTIONS false")
    [void](Sql 'postgres' "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$BASE' AND pid <> pg_backend_pid()")
    [void](Sql 'postgres' "ALTER DATABASE `"$BASE`" RENAME TO `"$guardada`"")
  }
  [void](Sql 'postgres' "ALTER DATABASE `"$RESTAURADA`" RENAME TO `"$BASE`"")

  # Permisos de la app (si el usuario de la app no existe, se pide su clave: PC nueva)
  $hayRol = (Sql 'postgres' "SELECT count(*) FROM pg_roles WHERE rolname = 'helpdesk_app'") -eq '1'
  $permisos = Join-Path $PSScriptRoot '..\usuario_app.sql'
  $argsPermisos = @($conexion + @('-d', $BASE, '-q', '-v', 'ON_ERROR_STOP=1', '-f', $permisos))
  if (-not $hayRol) {
    $espera.Close(); $espera = $null
    Aviso "Falta crear el usuario con el que se conectan las PCs. A continuación escriba su clave (la misma que tienen configurada las PCs del HelpDesk)."
    $claveApp = Pedir-Frase
    if (-not $claveApp) { throw 'Sin la clave del usuario de la app, las PCs no se podrán conectar. Vuelva a abrir el asistente.' }
    $argsPermisos += @('-v', "clave=$claveApp")
    $espera = Mostrar-Espera 'Terminando...'
  }
  $env:PGCLIENTENCODING = 'UTF8'
  $ErrorActionPreference = 'Continue'
  $salida = & $psql @argsPermisos 2>&1
  $ErrorActionPreference = 'Stop'
  if ($LASTEXITCODE -ne 0) { throw "La base se restauró, pero faltan los permisos de la app: $($salida | Select-Object -Last 3 | Out-String)" }
  $espera.Close(); $espera = $null

  Anotar "RESTAURADO  $($archivo.FullName) en ${BASE}: tickets $($c[0]), equipos $($c[3]), migracion $($c[4])." +
    $(if ($existe) { " La base anterior quedo como $guardada." } else { '' })
  Aviso ("Listo. El HelpDesk quedó con los datos del respaldo del $(FechaEnPalabras $archivo.LastWriteTime).`n`n" +
    "Ya puede abrir el HelpDesk en esta PC y en las demás.`n`n" +
    $(if ($existe) { "Los datos que había antes quedaron guardados aparte ($guardada), por si hicieran falta." } else { '' }))
} catch {
  if ($espera) { $espera.Close() }
  Anotar "RESTAURAR ERROR  $($_.Exception.Message)"
  Aviso ("No se pudo restaurar:`n`n$($_.Exception.Message)`n`nLa base en uso no se cambió, salvo que el mensaje diga lo contrario. Si no sabe qué hacer, llame al responsable del HelpDesk.") 'Error'
  exit 1
} finally {
  Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue
  if ($temporal -and (Test-Path $temporal)) { Remove-Item $temporal -Force }
}
