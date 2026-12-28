import type { Inhalte } from '../regeln/typen';
import { istStill } from '../regeln/spiel';

/**
 * Baustein „adenauerbus“: 2011 ist er Gast aus der Zukunft (docs/adenauer-bus.md). Der ganze Fahrplan ist SPIELANNAHME,
 * in Wirklichkeit fährt der Bus erst seit 2025. Er ist nur zu sehen und ändert keine Regel.
 */
export type BusZustand = 'faehrt' | 'festgesetzt' | 'steht';
export interface Bus { von: string; nach: string; anteil: number; zustand: BusZustand }
interface Halt { ort: string; grad: [number, number]; an: string; /** erster Tag, an dem er wieder fährt */ ab: string; zustand: 'steht' | 'festgesetzt'; text: string }
export const FAHRPLAN: Halt[] = [
  { ort: 'Magdeburg', grad: [11.63, 52.13], an: '2011-04-14', ab: '2011-04-15', zustand: 'steht', text: 'Steht mit einer Panne in Magdeburg' },
  { ort: 'Hannover', grad: [9.73, 52.37], an: '2011-06-06', ab: '2011-06-30', zustand: 'festgesetzt', text: 'Festgesetzt in Hannover' },
  { ort: 'Berlin', grad: [13.4, 52.52], an: '2011-07-06', ab: '2011-07-07', zustand: 'steht', text: 'Steht in Berlin' },
  // Am 26.10. ist er weg
  { ort: 'Stuttgart', grad: [9.18, 48.78], an: '2011-09-19', ab: '2011-10-26', zustand: 'steht', text: 'Steht in Stuttgart' },
];
const tage = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

/** Wo der Bus an diesem Tag ist. null: nicht da, auch an stillen Tagen */
export function busAm(tag: string, inhalte: Pick<Inhalte, 'stilletage'>): Bus | null {
  if (istStill(tag) || inhalte.stilletage.some((s) => s.von <= tag && tag <= s.bis)) return null;
  const i = FAHRPLAN.findLastIndex((h) => h.an <= tag), h = FAHRPLAN[i], n = FAHRPLAN[i + 1];
  if (!h) return null;
  if (tag < h.ab) return { von: h.ort, nach: h.ort, anteil: 1, zustand: h.zustand };
  return n ? { von: h.ort, nach: n.ort, anteil: (tage(h.ab, tag) + 1) / (tage(h.ab, n.an) + 1), zustand: 'faehrt' } : null;
}
export const busText = (b: Bus) => (b.zustand === 'faehrt' ? `Fährt nach ${b.nach}` : FAHRPLAN.find((h) => h.ort === b.nach)!.text);
