import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base relativa: funciona en https://<usuario>.github.io/<repo>/ sin configurar nada
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  // compila para navegadores algo más antiguos (p. ej. Chromebooks sin actualizar)
  build: { target: ['es2019', 'chrome80', 'safari13', 'firefox78'] },
})
