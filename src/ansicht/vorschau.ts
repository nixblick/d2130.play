import { inhalteJahr } from '../inhalte';
import { kopie } from '../regeln/kopie';
import { ROTE_ANTWORTEN } from '../regeln/jahr-daten';
import { posten, stationTag, stecktSchon, steuer } from '../regeln/jahr-geld';
import { pruefeKrise, wendeJahr, type JZ } from '../regeln/jahr-kern';
import { rolleIn, sichtbar, tagesThemen, LEVEL } from '../regeln/spiel';
import { tueJahr } from '../regeln/jahr';
import { blattAkku, blattGrund, etatAkku, etatGeld, etatGrund, etatPosten, etatStand } from '../regeln/etat';
import type { EtatEbene, HebelId, JahrAktion, JahrWirkung, Meldung, PartnerId, Vorhaben, Zahlen } from '../regeln/jahr-typen';
import type { Antwort, LevelId, Thema } from '../regeln/typen';

/**
 * Vorschau im Spieljahr: Die Regeln rechnen die Entscheidung auf einer Kopie des Spielstands durch, verglichen wird vorher mit nachher.
 * So steht in der Vorschau genau das, was danach passiert, mit allen Kappungen und Fristen. Nichts davon ändert das Spiel.
 */
export interface Effekt {
  geld2012: number;
  /** je Jahr, wenn alles wirkt: Bund, und Länder mit Gemeinden */
  voll: number; laenderGeld: number;
  partner: Partial<Record<PartnerId, number>>; gruppen: Zahlen; laender: Zahlen; level: Partial<Record<LevelId, number>>;
  /** Druck auf die Regierung, je Posten oder Steuer: was dazukommt und wo er danach steht */
  druck: Record<string, [dazu: number, stand: number]>;
  /** Gruppen, die es erst in den nächsten Monaten merken */
  spaeter: string[];
  /** Krach oder Rückzug, den es sofort auslöst */
  krach: Meldung[];
  /** nach der letzten Runde beschlossen: zählt nicht mehr für 2012 */
  zuSpaet: boolean;
}
const reg = inhalteJahr.jahr!;
const zaehlt = (v: Vorhaben) => ['vorhaben', 'entwurf', 'beschlossen'].includes(v.stand);
const diff = <K extends string>(a: Partial<Record<K, number>>, b: Partial<Record<K, number>>) =>
  Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)] as K[])].map((k) => [k, (b[k] ?? 0) - (a[k] ?? 0)] as const).filter(([, v]) => v)) as Partial<Record<K, number>>;
/** Nach der letzten Station bewegt Druck nichts mehr, dann steht er auch nicht da */
export const druckZaehlt = (z: JZ) => z.tag <= stationTag(reg, z.tempo, reg.haushalt.stationen.find((s) => s.id === 'bereinigung')!);
const druckDazu = (z: JZ, dazu: Zahlen): Effekt['druck'] => (druckZaehlt(z) ? Object.fromEntries(Object.entries(dazu).map(([k, v]) => [k, [v, z.jahr.druck[k] ?? 0] as [number, number]])) : {});
export function vergleiche(a: JZ, b: JZ): Effekt {
  const summe = (z: JZ, k: 'bund2012' | 'voll' | 'laender') => z.jahr.vorhaben.reduce((s, v) => s + (zaehlt(v) || (k !== 'bund2012' && v.stand === 'spaeter') ? v[k] : 0), 0);
  const gruppen = diff(a.jahr.gruppen, b.jahr.gruppen) as Zahlen, dazu = b.jahr.spaeter.slice(a.jahr.spaeter.length);
  for (const s of dazu) gruppen[s.gruppe] = (gruppen[s.gruppe] ?? 0) + s.wert;
  return {
    geld2012: summe(b, 'bund2012') - summe(a, 'bund2012'), voll: summe(b, 'voll') - summe(a, 'voll'), laenderGeld: summe(b, 'laender') - summe(a, 'laender'),
    partner: diff(a.jahr.einfluss, b.jahr.einfluss), gruppen, laender: diff(a.jahr.laender, b.jahr.laender) as Zahlen,
    level: Object.fromEntries(LEVEL.map((k) => [k, b.level[k] - a.level[k]] as const).filter(([, v]) => v)), spaeter: dazu.map((s) => s.gruppe),
    druck: druckDazu(b, diff(a.jahr.druck, b.jahr.druck) as Zahlen),
    krach: b.jahr.chronik.slice(a.jahr.chronik.length).filter((m) => ['krach', 'rueckzug', 'vertrauen'].includes(m.art)), zuSpaet: b.jahr.vorhaben.some((v) => v.stand === 'spaeter' && !a.jahr.vorhaben.some((x) => x.id === v.id && x.stand === 'spaeter' && x.voll === v.voll) && v.voll !== 0),
  };
}
/** Was eine Handlung am Morgen auslöst. null: Die Regeln erlauben sie gerade nicht */
export function probe(z: JZ, a: JahrAktion): Effekt | null {
  try {
    return vergleiche(z, tueJahr(z, a, inhalteJahr));
  } catch {
    return null;
  }
}
/** Eine Vorlage: Regler oder Posten vom Blatt. `grund` sagt, warum sie gerade nicht geht, die Folgen stehen trotzdem da */
export interface Probe { grund: string | null; akku: number; e: Effekt | null; danach: JZ | null; beliebt: number; rueckhalt: number }
function probeVorlage(z: JZ, a: JahrAktion, grund: string | null, akku: number): Probe {
  let danach: JZ | null = null;
  // Fehlt nur Kraft oder Zeit, rechnet die Vorschau, als wäre beides da
  const vorher: JZ = grund ? { ...z, akku: 100, phase: 'planen', jahr: { ...z.jahr, vorlagen: { tag: '', n: 0 } } } : z;
  try {
    danach = tueJahr(vorher, a, inhalteJahr);
  } catch { /* Dann verbieten es die Regeln ganz, und `grund` sagt warum */ }
  return { grund, akku, danach, e: danach && vergleiche(z, danach), beliebt: danach ? danach.beliebt - z.beliebt : 0, rueckhalt: danach ? danach.rueckhalt - z.rueckhalt : 0 };
}
export function probeEtat(z: JZ, ebene: EtatEbene, plan: Zahlen, kredit?: number): Probe & { geld: number } {
  const a = { a: 'etat' as const, ebene, plan, ...(kredit !== undefined && { kredit }) };
  return { ...probeVorlage(z, a, etatGrund(z, reg, a), etatAkku(z, reg, a)), geld: Object.entries(plan).reduce((s, [id, pct]) => { const p = etatPosten(reg, ebene, id)!; return s + etatGeld(p, pct) - etatGeld(p, etatStand(z, ebene, id)); }, 0) };
}
/** Der Kredit, mit dem die Kasse aufgeht: Fehlt etwas, borgst du es. Bleibt etwas übrig, zahlst du damit Schulden ab */
export function passenderKredit(kasse: number, kredit: number, bank: { schritt: number; hoechstens: number }) {
  return Math.max(-bank.hoechstens, Math.min(bank.hoechstens, kredit + (kasse < 0 ? Math.ceil(-kasse / bank.schritt) : -Math.floor(kasse / bank.schritt)) * bank.schritt));
}
export function probeBlatt(z: JZ, l: Omit<Extract<JahrAktion, { a: 'blatt' }>, 'a'>): Probe {
  const a = { a: 'blatt' as const, ...l };
  return probeVorlage(z, a, blattGrund(z, reg, a), blattAkku(a));
}
function wende(z: JZ, w: JahrWirkung, name: string): Effekt {
  const b = kopie(z);
  wendeJahr(b, reg, w, { pfad: 'vorschau', name, voll: z.jahr.bund === 'regierung' });
  pruefeKrise(b, reg);
  return vergleiche(z, b);
}
export function probeHebel(z: JZ, id: string, hebel: HebelId, um: number): Effekt | string {
  const in_ = stecktSchon(z.jahr, id);
  if (in_) return `Steckt schon in deiner Änderung bei „${steuer(reg, in_)!.name}“.`;
  return wende(z, { subvention: [{ id, hebel, um }] }, posten(reg, id)!.name);
}
export function probeSteuer(z: JZ, id: string, stufe: number): Effekt {
  return wende(z, { steuer: [{ id, stufe }] }, steuer(reg, id)!.name);
}

