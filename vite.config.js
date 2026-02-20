import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte()],
  build: {
    lib: {
      entry: './src/index.js',
      name: 'SortableTable',
      fileName: 'sortabletable',
    },
    rollupOptions: {
      external: [],
    },
  },
  test: {
    environment: 'jsdom',
  },
});
