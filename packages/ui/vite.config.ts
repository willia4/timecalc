import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';
import { resolve } from 'node:path';

export default defineConfig(({ mode }) => {
  const debug = mode === 'debug';
  return {
    root: import.meta.dirname,
    base: './',
    plugins: [
      preact(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: 'auto',
        includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png'],
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        },
        manifest: {
          name: 'TimeCalc',
          short_name: 'TimeCalc',
          start_url: './',
          scope: './',
          display: 'standalone',
          background_color: '#f2f2f7',
          theme_color: '#f2f2f7',
          icons: [
            { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
            { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
      }),
    ],
    build: {
      outDir: debug ? '../../dist-debug' : '../../dist',
      emptyOutDir: true,
      minify: !debug,
      sourcemap: debug,
      rollupOptions: {
        input: {
          index: resolve(import.meta.dirname, 'index.html'),
          text: resolve(import.meta.dirname, 'text.html'),
        },
      },
    },
  };
});
