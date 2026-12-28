import type { AtomAntwort, Partei, Wahlergebnis } from './typen';

export const PARTEIEN: Partei[] = ['schwarz', 'rot', 'gruen', 'gelb', 'dunkelrot', 'braun', 'andere'];
/** Amtliche Ergebnisse in Zehntelprozent, Quelle: docs/gebiete */
export const ECHT_BW: Record<Partei, number> = { schwarz: 390, gruen: 242, rot: 231, gelb: 53, dunkelrot: 28, braun: 0, andere: 56 };
export const ECHT_ST: Record<Partei, number> = { schwarz: 325, dunkelrot: 237, rot: 215, gruen: 71, braun: 46, gelb: 38, andere: 68 };
const SITZE_BW = 120;
const SITZE_ST = 91;
export const DECKEL = 30;

export const kappe = (v: number, d = DECKEL) => Math.max(-d, Math.min(d, v));

/**
 * Verschiebt Ergebnisse und rechnet sie wieder auf 100 %. Was eine Partei gewinnt, geben alle nach ihrer Größe ab.
 * Eine kleine Partei verliert dadurch fast nichts, nur weil zwei große zulegen.
 * `dazu` kommt von außen und zählt voll, auch wenn die eigenen Entscheidungen schon am Deckel sind.
 */
export function verschiebe(basis: Record<Partei, number>, delta: Record<Partei, number>, dazu: Partial<Record<Partei, number>> = {}): Record<Partei, number> {
  const roh = Object.fromEntries(PARTEIEN.map((p) => [p, Math.max(0, basis[p] + kappe(delta[p]) + (dazu[p] ?? 0))])) as Record<Partei, number>;
  const summe = PARTEIEN.reduce((s, p) => s + roh[p], 0);
  const neu = Object.fromEntries(PARTEIEN.map((p) => [p, Math.floor((roh[p] * 1000) / summe)])) as Record<Partei, number>;
  // Die Reste gehen an die größten Bruchteile, so bleibt es bei genau 1000
  const reste = PARTEIEN.filter((p) => roh[p]).sort((x, y) => ((roh[y] * 1000) % summe) - ((roh[x] * 1000) % summe));
  let offen = 1000 - PARTEIEN.reduce((s, p) => s + neu[p], 0);
  for (const p of reste) if (offen-- > 0) neu[p]++;
  return neu;
}

/** Sainte-Laguë mit Fünf-Prozent-Hürde. Überhang bleibt weg. */
export function sitze(werte: Record<Partei, number>, zahl: number): Partial<Record<Partei, number>> {
  const drin = PARTEIEN.filter((p) => p !== 'andere' && werte[p] >= 50);
  const z: Partial<Record<Partei, number>> = Object.fromEntries(drin.map((p) => [p, 0]));
  for (let i = 0; i < zahl; i++) {
    // Vergleich über Kreuz, damit alles ganzzahlig bleibt
    const p = drin.reduce((a, b) => (werte[b] * (2 * z[a]! + 1) > werte[a] * (2 * z[b]! + 1) ? b : a));
    z[p]!++;
  }
  return z;
}

export function regierung(z: Partial<Record<Partei, number>>, zahl: number, wuensche: Partei[][]): Partei[] {
  const passt = wuensche.find((k) => k.every((p) => z[p]) && k.reduce((s, p) => s + z[p]!, 0) * 2 > zahl);
  if (!passt) return [];
  // die stärkste Partei führt
  return [...passt].sort((a, b) => z[b]! - z[a]!);
}

const leer = () => Object.fromEntries(PARTEIEN.map((p) => [p, 0])) as Record<Partei, number>;

export function waehleBw(delta: Record<Partei, number>, atom: AtomAntwort | null): Wahlergebnis {
  // Spielannahme: Wer nach Fukushima anders antwortet als in echt, verändert die Wahl.
  const werte = verschiebe(ECHT_BW, delta, atom === 'aus' ? { gruen: -12, schwarz: 10 } : atom === 'pruefen' ? { gruen: 14, schwarz: -10 } : {});
  const z = sitze(werte, SITZE_BW);
  return { werte, sitze: z, regierung: regierung(z, SITZE_BW, [['schwarz', 'gelb'], ['gruen', 'rot'], ['schwarz', 'rot'], ['schwarz', 'gruen']]) };
}

export function waehleSt(delta: Record<Partei, number>, koalition: number): Wahlergebnis {
  const werte = verschiebe(ECHT_ST, delta);
  const z = sitze(werte, SITZE_ST);
  const wuensche: Partei[][] = [['schwarz', 'rot'], ['dunkelrot', 'rot'], ['dunkelrot', 'rot', 'gruen'], ['schwarz', 'rot', 'gruen']];
  if (koalition >= 30) wuensche.unshift(['dunkelrot', 'rot'], ['dunkelrot', 'rot', 'gruen']);
  return { werte, sitze: z, regierung: regierung(z, SITZE_ST, wuensche) };
}

export const keinDelta = leer;
