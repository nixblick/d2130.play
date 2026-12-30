import { antwortenFuer, stillSeit, gesperrt as grundGesperrt, kommt, presseGrund, worte, type Lage } from '../fragen/logik.js';
import type {
  Aktion, Amt, Antwort, Beitrag, Farbe, Folge, Gebiet, Inhalte, LevelId, Nachricht, Partei, Privat, Protokoll, Rolle, Runde, Tempo, Thema, Tonfall, Verschiebung, Wahlwerte, Wirkung, Wochenstand, Zustand,
} from './typen';
import { kopie } from './kopie';
import { ECHT_BW, ECHT_ST, kappe, keinDelta, PARTEIEN, verschiebe, waehleBw, waehleSt } from './wahl';

const T = (tag: string) => '2011-' + tag;
export const MINUTEN_JE_TAG = 540;
/** Der Feierabend ist ein eigenes Budget: Privates und Handy teilen ihn sich. */
export const ABEND_MINUTEN = 240;
export const HANDY_ABEND = 120;
export const HANDY_STUECK = 30;
/** Sonntage mit Sendung. Der letzte ist der Wahlabend und hat seinen eigenen Schluss. */
export const SONNTAGE = ['03-06', '03-13', '03-20'].map(T);
/** Katastrophe in Japan, im Spieljahr dazu die Mordserie und das Gedenken: keine Witze, keine Beiträge */
const STILL = ['03-11', '03-12', '11-04', '11-11', '11-22'].map(T);
export const istStill = (tag: string) => STILL.includes(tag);
export const NAH_START = 60;
/** Ein Termin kostet Kraft. Unter der Grenze wirken Termine nur halb. */
export const AKKU_TERMIN = 12;
export const AKKU_MATT = 20;
export const BELIEBT_START = 30;
/** Umgangston: Beginn, Grenzen und wie stark eine Antwort ihn verschiebt. Alles Spielannahme. */
export const TON_START = 40;
export const TON_SACHLICH = 20;
export const TON_VERGIFTET = 70;
const TON: Record<Tonfall, number> = { laut: 10, kompromiss: -5, ruhig: -3 };
export const tonName = (t: number) => (t >= TON_VERGIFTET ? 'vergiftet' : t > 50 ? 'gereizt' : t > TON_SACHLICH ? 'normal' : 'sachlich');
export const FARBEN: Farbe[] = ['energie', 'verkehr', 'soziales', 'geld', 'wahl'];
export const LEVEL: LevelId[] = ['demokratie', 'luft', 'klima', 'wohlstand', 'zusammenhalt', 'finanzen'];
/** Zehntel. Quellen und Rechenweg: docs/level.md. Zusammenhalt ist Spielannahme. */
export const LEVEL_START: Record<LevelId, number> = { demokratie: 860, luft: 320, klima: 260, wohlstand: 680, zusammenhalt: 550, finanzen: 490 };
export const TAGE: Record<Tempo, string[]> = {
  ausfuehrlich: ['02-28', '03-03', '03-07', '03-10', '03-11', '03-12', '03-14', '03-18', '03-20', '03-21', '03-23', '03-25'].map(T),
  normal: ['02-28', '03-07', '03-10', '03-12', '03-14', '03-18', '03-21', '03-23', '03-25'].map(T),
  zuegig: ['02-28', '03-10', '03-12', '03-18', '03-21', '03-25'].map(T),
};
export const KRAFT: Record<Tempo, number> = { ausfuehrlich: 10, normal: 14, zuegig: 20 };
export const STAERKE: Record<Rolle, Farbe> = { mensch: 'soziales', gewerkschaft: 'geld', umwelt: 'energie' };
export const MORATORIUM = T('03-14');
export const WAHL_ST = T('03-20');
export const WAHL_BW = T('03-27');
/** Im Testmonat gibt es das Amt nur in Sachsen-Anhalt. Im Spieljahr ruft ab April auch Stuttgart an, dann steht `amtGebiet` im Stand (land.ts). */
export const AMT_GEBIET: Gebiet = 'st';
export const amtGebiet = (z: Pick<Zustand, 'amtGebiet'>): Gebiet => z.amtGebiet ?? AMT_GEBIET;
/** Fragen aus dem Regieren im Land, b Stuttgart und c Magdeburg. Nur bei ihnen zählt deine Chefsache */
export const istLandfrage = (id: string) => /^[bc]\d/.test(id);
const AMT_ROLLE: Partial<Record<Amt, string>> = { regierung: 'landesregierung', opposition: 'landesopposition', beratung: 'landesberatung' };
export const AEMTER: Amt[] = ['regierung', 'opposition', 'beratung', 'frei'];
/** Rückhalt der Koalition: Beginn, Grenze für eigene Beschlüsse und Erholung über Nacht. Spielannahme. */
export const RUECKHALT_START = 50;
export const RUECKHALT_KNAPP = 30;
const RUECKHALT_NACHT = 5;
export const GEBIETE: Record<Gebiet, string> = { bund: 'Berlin', bw: 'Baden-Württemberg', st: 'Sachsen-Anhalt' };

/** 0.13.0 wird 13, 1.2.0 wird 1002 */
export const standNr = (v = '') => { const [a = 0, b = 0] = v.split('.').map(Number); return a * 1000 + b; };
/** Ab hier haben Antworten einen Preis, und neue Fragen und Gespräche kommen dazu. Ältere Spiele laufen weiter wie bisher */
export const STAND_PREIS = 13;

export function neuesProtokoll(rolle: Rolle, tempo: Tempo, inhalte: Inhalte): Protokoll {
  return { fassung: inhalte.fassung, fragen: inhalte.fragenVersion, rolle, tempo, aktionen: [] };
}

