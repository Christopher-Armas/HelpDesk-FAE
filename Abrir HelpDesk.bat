@echo off
rem Abre el proyecto HelpDesk TI: enciende PostgreSQL si esta apagado, abre la carpeta,
rem VS Code y la app en modo desarrollo (npm run dev). Doble clic y listo.
title HelpDesk TI
cd /d "%~dp0"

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
start "" explorer "%~dp0"
where code >nul 2>&1 && start "" code "%~dp0"

rem 3. La app. Esta ventana queda abierta mientras la app corre; al cerrarla se cierra la app.
echo Abriendo la app...
call npm run dev
