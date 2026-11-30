import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import localPublish from './scripts/localPublish.js'
import seoHtml from './scripts/seoHtml.js'

export default defineConfig({
  plugins: [react(), localPublish(), seoHtml()],
  base: '/Portfolio-Website/',
  server: {
    port: 5173,
    open: true,
    // .zingle holds ~65k files; watching it freezes the dev server
    watch: { ignored: ['**/.zingle/**', '**/src/data/published.json'] },
  },
})
