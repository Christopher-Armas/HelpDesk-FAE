import { useEffect, useState } from 'react'
import { Alert, Card, DatePicker, Input, Select, Table, Tag, Typography } from 'antd'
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
// Desde la 066 (especificacion UX, 2026-11-30): cada fila dice el nombre real, el rol, la
// credencial con la que se entro (usuario o cedula), la PC y su IP; se filtra por rol. Las filas de
// antes de la 066 dicen "No registrado".

const ROL: Record<EntradaActividad['rol'], { texto: string; color: string }> = {
  admin: { texto: 'Administrador', color: 'purple' },
  tecnico: { texto: 'Técnico', color: 'blue' },
  usuario: { texto: 'Solicitante', color: 'default' }
}

function RegistroActividad(): React.JSX.Element {
  const [rango, setRango] = useState<[Dayjs, Dayjs]>([dayjs().subtract(7, 'day'), dayjs()])
  const [texto, setTexto] = useState('')
  const [rol, setRol] = useState('todos')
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
        .listarActividad(desde, hasta, texto.trim(), rol)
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
  }, [desde, hasta, texto, rol, vuelta])

  const columnas: ColumnsType<EntradaActividad> = [
    {
      title: 'Fecha y hora',
      dataIndex: 'fecha',
      width: 150,
      render: (f: string) => dayjs(f).format('DD/MM/YYYY HH:mm')
    },
    {
      // Linea 1: el nombre real. Linea 2: el rol y la credencial con la que entro
      title: 'Quién',
      key: 'quien',
      width: 300,
      render: (_: unknown, f) => (
        <div style={{ lineHeight: 1.35 }}>
          <div style={{ fontWeight: 600 }}>{f.nombre || f.usuario}</div>
          <div>
            <Tag color={ROL[f.rol].color} style={{ marginRight: 6 }}>
              {ROL[f.rol].texto}
            </Tag>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {f.rol === 'admin' ? 'Usuario' : 'C.I.'} {f.cedula || 'No registrado'}
            </Typography.Text>
          </div>
        </div>
      )
    },
    {
      title: 'Acción realizada',
      key: 'accion',
      render: (_: unknown, f) => (
        <span style={f.accion.startsWith('Clave equivocada') ? { color: 'var(--ant-color-error-text)' } : undefined}>
          {f.accion}
          {f.detalle && <Typography.Text type="secondary">{` · ${f.detalle}`}</Typography.Text>}
        </span>
      )
    },
    {
      title: 'Origen',
      key: 'pc',
      width: 190,
      render: (_: unknown, f) => (
        <div style={{ lineHeight: 1.35 }}>
          <div>{f.pc ?? '-'}</div>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            IP {f.ip || 'No registrado'}
          </Typography.Text>
        </div>
      )
    }
  ]

  return (
    <Card
      title={
        <TituloWidget
          icono={<SafetyCertificateOutlined />}
          ayuda="Muestra quién ingresó, los intentos con clave incorrecta, las salidas y las acciones realizadas desde cada PC. Lo más reciente aparece primero. Se conserva durante 12 meses y no se puede borrar desde el programa."
        >
          Registro de actividad
        </TituloWidget>
      }
    >
      <div className="acciones-fijas" style={{ justifyContent: 'flex-start', flexWrap: 'wrap' }}>
        <DatePicker.RangePicker
          value={rango}
          format="DD/MM/YYYY"
          allowClear={false}
          onChange={(v) => v?.[0] && v[1] && setRango([v[0], v[1]])}
        />

        <Select
          aria-label="Rol"
          value={rol}
          onChange={setRol}
          style={{ width: 200 }}
          options={[
            { value: 'todos', label: 'Rol: Todos' },
            { value: 'admin', label: 'Rol: Administradores' },
            { value: 'tecnico', label: 'Rol: Técnicos' },
            { value: 'fallidos', label: 'Claves equivocadas' }
          ]}
        />

        <Input.Search
          placeholder="Buscar persona, cédula, PC, IP, acción o ticket"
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
