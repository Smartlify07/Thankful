import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    devtools(),
    nitro(),
    tailwindcss(),
    tanstackStart(),
    viteReact(),
    VitePWA({
      outDir: '.output/public',
      // 'prompt' lets the arcade toast ask before the new worker takes over.
      registerType: 'prompt',
      injectRegister: false,
      // Root public/ files are copied into outDir by Nitro *after* the first
      // PWA pass, so globbing them makes sw.js change size between passes and
      // leaves Nitro's baked static manifest with a truncated sw.js. Keep the
      // glob to build-emitted assets and declare public icons via includeAssets
      // (resolved from public/ directly) so every pass emits identical sw.js.
      includeAssets: [
        'favicon.svg',
        'apple-touch-icon.png',
        'pwa-192x192.png',
        'pwa-512x512.png',
        'pwa-maskable-512x512.png',
      ],
      includeManifestIcons: false,
      manifest: {
        id: '/',
        name: 'Thankful',
        short_name: 'Thankful',
        description:
          'Write a thank-you note on paper and send it as a gift.',
        theme_color: '#2F55E8',
        background_color: '#FFF7E8',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        categories: ['lifestyle', 'social'],
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2}'],
        navigateFallback: null,
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        runtimeCaching: [
          {
            // API calls are never cached.
            urlPattern: ({ url }) => url.pathname.startsWith('/api/'),
            handler: 'NetworkOnly',
          },
          {
            // Recipient gift pages must always come fresh from the network.
            urlPattern: ({ request, url }) =>
              request.mode === 'navigate' &&
              (url.pathname === '/g' || url.pathname.startsWith('/g/')),
            handler: 'NetworkOnly',
          },
          {
            // App pages: network first, falling back to the last good copy.
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'thankful-pages',
              networkTimeoutSeconds: 4,
              cacheableResponse: { statuses: [200] },
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 7,
              },
            },
          },
          {
            // Self-hosted fontsource files never change.
            urlPattern: ({ request, url }) =>
              request.destination === 'font' || /\.woff2?$/i.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'thankful-fonts',
              cacheableResponse: { statuses: [200] },
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
            },
          },
          {
            // Stickers, icons and static images: show cached, refresh behind.
            urlPattern: ({ request }) => request.destination === 'image',
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'thankful-images',
              expiration: { maxEntries: 60 },
            },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  server: { port: 4310, strictPort: true },
})