/** Eine Frage, in der man an diesem Posten oder dieser Steuer drehen kann */
export interface Weg { t: Thema; hebel: { hebel?: HebelId; um?: number; stufe?: number; druck?: number }[] }
const alle = (l: Antwort[]): Antwort[] => l.flatMap((a) => [a, ...(a.weiter ? alle(a.weiter.antworten) : [])]);
/** Alle Fragen des Jahres zu einem Posten, für die Rolle, in der man gerade ist */
export function wege(z: JZ, id: string): Weg[] {
  return inhalteJahr.themen.filter((t) => t.fuer.includes(rolleIn(z, t.gebiet))).flatMap((t) => {
    const hebel = alle(sichtbar({ ...z }, { satz: '', antworten: t.antworten, gebiet: t.gebiet })).flatMap((a) => {
      const j = a.w.jahr;
      return [...(j?.subvention ?? []).filter((s) => s.id === id && s.hebel !== 'behalten').map((s) => ({ hebel: s.hebel, um: s.um ?? 100 })), ...(j?.steuer ?? []).filter((s) => s.id === id).map((s) => ({ stufe: s.stufe })), ...(j?.druck?.[id] ? [{ druck: j.druck[id] }] : [])];
    });
    return hebel.length ? [{ t, hebel }] : [];
  }).sort((a, b) => a.t.von.localeCompare(b.t.von));
}
export const heuteDran = (z: JZ, id: string) => z.phase === 'planen' && tagesThemen(z, inhalteJahr).some((t) => t.id === id);

/** Was die letzte Antwort wirklich bewirkt hat */
export function ausLetzte(z: JZ): Effekt | null {
  const l = z.jahr.letzte, neu = l ? z.jahr.vorhaben.filter((v) => l.vorhaben.includes(v.id)) : [];
  if (!l) return null;
  const e: Effekt = { ...l, voll: neu.reduce((s, v) => s + v.voll, 0), laenderGeld: neu.reduce((s, v) => s + v.laender, 0), level: {}, spaeter: [], krach: [], druck: druckDazu(z, l.druck), zuSpaet: neu.some((v) => v.stand === 'spaeter' && v.voll !== 0) };
  return leer(e) ? null : e;
}
export const leer = (e: Effekt) => !e.geld2012 && !e.voll && !e.krach.length && ![e.partner, e.gruppen, e.laender, e.druck].some((o) => Object.keys(o).length);

/** Rote Linien, die eine Antwort überschreitet. Vorher warnen ist nur fair */
export function roteLinien(pfad: string, a: Antwort): PartnerId[] {
  const j = a.w.jahr, l: PartnerId[] = [];
  for (const s of j?.subvention ?? []) if (s.hebel === 'kuerzen' && (s.um ?? 100) === 100) l.push(...posten(reg, s.id)!.spiel.rote_linie);
  for (const s of j?.steuer ?? []) if (s.stufe >= 1) l.push(...steuer(reg, s.id)!.rote_linie);
  const r = ROTE_ANTWORTEN[`${pfad}.${a.id}`];
  return [...new Set(r ? [...l, r] : l)];
}
