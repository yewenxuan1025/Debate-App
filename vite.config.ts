import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  return {
    base: env.VITE_BASE_PATH ?? '/debate-app/',
    plugins: [react()],
    build: {
      outDir: 'dist',
      sourcemap: false,
    },
  }
})
