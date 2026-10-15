import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router'
import { ConfigProvider, Layout, Menu, Typography } from 'antd'
import esES from 'antd/locale/es_ES'
import {
  BarChartOutlined,
  DeleteOutlined,
  EditOutlined,
  FileAddOutlined,
  SearchOutlined,
  ToolOutlined
} from '@ant-design/icons'
import NuevoTicket from './pages/usuario/NuevoTicket'
import Modificacion from './pages/admin/Modificacion'
import Consulta from './pages/admin/Consulta'
import Bajas from './pages/admin/Bajas'
import Reportes from './pages/admin/Reportes'
import Atencion from './pages/admin/Atencion'

const { Sider, Header, Content } = Layout

// Opciones del menú lateral (una por cada pantalla de la Fase 1)
const opciones = [
  { key: '/altas', icon: <FileAddOutlined />, label: 'Altas' },
  { key: '/modificacion', icon: <EditOutlined />, label: 'Modificación' },
  { key: '/consulta', icon: <SearchOutlined />, label: 'Consulta' },
  { key: '/bajas', icon: <DeleteOutlined />, label: 'Bajas' },
  { key: '/reportes', icon: <BarChartOutlined />, label: 'Reportes' },
  { key: '/incidencias', icon: <ToolOutlined />, label: 'Incidencias' }
]

function Principal(): React.JSX.Element {
  const navegar = useNavigate()
  const { pathname } = useLocation()

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider theme="dark" width={200}>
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
            Mesa de ayuda — FAE
          </Typography.Title>
        </Header>
        <Content className="contenido">
          <Routes>
            <Route path="/altas" element={<NuevoTicket />} />
            <Route path="/modificacion" element={<Modificacion />} />
            <Route path="/consulta" element={<Consulta />} />
            <Route path="/bajas" element={<Bajas />} />
            <Route path="/reportes" element={<Reportes />} />
            <Route path="/incidencias" element={<Atencion />} />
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
