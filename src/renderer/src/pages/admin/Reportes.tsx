import { useEffect, useState } from 'react'
import { Alert, Button, Tag, message } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import dayjs, { type Dayjs } from 'dayjs'
import OrdenConsulta from '../../components/OrdenConsulta'
import VistaEstados from './reportes/VistaEstados'
import VistaPasos from './reportes/VistaPasos'
import VistaAnulados from './reportes/VistaAnulados'
import type { TicketConsulta } from '../../../../shared/tipos'
import { colorEstado, fechaHora, limpiarError, numeroTicket } from '../../utils/formato'
// Trimestre calendario: vive en utils/fechas.ts (compartido con su prueba)
import { rangoTrimestre } from '../../utils/fechas'

// Reportes: los tickets registrados en un rango de fechas, que se guardan en Excel o en PDF.
// Desde el 2026-11-02 (elegido por Christopher entre varios prototipos) cada vista dice en
// palabras lo que lleva el archivo antes de exportarlo:
// - Por mes y por trimestre (dentro de Reportes personalizados desde la 029): VistaEstados.
// - Reportes personalizados: VistaPasos (qué estados, qué periodo y descargar).
// - Tickets anulados: VistaAnulados (solo los ANULADOS con su motivo; solo consulta y exporta).
// Las órdenes de trabajo se imprimen en Consulta (pedido de Rosa).

interface Props {
  vista?: 'personalizado' | 'mensual' | 'trimestral' | 'anulados'
}

