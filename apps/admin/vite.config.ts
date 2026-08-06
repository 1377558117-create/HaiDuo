import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5_173,
    strictPort: true
  },
  preview: {
    port: 4_173,
    strictPort: true
  }
})
