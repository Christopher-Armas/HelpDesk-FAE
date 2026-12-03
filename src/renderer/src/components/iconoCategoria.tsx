import {
  AppstoreOutlined,
  CodeOutlined,
  DesktopOutlined,
  GlobalOutlined,
  MailOutlined,
  PrinterOutlined,
  ThunderboltOutlined,
  ToolOutlined,
  WifiOutlined
} from '@ant-design/icons'

// Icono de cada categoria del problema por su nombre (la lista la arma TICs en la base);
// una categoria nueva sin palabra conocida sale con el icono generico
export function iconoCategoria(nombre: string): React.JSX.Element {
  const n = nombre.toLowerCase()
  if (n.includes('hardware') || n.includes('cómputo')) return <DesktopOutlined />
  if (n.includes('software')) return <CodeOutlined />
  if (n.includes('impresora')) return <PrinterOutlined />
  if (n.includes('correo')) return <MailOutlined />
  if (n.includes('módem') || n.includes('modem')) return <WifiOutlined />
  if (n.includes('red') || n.includes('internet')) return <GlobalOutlined />
  if (n.includes('electr')) return <ThunderboltOutlined />
  if (n.includes('manten') || n.includes('soporte')) return <ToolOutlined />
  return <AppstoreOutlined />
}

// "Que entra" de una categoria (su alcance de la migracion 069), separado en una lista para la
// ayuda al pasar el mouse. "Lo que no entra en las demás: teléfonos, ..." deja la frase arriba.
export function ayudaCategoria(alcance: string | null): React.ReactNode {
  if (!alcance) return undefined
  const texto = alcance.trim().replace(/\.$/, '')
  const dosPuntos = texto.indexOf(':')
  const intro = dosPuntos >= 0 ? texto.slice(0, dosPuntos) : ''
  const cosas = (dosPuntos >= 0 ? texto.slice(dosPuntos + 1) : texto)
    .split(/,\s*|;\s*|\s+y\s+/)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => x.charAt(0).toUpperCase() + x.slice(1))
  return (
    <div>
      <div style={{ fontWeight: 600, marginBottom: 4 }}>{intro || 'Qué entra'}:</div>
      <ul style={{ margin: 0, paddingLeft: 18 }}>
        {cosas.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
    </div>
  )
}
