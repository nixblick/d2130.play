import { HILFT_AB } from './jahr-daten';
import { bewege, erfuelle, hatMehrheit, hebe, melde, offeneWuensche, pruefeKrise, regiere, standVon, stimme, verprellt, type JZ } from './jahr-kern';
import type { Hintergespraech, HinterKreis, HinterWirkung, JahrRegister, Koalition, PartnerId } from './jahr-typen';
import { mehrheit, partnerIn, sitzeVon, tagPlus } from './jahr-wahl';
import { pruefeLand } from './land';
import { gemischt, grenze, istStill } from './spiel';
import type { Inhalte, Partei } from './typen';
import { kappe } from './wahl';

/**
 * Hinter den Kulissen: Gespräche in den Wochen, die das Spiel überspringt, dein Draht zu den Parteien und neue Mehrheiten ohne Neuwahl.
 * Beschreibung: docs/hinter-den-kulissen.md. Alle Wirkungen sind SPIELANNAHMEN, Sitze und Fristen sind echt.
 * Wer nichts davon anfasst, für den bleibt alles, wie es war: Alte Spielstände führen auf dasselbe Ergebnis.
 */
export const NETZ = { hoechstens: 5, /** ab hier verhandelt eine Partei mit dir */ redet: 2, treffenAkku: 10, wuensche: 2, /** so lange nach der verlorenen Vertrauensfrage kann der Bundestag aufgelöst werden, Art. 68 GG */ frist: 21 };

