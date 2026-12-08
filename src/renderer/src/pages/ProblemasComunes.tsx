import { useMemo, useState } from 'react'
import { Card, Collapse, Empty, Input, Tag, Typography } from 'antd'
import { QuestionCircleOutlined, SearchOutlined } from '@ant-design/icons'
import TituloWidget from '../components/TituloWidget'

// Problemas comunes (Ayuda, para todos; 2026-11-19, idea tomada de otro programa que trae su guia de
// "problemas comunes"): lo que suele pasar y que hacer, en palabras simples, para quien se queda con
// el sistema y no es tecnico. Cada solucion dice si la hace cualquiera o el administrador.
// Al agregar un problema: que los pasos sean los de la app de verdad (nombres de menu y botones).

type Quien = 'todos' | 'admin' | 'tics'

interface Problema {
  tema: string
  problema: string
  pasos: string[]
  quien: Quien
}

const QUIEN: Record<Quien, { texto: string; color: string }> = {
  todos: { texto: 'Lo puede hacer cualquiera', color: 'green' },
  admin: { texto: 'Lo hace el administrador', color: 'blue' },
  tics: { texto: 'Avisar a TICs', color: 'orange' }
}

const PROBLEMAS: Problema[] = [
  {
    tema: 'Entrar al sistema',
    problema: 'Dice "Demasiados intentos fallidos"',
    pasos: [
      'Después de 5 claves equivocadas seguidas, el usuario se bloquea 5 minutos.',
      'Espere los 5 minutos y entre con la clave correcta.',
      'Si no puede esperar, el administrador lo quita antes con "Desbloquear" (Administración, Cuentas del personal o Cuentas de TICs).',
      'Si no recuerda la clave, el administrador la restablece (siguiente problema).'
    ],
    quien: 'todos'
  },
  {
    tema: 'Entrar al sistema',
    problema: 'Olvidé mi clave',
    pasos: [
      'El administrador entra a Administración, Cuentas del personal o Cuentas de TICs.',
      'Busca a la persona y usa "Restablecer la clave". El sistema muestra una clave temporal una sola vez: anótela.',
      'La persona entra con esa clave temporal y crea su clave nueva.'
    ],
    quien: 'admin'
  },
  {
    tema: 'Entrar al sistema',
    problema: 'Hago doble clic en el HelpDesk y no se abre otra ventana',
    pasos: [
      'El HelpDesk ya está abierto: solo puede haber una ventana por PC.',
      'Búsquelo en la barra de tareas de Windows (abajo); al volver a abrirlo, se trae al frente solo.'
    ],
    quien: 'todos'
  },
  {
    tema: 'Conexión',
    problema: 'Aparece "Sin conexión con el servidor"',
    pasos: [
      'No cierre el HelpDesk: se reconecta solo cuando vuelve la red.',
      'Revise que el cable de red esté conectado y que haya internet o red en la oficina.',
      'Confirme que la PC servidor (donde está la base) esté encendida.',
      'Si en la PC servidor tampoco hay conexión y no se arregla al reiniciarla, la base puede estar dañada: en la pantalla de entrada de la PC servidor aparece "Restaurar el sistema".'
    ],
    quien: 'todos'
  },
  {
    tema: 'Conexión',
    problema: 'Todo está muy lento',
    pasos: [
      'Cierre los programas que no esté usando (navegador con muchas pestañas, Excel, etc.).',
      'Si sigue lento, cierre el HelpDesk y vuelva a abrirlo.',
      'Si pasa en todas las PCs a la vez, revise la PC servidor (que no esté sin espacio ni muy cargada).'
    ],
    quien: 'todos'
  },
  {
    tema: 'Personas y tickets',
    problema: 'La cédula no aparece al registrar un ticket',
    pasos: [
      'Use "¿No sabe la cédula? Buscar por nombre" y búsquela por sus apellidos.',
      'Si la persona es nueva en la unidad, el administrador actualiza el escalafón (Administración del sistema, Actualizar escalafón) con el Excel más reciente.'
    ],
    quien: 'todos'
  },
  {
    tema: 'Personas y tickets',
    problema: 'El equipo de la persona no aparece',
    pasos: [
      'En Altas, con la persona del ticket elegida, pulse "Registrar equipo nuevo" si el equipo no está en el sistema, o "Asignar equipo existente" si ya está.',
      'Al guardar vuelve a Altas: el ticket sigue como lo dejó y la lista de equipos ya está actualizada. Para corregir los datos de un equipo, use Inventario de equipos, Control de equipos.'
    ],
    quien: 'todos'
  },
  {
    tema: 'Excel e informes',
    problema: 'Dice "El archivo está abierto en otro programa"',
    pasos: ['Cierre ese archivo en Excel (revise la barra de tareas) y vuelva a intentar.'],
    quien: 'todos'
  },
  {
    tema: 'Excel e informes',
    problema:
      'El Excel del escalafón no se carga ("no se encontraron los títulos" o "le faltan columnas")',
    pasos: [
      'Abra el archivo en Excel y revise que la primera hoja tenga los títulos de las columnas (cédula, apellidos, nombres, grado...).',
      'Si viene de otro programa o tiene clave, use en Excel "Guardar como" y elija ".xlsx".',
      'Vuelva a cargarlo.'
    ],
    quien: 'admin'
  },
  {
    tema: 'Backup y restauración',
    problema: 'El botón de backup o de restaurar está gris',
    pasos: [
      'Entre a Administración del sistema, Backup y restauración y mire la "Revisión de esta PC": en rojo dice qué falta y cómo arreglarlo.',
      'Después de arreglarlo, pulse "Volver a revisar".',
      'Recuerde: solo funciona en la PC servidor.'
    ],
    quien: 'admin'
  },
  {
    tema: 'Backup y restauración',
    problema: 'Pulsé el botón y no aparece la ventana',
    pasos: [
      'Espere hasta 30 segundos: en PCs lentas tarda.',
      'Si no aparece, el HelpDesk lo dice y explica cómo abrirlo a mano.',
      'Revise también la barra de tareas: la ventana puede estar detrás.'
    ],
    quien: 'admin'
  },
  {
    tema: 'Backup y restauración',
    problema: 'La USB no aparece al hacer el backup externo',
    pasos: [
      'Conéctela antes de pulsar el botón y espere a que Windows la reconozca.',
      'Si no la detecta, el sistema pide elegir la carpeta: elija la USB o el disco externo.'
    ],
    quien: 'admin'
  },
  {
    tema: 'Actualizaciones',
    problema: 'Hay que pasar a una versión nueva del HelpDesk',
    pasos: [
      'TICs entrega el instalador nuevo (HelpDesk-TI-Instalador.exe).',
      'Ábralo en la PC y pulse "Actualizar" y luego "Instalar". Si el HelpDesk está abierto, se cierra solo.',
      'Se conservan la configuración, los datos y el registro de errores. No pide ninguna clave.'
    ],
    quien: 'todos'
  },
  {
    tema: 'Si algo falla',
    problema: 'Aparece "Algo falló en esta pantalla"',
    pasos: [
      'Pulse "Volver al inicio" e inténtelo otra vez.',
      'Si se repite, el administrador entra a Ayuda, Registro de errores, pulsa "Copiar reporte técnico" y lo manda por correo o mensaje.'
    ],
    quien: 'todos'
  },
  {
    tema: 'Si algo falla',
    problema: 'Los datos quedaron mal o se borró algo por error',
    pasos: [
      'No siga registrando: avise al administrador.',
      'El administrador puede recuperar el último respaldo (se sacan solos a las 10:00 y a las 13:30) en Administración del sistema, Backup y restauración.',
      'Lo registrado después de ese respaldo se vuelve a registrar con las órdenes de trabajo impresas.'
    ],
    quien: 'admin'
  }
]

