import { describe, expect, it } from 'vitest';
import { urteil, type Urteil } from '../src/ansicht/urteil';
import { inhalteJahr } from '../src/inhalte';
import { sichtbar, tagesThemen, wirklich } from '../src/regeln/spiel';
import { anfangJahr, neuesJahr } from '../src/regeln/jahr';
import type { JahrRolle, LandId } from '../src/regeln/jahr-typen';
import type { JZ } from '../src/regeln/jahr-kern';
import type { Antwort, Zustand } from '../src/regeln/typen';
import { durchlauf, mische, passend, wieInEcht } from './helfer';
import { spielJahr, WIE_IN_ECHT, type JahrArt } from './helfer-jahr';

const wert = (z: Zustand, a: Antwort) => Object.values(wirklich(z, a.w).level ?? {}).reduce<number>((x, y) => x + (y ?? 0), 0);
/** richtung 1 nimmt immer das Beste, −1 immer das Schlechteste, 0 klickt blind. So wie im einfachen Spiel: zügig, drei Fragen am Tag */
const nimm = (z: Zustand, l: Antwort[], richtung: number, w: () => number) => (richtung ? [...l].sort((a, b) => richtung * (wert(z, b) - wert(z, a)))[0]! : l[Math.floor(w() * l.length)]!);
const zaehle = (l: Urteil[]) => ({ gleich: 0, schlechter: 0, anders: 0, etwas: 0, deutlich: 0, ...Object.fromEntries([...new Set(l)].map((u) => [u, l.filter((x) => x === u).length / l.length])) });
const monat = (richtung: number) => zaehle(Array.from({ length: 100 }, (_, s) => urteil(durchlauf({
  waehle: (_z, t, r) => passend(mische(t, r)),
  antworte: (z, m, r) => { const l = sichtbar(z, z.runde!); return l.indexOf(nimm(z, m.map((i) => l[i]!), richtung, r)); },
}, 'mensch', 'zuegig', s * 17 + 17).z)));
const jahr = (richtung: number, rolle: JahrRolle, start?: LandId) => zaehle(Array.from({ length: richtung ? 10 : 40 }, (_, s) => {
  const art: JahrArt = { antworte: (z, a, _f, w) => nimm(z, a, richtung, w), presse: () => false, abends: false, ...(start && { start, morgens: (z: JZ) => (z.amt ? [] : [{ a: 'amt', amt: 'regierung', ressort: 'soziales', ...(start === 'bw' && { gebiet: 'bw' as const }) }]) }) };
  return urteil(spielJahr(art, rolle, 'zuegig', s * 13 + 1).z);
}));

describe('Das Schlussbild unterscheidet: klug ist deutlich besser, schlecht ist schlechter, echt ist gleich, blind bringt nichts', () => {
  it('Testmonat', () => {
    expect(monat(1).deutlich).toBeGreaterThanOrEqual(0.9);
    expect(monat(-1).schlechter).toBeGreaterThanOrEqual(0.9);
    const blind = monat(0);
    expect(blind.deutlich, JSON.stringify(blind)).toBeLessThanOrEqual(0.05);
    expect(blind.etwas, JSON.stringify(blind)).toBeLessThanOrEqual(0.2);
    expect(urteil(durchlauf(wieInEcht, 'mensch', 'zuegig').z)).toBe('gleich');
  });
  // Bis Fassung 11 endete blindes Klicken in jeder Rolle fast immer bei „etwas besser“
  for (const [name, rolle, start] of [['Mensch', 'mensch', undefined], ['Berlin', 'bundesregierung', undefined], ['Stuttgart', 'mensch', 'bw'], ['Magdeburg', 'mensch', 'st']] as [string, JahrRolle, LandId | undefined][])
    it(`Ganzes Jahr: ${name}`, () => {
      expect(jahr(1, rolle, start).deutlich).toBeGreaterThanOrEqual(0.9);
      expect(jahr(-1, rolle, start).schlechter).toBeGreaterThanOrEqual(0.9);
      const blind = jahr(0, rolle, start);
      expect(blind.deutlich, JSON.stringify(blind)).toBeLessThanOrEqual(0.1);
      expect(blind.etwas + blind.deutlich, JSON.stringify(blind)).toBeLessThanOrEqual(0.45);
    });
  it('Ganzes Jahr wie in echt ist gleich', () => expect(urteil(spielJahr({ ...WIE_IN_ECHT, abends: false }, 'mensch', 'zuegig').z)).toBe('gleich'));
});

describe('Preise und neue Fragen gelten nur in neuen Spielen', () => {
  const am = (fragen: string, tag: string): JZ => ({ ...anfangJahr({ ...neuesJahr('mensch', 'zuegig', inhalteJahr), fragen }, inhalteJahr), tag, tagNr: 30 });
  const t = inhalteJahr.themen.find((x) => x.id === 'g06')!, mit = t.antworten.find((a) => a.preis && !a.fuer)!;
  const w = (z: JZ) => sichtbar(z, t).find((a) => a.id === mit.id)!.w.level;
  it('Ein alter Stand kennt weder Preis noch neue Fragen, und nichts davon ändert die Inhalte selbst', () => {
    const vorher = JSON.stringify(mit), alt = am('0.12.0', '2011-06-30'), neu = am('0.13.0', '2011-06-30');
    expect(w(alt)).toEqual(mit.w.level);
    expect(w(neu)).not.toEqual(mit.w.level);
    expect(JSON.stringify(mit)).toBe(vorher);
    const ids = (z: JZ) => tagesThemen(z, inhalteJahr).map((x) => x.id);
    for (const id of ['s18', 's20', 'g22']) { expect(ids(neu)).toContain(id); expect(ids(alt)).not.toContain(id); }
    expect(alt.stand).toBeUndefined();
  });
  it('Zwanzig neue Alltagsfragen, zehn je Land, und an jedem zügigen Spieltag außerhalb des Testmonats liegen drei davon bereit', () => {
    const neu = inhalteJahr.themen.filter((x) => x.seit === 13);
    expect(neu.length).toBe(20);
    for (const tag of ['2011-01-03', '2011-02-11', '2011-05-12', '2011-06-30', '2011-07-06', '2011-09-06', '2011-09-29', '2011-10-21', '2011-11-25', '2011-12-16'])
      expect(neu.filter((x) => x.von <= tag && x.bis >= tag).length, tag).toBeGreaterThanOrEqual(3);
    for (const g of ['bw', 'st']) expect(neu.filter((x) => x.gebiet === g).length).toBe(10);
  });
});
