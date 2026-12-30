import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

/** Steht auf der Startseite und an jedem Zettel. So ist zu sehen, ob der neueste Stand läuft */
const stand = process.env.STAND ?? 'in Arbeit';

export default defineConfig({
  define: { __STAND__: JSON.stringify(stand) },
  plugins: [svelte()],
  base: './',
  build: { chunkSizeWarningLimit: 1200 },
  // Mehr Zeit als üblich, weil der Browsertest gleichzeitig läuft
  test: { include: ['test/**/*.test.ts', 'export/*.test.mjs'], testTimeout: 240_000 },
});
