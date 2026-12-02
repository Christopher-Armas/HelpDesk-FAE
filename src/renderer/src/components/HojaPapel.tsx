import { ConfigProvider, theme } from 'antd'

// Hoja de registro del ticket (Altas y Portal del usuario): imita la hoja impresa, asi que siempre
// es blanca, tambien en modo oscuro. Desde el 2026-11-30 sus campos usan siempre los colores del
// modo claro; antes tomaban el texto blanco del modo oscuro y no se leian sobre el papel.
function HojaPapel({ children, ...resto }: React.HTMLAttributes<HTMLElement>): React.JSX.Element {
  return (
    <ConfigProvider
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: {
          fontFamily: 'Arial, Helvetica, sans-serif',
          colorBgLayout: '#f5f5f5',
          colorBgContainer: '#ffffff',
          colorBgElevated: '#ffffff',
          colorBorder: '#d9d9d9',
          colorBorderSecondary: '#f0f0f0'
        }
      }}
    >
      <article {...resto} className="registro-ticket-hoja hoja-papel">
        {children}
      </article>
    </ConfigProvider>
  )
}

export default HojaPapel
