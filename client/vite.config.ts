import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['rules-fallback.json'],
      manifest: {
        name: 'DataShadow Flow',
        short_name: 'DataShadow',
        description: 'Zero-Trust Personal Data Architecture',
        theme_color: '#FAF9F6',
        background_color: '#FAF9F6',
        display: 'standalone',
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,json,svg,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /\/api\/rules/,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'datashadow-rules-cache',
            },
          },
        ],
      },
    }),
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8787',
        changeOrigin: true,
      },
    },
  },
});