// ---------- Gespräche dazwischen ----------
export const kreis = (z: JZ): HinterKreis => z.jahr.bund ?? (z.amt && z.amt !== 'frei' ? 'land' : 'frei');
const zahl = (tage: number) => (tage < 5 ? 0 : tage < 14 ? 1 : tage < 35 ? 2 : 3);
function passt(z: JZ, g: Hintergespraech, von: string, bis: string) {
  const j = z.jahr, w = g.wenn ?? {}, k = j.weichen.koalition2011!;
  if ((g.seit ?? 0) > (z.stand ?? 0) || j.gehoert.includes(g.id) || !g.fuer.includes(kreis(z)) || (g.von ?? '') > bis || (g.bis ?? '9999') < von) return false;
  // Angesetzt wird zwischen den beiden Tagen, nie an einem von ihnen: Wer erst am Ende beginnt oder schon am Anfang endet, passt nicht hinein
  if (j.regeln >= 1 && ((g.von ?? '') >= bis || (g.bis ?? '9999') <= von)) return false;
  // Rückhalt hat nur, wer regiert. Für alle anderen wäre eine Antwort, die ihn kostet, umsonst
  if (j.regeln >= 2 && z.amt !== 'regierung' && g.antworten.some((a) => a.w.rueckhalt)) return false;
  if (w.lage) {
    const lage = j.wahltag ? 'wahlkampf' : ['minderheit', 'geschaeftsfuehrend'].includes(k) ? 'minderheit' : j.weichen.krise2011 !== 'ruhe' ? 'krach' : j.wahl || k !== 'schwarz_gelb' ? 'neu' : 'ruhe';
    if (!w.lage.includes(lage)) return false;
  }
  return !(w.regiert && !j.regiert.includes(w.regiert)) && !(w.draussen && j.regiert.includes(w.draussen)) && !(w.gestrichen && !j.vorhaben.some((v) => v.id === w.gestrichen && v.von === 'du' && v.hebel === 'kuerzen')) && !(w.draht && (j.netz[w.draht] ?? 0) < NETZ.redet);
}
/** Wer meldet sich zwischen `von` und `bis`? Erst, was mit deiner Lage zu tun hat, dann was zur Zeit passt. Keine Partei zweimal, Leute ohne Partei schon */
export function ladeGespraeche(z: JZ, inhalte: Inhalte, von: string, bis: string) {
  const j = z.jahr, n = istStill(bis) || z.phase === 'ende' ? 0 : zahl((Date.parse(bis) - Date.parse(von)) / 864e5);
  j.hinter = [];
  if (!n) return;
  const rang = (g: Hintergespraech) => (g.wenn?.gestrichen ? 0 : g.wenn?.lage || g.wenn?.draht ? 1 : g.bis ? 2 : 3);
  const alle = gemischt(von + z.rolle, (inhalte.hinter ?? []).filter((g) => passt(z, g, von, bis))).sort((a, b) => rang(a) - rang(b)), wahl: Hintergespraech[] = [];
  for (const g of alle) if (wahl.length < n && !wahl.some((x) => x.partei === g.partei && (g.partei !== null || j.regeln < 1))) wahl.push(g);
  const still = (tag: string) => istStill(tag) || inhalte.stilletage.some((s) => s.von <= tag && tag <= s.bis), tage = (Date.parse(bis) - Date.parse(von)) / 864e5;
  wahl.sort((a, b) => (a.von ?? '').localeCompare(b.von ?? ''));
  for (const [i, g] of wahl.entries()) {
    let tag = tagPlus(von, Math.max(1, Math.round((tage * (i + 1)) / (wahl.length + 1))));
    if (g.von && tag < g.von) tag = g.von;
    if (g.bis && tag > g.bis && g.bis > von) tag = g.bis;
    while (still(tag) && tag < bis) tag = tagPlus(tag, 1);
    if (tag < bis) j.hinter.push({ id: g.id, tag, von });
  }
  j.hinter.sort((a, b) => a.tag.localeCompare(b.tag));
}
export function wirkeHinter(z: JZ, reg: JahrRegister, w: HinterWirkung) {
  const j = z.jahr;
  for (const [p, v] of Object.entries(w.netz ?? {}) as [PartnerId, number][]) j.netz[p] = grenze((j.netz[p] ?? 0) + v, NETZ.hoechstens);
  for (const [p, v] of Object.entries(w.partner ?? {}) as [PartnerId, number][]) bewege(z, p, v);
  for (const [g, v] of Object.entries(w.gruppen ?? {})) stimme(z, reg, g, v);
  for (const [p, v] of Object.entries(w.bund ?? {}) as [Partei, number][]) j.bundDelta[p] = kappe(j.bundDelta[p] + v);
  hebe(z, w.level ?? {});
  z.akku = grenze(z.akku + (w.akku ?? 0), 100);
  z.nah = grenze(z.nah + (w.nah ?? 0), 100);
  z.beliebt = grenze(z.beliebt + (w.beliebt ?? 0), 100);
  z.ton = grenze(z.ton + (w.ton ?? 0), 100);
  if (w.rueckhalt && z.amt === 'regierung') z.rueckhalt = grenze(z.rueckhalt + w.rueckhalt, 100);
}
export function sprich(z: JZ, inhalte: Inhalte, reg: JahrRegister, id: string, wahl: string): string | null {
  const g = inhalte.hinter?.find((x) => x.id === id), a = g?.antworten.find((x) => x.id === wahl);
  if (!z.jahr.hinter.some((x) => x.id === id) || !g || !a) return 'Dieses Gespräch gibt es gerade nicht';
  z.jahr.hinter = z.jahr.hinter.filter((x) => x.id !== id);
  z.jahr.gehoert.push(id);
  wirkeHinter(z, reg, a.w);
  pruefeKrise(z, reg);
  // Auch im Land gilt der neue Rückhalt sofort, nicht erst am nächsten Morgen
  if (z.jahr.regeln >= 1) pruefeLand(z);
  return null;
}
/** Ein Kaffee ohne Protokoll. Er bringt Draht, kostet Akku, und in der Koalition merkt man es */
export function treffenGrund(z: JZ, an: PartnerId): string | null {
  const j = z.jahr;
  if (z.phase !== 'planen' || !j.bund) return 'Das geht morgens und nur mit einem Platz im Bund';
  if (istStill(z.tag)) return 'Heute nicht';
  if (an === 'schwarz' || an === 'schwarz_sued' || (j.netz[an] ?? 0) >= NETZ.hoechstens) return 'Hier kennt ihr euch schon gut genug';
  if (verprellt(z, an)) return 'Dort will gerade niemand mit dir reden';
  if (j.treffenTag === z.tag) return 'Ein Treffen am Tag reicht, sonst fällt es auf';
  return z.akku < NETZ.treffenAkku + 5 ? 'Dafür fehlt dir heute der Akku' : null;
}
export function triff(z: JZ, an: PartnerId) {
  z.jahr.treffenTag = z.tag;
  z.akku = grenze(z.akku - NETZ.treffenAkku, 100);
  z.jahr.netz[an] = grenze((z.jahr.netz[an] ?? 0) + 1, NETZ.hoechstens);
  bewege(z, an, 6);
  if (z.jahr.bund === 'regierung' && !z.jahr.regiert.includes(an)) for (const p of z.jahr.regiert) if (p !== 'schwarz') bewege(z, p, -2);
}

