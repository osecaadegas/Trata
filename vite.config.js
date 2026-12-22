import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@crm': fileURLToPath(new URL('./src/crm', import.meta.url)) } },
  server: {
    port: 3000,
    open: true
  }
})
