import BotonConAyuda from '../../components/BotonConAyuda'
import { useCallback, useEffect, useState } from 'react'
import { Alert, App as AntApp, Card, Segmented, Space, Table, Tag, Typography } from 'antd'
import { CopyOutlined, FolderOpenOutlined, FileSearchOutlined } from '@ant-design/icons'
import TituloWidget from '../../components/TituloWidget'
import BotonRecargar from '../../components/BotonRecargar'
import { limpiarError } from '../../utils/formato'
import type { EntradaRegistro, NivelRegistro } from '../../../../shared/registroErrores'

// Registro de errores de esta PC (Ayuda, solo administrador; 2026-11-19): lo que fallo, cuando y
// donde, para no adivinar cuando algo pasa en otra PC. Se puede copiar para mandarselo a TICs; no
// lleva datos personales (se tapan al anotar).

const COLOR: Record<NivelRegistro, string> = { ERROR: 'red', AVISO: 'gold', INICIO: 'default' }
const NOMBRE: Record<NivelRegistro, string> = {
  ERROR: 'Error',
  AVISO: 'Aviso',
  INICIO: 'Inicio'
}
type Filtro = 'problemas' | 'errores' | 'todo'

function RegistroErrores(): React.JSX.Element {
  const { message } = AntApp.useApp()
  const [entradas, setEntradas] = useState<EntradaRegistro[] | null>(null)
  const [filtro, setFiltro] = useState<Filtro>('problemas')
  const [error, setError] = useState('')

  const pedir = useCallback(() => {
    window.api
      .registroErrores()
      .then(setEntradas)
      .catch((err) => setError(limpiarError(err)))
  }, [])
  useEffect(pedir, [pedir])

  function recargar(): void {
    setEntradas(null)
    setError('')
    pedir()
  }

  // Errores y avisos (sin los inicios), solo errores, o todo
  const visibles = (entradas ?? []).filter((e) =>
    filtro === 'todo' ? true : filtro === 'errores' ? e.nivel === 'ERROR' : e.nivel !== 'INICIO'
  )
  const errores = (entradas ?? []).filter((e) => e.nivel === 'ERROR').length

  async function copiar(): Promise<void> {
    const texto = visibles.map((e) => `${e.fecha}  ${e.nivel}  ${e.donde}  ${e.que}`).join('\n')
    await navigator.clipboard.writeText(texto)
    message.success({
      content: (
        <span style={{ fontSize: 16 }}>Copiado. Péguelo en un correo o mensaje a TICs.</span>
      ),
      duration: 6
    })
  }

  function abrirCarpeta(): void {
    window.api.abrirCarpetaRegistros().catch((err) => setError(limpiarError(err)))
  }

  return (
    <Card
      title={
        <TituloWidget icono={<FileSearchOutlined />}>Registro de errores de esta PC</TituloWidget>
      }
      extra={
        <Space wrap>
          <BotonRecargar onClick={recargar} />
          <BotonConAyuda
            ayuda={
              'Copia el detalle de los errores para pegarlo y entregarlo a la persona de TICs que revise el problema.'
            }
            icon={<CopyOutlined />}
            onClick={copiar}
            disabled={!visibles.length}
          >
            Copiar reporte técnico
          </BotonConAyuda>
          <BotonConAyuda
            ayuda={
              'Abre en Windows la carpeta donde se guardan los registros de errores de esta computadora.'
            }
            icon={<FolderOpenOutlined />}
            onClick={abrirCarpeta}
          >
            Abrir la carpeta
          </BotonConAyuda>
        </Space>
      }
    >
      <Typography.Paragraph>
        Aquí queda lo que falló en el HelpDesk de esta PC, del mes actual y el anterior. Si algo no
        funciona, copie esta lista y mándela a TICs. No incluye datos personales: las cédulas,
        teléfonos y correos se tapan.
      </Typography.Paragraph>
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
      {entradas && (
        <Alert
          type={errores ? 'warning' : 'success'}
          showIcon
          style={{ marginBottom: 16 }}
          title={
            errores
              ? `${errores} ${errores === 1 ? 'error anotado' : 'errores anotados'} en estos dos meses.`
              : 'Sin errores en estos dos meses.'
          }
        />
      )}

      <Segmented<Filtro>
        style={{ marginBottom: 12 }}
        value={filtro}
        onChange={setFiltro}
        options={[
          { value: 'problemas', label: 'Errores y avisos' },
          { value: 'errores', label: 'Solo errores' },
          { value: 'todo', label: 'Historial completo de eventos' }
        ]}
      />

      <Table<EntradaRegistro>
        rowKey={(e, i) => `${e.fecha}-${i}`}
        size="small"
        loading={entradas === null && !error}
        dataSource={visibles}
        pagination={{ pageSize: 20, showSizeChanger: false }}
        locale={{ emptyText: 'Nada anotado.' }}
        columns={[
          { title: 'Fecha', dataIndex: 'fecha', width: 165 },
          {
            title: 'Tipo',
            dataIndex: 'nivel',
            width: 85,
            render: (n: NivelRegistro) => <Tag color={COLOR[n]}>{NOMBRE[n] ?? n}</Tag>
          },
          { title: 'Módulo', dataIndex: 'donde', width: 200 },
          {
            title: 'Detalle técnico',
            dataIndex: 'que',
            render: (t: string) => (
              <Typography.Paragraph
                style={{ marginBottom: 0 }}
                ellipsis={{ rows: 2, expandable: true, symbol: 'ver más' }}
              >
                {t}
              </Typography.Paragraph>
            )
          }
        ]}
      />
    </Card>
  )
}

export default RegistroErrores
