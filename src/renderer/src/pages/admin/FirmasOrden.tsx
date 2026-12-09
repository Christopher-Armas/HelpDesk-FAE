import BotonConAyuda from '../../components/BotonConAyuda'
import { useEffect, useMemo, useState } from 'react'
import { Alert, App as AntApp, Card, Input, Space, Typography } from 'antd'
import { DeleteOutlined, EditOutlined, IdcardOutlined, SaveOutlined } from '@ant-design/icons'
import TituloWidget from '../../components/TituloWidget'
import { limpiarError } from '../../utils/formato'
import { revisarCedula } from '../../utils/cedula'
import { FIRMAS_VACIAS } from '../../utils/firmas'
import type { FirmaInforme, FirmasOrden as Firmas, Persona } from '../../../../shared/tipos'
import CampoCedula from '../../components/CampoCedula'

// Firmas de la orden de trabajo (059 y 060): el grado y nombre y la C.I. del supervisor y del jefe
// de departamento salen impresos bajo su linea de firma en todas las ordenes. Cambian cada varios
// meses: se escriben una vez aqui. En la hoja se pueden cambiar solo para una impresion (desde
// el 2026-11-25). "Quitar" deja el recuadro para firmar a mano.

type Quien = 'supervisor' | 'jefe'

// Desde el 2026-11-30 (especificacion UX): cada pie de firma usa el buscador de personas (cedula o
// apellidos, con [Usar persona]); al elegir, se llenan el grado abreviado como en el escalafon
// ("CRNL.") con el nombre y la cedula. Se pueden seguir corrigiendo a mano (por ejemplo, un civil).
// Supervisor y jefe van lado a lado.
const firmaDe = (p: Pick<Persona, 'grado' | 'nombres'>): string =>
  (p.grado && p.grado !== 'SINDE' ? `${p.grado}. ${p.nombres}` : p.nombres).toUpperCase()
const TITULO: Record<Quien, string> = {
  supervisor: 'Pie de firma: Supervisor',
  jefe: 'Pie de firma: Jefe de Departamento'
}

function FirmasOrden(): React.JSX.Element {
  const { message, modal } = AntApp.useApp()
  const [guardadas, setGuardadas] = useState<Firmas | null>(null)
  const [texto, setTexto] = useState<Firmas>(FIRMAS_VACIAS)
  const [guardando, setGuardando] = useState<Quien | null>(null)
  const [error, setError] = useState('')
  // Al elegir a una persona en el buscador se llenan su nombre con grado y su cedula (estables
  // para el buscador)
  const alPersona = useMemo(
    () =>
      Object.fromEntries(
        (['supervisor', 'jefe'] as Quien[]).map((quien) => [
          quien,
          (p: Persona | null): void => {
            if (p) setTexto((t) => ({ ...t, [quien]: firmaDe(p), [`${quien}Ci`]: p.cedula }))
          }
        ])
      ) as Record<Quien, (p: Persona | null) => void>,
    []
  )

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
        <Space direction="vertical" size={8} style={{ width: '100%' }}>
          <Typography.Text strong>Buscar persona (cédula o apellidos)</Typography.Text>
          <CampoCedula onPersona={alPersona[quien]} enfocar={false} />
          <Typography.Text strong style={{ marginTop: 8 }}>
            Grado y nombre para la firma
          </Typography.Text>

          <Input
            prefix={<EditOutlined />}
            placeholder="Ej.: TCRN. PÉREZ LÓPEZ JUAN"
            value={texto[quien]}
            maxLength={150}
            onChange={(e) => setTexto((t) => ({ ...t, [quien]: e.target.value }))}
            onPressEnter={() => listo && guardar(quien, nombre, cedula)}
          />

          <Input
            prefix={<IdcardOutlined />}
            placeholder="Cédula (10 números)"
            value={texto[ci]}
            maxLength={10}
            inputMode="numeric"
            status={cedulaMal ? 'error' : undefined}
            onChange={(e) => {
              const c = e.target.value.replace(/\D/g, '').slice(0, 10)
              setTexto((t) => ({ ...t, [ci]: c }))
              // Al completar una cedula valida se cargan el grado y el nombre del escalafon, como
              // en la hoja (2026-12-09)
              if (c.length === 10 && revisarCedula(c).valida) {
                window.api
                  .buscarPersona(c)
                  .then((p) => {
                    if (p) setTexto((t) => (t[ci] === c ? { ...t, [quien]: firmaDe(p) } : t))
                  })
                  .catch(() => undefined)
              }
            }}
            onPressEnter={() => listo && guardar(quien, nombre, cedula)}
            style={{ maxWidth: 260 }}
          />

          {cedulaMal && (
            <Typography.Text type="danger" style={{ fontSize: 12 }}>
              {motivoCedula}
            </Typography.Text>
          )}
          <div className="pie-formulario">
            {/* Confirmacion en ventana (2026-12-03): el Popconfirm se dibujaba fuera de la pantalla */}
            <BotonConAyuda
              ayuda="Quita el nombre y la cédula guardados para esta firma. Se pedirá confirmar."
              danger
              icon={<DeleteOutlined />}
              disabled={!actual}
              onClick={() =>
                modal.confirm({
                  title: `¿Quitar el nombre y la cédula de la ${TITULO[quien].toLowerCase()}?`,
                  okText: 'Quitar',
                  cancelText: 'Volver',
                  okButtonProps: { danger: true },
                  onOk: () => guardar(quien, '', '')
                })
              }
            >
              Quitar
            </BotonConAyuda>
            <BotonConAyuda
              ayuda={
                'Guarda el nombre y la cédula de esta firma para que aparezcan en las próximas órdenes de trabajo.'
              }
              type="primary"
              icon={<SaveOutlined />}
              disabled={!listo}
              loading={guardando === quien}
              onClick={() => guardar(quien, nombre, cedula)}
            >
              Guardar
            </BotonConAyuda>
          </div>
        </Space>
      </Card>
    )
  }

  return (
    <Card
      title={
        <TituloWidget
          icono={<EditOutlined />}
          ayuda="Al imprimir una orden se pueden cambiar sobre la hoja solo para esa vez. Con Quitar, el recuadro queda en blanco para escribir el nombre a mano."
        >
          Pies de firma de la orden de trabajo
        </TituloWidget>
      }
    >
      <Typography.Paragraph>
        Defina el grado, nombre y cédula predeterminados para los pies de firma al imprimir o
        exportar órdenes de trabajo (para firma física o FirmaEC).
      </Typography.Paragraph>
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 12 }} />}
      <div className="firmas-lado-a-lado">
        {tarjeta('supervisor')}
        {tarjeta('jefe')}
      </div>
      <FirmaInformeTecnico />
    </Card>
  )
}

