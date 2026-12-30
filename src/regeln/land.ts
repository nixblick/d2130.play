import { minus, plus, rund } from './jahr-geld';
import { hebe, imTempo, melde, stelleLevel, versoehnt, type JZ } from './jahr-kern';
import type { EtatEbene, EtatWirkung, JahrRegister, Land, LandId, LandWirkung, Regler, Zahlen, VolkStand, Volksabstimmung } from './jahr-typen';
import { kopie } from './kopie';
import { AEMTER, amtGebiet, grenze, istLandfrage, legeAmtAb, rundeGanz, RUECKHALT_KNAPP, RUECKHALT_START, WAHL_BW, WAHL_ST } from './spiel';
import type { Aktion, Amt, Inhalte, LevelId, Partei, Ressort, Zustand } from './typen';

/**
 * Regieren im Land, nur im Spieljahr: in Magdeburg ab dem 21. März, in Stuttgart ab dem 14. April, jeweils bis Silvester.
 * Beide Länder merken sich ihren eigenen Rückhalt und ihre eigene Kasse. Beschreibung: docs/regieren-im-land.md
 * Alle Zahlen ohne Quelle sind SPIELANNAHME.
 */
export const LAENDER: LandId[] = ['st', 'bw'];
export const RESSORTS: Ressort[] = ['verkehr', 'energie', 'soziales', 'geld'];
/** Steht der Rückhalt am Morgen so tief oder tiefer, trennt sich die Koalition von dir. Über Nacht kommen vorher 5 dazu */
export const LAND_RAUS = 15;
/** Eine andere Chefsache und jede Rückkehr an die Spitze kosten Rückhalt, sonst nähme man jeden Morgen, was gerade passt */
export const UMBILDUNG = 10;
/** So weit können Entscheidungen Ja-Anteil und Beteiligung höchstens verschieben, in Zehntelpunkten */
export const VOLK_DECKEL = { ja: 120, beteiligung: 100 };
/** So viele Zehntelpunkte Finanzen ist eine Kasse wert, die genau um `grenze` besser oder schlechter dasteht, und so weit geht es höchstens */
const FINANZEN_LAND = { jeGrenze: 10, hoechstens: 15, tilgung: 10 };
/** Steht die Kasse schlechter als die halbe Grenze, kostet das jeden Monat Rückhalt */
export const MONAT_SCHULDEN = 6;

const leeresLand = (): Land => ({ gefragt: false, seit: null, regierte: false, ab: null, ressort: null, kasse: 0, etat: {}, zugesagt: {}, kredit: 0, rueckhalt: RUECKHALT_START, raus: null, antrag: null });
export const landAnfang = (): Record<LandId, Land> => ({ bw: leeresLand(), st: leeresLand() });
export const volkAnfang = (reg: JahrRegister): VolkStand => ({ ja: 0, beteiligung: 0, quorum: reg.land_bw.abstimmung.quorum, termin: null, ergebnis: null });

/** Hast du gerade ein Amt in einem Land, und welches? */
export function amtVon(z: Pick<Zustand, 'amt' | 'amtGebiet'>): { land: LandId; amt: Exclude<Amt, 'frei'> } | null {
  return z.amt && z.amt !== 'frei' ? { land: amtGebiet(z) as LandId, amt: z.amt } : null;
}
/** Regierst du gerade ein Land? */
export const regiertLand = (z: Pick<Zustand, 'amt' | 'amtGebiet'>): LandId | null => (z.amt === 'regierung' ? (amtGebiet(z) as LandId) : null);
/** Wer im Land regiert. Ohne Mehrheit bleibt die alte Regierung geschäftsführend im Amt */
export function regierungIn(z: Pick<Zustand, 'wahlBw' | 'wahlSt'>, land: LandId): Partei[] {
  const wahl = land === 'bw' ? z.wahlBw : z.wahlSt;
  return wahl?.regierung.length ? wahl.regierung : land === 'bw' ? ['schwarz', 'gelb'] : ['schwarz', 'rot'];
}
const gewaehlt = (z: Zustand, land: LandId) => (land === 'bw' ? !!z.wahlBw && z.tag > WAHL_BW : !!z.wahlSt && z.tag > WAHL_ST);

