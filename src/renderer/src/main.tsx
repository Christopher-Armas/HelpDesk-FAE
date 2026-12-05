import './assets/main.css'
import './assets/relieve.css'
import './assets/oscuro.css'
import './assets/botones.css'
import './assets/marco.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import dayjs from 'dayjs'
import 'dayjs/locale/es'
import App from './App'

// Fechas en espanol en toda la app ("noviembre de 2026", no "November de 2026")
dayjs.locale('es')

// Errores de la pantalla que no atrapo nadie: quedan en el registro de errores de la PC (2026-11-19)
window.addEventListener('error', (e) => {
  const err = e.error as Error | undefined
  const donde = (err?.stack ?? '').split('\n').slice(1, 4).join(' ')
  window.api.anotarErrorPantalla(
    window.location.hash,
    err ? `${err.name}: ${err.message} ${donde}` : e.message
  )
})
window.addEventListener('unhandledrejection', (e) => {
  const err = e.reason as Error | undefined
  window.api.anotarErrorPantalla(
    window.location.hash,
    err instanceof Error ? `${err.name}: ${err.message}` : String(e.reason)
  )
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
