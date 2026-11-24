@echo off
rem Restaura la base del HelpDesk desde un respaldo, con ventanas y sin escribir comandos.
rem Se usa en la PC servidor. Antes de cambiar nada muestra que trae el respaldo y pide confirmar;
rem los datos actuales no se borran: quedan guardados aparte.
title Restaurar el HelpDesk
rem Desde DESARROLADORES: se trabaja en la raiz del proyecto, la carpeta de arriba
cd /d "%~dp0.."
powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "db\respaldos\asistente_restaurar.ps1"
