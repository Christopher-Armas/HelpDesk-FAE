import { Alert, App, Typography } from 'antd'

// Muestra el codigo de recuperacion UNA sola vez (migracion 018), para anotarlo en papel.
// Lo usan "Cambiar clave" y "¿Olvido su clave?".
export function mostrarCodigo(modal: ReturnType<typeof App.useApp>['modal'], codigo: string): void {
  modal.success({
    title: 'Clave guardada. Anote su código de recuperación',
    width: 480,
    content: (
      <>
        <Typography.Paragraph>
          Si olvida la clave, con este código puede poner una nueva en{' '}
          <b>&quot;¿Olvidó su clave?&quot;</b>:
        </Typography.Paragraph>
        <Typography.Title level={3} copyable style={{ textAlign: 'center', letterSpacing: 2 }}>
          {codigo}
        </Typography.Title>
        <Alert
          type="warning"
          showIcon
          title="Anótelo en papel y guárdelo en un lugar seguro. No se vuelve a mostrar y sirve una sola vez."
        />
      </>
    ),
    okText: 'Ya lo anoté'
  })
}
