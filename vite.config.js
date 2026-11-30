import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base relativa: funciona en https://<usuario>.github.io/<repo>/ sin configurar nada
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