const sinTildes = (t: string): string => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

function ProblemasComunes(): React.JSX.Element {
  const [buscar, setBuscar] = useState('')

  const temas = useMemo(() => {
    const b = sinTildes(buscar.trim())
    const visibles = PROBLEMAS.filter(
      (p) => !b || sinTildes([p.tema, p.problema, ...p.pasos].join(' ')).includes(b)
    )
    const porTema = new Map<string, Problema[]>()
    for (const p of visibles) porTema.set(p.tema, [...(porTema.get(p.tema) ?? []), p])
    return [...porTema.entries()]
  }, [buscar])

  return (
    <Card title={<TituloWidget icono={<QuestionCircleOutlined />}>Problemas comunes</TituloWidget>}>
      <Typography.Paragraph style={{ fontSize: 15 }}>
        Lo que suele pasar y qué hacer. Pulse el problema para ver los pasos.
      </Typography.Paragraph>

      <Input
        size="large"
        allowClear
        prefix={<SearchOutlined />}
        placeholder="Buscar: clave, conexión, Excel, USB..."
        value={buscar}
        onChange={(e) => setBuscar(e.target.value)}
        style={{ marginBottom: 16, maxWidth: 480 }}
      />

      {temas.length === 0 && (
        <Empty description="No hay nada con esa palabra. Pruebe con otra o avise a TICs." />
      )}
      {temas.map(([tema, problemas]) => (
        <div key={tema} style={{ marginBottom: 20 }}>
          <Typography.Title level={5}>{tema}</Typography.Title>
          <Collapse
            items={problemas.map((p) => ({
              key: p.problema,
              label: <span style={{ fontSize: 15 }}>{p.problema}</span>,
              extra: <Tag color={QUIEN[p.quien].color}>{QUIEN[p.quien].texto}</Tag>,
              children: (
                <ol style={{ margin: 0, paddingLeft: 22, fontSize: 15 }}>
                  {p.pasos.map((paso) => (
                    <li key={paso} style={{ marginBottom: 6 }}>
                      {paso}
                    </li>
                  ))}
                </ol>
              )
            }))}
          />
        </div>
      ))}
    </Card>
  )
}

export default ProblemasComunes
