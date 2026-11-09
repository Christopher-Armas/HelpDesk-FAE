import { useEffect, useState } from 'react'
import { Alert, Radio, Space, Tag, Typography } from 'antd'
import { DesktopOutlined } from '@ant-design/icons'
import type { Equipo } from '../../../shared/tipos'
import { normalizarCodigo } from '../../../shared/inventario'

// Altas, paso 2 (Control de equipos, fase 2): los equipos a cargo del solicitante según el inventario
// (migración 033). Con un clic se elige el que trae y se llena su código. Si el código se escribe o
// se escanea a mano, se dice de quién es ese equipo en el inventario.
// Sin inventario cargado no estorba: solo se escribe el código como antes.

interface Props {
  cedula: string
  // El código escrito en "Código del equipo"
  codigo: string
  alElegir: (equipo: Equipo) => void
}

const descripcion = (e: Equipo): string =>
  [e.marca, e.modelo].filter(Boolean).join(' ') || e.nombre || 'Equipo'

function EquiposDePersona({ cedula, codigo, alElegir }: Props): React.JSX.Element | null {
  // null mientras se cargan
  const [equipos, setEquipos] = useState<{ cedula: string; lista: Equipo[] } | null>(null)
  // De quién es el código escrito, si no es de la persona
  const [ajeno, setAjeno] = useState<{ codigo: string; equipo: Equipo | null } | null>(null)

  useEffect(() => {
    let vigente = true
    window.api
      .equiposDePersona(cedula)
      .then((lista) => vigente && setEquipos({ cedula, lista }))
      .catch(() => vigente && setEquipos({ cedula, lista: [] }))
    return () => {
      vigente = false
    }
  }, [cedula])

  const lista = equipos?.cedula === cedula ? equipos.lista : []
  const buscado = normalizarCodigo(codigo)
  const elegido = lista.find((e) => e.codigo === buscado)

  // El código escrito a mano: se busca en el inventario un momento después de dejar de escribir
  useEffect(() => {
    if (!buscado || elegido || /^S\/?N$/.test(buscado)) return
    let vigente = true
    const espera = setTimeout(() => {
      window.api
        .equipoPorCodigo(buscado)
        .then((equipo) => vigente && setAjeno({ codigo: buscado, equipo }))
        .catch(() => {})
    }, 400)
    return () => {
      vigente = false
      clearTimeout(espera)
    }
  }, [buscado, elegido])

  const deOtro = !elegido && ajeno?.codigo === buscado ? ajeno : null

  return (
    <>
      {lista.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <Typography.Text strong>
            <DesktopOutlined /> Equipos a su cargo ({lista.length})
          </Typography.Text>
          <Typography.Text type="secondary">
            {' '}
            Elija el que trae, o escriba otro código.
          </Typography.Text>
          <Radio.Group
            value={elegido?.codigo}
            onChange={(e) => {
              const equipo = lista.find((x) => x.codigo === e.target.value)
              if (equipo) alElegir(equipo)
            }}
            style={{ display: 'block', marginTop: 8 }}
          >
            <Space direction="vertical" style={{ width: '100%' }}>
              {lista.map((e) => (
                <Radio key={e.codigo} value={e.codigo}>
                  <b style={{ fontFamily: 'Consolas, "Courier New", monospace' }}>{e.codigo}</b>{' '}
                  {descripcion(e)}
                  {e.serial && (
                    <Typography.Text type="secondary"> · serie {e.serial}</Typography.Text>
                  )}
                  {e.ubicacion && <Tag style={{ marginLeft: 8 }}>{e.ubicacion}</Tag>}
                </Radio>
              ))}
            </Space>
          </Radio.Group>
        </div>
      )}
      {deOtro &&
        (deOtro.equipo ? (
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 12 }}
            title={`El equipo ${deOtro.codigo} (${descripcion(deOtro.equipo)}) está a cargo de ${
              deOtro.equipo.responsable ?? 'nadie todavía'
            }, ${deOtro.equipo.reparto}.`}
            description="Puede registrarlo igual (por ejemplo, si lo trae un compañero). Revise que el código esté bien escrito."
          />
        ) : (
          <Typography.Paragraph type="secondary" style={{ marginTop: -8 }}>
            El código {deOtro.codigo} no está en el inventario.
          </Typography.Paragraph>
        ))}
    </>
  )
}

export default EquiposDePersona