export function anfang(p: Protokoll, inhalte: Inhalte): Zustand {
  const tag = TAGE[p.tempo][0]!, stand = standNr(p.fragen);
  const ereignisse = inhalte.ereignisse.filter((e) => T(e.tag) <= tag).map((e) => e.id);
  return {
    sendung: null,
    woche: { ab: tag, stand: { level: { ...LEVEL_START }, bw: { ...ECHT_BW }, st: { ...ECHT_ST }, beliebt: BELIEBT_START, ton: TON_START }, liegen: [], ereignisse },
    rolle: p.rolle, amt: null, rueckhalt: RUECKHALT_START, tempo: p.tempo, ...(stand >= STAND_PREIS && { stand }), tagNr: 0, tag, phase: 'planen', rest: MINUTEN_JE_TAG,
    presseHeute: false, presseAbend: false, ohnePresseSerie: 0, plan: [], stelle: 0, runde: null, privatHeute: null, abend: ABEND_MINUTEN, amHandy: 0, gepostet: null, nah: NAH_START, beliebt: BELIEBT_START, ton: TON_START,
    level: { ...LEVEL_START }, presse: 50, akku: 80, bw: keinDelta(), st: keinDelta(), atom: 0, koalition: 0, nachahmer: 0,
    merkmale: [], gespielt: {}, antworten: {}, male: {}, geschrieben: {}, folgen: [], tisch: [], druck: {}, liegen: [], handyFertig: {},
    ereignisse,
    atomAntwort: null, wahlSt: null, wahlBw: null,
  };
}

/** Gibt das Amt im Land ab. Der Rückhalt der dortigen Koalition zählt dann nicht mehr. */
export function legeAmtAb(z: Zustand) {
  if (z.amt) z.amt = 'frei';
  z.rueckhalt = RUECKHALT_START;
}

const finde = <X extends { id: string }>(liste: X[], id: string): X => {
  const t = liste.find((x) => x.id === id);
  if (!t) throw new Error('Unbekannte Kennung: ' + id);
  return t;
};
export const thema = (inhalte: Inhalte, id: string): Thema => finde(inhalte.themen, id);
export const privat = (inhalte: Inhalte, id: string): Privat => finde(inhalte.privat, id);

/** In welcher Rolle du in einem Gebiet sprichst: mit Amt im Land dort im Amt, im Spieljahr mit Platz im Bund in Berlin, sonst in deiner eigenen. */
export const rolleIn = (z: Pick<Zustand, 'rolle' | 'amt' | 'amtGebiet' | 'jahr'>, gebiet?: Gebiet): string =>
  (gebiet === amtGebiet(z) && z.amt && AMT_ROLLE[z.amt]) || (gebiet === 'bund' && z.jahr?.bund && `bundes${z.jahr.bund}`) || z.rolle;

/**
 * Wer ruft nach der Wahl an, und was darfst du sagen? Regiert deine Partei mit, geht es um ein Amt, sitzt sie nur im
 * Landtag, um die Opposition. Ohne Partei oder ohne Sitze fragt die Regierung nach Rat ohne Parteibuch.
 * Kommt keine Regierung zustande, bleibt die alte geschäftsführend im Amt.
 */
export function angebot(z: Zustand, partei: Partei | null): { wer: 'regierung' | 'opposition' | 'rat'; aemter: Amt[]; regierung: Partei[] } | null {
  if (!z.wahlSt || z.phase === 'ende') return null;
  const regiert: Partei[] = z.wahlSt.regierung.length ? z.wahlSt.regierung : ['schwarz', 'rot'];
  if (partei && regiert.includes(partei)) return { wer: 'regierung', aemter: ['regierung', 'beratung', 'frei'], regierung: regiert };
  if (partei && z.wahlSt.sitze[partei]) return { wer: 'opposition', aemter: ['opposition', 'frei'], regierung: regiert };
  return { wer: 'rat', aemter: ['beratung', 'frei'], regierung: regiert };
}

/** Alles, woran die Fragen hängen. Welche kommt und was wählbar ist, entscheidet die Logik aus d2130.fragen. */
const lage = (z: Zustand, inhalte?: Inhalte, gebiet?: Gebiet): Lage => ({ still: inhalte && stillSeit(inhalte.stilletage, z.tag), tag: z.tag, rolle: rolleIn(z, gebiet), presse: z.presseHeute, antworten: z.antworten, merkmale: z.merkmale, weichen: weichen(z) });
/** Was das Land bisher beschlossen hat. Namen aus register/weichen.yaml in d2130.fragen. */
export function weichen(z: Zustand): Record<string, string> {
  const wer = (w: Zustand['wahlSt']) => PARTEIEN.filter((p) => w!.regierung.includes(p)).join('_') || 'offen';
  return {
    ...(z.atomAntwort && { atom: z.atomAntwort === 'moratorium' ? 'pause' : z.atomAntwort }),
    ...(z.wahlSt && { st2011: wer(z.wahlSt) }), ...(z.wahlBw && { bw2011: wer(z.wahlBw) }), ...z.jahr?.weichen,
  };
}
const verzeichnis = new WeakMap<Inhalte, Map<string, Inhalte['fragen'][number]>>();
function roh(inhalte: Inhalte, id: string) {
  let v = verzeichnis.get(inhalte);
  if (!v) verzeichnis.set(inhalte, (v = new Map(inhalte.fragen.map((f) => [f.id, f]))));
  return v.get(id)!;
}

type Alltag = { laenger?: string; bis?: string; alltag?: true };
/** Alltagsfragen stellt man dem Menschen, nicht dem Amt. Zeitlose bleiben im Spieljahr länger offen und zählen nach ihrer eigentlichen Zeit dazu */
export const alltag = (z: Zustand, t: Alltag) => !!z.jahr && (!!t.alltag || (!!t.laenger && z.tag > t.bis!));
const wo = (z: Zustand, t: Alltag & { gebiet?: Gebiet }) => (alltag(z, t) ? undefined : t.gebiet);

