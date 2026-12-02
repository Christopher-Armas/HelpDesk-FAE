import CampoConAyuda from '../../../../components/CampoConAyuda'
import { useCallback, useEffect, useState } from 'react'
import { Alert, Col, Divider, Form, Input, Modal, Row, Select } from 'antd'
import type {
  CustodioNuevo,
  Equipo,
  FichaEquipoDatos,
  ItemEscalafon,
  Persona,
  Seccion
} from '../../../../../../shared/tipos'
import { TIPOS_EQUIPO } from '../../../../../../shared/plantillaEquipos'
import { limpiarError } from '../../../../utils/formato'
import SelectorCustodio from './SelectorCustodio'
import SelectorAbreviado from '../../../../components/SelectorAbreviado'
import { useSesion } from '../../../../utils/sesion'

// Ingresar un equipo o corregir su ficha (panel de equipos, 041 y 042). Los datos son los que pidio
// TICs: nombre del dispositivo, usuario y correo de quien lo usa, marca, MAC, IP, disco, RAM,
// procesador, y reparto, directoria y seccion. Al ingresar se elige tambien el custodio; al
// corregir no, porque cambiar de custodio es un movimiento aparte. El panel la vuelve a crear cada
// vez que se abre (key), asi empieza limpia.

const vacia: FichaEquipoDatos = {
  codigo: '',
  serial: '',
  nombre: '',
  usuario: '',
  correo: '',
  tipo: '',
  propiedad: 'INSTITUCIONAL',
  marca: '',
  modelo: '',
  mac: '',
  ip: '',
  almacenamiento: '',
  memoria: '',
  procesador: '',
  sistema: '',
  conexion: '',
  directorioActivo: '',
  repartoId: null,
  directoriaId: null,
  seccionId: null
}

const fichaDe = (e: Equipo): FichaEquipoDatos => ({
  codigo: e.codigo ?? '',
  serial: e.serial ?? '',
  nombre: e.nombre ?? '',
  usuario: e.usuario ?? '',
  correo: e.correo ?? '',
  tipo: e.tipo ?? '',
  propiedad: e.propiedad,
  marca: e.marca ?? '',
  modelo: e.modelo ?? '',
  mac: e.mac ?? '',
  ip: e.ip ?? '',
  almacenamiento: e.almacenamiento ?? '',
  memoria: e.memoria ?? '',
  procesador: e.procesador ?? '',
  sistema: e.sistema ?? '',
  conexion: e.conexion ?? '',
  directorioActivo: e.directorioActivo ?? '',
  repartoId: e.repartoId,
  directoriaId: e.directoriaId,
  seccionId: e.seccionId
})

