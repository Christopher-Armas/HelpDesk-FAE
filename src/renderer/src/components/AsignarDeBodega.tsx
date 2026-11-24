import { useEffect, useState } from 'react'
import { Alert, App as AntApp, Input, Modal, Table } from 'antd'
import type { Equipo } from '../../../shared/tipos'
import { nombreDeEquipo, ubicacionDeEquipo } from '../../../shared/inventario'
import { limpiarError } from '../utils/formato'
import { avisoGuardado } from '../utils/avisoGuardado'

// Asignar al solicitante un equipo de la bodega desde Altas (2026-11-16): TICs compra, guarda en
// BODEGA TICS y despues entrega al personal. Se elige el equipo y queda a nombre de la persona como
// un cambio de custodio (041), con su acta de entrega-recepcion si se quiere.
function AsignarDeBodega({
  cedula,
  nombre,
  alCerrar,
  alAsignar
}: {
  cedula: string
  // Grado y nombres del solicitante, para el mensaje
  nombre: string
  alCerrar: () => void
  alAsignar: (equipo: Equipo) => void
}): React.JSX.Element {
  const { message, modal } = AntApp.useApp()
  const [equipos, setEquipos] = useState<Equipo[] | null>(null)
  const [texto, setTexto] = useState('')
  const [elegido, setElegido] = useState<Equipo | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    window.api
      .equiposDelPanel('', 'EN BODEGA')
      .then(setEquipos)
      .catch((err) => setError(limpiarError(err)))
  }, [])

  const t = texto.trim().toUpperCase()
  const lista = (equipos ?? []).filter(
    (e) =>
      !t ||
      [e.codigo, e.serial, e.nombre, e.tipo, e.marca, e.modelo].some((x) =>
        (x ?? '').toUpperCase().includes(t)
      )
  )

  async function asignar(): Promise<void> {
    if (!elegido) return
    setEnviando(true)
    setError('')
    try {
      const n = await window.api.moverEquipo(
        elegido.id,
        'CAMBIO DE CUSTODIO',
        { cedula },
        'Entregado desde la bodega al registrar un ticket'
      )
      alAsignar(await window.api.equipoDelPanel(elegido.id))
      modal.confirm({
        title: `Equipo entregado a ${nombre} (movimiento N.º ${n})`,
        content: '¿Desea el acta de entrega-recepción para imprimirla y firmarla?',
        okText: 'Imprimir acta',
        cancelText: 'Ahora no',
        onOk: async () => {
          try {
            const ruta = await window.api.imprimirActa(n)
            if (ruta) avisoGuardado(message, 'Acta', ruta)
          } catch (err) {
            message.error(limpiarError(err))
          }
        }
      })
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal
      open
      title="Asignarle un equipo de la bodega"
      okText="Entregarle este equipo"
      cancelText="Cancelar"
      onOk={asignar}
      onCancel={alCerrar}
      okButtonProps={{ disabled: !elegido, loading: enviando }}
      width={760}
      maskClosable={false}
    >
      <Input.Search
        allowClear
        placeholder="Buscar por código, serie, nombre, tipo o marca"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        style={{ marginBottom: 12 }}
      />
      <Table<Equipo>
        rowKey="id"
        size="small"
        loading={equipos === null && !error}
        dataSource={lista}
        pagination={{ pageSize: 8, showSizeChanger: false }}
        rowSelection={{
          type: 'radio',
          selectedRowKeys: elegido ? [elegido.id] : [],
          onChange: (_, filas) => setElegido(filas[0] ?? null)
        }}
        onRow={(e) => ({ onClick: () => setElegido(e) })}
        locale={{ emptyText: 'No hay equipos en la bodega.' }}
        columns={[
          { title: 'Equipo', key: 'equipo', render: (_: unknown, e) => nombreDeEquipo(e) },
          { title: 'Tipo', dataIndex: 'tipo', width: 120, render: (x: string | null) => x || '-' },
          {
            title: 'Marca y modelo',
            key: 'marca',
            render: (_: unknown, e) => [e.marca, e.modelo].filter(Boolean).join(' ') || '-'
          },
          {
            title: 'Ubicación',
            key: 'ubicacion',
            render: (_: unknown, e) => ubicacionDeEquipo(e) ?? '-'
          },
          {
            title: 'Características',
            key: 'carac',
            render: (_: unknown, e) =>
              [e.procesador, e.memoria, e.almacenamiento].filter(Boolean).join(', ') || '-'
          }
        ]}
      />
      {error && <Alert type="error" showIcon title={error} />}
    </Modal>
  )
}

export default AsignarDeBodega
