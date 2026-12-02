import {
  cloneElement,
  useState,
  type ReactElement,
  type MouseEventHandler,
  type KeyboardEventHandler
} from 'react'
import { Tooltip } from 'antd'

// Controles sin Form.Item: el Tooltip conserva su referencia y sus eventos originales.
export default function AyudaControl({
  ayuda,
  children
}: {
  ayuda: React.ReactNode
  children: ReactElement<{ onClick?: MouseEventHandler; onKeyDown?: KeyboardEventHandler }>
}): React.JSX.Element {
  const [abierta, setAbierta] = useState(false)
  return (
    <Tooltip title={ayuda} open={abierta} onOpenChange={setAbierta}>
      {cloneElement(children, {
        onClick: (evento) => {
          setAbierta(false)
          children.props.onClick?.(evento)
        },
        onKeyDown: (evento) => {
          setAbierta(false)
          children.props.onKeyDown?.(evento)
        }
      })}
    </Tooltip>
  )
}
