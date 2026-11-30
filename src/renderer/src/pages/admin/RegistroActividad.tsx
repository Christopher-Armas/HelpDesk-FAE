import { useEffect, useState } from 'react'
import { Alert, Card, DatePicker, Input, Space, Table, Tag, Typography } from 'antd'
import { SafetyCertificateOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import dayjs, { type Dayjs } from 'dayjs'
import TituloWidget from '../../components/TituloWidget'
import BotonRecargar from '../../components/BotonRecargar'
import { limpiarError } from '../../utils/formato'
import type { EntradaActividad } from '../../../../shared/tipos'

// Registro de actividad (058, solo el administrador maestro): quien entro, quien fallo la clave,
// quien salio y que hizo cada uno (registrar, atender, anular, cuentas, reportes...), con la PC y
// la hora. Lo mas nuevo arriba: la primera fila es lo ultimo que paso. Se guarda 12 meses.

const ROL: Record<EntradaActividad['rol'], { texto: string; color: string }> = {
  admin: { texto: 'Administrador', color: 'purple' },
  tecnico: { texto: 'Técnico', color: 'blue' },
  usuario: { texto: 'Solicitante', color: 'default' }
}

function RegistroActividad(): React.JSX.Element {
  const [rango, setRango] = useState<[Dayjs, Dayjs]>([dayjs().subtract(7, 'day'), dayjs()])
  const [texto, setTexto] = useState('')
  const [filas, setFilas] = useState<EntradaActividad[] | null>(null)
  const [error, setError] = useState('')

  const [vuelta, setVuelta] = useState(0)

  // Guia de botones (2026-11-30): sin boton "Filtrar". Se busca solo al cambiar las fechas o 300 ms
  // despues de dejar de escribir; el boton de actualizar (vuelta) trae lo nuevo. Si llega una
  // respuesta vieja despues de una nueva, se descarta (vigente).
  const desde = rango[0].format('YYYY-MM-DD')
  const hasta = rango[1].format('YYYY-MM-DD')
  useEffect(() => {
    let vigente = true
    const espera = setTimeout(() => {
      window.api
        .listarActividad(desde, hasta, texto.trim())
        .then((f) => {
          if (!vigente) return
          setError('')
          setFilas(f)
        })
        .catch((err) => {
          if (!vigente) return
          setFilas([])
          setError(limpiarError(err))
        })
    }, 300)
    return () => {
      vigente = false
      clearTimeout(espera)
    }
  }, [desde, hasta, texto, vuelta])

  const columnas: ColumnsType<EntradaActividad> = [
    {
      title: 'Fecha y hora',
      dataIndex: 'fecha',
      width: 150,
      render: (f: string) => dayjs(f).format('DD/MM/YYYY HH:mm')
    },
    {
      title: 'Quién',
      key: 'quien',
      width: 260,
      render: (_: unknown, f) => (
        <Space size={6} wrap>
          <Tag color={ROL[f.rol].color}>{ROL[f.rol].texto}</Tag>
          <span>{f.usuario}</span>
        </Space>
      )
    },
    {
      title: 'Acción realizada',
      key: 'accion',
      render: (_: unknown, f) => (
        <span style={f.accion.startsWith('Clave equivocada') ? { color: '#cf1322' } : undefined}>
          {f.accion}
          {f.detalle && <Typography.Text type="secondary">{` · ${f.detalle}`}</Typography.Text>}
        </span>
      )
    },
    { title: 'PC', dataIndex: 'pc', width: 170, render: (pc: string | null) => pc ?? '-' }
  ]

  return (
    <Card
      title={
        <TituloWidget icono={<SafetyCertificateOutlined />}>Registro de actividad</TituloWidget>
      }
    >
      <div className="acciones-fijas" style={{ justifyContent: 'flex-start', flexWrap: 'wrap' }}>
        <DatePicker.RangePicker
          value={rango}
          format="DD/MM/YYYY"
          allowClear={false}
          onChange={(v) => v?.[0] && v[1] && setRango([v[0], v[1]])}
        />
        <Input.Search
          placeholder="Buscar persona, PC, acción o ticket"
          allowClear
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          style={{ width: 300 }}
        />
        <BotonRecargar
          cargando={filas === null}
          onClick={() => {
            setFilas(null)
            setVuelta((v) => v + 1)
          }}
        />
      </div>
      <Typography.Paragraph type="secondary">
        Quién entró, quién se equivocó de clave, quién salió y qué hizo cada uno, desde qué PC. Lo
        más reciente arriba. Se guarda 12 meses y nadie lo puede borrar desde el programa.
      </Typography.Paragraph>
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 12 }} />}
      <Table<EntradaActividad>
        rowKey={(f) => `${f.fecha}-${f.usuario}-${f.accion}-${f.detalle ?? ''}`}
        size="small"
        loading={filas === null}
        dataSource={filas ?? []}
        columns={columnas}
        pagination={{ pageSize: 50, showSizeChanger: false }}
        locale={{ emptyText: 'No hay actividad en esas fechas' }}
      />
    </Card>
  )
}

export default RegistroActividad
