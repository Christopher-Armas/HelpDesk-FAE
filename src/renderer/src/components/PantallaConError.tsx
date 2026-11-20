import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button, Result } from 'antd'

// Si una pantalla falla al dibujarse (2026-11-19): en vez de quedar todo en blanco, se dice que paso
// y se puede volver al inicio sin cerrar el HelpDesk. El error queda en el registro de errores de la
// PC. Al cambiar de pantalla (otra "llave") se vuelve a intentar.

interface Props {
  llave: string
  alVolver: () => void
  children: ReactNode
}

interface Estado {
  fallo: boolean
  llave: string
}

class PantallaConError extends Component<Props, Estado> {
  state: Estado = { fallo: false, llave: this.props.llave }

  static getDerivedStateFromError(): Partial<Estado> {
    return { fallo: true }
  }

  static getDerivedStateFromProps(props: Props, estado: Estado): Partial<Estado> | null {
    return props.llave !== estado.llave ? { fallo: false, llave: props.llave } : null
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    const donde = (info.componentStack ?? '').split('\n').slice(1, 4).join(' ')
    window.api.anotarErrorPantalla(this.props.llave, `${error.name}: ${error.message} ${donde}`)
  }

  render(): ReactNode {
    if (!this.state.fallo) return this.props.children
    return (
      <Result
        status="warning"
        title="Algo falló en esta pantalla"
        subTitle="Quedó anotado en el registro de errores de esta PC. Vuelva al inicio e inténtelo otra vez; si se repite, avise a TICs."
        extra={
          <Button type="primary" size="large" onClick={this.props.alVolver}>
            Volver al inicio
          </Button>
        }
      />
    )
  }
}

export default PantallaConError
