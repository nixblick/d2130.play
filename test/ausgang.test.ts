import { describe, expect, it } from 'vitest';
import { LEVEL, LEVEL_START, TON_START } from '../src/regeln/spiel';
import type { Amt, Rolle, Tempo, Zustand } from '../src/regeln/typen';
import { ECHT_BW, ECHT_ST } from '../src/regeln/wahl';
import { durchlauf, garNichts, mische, passend, wieInEcht } from './helfer';

const TEMPI: Tempo[] = ['zuegig', 'normal', 'ausfuehrlich'];
const ROLLEN: Rolle[] = ['mensch', 'gewerkschaft', 'umwelt'];
const summe = (z: Zustand) => LEVEL.reduce((s, k) => s + z.level[k], 0);
const ECHTE_SUMME = LEVEL.reduce((s, k) => s + LEVEL_START[k], 0);

describe('Prüfung 1: Wer wie in echt entscheidet, bekommt das echte Ergebnis', () => {
  for (const tempo of TEMPI)
    for (const rolle of ROLLEN)
      it(`${tempo}, ${rolle}`, () => {
        for (let saat = 1; saat <= 12; saat++) {
          // Auch im Amt gilt: Wer beschließt wie in echt, ändert nichts
          const amt = ([undefined, 'regierung', 'opposition', 'beratung'] as (Amt | undefined)[])[saat % 4];
          const { z } = durchlauf(amt ? { ...wieInEcht, amt: () => amt } : wieInEcht, rolle, tempo, saat);
          expect(z.atomAntwort).toBe('moratorium');
          expect(z.wahlSt!.werte).toEqual(ECHT_ST);
          expect(z.wahlSt!.regierung).toEqual(['schwarz', 'rot']);
          expect(z.wahlBw!.werte).toEqual(ECHT_BW);
          expect(z.wahlBw!.regierung).toEqual(['gruen', 'rot']);
          expect(z.level).toEqual(LEVEL_START);
          expect(z.ton).toBe(TON_START);
        }
      });
});

describe('Prüfung 2: Wer nichts tut, landet messbar schlechter', () => {
  for (const tempo of TEMPI)
    it(tempo, () => {
      const { z } = durchlauf(garNichts, 'mensch', tempo);
      for (const k of LEVEL) expect(z.level[k], k).toBeLessThan(LEVEL_START[k]);
      // im Mittel mindestens zwei ganze Punkte je Level
      expect(ECHTE_SUMME - summe(z)).toBeGreaterThan(120);
      expect(z.wahlSt!.werte.braun).toBeGreaterThan(ECHT_ST.braun);
      expect(z.liegen.length).toBeGreaterThan(0);
    });
  it('eine verpasste Frist schadet auch dem Fleißigen', () => {
    // Ohne Handy am Abend, sonst wird die Frist per Nachricht doch noch gehalten
    const art = { ...wieInEcht, abends: false, waehle: (_: Zustand, t: Parameters<typeof wieInEcht.waehle>[1], w: () => number) => passend(mische(t.filter((x) => !x.frist), w)) };
    const { z } = durchlauf(art, 'mensch', 'normal');
    expect(summe(z)).toBeLessThan(ECHTE_SUMME);
  });
});
