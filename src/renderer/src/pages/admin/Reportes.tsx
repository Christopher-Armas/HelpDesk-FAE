import { useEffect, useState } from 'react'
import { Button, Alert, Tag, message } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import dayjs, { type Dayjs } from 'dayjs'
import OrdenConsulta from '../../components/OrdenConsulta'
import VistaPasos from './reportes/VistaPasos'
import VistaAnulados from './reportes/VistaAnulados'
import type { TicketConsulta } from '../../../../shared/tipos'
import { colorEstado, fechaHora, limpiarError, numeroTicket } from '../../utils/formato'
// Trimestre calendario: vive en utils/fechas.ts (compartido con su prueba)
import { rangoTrimestre } from '../../utils/fechas'
import { FileTextOutlined } from '@ant-design/icons'
import BotonOpcion from '../../components/BotonOpcion'
import SelectorReparto from '../../components/SelectorReparto'
import { filtrarReparto, TODOS, useRepartoVista } from '../../utils/repartoVista'

// Reportes: los tickets registrados en un rango de fechas, que se guardan en Excel o en PDF.
// Cada vista dice en
// palabras lo que lleva el archivo antes de exportarlo:
// - Por mes y por trimestre: desde el 2026-11-03 son el informe con cifras (InformePeriodo).
// - Reporte personalizado: VistaPasos (que estados, que periodo y descargar).
// - Tickets anulados: VistaAnulados (solo los ANULADOS con su motivo; solo consulta y exporta).
// Las ordenes de trabajo se imprimen en Consulta.

interface Props {
  vista?: 'personalizado' | 'anulados'
}

function Reportes({ vista = 'personalizado' }: Props): React.JSX.Element {
  const [aviso, contextoAviso] = message.useMessage()
  const [fechas, setFechas] = useState<[Dayjs, Dayjs]>(() => {
    const actual = dayjs()
    return [actual.startOf('month'), actual.endOf('month')]
  })
  const [seleccionado, setSeleccionado] = useState<number | null>(null)
  // Tickets del rango de fechas, con la clave del rango del que son (si no coincide, esta cargando)
  const [delRango, setDelRango] = useState<{ clave: string; tickets: TicketConsulta[] } | null>(
    null
  )
  const [error, setError] = useState('')
  // Lo que se esta guardando: el reporte en Excel o en PDF
  const [guardando, setGuardando] = useState<'excel' | 'pdf' | null>(null)

  const [desde, hasta] = fechas
  const titulo = vista === 'anulados' ? 'Tickets anulados' : 'Reporte personalizado'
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
  const delRangoTodos = cargando ? [] : (delRango?.tickets ?? [])
  // Por reparto (2026-11-30): "todos" junta todos los repartos; se puede elegir uno
  const reparto = useRepartoVista()
  const todos = filtrarReparto(delRangoTodos, reparto.valor)
  const ticketAbierto = todos.find((ticket) => ticket.id === seleccionado) ?? null

  // Excel o PDF de la lista elegida, con la linea que dice que lleva
  // El reparto va en la linea de filtros del Excel o PDF
  const conReparto = (linea: string): string =>
    reparto.valor && reparto.valor !== TODOS ? `Reparto ${reparto.valor} · ${linea}` : linea

  async function exportar(
    que: 'excel' | 'pdf',
    lista: TicketConsulta[],
    linea: string
  ): Promise<void> {
    setGuardando(que)
    try {
      const ruta =
        que === 'excel'
          ? await window.api.reporteExcel({ filtros: conReparto(linea), tickets: lista })
          : await window.api.reportePdf({ filtros: conReparto(linea), tickets: lista })
      // null: se cancelo la ventana de guardar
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

  // Columnas base; la lista de los reportes (columnasLista) agrega contexto y el detalle
  const columnas: ColumnsType<TicketConsulta> = [
    {
      title: 'N.º',
      dataIndex: 'id',
      width: 110,
      render: (_: number, t) => <b>{numeroTicket(t)}</b>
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

  // Desde el 2026-11-03 Reporte personalizado tambien muestra la lista completa con su detalle
  const anulados = vista === 'anulados'
  const columnasLista: ColumnsType<TicketConsulta> = [
    columnas[0],
    { ...columnas[1], width: anulados ? 140 : 170 },
    { title: 'Solicitante', dataIndex: 'solicitante', width: anulados ? 170 : 210, ellipsis: true },
    {
      title: 'Requerimiento',
      dataIndex: 'descripcion',
      // En anulados ocupa lo que sobra, para que la tabla quepa sin barra de desplazamiento
      ...(anulados ? {} : { width: 280 }),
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
      title: 'Categoría',
      dataIndex: 'categoria',
      width: anulados ? 120 : 140,
      ellipsis: true,
      render: (nombre: string | null) => nombre || '-'
    },
    {
      title: 'Técnico',
      dataIndex: 'tecnico',
      width: anulados ? 150 : 180,
      ellipsis: true,
      render: (nombre: string | null) => nombre || 'Sin asignar'
    },
    // En Tickets anulados el estado siempre es ANULADO: no se repite
    ...(vista === 'anulados' ? [] : [{ ...columnas[2], width: 145 }]),
    // Solo en Tickets anulados: por que se anulo
    ...(vista === 'anulados'
      ? [
          {
            title: 'Motivo de la anulación',
            dataIndex: 'motivoAnulacion',
            width: 180,
            ellipsis: true
          }
        ]
      : []),
    {
      title: 'Acciones',
      key: 'opciones',
      width: 100,
      align: 'center' as const,
      render: (_: unknown, ticket: TicketConsulta) => (
        <BotonOpcion
          tipo="ver"
          titulo="Ver la orden de trabajo"
          icono={<FileTextOutlined />}
          onClick={() => setSeleccionado(ticket.id)}
        />
      )
    }
  ]

  const props = {
    titulo,
    fechas,
    setFechas,
    periodos,
    todos,
    cargando,
    columnas: columnasLista,
    guardando,
    exportar
  }

  return (
    <>
      {contextoAviso}
      {ticketAbierto && (
        <OrdenConsulta
          ticket={ticketAbierto}
          alCerrar={() => setSeleccionado(null)}
          textoVolver={vista === 'anulados' ? 'Volver a los anulados' : 'Volver al reporte'}
        />
      )}
      {/* Las vistas guardan sus filtros: se esconden mientras se ve el detalle, no se desmontan */}
      <div style={{ display: ticketAbierto ? 'none' : undefined }}>
        {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
        <SelectorReparto
          valor={reparto.valor}
          cambiar={reparto.cambiar}
          siglas={delRangoTodos.map((t) => t.sigla)}
        />
        {vista === 'anulados' ? <VistaAnulados {...props} /> : <VistaPasos {...props} />}
      </div>
    </>
  )
}

export default Reportes
