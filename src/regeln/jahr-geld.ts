import { FINANZEN, STECKT_IN, TAG } from './jahr-daten';
import type { HebelId, Jahr, JahrRegister, Station, Vorhaben, Zahlen } from './jahr-typen';
import type { Tempo, Zustand } from './typen';

/** Kaufmännisch, Vorzeichen egal. */
export const rund = (x: number) => Math.sign(x) * Math.round(Math.abs(x)) || 0;
/** Anteil einer Wirkung: gerundet, aber nie auf 0, wenn etwas da steht. */
export const anteil = (v: number, faktor: number) => (v && faktor ? rund(v * faktor) || Math.sign(v * faktor) : 0);
const map = <K extends string>(o: Partial<Record<K, number>>, f: (v: number) => number) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v as number)] as const).filter(([, v]) => v)) as Partial<Record<K, number>>;
export const posten = (reg: JahrRegister, id: string) => reg.subventionen.find((s) => s.id === id);
export const steuer = (reg: JahrRegister, id: string) => reg.steuern.find((s) => s.id === id);

/** Was ein Hebel der Kasse bringt. Gleich wie geldSubvention() in d2130.fragen, geprüft gegen test/staende/geld-soll.json. */
export function geldSubvention(reg: JahrRegister, x: { id: string; hebel: HebelId; um?: number }) {
  const s = posten(reg, x.id)!, h = reg.hebel.find((y) => y.id === x.hebel)!, b = s.rechenwert ?? s.plan2011, bund = b.bund ?? 0;
  const mehr = h.geld < 0, frei = mehr ? (s.art === 'finanzhilfe' ? 100 : 67) : s.spiel.frei_2012;
  const teil = (h.geld * (x.um ?? 100) * (mehr ? 100 : s.spiel.ertrag)) / 1e6, jahre = x.hebel === 'auslaufen' ? 4 : 1;
  return { bund2012: rund((bund * teil * frei) / 100), voll: rund(bund * teil * jahre), laender: rund(((b.gesamt ?? bund) - bund) * teil * jahre) };
}
/** Dasselbe für eine Steuerstufe. */
export function geldSteuer(reg: JahrRegister, x: { id: string; stufe: number }) {
  if (!x.stufe) return { bund2012: 0, voll: 0, laender: 0 };
  const s = steuer(reg, x.id)!, y = s.stufen.find((z) => z.stufe === x.stufe)!, da = y.gesamt > 0 ? (100 - s.ausweichen) / 100 : 1;
  const frei = s.wirkt_ab === 'naechster_monat' ? 100 : s.wirkt_ab > '2012-01-01' ? 0 : 67;
  return { bund2012: rund((y.bund * da * frei) / 100), voll: rund(y.bund * da), laender: rund((y.gesamt - y.bund) * da) };
}

type Wert = Pick<Vorhaben, 'bund2012' | 'voll' | 'laender' | 'geld2011' | 'level' | 'partner' | 'gruppen' | 'aerger' | 'rot'>;
/** Alles, was ein Hebel laut Register auslöst, noch ohne Kappung. */
export function wertSubvention(reg: JahrRegister, x: { id: string; hebel: HebelId; um?: number }): Wert {
  const s = posten(reg, x.id)!, h = reg.hebel.find((y) => y.id === x.hebel)!, um = (x.um ?? 100) / 100;
  const f = (p: number) => (v: number) => anteil(v, (p / 100) * um);
  // Wo Verträge weiterlaufen, verliert 2012 noch niemand: Verluste kommen im selben Takt wie das Geld
  const takt = h.geld > 0 && s.art !== 'umlage' ? s.spiel.frei_2012 / 100 : 1, sofort = f(h.level);
  const gruppen = map(s.spiel.gruppen, f(h.gruppen)) as Zahlen, schlimm = -Math.min(0, ...Object.values(gruppen));
  return {
    ...geldSubvention(reg, x), geld2011: 0, level: map(s.spiel.sofort, (v) => (v < 0 ? anteil(v, (h.level / 100) * um * takt) : sofort(v))), partner: map(s.spiel.partner, f(h.partner)), gruppen,
    // Die Länder eines Postens sind die, in denen das Geld ankommt. Sie ärgern sich über weniger, nie über mehr
    aerger: schlimm && h.geld > 0 ? Object.fromEntries(s.spiel.laender.map((l) => [l, rund(schlimm / 2)])) : {},
    rot: x.hebel === 'kuerzen' && (x.um ?? 100) === 100 ? s.spiel.rote_linie : [],
  };
}
export function wertSteuer(reg: JahrRegister, x: { id: string; stufe: number }, tag: string): Wert {
  const s = steuer(reg, x.id)!, faktor = x.stufe < 0 ? x.stufe / 2 : x.stufe, f = (v: number) => anteil(v, faktor), g = geldSteuer(reg, x);
  // Energie und Tabak ab dem nächsten Monat: 2011 je Restmonat ein Zwölftel
  const geld2011 = s.wirkt_ab === 'naechster_monat' ? rund((g.voll * (12 - Number(tag.slice(5, 7)))) / 12) : 0;
  return { ...g, geld2011, level: map(s.sofort, f), partner: map(s.partner, f), gruppen: map(s.gruppen, f) as Zahlen, aerger: {}, rot: x.stufe >= 1 ? s.rote_linie : [] };
}

