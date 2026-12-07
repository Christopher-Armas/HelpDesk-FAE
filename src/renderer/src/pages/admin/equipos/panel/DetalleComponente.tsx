import BotonConAyuda from '../../../../components/BotonConAyuda'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Button, Alert, App, Modal, Space, Table, Typography } from 'antd'
import { ExportOutlined } from '@ant-design/icons'
import type { Equipo, SituacionEquipo } from '../../../../../../shared/tipos'
import {
  TITULOS_COMPONENTE,
  type FiltroComponente,
  type PaginaParque
} from '../../../../../../shared/parqueInformatico'
import { limpiarError } from '../../../../utils/formato'
import { useSesion } from '../../../../utils/sesion'
import { avisoGuardado } from '../../../../utils/avisoGuardado'

export default function DetalleComponente({
  filtro,
  texto,
  situacion,
  repartoId,
  alCerrar,
  alVer
}: {
  filtro: FiltroComponente
  texto: string
  situacion: SituacionEquipo | null
  repartoId: number | null
  alCerrar: () => void
  alVer: (equipo: Equipo) => void
}): React.JSX.Element {
  const { message } = App.useApp()
  const esAdmin = useSesion()?.rol === 'admin'
  const [exportando, setExportando] = useState(false)
  const [datos, setDatos] = useState<PaginaParque | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const solicitud = useRef(0)
  const cargar = useCallback(
    async (pagina: number): Promise<void> => {
      const numero = ++solicitud.current
      setCargando(true)
      setError('')
      try {
        const resultado = await window.api.paginaParque({
          texto,
          situacion,
          repartoId,
          componente: filtro,
          pagina
        })
        if (numero === solicitud.current) setDatos(resultado)
      } catch (err) {
        if (numero === solicitud.current) {
          setError(limpiarError(err))
          setDatos(null)
        }
      } finally {
        if (numero === solicitud.current) setCargando(false)
      }
    },
    [filtro, texto, situacion, repartoId]
  )
  useEffect(() => {
    const control = solicitud
    void Promise.resolve().then(() => cargar(1))
    return () => {
      control.current++
    }
  }, [cargar])
  return (
    <Modal
      open
      title={`${TITULOS_COMPONENTE[filtro.campo]} - ${filtro.valor}`}
      width={1450}
      style={{ top: 24 }}
      styles={{ body: { maxHeight: 'calc(100vh - 190px)', overflowY: 'auto' } }}
      onCancel={alCerrar}
      footer={<Button onClick={alCerrar}>Cerrar</Button>}
    >
      <Space wrap style={{ marginBottom: 16 }}>
        <Typography.Text strong>
          {cargando ? 'Cargando equipos...' : `${datos?.totalFiltrados ?? 0} equipos en este grupo`}
        </Typography.Text>
        <Typography.Text type="secondary">
          {texto ? `Búsqueda: ${texto}. ` : ''}
          {situacion || 'Equipos sin baja'}
        </Typography.Text>
        <Button loading={cargando} onClick={() => void cargar(datos?.pagina ?? 1)}>
          Actualizar
        </Button>
        {esAdmin && (
          <BotonConAyuda
            ayuda={
              'Guarda en Excel únicamente los equipos de este grupo, por ejemplo los que tienen la memoria o el procesador seleccionado.'
            }
            loading={exportando}
            disabled={cargando || !datos?.totalFiltrados}
            onClick={async () => {
              setExportando(true)
              try {
                const ruta = await window.api.equiposExcel(texto, situacion, filtro, repartoId)
                if (ruta) avisoGuardado(message, 'Informe', ruta)
              } catch (err) {
                message.error(limpiarError(err))
              } finally {
                setExportando(false)
              }
            }}
          >
            Descargar este grupo en Excel
          </BotonConAyuda>
        )}
      </Space>
      {error && (
        <Alert
          type="error"
          showIcon
          title="No se pudo cargar el grupo"
          description={error}
          style={{ marginBottom: 16 }}
        />
      )}
      <Table<Equipo>
        rowKey="id"
        loading={cargando}
        dataSource={datos?.equipos ?? []}
        size="small"
        scroll={{ x: 1250 }}
        pagination={{
          pageSize: 50,
          current: datos?.pagina ?? 1,
          total: datos?.totalFiltrados ?? 0,
          onChange: (pagina) => void cargar(pagina),
          showSizeChanger: false,
          showTotal: (n, r) => `${r[0]}-${r[1]} de ${n} equipos`
        }}
        locale={{
          emptyText: error
            ? 'Pulse Actualizar para volver a consultar.'
            : 'No hay equipos que coincidan con este grupo.'
        }}
        columns={[
          { title: 'Código TIC', dataIndex: 'codigoTic', width: 115 },
          {
            title: 'Equipo',
            width: 155,
            render: (_, e) =>
              [e.tipo, e.marca, e.modelo].filter(Boolean).join(' ') || e.nombre || 'Sin información'
          },
          {
            title: 'Procesador registrado',
            dataIndex: 'procesador',
            width: 210,
            render: (v) => v || 'Sin información'
          },
          { title: 'RAM', dataIndex: 'memoria', width: 85, render: (v) => v || 'Sin información' },
          {
            title: 'Almacenamiento registrado',
            dataIndex: 'almacenamiento',
            width: 175,
            render: (v) => v || 'Sin información'
          },
          {
            title: 'Sistema operativo',
            dataIndex: 'sistema',
            width: 170,
            render: (v) => v || 'Sin información'
          },
          {
            title: 'Responsable',
            dataIndex: 'custodio',
            width: 190,
            render: (v) => v || 'Sin custodio'
          },
          {
            title: 'Ubicación',
            width: 180,
            render: (_, e) => [e.reparto, e.directoria, e.seccion].filter(Boolean).join(' / ')
          },
          {
            title: 'Acciones',
            width: 115,
            fixed: 'right',
            render: (_, e) => (
              <Button icon={<ExportOutlined />} onClick={() => alVer(e)}>
                Ver ficha
              </Button>
            )
          }
        ]}
      />
    </Modal>
  )
}
