import { useCallback, useEffect, useState } from 'react'
import { Alert, App, Button, Card, Form, Input, Modal, Select, Space, Table, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { DirectoriaConSecciones, NivelCatalogo } from '../../../../shared/tipos'
import { parecidos } from '../../../../shared/parecido'
import { limpiarError } from '../../utils/formato'

type Que = NivelCatalogo
interface Fila {
  id: number
  nombre: string
  personas: number
}
// Lo que se está corrigiendo: qué, cuál, y entre cuáles se puede unir
interface Correccion {
  accion: 'renombrar' | 'unir'
  que: Que
  fila: Fila
  // Con cuáles se puede unir: otras directorías, secciones de la misma directoría o subsecciones
  // de la misma sección
  otras: Fila[]
}

const NOMBRE_QUE: Record<Que, string> = {
  directoria: 'directoría',
  seccion: 'sección',
  subseccion: 'subsección'
}
const TITULO_QUE: Record<Que, string> = {
  directoria: 'Directoría',
  seccion: 'Sección',
  subseccion: 'Subsección'
}
// Qué pasa también al unir, según el nivel
const TAMBIEN_PASAN: Record<Que, string> = {
  directoria: ' Sus secciones y subsecciones también pasan.',
  seccion: ' Sus subsecciones también pasan.',
  subseccion: ''
}

// "Actualizar la base", opción "Directorías y secciones" (solo administrador, migraciones 019 y
// 020): directorías, sus secciones y las subsecciones de cada sección.
// Para corregir las mal escritas (VAMAS por BAMAS): renombrar, o unir con la correcta.
// Los nombres que se parecen entre sí se marcan solos, para encontrarlos rápido.
function Catalogos(): React.JSX.Element {
  const { message } = App.useApp()
  const [directorias, setDirectorias] = useState<DirectoriaConSecciones[]>([])
  const [error, setError] = useState('')
  const [correccion, setCorreccion] = useState<Correccion | null>(null)
  const [nombre, setNombre] = useState('')
  const [destino, setDestino] = useState<number | undefined>()
  const [guardando, setGuardando] = useState(false)

  const cargar = useCallback(async (): Promise<void> => {
    try {
      setDirectorias(await window.api.catalogoDirectorias())
      setError('')
    } catch (err) {
      setError(`No se pudo cargar la lista: ${limpiarError(err)}`)
    }
  }, [])

  useEffect(() => {
    // La primera carga va en una promesa: React no quiere cambios de estado directos en el efecto
    Promise.resolve().then(cargar)
  }, [cargar])

  function abrir(accion: Correccion['accion'], que: Que, fila: Fila, otras: Fila[]): void {
    setNombre(fila.nombre)
    setDestino(parecidos(fila.nombre, otras)[0]?.id)
    setCorreccion({ accion, que, fila, otras })
  }

  async function guardar(): Promise<void> {
    if (!correccion) return
    setGuardando(true)
    try {
      if (correccion.accion === 'renombrar') {
        await window.api.renombrarCatalogo(correccion.que, correccion.fila.id, nombre)
        message.success('Nombre corregido')
      } else {
        const n = await window.api.unirCatalogo(
          correccion.que,
          correccion.fila.id,
          destino as number
        )
        message.success(`Unidas: ${n} persona${n === 1 ? '' : 's'} pasaron a la correcta`)
      }
      setCorreccion(null)
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setGuardando(false)
      await cargar()
    }
  }

  // Columnas comunes: nombre (con aviso si se parece a otro), personas y acciones
  const columnas = (que: Que, lista: Fila[]): ColumnsType<Fila> => [
    {
      title: TITULO_QUE[que],
      dataIndex: 'nombre',
      render: (texto: string, fila) => {
        const similares = parecidos(texto, lista).filter((p) => p.id !== fila.id)
        return (
          <Space wrap>
            <b>{texto}</b>
            {similares.length > 0 && (
              <Tag color="orange">Se parece a {similares.map((s) => s.nombre).join(', ')}</Tag>
            )}
          </Space>
        )
      }
    },
    { title: 'Personas', dataIndex: 'personas', width: 100, align: 'center' },
    {
      title: '',
      key: 'acciones',
      // Ancho para que "Renombrar" y "Unir con otra" se lean enteros
      width: 250,
      render: (_: unknown, fila) => (
        <Space size={0} style={{ whiteSpace: 'nowrap' }}>
          <Button type="link" onClick={() => abrir('renombrar', que, fila, lista)}>
            Renombrar
          </Button>
          <Button
            type="link"
            disabled={lista.length < 2}
            onClick={() =>
              abrir(
                'unir',
                que,
                fila,
                lista.filter((o) => o.id !== fila.id)
              )
            }
          >
            Unir con otra
          </Button>
        </Space>
      )
    }
  ]

  const que = correccion ? NOMBRE_QUE[correccion.que] : ''
  const elegida = correccion?.otras.find((o) => o.id === destino)

  return (
    <Card title="Directorías y secciones">
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        title='Si una está mal escrita (por ejemplo VAMAS en vez de BAMAS): "Renombrar" corrige el nombre; "Unir con otra" pasa a todo su personal a la correcta y borra la mal escrita. Las que se parecen se marcan en naranja.'
      />
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

      <Table<DirectoriaConSecciones>
        rowKey="id"
        size="middle"
        dataSource={directorias}
        columns={columnas('directoria', directorias) as ColumnsType<DirectoriaConSecciones>}
        pagination={false}
        locale={{ emptyText: 'Todavía no hay directorías: se agregan en Altas.' }}
        expandable={{
          rowExpandable: (d) => d.secciones.length > 0,
          // Al abrir una directoría, sus secciones; al abrir una sección, sus subsecciones
          expandedRowRender: (d) => (
            <Table<DirectoriaConSecciones['secciones'][number]>
              rowKey="id"
              size="small"
              dataSource={d.secciones}
              columns={
                columnas('seccion', d.secciones) as ColumnsType<
                  DirectoriaConSecciones['secciones'][number]
                >
              }
              pagination={false}
              expandable={{
                rowExpandable: (s) => s.subsecciones.length > 0,
                expandedRowRender: (s) => (
                  <Table<Fila>
                    rowKey="id"
                    size="small"
                    dataSource={s.subsecciones}
                    columns={columnas('subseccion', s.subsecciones)}
                    pagination={false}
                  />
                )
              }}
            />
          )
        }}
      />

      <Modal
        open={correccion?.accion === 'renombrar'}
        title={`Renombrar la ${que} ${correccion?.fila.nombre ?? ''}`}
        okText="Guardar"
        cancelText="Volver"
        okButtonProps={{ disabled: !nombre.trim(), loading: guardando }}
        onCancel={() => setCorreccion(null)}
        onOk={guardar}
      >
        <Form layout="vertical">
          <Form.Item
            label="Nombre correcto"
            extra="Abreviado, solo letras, sin números y máximo 10 caracteres."
          >
            <Input
              value={nombre}
              onChange={(e) => setNombre(e.target.value.toUpperCase().slice(0, 10))}
              maxLength={10}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={correccion?.accion === 'unir'}
        title={`Unir la ${que} ${correccion?.fila.nombre ?? ''} con la correcta`}
        okText="Unir"
        okButtonProps={{ danger: true, disabled: !destino, loading: guardando }}
        cancelText="Volver"
        onCancel={() => setCorreccion(null)}
        onOk={guardar}
      >
        <Form layout="vertical">
          <Form.Item label={`¿Cuál es la ${que} correcta?`}>
            <Select
              value={destino}
              onChange={setDestino}
              options={correccion?.otras.map((o) => ({ value: o.id, label: o.nombre })) ?? []}
              placeholder="Elija la correcta"
            />
          </Form.Item>
        </Form>
        {correccion && elegida && (
          <Alert
            type="warning"
            showIcon
            title={`Las ${correccion.fila.personas} personas de ${correccion.fila.nombre} pasan a ${elegida.nombre}, y ${correccion.fila.nombre} se borra.${TAMBIEN_PASAN[correccion.que]} No se puede deshacer.`}
          />
        )}
      </Modal>
    </Card>
  )
}

export default Catalogos
