import { SITZE, TAG } from './jahr-daten';
import type { Bundeswahl, BundPartei, Jahr, JahrRegister, Koalition, PartnerId, Umfrage } from './jahr-typen';
import type { Partei } from './typen';
import { PARTEIEN, verschiebe } from './wahl';

const DAZU = 10, SITZE_NEU = 598;
export const GROSSE: BundPartei[] = ['schwarz', 'rot', 'gruen', 'gelb', 'dunkelrot', 'neue'];
const WUNSCHLISTE: Koalition[] = ['schwarz_gelb', 'rot_gruen', 'schwarz_rot', 'schwarz_gruen', 'rot_gruen_gelb', 'rot_gruen_dunkelrot'];
export const parteienIn = (k: Koalition) => k.split('_').filter((p): p is 'schwarz' | 'rot' | 'gruen' | 'gelb' | 'dunkelrot' => ['schwarz', 'rot', 'gruen', 'gelb', 'dunkelrot'].includes(p));
/** Wer mitregiert, die Schwesterpartei im Süden zählt eigens. */
export const partnerIn = (k: Koalition): PartnerId[] => parteienIn(k).flatMap((p) => (p === 'schwarz' ? (['schwarz', 'schwarz_sued'] as PartnerId[]) : [p]));

/** Die letzte Sonntagsfrage vor diesem Tag, am Jahresanfang die erste. */
export const letzteUmfrage = (reg: JahrRegister, tag: string): Umfrage => reg.sonntagsfrage.umfragen.filter((u) => u.ab <= tag).at(-1) ?? reg.sonntagsfrage.umfragen[0]!;
const basis = (u: Umfrage): Record<Partei, number> => ({ schwarz: u.schwarz * 10, rot: u.rot * 10, gruen: u.gruen * 10, gelb: u.gelb * 10, dunkelrot: u.dunkelrot * 10, braun: 0, andere: u.andere * 10 });
/** Sonntagsfrage mit deinen Abweichungen, Zehntelprozent. Ohne sie steht da das Register. */
export const sonntagsfrage = (reg: JahrRegister, j: Jahr, tag: string) => verschiebe(basis(letzteUmfrage(reg, tag)), j.bundDelta);

/** Sainte-Laguë mit Fünf-Prozent-Hürde. Die neue Partei steckt sonst unter „andere“, hier zieht sie eigens ein. */
export function bundSitze(werte: Partial<Record<BundPartei, number>>, zahl = SITZE_NEU): Partial<Record<BundPartei, number>> {
  const drin = GROSSE.filter((p) => (werte[p] ?? 0) >= 50), s = Object.fromEntries(drin.map((p) => [p, 0])) as Record<BundPartei, number>;
  if (drin.length) for (let i = 0; i < zahl; i++) s[drin.reduce((a, b) => (werte[b]! * (2 * s[a] + 1) > werte[a]! * (2 * s[b] + 1) ? b : a))]++;
  return s;
}
export function neuwahl(reg: JahrRegister, delta: Record<Partei, number>, tag: string, ausloeser: PartnerId | null): Bundeswahl {
  // „vor dem Wahltag“: Was am Wahltag selbst erschiene, zählt nicht
  const u = reg.sonntagsfrage.umfragen.filter((x) => x.ab < tag).at(-1) ?? reg.sonntagsfrage.umfragen[0]!, schuld = ausloeser && ((ausloeser === 'schwarz_sued' ? 'schwarz' : ausloeser) as Partei);
  const werte = verschiebe(basis(u), delta, schuld ? { [schuld]: -DAZU } : {});
  const davonNeue = Math.floor((werte.andere * (u.davon_neue ?? 0)) / u.andere);
  const sitze = bundSitze({ ...Object.fromEntries(PARTEIEN.filter((p) => p !== 'andere' && p !== 'braun').map((p) => [p, werte[p]])), neue: (u.davon_neue ?? 0) >= 5 ? davonNeue : 0 });
  const passt = WUNSCHLISTE.find((k) => parteienIn(k).every((p) => sitze[p]) && parteienIn(k).reduce((s, p) => s + sitze[p]!, 0) * 2 > SITZE_NEU);
  return { tag, umfrage: u.ab, werte, davonNeue, sitze, koalition: passt ?? 'geschaeftsfuehrend' };
}

const tagPlus = (tag: string, n: number) => new Date(Date.parse(tag + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export { tagPlus };
/** Erster Sonntag, der mindestens 63 Tage nach der verlorenen Abstimmung liegt. */
export function wahltagNach(tag: string) {
  const d = tagPlus(tag, 63), w = new Date(d + 'T00:00:00Z').getUTCDay();
  return tagPlus(d, (7 - w) % 7);
}
export const imSpiel = (wahltag: string) => wahltag <= TAG.letzteWahl;

/** Sitze der Partner an diesem Tag, nach einer Neuwahl die neuen. */
export function sitzeVon(j: Jahr, tag: string, partner: readonly PartnerId[]): number {
  if (j.wahl) return partner.reduce((s, p) => s + (p === 'schwarz_sued' ? 0 : (j.wahl!.sitze[p] ?? 0)), 0);
  const s = SITZE.filter((x) => x.ab <= tag).at(-1)!.sitze;
  return partner.reduce((n, p) => n + s[p], 0);
}
/** Mehrheit der Mitglieder: 312, ab 03.03. 311, nach der Neuwahl 300. */
export const mehrheit = (j: Jahr, tag: string) => Math.floor((j.wahl ? SITZE_NEU : SITZE.filter((x) => x.ab <= tag).at(-1)!.alle) / 2) + 1;
