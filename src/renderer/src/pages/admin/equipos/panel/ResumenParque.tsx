import EtiquetaConAyuda from '../../../../components/EtiquetaConAyuda'
import BotonConAyuda from '../../../../components/BotonConAyuda'
import { memo, useState } from 'react'
import { Button, Card, Col, Collapse, Empty, Pagination, Row, Space, Typography } from 'antd'
import {
  TITULOS_COMPONENTE,
  type CampoComponente,
  type ResumenComponentes,
  type FiltroComponente
} from '../../../../../../shared/parqueInformatico'
import dibujoProcesador from '../../../../assets/menu/procesador.svg'
import dibujoGeneracion from '../../../../assets/menu/generacion.svg'
import dibujoRam from '../../../../assets/menu/ram.svg'
import dibujoDisco from '../../../../assets/menu/disco.svg'
import dibujoCapacidad from '../../../../assets/menu/capacidad.svg'
import dibujoSistema from '../../../../assets/menu/sistema.svg'
import './ResumenParque.css'

const COLORES = ['#2e95e8', '#f9bc28', '#37a99b', '#9b6de3', '#fa4d2b', '#2e95e8']
const DIBUJOS: Record<CampoComponente, string> = {
  familia: dibujoProcesador,
  generacion: dibujoGeneracion,
  ram: dibujoRam,
  disco: dibujoDisco,
  capacidad: dibujoCapacidad,
  sistema: dibujoSistema
}

function ResumenParque({
  grupos,
  total,
  cargando,
  seleccionado,
  alFiltrar
}: {
  grupos: ResumenComponentes[]
  total: number
  cargando: boolean
  seleccionado: FiltroComponente | null
  alFiltrar: (filtro: FiltroComponente | null) => void
}): React.JSX.Element {
  const [paginas, setPaginas] = useState<Record<string, number>>({})
  return (
    <Collapse
      defaultActiveKey={['componentes']}
      style={{ marginBottom: 16 }}
      items={[
        {
          key: 'componentes',
          label: (
            <EtiquetaConAyuda ayuda="Cantidades y porcentajes de los equipos de la búsqueda y situación actuales. Pulse un grupo para consultar los equipos que lo componen.">{`Parque informático - componentes (${total} equipos de la consulta)`}</EtiquetaConAyuda>
          ),
          children: (
            <>
              <Row gutter={[12, 12]}>
                {grupos.map(({ campo, filas }, indice) => (
                  <Col key={campo} xs={24} md={12} xl={8}>
                    <Card
                      size="small"
                      title={
                        <span className="componente-titulo">
                          <img src={DIBUJOS[campo]} alt="" draggable={false} />
                          <EtiquetaConAyuda
                            ayuda={
                              campo === 'generacion'
                                ? 'La generación se toma del texto o se estima por el código de los Intel Core i3/i5/i7/i9 clásicos; no valida que el modelo exista. AMD y Core Ultra no se convierten a generaciones Intel.'
                                : 'Los grupos conservan los valores reportados. Las capacidades de RAM y discos no se redondean a capacidades comerciales.'
                            }
                          >
                            {TITULOS_COMPONENTE[campo]}
                          </EtiquetaConAyuda>
                        </span>
                      }
                      loading={cargando}
                      style={{ height: '100%' }}
                    >
                      {filas.length ? (
                        <ul
                          aria-label={TITULOS_COMPONENTE[campo]}
                          style={{
                            listStyle: 'none',
                            padding: 0,
                            margin: 0
                          }}
                        >
                          {filas
                            .slice(
                              (Math.min(
                                paginas[campo] ?? 1,
                                Math.max(1, Math.ceil(filas.length / 5))
                              ) -
                                1) *
                                5,
                              Math.min(
                                paginas[campo] ?? 1,
                                Math.max(1, Math.ceil(filas.length / 5))
                              ) * 5
                            )
                            .map((fila) => {
                              const activo =
                                seleccionado?.campo === campo && seleccionado.valor === fila.nombre
                              const porcentaje = total
                                ? Math.round((fila.cantidad / total) * 1000) / 10
                                : 0
                              return (
                                <li key={fila.nombre} style={{ marginBottom: 8 }}>
                                  <BotonConAyuda
                                    ayuda={`Muestra los ${fila.cantidad} equipos del grupo ${fila.nombre}. Si ya está seleccionado, quita ese filtro.`}
                                    type="text"
                                    block
                                    aria-pressed={activo}

                                    disabled={cargando}
                                    onClick={() =>
                                      alFiltrar(activo ? null : { campo, valor: fila.nombre })
                                    }
                                    style={{
                                      height: 'auto',
                                      display: 'block',
                                      padding: '4px 6px',
                                      whiteSpace: 'normal',
                                      textAlign: 'left',
                                      background: activo ? '#edf5ff' : undefined,
                                      border: activo ? '1px solid #91caff' : '1px solid transparent'
                                    }}
                                  >
                                    <div
                                      style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        gap: 8,
                                        width: '100%'
                                      }}
                                    >
                                      <span>{fila.nombre}</span>
                                      <strong style={{ whiteSpace: 'nowrap' }}>
                                        {fila.cantidad}{' '}
                                        <Typography.Text type="secondary">
                                          ({porcentaje} %)
                                        </Typography.Text>
                                      </strong>
                                    </div>
                                    <div
                                      aria-hidden="true"
                                      style={{
                                        height: 4,
                                        background: 'var(--ant-color-fill-secondary)',
                                        borderRadius: 3,
                                        marginTop: 5
                                      }}
                                    >
                                      <div
                                        style={{
                                          height: '100%',
                                          width: `${porcentaje}%`,
                                          background: COLORES[indice],
                                          borderRadius: 3
                                        }}
                                      />
                                    </div>
                                  </BotonConAyuda>
                                </li>
                              )
                            })}
                        </ul>
                      ) : (
                        <Empty
                          image={Empty.PRESENTED_IMAGE_SIMPLE}
                          description="No hay equipos en esta consulta"
                        />
                      )}
                      {filas.length > 5 && (
                        <Pagination
                          size="small"
                          simple
                          total={filas.length}
                          pageSize={5}
                          showSizeChanger={false}
                          current={Math.min(paginas[campo] ?? 1, Math.ceil(filas.length / 5))}
                          onChange={(pagina) =>
                            setPaginas((actual) => ({ ...actual, [campo]: pagina }))
                          }
                        />
                      )}
                    </Card>
                  </Col>
                ))}
              </Row>

              {seleccionado && (
                <Space wrap style={{ marginTop: 12 }}>
                  <Typography.Text strong>
                    Grupo seleccionado: {TITULOS_COMPONENTE[seleccionado.campo]} -{' '}
                    {seleccionado.valor}
                  </Typography.Text>
                  <Button onClick={() => alFiltrar(null)}>
                    Mostrar todos los equipos consultados
                  </Button>
                </Space>
              )}
            </>
          )
        }
      ]}
    />
  )
}
export default memo(ResumenParque)