/** Wer ruft aus der Landeshauptstadt an? Es hängt daran, was aus deiner Partei wurde. Wer keine hat, darf überall hin. */
export function angebotLand(z: JZ, land: LandId, partei: Partei | null): { land: LandId; wer: 'regierung' | 'opposition' | 'rat'; aemter: Amt[]; regierung: Partei[] } | null {
  if (!gewaehlt(z, land) || z.phase === 'ende') return null;
  const regierung = regierungIn(z, land), sitze = (land === 'bw' ? z.wahlBw : z.wahlSt)!.sitze, ohneRegierung = (l: Amt[]) => (z.jahr.land[land].raus ? l.filter((a) => a !== 'regierung') : l);
  if (partei && regierung.includes(partei)) return { land, wer: 'regierung', aemter: ohneRegierung(['regierung', 'beratung', 'frei']), regierung };
  // Wer gleich im Land anfängt, will regieren. Dann fragt die Regierung auch ohne passende Partei
  if (partei && sitze[partei] && z.jahr.direkt !== land) return { land, wer: 'opposition', aemter: ['opposition', 'beratung', 'frei'], regierung };
  return { land, wer: 'rat', aemter: ohneRegierung(['regierung', 'beratung', 'opposition', 'frei']), regierung };
}

/** Findet die Volksabstimmung statt? Sie steht im Vertrag, sobald {gruen} mitregiert, sonst nur, wenn du sie durchsetzt. */
export const abstimmungGeplant = (z: JZ) => !z.jahr.volk.ergebnis && z.jahr.volk.termin !== 'absagen' && (z.jahr.volk.termin === 'ansetzen' || regierungIn(z, 'bw').includes('gruen'));
/** So ginge die Volksabstimmung aus, wenn heute Abend ausgezählt würde. Ohne deine Entscheidungen genau das echte Ergebnis */
export function zaehleAus(l: VolkStand, reg: JahrRegister): Volksabstimmung {
  const echt = reg.land_bw.abstimmung, ja = echt.ja + l.ja, beteiligung = echt.beteiligung + l.beteiligung, jaVonAllen = Math.floor((ja * beteiligung) / 1000);
  return { tag: echt.tag, ja, beteiligung, jaVonAllen, quorum: l.quorum, ausgang: ja <= 500 ? 'weiterbau' : jaVonAllen >= l.quorum ? 'ausstieg' : 'quorum' };
}
/** Fragen hängen an diesen Weichen, Namen aus register/weichen.yaml */
export function stelleLandweichen(z: JZ) {
  const w = z.jahr.weichen;
  if (gewaehlt(z, 'st') || gewaehlt(z, 'bw')) w.land2011 = regiertLand(z) && z.rueckhalt < RUECKHALT_KNAPP ? 'krach' : 'ruhe';
  if (!gewaehlt(z, 'bw')) return;
  const { ergebnis } = z.jahr.volk;
  w.abstimmung2011 = ergebnis || abstimmungGeplant(z) ? 'geplant' : 'keine';
  if (ergebnis) w.volk2011 = ergebnis.ausgang;
  else if (z.tag > '2011-11-27') w.volk2011 = 'keine';
}

/** Was Kasse und Tilgung für die Finanzen wert sind, in Zehntelpunkten. Geliehenes Geld zählt nicht als eigenes, Tilgen zählt extra */
export const finanzenLand = (kasse: number, grenzeLand: number, kredit = 0) =>
  Math.max(-FINANZEN_LAND.hoechstens, Math.min(FINANZEN_LAND.hoechstens, rundeGanz(kasse - kredit, FINANZEN_LAND.jeGrenze, grenzeLand))) + Math.min(FINANZEN_LAND.tilgung, rundeGanz(Math.max(0, Math.min(-kredit, kasse - kredit)), FINANZEN_LAND.jeGrenze, grenzeLand));
