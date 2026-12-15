import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: { importScripts: ['sw-notify.js'] },
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Setly',
        short_name: 'Setly',
        description: 'A home workout tracker that plans your day for you.',
        theme_color: '#0d0e11',
        background_color: '#0d0e11',
        display: 'standalone',
        start_url: '.',
        icons: [{ src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
    }),
  ],
})
