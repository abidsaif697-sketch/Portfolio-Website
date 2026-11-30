import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/Portfolio-Website/',
  server: {
    port: 5173,
    open: true,
    // .zingle holds ~65k files; watching it freezes the dev server
    watch: { ignored: ['**/.zingle/**'] },
  },
})
