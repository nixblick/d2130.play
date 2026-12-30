// Misst Bilder je Sekunde und Speicher auf diesem Rechner, nacheinander je Grafikstufe. Dauert rund 30 Sekunden.
// Aufruf nach einem Bau: node scripts/leistung.mjs [Bilderordner]
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const server = await preview({ preview: { port: 5138, strictPort: true, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium-browser', args: ['--use-angle=gl-egl', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--enable-precise-memory-info'] });
try {
  for (const stufe of ['sparsam', 'mittel', 'hoch']) {
    const seite = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
    await seite.addInitScript((s) => localStorage.setItem('game-d2130-einstellungen', JSON.stringify({ ansicht: 'alles', stufe: s, gewaehlt: true })), stufe);
    const t0 = Date.now();
    await seite.goto('http://127.0.0.1:5138/');
    await seite.getByRole('button', { name: 'Neues Spiel' }).click({ timeout: 40000 });
    for (const n of [/^Mensch ohne Amt/, 'Keiner davon', 'Los geht’s']) await seite.getByRole('button', { name: n }).click();
    const laden = Date.now() - t0;
    await seite.getByRole('button', { name: /^(An den Tisch|Auf geht’s)$/ }).click();
    // Dauernd fliegen, damit jede Stufe wirklich zeichnen muss
    const wert = await seite.evaluate(async () => {
      const t = window.__tisch, ziele = ['bw', 'st', 'tisch', 'bund'];
      let i = 0;
      t.fliege(ziele[0]);
      const u = setInterval(() => t.fliege(ziele[++i % 4]), 1500);
      await new Promise((r) => setTimeout(r, 500));
      const b = t.bilder, a = performance.now();
      await new Promise((r) => setTimeout(r, 5500));
      clearInterval(u);
      const g = t.leinwand.getContext('webgl2'), d = g.getExtension('WEBGL_debug_renderer_info');
      return { bilder: ((t.bilder - b) * 1000) / (performance.now() - a), mb: performance.memory.usedJSHeapSize / 1e6, karte: g.getParameter(d.UNMASKED_RENDERER_WEBGL) };
    });
    if (stufe === 'hoch' && process.argv[2]) {
      await seite.evaluate(() => { const t = window.__tisch; t.fliege('tisch', true); t.spanneFaeden([{ von: 'Karlsruhe', nach: t.punkt(8.4, 52.2), gut: true }, { von: 'Halle', nach: t.punkt(14, 50.8), gut: false }]); });
      await seite.waitForTimeout(2500);
      await seite.screenshot({ path: `${process.argv[2]}/faeden.jpg`, type: 'jpeg', quality: 85 });
    }
    console.log(`${stufe}: ${wert.bilder.toFixed(0)} Bilder/s, Laden ${(laden / 1000).toFixed(1)} s, ${wert.mb.toFixed(0)} MB, ${wert.karte}`);
    await seite.close();
  }
} finally {
  await browser.close();
  await new Promise((r) => server.httpServer.close(r));
}
process.exit(0);
