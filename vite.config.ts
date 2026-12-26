import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // relative, so the build runs from a domain root or a subpath (GitHub Pages: /igrica/)
  base: './',
  plugins: [react()],
})
