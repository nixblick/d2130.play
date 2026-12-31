import { KRAFT, LEVEL, LEVEL_START } from '../regeln/spiel';
import type { Zustand } from '../regeln/typen';

export type Urteil = 'gleich' | 'schlechter' | 'anders' | 'etwas' | 'deutlich';
/**
 * Zehntelpunkte je Entscheidung. Seit die Antworten einen Preis haben, bringt blindes Klicken rund 0 bis 2, kluges 6 bis 9.
 * Ein winziges Plus heißt deshalb nicht mehr „besser“. In älteren Ständen ohne Preise brachte schon blindes Klicken 5, dort gilt der alte Maßstab
 */
export const MASS = { neu: { kaum: 3, deutlich: 5 }, alt: { kaum: 0, deutlich: 8 } };
/** Der eine Satz am Ende des einfachen Spiels. Er rechnet nichts Neues, er fasst nur die sechs Balken zusammen */
export function urteil(z: Pick<Zustand, 'level' | 'folgen' | 'stand' | 'tempo'>): Urteil {
  const d = LEVEL.map((k) => z.level[k] - LEVEL_START[k]), summe = d.reduce((a, b) => a + b, 0), m = MASS[z.stand ? 'neu' : 'alt'];
  // Der neue Maßstab ist am zügigen Tempo geeicht. In den anderen wirkt jede Antwort schwächer (KRAFT), also liegt auch die Latte tiefer.
  // Ganz ohne Entscheidung zählt eine: Sonst wäre jedes Plus aus Geld oder Gesprächen schon „deutlich“
  const je = (z.stand ? KRAFT[z.tempo] / KRAFT.zuegig : 1) * Math.max(1, z.folgen.length);
  if (d.every((x) => !x)) return 'gleich';
  if (summe < 0) return 'schlechter';
  if (!summe || summe < m.kaum * je) return 'anders';
  return summe >= m.deutlich * je ? 'deutlich' : 'etwas';
}
