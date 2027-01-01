import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { garantirChavePublicaSegura } from './src/config/chavePublicaMp.js'
import { aplicarDiagnosticoEnv } from './src/config/diagnosticoEnv.js'

// https://vite.dev/config/
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), '')
  garantirChavePublicaSegura(env.VITE_MP_PUBLIC_KEY || process.env.VITE_MP_PUBLIC_KEY || '')
  if (command === 'build') {
    aplicarDiagnosticoEnv({ processEnv: process.env, envArquivo: env })
  }

  return {
    plugins: [react()],
  }
})
