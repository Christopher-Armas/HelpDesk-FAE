@echo off
cd /d "%~dp0"
start "" "node_modules\electron\dist\electron.exe" . --equipo=PC-1 --servidor=127.0.0.1 --lado=izquierda
start "" "node_modules\electron\dist\electron.exe" . --equipo=PC-2 --servidor=192.168.0.246 --lado=derecha
