import CampoConAyuda from './CampoConAyuda'
import { useEffect, useState } from 'react'
import { Button, Alert, Col, Form, Input, Modal, Row, Select, Table, Typography } from 'antd'
import type { Equipo, ItemEscalafon, Seccion } from '../../../shared/tipos'
import type { ConsultaEquipoTicket, PaginaEquipoTicket } from '../../../shared/seleccionEquipo'
import { ubicacionDeEquipo } from '../../../shared/inventario'
import { limpiarError } from '../utils/formato'
import BotonConAyuda from './BotonConAyuda'

interface Props {
  repartoInicial: number | null
  repartos: ItemEscalafon[]
  directorias: ItemEscalafon[]
  secciones: Seccion[]
  alElegir: (equipo: Equipo) => void
  alCerrar: () => void
}

export default function SelectorEquipoTicket({
  repartoInicial,
  repartos,
  directorias,
  secciones,
  alElegir,
  alCerrar
}: Props): React.JSX.Element {
  const [consulta, setConsulta] = useState<ConsultaEquipoTicket>({
    texto: '',
    repartoId: repartoInicial,
    directoriaId: null,
    seccionId: null,
    pagina: 1
  })
  const [resultado, setResultado] = useState<PaginaEquipoTicket | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [intento, setIntento] = useState(0)
  const filtrar = (cambio: Partial<ConsultaEquipoTicket>): void => {
    setResultado(null)
    setCargando(true)
    setConsulta((anterior) => ({ ...anterior, ...cambio, pagina: 1 }))
  }

  useEffect(() => {
    let vigente = true
    const temporizador = setTimeout(() => {
      setCargando(true)
      setError('')
      window.api
        .elegirEquipoParaTicket(consulta)
        .then((datos) => {
          if (vigente) setResultado(datos)
        })
        .catch((err) => {
          if (vigente) {
            setResultado(null)
            setError(`No se pudieron consultar los equipos: ${limpiarError(err)}`)
          }
        })
        .finally(() => {
          if (vigente) setCargando(false)
        })
    }, 350)
    return () => {
      vigente = false
      clearTimeout(temporizador)
    }
  }, [consulta, intento])

  const sinFiltrosUbicacion =
    consulta.repartoId === null && consulta.directoriaId === null && consulta.seccionId === null
  const filtrosUbicacion = [
    consulta.repartoId === null
      ? null
      : (repartos.find((r) => r.id === consulta.repartoId)?.nombre ?? 'el reparto seleccionado'),
    consulta.directoriaId === null
      ? null
      : (directorias.find((d) => d.id === consulta.directoriaId)?.nombre ??
        'la directoría seleccionada'),
    consulta.seccionId === null
      ? null
      : (secciones.find((s) => s.id === consulta.seccionId)?.nombre ?? 'la sección seleccionada')
  ].filter(Boolean)
  const repartosEncontrados = resultado?.repartosEncontrados ?? []
  const ubicacionesEncontradas =
    repartosEncontrados.length > 3
      ? `${repartosEncontrados.slice(0, 3).join(', ')} y otros ${repartosEncontrados.length - 3} repartos`
      : repartosEncontrados.join(', ')
  const busquedaGlobal = resultado?.ampliada || sinFiltrosUbicacion

  return (
    <Modal
      open
      title="Elegir el equipo del problema"
      width={1100}
      onCancel={alCerrar}
      footer={<Button onClick={alCerrar}>Cerrar</Button>}
    >
      <Form layout="vertical">
        <Row gutter={16}>
          <Col xs={24} md={8}>
            <CampoConAyuda
              ayuda="Comienza en el reparto del solicitante. Si escribe una búsqueda sin coincidencias aquí, se buscan también equipos fuera de estos filtros, conservando su selección."
              label="Reparto"
            >
              <Select
                aria-label="Reparto del equipo"
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder="Todos los repartos"
                value={consulta.repartoId ?? undefined}
                options={repartos.map((r) => ({ value: r.id, label: r.nombre }))}
                onChange={(id) => filtrar({ repartoId: id ?? null })}
              />
            </CampoConAyuda>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item label="Directoría">
              <Select
                aria-label="Directoría del equipo"
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder="Todas las directorías"
                value={consulta.directoriaId ?? undefined}
                options={directorias.map((d) => ({ value: d.id, label: d.nombre }))}
                onChange={(id) => filtrar({ directoriaId: id ?? null, seccionId: null })}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item label="Sección">
              <Select
                aria-label="Sección del equipo"
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder="Todas las secciones"
                value={consulta.seccionId ?? undefined}
                disabled={consulta.directoriaId === null}
                options={secciones
                  .filter((s) => s.directoriaId === consulta.directoriaId)
                  .map((s) => ({ value: s.id, label: s.nombre }))}
                onChange={(id) => filtrar({ seccionId: id ?? null })}
              />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item label="Nombre o cédula del responsable, o cualquier dato del equipo">
          <Input
            aria-label="Buscar equipo"
            allowClear
            maxLength={100}
            placeholder="Apellido, cédula o TAG, usuario de Windows, MAC, IP, serie, código o nombre del equipo"
            value={consulta.texto}
            onChange={(e) => filtrar({ texto: e.target.value })}
          />
        </Form.Item>
      </Form>
      <Button
        type="link"
        style={{ paddingInline: 0, marginBottom: 8 }}
        disabled={sinFiltrosUbicacion}
        onClick={() => filtrar({ repartoId: null, directoriaId: null, seccionId: null })}
      >
        Quitar filtros de ubicación
      </Button>
      {error && (
        <Alert
          type="error"
          showIcon
          title={error}
          style={{ marginBottom: 12 }}
          action={
            <Button
              onClick={() => {
                setCargando(true)
                setIntento((n) => n + 1)
              }}
            >
              Reintentar
            </Button>
          }
        />
      )}
      {resultado?.ampliada && resultado.total > 0 && (
        <Typography.Paragraph role="status" aria-live="polite" style={{ marginBottom: 12 }}>
          <strong>Sin coincidencias en {filtrosUbicacion.join(' / ')}.</strong>{' '}
          {resultado.total === 1
            ? 'Se encontró 1 equipo'
            : `Se encontraron ${resultado.total} equipos`}
          {ubicacionesEncontradas ? ` en ${ubicacionesEncontradas}` : ' en otros repartos'}.
        </Typography.Paragraph>
      )}
      <Table<Equipo>
        rowKey="id"
        size="middle"
        loading={cargando}
        dataSource={resultado?.equipos ?? []}
        scroll={{ x: 850, y: 400 }}
        locale={{
          emptyText: cargando
            ? 'Buscando equipos…'
            : error
              ? 'No se pudo cargar la lista.'
              : consulta.texto.trim() && busquedaGlobal
                ? `No encontramos equipos con «${consulta.texto.trim()}» en ningún reparto.`
                : consulta.texto.trim()
                  ? 'No encontramos equipos con esta búsqueda y los filtros de ubicación.'
                  : sinFiltrosUbicacion
                    ? 'No hay equipos activos para mostrar.'
                    : 'No hay equipos con estos filtros de ubicación.'
        }}
        columns={[
          {
            title: 'Equipo',
            key: 'equipo',
            width: 310,
            render: (_, e) => (
              <>
                <strong>
                  {[e.tipo, e.marca, e.modelo].filter(Boolean).join(' · ') ||
                    'Equipo sin descripción'}
                </strong>
                <div>Identificación de soporte: {e.codigoTic}</div>
                {e.nombre && <div>{e.nombre}</div>}
                <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                  Serie: {e.serial || 'Sin registrar'} · IP: {e.ip || 'Sin registrar'}
                  {e.mac && ` · MAC: ${e.mac}`}
                </Typography.Text>
              </>
            )
          },
          {
            title: 'Responsable o lugar asignado',
            key: 'responsable',
            width: 250,
            render: (_, e) => (
              <>
                {e.custodio || e.responsable || e.responsableTexto || 'Sin responsable registrado'}
                {e.responsableCedula && <div>Cédula: {e.responsableCedula}</div>}
                {e.usuario && <div>Usuario de Windows: {e.usuario}</div>}
                {e.tag && e.tag !== e.responsableCedula && <div>TAG: {e.tag}</div>}
              </>
            )
          },
          {
            title: 'Ubicación',
            key: 'ubicacion',
            width: 230,
            render: (_, e) => ubicacionDeEquipo(e) || 'Sin ubicación registrada'
          },
          {
            title: 'Elegir',
            key: 'accion',
            width: 130,
            render: (_, e) => (
              <BotonConAyuda
                ayuda="Selecciona este equipo para el ticket. Su responsable y su ubicación no cambian."
                disabled={cargando || !!error}
                onClick={() => alElegir(e)}
              >
                Usar equipo
              </BotonConAyuda>
            )
          }
        ]}
        pagination={{
          pageSize: 20,
          current: resultado?.pagina ?? consulta.pagina,
          total: resultado?.total ?? 0,
          showSizeChanger: false,
          showTotal: (total) =>
            `${total} equipo${total === 1 ? '' : 's'} encontrado${total === 1 ? '' : 's'}`,
          onChange: (pagina) => {
            setResultado(null)
            setCargando(true)
            setConsulta((anterior) => ({ ...anterior, pagina }))
          }
        }}
      />
    </Modal>
  )
}
