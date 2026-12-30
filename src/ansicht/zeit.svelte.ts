import { istStill, handyRest } from '../regeln/spiel';
import type { Inhalte, Zustand } from '../regeln/typen';

/**
 * Baustein „landkarte“: die Uhr, die man sieht. Sie folgt dem Spielstand und ändert ihn nie.
 * Beim Lesen läuft sie langsam, zwischen zwei Terminen im Raffer, und nachts wechselt das Datum.
 * Mit „Weniger Bewegung“ und auf der Stufe „sparsam“ springt sie, statt zu laufen.
 */
const TAG = 1440;
/** Der Tag beginnt um sieben am Küchentisch, der erste Termin um acht */
export const MORGENS = 420;
const nummer = (tag: string) => Math.round((Date.parse(tag + 'T12:00:00Z') - Date.UTC(2011, 0, 1, 12)) / 864e5) + 1;
const sanft = (t: number) => t * t * (3 - 2 * t);
const stunden = (z: Zustand, i: Inhalte) => (i.themen.find((t) => t.id === z.plan[z.stelle])?.std ?? 1) * 60;

/** Wie spät es laut Spielstand ist, und wie weit die Uhr beim Lesen höchstens läuft */
export function soll(z: Zustand, inhalte: Inhalte): { minute: number; grenze: number } {
  const jetzt = 480 + 540 - z.rest;
  if (z.phase === 'planen') return { minute: MORGENS, grenze: 478 };
  if (z.phase === 'termin') return z.runde ? { minute: jetzt, grenze: jetzt + stunden(z, inhalte) - 5 } : { minute: jetzt, grenze: jetzt + 4 };
  if (z.phase === 'privat') return { minute: 1020, grenze: 1020 + (inhalte.privat.find((p) => p.id === z.privatHeute)?.std ?? 1) * 60 - 5 };
  // Am Abend zählt, wie lange noch Zeit fürs Handy ist. Um neun ist Schluss
  if (z.phase === 'abend') { const m = 1260 - handyRest(z); return { minute: m, grenze: m + 20 }; }
  return { minute: 1080, grenze: 1080 };
}

