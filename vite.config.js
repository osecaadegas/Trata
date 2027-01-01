import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

// Em produção é o vercel.json que faz isto.
const pontoRoute = (server) => {
  server.middlewares.use((req, _res, next) => {
    if (/^\/pica-ponto(?:\?|$)/.test(req.url)) req.url = req.url.replace('/pica-ponto', '/pica-ponto.html')
    next()
  })
}
const page = (file) => fileURLToPath(new URL(file, import.meta.url))

export default defineConfig({
  plugins: [react(), { name: 'pica-ponto-route', configureServer: pontoRoute, configurePreviewServer: pontoRoute }],
  resolve: { alias: { '@crm': page('./src/crm') } },
  build: { rollupOptions: { input: { main: page('./index.html'), ponto: page('./pica-ponto.html') } } },
  server: {
    port: 3000,
    open: true
  }
})
