import { forwardRef, useState } from 'react'
import { Button, Tooltip, type ButtonProps, type GetRef } from 'antd'

// El envoltorio permite leer la ayuda tambien cuando el boton esta desactivado.
const BotonConAyuda = forwardRef<GetRef<typeof Button>, ButtonProps & { ayuda: React.ReactNode }>(
  function BotonConAyuda({ ayuda, onClick, ...props }, ref) {
    const [abierta, setAbierta] = useState(false)
    const boton = (
      <Button
        ref={ref}
        {...props}
        onClick={(evento) => {
          setAbierta(false)
          onClick?.(evento)
        }}
      />
    )
    if (!ayuda) return boton
    return (
      <Tooltip title={ayuda} open={abierta} onOpenChange={setAbierta}>
        {props.disabled ? (
          <span
            tabIndex={0}
            style={{
              display: 'inline-flex',
              maxWidth: '100%',
              width: props.block ? '100%' : undefined
            }}
          >
            {boton}
          </span>
        ) : (
          boton
        )}
      </Tooltip>
    )
  }
)

export default BotonConAyuda
