import BotonConAyuda from '../../../components/BotonConAyuda'
import { useEffect, useState } from 'react'
import { Alert, App as AntApp, Card, Select, Space, Table, Tag, Typography } from 'antd'
import { FilePdfOutlined, NumberOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import type { ControlNumeracion as Control } from '../../../../../shared/tipos'
import { numeroDelTicket } from '../../../../../shared/nombres'
import { fechaHora, limpiarError } from '../../../utils/formato'
import TituloWidget from '../../../components/TituloWidget'

// Control de numeracion (2026-11-30, para auditorias): por reparto y ano, el ultimo N.o dado,
// cuantos son tickets registrados y cuantos quedaron reservados sin usar (se pulso "Generar ticket"
// y no se registro), con la PC y la hora de cada uno. "Sin explicacion" tiene que ser 0.

type Fila = Control['repartos'][number]
type SinUsar = Control['sinUsar'][number]

// Ultimo ticket emitido con su formato (ESMA-001); "-" si el reparto todavia no tiene
const ultimoEmitido = (sigla: string, ultimo: number): string =>
  ultimo > 0 ? `${sigla}-${String(ultimo).padStart(3, '0')}` : '-'

function ControlNumeracion(): React.JSX.Element {
  const { message } = AntApp.useApp()
  const [anio, setAnio] = useState(() => dayjs().year())
  const [datos, setDatos] = useState<Control | null>(null)
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    let vigente = true
    const cargar = (): void => {
      window.api
        .controlNumeracion(anio)
        .then((d) => {
          if (!vigente) return
          setDatos(d)
          setError('')
        })
        .catch((err) => vigente && setError(`No se pudo cargar: ${limpiarError(err)}`))
    }
    cargar()
    const dejarDeEscuchar = window.api.alCambiarTickets(cargar)
    return () => {
      vigente = false
      dejarDeEscuchar()
    }
  }, [anio])

  const repartos = datos?.anio === anio ? datos.repartos : []
  const sinUsar = datos?.anio === anio ? datos.sinUsar : []
  const faltantes = repartos.reduce((s, r) => s + r.sinExplicacion, 0)

  async function descargar(): Promise<void> {
    setGuardando(true)
    try {
      const ruta = await window.api.informePdf({
        titulo: 'Auditoría de secuencia de tickets',
        periodo: `Año ${anio}`,
        cifras: [
          { titulo: 'Repartos con tickets', valor: String(repartos.length) },
          {
            titulo: 'Folios abiertos sin guardar',
            valor: String(sinUsar.length),
            ayuda: 'Se pulsó Generar ticket y no se registró'
          },
          { titulo: 'Saltos en la secuencia', valor: String(faltantes), ayuda: 'Debe ser 0' }
        ],
        tablas: [
          {
            titulo: 'Secuencia por reparto',
            columnas: [
              'Reparto',
              'Último ticket emitido',
              'Tickets guardados',
              'Folios sin guardar',
              'Saltos en la secuencia'
            ],
            filas: repartos.map((r) => [
              r.sigla,
              ultimoEmitido(r.sigla, r.ultimo),
              String(r.registrados),
              String(r.sinUsar),
              String(r.sinExplicacion)
            ])
          },
          {
            titulo: 'Tickets iniciados que no se guardaron',
            columnas: ['N.º', 'Reservado el', 'PC'],
            filas: sinUsar.map((x) => [numeroDelTicket(x), fechaHora(x.reservadoEn), x.pc])
          }
        ]
      })
      if (ruta) message.success('Auditoría guardada')
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Card
      title={
        <TituloWidget
          icono={<NumberOutlined />}
          ayuda="Cada reparto numera sus tickets desde 001 cada año. Aquí se ve si cada número dado es un ticket registrado o quedó reservado sin usar (se pulsó Generar ticket y no se registró). Un número reservado hoy puede estar registrándose en otra PC."
        >
          Auditoría de secuencia de tickets
        </TituloWidget>
      }
      extra={
        <Space wrap>
          <Select
            value={anio}
            onChange={setAnio}
            style={{ width: 110 }}
            aria-label="Año"
            options={Array.from({ length: Math.max(1, dayjs().year() - 2025) }, (_, i) => {
              const a = dayjs().year() - i
              return { value: a, label: a }
            })}
          />

          <BotonConAyuda
            ayuda={
              'Guarda un PDF con la numeración de tickets del año elegido, incluidos los números reservados que no se registraron.'
            }
            type="primary"
            icon={<FilePdfOutlined />}
            loading={guardando}
            disabled={datos === null || repartos.length === 0}
            onClick={descargar}
          >
            Exportar PDF
          </BotonConAyuda>
        </Space>
      }
    >
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 12 }} />}
      {/* Sin aviso cuando la secuencia esta completa (especificacion UX): solo si hay saltos */}
      {datos?.anio === anio && faltantes > 0 && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 12 }}
          title={`Hay ${faltantes} salto(s) en la secuencia: números dados que no son un ticket ni un folio abierto. Avise a TICs.`}
        />
      )}
      <Table<Fila>
        rowKey="sigla"
        size="middle"
        loading={datos === null && !error}
        dataSource={repartos}
        pagination={false}
        columns={[
          { title: 'Reparto', dataIndex: 'sigla' },
          {
            title: 'Último ticket emitido',
            key: 'ultimo',
            align: 'center',
            render: (_: unknown, r) => ultimoEmitido(r.sigla, r.ultimo)
          },
          { title: 'Tickets guardados', dataIndex: 'registrados', align: 'center' },
          { title: 'Folios abiertos sin guardar', dataIndex: 'sinUsar', align: 'center' },
          {
            title: 'Saltos en la secuencia',
            dataIndex: 'sinExplicacion',
            align: 'center',
            render: (n: number) => (n > 0 ? <Tag color="red">{n}</Tag> : n)
          }
        ]}
        locale={{ emptyText: 'No hay tickets en ese año.' }}
      />
      <Typography.Title level={5} style={{ marginTop: 24 }}>
        Tickets iniciados que no se guardaron ({sinUsar.length})
      </Typography.Title>
      <Table<SinUsar>
        rowKey={(x) => `${x.sigla}-${x.numero}`}
        size="small"
        dataSource={sinUsar}
        pagination={{ pageSize: 20, hideOnSinglePage: true }}
        columns={[
          { title: 'N.º', key: 'numero', render: (_: unknown, x) => <b>{numeroDelTicket(x)}</b> },
          { title: 'Reservado el', dataIndex: 'reservadoEn', render: (f: string) => fechaHora(f) },
          { title: 'PC', dataIndex: 'pc' }
        ]}
        locale={{ emptyText: 'Ninguno: todos los números dados se registraron.' }}
      />
    </Card>
  )
}

export default ControlNumeracion
