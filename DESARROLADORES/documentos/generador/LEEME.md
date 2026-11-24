# Generador de los documentos de entrega

Desde esta carpeta, con el paquete `docx` de npm y Python con Pillow:

- `node srs_ieee.js ../SRS_HelpDesk_TI.docx capturas.json`
- `node manual_usuario.js ../Manual_de_usuario_HelpDesk_TI.docx capturas <logo_fae.png>`
- `python diagramas.py diagramas` (lee `esquema.txt`, exportado con `esquema.sql`)
- `node manual_tecnico.js ../Manual_tecnico_HelpDesk_TI.docx capturas diagramas <logo_fae.png>`

Las capturas se toman con la app abierta con `--remote-debugging-port=9333`: `node cdp.js foto capturas/x.png` o `node lote.js capturas ruta1 ruta2`.
`lote.js` difumina tablas, valores y nombres de tecnicos antes de cada foto. Revisar siempre cada captura antes de usarla.
El logo esta en `DESARROLADORES/imagenes_fuente/db/imagenes/logo_fae.png`.
