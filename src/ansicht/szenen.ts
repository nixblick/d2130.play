import type { JZ } from '../regeln/jahr-kern';
import type { Abstimmung, LandId, Meldung, Volksabstimmung } from '../regeln/jahr-typen';

/**
 * Was im Spieljahr nicht in einer Liste stehen soll, sondern erlebt wird: Abstimmungen, der Sprung über Wochen, ein Bruch, eine Wahl.
 * Die Szenen lesen nur den Spielstand, sie ändern ihn nie. Nach dem Laden kommen sie nicht noch einmal.
 */
export type Szene = { art: 'abstimmung'; tag: string; a: Abstimmung; abends: boolean } | { art: 'macht'; tag: string; m: Meldung[]; abends: boolean } | { art: 'wahl'; tag: string; abends: boolean } | { art: 'sprung'; tag: string; abends: false } | { art: 'volk'; tag: string; v: Volksabstimmung; abends: false } | { art: 'raus'; tag: string; land: LandId; abends: false } | { art: 'hinter'; tag: string; id: string; von: string; bis: string; abends: false };

/** Die Gespräche aus den Wochen dazwischen, auf die noch keine Antwort da ist */
export const gespraeche = (z: JZ): Szene[] => z.jahr.hinter.map((h): Szene => ({ art: 'hinter', tag: h.tag, id: h.id, von: h.von, bis: z.tag, abends: false }));

/** Diese Meldungen bekommen ein eigenes Bild, alle anderen stehen im Morgenblatt */
const GROSS: Meldung['art'][] = ['krach', 'rueckzug', 'vertrauen', 'neuwahl', 'koalition'];
/** Das Ergebnis einer Abstimmung steht schon in der Abstimmung selbst */
const istErgebnis = (m: Meldung) => m.art === 'vertrauen' && m.text.startsWith('Vertrauensfrage:');
/** Dein Rauswurf aus dem Land ist eine eigene Szene */
const istRauswurf = (m: Meldung) => m.art === 'land' && m.text.includes('trennt sich von dir');
export const hatBild = (m: Meldung) => GROSS.includes(m.art) || m.art === 'abstimmung' || m.art === 'misstrauen' || istRauswurf(m);
/** Läuft noch, bevor die Uhr in die Nacht geht */
export const gleichDran = (s: Szene) => s.abends;

/** Was seit `vorher` dazukam, der Reihe nach. `nacht`: Dazwischen lag eine Nacht oder ein Sprung */
export function szenenAus(vorher: JZ, z: JZ, nacht: boolean): Szene[] {
  const abends = (tag: string) => nacht && tag === vorher.tag, j = z.jahr;
  const l: Szene[] = [
    ...j.abstimmungen.slice(vorher.jahr.abstimmungen.length).map((a): Szene => ({ art: 'abstimmung', tag: a.tag, a, abends: abends(a.tag) })),
    ...j.chronik.slice(vorher.jahr.chronik.length).filter((m) => GROSS.includes(m.art) && !istErgebnis(m)).map((m): Szene =>
      m.art === 'neuwahl' && !vorher.jahr.wahl && j.wahl && m.tag === j.wahl.tag ? { art: 'wahl', tag: m.tag, abends: abends(m.tag) } : { art: 'macht', tag: m.tag, m: [m], abends: abends(m.tag) }),
  ].sort((a, b) => a.tag.localeCompare(b.tag));
  // Zwei Partner auf einmal: ein Bild, nicht zwei
  for (let i = l.length - 1; i > 0; i--) {
    const a = l[i - 1]!, b = l[i]!;
    if (a.art === 'macht' && b.art === 'macht' && a.tag === b.tag && a.m[0]!.art === b.m[0]!.art) l.splice(i - 1, 2, { ...a, m: [...a.m, ...b.m] });
  }
  // Aus den Ländern: der Abend der Volksabstimmung und der Morgen, an dem dein Amt weg ist
  if (!vorher.jahr.volk.ergebnis && j.volk.ergebnis) {
    const v = j.volk.ergebnis, i = l.findIndex((s) => s.tag > v.tag);
    l.splice(i < 0 ? l.length : i, 0, { art: 'volk', tag: v.tag, v, abends: false });
  }
  for (const land of ['st', 'bw'] as const) if (!vorher.jahr.land[land].raus && j.land[land].raus) l.push({ art: 'raus', tag: z.tag, land, abends: false });
  const morgens = l.findIndex((s) => !s.abends);
  // Erst redet man, dann steht da, was aus den Wochen geworden ist
  if (nacht) l.splice(morgens < 0 ? l.length : morgens, 0, ...gespraeche(z), ...(j.sprung ? [{ art: 'sprung', tag: z.tag, abends: false } as const] : []));
  return l;
}