function Reportes({ vista = 'personalizado' }: Props): React.JSX.Element {
  const [aviso, contextoAviso] = message.useMessage()
  const [fechas, setFechas] = useState<[Dayjs, Dayjs]>(() => {
    const actual = dayjs()
    return vista === 'trimestral'
      ? rangoTrimestre(actual)
      : [actual.startOf('month'), actual.endOf('month')]
  })
  const [seleccionado, setSeleccionado] = useState<number | null>(null)
  // Tickets del rango de fechas, con la clave del rango del que son (si no coincide, está cargando)
  const [delRango, setDelRango] = useState<{ clave: string; tickets: TicketConsulta[] } | null>(
    null
  )
  const [error, setError] = useState('')
  // Lo que se está guardando: el reporte en Excel o en PDF
  const [guardando, setGuardando] = useState<'excel' | 'pdf' | null>(null)

  const [desde, hasta] = fechas
  const [inicioTrimestre, finTrimestre] = rangoTrimestre(desde)
  const esTrimestre = desde.isSame(inicioTrimestre, 'day') && hasta.isSame(finTrimestre, 'day')
  const esMes =
    desde.isSame(desde.startOf('month'), 'day') && hasta.isSame(desde.endOf('month'), 'day')
  const titulo =
    vista === 'trimestral'
      ? esTrimestre
        ? 'Reporte trimestral'
        : 'Reporte por periodo'
      : vista === 'mensual'
        ? esMes
          ? 'Reporte del mes'
          : 'Reporte del periodo'
        : vista === 'anulados'
          ? 'Tickets anulados'
          : 'Reportes personalizados'
  const hoy = dayjs()
  const periodos: { label: string; value: [Dayjs, Dayjs] }[] = [
    { label: 'Este mes', value: [hoy.startOf('month'), hoy.endOf('month')] },
    {
      label: 'Mes anterior',
      value: [hoy.subtract(1, 'month').startOf('month'), hoy.subtract(1, 'month').endOf('month')]
    },
    { label: 'Este trimestre', value: rangoTrimestre(hoy) },
    { label: 'Trimestre anterior', value: rangoTrimestre(hoy.subtract(3, 'month')) },
    // Solo en Reportes personalizados y Tickets anulados: todo lo registrado, sin importar la fecha
    { label: 'Todas las fechas', value: [dayjs('2020-01-01'), hoy.endOf('day')] }
  ]

  // Trae los tickets del rango. Se repite cuando cualquier PC registra o cambia un ticket.
  const desdeIso = desde.startOf('day').toISOString()
  const hastaIso = hasta.add(1, 'day').startOf('day').toISOString()
  const clave = `${desdeIso}/${hastaIso}`
  useEffect(() => {
    let vigente = true
    const clave = `${desdeIso}/${hastaIso}`
    const cargar = (): void => {
      window.api
        .ticketsReporte(desdeIso, hastaIso)
        .then((tickets) => {
          if (!vigente) return
          setDelRango({ clave, tickets })
          setError('')
        })
        .catch((err) => {
          if (!vigente) return
          setDelRango({ clave, tickets: [] })
          setError(`No se pudieron cargar los tickets: ${limpiarError(err)}`)
        })
    }
    cargar()
    const dejarDeEscuchar = window.api.alCambiarTickets(cargar)
    return () => {
      vigente = false
      dejarDeEscuchar()
    }
  }, [desdeIso, hastaIso])

  const cargando = delRango?.clave !== clave
  const todos = cargando ? [] : (delRango?.tickets ?? [])
  const ticketAbierto = todos.find((ticket) => ticket.id === seleccionado) ?? null

  // Excel o PDF de la lista elegida, con la línea que dice qué lleva
  async function exportar(
    que: 'excel' | 'pdf',
    lista: TicketConsulta[],
    linea: string
  ): Promise<void> {
    setGuardando(que)
    try {
      const ruta =
        que === 'excel'
          ? await window.api.reporteExcel({ filtros: linea, tickets: lista })
          : await window.api.reportePdf({ filtros: linea, tickets: lista })
      // null: se canceló la ventana de guardar
      if (!ruta) return
      aviso.success({
        content: (
          <>
            Reporte guardado.{' '}
            <Button type="link" size="small" onClick={() => window.api.abrirArchivo(ruta)}>
              Abrir
            </Button>
          </>
        ),
        duration: 8
      })
    } catch (err) {
      aviso.error(`No se pudo guardar el reporte: ${limpiarError(err)}`)
    } finally {
      setGuardando(null)
    }
  }

  // Reportes personalizados conserva su tabla corta; las incidencias muestran contexto y detalle
  const columnas: ColumnsType<TicketConsulta> = [
    {
      title: 'N.º',
      dataIndex: 'id',
      width: 80,
      render: (id: number) => <b>{numeroTicket(id)}</b>
    },
    {
      title: 'Fecha de registro',
      dataIndex: 'creadoEn',
      width: 170,
      render: (f: string) => fechaHora(f)
    },
    {
      title: 'Estado',
      dataIndex: 'estado',
      render: (estado: string) => <Tag color={colorEstado(estado)}>{estado}</Tag>
    }
  ]

  const columnasIncidencias: ColumnsType<TicketConsulta> = [
    columnas[0],
    columnas[1],
    { title: 'Solicitante', dataIndex: 'solicitante', width: 220, ellipsis: true },
    {
      title: 'Requerimiento',
      dataIndex: 'descripcion',
      width: 280,
      render: (texto: string) => (
        <span
          style={{
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden'
          }}
          title={texto}
        >
          {texto}
        </span>
      )
    },
    {
      title: 'Técnico',
      dataIndex: 'tecnico',
      width: 180,
      ellipsis: true,
      render: (nombre: string | null) => nombre || 'Sin asignar'
    },
    { ...columnas[2], width: 145 },
    // Solo en Tickets anulados: por qué se anuló
    ...(vista === 'anulados'
      ? [
          {
            title: 'Motivo de la anulación',
            dataIndex: 'motivoAnulacion',
            width: 240,
            ellipsis: true
          }
        ]
      : []),
    {
      title: 'Detalle',
      key: 'detalle',
      width: 110,
      render: (_: unknown, ticket: TicketConsulta) => (
        <Button type="link" onClick={() => setSeleccionado(ticket.id)}>
          Ver detalle
        </Button>
      )
    }
  ]

  const vistaIncidencias = vista !== 'personalizado'
  const props = {
    titulo,
    fechas,
    setFechas,
    periodos,
    todos,
    cargando,
    columnas: vistaIncidencias ? columnasIncidencias : columnas,
    guardando,
    exportar
  }

  return (
    <>
      {contextoAviso}
      {vistaIncidencias && ticketAbierto && (
        <OrdenConsulta
          ticket={ticketAbierto}
          alCerrar={() => setSeleccionado(null)}
          textoVolver={vista === 'anulados' ? 'Volver a los anulados' : 'Volver a las incidencias'}
        />
      )}
      {/* Las vistas guardan sus filtros: se esconden mientras se ve el detalle, no se desmontan */}
      <div style={{ display: vistaIncidencias && ticketAbierto ? 'none' : undefined }}>
        {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
        {vista === 'anulados' ? (
          <VistaAnulados {...props} />
        ) : vistaIncidencias ? (
          <VistaEstados {...props} unidad={vista === 'trimestral' ? 'trimestre' : 'mes'} />
        ) : (
          <VistaPasos {...props} />
        )}
      </div>
    </>
  )
}

export default Reportes
