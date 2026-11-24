@echo off
rem Copia los respaldos del HelpDesk a una memoria USB o disco externo (una vez a la semana).
rem Despues se quita la USB y se guarda lejos de la PC servidor.
title Copiar respaldos a la USB
rem Desde DESARROLADORES: se trabaja en la raiz del proyecto, la carpeta de arriba
cd /d "%~dp0.."
powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "db\respaldos\copiar_a_usb.ps1"
