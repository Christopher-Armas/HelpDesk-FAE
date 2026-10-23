import { useCallback, useState } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router'
import { Badge, ConfigProvider, Layout, Menu, Typography } from 'antd'
import esES from 'antd/locale/es_ES'
import NuevoTicket from './pages/usuario/NuevoTicket'
import Modificacion from './pages/admin/Modificacion'
import Consulta from './pages/admin/Consulta'
import Bajas from './pages/admin/Bajas'
import Reportes from './pages/admin/Reportes'
import Atencion from './pages/admin/Atencion'
import CampanaAvisos from './components/CampanaAvisos'
import AvisoConexion from './components/AvisoConexion'
import { numeroTicket } from './utils/formato'

const { Sider, Header, Content } = Layout

// Opciones del menú lateral (una por cada pantalla de la Fase 1).
// Solo texto: los iconos se dejan para el final.
// En el orden de la vida del ticket: se registra y luego se atiende.
const opciones = [
  { key: '/altas', label: 'Altas' },
  { key: '/atencion', label: 'Atención de incidencias' },
  { key: '/modificacion', label: 'Modificación' },
  { key: '/consulta', label: 'Consulta' },
  { key: '/bajas', label: 'Bajas' },
  { key: '/reportes', label: 'Reportes' }
]

function Principal(): React.JSX.Element {
  const navegar = useNavigate()
  const ubicacion = useLocation()
  const { pathname } = ubicacion
  // Ticket pedido desde la campana de avisos
  const ticketPedido = (ubicacion.state as { ticket?: number } | null)?.ticket
  // Clic en un aviso de la campana: ir a Atención con ese ticket abierto
  const abrirTicket = (id: number): void => {
    navegar('/atencion', { state: { ticket: id } })
  }

  // Número del ticket generado en Altas y todavía sin registrar
  const [enCurso, setEnCurso] = useState<number | null>(null)

  const alCambiarEnCurso = useCallback((numero: number | null) => {
    setEnCurso(numero)
    // El proceso principal pregunta antes de cerrar la app si queda un ticket a medias
    window.api.avisarTicketEnCurso(numero)
  }, [])

  const items = opciones.map((o) =>
    o.key === '/altas' && enCurso !== null
      ? {
          ...o,
          label: (
            <Badge dot offset={[6, 0]} title={`Ticket N.º ${numeroTicket(enCurso)} sin registrar`}>
              <span style={{ color: 'inherit' }}>Altas</span>
            </Badge>
          )
        }
      : o
  )

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider theme="dark" width={230}>
        <div className="marca">HelpDesk TI</div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[pathname]}
          items={items}
          onClick={({ key }) => navegar(key)}
        />
      </Sider>
      <Layout>
        <Header className="cabecera" style={{ justifyContent: 'space-between' }}>
          <Typography.Title level={4} style={{ margin: 0 }}>
            Mesa de ayuda - FAE
          </Typography.Title>
          <CampanaAvisos alAbrir={abrirTicket} />
        </Header>
        <AvisoConexion />
        <Content className="contenido">
          {/* Altas no se cierra al cambiar de opción: así un ticket a medias no se pierde */}
          <div style={{ display: pathname === '/altas' ? undefined : 'none' }}>
            <NuevoTicket alCambiarEnCurso={alCambiarEnCurso} />
          </div>
          <Routes>
            <Route path="/altas" element={null} />
            <Route path="/modificacion" element={<Modificacion />} />
            <Route path="/consulta" element={<Consulta />} />
            <Route path="/bajas" element={<Bajas />} />
            <Route path="/reportes" element={<Reportes />} />
            {/* key: cada clic en un aviso de la campana vuelve a abrir Atención con su ticket */}
            <Route
              path="/atencion"
              element={<Atencion key={ubicacion.key} ticketInicial={ticketPedido} />}
            />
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
