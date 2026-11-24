@echo off
rem Abre el proyecto HelpDesk TI: enciende PostgreSQL si esta apagado, abre la carpeta,
rem VS Code y la app en modo desarrollo (npm run dev). Doble clic y listo.
title HelpDesk TI
rem Desde DESARROLADORES: se trabaja en la raiz del proyecto, la carpeta de arriba
cd /d "%~dp0.."

rem 1. PostgreSQL
sc query postgresql-x64-18 | find "RUNNING" >nul
if errorlevel 1 (
  echo Encendiendo PostgreSQL...
  net start postgresql-x64-18 >nul 2>&1
  rem Sin permisos de administrador: Windows pregunta si se permite y lo enciende
  sc query postgresql-x64-18 | find "RUNNING" >nul || powershell -NoProfile -Command "Start-Process net -ArgumentList 'start','postgresql-x64-18' -Verb RunAs -WindowStyle Hidden -Wait"
  sc query postgresql-x64-18 | find "RUNNING" >nul
  if errorlevel 1 (
    echo.
    echo No se pudo encender PostgreSQL: hay que pulsar Si en la ventana de Windows.
    pause
    exit /b 1
  )
)
echo PostgreSQL encendido.

rem 2. La carpeta del proyecto y VS Code
start "" explorer "%CD%"
where code >nul 2>&1 && start "" code "%CD%\DESARROLADORES\HelpDesk.code-workspace"

rem 3. Si quedo abierta una app de antes, se cierra: en la PC de la oficina falta memoria
taskkill /im electron.exe /f >nul 2>&1

rem 4. Si faltan las dependencias (por ejemplo, despues de clonar el proyecto), se instalan
if not exist "node_modules\" (
  echo Instalando dependencias, la primera vez tarda unos minutos...
  call npm install
)

rem 5. La app. Esta ventana queda abierta mientras la app corre; al cerrarla se cierra la app.
echo Abriendo la app...
call npm run dev
