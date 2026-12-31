// Eigene Datei, damit die langen Zufallsspiele neben den übrigen Tests laufen und nicht nach ihnen
import { describe, expect, it } from 'vitest';
import { inhalteJahr as inhalte } from '../src/inhalte';
import { ausgang, schlussbild } from '../src/regeln/jahr';
import { blatt, geldSteuer, geldSubvention, zaehlt } from '../src/regeln/jahr-geld';
import type { Tempo } from '../src/regeln/typen';
import { spielJahr, WUERFELN } from './helfer-jahr';

const reg = inhalte.jahr!, TEMPI: Tempo[] = ['ausfuehrlich', 'normal', 'zuegig'];

describe('200 Zufallsspiele im Regierungsteam', () => {
  it('Die Koalition bricht in 15 bis 50 %, jeder Hebel kommt vor, Speichern verrät keine Partei, das Blatt stimmt', () => {
    const hebel = new Set<string>(), aus: Record<string, number> = {};
    let bruch = 0;
    for (let s = 1; s <= 200; s++) {
      const { z, p, tage, neu } = spielJahr(WUERFELN, 'bundesregierung', TEMPI[s % 3]!, s * 31), a = ausgang(z);
      aus[a] = (aus[a] ?? 0) + 1;
      if (z.jahr.chronik.some((m) => m.art === 'rueckzug') || z.jahr.weichen.vertrauen2011 === 'verloren') bruch++;
      for (const v of z.jahr.vorhaben) if (v.hebel) hebel.add(v.hebel);
      expect(tage.every((t) => t.themen > 0), `leerer Tag, Saat ${s}`).toBe(true);
      expect(z.jahr.zusagen.filter((x) => x.stand === 'offen')).toEqual([]);
      expect(schlussbild(z, inhalte).ausgang).toBe(a);
      // Das Blatt: jede Zeile einzeln nachgerechnet
      const soll = z.jahr.vorhaben.filter(zaehlt).reduce((n, v) => n + (v.art === 'subvention' ? geldSubvention(reg, { id: v.id, hebel: v.hebel!, um: v.um! }).bund2012 : v.art === 'steuer' ? geldSteuer(reg, { id: v.id, stufe: v.stufe! }).bund2012 : v.bund2012), 0);
      expect(blatt(z, reg).ersparnis2012, `Saat ${s}`).toBe(soll);
      expect(blatt(z, reg).schulden2012).toBe(26100 - soll);
      const ids = z.jahr.vorhaben.filter(zaehlt).map((v) => v.id);
      expect(new Set(ids).size).toBe(ids.length);
      if (s % 5 === 0) expect(neu()).toEqual(z);
      expect(Object.keys(p).sort()).toEqual(['aktionen', 'denkpause', 'fassung', 'fragen', 'regeln', 'rolle', 'tempo']);
    }
    console.log('Bruch', bruch, 'von 200', aus);
    expect([...hebel].sort()).toEqual(['ausbauen', 'auslaufen', 'bedingung', 'kuerzen', 'neu']);
    expect(bruch).toBeGreaterThanOrEqual(30);
    expect(bruch).toBeLessThanOrEqual(100);
  });
});