// ---------- Neue Mehrheiten ohne Neuwahl ----------
export type WegId = 'schwarz_gelb' | 'schwarz_rot' | 'schwarz_gruen';
export interface Weg { id: WegId; mit: PartnerId; sitze: number; noetig: number; draht: number; /** warum es heute nicht geht */ grund: string | null; preis: { nr: number; text: string }[] }
/** Bis wann lässt sich eine angesetzte Neuwahl noch abwenden? null: Es ist keine angesetzt, oder es ist zu spät */
export function abwendbarBis(z: JZ): string | null {
  const verloren = z.jahr.abstimmungen.findLast((a) => a.id === 'vertrauen' && !a.angenommen);
  const bis = z.jahr.wahltag && verloren ? tagPlus(verloren.tag, NETZ.frist) : null;
  return bis && z.tag <= bis ? bis : null;
}
/** Wer könnte jetzt mit wem regieren? Leer, solange eine Mehrheit steht oder die Neuwahl nicht mehr aufzuhalten ist */
export function wege(z: JZ, reg: JahrRegister): Weg[] {
  const j = z.jahr, k = j.weichen.koalition2011;
  if (z.phase !== 'planen' || !j.bund || j.wahl || j.regiert[0] !== 'schwarz' || istStill(z.tag)) return [];
  if (j.wahltag ? !abwendbarBis(z) : k !== 'minderheit') return [];
  return (['schwarz_gelb', 'schwarz_rot', 'schwarz_gruen'] as const).filter((id) => id !== k).map((id) => {
    const mit = partnerIn(id).at(-1)!, draht = j.netz[mit] ?? 0, reicht = draht >= NETZ.redet || standVon(z, reg, mit) >= HILFT_AB;
    const grund = verprellt(z, mit) ? 'Dort will gerade niemand mit dir reden' : reicht ? null : 'Dafür kennt ihr euch noch zu wenig. Trefft euch erst einmal';
    return { id, mit, sitze: sitzeVon(j, z.tag, partnerIn(id)), noetig: mehrheit(j, z.tag), draht, grund, preis: offeneWuensche(z, mit).slice(0, NETZ.wuensche).map((nr) => ({ nr, text: reg.partner.find((x) => x.id === mit)!.will[nr]! })) };
  });
}
/** Die neue Koalition steht. Ihr Preis sind zwei Wünsche, dafür fällt eine angesetzte Neuwahl aus */
export function schmiede(z: JZ, reg: JahrRegister, w: Weg) {
  const j = z.jahr, vorNeuwahl = !!j.wahltag, vorher = [...j.regiert];
  // In der Opposition sind es deine Wünsche, und du ziehst mit ins Kabinett
  for (const { nr, text } of w.preis) erfuelle(z, reg, w.mit, nr, text);
  regiere(z, w.id as Koalition, { schwarz_gelb: 40, schwarz_rot: 50, schwarz_gruen: 48 }[w.id]);
  for (const p of vorher) if (!j.regiert.includes(p)) {
    j.netz[p] = 0;
    bewege(z, p, -10);
  }
  if (w.id !== 'schwarz_gelb') bewege(z, 'schwarz_sued', -5);
  if (vorNeuwahl) {
    j.wahltag = null;
    j.weichen.neuwahl2011 = 'abgewendet';
    j.krisentage = j.krisentage.filter((d) => d <= z.tag);
  }
  j.ausloeser = null;
  if (j.bund === 'opposition') {
    j.bund = 'regierung';
    j.platzSeit = z.tag;
  }
  // Am nächsten Tag ist eine Frage zur neuen Regierung da, nicht erst in Wochen
  j.krisentage.push(tagPlus(z.tag, 1));
  const name = (p: PartnerId) => reg.partner.find((x) => x.id === p)!.name;
  melde(z, { art: 'koalition', text: `${name('schwarz')} und ${name(w.mit)} regieren zusammen${vorNeuwahl ? '. Die Neuwahl fällt aus' : ', ohne Neuwahl'}${hatMehrheit(j) ? '' : `. ${w.noetig - w.sitze} Sitze fehlen zur Mehrheit`}` });
}
