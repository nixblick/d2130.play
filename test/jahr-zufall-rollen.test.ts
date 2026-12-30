// Eigene Datei, damit die langen Zufallsspiele neben den übrigen Tests laufen und nicht nach ihnen
import { expect, it } from 'vitest';
import type { JahrRolle } from '../src/regeln/jahr-typen';
import type { Tempo } from '../src/regeln/typen';
import { spielJahr, WUERFELN } from './helfer-jahr';

const TEMPI: Tempo[] = ['ausfuehrlich', 'normal', 'zuegig'];

it('Auch alle anderen Rollen kommen mit Zufall bis Silvester, ohne leeren Tag', () => {
  const rollen: JahrRolle[] = ['bundesopposition', 'mensch', 'gewerkschaft', 'umwelt'];
  for (let s = 1; s <= 40; s++) {
    const { z, tage, neu } = spielJahr(WUERFELN, rollen[s % 4]!, TEMPI[s % 3]!, s * 13);
    expect([z.tag, z.phase]).toEqual(['2011-12-31', 'ende']);
    expect(tage.every((t) => t.themen > 0)).toBe(true);
    if (s % 5 === 0) expect(neu()).toEqual(z);
  }
});
