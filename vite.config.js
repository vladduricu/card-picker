import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  server: {
    base: '/card-picker',
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
})