const offen = (z: Zustand, t: Thema, inhalte: Inhalte) => {
  if ((t.seit ?? 0) > (z.stand ?? 0)) return false;
  const f = roh(inhalte, t.id);
  if (!kommt(inhalte.fragen, alltag(z, t) ? { ...f, zeit: { ...f.zeit, bis: t.laenger ?? t.bis } } : f, lage(z, inhalte, wo(z, t)))) return false;
  const zuletzt = z.gespielt[t.id];
  return zuletzt === undefined || (t.wieder !== undefined && z.tagNr - zuletzt >= t.wieder);
};

/** Alles, was heute für diese Rolle bereitliegt, auf Wunsch nur in einem Gebiet. */
export const tagesThemen = (z: Zustand, inhalte: Inhalte, gebiet?: Gebiet): Thema[] =>
  inhalte.themen.filter((t) => (!gebiet || t.gebiet === gebiet) && offen(z, t, inhalte)).sort((a, b) => FARBEN.indexOf(a.farbe) - FARBEN.indexOf(b.farbe) || a.id.localeCompare(b.id));

/** Lohnt dieser Tag einen Halt? Zeitlose Alltagsfragen allein halten den Kalender nicht an, sonst liefe das Jahr in älteren Ständen anders */
export const lohnt = (z: Zustand, inhalte: Inhalte) => tagesThemen(z, inhalte).some((t) => !alltag(z, t));

/** Die zwölf dringendsten. Nur sie werden schlechter, wenn man einen ganzen Tag nichts tut. */
export function dringend(z: Zustand, inhalte: Inhalte): Thema[] {
  const rang = { heute: 0, sonst: 1, wartet: 2 };
  return tagesThemen(z, inhalte)
    .sort((a, b) => Number(b.frist) - Number(a.frist) || Number(alltag(z, a)) - Number(alltag(z, b)) || Number(!!a.wieder) - Number(!!b.wieder) || rang[a.art] - rang[b.art] || a.bis.localeCompare(b.bis) || a.id.localeCompare(b.id))
    .slice(0, 12);
}

/** Satz, Szene und Zwischenruf, passend zur Vorgeschichte. */
export function gespraech(z: Zustand, inhalte: Inhalte, id: string) {
  const t = thema(inhalte, id), w = worte(inhalte.fragen, roh(inhalte, id), lage(z, inhalte, wo(z, t)));
  return { satz: w.satz, lage: w.lage, gebiet: wo(z, t), ...(w.zwischenruf && { presse: w.zwischenruf }), antworten: t.antworten };
}
/** Warum ein Gespräch mit dieser Presse-Wahl nicht stattfindet, sonst null. */
export const terminGrund = (t: Thema, presse: boolean) =>
  presseGrund(t, presse) && (presse ? 'Kommt nur, wenn keine Presse dabei ist' : 'Findet nur mit Presse statt');

/** Drei private Vorschläge am Tag, reihum. */
export function tagesPrivat(z: Zustand, inhalte: Inhalte): Privat[] {
  if (istStill(z.tag)) return inhalte.privat.filter((p) => p.still);
  const liste = inhalte.privat.filter((p) => !p.still);
  return [0, 1, 2].map((i) => liste[(z.tagNr * 3 + i) % liste.length]!);
}

/** Drei Vorschläge für einen Beitrag am Abend, reihum. */
export const tagesBeitraege = (z: Zustand, inhalte: Inhalte): Beitrag[] =>
  istStill(z.tag) ? [] : [0, 1, 2].map((i) => inhalte.beitraege[(z.tagNr * 3 + i) % inhalte.beitraege.length]!);

/** Die neun Stunden gehören nur den Terminen. */
export const planMinuten = (inhalte: Inhalte, termine: string[]) => termine.reduce((s, id) => s + thema(inhalte, id).std * 60, 0);

/** Minuten, die abends noch fürs Handy bleiben. */
export const handyRest = (z: Zustand) => (z.phase === 'abend' ? Math.min(z.abend, HANDY_ABEND - z.amHandy) : 0);

/** Schon besprochen, am Tisch oder per Nachricht. Wiederkehrendes ist nach ein paar Tagen wieder offen. */
const erledigt = (z: Zustand, t: Thema) => {
  const zuletzt = Math.max(z.gespielt[t.id] ?? -1, z.geschrieben[t.id] ?? -1);
  return zuletzt >= 0 && (t.wieder === undefined || z.tagNr - zuletzt < t.wieder);
};
/** Was vom Tisch übrig ist und sich abends noch per Nachricht erledigen lässt. */
export const nachholbar = (z: Zustand, inhalte: Inhalte): Thema[] =>
  z.phase === 'abend' ? z.tisch.map((id) => thema(inhalte, id)).filter((t) => !t.presse && t.fuer.includes(rolleIn(z, wo(z, t))) && !erledigt(z, t)) : [];

/** Warum eine Antwort nicht als Nachricht geht, sonst null. */
export function gesperrtAlsNachricht(z: Zustand, a: Antwort): string | null {
  if (a.presse) return a.presse === 'nur_ohne' ? 'Das schreibt man nicht, das sagt man' : 'Das wirkt nur vor der Kamera';
  if (a.beschluss && !a.echt) return 'Das beschließt man im Termin, nicht am Handy';
  if (a.weiter) return 'Darüber muss man länger reden, das geht nur im Termin';
  return gesperrt(z, a);
}