/** Bucht in der Landeskasse. Das hebt oder senkt sofort die Finanzen, der Unterschied zählt, nie doppelt. Ein Kredit füllt die Kasse, Tilgen leert sie. */
export function bucheLand(z: JZ, reg: JahrRegister, land: LandId, betrag: number, kredit = 0) {
  const l = z.jahr.land[land], g = reg.etats[land].grenze!, vorher = finanzenLand(l.kasse, g, l.kredit);
  l.kasse += betrag + kredit;
  l.kredit += kredit;
  z.level.finanzen = grenze(z.level.finanzen + finanzenLand(l.kasse, g, l.kredit) - vorher, 1000);
}
/** Mio. Euro, die ein Reglerstand mehr oder weniger bewegt, mit dem Geld von Bund und EU */
export const etatMenge = (p: Regler, stand: number) => (p.einheit === 'mio' ? stand : (p.betrag * stand) / 100);
/** Mio. Euro, die ein Reglerstand der Kasse bringt. Minus heißt: Es kostet. Bei Einnahmen bringt Mehr etwas, bei Ausgaben Weniger, dort aber nur den eigenen Anteil */
export const etatGeld = (p: Regler, stand: number) => rund(etatMenge(p, stand) * (p.art === 'satz' ? 1 : -(p.eigen ?? 100) / 100));
/** Alles mit Regler auf einer Ebene: Ausgaben und Einnahmen */
export const etatPosten = (reg: JahrRegister, ebene: EtatEbene, id: string): Regler | undefined => reg.etats[ebene].posten.find((p) => p.id === id) ?? reg.etats[ebene].einnahmen.find((p) => p.id === id && p.art === 'satz');
const GEDREHT: LevelId[] = ['demokratie', 'luft', 'klima', 'wohlstand', 'zusammenhalt', 'finanzen'];
/** Was ein Reglerstand auslöst, gemessen am echten Plan */
export function etatWirkung(p: Regler, pct: number) {
  const w: EtatWirkung = (pct > 0 ? p.mehr : p.weniger) ?? {}, schritte = Math.abs(pct) / (p.schritt ?? 1), n = p.satt && schritte > p.satt ? p.satt + (schritte - p.satt) / 4 : schritte, mal = <K extends string>(o: Partial<Record<K, number>> = {}) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, rund((v as number) * n)]).filter(([, v]) => v)) as Partial<Record<K, number>>;
  return { level: mal(Object.fromEntries(GEDREHT.filter((k) => w[k]).map((k) => [k, w[k]!])) as Partial<Record<LevelId, number>>), partner: mal(w.partner), gruppen: mal(w.gruppen) as Zahlen, beliebt: rund((w.beliebt ?? 0) * n), rueckhalt: rund((w.rueckhalt ?? 0) * n) };
}
/** Was ein neuer Plan im Land bewegt, noch ohne Kappung bei 0 und 100 */
export function landDiff(z: JZ, reg: JahrRegister, land: LandId, plan: [Regler, number][], kredit = z.jahr.land[land].kredit) {
  const l = z.jahr.land[land], k = reg.etats[land].schulden.kredit!, preis = (v: number) => (v > 0 ? rund((v / k.schritt) * k.rueckhalt) : 0);
  const s = { /** ohne das Geliehene */ kasse: 0, kredit: kredit - l.kredit, beliebt: 0, rueckhalt: versoehnt(preis(kredit), preis(l.kredit), l.kredit > 0), level: {} as Partial<Record<LevelId, number>> };
  for (const [p, pct] of plan) {
    const war = l.etat[p.id] ?? 0, a = etatWirkung(p, war), b = etatWirkung(p, pct);
    s.kasse += etatGeld(p, pct) - etatGeld(p, war);
    // Was du in einem Gespräch zugesagt hast, hat dort schon alles ausgelöst. Es zurückzudrehen bringt keinen Dank mehr
    const zusage = !!war && l.zugesagt[p.id] === war, dank = (v: number) => (zusage ? Math.min(0, v) : v);
    s.beliebt += dank(versoehnt(b.beliebt, a.beliebt, !!war));
    s.rueckhalt += dank(versoehnt(b.rueckhalt, a.rueckhalt, !!war));
    // Das Tempo rechnet je Reglerstand, nicht je Bewegung. So führt Hin und Zurück genau zum Anfang
    const level = minus(imTempo(z, b.level), imTempo(z, a.level));
    s.level = plus(s.level, zusage ? (Object.fromEntries(Object.entries(level).map(([k, v]) => [k, dank(v!)])) as typeof level) : level);
  }
  return s;
}

