import { inhalteJahr as inhalte } from '../src/inhalte';
import type { JZ } from '../src/regeln/jahr-kern';
import type { JahrAktion, JahrProtokoll, JahrRolle, LandId, Platz, WunschAntwort } from '../src/regeln/jahr-typen';
import { anfangJahr, angebote, anrufeHeute, gesperrtAlsNachrichtJahr, gesperrtJahr, neuesJahr, spieleJahr, tueJahr } from '../src/regeln/jahr';
import { handyRest, nachholbar, nachrichten, planMinuten, sichtbar, tagesBeitraege, tagesPrivat, tagesThemen, terminGrund } from '../src/regeln/spiel';
import type { Antwort, Tempo, Thema } from '../src/regeln/typen';
import { mische, zufall } from './helfer';

export type W = () => number;
export interface JahrArt {
  /** Themen in der Reihenfolge, in der sie in den Tag sollen */
  waehle?: (z: JZ, t: Thema[], w: W) => Thema[];
  antworte: (z: JZ, a: Antwort[], frage: string, w: W) => Antwort;
  presse?: (w: W) => boolean;
  abends?: boolean;
  wunsch?: (z: JZ, w: W) => WunschAntwort;
  anruf?: (w: W) => 'erklaeren' | 'nachbessern' | 'auflegen' | null;
  drohung?: (w: W) => 'nachgeben' | 'bedingung' | 'hart';
  angebot?: (z: JZ, w: W) => 'rot' | 'gruen' | 'dunkelrot' | null;
  platz?: (z: JZ) => Platz | null;
  /** Vorschläge am Morgen: Ämter, Regler, Geld. Was die Regeln gerade verbieten, fällt weg */
  morgens?: (z: JZ, w: W) => JahrAktion[];
  start?: LandId;
}
export const passt = (l: Thema[]) => {
  const plan: string[] = [];
  for (const t of l) if (plan.length < 3 && planMinuten(inhalte, [...plan, t.id]) <= 540) plan.push(t.id);
  return plan;
};
const fristZuerst = (l: Thema[], w: W) => [...l.filter((t) => t.frist).sort((a, b) => a.bis.localeCompare(b.bis)), ...mische(l.filter((t) => !t.frist), w)];
export const echte = (_z: JZ, a: Antwort[], frage: string) => {
  const e = a.find((x) => x.echt);
  if (!e) throw new Error('Keine echte Antwort wählbar: ' + frage);
  return e;
};
export const WIE_IN_ECHT: JahrArt = { antworte: echte, abends: true };

export function spielJahr(art: JahrArt, rolle: JahrRolle, tempo: Tempo, saat = 1, bis = '9999') {
  const p: JahrProtokoll = neuesJahr(rolle, tempo, inhalte, art.start), w = zufall(saat + 7), tage: { tag: string; themen: number }[] = [];
  let z = anfangJahr(p, inhalte);
  const mach = (a: JahrAktion) => {
    p.aktionen.push(a);
    z = tueJahr(z, a, inhalte);
  };
  while (z.tag < bis && (z.phase !== 'ende' || z.jahr.zwischenbild)) {
    if (z.jahr.zwischenbild) {
      mach({ a: 'weiter' });
      continue;
    }
    // Gezählt am Anfang des Morgens: Wer im Ausschuss den Krach beendet, hat danach vielleicht nichts mehr offen
    tage.push({ tag: z.tag, themen: tagesThemen(z, inhalte).length });
    const platz = art.platz?.(z);
    if (platz) mach({ a: 'platz', platz });
    for (const a of art.morgens?.(z, w) ?? []) {
      const vorher = z;
      try { mach(a); } catch { p.aktionen.pop(); z = vorher; }
    }
    for (let x; (x = z.jahr.ausschuss?.wuensche.find((y) => !y.antwort)); ) mach({ a: 'wunsch', partner: x.partner, antwort: art.wunsch?.(z, w) ?? 'verschieben' });
    for (const d of [...z.jahr.drohungen]) mach({ a: 'drohung', posten: d.posten, wahl: art.drohung?.(w) ?? 'hart' });
    for (const a of anrufeHeute(z, inhalte)) {
      const wahl = art.anruf?.(w);
      if (wahl) try { mach({ a: 'anruf', posten: a.posten, wahl }); } catch { p.aktionen.pop(); mach({ a: 'anruf', posten: a.posten, wahl: 'erklaeren' }); }
    }
    const an = art.angebot?.(z, w);
    if (an && angebote(z, inhalte).some((x) => x.an === an)) mach({ a: 'angebot', an });
    const presse = (art.presse ?? ((x) => x() < 0.5))(w), alle = tagesThemen(z, inhalte);
    const offen = alle.filter((t) => !terminGrund(t, presse));
    mach({ a: 'beginne', termine: passt((art.waehle ?? ((_z, t, x) => fristZuerst(t, x)))(z, offen, w)), privat: tagesPrivat(z, inhalte)[0]!.id, presse });
    while (z.phase === 'termin') {
      const frage = z.plan[z.stelle]!;
      while (z.runde) mach({ a: 'antwort', wahl: art.antworte(z, sichtbar(z, z.runde).filter((a) => !gesperrtJahr(z, a, inhalte)), frage, w).id });
      mach({ a: 'weiter' });
    }
    if (z.phase === 'privat') mach({ a: 'weiter' });
    if (art.abends && w() < 0.7) {
      const [b] = tagesBeitraege(z, inhalte);
      if (b && w() < 0.5) mach({ a: 'post', id: b.id });
      for (const n of nachrichten(z, inhalte)) if (!n.wenn && n.antworten && z.handyFertig[n.id] === undefined && w() < 0.3) mach({ a: 'handy', id: n.id, wahl: 0 });
      for (const t of nachholbar(z, inhalte)) {
        const frei = sichtbar(z, t).filter((a) => !gesperrtAlsNachrichtJahr(z, a, inhalte));
        if (handyRest(z) >= 30 && frei.length && (art.antworte !== echte || frei.some((a) => a.echt))) mach({ a: 'nachholen', id: t.id, wahl: art.antworte(z, frei, t.id, w).id });
      }
    }
    mach({ a: 'schlafen', handyAus: z.amHandy === 0 });
  }
  return { z, p, tage, neu: () => spieleJahr(p, inhalte) };
}
const zieh = <X>(l: X[], w: W) => l[Math.floor(w() * l.length)]!;
export const WUERFELN: JahrArt = {
  waehle: (_z, t, w) => mische(t, w), antworte: (_z, a, _f, w) => zieh(a, w), abends: true,
  wunsch: (_z, w) => zieh(['erfuellen', 'verschieben', 'ablehnen'], w), anruf: (w) => zieh(['erklaeren', 'nachbessern', 'auflegen', null], w), drohung: (w) => zieh(['nachgeben', 'bedingung', 'hart'], w), angebot: (_z, w) => zieh(['rot', 'gruen', 'dunkelrot', null], w),
};
