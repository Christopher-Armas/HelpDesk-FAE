export default function MarcoIngreso({
  children
}: {
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="login-fondo">
      <div className="login-escena">
        <div className="login-titulo">
          HELPDESK
          <br />
          <span className="login-titulo-color">FAE</span>
        </div>
      </div>
      <div className="login-lado">
        <div className="login-formulario">{children}</div>
      </div>
    </div>
  )
}
