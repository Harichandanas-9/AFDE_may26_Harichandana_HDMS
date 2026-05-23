import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Proxy all /api requests -> FastAPI backend at :8000
      // The API service uses http://localhost:8000 directly (no /api prefix),
      // so CORS is handled by the FastAPI CORS middleware instead.
    },
  },
})