/** Grund, warum eine Antwort gerade nicht geht, sonst null. */
export function gesperrt(z: Zustand, a: Antwort): string | null {
  // Im Spieljahr sperrt der Ton an stillen Tagen nichts: Beim Gedenken stehen alle zusammen
  if (a.w.art === 'kompromiss' && z.ton >= TON_VERGIFTET && !(z.jahr && istStill(z.tag))) return 'Der Ton ist vergiftet, einen Kompromiss will gerade niemand';
  // Den echten Kurs trägt die Koalition immer, sonst gäbe es Gespräche ohne Ausweg
  if (a.beschluss && !a.echt && z.rueckhalt < RUECKHALT_KNAPP) return `Dafür fehlt dir der Rückhalt der Koalition: ${z.rueckhalt}, nötig sind ${RUECKHALT_KNAPP}`;
  return grundGesperrt(a, lage(z));
}
/** Die Antworten, die deine Rolle hier hat, mit ihrem Preis. Alle Wege führen hier durch: Tisch, Handy und Vorschau */
export const sichtbar = (z: Zustand, r: Runde | Thema): Antwort[] => antwortenFuer(r, rolleIn(z, wo(z, r))).map((a) => (a.preis && z.stand ? { ...a, w: mitPreis(a.w, a.preis) } : a));
function mitPreis(w: Wirkung, preis: NonNullable<Antwort['preis']>): Wirkung {
  const level = { ...w.level };
  for (const k of LEVEL) if (preis[k]) level[k] = (level[k] ?? 0) + preis[k];
  return { ...w, level };
}

