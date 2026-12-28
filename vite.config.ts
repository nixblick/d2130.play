import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [svelte()],
  base: './',
  build: { chunkSizeWarningLimit: 1200 },
  // Mehr Zeit als üblich, weil der Browsertest gleichzeitig läuft
  test: { include: ['test/**/*.test.ts', 'export/*.test.mjs'], testTimeout: 90_000 },
});
