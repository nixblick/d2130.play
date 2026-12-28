import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gruende } from '../src/regeln/spiel';
import type { Rolle, Tempo } from '../src/regeln/typen';
import { ECHT_BW, ECHT_ST, keinDelta, PARTEIEN, verschiebe, waehleBw } from '../src/regeln/wahl';
import { durchlauf, wuerfeln } from './helfer';

// Aus dem Testzettel vom 28.12.: „Habe links entschieden, aber Linke verlieren.“
describe('Wer gewinnt, nimmt es allen, nicht nur den Kleinen', () => {
  it('Legen Grün und Rot zu, bleibt eine unbeteiligte kleine Partei fast gleich', () => {
    // genau die Verschiebung aus dem Zettel
    const w = verschiebe(ECHT_BW, { ...keinDelta(), schwarz: 3, rot: 14, gruen: 30 });
    expect(ECHT_BW.dunkelrot - w.dunkelrot).toBeLessThanOrEqual(2);
    expect(w.gelb).toBeGreaterThanOrEqual(50);
  });
  it('Niemand ohne eigenes Zutun verliert mehr als ein Zehntel seiner Stimmen', () => {
    for (const echt of [ECHT_BW, ECHT_ST]) for (const a of PARTEIEN) for (const b of PARTEIEN) {
      const w = verschiebe(echt, { ...keinDelta(), [a]: 30, [b]: 30 });
      for (const p of PARTEIEN) if (p !== a && p !== b) expect(echt[p] - w[p], `${a} ${b} ${p}`).toBeLessThanOrEqual(echt[p] / 10 + 1);
    }
  });
  it('Die Antwort auf Fukushima zählt auch dann voll, wenn die eigenen Entscheidungen am Deckel sind', () => {
    const d = { ...keinDelta(), gruen: -30 };
    expect(waehleBw(d, 'aus').werte.gruen).toBeLessThan(waehleBw(d, 'moratorium').werte.gruen - 8);
  });
  it('Wer nur gewinnt, steht am Ende auch besser da', () => {
    for (const echt of [ECHT_BW, ECHT_ST]) for (const p of PARTEIEN.filter((x) => echt[x])) expect(verschiebe(echt, { ...keinDelta(), [p]: 20 })[p], p).toBeGreaterThan(echt[p]);
  });
});

describe('Was hast du bewirkt?', () => {
  it('Die Gründe ergeben zusammen genau die Verschiebung', () => {
    const TEMPI: Tempo[] = ['zuegig', 'normal', 'ausfuehrlich'], ROLLEN: Rolle[] = ['mensch', 'gewerkschaft', 'umwelt'];
    let taten = 0;
    for (let s = 1; s < 60; s++) {
      const { z } = durchlauf(wuerfeln, ROLLEN[s % 3]!, TEMPI[s % 3]!, s * 11);
      for (const land of ['bw', 'st'] as const) {
        const g = gruende(z, land);
        for (const p of PARTEIEN) {
          const x = g.find((y) => y.partei === p);
          if (!x) expect((land === 'bw' ? z.wahlBw! : z.wahlSt!).werte[p] - (land === 'bw' ? ECHT_BW : ECHT_ST)[p], 'verschwiegen').toBe(0);
          if (x) expect(x.rest + x.ausgleich + x.taten.reduce((a, t) => a + t.d, 0), 'Zeilen ergeben die Kopfzahl').toBe(x.gesamt);
          expect((x?.rest ?? 0) + (x?.taten ?? []).reduce((a, t) => a + t.d, 0)).toBe(z[land][p]);
        }
        taten += g.flatMap((x) => x.taten).length;
      }
    }
    expect(taten).toBeGreaterThan(200);
  });
  it('Das Regelheft beschreibt dieselbe Rechnung', () => {
    expect(readFileSync('docs/testmonat-regeln.md', 'utf8')).toContain('nach ihrer Größe');
  });
});