/** Reihenfolge fürs Auge: je Frage anders, aber immer gleich. Sonst stünde der echte Kurs stets oben. */
export function gemischt<A extends { id: string }>(frage: string, liste: readonly A[]): A[] {
  const platz = (id: string) => {
    let h = 2166136261;
    for (const c of `${frage}.${id}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    return (h ^ (h >>> 13)) >>> 0;
  };
  return [...liste].sort((a, b) => platz(a.id) - platz(b.id) || (a.id < b.id ? -1 : 1));
}

export const rundeGanz = (v: number, zaehler: number, nenner: number) => Math.sign(v) * Math.floor((Math.abs(v) * zaehler) / nenner + 0.5);

/** Was eine Antwort wirklich bewirkt, mit Tempo, Presse, Rolle und Akku. */
export function wirklich(z: Zustand, w: Wirkung, farbe?: Farbe, id = ''): Wirkung {
  let zaehler = KRAFT[z.tempo];
  // Beim zweiten Mal zieht dasselbe Gespräch nur halb, danach ein Viertel, ein Achtel
  let nenner = 10 * 2 ** Math.min(3, z.male[id] ?? 0);
  if (farbe && (STAERKE[z.rolle] === farbe || (z.amt === 'regierung' && z.jahr && istLandfrage(id) && amtGebiet(z) === (id.startsWith('b') ? 'bw' : 'st') && z.jahr.land[amtGebiet(z) as 'bw' | 'st'].ressort === farbe))) {
    zaehler *= 5;
    nenner *= 4;
  }
  if (farbe && z.akku < AKKU_MATT) nenner *= 2;
  // Bei sachlichem Ton ziehen Kompromisse stärker, bei vergiftetem die lauten Sätze
  if (w.art === 'kompromiss' && z.ton <= TON_SACHLICH) {
    zaehler *= 5;
    nenner *= 4;
  }
  if (w.art === 'laut' && z.ton >= TON_VERGIFTET) {
    zaehler *= 5;
    nenner *= 4;
  }
  // Presse und Beliebtheit verstärken nur die Meinung vor den Wahlen
  const lautZ = (z.presseHeute ? 3 : 2) * (z.beliebt >= 60 ? 6 : 5);
  const m = (v = 0, laut = false) => (laut ? rundeGanz(v, zaehler * lautZ, nenner * 10) : rundeGanz(v, zaehler, nenner));
  const alle = <K extends string>(o: Partial<Record<K, number>> = {}, laut = false) =>
    Object.fromEntries(Object.entries(o).map(([k, v]) => [k, m(v as number, laut)])) as Partial<Record<K, number>>;
  return {
    level: alle<LevelId>(w.level), bw: alle<Partei>(w.bw, true), st: alle<Partei>(w.st, true),
    atom: m(w.atom), koalition: m(w.koalition), nachahmer: w.nachahmer ?? 0, presse: w.presse ?? 0, akku: w.akku ?? 0, nah: w.nah ?? 0, beliebt: w.beliebt ?? 0, rueckhalt: w.rueckhalt ?? 0, merke: w.merke ?? [],
    // Vor Kameras klingt Lautes noch lauter
    ton: w.art ? rundeGanz(TON[w.art], KRAFT[z.tempo] * (w.art === 'laut' && z.presseHeute ? 3 : 2), 20 * 2 ** Math.min(3, z.male[id] ?? 0)) : 0,
  };
}

/** Eine Nachricht überzeugt nur ein Drittel so stark wie ein Besuch. */
export function alsNachricht(z: Zustand, roh: Wirkung, farbe: Farbe, id = ''): Wirkung {
  const w = wirklich({ ...z, presseHeute: false }, roh, farbe, id);
  const drittel = <K extends string>(o: Partial<Record<K, number>> = {}) =>
    Object.fromEntries(Object.entries(o).map(([k, v]) => [k, rundeGanz(v as number, 1, 3)])) as Partial<Record<K, number>>;
  return { ...w, level: drittel(w.level), bw: drittel(w.bw), st: drittel(w.st), atom: rundeGanz(w.atom!, 1, 3), koalition: rundeGanz(w.koalition!, 1, 3), nachahmer: 0, akku: 0, presse: 0, rueckhalt: rundeGanz(w.rueckhalt!, 1, 3), ton: rundeGanz(w.ton!, 1, 3) };
}

export const grenze = (v: number, bis: number) => Math.max(0, Math.min(bis, v));

const wende = (z: Zustand, roh: Wirkung, farbe?: Farbe, id?: string) => trageEin(z, wirklich(z, roh, farbe, id));
function trageEin(z: Zustand, w: Wirkung) {
  for (const k of LEVEL) z.level[k] = grenze(z.level[k] + (w.level?.[k] ?? 0), 1000);
  for (const p of PARTEIEN) {
    if (!z.wahlBw) z.bw[p] = kappe(z.bw[p] + (w.bw?.[p] ?? 0));
    if (!z.wahlSt) z.st[p] = kappe(z.st[p] + (w.st?.[p] ?? 0));
  }
  if (!z.atomAntwort) z.atom = kappe(z.atom + w.atom!, 100);
  if (!z.wahlSt) z.koalition = kappe(z.koalition + w.koalition!, 100);
  z.nachahmer += w.nachahmer!;
  z.presse = grenze(z.presse + w.presse!, 100);
  z.akku = grenze(z.akku + w.akku!, 100);
  z.nah = grenze(z.nah + w.nah!, 100);
  z.beliebt = grenze(z.beliebt + w.beliebt!, 100);
  z.ton = grenze(z.ton + w.ton!, 100);
  if (z.amt === 'regierung') z.rueckhalt = grenze(z.rueckhalt + w.rueckhalt!, 100);
  for (const m of w.merke!) if (!z.merkmale.includes(m)) z.merkmale.push(m);
}

/** Was sich zwischen zwei Ständen für die Parteien verschoben hat. */
function stimmen(vorher: { bw: Zustand['bw']; st: Zustand['st'] }, z: Zustand, dazu?: Folge['stimmen']): Pick<Folge, 'stimmen'> {
  const land = (g: 'bw' | 'st') => Object.fromEntries(PARTEIEN.map((p) => [p, z[g][p] - vorher[g][p] + (dazu?.[g][p] ?? 0)] as const).filter(([, v]) => v)) as Wahlwerte;
  const s = { bw: land('bw'), st: land('st') };
  return Object.keys(s.bw).length + Object.keys(s.st).length ? { stimmen: s } : {};
}

/**
 * Warum es am Wahlabend so aussieht: je Partei, was deine Entscheidungen brachten, die stärksten zuerst.
 * `rest` ist, was nicht von einer einzelnen Antwort kam: Liegengebliebenes und vergifteter Ton.
 * `ausgleich` ist, was beim Rechnen auf 100 % dazukam. Alles zusammen ergibt genau `gesamt`, den Unterschied zu echt.
 */
export function gruende(z: Zustand, land: 'bw' | 'st') {
  const wahl = land === 'bw' ? z.wahlBw : z.wahlSt, echt = land === 'bw' ? ECHT_BW : ECHT_ST;
  return PARTEIEN.map((partei) => {
    const taten = z.folgen.flatMap((f) => (f.stimmen?.[land][partei] ? [{ titel: f.titel, text: f.rueckblick, d: f.stimmen[land][partei]! }] : [])).sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
    const gesamt = wahl ? wahl.werte[partei] - echt[partei] : 0;
    return { partei, taten, rest: z[land][partei] - taten.reduce((s, t) => s + t.d, 0), gesamt, ausgleich: gesamt - z[land][partei] };
  }).filter((x) => x.taten.length || x.rest || x.gesamt);
}

/** Welche Level steigen oder fallen. Was gleich bleibt, fehlt. */
export function pfeile(w: Wirkung): { gut: LevelId[]; schlecht: LevelId[] } {
  return { gut: LEVEL.filter((k) => (w.level?.[k] ?? 0) > 0), schlecht: LEVEL.filter((k) => (w.level?.[k] ?? 0) < 0) };
}

/** Die stärksten Verschiebungen neben den Leveln, höchstens zwei Parteien je Land. Was schon entschieden ist, fehlt. */
export function verschiebung(z: Zustand, w: Wirkung): Verschiebung {
  const parteien = (['bw', 'st'] as const).flatMap((gebiet) =>
    (gebiet === 'bw' ? z.wahlBw : z.wahlSt) ? [] : PARTEIEN.filter((p) => p !== 'andere' && w[gebiet]?.[p])
      .sort((a, b) => Math.abs(w[gebiet]![b]!) - Math.abs(w[gebiet]![a]!)).slice(0, 2)
      .map((partei) => ({ gebiet, partei, auf: w[gebiet]![partei]! > 0 })));
  return { parteien, atom: z.atomAntwort ? 0 : Math.sign(w.atom ?? 0), koalition: z.wahlSt ? 0 : Math.sign(w.koalition ?? 0), ton: Math.sign(w.ton ?? 0),
    du: { akku: Math.sign(w.akku ?? 0), nah: Math.sign(w.nah ?? 0), beliebt: Math.sign(w.beliebt ?? 0), presse: Math.sign(w.presse ?? 0), rueckhalt: z.amt === 'regierung' ? Math.sign(w.rueckhalt ?? 0) : 0 } };
}

/** Was Privates bringt. Mit Presse am Tisch erholt man sich nur halb, und die Familie hat nichts davon. */
export const privatGewinn = (p: Privat, presse: boolean) => (presse ? { akku: Math.floor(p.akku / 2), nah: 0, beliebt: 6 } : { akku: p.akku, nah: p.nah, beliebt: 0 });

/** Vorschau für den Plan: Akku nach den Terminen und nach dem Feierabend, ohne Handy. Einzelne Antworten können etwas abweichen. */
export function akkuVorschau(z: Zustand, termine: number, p: Privat | null, presseAbend: boolean) {
  const danach = Math.max(0, z.akku - AKKU_TERMIN * termine);
  return { danach, abend: grenze(danach + (p ? privatGewinn(p, presseAbend).akku : 0), 100), matt: termine > 0 && z.akku - AKKU_TERMIN * (termine - 1) < AKKU_MATT };
}

/** Beginnt den nächsten Termin, sonst den Feierabend. */
function starte(z: Zustand, inhalte: Inhalte) {
  if (z.stelle < z.plan.length) {
    z.phase = 'termin';
    z.runde = gespraech(z, inhalte, z.plan[z.stelle]!);
    return;
  }
  z.runde = null;
  const p = z.privatHeute ? privat(inhalte, z.privatHeute) : null;
  if (p) {
    z.abend -= p.std * 60;
    z.phase = 'privat';
    const g = privatGewinn(p, z.presseAbend);
    wende(z, z.presseAbend ? { ...p.w, akku: g.akku } : { akku: g.akku });
    z.beliebt = grenze(z.beliebt + g.beliebt, 100);
    z.nah = grenze(z.nah + g.nah, 100);
  } else z.phase = 'abend';
}

/** Liegengebliebenes wächst an: Jedes weitere Mal wirkt es stärker, höchstens dreifach. `mal` in Dritteln. */
export function bleibtLiegen(z: Zustand, t: Thema, mal: number) {
  const druck = (z.druck[t.id] = (z.druck[t.id] ?? 0) + 1);
  const faktor = mal * Math.min(3, druck);
  const vielfach = (o: Record<string, number> = {}) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, rundeGanz(v, faktor, 3)]));
  const { level, bw, st, atom = 0, presse = 0 } = t.liegen.w;
  // Was ohne dich schiefgeht, hängt nur vom Tempo ab, nicht davon, wie beliebt du bist oder ob Kameras da waren
  trageEin(z, wirklich({ ...z, presseHeute: false, beliebt: 0 }, { level: vielfach(level), bw: vielfach(bw), st: vielfach(st), atom: rundeGanz(atom, faktor, 3), presse }));
  z.liegen.push({ thema: t.id, t: t.liegen.t });
}

/** Nachrichten allein zählen nicht als Handeln, es braucht mindestens einen Termin. */
export const hatTermin = (z: Zustand) => z.folgen.some((f) => f.tag === z.tag && !f.handy);

/** Fristen, die bis zum nächsten Spieltag verstreichen und deine Rolle angehen. */
export const ablaufend = (z: Zustand, naechster: string, inhalte: Inhalte) =>
  inhalte.themen.filter((t) => t.frist && !erledigt(z, t) && t.bis < naechster && offen(z, t, inhalte));
/**
 * Wer handelt, bei dem läuft alles Übrige weiter wie in echt. Schlechter wird nur, was mit Frist auf dem Tisch lag.
 * Wer einen ganzen Tag nichts tut, bei dem bleibt alles liegen.
 */
function rechneLiegengebliebenes(z: Zustand, naechster: string, inhalte: Inhalte) {
  z.liegen = [];
  const verstrichen = ablaufend(z, naechster, inhalte);
  if (!hatTermin(z))
    for (const t of z.tisch.map((id) => thema(inhalte, id))) if (!erledigt(z, t) && !verstrichen.includes(t)) bleibtLiegen(z, t, 1);
  for (const t of verstrichen) bleibtLiegen(z, t, 4);
}

export const wochenstand = (z: Zustand): Wochenstand => ({
  level: { ...z.level }, beliebt: z.beliebt, ton: z.ton,
  bw: z.wahlBw?.werte ?? verschiebe(ECHT_BW, z.bw), st: z.wahlSt?.werte ?? verschiebe(ECHT_ST, z.st),
});

/** Liegt zwischen zwei Spieltagen ein Sonntag, läuft abends die Sendung über die Woche. */
function sende(z: Zustand, alt: string) {
  z.woche.liegen.push(...z.liegen);
  const sonntag = SONNTAGE.find((s) => alt <= s && z.tag > s);
  if (sonntag) {
    const nachher = wochenstand(z);
    z.sendung = { sonntag, vorher: z.woche.stand, nachher, folgen: z.folgen.filter((f) => f.tag >= z.woche.ab), liegen: z.woche.liegen, ereignisse: z.woche.ereignisse };
    z.woche = { ab: z.tag, stand: nachher, liegen: [], ereignisse: [...z.ereignisse] };
  } else {
    z.sendung = null;
    z.woche.ereignisse.push(...z.ereignisse);
  }
}

/**
 * Über Nacht kühlt der Ton ab oder wärmt sich wieder auf, immer in Richtung Ausgangswert.
 * An einem Tag ohne Termin wird er rauer. Ist er vergiftet, gewinnt die Partei, die davon lebt.
 */
function tonUeberNacht(z: Zustand) {
  if (!hatTermin(z)) z.ton = grenze(z.ton + rundeGanz(5, KRAFT[z.tempo], 10), 100);
  else z.ton += Math.sign(TON_START - z.ton) * Math.min(2, Math.abs(TON_START - z.ton));
  if (z.ton >= TON_VERGIFTET && !z.wahlSt) z.st.braun = kappe(z.st.braun + rundeGanz(2, KRAFT[z.tempo], 10));
}

/** `ziel` ist im Testmonat der nächste Spieltag, sonst der Wahlabend. Das Spieljahr gibt seinen eigenen Kalender mit. */
export function naechsterTag(z: Zustand, inhalte: Inhalte, handyAus: boolean, ziel = TAGE[z.tempo][z.tagNr + 1] ?? WAHL_BW) {
  const alt = z.tag;
  tonUeberNacht(z);
  rechneLiegengebliebenes(z, ziel, inhalte);
  z.tagNr++;
  z.tag = ziel;
  // Handy aus lädt Kraft und Familie. Wer Familie und Freunde verliert, schläft schlechter.
  z.nah = grenze(z.nah + (handyAus ? 6 : 0) - 3, 100);
  z.akku = grenze(z.akku + (z.nah < 40 ? 10 : 20) + (handyAus ? 10 : 0), 100);
  if (z.amt === 'regierung' && z.rueckhalt < RUECKHALT_START) z.rueckhalt = Math.min(RUECKHALT_START, z.rueckhalt + RUECKHALT_NACHT);
  z.abend = ABEND_MINUTEN;
  z.amHandy = 0;
  z.gepostet = null;
  z.presseHeute = false;
  if (z.tag >= MORATORIUM && !z.atomAntwort) {
    z.atomAntwort = z.atom >= 30 ? 'aus' : z.atom <= -30 ? 'pruefen' : 'moratorium';
    if (z.atomAntwort === 'aus') {
      z.level.klima = grenze(z.level.klima - 4, 1000);
      z.level.zusammenhalt = grenze(z.level.zusammenhalt + 6, 1000);
    }
    if (z.atomAntwort === 'pruefen') {
      z.level.demokratie = grenze(z.level.demokratie - 4, 1000);
      z.level.zusammenhalt = grenze(z.level.zusammenhalt - 8, 1000);
    }
  }
  if (z.tag > WAHL_ST && !z.wahlSt) z.wahlSt = waehleSt(z.st, z.koalition);
  z.ereignisse = inhalte.ereignisse.filter((e) => T(e.tag) > alt && T(e.tag) <= z.tag).map((e) => e.id);
  sende(z, alt);
  z.rest = MINUTEN_JE_TAG;
  z.plan = [];
  z.stelle = 0;
  z.privatHeute = null;
  if (z.tag === WAHL_BW) {
    z.wahlBw = waehleBw(z.bw, z.atomAntwort);
    z.phase = 'ende';
  } else z.phase = 'planen';
}

/** Eine halbe Stunde Feierabend am Handy kostet Kraft und Nähe. */
function amHandy(z: Zustand) {
  z.abend -= HANDY_STUECK;
  z.amHandy += HANDY_STUECK;
  z.akku = grenze(z.akku - HANDY_AKKU, 100);
  z.nah = grenze(z.nah - 3, 100);
}

/** Eine Frage per Nachricht beantworten: wirkt ein Drittel so stark. Mit `fertig` liegt sie danach auch links nicht mehr. */
function schreibe(z: Zustand, t: Thema, w: Antwort, fertig?: boolean) {
  const wirkung = alsNachricht(z, w.w, t.farbe, t.id);
  const p = { ...pfeile(wirkung), mehr: verschiebung(z, wirkung) }, vorher = { bw: { ...z.bw }, st: { ...z.st } };
  trageEin(z, wirkung);
  z.folgen.push({ tag: z.tag, thema: t.id, titel: t.titel, ort: t.ort, gebiet: t.gebiet, rueckblick: w.r ?? w.f, echt: !!w.echt, handy: true, ...p, ...stimmen(vorher, z) });
  z.geschrieben[t.id] = z.tagNr;
  if (fertig) z.gespielt[t.id] = z.tagNr;
  if (t.wieder) z.male[t.id] = (z.male[t.id] ?? 0) + 1;
  z.antworten[t.id] = `${t.id}.${w.id}`;
}
/** Welche Frage diese Antwort am Handy gleich mit erledigt, sonst null. Steht sie schon im laufenden Tag, redet man dort. */
export function erledigtFrage(z: Zustand, inhalte: Inhalte, n: Nachricht, wahl: number): { t: Thema; w: Antwort } | null {
  const wie = n.antworten?.[wahl]?.wie, t = wie && !z.plan.includes(n.frage!) && tagesThemen(z, inhalte).find((x) => x.id === n.frage);
  if (!t) return null;
  const da = sichtbar(z, t).filter((a) => !gesperrt({ ...z, presseHeute: false }, a));
  const w = wie.map((id) => da.find((a) => a.id === id)).find(Boolean);
  return w ? { t, w } : null;
}
export const HANDY_AKKU = 3;

/** Die einzige Stelle, an der sich das Spiel ändert. Gibt einen neuen Zustand zurück. */
export function tue(alt: Zustand, a: Aktion, inhalte: Inhalte): Zustand {
  const z = kopie(alt);
  const falsch = (warum: string): never => {
    throw new Error(`${a.a}: ${warum}`);
  };
  switch (a.a) {
    case 'rolle':
      if (!Object.hasOwn(STAERKE, a.rolle)) falsch('Diese Rolle gibt es nicht');
      if (z.phase !== 'planen') falsch('Die Rolle wechselt man morgens, bevor der Tag beginnt');
      z.rolle = a.rolle;
      return z;
    case 'amt':
      if (!AEMTER.includes(a.amt)) falsch('Dieses Amt gibt es nicht');
      if (a.gebiet) falsch('Dieses Amt gibt es nur im ganzen Jahr');
      if (!z.wahlSt) falsch('Vor der Wahl ruft niemand an');
      if (z.phase !== 'planen') falsch('Ämter nimmt man morgens an, bevor der Tag beginnt');
      z.amt = a.amt;
      return z;
    case 'beginne': {
      if (z.phase !== 'planen') falsch('Der Tag läuft schon');
      const heute = tagesThemen(z, inhalte), erlaubt = heute.map((t) => t.id);
      if (a.termine.length > 3 || new Set(a.termine).size !== a.termine.length || a.termine.some((t) => !erlaubt.includes(t))) falsch('Diese Termine gehen nicht');
      if (planMinuten(inhalte, a.termine) > z.rest) falsch('Der Tag hat nur neun Stunden');
      if (a.privat && !tagesPrivat(z, inhalte).some((p) => p.id === a.privat)) falsch('Das steht heute nicht zur Wahl');
      if (heute.some((t) => a.termine.includes(t.id) && terminGrund(t, a.presse))) falsch('Ein Termin passt nicht zur Presse');
      z.tisch = dringend(z, inhalte).map((t) => t.id);
      z.plan = [...a.termine];
      z.privatHeute = a.privat;
      if (typeof a.presse !== 'boolean' || !['boolean', 'undefined'].includes(typeof a.presseAbend)) falsch('Presse ja oder nein?');
      z.presseHeute = a.presse;
      z.presseAbend = a.presseAbend ?? a.presse;
      z.ohnePresseSerie = a.presse ? 0 : z.ohnePresseSerie + 1;
      z.presse = grenze(z.presse + (a.presse ? 3 : z.ohnePresseSerie >= 3 ? -6 : -2), 100);
      z.stelle = 0;
      starte(z, inhalte);
      return z;
    }
    case 'antwort': {
      if (z.phase !== 'termin' || !z.runde) return falsch('Gerade läuft kein Gespräch');
      const t = thema(inhalte, z.plan[z.stelle]!);
      const w = sichtbar(z, z.runde).find((x) => x.id === a.wahl);
      if (!w) return falsch('Diese Antwort gibt es nicht');
      if (gesperrt(z, w)) falsch('Diese Antwort ist gesperrt');
      const wirkt = wirklich(z, w.w, t.farbe, t.id);
      const p = { ...pfeile(wirkt), mehr: verschiebung(z, wirkt) }, vorher = { bw: { ...z.bw }, st: { ...z.st } };
      wende(z, w.w, t.farbe, t.id);
      const letzte = z.folgen.at(-1);
      z.antworten[t.id] = `${z.runde.zweite ? z.antworten[t.id] : t.id}.${w.id}`;
      if (z.runde.zweite && letzte) {
        letzte.gut = [...new Set([...letzte.gut, ...p.gut])];
        letzte.schlecht = [...new Set([...letzte.schlecht, ...p.schlecht])];
        letzte.rueckblick = w.r ?? w.f;
        letzte.echt = false;
        Object.assign(letzte, stimmen(vorher, z, letzte.stimmen));
        const alt = letzte.mehr!;
        letzte.mehr = { parteien: [...p.mehr.parteien, ...alt.parteien.filter((a) => !p.mehr.parteien.some((b) => a.gebiet === b.gebiet && a.partei === b.partei))], atom: p.mehr.atom || alt.atom, koalition: p.mehr.koalition || alt.koalition, ton: p.mehr.ton || alt.ton,
          du: { akku: p.mehr.du.akku || alt.du.akku, nah: p.mehr.du.nah || alt.du.nah, beliebt: p.mehr.du.beliebt || alt.du.beliebt, presse: p.mehr.du.presse || alt.du.presse, rueckhalt: p.mehr.du.rueckhalt || alt.du.rueckhalt } };
      } else z.folgen.push({ tag: z.tag, thema: t.id, titel: t.titel, ort: t.ort, gebiet: t.gebiet, rueckblick: w.r ?? w.f, echt: !!w.echt, ...p, ...stimmen(vorher, z) });
      if (w.weiter) {
        z.runde = { ...w.weiter, zweite: true, gebiet: wo(z, t) };
        return z;
      }
      z.runde = null;
      z.rest -= t.std * 60;
      z.abend += w.spart ?? 0;
      z.akku = Math.max(0, z.akku - AKKU_TERMIN);
      z.gespielt[t.id] = z.tagNr;
      if (t.wieder) z.male[t.id] = (z.male[t.id] ?? 0) + 1;
      return z;
    }
    case 'weiter':
      if (z.phase === 'termin' && !z.runde) {
        z.stelle++;
        starte(z, inhalte);
      } else if (z.phase === 'privat') z.phase = 'abend';
      else falsch('Hier geht es nicht weiter');
      return z;
    case 'handy': {
      const n = nachrichten(z, inhalte).find((x) => x.id === a.id), w = n?.antworten?.[a.wahl];
      if (!w || z.handyFertig[a.id] !== undefined || z.phase === 'ende') return falsch('Diese Antwort gibt es nicht');
      z.handyFertig[a.id] = a.wahl;
      if (w.w) wende(z, w.w);
      const mit = a.fertig && erledigtFrage(z, inhalte, n!, a.wahl);
      if (mit) {
        schreibe(z, mit.t, mit.w, true);
        z.akku = grenze(z.akku - HANDY_AKKU, 100);
      }
      return z;
    }
    case 'schlafen':
      if (z.phase !== 'abend') falsch('Der Tag ist noch nicht vorbei');
      if (a.handyAus && z.amHandy) falsch('Das Handy war heute Abend schon an');
      naechsterTag(z, inhalte, a.handyAus);
      return z;
    case 'nachholen': {
      const t = nachholbar(z, inhalte).find((x) => x.id === a.id);
      if (!t || handyRest(z) < HANDY_STUECK) return falsch('Das geht heute Abend nicht mehr');
      const w = sichtbar(z, t).find((x) => x.id === a.wahl);
      if (!w || gesperrtAlsNachricht(z, w)) return falsch('Diese Antwort geht nicht als Nachricht');
      schreibe(z, t, w, a.fertig);
      amHandy(z);
      return z;
    }
    case 'post': {
      const b = tagesBeitraege(z, inhalte).find((x) => x.id === a.id);
      if (!b || z.gepostet || handyRest(z) < HANDY_STUECK) return falsch('Heute geht kein Beitrag mehr');
      z.gepostet = b.id;
      z.beliebt = grenze(z.beliebt + b.beliebt, 100);
      z.nah = grenze(z.nah + b.nah, 100);
      amHandy(z);
      return z;
    }
    default:
      // Kommt nur aus einer fremden Datei
      throw new Error('Diese Handlung gibt es nicht');
  }
}

/** Ein Spielstand ist nur das Protokoll. Der Stand wird daraus neu gerechnet. */
export const spiele = (p: Protokoll, inhalte: Inhalte): Zustand => p.aktionen.reduce((z, a) => tue(z, a, inhalte), anfang(p, inhalte));

/** Teil des Tages für die Meldungen am Handy: 0 morgens, 1 bis 3 im Lauf des Tages. */
export const teil = (z: Zustand) => (z.phase === 'planen' ? 0 : z.phase === 'termin' ? Math.min(3, z.stelle + (z.runde ? 1 : 2)) : 3);

export function nachrichten(z: Zustand, inhalte: Inhalte) {
  return inhalte.nachrichten.filter(
    (n) =>
      z.tag >= T(n.ab) && z.tag <= T(n.bis) && n.teil <= teil(z) && (!n.tempo || n.tempo.includes(z.tempo)) &&
      (!n.wenn || z.merkmale.includes(n.wenn)) && (!n.amt || (!!z.amt && n.amt.includes(z.amt) && n.gebiet === z.amtGebiet)) && (!n.nicht || !z.merkmale.includes(n.nicht)),
  );
}
