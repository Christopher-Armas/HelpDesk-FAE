import { useEffect, useState } from 'react'
import { Alert, App as AntApp, Card, Input, Table, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { FileTextOutlined, SaveOutlined } from '@ant-design/icons'
import TituloWidget from '../../components/TituloWidget'
import BotonConAyuda from '../../components/BotonConAyuda'
import { limpiarError } from '../../utils/formato'
import type { SiglasInforme as Fila } from '../../../../shared/tipos'

// Siglas del informe tecnico de cada reparto (084, 2026-12-10). Salen solas en la hoja del informe
// de quien trabaja en ese reparto (se pueden cambiar en la hoja). El numero sigue la secuencia de
// las siglas en el ano. Si un reparto no tiene, quedan las primeras que se usen en un informe.
// Vacio y Guardar las quita.

const FORMA = /^[A-Z0-9]+(-[A-Z0-9]+)*$/

function SiglasInforme(): React.JSX.Element {
  const { message } = AntApp.useApp()
  const [filas, setFilas] = useState<Fila[]>([])
  // Lo escrito en cada reparto, por su id
  const [texto, setTexto] = useState<Record<number, string>>({})
  const [guardando, setGuardando] = useState<number | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [buscar, setBuscar] = useState('')

  useEffect(() => {
    window.api
      .siglasInforme()
      .then(setFilas)
      .catch((err) => setError(limpiarError(err)))
      .finally(() => setCargando(false))
  }, [])

  async function guardar(fila: Fila, siglas: string): Promise<void> {
    setGuardando(fila.id)
    try {
      const quedaron = await window.api.guardarSiglasInforme(fila.id, siglas)
      setFilas((todas) => todas.map((f) => (f.id === fila.id ? { ...f, siglas: quedaron } : f)))
      setTexto((t) => {
        const resto = { ...t }
        delete resto[fila.id]
        return resto
      })
      message.success(
        quedaron
          ? `Siglas de ${fila.reparto} guardadas: salen solas en sus informes`
          : `Siglas de ${fila.reparto} quitadas: se escribirán en la hoja del informe`
      )
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setGuardando(null)
    }
  }

  const columnas: ColumnsType<Fila> = [
    { title: 'Reparto', dataIndex: 'reparto', width: 160 },
    {
      title: 'Siglas del informe',
      key: 'siglas',
      render: (_v, f) => {
        const valor = texto[f.id] ?? f.siglas ?? ''
        const limpio = valor.trim().toUpperCase()
        const mal = limpio !== '' && (!FORMA.test(limpio) || limpio.length > 30)
        const cambiado = limpio !== (f.siglas ?? '')
        return (
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <div style={{ flex: 1, maxWidth: 260 }}>
              <Input
                value={valor}
                placeholder="Sin siglas"
                maxLength={30}
                status={mal ? 'error' : undefined}
                aria-label={`Siglas del informe de ${f.reparto}`}
                onChange={(e) => setTexto((t) => ({ ...t, [f.id]: e.target.value.toUpperCase() }))}
                onPressEnter={() => cambiado && !mal && void guardar(f, limpio)}
              />
              {mal && (
                <Typography.Text type="danger" style={{ fontSize: 12 }}>
                  Solo letras, números y guiones, como FA-JI-H
                </Typography.Text>
              )}
            </div>
            <BotonConAyuda
              ayuda={
                limpio
                  ? 'Guarda las siglas: salen solas en los informes de quien trabaja en este reparto.'
                  : 'Quita las siglas: se escribirán en la hoja de cada informe.'
              }
              icon={<SaveOutlined />}
              disabled={!cambiado || mal || guardando !== null}
              loading={guardando === f.id}
              onClick={() => guardar(f, limpio)}
            >
              Guardar
            </BotonConAyuda>
          </div>
        )
      }
    },
    {
      title: 'Así sale el número',
      key: 'ejemplo',
      width: 240,
      render: (_v, f) =>
        f.siglas ? (
          `${f.siglas}-${new Date().getFullYear()}-____-O`
        ) : (
          <Typography.Text type="secondary">Se escriben en la hoja</Typography.Text>
        )
    }
  ]

  const filtro = buscar.trim().toUpperCase()
  const vistas = filtro
    ? filas.filter((f) => f.reparto.includes(filtro) || (f.siglas ?? '').includes(filtro))
    : filas

  return (
    <Card
      title={
        <TituloWidget
          icono={<FileTextOutlined />}
          ayuda="Las siglas salen solas en la hoja del informe de quien trabaja en ese reparto y se pueden cambiar ahí. El número sigue la secuencia de las siglas en el año: sin informes con esas siglas empieza en 0001. El reparto de trabajo de cada cuenta se asigna en Cuentas de TICs."
        >
          Siglas del informe técnico
        </TituloWidget>
      }
    >
      <Typography.Paragraph>
        Escriba las siglas de cada reparto, por ejemplo FA-JI-H. Salen solas en la hoja del informe
        de quien trabaja en ese reparto. Si un reparto no tiene, quedan guardadas las primeras que
        se usen en un informe.
      </Typography.Paragraph>
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 12 }} />}
      <Input.Search
        placeholder="Buscar reparto o siglas"
        allowClear
        style={{ maxWidth: 320, marginBottom: 12 }}
        onChange={(e) => setBuscar(e.target.value)}
      />
      <Table
        rowKey="id"
        size="small"
        loading={cargando}
        columns={columnas}
        dataSource={vistas}
        pagination={false}
      />
    </Card>
  )
}

export default SiglasInforme
