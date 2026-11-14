import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { resolve } from 'node:path';

export default defineConfig(({ mode }) => {
  const debug = mode === 'debug';
  return {
    root: import.meta.dirname,
    base: './',
    plugins: [preact()],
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
