import { inhalte } from '../src/inhalte';
import { gesperrt, gesperrtAlsNachricht, handyRest, nachholbar, nachrichten, tagesBeitraege, neuesProtokoll, planMinuten, sichtbar, spiele, tagesPrivat, tagesThemen, terminGrund, tue, anfang } from '../src/regeln/spiel';
import type { Aktion, Amt, Nachricht, Protokoll, Rolle, Tempo, Thema, Tonfall, Zustand } from '../src/regeln/typen';

export const zufall = (saat: number) => () => (saat = (saat * 16807) % 2147483647) / 2147483647;
export interface Art {
  waehle: (z: Zustand, themen: Thema[], wuerfel: () => number) => string[];
  antworte: (z: Zustand, moeglich: number[], wuerfel: () => number) => number;
  presse?: (wuerfel: () => number) => boolean;
  privat?: boolean;
  /** arbeitet abends am Handy weiter */
  abends?: boolean;
  handy?: (n: Nachricht, wuerfel: () => number) => boolean;
  /** Antwort auf den Anruf nach der Wahl. Ohne Angabe klingelt es umsonst */
  amt?: (wuerfel: () => number) => Amt;
}

/** Füllt den Tag der Reihe nach, bis neun Stunden oder drei Termine voll sind. */
export const passend = (liste: Thema[]) => {
  const plan: string[] = [];
  for (const t of liste) if (plan.length < 3 && planMinuten(inhalte, [...plan, t.id]) <= 540) plan.push(t.id);
  return plan;
};
export const mische = <X>(l: X[], w: () => number) => l.map((x) => [w(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

export function durchlauf(art: Art, rolle: Rolle, tempo: Tempo, saat = 1) {
  const p: Protokoll = neuesProtokoll(rolle, tempo, inhalte);
  let z = anfang(p, inhalte);
  const w = zufall(saat + 7);
  const themenJeTag: number[] = [];
  const mach = (a: Aktion) => {
    p.aktionen.push(a);
    z = tue(z, a, inhalte);
  };
  while (z.phase !== 'ende') {
    if (art.amt && z.wahlSt && z.amt === null) mach({ a: 'amt', amt: art.amt(w) });
    const presse = art.presse?.(w) ?? false;
    const alleThemen = tagesThemen(z, inhalte), themen = alleThemen.filter((t) => !terminGrund(t, presse));
    themenJeTag.push(alleThemen.length);
    // Wer mag, beantwortet auch, was am Handy ankommt.
    for (const n of nachrichten(z, inhalte)) if (art.handy?.(n, w) && n.antworten && z.handyFertig[n.id] === undefined) mach({ a: 'handy', id: n.id, wahl: Math.floor(w() * n.antworten.length) });
    const termine = art.waehle(z, themen, w);
    const priv = art.privat ? tagesPrivat(z, inhalte)[0]!.id : null;
    mach({ a: 'beginne', termine, privat: priv, presse });
    while (z.phase === 'termin') {
      while (z.runde) {
        const alle = sichtbar(z, z.runde);
        mach({ a: 'antwort', wahl: alle[art.antworte(z, alle.map((_, i) => i).filter((i) => !gesperrt(z, alle[i]!)), w)]!.id });
      }
      mach({ a: 'weiter' });
    }
    if (z.phase === 'privat') mach({ a: 'weiter' });
    if (art.abends && w() < 0.7) {
      const [b] = tagesBeitraege(z, inhalte);
      if (b && w() < 0.5) mach({ a: 'post', id: b.id });
      for (const t of nachholbar(z, inhalte)) {
        const frei = sichtbar(z, t).map((_, i) => i).filter((i) => !gesperrtAlsNachricht(z, sichtbar(z, t)[i]!));
        if (handyRest(z) >= 30 && frei.length) mach({ a: 'nachholen', id: t.id, wahl: sichtbar(z, t)[art.antworte({ ...z, runde: { satz: t.satz, antworten: t.antworten, gebiet: t.gebiet } }, frei, w)]!.id });
      }
    }
    mach({ a: 'schlafen', handyAus: z.amHandy === 0 });
  }
  return { z, p, themenJeTag, neu: () => spiele(p, inhalte) };
}

export const wieInEcht: Art = {
  waehle: (_z, themen, w) => passend([...themen.filter((t) => t.frist).sort((a, b) => a.bis.localeCompare(b.bis)), ...mische(themen.filter((t) => !t.frist), w)]),
  antworte: (z, moeglich) => {
    const i = moeglich.find((n) => sichtbar(z, z.runde!)[n]!.echt);
    if (i === undefined) throw new Error('Keine echte Antwort wählbar: ' + z.plan[z.stelle]);
    return i;
  },
  presse: (w) => w() < 0.5,
  privat: true,
  abends: true,
  // Meldungen mit Vorgeschichte sind eigene Entscheidungen, in echt blieben sie unbeantwortet.
  handy: (n, w) => !n.wenn && w() < 0.7,
};
export const garNichts: Art = { waehle: () => [], antworte: () => 0 };
/** Sucht gezielt nach einem Tonfall und nimmt sonst irgendeine Antwort. */
export const nachTon = (...arten: Tonfall[]): Art => ({
  waehle: (z, themen, w) => {
    const hat = (t: Thema) => sichtbar(z, t).some((a) => a.w.art && arten.includes(a.w.art) && !gesperrt(z, a));
    return passend([...mische(themen.filter(hat), w), ...mische(themen.filter((t) => !hat(t)), w)]);
  },
  antworte: (z, m, w) => {
    const alle = sichtbar(z, z.runde!);
    return m.find((i) => alle[i]!.w.art && arten.includes(alle[i]!.w.art!)) ?? m.find((i) => !alle[i]!.w.art) ?? m[Math.floor(w() * m.length)]!;
  },
  presse: () => arten.includes('laut'),
});
const AEMTER: Amt[] = ['regierung', 'opposition', 'beratung', 'frei'];
export const wuerfeln: Art = {
  amt: (w) => AEMTER[Math.floor(w() * 4)]!,
  handy: (_n, w) => w() < 0.5,
  abends: true,
  waehle: (_z, themen, w) => passend(mische(themen, w)),
  antworte: (_z, m, w) => m[Math.floor(w() * m.length)]!,
  presse: (w) => w() < 0.5,
  privat: true,
};
