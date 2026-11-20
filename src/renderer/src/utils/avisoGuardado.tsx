import { Button } from 'antd'
import type { MessageInstance } from 'antd/es/message/interface'

// Aviso de un archivo guardado (informe en Excel, acta en PDF) con el boton "Abrir", como en
// Reportes (2026-11-16: en el Panel de equipos solo decia la ruta)
export function avisoGuardado(message: MessageInstance, que: string, ruta: string): void {
  message.success({
    content: (
      <>
        {que} guardado en {ruta}{' '}
        <Button type="link" size="small" onClick={() => window.api.abrirArchivo(ruta)}>
          Abrir
        </Button>
      </>
    ),
    duration: 8
  })
}
