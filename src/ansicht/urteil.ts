import { LEVEL, LEVEL_START } from '../regeln/spiel';
import type { Zustand } from '../regeln/typen';

export type Urteil = 'gleich' | 'schlechter' | 'anders' | 'etwas' | 'deutlich';
/** Ab so vielen Zehntelpunkten je Entscheidung ist es „deutlich besser“. Blindes Klicken bringt im Schnitt rund 5, kluges rund 10 */
export const DEUTLICH = 8;
/** Der eine Satz am Ende des einfachen Spiels. Er rechnet nichts Neues, er fasst nur die sechs Balken zusammen */
export function urteil(z: Pick<Zustand, 'level' | 'folgen'>): Urteil {
  const d = LEVEL.map((k) => z.level[k] - LEVEL_START[k]), summe = d.reduce((a, b) => a + b, 0);
  if (d.every((x) => !x)) return 'gleich';
  if (summe <= 0) return summe ? 'schlechter' : 'anders';
  return summe >= DEUTLICH * z.folgen.length ? 'deutlich' : 'etwas';
}
