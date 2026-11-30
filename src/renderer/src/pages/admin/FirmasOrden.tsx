import { useEffect, useRef, useState } from 'react'
import {
  Alert,
  App as AntApp,
  AutoComplete,
  Button,
  Card,
  Input,
  Popconfirm,
  Space,
  Typography
} from 'antd'
import { DeleteOutlined, EditOutlined, IdcardOutlined, SaveOutlined } from '@ant-design/icons'
import TituloWidget from '../../components/TituloWidget'
import { limpiarError } from '../../utils/formato'
import { revisarCedula } from '../../utils/cedula'
import { FIRMAS_VACIAS } from '../../utils/firmas'
import type { FirmasOrden as Firmas, PersonaEncontrada } from '../../../../shared/tipos'
import { palabrasDeBusqueda } from '../../../../shared/busquedaNombre'

// Firmas de la orden de trabajo (059 y 060): el grado y nombre y la C.I. del supervisor y del jefe
// de departamento salen impresos bajo su linea de firma en todas las ordenes. Cambian cada varios
// meses: se escriben una vez aqui. En la hoja se pueden cambiar solo para una impresion (lo de
// Rosa, 2026-11-25). "Quitar" deja el recuadro para firmar a mano.

type Quien = 'supervisor' | 'jefe'

// Pulido 6 (2026-11-30): al escribir el nombre se busca en el escalafon y, al elegir a la persona,
// se llenan el grado y la cedula. El grado va abreviado como en el escalafon ("CRNL."). Se puede
// seguir escribiendo a mano si la persona no esta (por ejemplo, un civil).
const firmaDe = (p: PersonaEncontrada): string =>
  (p.grado && p.grado !== 'SINDE' ? `${p.grado}. ${p.nombres}` : p.nombres).toUpperCase()
// Titulo impreso en la orden (main/ordenTrabajo.ts), para la vista previa
const TITULO_HOJA: Record<Quien, string> = {
  supervisor: 'FIRMA DEL SUPERVISOR',
  jefe: 'FIRMA JEFE DE DEPARTAMENTO'
}
const TITULO: Record<Quien, string> = {
  supervisor: 'Firma del supervisor',
  jefe: 'Firma del jefe de departamento'
}