// Firma del informe tecnico (080, 2026-12-09): el grado, nombre y cargo de quien firma, guardados una
// vez aqui; salen solos en cada informe tecnico y en el informe se pueden cambiar solo para esa vez.
// El numero del informe no se toca: lo pone la base (046).
function FirmaInformeTecnico(): React.JSX.Element {
  const { message } = AntApp.useApp()
  const [guardada, setGuardada] = useState<FirmaInforme | null>(null)
  const [texto, setTexto] = useState<FirmaInforme>({ nombre: '', grado: '', cargo: '' })
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    window.api
      .firmaInforme()
      .then((f) => {
        setGuardada(f)
        setTexto({ ...f, cargo: f.cargo || 'Técnico Dpto. TIC DIRACE.' })
      })
      .catch(() => setGuardada({ nombre: '', grado: '', cargo: '' }))
  }, [])

  const limpio: FirmaInforme = {
    nombre: texto.nombre.trim().toUpperCase(),
    grado: texto.grado.trim().toUpperCase(),
    cargo: texto.cargo.trim()
  }
  const cambiado =
    !!guardada &&
    (limpio.nombre !== guardada.nombre ||
      limpio.grado !== guardada.grado ||
      limpio.cargo !== guardada.cargo)

  async function guardar(datos: FirmaInforme): Promise<void> {
    setGuardando(true)
    try {
      const f = await window.api.guardarFirmaInforme(datos)
      setGuardada(f)
      setTexto({ ...f, cargo: f.cargo || 'Técnico Dpto. TIC DIRACE.' })
      message.success(f.nombre ? 'Guardado: saldrá en los informes técnicos' : 'Quitado')
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Card size="small" title="Pie de firma: Informe técnico" style={{ marginTop: 16 }}>
      <Space direction="vertical" size={8} style={{ width: '100%' }}>
        <Typography.Text strong>Buscar persona (cédula o apellidos)</Typography.Text>
        <CampoCedula
          enfocar={false}
          onPersona={(p) => {
            if (p)
              setTexto((t) => ({
                ...t,
                nombre: p.nombres.toUpperCase(),
                grado: p.grado && p.grado !== 'SINDE' ? `${p.grado}.` : ''
              }))
          }}
        />
        <Input
          addonBefore="Grado"
          placeholder="Ej.: SGOS."
          value={texto.grado}
          maxLength={150}
          onChange={(e) => setTexto((t) => ({ ...t, grado: e.target.value }))}
          style={{ maxWidth: 260 }}
        />
        <Input
          addonBefore="Nombre"
          placeholder="Ej.: PÉREZ LÓPEZ JUAN"
          value={texto.nombre}
          maxLength={150}
          onChange={(e) => setTexto((t) => ({ ...t, nombre: e.target.value }))}
        />
        <Input
          addonBefore="Cargo"
          placeholder="Ej.: Técnico Dpto. TIC DIRACE."
          value={texto.cargo}
          maxLength={150}
          onChange={(e) => setTexto((t) => ({ ...t, cargo: e.target.value }))}
        />
        <div className="pie-formulario">
          <BotonConAyuda
            ayuda="Quita la firma guardada: el informe técnico la pedirá escrita."
            danger
            icon={<DeleteOutlined />}
            disabled={!guardada?.nombre}
            onClick={() => void guardar({ nombre: '', grado: '', cargo: '' })}
          >
            Quitar
          </BotonConAyuda>
          <BotonConAyuda
            ayuda="Guarda el grado, nombre y cargo para que salgan solos en los próximos informes técnicos."
            type="primary"
            icon={<SaveOutlined />}
            disabled={!cambiado || !limpio.nombre}
            loading={guardando}
            onClick={() => void guardar(limpio)}
          >
            Guardar
          </BotonConAyuda>
        </div>
      </Space>
    </Card>
  )
}

export default FirmasOrden
