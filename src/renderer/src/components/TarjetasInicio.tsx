import type { ComponentType, ReactNode } from 'react'
import { Button } from 'antd'
import { FileAddOutlined, ReloadOutlined } from '@ant-design/icons'
import EtiquetaConAyuda from './EtiquetaConAyuda'
import '../pages/Inicio.css'

// Piezas comunes del Inicio (2026-12-02): la misma portada y las mismas tarjetas para el
// administrador, el tecnico y el solicitante; cada uno con sus cifras.

export type TarjetaInicio = {
  clave: string
  icono?: ComponentType
  // Dibujo en vez del icono: la tarjeta es blanca, como los cuadros del Informe tecnico. Con cifra, la
  // cifra sigue a la izquierda y el dibujo va a la derecha.
  imagen?: string
  // Sin cifra (pantalla de Administracion): solo el icono y el nombre
  cifra?: number
  nombre: string
  detalle?: string
  // Resaltada en rojo suave cuando hay algo (atrasados, prioritarios)
  alerta?: boolean
  // La opcion principal de la pantalla: mas ancha y con letra mas grande. Va primera.
  principal?: boolean
  // Tarjeta que filtra la lista de abajo (Cuentas del personal): si es el filtro puesto
  elegida?: boolean
  // Sin destino, la tarjeta solo informa (no es un boton)
  ir?: () => void
}

type PropsPortada = {
  nombre: string
  rol: string
  // Sin estos, la portada no lleva botones (Administracion)
  textoNuevo?: string
  alNuevo?: () => void
  alActualizar?: () => void
  // Titulo en lugar de "MESA DE AYUDA"
  titulo?: string
}

export function PortadaInicio({
  nombre,
  rol,
  textoNuevo,
  alNuevo,
  alActualizar,
  titulo = 'MESA DE AYUDA'
}: PropsPortada): React.JSX.Element {
  return (
    <header className="inicio-portada">
      <div className="inicio-portada-titulo">
        {titulo} <span className="inicio-portada-color">FAE</span>
      </div>
      <div className="inicio-portada-quien">
        {nombre} · {rol}
      </div>
      {alNuevo && alActualizar && (
        <div className="inicio-portada-acciones">
          <Button
            className="inicio-boton-nuevo"
            type="primary"
            icon={<FileAddOutlined />}
            onClick={alNuevo}
          >
            {textoNuevo}
          </Button>
          <Button className="inicio-boton-claro" icon={<ReloadOutlined />} onClick={alActualizar}>
            Actualizar cifras
          </Button>
        </div>
      )}
    </header>
  )
}

export function GrupoTarjetas({
  titulo,
  ayuda,
  tarjetas,
  tono = 'normal'
}: {
  titulo: string
  ayuda?: string
  tarjetas: TarjetaInicio[]
  tono?: 'normal' | 'equipos'
}): React.JSX.Element {
  return (
    <section className="inicio-seccion" data-tono={tono} aria-label={titulo}>
      <h2 className="inicio-seccion-titulo">
        <EtiquetaConAyuda ayuda={ayuda}>{titulo}</EtiquetaConAyuda>
      </h2>
      <div className="inicio-tarjetas">
        {tarjetas.map(
          ({
            clave,
            icono: Icono,
            imagen,
            cifra,
            nombre,
            detalle,
            alerta,
            principal,
            elegida,
            ir
          }) => {
            const clase = `inicio-tarjeta${alerta ? ' inicio-tarjeta-alerta' : ''}${principal ? ' inicio-tarjeta-principal' : ''}${!imagen ? '' : cifra === undefined ? ' inicio-tarjeta-dibujo' : ' inicio-tarjeta-cifra-dibujo'}${elegida ? ' inicio-tarjeta-elegida' : ''}${ir ? '' : ' inicio-tarjeta-fija'}`
            const contenido: ReactNode = (
              <>
                {cifra === undefined ? (
                  // Sin cifra: el icono grande arriba, en su lugar
                  <span className="inicio-tarjeta-icono-grande" aria-hidden>
                    {imagen ? <img src={imagen} alt="" draggable={false} /> : Icono && <Icono />}
                  </span>
                ) : (
                  <span className="inicio-tarjeta-arriba">
                    <span className="inicio-tarjeta-cifra">{cifra}</span>
                    <span className="inicio-tarjeta-icono" aria-hidden>
                      {imagen ? <img src={imagen} alt="" draggable={false} /> : Icono && <Icono />}
                    </span>
                  </span>
                )}
                <span className="inicio-tarjeta-nombre">{nombre}</span>
                {detalle && <span className="inicio-tarjeta-detalle">{detalle}</span>}
              </>
            )
            return ir ? (
              <button
                key={clave}
                type="button"
                className={clase}
                aria-pressed={elegida}
                onClick={ir}
              >
                {contenido}
              </button>
            ) : (
              <div key={clave} className={clase}>
                {contenido}
              </div>
            )
          }
        )}
      </div>
    </section>
  )
}

// Estado de carga o error, igual en los tres
export function EstadoCifras({ cargado, error }: { cargado: boolean; error: string }): ReactNode {
  if (error)
    return (
      <p className="inicio-error" role="alert">
        No se pudieron leer las cifras: {error}
      </p>
    )
  return cargado ? null : <p role="status">Cargando el resumen...</p>
}