function FirmasOrden(): React.JSX.Element {
  const { message } = AntApp.useApp()
  const [guardadas, setGuardadas] = useState<Firmas | null>(null)
  const [texto, setTexto] = useState<Firmas>(FIRMAS_VACIAS)
  const [guardando, setGuardando] = useState<Quien | null>(null)
  const [error, setError] = useState('')
  const [encontrados, setEncontrados] = useState<{ quien: Quien; lista: PersonaEncontrada[] }>({
    quien: 'supervisor',
    lista: []
  })
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Busca 300 ms despues de dejar de escribir, con al menos un nombre y un apellido
  function buscar(quien: Quien, valor: string): void {
    if (espera.current) clearTimeout(espera.current)
    // Si ya trae grado ("CRNL. PEREZ ..."), se busca sin el
    const sinGrado = valor.replace(/^[A-ZÁÉÍÓÚÑ]{2,6}\.\s*/i, '')
    if (palabrasDeBusqueda(sinGrado).length < 2) {
      setEncontrados({ quien, lista: [] })
      return
    }
    espera.current = setTimeout(() => {
      window.api
        .buscarPersonasPorNombre(sinGrado)
        .then((lista) => setEncontrados({ quien, lista: lista.filter((p) => p.vigente) }))
        .catch(() => setEncontrados({ quien, lista: [] }))
    }, 300)
  }

  useEffect(() => {
    window.api
      .firmasOrden()
      .then((f) => {
        setGuardadas(f)
        setTexto(f)
      })
      .catch((err) => setError(limpiarError(err)))
  }, [])

  async function guardar(quien: Quien, nombre: string, cedula: string): Promise<void> {
    setGuardando(quien)
    try {
      const f = await window.api.guardarFirmaOrden(quien, nombre, cedula)
      setGuardadas(f)
      setTexto((t) => ({ ...t, [quien]: f[quien], [`${quien}Ci`]: f[`${quien}Ci`] }))
      message.success(f[quien] ? 'Guardado: saldrá en las órdenes de trabajo' : 'Quitado')
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setGuardando(null)
    }
  }

  const tarjeta = (quien: Quien): React.JSX.Element => {
    const ci: 'supervisorCi' | 'jefeCi' = `${quien}Ci`
    const actual = guardadas?.[quien] ?? ''
    const actualCi = guardadas?.[ci] ?? ''
    const nombre = texto[quien].trim().toUpperCase()
    const cedula = texto[ci].trim()
    const revision = cedula ? revisarCedula(cedula) : null
    const motivoCedula = revision && !revision.valida ? revision.motivo : ''
    const cedulaMal = Boolean(motivoCedula)
    const cambiado = nombre !== actual || cedula !== actualCi
    const listo = cambiado && Boolean(nombre) && !cedulaMal
    return (
      <Card size="small" title={TITULO[quien]} key={quien}>
        <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>
          {actual ? (
            <>
              En las órdenes sale: <b>{actual}</b>
              {actualCi && <> · C.I.: {actualCi}</>}
            </>
          ) : (
            'Sin nombre: en las órdenes queda la línea para firmar y escribir a mano.'
          )}
        </Typography.Paragraph>
        <Space direction="vertical" size={8} style={{ width: '100%' }}>
          <AutoComplete
            value={texto[quien]}
            style={{ width: '100%' }}
            options={(encontrados.quien === quien ? encontrados.lista : []).map((p) => ({
              value: p.cedula,
              label: (
                <span>
                  <b>{firmaDe(p)}</b>
                  <span style={{ opacity: 0.65 }}>
                    {' '}
                    · {p.reparto} · C.I. {p.cedula}
                  </span>
                </span>
              )
            }))}
            onSearch={(v) => buscar(quien, v)}
            onChange={(v) => setTexto((t) => ({ ...t, [quien]: v }))}
            onSelect={(cedulaElegida: string) => {
              const p = encontrados.lista.find((x) => x.cedula === cedulaElegida)
              if (!p) return
              setTexto((t) => ({ ...t, [quien]: firmaDe(p), [ci]: p.cedula }))
              setEncontrados({ quien, lista: [] })
            }}
          >
            <Input
              prefix={<EditOutlined />}
              placeholder="Escriba el nombre y elija de la lista. Ej.: PÉREZ LÓPEZ JUAN"
              maxLength={150}
              onPressEnter={() => listo && guardar(quien, nombre, cedula)}
            />
          </AutoComplete>
          <Input
            prefix={<IdcardOutlined />}
            placeholder="Cédula (10 números)"
            value={texto[ci]}
            maxLength={10}
            inputMode="numeric"
            status={cedulaMal ? 'error' : undefined}
            onChange={(e) =>
              setTexto((t) => ({ ...t, [ci]: e.target.value.replace(/\D/g, '').slice(0, 10) }))
            }
            onPressEnter={() => listo && guardar(quien, nombre, cedula)}
            style={{ maxWidth: 260 }}
          />
          {cedulaMal && (
            <Typography.Text type="danger" style={{ fontSize: 12 }}>
              {motivoCedula}
            </Typography.Text>
          )}
          {/* Vista previa (pulido, auditoria): como sale el recuadro en la orden impresa */}
          <div className="vista-firma" aria-label="Vista previa en la orden impresa">
            <div className="vista-firma-titulo">{TITULO_HOJA[quien]}</div>
            <div className="vista-firma-espacio" />
            <div className="vista-firma-pie">
              {nombre ? (
                <>
                  <div>{nombre}</div>
                  {cedula && <div>C.I.: {cedula}</div>}
                </>
              ) : (
                <span style={{ opacity: 0.6 }}>(nombre y C.I. a mano)</span>
              )}
            </div>
          </div>
          <div className="pie-formulario">
            <Popconfirm
              title={`¿Quitar el nombre y la cédula de la ${TITULO[quien].toLowerCase()}?`}
              okText="Quitar"
              cancelText="Volver"
              onConfirm={() => guardar(quien, '', '')}
              disabled={!actual}
            >
              <Button danger icon={<DeleteOutlined />} disabled={!actual}>
                Quitar
              </Button>
            </Popconfirm>
            <Button
              type="primary"
              icon={<SaveOutlined />}
              disabled={!listo}
              loading={guardando === quien}
              onClick={() => guardar(quien, nombre, cedula)}
            >
              Guardar
            </Button>
          </div>
        </Space>
      </Card>
    )
  }

  return (
    <Card
      title={<TituloWidget icono={<EditOutlined />}>Firmas de la orden de trabajo</TituloWidget>}
    >
      <Typography.Paragraph>
        El nombre y la cédula que se escriben aquí salen impresos bajo la línea de firma en todas
        las órdenes de trabajo. Cuando cambie el supervisor o el jefe, se escribe el nuevo y se
        guarda. Al imprimir una orden, se pueden cambiar sobre la hoja solo para esa vez.
      </Typography.Paragraph>
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 12 }} />}
      <Space direction="vertical" size={16} style={{ width: '100%', maxWidth: 640 }}>
        {tarjeta('supervisor')}
        {tarjeta('jefe')}
      </Space>
    </Card>
  )
}

export default FirmasOrden