function FormularioEquipo({
  equipo,
  abierto,
  alCerrar,
  alGuardar
}: {
  // null: ingresar uno nuevo
  equipo: Equipo | null
  abierto: boolean
  alCerrar: () => void
  alGuardar: (equipo: Equipo) => void
}): React.JSX.Element {
  const [form] = Form.useForm<FichaEquipoDatos>()
  const [custodio, setCustodio] = useState<CustodioNuevo | null>(null)
  const [repartos, setRepartos] = useState<ItemEscalafon[]>([])
  const [directorias, setDirectorias] = useState<ItemEscalafon[]>([])
  const [secciones, setSecciones] = useState<Seccion[]>([])
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const directoriaId = Form.useWatch('directoriaId', form)
  const seccionId = Form.useWatch('seccionId', form)
  // Solo el administrador crea directorias y secciones nuevas (abreviadas, como en Altas)
  const esAdmin = useSesion()?.rol === 'admin'

  async function agregarDirectoria(nombre: string): Promise<number> {
    const id = await window.api.agregarDirectoria(nombre)
    setDirectorias(await window.api.listarDirectorias())
    return id
  }
  async function agregarSeccion(nombre: string): Promise<number> {
    const id = await window.api.agregarSeccion(directoriaId as number, nombre)
    setSecciones(await window.api.listarSecciones())
    return id
  }

  useEffect(() => {
    Promise.all([
      window.api.listarRepartos(),
      window.api.listarDirectorias(),
      window.api.listarSecciones()
    ])
      .then(([r, d, s]) => {
        setRepartos(r)
        setDirectorias(d)
        setSecciones(s)
      })
      .catch((err) => setError(limpiarError(err)))
  }, [])

  // La persona del escalafon trae su reparto, su directoria y su seccion (se pueden cambiar)
  const alPersona = useCallback(
    (p: Persona | null): void => {
      if (!p) return
      form.setFieldsValue({
        repartoId: p.repartoId,
        directoriaId: p.directoriaId ?? form.getFieldValue('directoriaId'),
        seccionId: p.directoriaId ? p.seccionId : form.getFieldValue('seccionId')
      })
    },
    [form]
  )

  async function guardar(): Promise<void> {
    let ficha: FichaEquipoDatos
    try {
      ficha = { ...vacia, ...(await form.validateFields()) }
    } catch {
      return
    }
    if (!equipo && !custodio) {
      setError('Elija el custodio del equipo.')
      return
    }
    setGuardando(true)
    setError('')
    try {
      const guardado = equipo
        ? await window.api.editarEquipo(equipo.id, ficha)
        : await window.api.ingresarEquipo(ficha, custodio as CustodioNuevo)
      alGuardar(guardado)
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setGuardando(false)
    }
  }

  const AYUDAS_EQUIPO: Partial<Record<keyof FichaEquipoDatos, string>> = {
    codigo:
      'Código del bien usado por bodega o contabilidad, si lo tiene. Es opcional; el código TIC de soporte se genera automáticamente.',
    serial:
      'Número de serie que aparece en la etiqueta del fabricante. No lo confunda con el código del bien.',
    nombre: 'Nombre con el que Windows identifica esta computadora en la red.',
    usuario: 'Nombre de usuario con el que la persona entra a Windows en este equipo.',
    procesador: 'Familia y modelo del procesador, tal como aparecen en la información del sistema.',
    memoria: 'Cantidad de memoria RAM, por ejemplo 8 GB. Es distinta de la capacidad del disco.',
    almacenamiento: 'Tipo y capacidad de los discos, por ejemplo SSD 256 GB o HDD 1 TB.',
    ip: 'Dirección de red del equipo, si está disponible. Puede cambiar; la identificación de soporte es el código TIC.',
    mac: 'Dirección física de la tarjeta de red. Cópiela desde la información de la conexión si la necesita.'
  }

  const texto = (name: keyof FichaEquipoDatos, label: string, max: number): React.JSX.Element => (
    <CampoConAyuda ayuda={AYUDAS_EQUIPO[name]} name={name} label={label}>
      <Input maxLength={max} allowClear />
    </CampoConAyuda>
  )

  return (
    <Modal
      open={abierto}
      title={
        equipo
          ? `Corregir los datos del equipo ${equipo.codigoTic}`
          : 'Ingresar un equipo (el código TIC se genera solo)'
      }
      okText={equipo ? 'Guardar cambios' : 'Ingresar equipo'}
      cancelText="Cancelar"
      onOk={guardar}
      onCancel={alCerrar}
      okButtonProps={{ loading: guardando }}
      width={860}
      destroyOnHidden
      maskClosable={false}
    >
      <Form
        form={form}
        layout="vertical"
        size="middle"
        initialValues={equipo ? fichaDe(equipo) : vacia}
      >
        {!equipo && (
          <>
            <Divider titlePlacement="start">Custodio (quién está a cargo)</Divider>
            <SelectorCustodio onCambio={setCustodio} onPersona={alPersona} />
          </>
        )}
        <Divider titlePlacement="start">Identificación</Divider>
        <Row gutter={16}>
          <Col xs={24} md={8}>
            {texto('codigo', 'Código del bien', 30)}
          </Col>
          <Col xs={24} md={8}>
            {texto('serial', 'Serie', 80)}
          </Col>
          <Col xs={24} md={8}>
            {texto('nombre', 'Nombre del dispositivo', 120)}
          </Col>
          <Col xs={24} md={8}>
            <Form.Item name="tipo" label="Tipo">
              <Select
                allowClear
                placeholder="Elija el tipo"
                options={TIPOS_EQUIPO.map((t) => ({ value: t, label: t }))}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item name="propiedad" label="Propiedad">
              <Select
                options={[
                  { value: 'INSTITUCIONAL', label: 'INSTITUCIONAL' },
                  { value: 'PERSONAL', label: 'PERSONAL (equipo propio)' }
                ]}
              />
            </Form.Item>
          </Col>
        </Row>
        <Divider titlePlacement="start">Quién lo usa</Divider>
        <Row gutter={16}>
          <Col xs={24} md={12}>
            {texto('usuario', 'Nombre de usuario', 100)}
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="correo"
              label="Correo electrónico"
              rules={[{ type: 'email', message: 'Escriba un correo válido.' }]}
            >
              <Input maxLength={150} allowClear placeholder="nombre@dominio.gob.ec" />
            </Form.Item>
          </Col>
        </Row>
        <Divider titlePlacement="start">Características</Divider>
        <Row gutter={16}>
          <Col xs={24} md={8}>
            {texto('marca', 'Marca', 80)}
          </Col>
          <Col xs={24} md={8}>
            {texto('modelo', 'Modelo', 120)}
          </Col>
          <Col xs={24} md={8}>
            {texto('procesador', 'Procesador', 120)}
          </Col>
          <Col xs={24} md={8}>
            {texto('memoria', 'RAM', 60)}
          </Col>
          <Col xs={24} md={8}>
            {texto('almacenamiento', 'Disco', 60)}
          </Col>
          <Col xs={24} md={8}>
            {texto('sistema', 'Sistema operativo', 120)}
          </Col>
          <Col xs={24} md={8}>
            {texto('ip', 'IP', 45)}
          </Col>
          <Col xs={24} md={8}>
            {texto('mac', 'MAC', 30)}
          </Col>
          <Col xs={24} md={8}>
            <Form.Item name="conexion" label="Conexión">
              <Select
                allowClear
                placeholder="Cable, wifi o sin red"
                options={['CABLE', 'WIFI', 'SIN RED'].map((v) => ({ value: v, label: v }))}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <CampoConAyuda
              ayuda="Indica si TICs ya incorporó el equipo al dominio institucional. Si no lo sabe, consulte con el técnico responsable."
              name="directorioActivo"
              label="Directorio Activo"
            >
              <Select
                allowClear
                placeholder="¿Está en el dominio?"
                options={['AGREGADO', 'PENDIENTE'].map((v) => ({ value: v, label: v }))}
              />
            </CampoConAyuda>
          </Col>
        </Row>
        <Divider titlePlacement="start">Dónde está</Divider>
        <Row gutter={16}>
          <Col xs={24} md={8}>
            <CampoConAyuda
              ayuda="Reparto al que pertenece el inventario de este equipo. Puede ser distinto del reparto de quien lo utiliza."
              name="repartoId"
              label="Reparto"
              rules={[{ required: true, message: 'Elija el reparto.' }]}
            >
              <Select
                showSearch
                optionFilterProp="label"
                placeholder="Elija el reparto"
                options={repartos.map((r) => ({ value: r.id, label: r.nombre }))}
              />
            </CampoConAyuda>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item name="directoriaId" label="Directoría">
              <SelectorAbreviado
                value={directoriaId ?? null}
                opciones={directorias}
                onChange={(id) => {
                  if (id !== directoriaId) form.setFieldValue('seccionId', null)
                  form.setFieldValue('directoriaId', id)
                }}
                onAgregar={agregarDirectoria}
                que="directoría"
                puedeAgregar={esAdmin}
                alError={(m) => setError(limpiarError(m))}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item name="seccionId" label="Sección">
              <SelectorAbreviado
                value={seccionId ?? null}
                opciones={secciones.filter((s) => s.directoriaId === directoriaId)}
                onChange={(id) => form.setFieldValue('seccionId', id)}
                onAgregar={agregarSeccion}
                que="sección"
                puedeAgregar={esAdmin}
                disabled={!directoriaId}
                alError={(m) => setError(limpiarError(m))}
              />
            </Form.Item>
          </Col>
        </Row>
      </Form>
      {error && <Alert type="error" showIcon title={error} />}
    </Modal>
  )
}

export default FormularioEquipo
