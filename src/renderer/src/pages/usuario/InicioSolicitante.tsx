import { useCallback, useEffect, useState } from 'react'
import { App, Button, Table, Tag } from 'antd'
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  DesktopOutlined,
  FilePdfOutlined,
  HourglassOutlined,
  ToolOutlined
} from '@ant-design/icons'
import type { Equipo, OrdenSolicitante, ResumenSolicitante } from '../../../../shared/tipos'
import { ubicacionDeEquipo } from '../../../../shared/inventario'
import { limpiarError, numeroTicket, soloFecha } from '../../utils/formato'
import {
  EstadoCifras,
  GrupoTarjetas,
  PortadaInicio,
  type TarjetaInicio
} from '../../components/TarjetasInicio'

// Inicio del portal de solicitantes (2026-12-02): la misma portada que el de TICs, sus ordenes por
// estado (la tarjeta filtra la lista), los tickets que la persona creo y sus equipos asignados.

type Props = { nombre: string; equipos: Equipo[]; alNuevaOrden: () => void }

const COLOR_ESTADO: Record<number, string> = {
  1: 'gold',
  2: 'blue',
  3: 'orange',
  5: 'green',
  6: 'default',
  7: 'red'
}

export default function InicioSolicitante({
  nombre,
  equipos,
  alNuevaOrden
}: Props): React.JSX.Element {
  const { message } = App.useApp()
  const [resumen, setResumen] = useState<ResumenSolicitante | null>(null)
  const [error, setError] = useState('')
  // Estado elegido en las tarjetas; null = todas
  const [filtro, setFiltro] = useState<number | null>(null)
  const [imprimiendo, setImprimiendo] = useState<number | null>(null)

  const cargar = useCallback(async (): Promise<void> => {
    try {
      setResumen(await window.api.resumenSolicitante())
      setError('')
    } catch (err) {
      setError(limpiarError(err))
    }
  }, [])
  useEffect(() => {
    void Promise.resolve().then(cargar)
  }, [cargar])

  async function guardarPdf(orden: OrdenSolicitante): Promise<void> {
    setImprimiendo(orden.id)
    try {
      const ruta = await window.api.imprimirSolicitud(orden.id)
      if (ruta)
        message.success({
          content: (
            <>
              Orden guardada en PDF.{' '}
              <Button
                type="link"
                size="small"
                onClick={() => void window.api.abrirOrdenSolicitante(ruta)}
              >
                Abrir
              </Button>
            </>
          ),
          duration: 10
        })
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setImprimiendo(null)
    }
  }

  const filtrar = (estado: number) => (): void => setFiltro((f) => (f === estado ? null : estado))
  const ordenes: TarjetaInicio[] = resumen
    ? [
        {
          clave: 'esperando',
          icono: HourglassOutlined,
          cifra: resumen.esperando,
          nombre: 'Esperando atención',
          detalle: filtro === 1 ? 'Mostrando abajo' : undefined,
          ir: filtrar(1)
        },
        {
          clave: 'atendiendo',
          icono: ToolOutlined,
          cifra: resumen.atendiendo,
          nombre: 'Siendo atendidas',
          detalle: filtro === 2 ? 'Mostrando abajo' : undefined,
          ir: filtrar(2)
        },
        {
          clave: 'espera',
          icono: ClockCircleOutlined,
          cifra: resumen.enEspera,
          nombre: 'En espera de repuesto',
          detalle: filtro === 3 ? 'Mostrando abajo' : undefined,
          ir: filtrar(3)
        },
        {
          clave: 'solucionadas',
          icono: CheckCircleOutlined,
          cifra: resumen.solucionadasAnio,
          nombre: 'Solucionadas',
          detalle: filtro === 5 ? 'Mostrando abajo' : 'Este año',
          ir: filtrar(5)
        }
      ]
    : []
  const lista = (resumen?.ordenes ?? []).filter((o) => filtro === null || o.estadoId === filtro)

  return (
    <div className="inicio">
      <PortadaInicio
        nombre={nombre}
        rol="Usuario solicitante"
        textoNuevo="Generar orden de trabajo"
        alNuevo={alNuevaOrden}
        alActualizar={() => void cargar()}
      />
      <EstadoCifras cargado={resumen !== null} error={error} />
      {resumen && <GrupoTarjetas titulo="Mis órdenes de trabajo" tarjetas={ordenes} />}

      {resumen && (
        <section className="inicio-seccion" aria-label="Tickets creados por usted">
          <h2 className="inicio-seccion-titulo">
            Tickets creados por usted
            {filtro !== null && (
              <Button type="link" size="small" onClick={() => setFiltro(null)}>
                Ver todos
              </Button>
            )}
          </h2>
          <Table<OrdenSolicitante>
            rowKey="id"
            size="small"
            dataSource={lista}
            pagination={lista.length > 10 ? { pageSize: 10, showSizeChanger: false } : false}
            locale={{ emptyText: 'Todavía no ha creado tickets.' }}
            columns={[
              { title: 'N.º', width: 110, render: (_, o) => numeroTicket(o) },
              { title: 'Fecha', width: 110, render: (_, o) => soloFecha(o.creadoEn) },
              {
                title: 'Estado',
                width: 260,
                // Siendo atendido: con el tecnico, como en Atencion (2026-12-03)
                render: (_, o) => (
                  <Tag color={COLOR_ESTADO[o.estadoId]}>
                    {o.estado}
                    {o.estadoId === 2 && o.tecnico && ` POR ${o.tecnico.toUpperCase()}`}
                  </Tag>
                )
              },
              { title: 'Equipo', width: 140, render: (_, o) => o.equipoCodigo ?? '-' },
              { title: 'Falla reportada', dataIndex: 'descripcion', ellipsis: true },
              {
                title: '',
                width: 70,
                render: (_, o) => (
                  <Button
                    type="text"
                    icon={<FilePdfOutlined />}
                    aria-label={`Guardar la orden ${numeroTicket(o)} en PDF`}
                    title="Guardar en PDF"
                    loading={imprimiendo === o.id}
                    disabled={imprimiendo !== null}
                    onClick={() => void guardarPdf(o)}
                  />
                )
              }
            ]}
          />
        </section>
      )}

      <section className="inicio-seccion" aria-label="Mis equipos">
        <h2 className="inicio-seccion-titulo">
          <DesktopOutlined /> Mis equipos ({equipos.length})
        </h2>
        <Table<Equipo>
          rowKey="id"
          size="small"
          dataSource={equipos}
          pagination={false}
          locale={{
            emptyText:
              'No tiene equipos a su nombre. Si usa uno, elija "Registrar equipo nuevo" o "Asignar equipo existente" al generar la orden.'
          }}
          columns={[
            { title: 'Código', width: 140, render: (_, e) => e.codigoTic ?? e.codigo ?? '-' },
            { title: 'Tipo', width: 130, render: (_, e) => e.tipo ?? '-' },
            {
              title: 'Marca y modelo',
              render: (_, e) => [e.marca, e.modelo].filter(Boolean).join(' ') || '-'
            },
            { title: 'Ubicación', ellipsis: true, render: (_, e) => ubicacionDeEquipo(e) ?? '-' }
          ]}
        />
      </section>
    </div>
  )
}
