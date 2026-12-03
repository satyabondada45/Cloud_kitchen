import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  const apiTarget = env.VITE_API_TARGET || 'http://localhost/cloud_kitchen/backend'
  const uploadsTarget = env.VITE_UPLOADS_TARGET || 'http://localhost/cloud_kitchen'

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
        },
        '/uploads': {
          target: uploadsTarget,
          changeOrigin: true,
        },
      },
    },
  }
})
