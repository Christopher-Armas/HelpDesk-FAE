import { resolve } from 'path'
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // En el instalado el codigo va comprimido y sin mapas: si alguien lo abre, ve lo minimo
  main: { build: { minify: true, sourcemap: false } },
  preload: { build: { minify: true, sourcemap: false } },
  renderer: {
    build: { minify: true, sourcemap: false },
    // Los console.log no quedan en el instalado (solo se quitan al comprimir)
    esbuild: { pure: ['console.log', 'console.debug'] },
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src')
      }
    },
    plugins: [react()]
  }
})
