import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  // relative, so the build runs from a domain root or a subpath (GitHub Pages: /igrica/)
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Игрица',
        short_name: 'Игрица',
        lang: 'sr',
        start_url: '.',
        scope: '.',
        display: 'fullscreen',
        orientation: 'landscape',
        background_color: '#FFF4D6',
        theme_color: '#FFF4D6',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      // precache the app, voice clips, emoji and recognizer model so the game plays offline
      workbox: {
        // fonts: only the Latin and Cyrillic subsets; the other ~600 font files stay online-only
        globPatterns: ['**/*.{js,css,html,svg,png,mp3,json,bin}', 'assets/*-{latin,latin-ext,cyrillic,cyrillic-ext}-*.woff2'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
      },
    }),
  ],
})
