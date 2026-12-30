import { expect, it } from 'vitest';
import { urteil } from '../src/ansicht/urteil';
import { sichtbar, wirklich } from '../src/regeln/spiel';
import type { Zustand } from '../src/regeln/typen';
import { durchlauf, mische, passend, wieInEcht } from './helfer';

const wert = (z: Zustand, i: number) => Object.values(wirklich(z, sichtbar(z, z.runde!)[i]!.w).level ?? {}).reduce<number>((a, b) => a + (b ?? 0), 0);
/** richtung 1 nimmt immer das Beste, −1 immer das Schlechteste, 0 klickt blind. So wie im einfachen Spiel: Mensch, zügig, drei Fragen am Tag */
const zaehle = (richtung: number) => {
  const n: Record<string, number> = {};
  for (let s = 1; s <= 100; s++) {
    const { z } = durchlauf({
      waehle: (_z, t, r) => passend(mische(t, r)),
      antworte: (z, m, r) => (richtung ? [...m].sort((a, b) => richtung * (wert(z, b) - wert(z, a)))[0]! : m[Math.floor(r() * m.length)]!),
    }, 'mensch', 'zuegig', s * 17);
    const u = urteil(z);
    n[u] = (n[u] ?? 0) + 1;
  }
  return n;
};

it('Das Schlussbild unterscheidet: klug ist deutlich besser, blind selten, schlecht ist schlechter, echt ist gleich', () => {
  expect(zaehle(1).deutlich).toBeGreaterThanOrEqual(90);
  expect(zaehle(0).deutlich ?? 0).toBeLessThanOrEqual(20);
  expect(zaehle(-1).schlechter).toBeGreaterThanOrEqual(90);
  expect(urteil(durchlauf(wieInEcht, 'mensch', 'zuegig').z)).toBe('gleich');
});
