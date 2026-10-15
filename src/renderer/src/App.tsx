import { ConfigProvider, Layout, Typography } from 'antd'
import esES from 'antd/locale/es_ES'
import NuevoTicket from './pages/usuario/NuevoTicket'

// Por ahora muestra directamente la pantalla de registro.
// Pendiente: reemplazar por el menú y el router con rutas protegidas por rol.
function App(): React.JSX.Element {
  return (
    <ConfigProvider locale={esES}>
      <Layout style={{ minHeight: '100vh' }}>
        <Layout.Header style={{ display: 'flex', alignItems: 'center' }}>
          <Typography.Title level={4} style={{ color: '#fff', margin: 0 }}>
            HelpDesk TI
          </Typography.Title>
        </Layout.Header>
        <Layout.Content style={{ padding: 24 }}>
          <NuevoTicket />
        </Layout.Content>
      </Layout>
    </ConfigProvider>
  )
}

export default App