type Art = 'tag' | 'weg' | 'nacht' | 'still' | 'sprung';
export const tagePlus = (tag: string, n: number) => new Date(Date.parse(tag + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
interface Raffer { von: number; bis: number; vonTag: string; bisTag: string; art: Art; t: number; dauer: number }

export class Zeit {
  /** Minuten seit Mitternacht */
  minute = $state(MORGENS);
  tag = $state('2011-02-28');
  /** Solange die Zeit rafft, wartet die Oberfläche. Ein Klick oder eine Taste überspringt es */
  unterwegs = $state(false);
  /** Großes Datum in der Mitte, 0 bis 1 */
  gross = $state(0);
  /** Wie weit der Raffer ist, 0 bis 1. Danach lädt der Akku */
  anteil = $state(1);
  /** Sprung über Wochen: von wo bis wo gerade gerafft wird */
  sprung = $state.raw<{ von: string; bis: string } | null>(null);
  /** Hält die Uhr an, etwa solange das Menü offen ist */
  pause = false;
  /** Nur für den Browserlauf: friert die Uhr ein */
  haelt = false;
  /** Springen statt laufen */
  sofort = false;
  male: (uhr: number, tag: number, lauf: number) => void = () => {};
  private grenze = 478;
  private lauf = 0;
  private r: Raffer | null = null;
  private wo = '';
  private bild = 0;
  private letzte = 0;

  constructor() {
    setInterval(() => this.ticke(), 1500);
  }
  get text() {
    const m = Math.floor(this.minute) % TAG;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  }
  /** Ab dem 27.03.2011 gilt Sommerzeit, die Sonne auf der Karte rechnet in Winterzeit */
  zeige() {
    const n = nummer(this.tag), sommer = n >= 86 && n < 303 ? 1 : 0;
    this.male(this.minute / 60 - sommer, n, this.lauf);
  }
  /** Eine Minute je anderthalb Sekunden */
  private ticke() {
    if (this.r || this.pause || this.haelt || globalThis.document?.hidden || !this.wo || this.minute >= this.grenze) return;
    this.minute = Math.floor(this.minute) + 1;
    this.lauf += 1 / 60;
    this.zeige();
  }

  /** Stellt die Uhr nach dem Spielstand. `frisch` beginnt ein neues Spiel mit einem Sonnenaufgang */
  folge(z: Zustand, inhalte: Inhalte, vorher?: Zustand, frisch = false) {
    // Am Abend rückt die Uhr mit jeder Antwort am Handy vor
    const wo = [z.tag, z.phase, z.stelle, !!z.runde, z.phase === 'abend' ? handyRest(z) : 0].join();
    if (wo === this.wo) return this.zeige();
    this.wo = wo;
    const { minute, grenze } = soll(z, inhalte);
    this.grenze = grenze;
    const still = istStill(z.tag) || istStill(this.tag);
    if (frisch) {
      this.setze(270, z.tag);
      this.starte(minute, z.tag, 'nacht', 3.4);
    } else if (!vorher) this.setze(minute, z.tag);
    else if (z.jahr?.sprung && z.jahr.sprung.bis === z.tag && this.tag < z.tag) this.starte(minute, z.tag, 'sprung', Math.min(8, 3.5 + (nummer(z.tag) - nummer(this.tag)) * 0.09));
    else if (z.tag !== this.tag) this.starte(minute, z.tag, still ? 'still' : 'nacht', still ? 2.2 : 4.4);
    else if (z.phase === 'termin' && !z.runde) this.starte(minute, z.tag, 'tag', still ? 1.2 : 2.2);
    else if (z.phase === 'abend' && vorher.phase === 'abend') this.starte(minute, z.tag, 'tag', 0.9);
    else this.starte(minute, z.tag, 'weg', minute - this.minute > 45 ? (still ? 1.6 : 2.6) : 1.4);
  }
  /** Beim Verlassen des Spiels */
  leere() {
    this.fertig();
    this.wo = '';
    this.setze(455, '2011-02-28');
  }
  private setze(minute: number, tag: string) {
    this.r = null;
    this.unterwegs = false;
    this.sprung = null;
    this.anteil = 1;
    this.gross = 0;
    this.minute = minute;
    this.tag = tag;
    this.zeige();
  }
  private starte(bis: number, bisTag: string, art: Art, dauer: number) {
    if (this.sofort || this.haelt || document.hidden) {
      this.lauf += this.weite(this.minute, bis, this.tag, bisTag) / 60;
      return this.setze(bis, bisTag);
    }
    this.r = { von: this.minute, bis, vonTag: this.tag, bisTag, art, t: 0, dauer };
    // Nach einer Antwort läuft die Zeit nur im Hintergrund weiter, gelesen werden kann sofort
    this.unterwegs = art !== 'tag';
    this.sprung = art === 'sprung' ? { von: this.tag, bis: bisTag } : null;
    this.anteil = 0;
    this.letzte = performance.now();
    cancelAnimationFrame(this.bild);
    this.bild = requestAnimationFrame((t) => this.schritt(t));
  }
  private weite = (von: number, bis: number, a: string, b: string) => (a === b ? Math.max(0, bis - von) : TAG - von + bis);
  /** Überspringt, was gerade rafft */
  fertig() {
    if (this.r) this.setze(this.r.bis, this.r.bisTag);
  }
  /**
   * Wochen im Raffer: Das Datum läuft Tag für Tag, die Sonne zieht dabei nur dreimal vorbei. Bei jedem Tag flackerte die Karte.
   * Die Jahreszeit im Licht folgt dem Datum.
   */
  private springeWochen(r: Raffer, _t: number) {
    const s = sanft(r.t), tage = nummer(r.bisTag) - nummer(r.vonTag), weg = 3 * TAG - r.von + r.bis;
    this.tag = tagePlus(r.vonTag, Math.min(tage, Math.floor(s * tage)));
    this.minute = (r.von + weg * s) % TAG;
    this.lauf += 0.02;
    this.zeige();
    if (r.t === 1) return this.setze(r.bis, r.bisTag);
    this.bild = requestAnimationFrame((x) => this.schritt(x));
  }
  private schritt(t: number) {
    const r = this.r;
    if (!r) return;
    r.t = Math.min(1, r.t + Math.min(0.1, (t - this.letzte) / 1000) / r.dauer);
    this.letzte = t;
    // Kurz vor dem Wecker ist er voll, damit man den Wert noch lesen kann
    this.anteil = Math.min(1, sanft(r.t) / 0.9);
    if (r.art === 'sprung') return this.springeWochen(r, t);
    // Liegen Tage dazwischen, wird es trotzdem nur einmal Nacht: kein Flackern
    const jetzt = r.von + this.weite(r.von, r.bis, r.vonTag, r.bisTag) * sanft(r.t), vorher = this.minute + (this.tag === r.vonTag ? 0 : TAG), neu = r.vonTag !== r.bisTag && jetzt >= TAG;
    // An stillen Tagen ziehen die Wolken nicht im Zeitraffer
    if (r.art !== 'still') this.lauf += Math.max(0, jetzt - vorher) / 60;
    this.tag = neu ? r.bisTag : r.vonTag;
    this.minute = Math.min(neu ? jetzt - TAG : jetzt, TAG - 0.01);
    this.gross = r.art === 'nacht' ? Math.max(0, Math.min(1, (r.t - 0.42) / 0.1, (1 - r.t) / 0.12)) : 0;
    this.zeige();
    if (r.t === 1) return this.setze(r.bis, r.bisTag);
    this.bild = requestAnimationFrame((x) => this.schritt(x));
  }
}