/** Rechnet Landeskasse und Volksabstimmung nach einer Antwort dazu. */
export function wendeLand(z: JZ, reg: JahrRegister, land: LandId, w: LandWirkung, drittel = false) {
  const v = z.jahr.volk, teil = (n = 0) => (drittel ? rundeGanz(n, 1, 3) : n), deckel = (n: number, d: number) => Math.max(-d, Math.min(d, n));
  if (w.kasse) bucheLand(z, reg, land, w.kasse);
  // Dieselbe Steuer steht auch als Regler im Haushalt. Es zählt nur der Unterschied zu dem, was dort schon eingestellt ist
  const { etat, zugesagt } = z.jahr.land[land];
  for (const [id, stand] of Object.entries(w.etat ?? {})) {
    const p = etatPosten(reg, land, id)!, d = landDiff(z, reg, land, [[p, 0]]);
    // Erst geht zurück, was der Regler bewirkt hatte. Was jetzt kommt, steht in der Antwort
    stelleLevel(z, d.level);
    z.beliebt = grenze(z.beliebt + d.beliebt, 100);
    z.rueckhalt = grenze(z.rueckhalt + d.rueckhalt, 100);
    bucheLand(z, reg, land, etatGeld(p, stand) - etatGeld(p, etat[id] ?? 0));
    if (stand) etat[id] = zugesagt[id] = stand;
    else delete etat[id];
  }
  if (v.ergebnis) return;
  v.ja = deckel(v.ja + teil(w.ja), VOLK_DECKEL.ja);
  v.beteiligung = deckel(v.beteiligung + teil(w.beteiligung), VOLK_DECKEL.beteiligung);
  if (w.quorum) v.quorum = w.quorum;
  if (w.termin) v.termin = w.termin;
}

/** Merkt sich den Rückhalt, bevor du das Land verlässt: Kündigen und wiederkommen macht ihn nicht besser. */
function merkeRueckhalt(z: JZ) {
  const land = regiertLand(z);
  if (land) z.jahr.land[land].rueckhalt = z.rueckhalt;
}
export function verlasseLand(z: JZ) {
  merkeRueckhalt(z);
  const war = amtVon(z);
  if (war) z.jahr.land[war.land].ab = z.tag;
  legeAmtAb(z);
}
/** Wer ein Amt im Land annimmt, gibt seinen Platz in Berlin auf: immer nur ein Amt. */
function verlasseBund(z: JZ) {
  if (!z.jahr.bund) return;
  z.jahr.bund = null;
  z.jahr.platzSeit = z.tag;
  z.jahr.anrufe = [];
}

/** Zusage, Absage oder Rücktritt am Telefon. */
export function nimmAmt(alt: JZ, a: Extract<Aktion, { a: 'amt' }>): JZ {
  const falsch = (warum: string): never => {
    throw new Error(`amt: ${warum}`);
  };
  const land: LandId = a.gebiet ?? 'st';
  if (!AEMTER.includes(a.amt) || !LAENDER.includes(land)) falsch('Dieses Amt gibt es nicht');
  if (!gewaehlt(alt, land)) falsch('Vor der Wahl ruft niemand an');
  if (alt.phase !== 'planen') falsch('Ämter nimmt man morgens an, bevor der Tag beginnt');
  if (a.amt === 'regierung' && alt.jahr.land[land].raus) falsch('Die Koalition hat sich von dir getrennt');
  if (a.ressort !== undefined && !RESSORTS.includes(a.ressort)) falsch('Diese Chefsache gibt es nicht');
  const z = kopie(alt), l = z.jahr.land[land], war = amtVon(z);
  if (a.amt !== 'frei' && l.ab === z.tag) falsch('Hier hast du heute schon ein Amt abgegeben. Morgen geht es wieder');
  l.gefragt = true;
  if (a.amt === 'frei') {
    // Eine Absage ändert am Amt im anderen Land nichts
    if (war?.land === land) verlasseLand(z);
    z.amt ??= 'frei';
    stelleLandweichen(z);
    return z;
  }
  merkeRueckhalt(z);
  if (war?.land === land && war.amt === a.amt && (!a.ressort || a.ressort === l.ressort)) falsch('Da sitzt du schon');
  if (war && (war.land !== land || war.amt !== a.amt)) z.jahr.land[war.land].ab = z.tag;
  if (a.amt === 'regierung') {
    if (l.regierte) l.rueckhalt = grenze(l.rueckhalt - UMBILDUNG, 100);
    l.regierte = true;
  }
  z.amt = a.amt;
  if (land === 'bw') z.amtGebiet = 'bw';
  else delete z.amtGebiet;
  z.rueckhalt = a.amt === 'regierung' ? l.rueckhalt : RUECKHALT_START;
  l.ressort = a.ressort ?? l.ressort;
  l.seit ??= z.tag;
  verlasseBund(z);
  stelleLandweichen(z);
  return z;
}

