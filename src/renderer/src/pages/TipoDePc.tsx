import { Card, Typography } from 'antd'
import { DatabaseOutlined, DesktopOutlined } from '@ant-design/icons'

// Primera pregunta al abrir una PC sin configurar (2026-12-03, pedido de Rosa): solo si es cliente
// o servidor. El cliente busca solo el servidor en la red y se entra con la cuenta de cada persona,
// sin clave de conexion. El servidor pasa a su preparacion (la clave de su base, una sola vez).

export type TipoPc = 'cliente' | 'servidor'

export default function TipoDePc({
  alElegir
}: {
  alElegir: (tipo: TipoPc) => void
}): React.JSX.Element {
  const opcion = (
    tipo: TipoPc,
    icono: React.ReactNode,
    titulo: string,
    texto: string
  ): React.JSX.Element => (
    <Card hoverable className="tipo-pc-opcion" onClick={() => alElegir(tipo)}>
      <div className="tipo-pc-icono">{icono}</div>
      <Typography.Title level={4} style={{ margin: '8px 0 4px' }}>
        {titulo}
      </Typography.Title>
      <Typography.Text type="secondary">{texto}</Typography.Text>
    </Card>
  )

  return (
    <div className="pantalla-inicio">
      <Card style={{ width: '100%', maxWidth: 640 }}>
        <Typography.Title level={3} style={{ marginTop: 0 }}>
          ¿Cómo se usará esta computadora?
        </Typography.Title>
        <Typography.Paragraph type="secondary">Elija una opción.</Typography.Paragraph>
        <div className="tipo-pc-opciones">
          {opcion(
            'cliente',
            <DesktopOutlined />,
            'Cliente',
            'Equipo de trabajo, para solicitar o atender ayuda. Busca solo el servidor de la oficina.'
          )}
          {opcion(
            'servidor',
            <DatabaseOutlined />,
            'Servidor',
            'Equipo principal: solo la computadora que guarda la información del sistema.'
          )}
        </div>
      </Card>
    </div>
  )
}
