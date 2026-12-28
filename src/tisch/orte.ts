import { register } from '../inhalte/fragen';
/** Längen- und Breitengrade kommen mit den Fragen. */
const GRAD = register.orte as unknown as Record<string, [number, number]>;
/** Städte, die immer ein Fähnchen haben. */
export const STAEDTE: [string, number, number][] = [
  ['Berlin', 13.4, 52.52], ['Stuttgart', 9.18, 48.78], ['Magdeburg', 11.63, 52.13], ['Hamburg', 9.99, 53.55], ['München', 11.58, 48.14], ['Köln', 6.96, 50.94], ['Frankfurt', 8.68, 50.11],
  ['Leipzig', 12.37, 51.34], ['Hannover', 9.73, 52.37], ['Nürnberg', 11.08, 49.45], ['Bremen', 8.8, 53.08],
  ['Dresden', 13.74, 51.05], ['Rostock', 12.1, 54.09], ['Erfurt', 11.03, 50.98],
];
/** In welchem Land eine Stadt mit Fähnchen liegt */
export const STADT_LAND: Record<string, string> = {
  Berlin: 'Berlin', Stuttgart: 'Baden-Württemberg', Magdeburg: 'Sachsen-Anhalt', Hamburg: 'Hamburg', München: 'Bayern', Köln: 'Nordrhein-Westfalen', Frankfurt: 'Hessen',
  Leipzig: 'Sachsen', Hannover: 'Niedersachsen', Nürnberg: 'Bayern', Bremen: 'Bremen', Dresden: 'Sachsen', Rostock: 'Mecklenburg-Vorpommern', Erfurt: 'Thüringen',
};
/** Rechnet Grad in Tischkoordinaten um (Kartenkacheln, Zoom 8). */
export const punkt = (lo: number, la: number): [number, number] => {
  const r = (la * Math.PI) / 180;
  return [((lo + 180) / 360 * 256 - 131) * 100, ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 256 - 79) * 100];
};
export const ort = (name: string): [number, number] => {
  const g = GRAD[name];
  if (!g) throw new Error('Ort ohne Koordinaten: ' + name);
  return punkt(...g);
};
