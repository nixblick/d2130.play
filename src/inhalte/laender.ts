import type { Partei } from '../regeln/typen';

/**
 * Echte Werte je Land. Arbeitslosigkeit und Armutsrisiko: Jahr 2011. CO₂ je Kopf: 2010. Solar und Wind: Leistung am 31.12.2010.
 * Reihenfolge: Arbeitslosenquote in Zehnteln, Armutsrisiko in Zehnteln, CO₂ je Kopf in Zehnteltonnen, Solar in MW, Wind in MW, Regierung Ende Februar 2011.
 */
type Roh = [number, number, number, number, number, Partei[]];
const ROH: Record<string, Roh> = {
  'Baden-Württemberg': [40, 112, 65, 2907, 525, ['schwarz', 'gelb']],
  Bayern: [38, 113, 62, 6365, 464, ['schwarz', 'gelb']],
  Berlin: [133, 211, 58, 68, 4, ['rot', 'dunkelrot']],
  Brandenburg: [107, 169, 229, 638, 4346, ['rot', 'dunkelrot']],
  Bremen: [116, 223, 215, 14, 118, ['rot', 'gruen']],
  Hamburg: [78, 147, 68, 27, 97, ['schwarz']],
  Hessen: [59, 127, 65, 868, 572, ['schwarz', 'gelb']],
  'Mecklenburg-Vorpommern': [125, 222, 68, 263, 1561, ['rot', 'schwarz']],
  Niedersachsen: [69, 157, 87, 1479, 6620, ['schwarz', 'gelb']],
  'Nordrhein-Westfalen': [81, 166, 156, 1925, 2899, ['rot', 'gruen']],
  'Rheinland-Pfalz': [53, 151, 68, 841, 1379, ['rot']],
  Saarland: [68, 156, 192, 158, 129, ['schwarz', 'gelb', 'gruen']],
  Sachsen: [106, 196, 114, 529, 966, ['schwarz', 'gelb']],
  'Sachsen-Anhalt': [116, 205, 119, 450, 3666, ['schwarz', 'rot']],
  'Schleswig-Holstein': [72, 138, 69, 695, 2942, ['schwarz', 'gelb']],
  Thüringen: [88, 167, 49, 327, 784, ['schwarz', 'rot']],
};
/** Bundesregierung im ganzen Testmonat */
export const BUND_REGIERUNG: Partei[] = ['schwarz', 'gelb'];
export type WertId = 'arbeit' | 'armut' | 'co2' | 'solar' | 'wind';
/** `aerger` gibt es nur im Spieljahr: wie sehr deine Beschlüsse ein Land treffen */
export type FilterId = 'regierung' | 'aerger' | WertId;
export interface Wert {
  id: WertId;
  name: string;
  kurz: string;
  stand: string;
  quelle: string;
  /** Wert für ganz Deutschland. Bei Leistung ist es die Summe aller Länder. */
  bund: number;
  summe?: true;
  zeige: (n: number) => string;
  farben: [string, string];
}
const zehntel = (einheit: string) => (n: number) => `${(n / 10).toFixed(1).replace('.', ',')} ${einheit}`;
const mw = (n: number) => `${String(n).replace(/\B(?=(\d{3})+$)/g, '.')} MW`;
export const WERTE: Wert[] = [
  { id: 'arbeit', name: 'Arbeitslosigkeit', kurz: 'Anteil an allen zivilen Erwerbspersonen', stand: 'Jahr 2011', quelle: 'l-arbeit', bund: 71, zeige: zehntel('%'), farben: ['#f8ead2', '#a3281a'] },
  { id: 'armut', name: 'Armutsrisiko', kurz: 'Anteil mit weniger als 60 % des mittleren Einkommens in Deutschland', stand: 'Jahr 2011', quelle: 'l-armut', bund: 151, zeige: zehntel('%'), farben: ['#efe6f2', '#5c2a6e'] },
  { id: 'co2', name: 'CO₂ je Kopf', kurz: 'Aus Energie, gezählt, wo sie erzeugt wird. Kohleländer liegen deshalb vorn', stand: 'Jahr 2010', quelle: 'l-co2', bund: 97, zeige: zehntel('t'), farben: ['#e9e6dc', '#3a2c22'] },
  { id: 'solar', name: 'Solarstrom', kurz: 'Leistung aller geförderten Anlagen', stand: 'Ende 2010', quelle: 'l-eeg', bund: 17554, summe: true, zeige: mw, farben: ['#fdf6d8', '#d98a00'] },
  { id: 'wind', name: 'Windkraft', kurz: 'Leistung aller geförderten Anlagen', stand: 'Ende 2010', quelle: 'l-eeg', bund: 27071, summe: true, zeige: mw, farben: ['#e6eff5', '#17527d'] },
];
export const LAENDER = Object.keys(ROH);
export const landWert = (land: string, w: WertId): number => ROH[land]![WERTE.findIndex((x) => x.id === w)] as number;
/** Wechsel im Lauf des Jahres. Baden-Württemberg entscheidet im Spiel die Wahl. Hamburg hatte am 20.02. gewählt. */
const WECHSEL: Record<string, [string, Partei[]]> = { Hamburg: ['2011-03-07', ['rot']], 'Rheinland-Pfalz': ['2011-05-18', ['rot', 'gruen']], Berlin: ['2011-12-01', ['rot', 'schwarz']] };
export const regierungEcht = (land: string, tag: string): Partei[] => (WECHSEL[land] && tag >= WECHSEL[land][0] ? WECHSEL[land][1] : ROH[land]![5]);

const misch = (a: string, b: string, t: number) =>
  '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
export const spanne = (w: Wert): [number, number] => {
  const l = LAENDER.map((n) => landWert(n, w.id));
  return [Math.min(...l), Math.max(...l)];
};
export function wertFarbe(w: Wert, land: string): string {
  const [von, bis] = spanne(w);
  return misch(w.farben[0], w.farben[1], (landWert(land, w.id) - von) / (bis - von));
}
/** 0 bis 100, ab 30 leuchtet ein Land rot und kostet die Koalition eine Stimme */
export const aergerFarbe = (v: number) => (v >= 30 ? '#c8201a' : v ? misch('#f6dfc3', '#e8743a', v / 30) : '#e9e6dc');