/** Zählt dieses Vorhaben auf dem Blatt für 2012? */
export const zaehlt = (v: Vorhaben) => v.stand === 'vorhaben' || v.stand === 'entwurf' || v.stand === 'beschlossen';
export const aktiv = (j: Jahr, id: string) => j.vorhaben.find((v) => v.id === id && (zaehlt(v) || v.stand === 'spaeter'));
/** Steckt der Posten schon in einer Steuer, die geändert wurde? */
export const stecktSchon = (j: Jahr, id: string) => Object.entries(STECKT_IN).find(([s, l]) => l.includes(id) && (aktiv(j, s)?.stufe ?? 0) >= 1)?.[0] ?? null;
export const ersparnis2012 = (j: Jahr) => j.vorhaben.reduce((s, v) => s + (zaehlt(v) ? v.bund2012 : 0), 0);
const ersparnis2011 = (j: Jahr) => j.vorhaben.reduce((s, v) => s + (zaehlt(v) || v.stand === 'spaeter' ? v.geld2011 : 0), 0);

/** An welchem Spieltag eine Station im gewählten Tempo gespielt wird: an ihrem eigenen, sonst am letzten davor. */
export function stationTag(reg: JahrRegister, tempo: Tempo, s: Station): string {
  if (s.id === 'eckwerte') return TAG.eckwerte;
  if (s.spieltag >= TAG.silvester) return TAG.silvester;
  return reg.spieljahr.tage.filter((t) => t.tempo.includes(tempo) && t.tag <= s.spieltag).at(-1)!.tag;
}
/** Die Zahl der letzten Station, an der etwas dazu bekannt wurde. */
const bekannt = (reg: JahrRegister, tag: string, feld: 'schulden2011' | 'schulden2012' | 'ausgaben2012') => reg.haushalt.stationen.filter((s) => s.tag <= tag && s[feld] !== undefined).at(-1)?.[feld] ?? null;
export const grenze2012 = (reg: JahrRegister, tag: string) => reg.haushalt.schuldenbremse.filter((b) => b.jahr === 2012 && b.ab <= tag).at(-1)!.hoechstens;

export interface Blatt {
  /** Mio. Euro */
  schulden2011: number; schulden2012: number | null; echt2011: number; echt2012: number | null; ausgaben2012: number | null; einnahmen2012: number | null;
  hoechstens2011: number; hoechstens2012: number; ueberGrenze: boolean;
  /** Summe der Vorhaben, die zählen */
  ersparnis2012: number; ersparnisVoll: number; laender: number;
  zeilen: Vorhaben[];
}
/** Um wie viel deine Vorhaben die Ausgaben senken: Zuschüsse und Regler. Steuern und Steuervorteile ändern die Einnahmen */
export const weniger2012 = (j: Jahr, reg: JahrRegister) => j.vorhaben.reduce((s, v) => s + (zaehlt(v) && ((v.art === 'geld' && !reg.etats.bund.einnahmen.some((p) => v.id === 'geld:etat.' + p.id)) || (v.art === 'subvention' && posten(reg, v.id)!.art === 'finanzhilfe')) ? v.bund2012 : 0), 0);
/** Das Haushaltsblatt zum Zeigen. Ohne Vorhaben stehen da die echten Zahlen des Tages. */
export function blatt(z: Zustand, reg: JahrRegister): Blatt {
  const j = z.jahr!, e = ersparnis2012(j), echt2012 = bekannt(reg, z.tag, 'schulden2012'), echt2011 = bekannt(reg, z.tag, 'schulden2011')!, a = bekannt(reg, z.tag, 'ausgaben2012');
  const offen = j.vorhaben.filter(zaehlt), summe = (l: Vorhaben[], k: 'bund2012' | 'voll' | 'laender') => l.reduce((s, v) => s + v[k], 0);
  const ausgaben2012 = a === null ? null : a - weniger2012(j, reg);
  const schulden2012 = echt2012 === null ? null : echt2012 - e, hoechstens2012 = grenze2012(reg, z.tag);
  return {
    schulden2011: echt2011 - ersparnis2011(j), echt2011, schulden2012, echt2012, ausgaben2012, einnahmen2012: ausgaben2012 === null || schulden2012 === null ? null : ausgaben2012 - schulden2012,
    hoechstens2011: reg.haushalt.schuldenbremse.find((b) => b.jahr === 2011)!.hoechstens, hoechstens2012, ueberGrenze: schulden2012 !== null && schulden2012 > hoechstens2012,
    ersparnis2012: e, ersparnisVoll: summe(offen, 'voll'), laender: summe(offen, 'laender'), zeilen: j.vorhaben,
  };
}
/** Finanzen am Tag des Beschlusses, in Zehntelpunkten, vor dem Tempo. */
export const finanzen = (e: number) => Math.max(-FINANZEN.hoechstens, Math.min(FINANZEN.hoechstens, rund((e * FINANZEN.jeMilliarde) / 1000)));

/** Unterschied zwischen zwei Wirkungen, Schlüssel für Schlüssel. */
export function minus<K extends string>(neu: Partial<Record<K, number>>, alt: Partial<Record<K, number>>): Partial<Record<K, number>> {
  const k = new Set([...Object.keys(neu), ...Object.keys(alt)]) as Set<K>;
  return Object.fromEntries([...k].map((x) => [x, (neu[x] ?? 0) - (alt[x] ?? 0)] as const).filter(([, v]) => v)) as Partial<Record<K, number>>;
}
export function plus<K extends string>(...l: Partial<Record<K, number>>[]): Partial<Record<K, number>> {
  const s: Partial<Record<K, number>> = {};
  for (const o of l) for (const [k, v] of Object.entries(o) as [K, number][]) s[k] = (s[k] ?? 0) + v;
  return s;
}
export const STECKT = STECKT_IN;
