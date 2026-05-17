import { defineConfig } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
  ],
  // Proxy de desarrollo: el navegador llama a `/api/newsletter` (mismo origen,
  // sin CORS) y Vite reenvía la petición a neubox.com desde el servidor, donde
  // CORS no aplica. Es solo para dev; en producción se necesita un proxy real.
  server: {
    proxy: {
      "/api/newsletter": {
        target: "https://neubox.com",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
})
