import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  App,
  Button,
  Card,
  Input,
  Modal,
  Segmented,
  Space,
  Table,
  Tag,
  Typography
} from 'antd'
import { PlusOutlined, SwapOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import dayjs from 'dayjs'
import { diasDelPase, type Pase } from '../../../../shared/pases'
import type { ItemEscalafon } from '../../../../shared/tipos'
import BotonConAyuda from '../../components/BotonConAyuda'
import TituloWidget from '../../components/TituloWidget'
import { avisoGuardado } from '../../utils/avisoGuardado'
import { fechaHora, limpiarError } from '../../utils/formato'
import { useSesion } from '../../utils/sesion'
import { EntregarEquipos, NuevoPase } from './FormulariosPase'

const COLORES: Record<Pase['estado'], string> = {
  'EN TRÁMITE': 'gold',
  COMPLETADO: 'green',
  ANULADO: 'default'
}

// Pases (075, pedido de Christopher): quien sale a otro reparto. El tramite demora, pero sus equipos
// se entregan antes. Se completa solo cuando el escalafon trae a la persona en su destino.
function Pases(): React.JSX.Element {
  const { message, modal } = App.useApp()
  const esAdmin = useSesion()?.rol === 'admin'
  const [pases, setPases] = useState<Pase[] | null>(null)
  const [repartos, setRepartos] = useState<ItemEscalafon[]>([])
  const [vista, setVista] = useState<'pendientes' | 'todos'>('pendientes')
  const [texto, setTexto] = useState('')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [nuevo, setNuevo] = useState(false)
  const [entregando, setEntregando] = useState<Pase | null>(null)
  const [actas, setActas] = useState<number[]>([])
  const [anulando, setAnulando] = useState<Pase | null>(null)
  const [motivo, setMotivo] = useState('')
  const [guardando, setGuardando] = useState(false)

  const traer = useCallback(
    (): Promise<void> =>
      Promise.all([window.api.listarPases(), window.api.listarRepartos()])
        .then(([p, r]) => {
          setPases(p)
          setRepartos(r)
          setError('')
        })
        .catch((err) => setError(limpiarError(err)))
        .finally(() => setCargando(false)),
    []
  )
  useEffect(() => {
    void traer()
  }, [traer])
  const recargar = (): void => {
    setCargando(true)
    void traer()
  }

  function guardado(aviso: string, movimientos: number[]): void {
    setNuevo(false)
    setEntregando(null)
    message.success(aviso)
    setActas(movimientos)
    recargar()
  }

  async function imprimir(n: number): Promise<void> {
    try {
      const ruta = await window.api.imprimirActa(n)
      if (ruta) avisoGuardado(message, 'Acta', ruta)
    } catch (err) {
      message.error(limpiarError(err))
    }
  }

  function completar(p: Pase): void {
    modal.confirm({
      title: `¿Completar el pase de ${p.persona}?`,
      content: `Pasa ya a ${p.destino} y se vacían su directoría y su sección. ${
        p.pendientes.length ? `Equipos por entregar: ${p.pendientes.length}. ` : ''
      }Si después se carga un escalafón que todavía trae a esta persona en ${p.origen}, volverá a ese reparto.`,
      okText: 'Completar pase',
      cancelText: 'Volver',
      onOk: async () => {
        try {
          await window.api.completarPase(p.cedula, p.id)
          message.success('Pase completado.')
        } catch (err) {
          message.error(limpiarError(err))
        }
        recargar()
      }
    })
  }

  async function anular(): Promise<void> {
    if (!anulando || !motivo.trim()) return
    setGuardando(true)
    try {
      await window.api.anularPase(anulando.cedula, anulando.id, motivo)
      message.success('Pase anulado.')
      setAnulando(null)
      recargar()
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setGuardando(false)
    }
  }

  const buscado = texto.trim().toUpperCase()
  const filas = (pases ?? []).filter(
    (p) =>
      (vista === 'todos' || p.estado === 'EN TRÁMITE' || p.pendientes.length > 0) &&
      (!buscado || p.cedula.includes(buscado) || p.persona.toUpperCase().includes(buscado))
  )

  const columnas: ColumnsType<Pase> = [
    {
      title: 'Persona',
      key: 'persona',
      render: (_, p) => (
        <>
          <b>{p.persona}</b>
          <div>{p.cedula}</div>
          {p.estado === 'EN TRÁMITE' && !p.vigente && (
            <Tag color="orange">Ya no consta en el escalafón</Tag>
          )}
        </>
      )
    },
    {
      title: 'Pase',
      key: 'pase',
      render: (_, p) => (
        <>
          De {p.origen} a <b>{p.destino}</b>
          <div>
            {dayjs(p.fecha).format('DD/MM/YYYY')}
            {p.documento ? ` · ${p.documento}` : ''}
          </div>
        </>
      )
    },
    {
      title: 'Estado',
      key: 'estado',
      width: 150,
      render: (_, p) => {
        const dias = diasDelPase(p.fecha)
        return (
          <>
            <Tag color={COLORES[p.estado]}>{p.estado}</Tag>
            <div>
              {p.estado !== 'EN TRÁMITE'
                ? p.cerradoEn && fechaHora(p.cerradoEn)
                : dias > 0 && `${dias} ${dias === 1 ? 'día' : 'días'}`}
            </div>
          </>
        )
      }
    },
    {
      title: 'Equipos por entregar',
      key: 'equipos',
      width: 160,
      render: (_, p) =>
        p.pendientes.length ? p.pendientes.map((e) => <div key={e.id}>{e.codigoTic}</div>) : '-'
    },
    {
      title: 'Opciones',
      key: 'opciones',
      width: 190,
      render: (_, p) => (
        <Space orientation="vertical" size={4}>
          {p.pendientes.length > 0 && (
            <Button size="small" onClick={() => setEntregando(p)}>
              Entregar equipos
            </Button>
          )}
          {esAdmin && p.estado === 'EN TRÁMITE' && (
            <Space size={4}>
              <Button size="small" disabled={!p.vigente} onClick={() => completar(p)}>
                Completar
              </Button>
              <Button
                size="small"
                danger
                onClick={() => {
                  setMotivo('')
                  setAnulando(p)
                }}
              >
                Anular
              </Button>
            </Space>
          )}
        </Space>
      )
    }
  ]

  return (
    <Card
      title={<TituloWidget icono={<SwapOutlined />}>Pases</TituloWidget>}
      extra={
        <BotonConAyuda
          ayuda="La persona sigue en su reparto y con su cuenta hasta que el pase se complete. Sus equipos se pueden entregar ya."
          type="primary"
          icon={<PlusOutlined />}
          disabled={pases === null}
          onClick={() => setNuevo(true)}
        >
          Registrar pase
        </BotonConAyuda>
      }
    >
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
      <Space wrap style={{ marginBottom: 16 }}>
        <Segmented<'pendientes' | 'todos'>
          value={vista}
          onChange={setVista}
          options={[
            { value: 'pendientes', label: 'Por terminar' },
            { value: 'todos', label: 'Todos' }
          ]}
        />
        <Input
          allowClear
          aria-label="Buscar pase"
          placeholder="Cédula o nombre"
          style={{ width: 260 }}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
      </Space>
      <Table<Pase>
        rowKey="id"
        size="small"
        loading={cargando}
        columns={columnas}
        dataSource={filas}
        scroll={{ x: 820 }}
        pagination={{ pageSize: 20, hideOnSinglePage: true }}
        locale={{
          emptyText: vista === 'pendientes' ? 'No hay pases por terminar.' : 'No hay pases.'
        }}
        expandable={{
          expandedRowRender: (p) => (
            <>
              <div>
                Registrado por {p.registradoPor} el {fechaHora(p.creadoEn)}
              </div>
              {p.cerradoEn && (
                <div>
                  {p.estado === 'ANULADO' ? 'Anulado' : 'Completado'} por {p.cerradoPor} el{' '}
                  {fechaHora(p.cerradoEn)}
                  {p.motivoCierre ? `: ${p.motivoCierre}` : ''}
                </div>
              )}
              {p.observacion && <div>Observación: {p.observacion}</div>}
            </>
          )
        }}
      />

      {nuevo && (
        <NuevoPase
          repartos={repartos}
          alCerrar={() => setNuevo(false)}
          alGuardar={(m) => guardado('Pase registrado.', m)}
        />
      )}
      {entregando && (
        <EntregarEquipos
          pase={entregando}
          alCerrar={() => setEntregando(null)}
          alGuardar={(m) => guardado('Equipos entregados.', m)}
        />
      )}
      <Modal
        open={actas.length > 0}
        title="Actas de entrega-recepción"
        footer={<Button onClick={() => setActas([])}>Cerrar</Button>}
        onCancel={() => setActas([])}
      >
        <Typography.Paragraph>
          Guarde el acta de cada equipo para imprimirla y firmarla.
        </Typography.Paragraph>
        <Space wrap>
          {actas.map((n) => (
            <Button key={n} onClick={() => void imprimir(n)}>
              Acta N.º {n}
            </Button>
          ))}
        </Space>
      </Modal>
      <Modal
        open={!!anulando}
        title={`Anular el pase de ${anulando?.persona ?? ''}`}
        okText="Anular pase"
        cancelText="Volver"
        okButtonProps={{ danger: true, disabled: !motivo.trim(), loading: guardando }}
        onOk={anular}
        onCancel={() => setAnulando(null)}
      >
        <Typography.Paragraph>
          La persona sigue en {anulando?.origen}. Los equipos que ya se entregaron no vuelven solos.
        </Typography.Paragraph>
        <Input.TextArea
          aria-label="Motivo para anular"
          placeholder="Motivo"
          rows={2}
          maxLength={300}
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
        />
      </Modal>
    </Card>
  )
}

export default Pases
