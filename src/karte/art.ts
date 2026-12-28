import type { Bus } from '../inhalte/bus';
import type { Blick, Faden } from '../tisch/tisch';
import type { FilterId } from '../inhalte/laender';
import type { AtomAntwort, Gebiet } from '../regeln/typen';

/** Freier Platz auf dem Bildschirm in Punkten: dort hinein passt die Karte Deutschland oder den Ort */
export interface Frei { l: number; o: number; r: number; u: number }

/**
 * Was die Oberfläche von einer Karte braucht. Es gibt zwei: den alten Tisch (src/tisch) und die Karte ohne Tisch (src/karte).
 * Jede rechnet in eigenen Koordinaten, 1 Einheit ist bei beiden ungefähr 1 km. Orte gibt es deshalb nur über `ort` und `punkt`.
 */
export interface Karte {
  /** Die Karte ohne Tisch */
  readonly neu: boolean;
  readonly leinwand: HTMLCanvasElement;
  readonly laender: { n: string; mitte: [number, number] }[];
  /** links, rechts, oben, unten: darin dürfen Zettel an Fäden liegen */
  readonly rahmen: readonly [number, number, number, number];
  /** So weit weg, dass nur die großen Städte ein Schild haben */
  readonly weit: boolean;
  bilder: number;
  ruhig: boolean;
  beimBild: () => void;
  beimKlick: (land: string | null) => void;
  beimVerlust: () => void;
  punkt(lo: number, la: number): [number, number];
  ort(name: string): [number, number];
  lade(fortschritt: (anteil: number) => void): Promise<void>;
  /** Welche Karte, dazu je Land die Farben. null zeigt die Landschaft */
  zeige(filter: FilterId | null, farben: Record<string, string[]> | null): void;
  setzeAtom(a: AtomAntwort | null): void;
  setzeTageszeit(t: number): void;
  setzeFahne(g: Gebiet, farben: string[]): void;
  setzeGerade(an: boolean): void;
  spanneFaeden(liste: Faden[]): void;
  stelleFiguren(name: string, anzahl: number, farbe: string): void;
  raeumeFiguren(): void;
  fliege(ziel: Blick | { ort: string; oben?: boolean }, sofort?: boolean): void;
  aufBild(x: number, y: number, hoch?: number): { x: number; y: number } | null;
  foto(): string;
  halt(an: boolean): void;
  weg(): void;
  /** Nur die neue Karte: Uhrzeit in Stunden, Tag im Jahr, und wie weit die Wolken gezogen sind (Stunden) */
  setzeZeit?(uhr: number, tag: number, lauf: number): void;
  /** Nur die neue Karte: der Adenauer-Bus auf seiner Straße. null heißt, er ist nicht da */
  setzeBus?(b: Bus | null): void;
  /** Wo der Bus gerade ist und wie viel Platz er in Bildpunkten nach jeder Seite braucht. null, wenn man ihn nicht sieht */
  readonly busOrt?: { x: number; y: number; b: number; h: number } | null;
  /** Nur die neue Karte: wo sie nicht verdeckt ist */
  setzeFrei?(f: Frei): void;
  /** Nur die neue Karte: Liegt ein Gespräch davor, reichen weniger Bilder */
  bremse?(an: boolean): void;
}
