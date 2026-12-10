import { useEffect, useState } from 'react'
import { Alert, App, Input, Select, Space, Table, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { DirectoriaDeUnidad, RevisionCargaInventario } from '../../../../../shared/tipos'
import { limpiarError } from '../../../utils/formato'

// Lo que el administrador decide antes de aplicar una carga del parque (085, carga inteligente):
// - Responsables por confirmar: el nombre del archivo dio otro grado, otro reparto, varias personas
//   o un nombre parecido. Se elige una de las personas posibles o se deja sin responsable.
// - Unidades del archivo que no son una directoria conocida del reparto ("EDUCACION MILITAR"): se
//   crea una directoria propia del reparto con la abreviatura propuesta (se puede cambiar), se usa una
//   que ya existe o no se pone.
// - Cuantos equipos entran sin identificar (sin codigo, serie, MAC, nombre ni IP).
// La decision de las directorias va a la pantalla (alCambiar) y se manda al aplicar.

type Dudoso = RevisionCargaInventario['dudosos'][number]
type Unidad = RevisionCargaInventario['unidades'][number]

// Como se escribe una directoria: solo letras, hasta 10 (migraciones 015 y 016)
const FORMA = /^[A-ZÁÉÍÓÚÜÑ]{2,}( [A-ZÁÉÍÓÚÜÑ]+)*$/
const valida = (nombre: string): boolean => FORMA.test(nombre) && nombre.length <= 10

// Lo elegido para cada unidad: 'crear' con su nombre, el id de una directoria o 'nada'
type Eleccion = { tipo: 'crear'; nombre: string } | { tipo: 'usar'; id: number } | { tipo: 'nada' }

function RevisionCarga({
  carga,
  alCambiar
}: {
  carga: number
  // Las directorias decididas y si todas estan bien escritas
  alCambiar: (directorias: DirectoriaDeUnidad[], listas: boolean) => void
}): React.JSX.Element | null {
  const { message } = App.useApp()
  const [revision, setRevision] = useState<RevisionCargaInventario | null>(null)
  const [error, setError] = useState('')
  const [elegidas, setElegidas] = useState<Record<number, string | null>>({})
  const [guardando, setGuardando] = useState<number | null>(null)
  const [eleccion, setEleccion] = useState<Record<string, Eleccion>>({})

  useEffect(() => {
    let vigente = true
    window.api
      .revisarCargaInventario(carga)
      .then((r) => {
        if (!vigente) return
        setRevision(r)
        setElegidas(Object.fromEntries(r.dudosos.map((d) => [d.fila, d.elegida])))
        // Lo propuesto: la directoria propia que ya se llama asi o crearla con la abreviatura
        setEleccion(
          Object.fromEntries(
            r.unidades.map((u): [string, Eleccion] => {
              const ya = r.directorias.find((d) => d.propia && d.nombre === u.propuesta)
              if (ya) return [u.texto, { tipo: 'usar', id: ya.id }]
              return [
                u.texto,
                valida(u.propuesta) ? { tipo: 'crear', nombre: u.propuesta } : { tipo: 'nada' }
              ]
            })
          )
        )
      })
      .catch((err) => vigente && setError(limpiarError(err)))
    return () => {
      vigente = false
    }
  }, [carga])

  // Cada cambio de las directorias se avisa a la pantalla
  useEffect(() => {
    if (!revision) return
    const decididas: DirectoriaDeUnidad[] = []
    let listas = true
    for (const u of revision.unidades) {
      const e = eleccion[u.texto]
      if (!e || e.tipo === 'nada') continue
      if (e.tipo === 'usar') decididas.push({ texto: u.texto, directoriaId: e.id })
      else if (valida(e.nombre)) decididas.push({ texto: u.texto, nombre: e.nombre })
      else listas = false
    }
    alCambiar(decididas, listas)
  }, [revision, eleccion, alCambiar])

  async function elegir(d: Dudoso, cedula: string | null): Promise<void> {
    setGuardando(d.fila)
    try {
      await window.api.elegirResponsableInventario(carga, d.fila, cedula)
      setElegidas((e) => ({ ...e, [d.fila]: cedula }))
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setGuardando(null)
    }
  }

  if (error) return <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />
  if (!revision) return null

  const columnasDudosos: ColumnsType<Dudoso> = [
    { title: 'Fila', dataIndex: 'fila', width: 70 },
    {
      title: 'En el archivo',
      dataIndex: 'texto',
      width: 260,
      render: (t: string | null) => t ?? '-'
    },
    {
      title: 'Responsable',
      key: 'responsable',
      render: (_v, d) => (
        <Select
          style={{ width: '100%', maxWidth: 560 }}
          allowClear
          placeholder="Sin responsable (se asigna después)"
          aria-label={`Responsable de la fila ${d.fila}`}
          loading={guardando === d.fila}
          disabled={guardando !== null}
          value={elegidas[d.fila] ?? undefined}
          onChange={(v: string | undefined) => elegir(d, v ?? null)}
          options={d.candidatos.map((c) => ({
            value: c.cedula,
            label: `${c.nombre} · ${c.motivo}`
          }))}
        />
      )
    }
  ]

  const opcionesDirectoria = (u: Unidad): { value: string; label: string }[] => [
    { value: 'crear', label: `Crear directoría nueva del reparto` },
    ...revision.directorias.map((d) => ({
      value: String(d.id),
      label: d.propia ? `${d.nombre} (del reparto)` : `${d.nombre} (general de la sede)`
    })),
    {
      value: 'nada',
      label: `No poner directoría a ${u.filas === 1 ? 'este equipo' : 'estos equipos'}`
    }
  ]

  const columnasUnidades: ColumnsType<Unidad> = [
    { title: 'En el archivo', dataIndex: 'texto', width: 280 },
    { title: 'Equipos', dataIndex: 'filas', width: 90, align: 'center' },
    {
      title: 'Directoría',
      key: 'directoria',
      render: (_v, u) => {
        const e = eleccion[u.texto] ?? { tipo: 'nada' }
        const valor = e.tipo === 'usar' ? String(e.id) : e.tipo
        const cambiar = (v: string): void =>
          setEleccion((x) => ({
            ...x,
            [u.texto]:
              v === 'crear'
                ? { tipo: 'crear', nombre: u.propuesta }
                : v === 'nada'
                  ? { tipo: 'nada' }
                  : { tipo: 'usar', id: Number(v) }
          }))
        return (
          <Space wrap>
            <Select
              style={{ width: 280 }}
              aria-label={`Directoría de ${u.texto}`}
              value={valor}
              onChange={cambiar}
              options={opcionesDirectoria(u)}
            />
            {e.tipo === 'crear' && (
              <Space direction="vertical" size={0}>
                <Input
                  style={{ width: 160 }}
                  maxLength={10}
                  aria-label={`Abreviatura de ${u.texto}`}
                  value={e.nombre}
                  status={valida(e.nombre) ? undefined : 'error'}
                  onChange={(ev) =>
                    setEleccion((x) => ({
                      ...x,
                      [u.texto]: { tipo: 'crear', nombre: ev.target.value.toUpperCase() }
                    }))
                  }
                />
                {!valida(e.nombre) && (
                  <Typography.Text type="danger" style={{ fontSize: 12 }}>
                    Solo letras, hasta 10
                  </Typography.Text>
                )}
              </Space>
            )}
          </Space>
        )
      }
    }
  ]

  return (
    <>
      {revision.sinIdentificar > 0 && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          title={`${revision.sinIdentificar} equipos no traen código del bien, serie, MAC, nombre ni IP: entran con su código TIC y quedan sin identificar. En otra carga se reconocen por su responsable, marca y procesador. Complete sus datos cuando pueda.`}
        />
      )}
      {revision.dudosos.length > 0 && (
        <>
          <Typography.Title level={5}>
            {`Responsables por confirmar (${revision.dudosos.length})`}
          </Typography.Title>
          <Typography.Paragraph type="secondary">
            El nombre del archivo coincide con otro grado, otro reparto, varias personas o un nombre
            parecido. Elija la persona correcta o déjelo vacío para asignarlo después en Equipos sin
            responsable.
          </Typography.Paragraph>
          <Table<Dudoso>
            rowKey="fila"
            size="small"
            dataSource={revision.dudosos}
            columns={columnasDudosos}
            pagination={false}
            style={{ marginBottom: 16 }}
          />
        </>
      )}
      {revision.unidades.length > 0 && (
        <>
          <Typography.Title level={5}>
            {`Directorías del archivo que no están en el catálogo (${revision.unidades.length})`}
          </Typography.Title>
          <Typography.Paragraph type="secondary">
            Las nuevas se crean como propias de este reparto, sin mezclarse con las de la sede.
            Revise la abreviatura propuesta o elija una directoría que ya existe.
          </Typography.Paragraph>
          <Table<Unidad>
            rowKey="texto"
            size="small"
            dataSource={revision.unidades}
            columns={columnasUnidades}
            pagination={false}
            style={{ marginBottom: 16 }}
          />
        </>
      )}
    </>
  )
}

export default RevisionCarga
