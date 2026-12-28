import { describe, expect, it } from 'vitest';
import { inhalte } from '../src/inhalte';
import { anfang, tue } from '../src/regeln/spiel';
import type { Rolle, Sendung, Tempo } from '../src/regeln/typen';
import { durchlauf, garNichts, wieInEcht, wuerfeln } from './helfer';

const TEMPI: Tempo[] = ['zuegig', 'normal', 'ausfuehrlich'];
const ROLLEN: Rolle[] = ['mensch', 'gewerkschaft', 'umwelt'];

describe('Prüfung 3: Anders entscheiden ändert die Geschichte', () => {
  it('Zufälliges Klicken kippt manchmal etwas, nicht immer', () => {
    const N = 200;
    const zahl = { bw: 0, st: 0, atom: 0, braun: 0 };
    for (let s = 1; s <= N; s++) {
      const { z } = durchlauf(wuerfeln, ROLLEN[s % 3]!, TEMPI[s % 3]!, s * 31);
      if (z.wahlBw!.regierung[0] !== 'gruen') zahl.bw++;
      if (z.wahlSt!.regierung[0] !== 'schwarz') zahl.st++;
      if (z.atomAntwort !== 'moratorium') zahl.atom++;
      if (z.wahlSt!.werte.braun >= 50) zahl.braun++;
    }
    console.log('gekippt von', N, zahl);
    for (const [k, v] of Object.entries(zahl)) {
      expect(v, k).toBeGreaterThan(0);
      expect(v, k).toBeLessThan(N * 0.6);
    }
  });
});

describe('Sendung am Sonntag', () => {
  for (const tempo of TEMPI)
    it(`drei Sendungen, jede Tat und jedes Versäumnis genau einmal: ${tempo}`, () => {
      for (const art of [wuerfeln, garNichts, wieInEcht]) {
        const { p, z } = durchlauf(art, 'mensch', tempo, 5);
        const sendungen: Sendung[] = [];
        let x = anfang(p, inhalte), liegen = 0;
        for (const a of p.aktionen) {
          x = tue(x, a, inhalte);
          if (a.a !== 'schlafen') continue;
          liegen += x.liegen.length;
          if (x.sendung) sendungen.push(x.sendung);
        }
        expect(sendungen.map((s) => s.sonntag)).toEqual(['2011-03-06', '2011-03-13', '2011-03-20']);
        // Was nach der letzten Sendung kommt, gehört in den Wahlabend.
        expect(sendungen.flatMap((s) => s.folgen).length + z.folgen.filter((f) => f.tag >= z.woche.ab).length).toBe(z.folgen.length);
        expect(sendungen.flatMap((s) => s.liegen).length + z.woche.liegen.length).toBe(liegen);
        sendungen.slice(1).forEach((s, i) => expect(s.vorher).toEqual(sendungen[i]!.nachher));
        if (art === wieInEcht) for (const s of sendungen) expect(s.nachher).toEqual(s.vorher.beliebt === s.nachher.beliebt ? s.vorher : { ...s.vorher, beliebt: s.nachher.beliebt });
      }
    });
});

describe('Prüfung 4: Speichern', () => {
  it('Ein gespeichertes Protokoll ergibt genau denselben Stand', () => {
    for (let s = 1; s < 30; s++) {
      const { z, p, neu } = durchlauf(wuerfeln, ROLLEN[s % 3]!, TEMPI[s % 3]!, s);
      expect(JSON.parse(JSON.stringify(p))).toEqual(p);
      expect(neu()).toEqual(z);
    }
  });
});
