import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages sirve el sitio en https://<usuario>.github.io/pronta-app/
export default defineConfig({
  base: process.env.VITE_BASE ?? '/pronta-app/',
  plugins: [react()],
})
