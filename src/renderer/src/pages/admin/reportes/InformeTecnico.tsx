import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { Alert, Button, Card, Descriptions, Input, Radio, Space, Table, Tag } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import type { Equipo } from '../../../../../shared/tipos'
import { nombreDeEquipo } from '../../../../../shared/inventario'
import { limpiarError } from '../../../utils/formato'

// Informe técnico de un equipo (pedido de Rosa, 2026-11-11): cuando a un equipo se le daña o se le
// cambia una pieza, o se lo da de baja. Se entra desde Reportes, o desde un ticket NO SOLUCIONADO
// (Esperando pieza), que trae su equipo ya elegido.
// Por ahora solo se elige el equipo y el tipo de informe: el documento sale de un PDF de modelo
// para cada tipo, que Rosa va a entregar. No cambia nada en la base.

const TIPOS_INFORME = [
  'Daño o cambio de disco duro',
  'Daño o cambio de fuente de poder',
  'Daño o cambio de tarjeta de red',
  'Daño o cambio de mainboard'
] as const

// Lo que manda el ticket NO SOLUCIONADO al abrir el informe
export interface DesdeTicket {
  numeroTicket: string
  equipoCodigo: string | null
}

const oGuion = (texto: string | null | undefined): string => texto || '-'

function InformeTecnico(): React.JSX.Element {
  const desde = (useLocation().state as { desdeTicket?: DesdeTicket } | null)?.desdeTicket ?? null
  const [texto, setTexto] = useState('')
  const [encontrados, setEncontrados] = useState<Equipo[] | null>(null)
  const [buscando, setBuscando] = useState(false)
  const [equipo, setEquipo] = useState<Equipo | null>(null)
  const [tipo, setTipo] = useState<string | null>(null)
  const [error, setError] = useState('')

  // Desde un ticket: se trae su equipo por el código del bien
  useEffect(() => {
    if (!desde?.equipoCodigo) return
    let vigente = true
    window.api
      .equipoPorCodigo(desde.equipoCodigo)
      .then((e) => {
        if (!vigente) return
        if (e) setEquipo(e)
        else
          setError(`El equipo ${desde.equipoCodigo} del ticket no está en el inventario: búsquelo.`)
      })
      .catch((err) => vigente && setError(`No se pudo traer el equipo: ${limpiarError(err)}`))
    return () => {
      vigente = false
    }
  }, [desde?.equipoCodigo])

  const buscar = (): void => {
    const t = texto.trim()
    if (t.length < 2) {
      setError('Escriba al menos 2 letras o números del código, la serie o el responsable.')
      return
    }
    setBuscando(true)
    setError('')
    window.api
      .buscarEquiposParaTicket(t)
      .then(setEncontrados)
      .catch((err) => setError(`No se pudo buscar: ${limpiarError(err)}`))
      .finally(() => setBuscando(false))
  }

  const columnas: ColumnsType<Equipo> = [
    { title: 'Equipo', key: 'equipo', render: (_: unknown, e) => <b>{nombreDeEquipo(e)}</b> },
    {
      title: 'Marca y modelo',
      key: 'modelo',
      ellipsis: true,
      render: (_: unknown, e) => oGuion([e.marca, e.modelo].filter(Boolean).join(' '))
    },
    { title: 'Serie', dataIndex: 'serial', width: 150, ellipsis: true, render: oGuion },
    {
      title: 'Responsable',
      key: 'responsable',
      ellipsis: true,
      render: (_: unknown, e) => oGuion(e.responsable ?? e.responsableTexto)
    },
    {
      title: '',
      key: 'elegir',
      width: 90,
      render: (_: unknown, e) => (
        <Button type="link" onClick={() => setEquipo(e)}>
          Elegir
        </Button>
      )
    }
  ]

  return (
    <Card title="Informe técnico">
      {desde && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message={`Informe del ticket N.º ${desde.numeroTicket} (no solucionado).`}
        />
      )}
      {error && <Alert type="error" showIcon style={{ marginBottom: 16 }} message={error} />}

      <h4>1. Equipo</h4>
      {equipo ? (
        <Descriptions
          bordered
          size="small"
          column={{ xs: 1, sm: 2 }}
          extra={
            <Button
              onClick={() => {
                setEquipo(null)
                setTipo(null)
              }}
            >
              Elegir otro equipo
            </Button>
          }
        >
          <Descriptions.Item label="Equipo">{nombreDeEquipo(equipo)}</Descriptions.Item>
          <Descriptions.Item label="Tipo">{oGuion(equipo.tipo)}</Descriptions.Item>
          <Descriptions.Item label="Marca">{oGuion(equipo.marca)}</Descriptions.Item>
          <Descriptions.Item label="Modelo">{oGuion(equipo.modelo)}</Descriptions.Item>
          <Descriptions.Item label="Serie">{oGuion(equipo.serial)}</Descriptions.Item>
          <Descriptions.Item label="Disco">{oGuion(equipo.almacenamiento)}</Descriptions.Item>
          <Descriptions.Item label="RAM">{oGuion(equipo.memoria)}</Descriptions.Item>
          <Descriptions.Item label="Procesador">{oGuion(equipo.procesador)}</Descriptions.Item>
          <Descriptions.Item label="Responsable" span={2}>
            {oGuion(equipo.responsable ?? equipo.responsableTexto)}
          </Descriptions.Item>
          <Descriptions.Item label="Reparto" span={2}>
            {equipo.reparto}
            {equipo.propiedad === 'PERSONAL' && (
              <Tag style={{ marginLeft: 8 }}>Equipo personal</Tag>
            )}
          </Descriptions.Item>
        </Descriptions>
      ) : (
        <>
          <Space.Compact style={{ width: '100%', maxWidth: 520 }}>
            <Input
              placeholder="Código del bien, serie o responsable"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onPressEnter={buscar}
              allowClear
            />
            <Button type="primary" icon={<SearchOutlined />} loading={buscando} onClick={buscar}>
              Buscar
            </Button>
          </Space.Compact>
          {encontrados && (
            <Table
              style={{ marginTop: 16 }}
              size="middle"
              tableLayout="fixed"
              rowKey="id"
              columns={columnas}
              dataSource={encontrados}
              pagination={{ pageSize: 8, hideOnSinglePage: true }}
              locale={{ emptyText: 'No se encontró ningún equipo con ese dato.' }}
            />
          )}
        </>
      )}

      {equipo && (
        <>
          <h4 style={{ marginTop: 24 }}>2. Tipo de informe</h4>
          <Radio.Group value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <Space direction="vertical">
              {TIPOS_INFORME.map((t) => (
                <Radio key={t} value={t}>
                  {t}
                </Radio>
              ))}
            </Space>
          </Radio.Group>
        </>
      )}

      {equipo && tipo && (
        <>
          <h4 style={{ marginTop: 24 }}>3. Documento</h4>
          <Alert
            type="warning"
            showIcon
            message={`Todavía no está cargado el PDF de modelo del informe "${tipo}".`}
            description="Cuando se suba el modelo, aquí se podrá llenar con los datos del equipo y descargar para firmar."
          />
        </>
      )}
    </Card>
  )
}

export default InformeTecnico
