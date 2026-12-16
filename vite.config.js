import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig(({ command }) => {
  const isDevelopmentServer = command === 'serve'

  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: isDevelopmentServer ? 'script' : 'auto',
        devOptions: { enabled: true, disableRuntimeConfig: true },
        includeAssets: [
          'favicon.ico',
          'apple-touch-icon.png',
          'icon-192.png',
          'icon-512.png',
          'icon-maskable-512.png',
          'logo.png',
          'logo2.png',
          'krishna.png',
          'peapock.png',
          'banana.png',
          'bananaR.png',
          'audio.mp3',
          'gita-border-side.jpg',
          'gita-mandala.jpg',
          'logo_morpankh.png',
        ],
        manifest: {
          name: 'Krishna Gita Guide',
          short_name: 'Krishna',
          description: 'Explore the Bhagavad Gita and ask Krishna your questions.',
          theme_color: '#FCEEDC',
          background_color: '#FCEEDC',
          display_override: ['fullscreen'],
          display: 'fullscreen',
          start_url: '/',
          icons: [
            { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          clientsClaim: !isDevelopmentServer,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,json,mp3,jpg}'],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'google-fonts-stylesheets',
                expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-webfonts',
                cacheableResponse: { statuses: [0, 200] },
                expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
              },
            },
          ],
        },
      }),
    ],
  }
})
