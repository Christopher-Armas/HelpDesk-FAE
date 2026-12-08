# Generador de los documentos de entrega

Desde esta carpeta, con el paquete `docx` de npm y Python con Pillow:

- `node srs_ieee.js ../../../docs/manuales/SRS_HelpDesk_TI.docx capturas.json`
- `node manual_usuario.js ../../../docs/manuales/Manual_de_usuario_HelpDesk_TI.docx capturas <logo_fae.png>`
- `node hoja_claves.js ../../../docs/manuales/Hoja_de_claves_HelpDesk_TI.docx` (en blanco, se llena a mano)
- `python diagramas.py diagramas` (lee `esquema.txt`, exportado con `esquema.sql`)
- `node manual_tecnico.js ../../../docs/manuales/Manual_tecnico_HelpDesk_TI.docx capturas diagramas <logo_fae.png>`

Las capturas del 2026-12-07 son de una base de ejemplo con personas inventadas.
Las capturas se toman con la app abierta con `--remote-debugging-port=9333`: `node cdp.js foto capturas/x.png` o `node lote.js capturas ruta1 ruta2`.
`lote.js` difumina tablas, valores y nombres de tecnicos antes de cada foto. Revisar siempre cada captura antes de usarla.
El logo esta en `DESARROLADORES/imagenes_fuente/db/imagenes/logo_fae.png`.