/** Der Wahltag im November: Es zählt, was du bis dahin bewegt hast. */
export function stimmeAb(z: JZ, reg: JahrRegister) {
  if (!abstimmungGeplant(z)) return;
  const v = (z.jahr.volk.ergebnis = zaehleAus(z.jahr.volk, reg));
  if (v.ausgang === 'ausstieg') hebe(z, { demokratie: 5, wohlstand: -4 });
  if (v.ausgang === 'quorum') hebe(z, { demokratie: -5, zusammenhalt: -6 });
  const komma = (n: number) => (n / 10).toFixed(1).replace('.', ',') + ' %';
  melde(z, { art: 'abstimmung', text: `Volksabstimmung in Baden-Württemberg: ${komma(v.ja)} für den Ausstieg aus dem Bahnhof, ${komma(1000 - v.ja)} dagegen` }, v.tag);
  stelleLandweichen(z);
}
/** Am Morgen: Wer keinen Rückhalt mehr hat, ist sein Amt los. */
export function pruefeLand(z: JZ) {
  const land = regiertLand(z);
  if (land && z.rueckhalt <= LAND_RAUS) {
    z.jahr.land[land].raus = z.tag;
    verlasseLand(z);
    // Hinausgeworfen ist nicht gekündigt: In die Opposition darf man gleich
    z.jahr.land[land].ab = null;
    z.beliebt = grenze(z.beliebt - 5, 100);
    melde(z, { art: 'land', text: `Die Koalition in ${land === 'bw' ? 'Stuttgart' : 'Magdeburg'} trennt sich von dir. Niemand unterschreibt mehr mit` });
  }
  stelleLandweichen(z);
}
/** Am Monatsersten: Ein großes Loch in der Kasse macht die Koalition nervös. */
export function landMonat(z: JZ, reg: JahrRegister, tag: string) {
  const land = regiertLand(z);
  if (!land || z.jahr.land[land].kasse >= -reg.etats[land].grenze! / 2) return;
  z.rueckhalt = grenze(z.rueckhalt - MONAT_SCHULDEN, 100);
  melde(z, { art: 'land', text: `Das Loch in der Landeskasse wird Thema in jeder Runde. Rückhalt minus ${MONAT_SCHULDEN}` }, tag);
}

/** Alles aus einem Land für Landesblatt und Schlussbild. */
export function landbild(z: JZ, inhalte: Inhalte, land: LandId) {
  const reg = inhalte.jahr!, l = z.jahr.land[land], v = z.jahr.volk, regierung = regierungIn(z, land), wer = [...regierung].sort().join(), amt = amtVon(z);
  const echteRegierung = wer === (land === 'bw' ? 'gruen,rot' : 'rot,schwarz');
  return {
    id: land, amt: amt?.land === land ? amt.amt : null, regierung, echteRegierung, sitze: (land === 'bw' ? z.wahlBw : z.wahlSt)?.sitze ?? {}, land: l, grenze: reg.etats[land].grenze!, rueckhalt: regiertLand(z) === land ? z.rueckhalt : l.rueckhalt,
    volk: land === 'bw' ? { stand: v.ergebnis ?? zaehleAus(v, reg), geplant: abstimmungGeplant(z), vorbei: !!v.ergebnis } : null,
    baustellen: land !== 'bw' ? [] : reg.land_bw.baustellen.map((b) => {
      const f = z.folgen.filter((x) => b.fragen.includes(x.thema) && !x.echt).at(-1);
      return { id: b.id, name: b.name, wer: f ? ('du' as const) : echteRegierung ? ('echt' as const) : ('offen' as const), text: f ? f.rueckblick : b.echt, quellen: b.quellen };
    }),
    beschluesse: z.folgen.filter((f) => istLandfrage(f.thema) && f.gebiet === land),
  };
}
export type Landbild = ReturnType<typeof landbild>;
