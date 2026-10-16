import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router'
import { ConfigProvider, Layout, Menu, Typography } from 'antd'
import esES from 'antd/locale/es_ES'
import NuevoTicket from './pages/usuario/NuevoTicket'
import Modificacion from './pages/admin/Modificacion'
import Consulta from './pages/admin/Consulta'
import Bajas from './pages/admin/Bajas'
import Reportes from './pages/admin/Reportes'
import Atencion from './pages/admin/Atencion'

const { Sider, Header, Content } = Layout

// Opciones del menú lateral (una por cada pantalla de la Fase 1).
// Solo texto: los iconos se dejan para el final.
const opciones = [
  // En el orden de la vida del ticket: se registra y luego se atiende
  { key: '/altas', label: 'Altas' },
  { key: '/atencion', label: 'Atención de incidencias' },
  { key: '/modificacion', label: 'Modificación' },
  { key: '/consulta', label: 'Consulta' },
  { key: '/bajas', label: 'Bajas' },
  { key: '/reportes', label: 'Reportes' }
]

function Principal(): React.JSX.Element {
  const navegar = useNavigate()
  const { pathname } = useLocation()

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider theme="dark" width={230}>
        <div className="marca">HelpDesk TI</div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[pathname]}
          items={opciones}
          onClick={({ key }) => navegar(key)}
        />
      </Sider>
      <Layout>
        <Header className="cabecera">
          <Typography.Title level={4} style={{ margin: 0 }}>
            Mesa de ayuda - FAE
          </Typography.Title>
        </Header>
        <Content className="contenido">
          <Routes>
            <Route path="/altas" element={<NuevoTicket />} />
            <Route path="/modificacion" element={<Modificacion />} />
            <Route path="/consulta" element={<Consulta />} />
            <Route path="/bajas" element={<Bajas />} />
            <Route path="/reportes" element={<Reportes />} />
            <Route path="/atencion" element={<Atencion />} />
            <Route path="*" element={<Navigate to="/altas" replace />} />
          </Routes>
        </Content>
      </Layout>
    </Layout>
  )
}

function App(): React.JSX.Element {
  return (
    <ConfigProvider locale={esES}>
      <HashRouter>
        <Principal />
      </HashRouter>
    </ConfigProvider>
  )
}

export default App
