import BotonConAyuda from '../../../components/BotonConAyuda'
import { useState } from 'react'
import { Button, Popover, Select } from 'antd'
import { CalendarOutlined } from '@ant-design/icons'
import dayjs, { type Dayjs } from 'dayjs'

interface Props {
  value: [Dayjs, Dayjs]
  onChange: (fechas: [Dayjs, Dayjs]) => void
  style?: React.CSSProperties
  // Marcado en azul cuando las fechas salen del calendario y no de un atajo
  activo?: boolean
}

const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre'
]
const DIAS = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB']
// Primer ano que se ofrece: el HelpDesk empezo en 2026, se deja un ano antes por si acaso
const PRIMER_AÑO = 2025

// Calendario de "Otro periodo" en los reportes. Un solo mes a la
// vez, con el nombre del mes y el ano en una lista, en vez de dos meses con flechas, que
// confundian. Se elige con dos clics: primero el dia "desde" y luego el dia "hasta" (para un solo dia,
// dos clics en el mismo). A la izquierda, atajos (Hoy, Ayer, Esta semana...).
// Colores: el rango en azul y el dia de hoy en tomate (con marco tomate si es el desde o el hasta).
// Los dias futuros no se eligen: no hay tickets del futuro. Estilos .cal-* en main.css.
function RangoFechas({ value, onChange, style, activo = false }: Props): React.JSX.Element {
  const hoy = dayjs()
  const [abierto, setAbierto] = useState(false)
  // Mes que se ve en el calendario
  const [mes, setMes] = useState(value[1].startOf('month'))
  // Mientras se elige: el "desde" ya marcado, a la espera del "hasta"
  const [desde, setDesde] = useState<Dayjs | null>(null)
  const [encima, setEncima] = useState<Dayjs | null>(null)

  const atajos: { label: string; value: [Dayjs, Dayjs] }[] = [
    { label: 'Hoy', value: [hoy, hoy] },
    { label: 'Ayer', value: [hoy.subtract(1, 'day'), hoy.subtract(1, 'day')] },
    { label: 'Esta semana', value: [hoy.startOf('week'), hoy] },
    {
      label: 'Semana anterior',
      value: [hoy.subtract(1, 'week').startOf('week'), hoy.subtract(1, 'week').endOf('week')]
    },
    { label: 'Últimos 7 días', value: [hoy.subtract(6, 'day'), hoy] },
    { label: 'Últimos 30 días', value: [hoy.subtract(29, 'day'), hoy] }
  ]

  function terminar(a: Dayjs, b: Dayjs): void {
    const [inicio, fin] = a.isAfter(b) ? [b, a] : [a, b]
    onChange([inicio.startOf('day'), fin.endOf('day')])
    setDesde(null)
    setAbierto(false)
  }

  function elegir(dia: Dayjs): void {
    if (desde === null) setDesde(dia)
    else terminar(desde, dia)
  }

  // Rango que se pinta: el elegido, o mientras se elige, desde el "desde" hasta el dia bajo el mouse
  const [ini, fin] = desde
    ? [desde, encima ?? desde].sort((a, b) => a.valueOf() - b.valueOf())
    : value

  const primero = mes.startOf('month').startOf('week')
  // Solo las semanas que tiene el mes (4 a 6), para que el calendario no baje de mas
  const semanas = Math.ceil((mes.startOf('month').diff(primero, 'day') + mes.daysInMonth()) / 7)
  const dias = Array.from({ length: semanas * 7 }, (_, i) => primero.add(i, 'day'))
  const años = Array.from({ length: hoy.year() - PRIMER_AÑO + 1 }, (_, i) => PRIMER_AÑO + i)

  const calendario = (
    <div className="cal" onMouseLeave={() => setEncima(null)}>
      <div className="cal-atajos">
        {atajos.map((a) => (
          <button key={a.label} type="button" onClick={() => terminar(a.value[0], a.value[1])}>
            {a.label}
          </button>
        ))}
      </div>
      <div className="cal-cuerpo">
        {/* Desde y Hasta a la vista: se marca cual se esta eligiendo */}
        <div className="cal-elegidos">
          <div className={desde === null ? 'cal-elegido activo' : 'cal-elegido'}>
            <span>Desde</span>
            <b>{(desde ?? value[0]).format('DD/MM/YYYY')}</b>
          </div>
          <div className={desde !== null ? 'cal-elegido activo' : 'cal-elegido'}>
            <span>Hasta</span>
            <b>
              {desde === null
                ? value[1].format('DD/MM/YYYY')
                : encima
                  ? (encima.isBefore(desde, 'day') ? desde : encima).format('DD/MM/YYYY')
                  : 'Elija el día'}
            </b>
          </div>
        </div>
        {/* En una sola fila: mes anterior, el mes y el ano, mes siguiente */}
        <div className="cal-cabecera">
          <BotonConAyuda
            ayuda="Mes anterior"
            aria-label="Mes anterior"
            size="small"

            onClick={() => setMes(mes.subtract(1, 'month'))}
          >
            ‹
          </BotonConAyuda>
          <span className="cal-mes">{MESES[mes.month()]}</span>

          <Select
            size="small"
            value={mes.year()}
            onChange={(año) => {
              const nuevo = mes.year(año)
              setMes(nuevo.isAfter(hoy, 'month') ? hoy.startOf('month') : nuevo)
            }}
            options={años.map((a) => ({ value: a, label: a }))}
            style={{ width: 80 }}
          />

          <BotonConAyuda
            ayuda="Mes siguiente"
            aria-label="Mes siguiente"
            size="small"

            disabled={!mes.isBefore(hoy, 'month')}
            onClick={() => setMes(mes.add(1, 'month'))}
          >
            ›
          </BotonConAyuda>
        </div>
        <div className="cal-dias">
          {DIAS.map((d) => (
            <span key={d} className="cal-nombre-dia">
              {d}
            </span>
          ))}
          {dias.map((dia) => {
            const extremo = dia.isSame(ini, 'day') || dia.isSame(fin, 'day')
            const dentro = !dia.isBefore(ini, 'day') && !dia.isAfter(fin, 'day')
            const clases = [
              'cal-dia',
              !dia.isSame(mes, 'month') && 'fuera',
              dentro && 'dentro',
              extremo && 'extremo',
              dia.isSame(hoy, 'day') && 'hoy'
            ]
              .filter(Boolean)
              .join(' ')
            return (
              <button
                key={dia.valueOf()}
                type="button"
                className={clases}
                disabled={dia.isAfter(hoy, 'day')}
                onMouseEnter={() => setEncima(dia)}
                onClick={() => elegir(dia)}
              >
                {dia.date()}
                {/* Debajo del numero: cual es el desde y cual el hasta */}
                {extremo && (
                  <small className="cal-etiqueta">
                    {ini.isSame(fin, 'day') ? 'día' : dia.isSame(ini, 'day') ? 'desde' : 'hasta'}
                  </small>
                )}
              </button>
            )
          })}
        </div>
        <div className="cal-pie">
          <span>
            {desde
              ? `Desde el ${desde.format('DD/MM/YYYY')}. Ahora elija el día hasta.`
              : 'Elija el día desde y luego el día hasta. Para un solo día, dos clics en el mismo.'}
            <br />
            Hoy es{' '}
            <b>
              {new Intl.DateTimeFormat('es-EC', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric'
              }).format(hoy.toDate())}
            </b>
            .
          </span>
          <Button size="small" onClick={() => setMes(hoy.startOf('month'))}>
            Ir a hoy
          </Button>
        </div>
      </div>
    </div>
  )

  return (
    <Popover
      content={calendario}
      trigger="click"
      open={abierto}
      placement="bottomLeft"
      onOpenChange={(abrir) => {
        setAbierto(abrir)
        setDesde(null)
        if (abrir) setMes(value[1].startOf('month'))
      }}
    >
      <BotonConAyuda
        ayuda="Elegir fechas"
        type={activo ? 'primary' : 'default'}
        icon={<CalendarOutlined />}
        style={style}
      >
        Del {value[0].format('DD/MM/YYYY')} al {value[1].format('DD/MM/YYYY')}
      </BotonConAyuda>
    </Popover>
  )
}

export default RangoFechas
