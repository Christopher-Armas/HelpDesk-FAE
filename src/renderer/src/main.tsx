import './assets/main.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import dayjs from 'dayjs'
import 'dayjs/locale/es'
import App from './App'

// Fechas en español en toda la app ("noviembre de 2026", no "November de 2026")
dayjs.locale('es')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
