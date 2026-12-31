import { ABSICHTLICH, DRUCK, EFSF, EFSF_EIGENE, HAUSHALT, HAUSHALT_FEHLEN, HILFT_AB, KRACH, OHNE_WAHLRECHT, ROTE_ANTWORTEN, TAG, TON_WOCHE, ZUSAGE } from './jahr-daten';
import { aktiv, blatt, ersparnis2012, finanzen, grenze2012, posten, rund, stationTag, stecktSchon, steuer, wertSteuer, wertSubvention, zaehlt } from './jahr-geld';
import {
  beantworte, beruhige, bewege, bezahle, bleibeHart, erfuelle, erfuellteWuensche, gibZusage, halbiere, hatMehrheit, hebe, helfer, loeseEin, melde, naechsterWunsch, neinStimmen, partnerName, protestiere,
  pruefeKrise, regiere, roteLaender, standVon, stelleVertrauen, stimme, streiche, ueberschreite, urteile, verprellt, wendeJahr, type JZ,
} from './jahr-kern';
import type { AusgangId, Bundeswahl, Jahr, JahrAktion, JahrProtokoll, JahrRegister, JahrRolle, JahrWirkung, LandId, PartnerId, Station, Vorhaben } from './jahr-typen';
import { kopie } from './kopie';
import { abwendbarBis, ladeGespraeche, schmiede, sprich, treffenGrund, triff, wege } from './netz';
import { beschliesseBlatt, DRUCK_AKKU, druckGrund, druckStaerke, druecke, dreheRegler } from './etat';
import { landAnfang, landbild, landMonat, nimmAmt, pruefeLand, stelleLandweichen, stimmeAb, verlasseLand, volkAnfang, wendeLand } from './land';
import { bitcoinMonat, tauscheBitcoin } from './bitcoin';
import { fliegtAuf, geldAnfang, geldbild, geldRolle, gib, gibGrund, oeffneToepfe, verteile, verteileGrund, zahltag } from './toepfe';
import { imSpiel, mehrheit, neuwahl, sitzeVon, sonntagsfrage, tagPlus, wahltagNach } from './jahr-wahl';
import { ablaufend, anfang, bleibtLiegen, gesperrt, gesperrtAlsNachricht, grenze, istLandfrage, istStill, naechsterTag, rundeGanz, sichtbar, lohnt, tagesThemen, thema, tue, TAGE, TON_START, WAHL_BW, WAHL_ST, wirklich, wochenstand } from './spiel';
import type { Antwort, Inhalte, Partei, Rolle, Tempo, Zustand } from './typen';
import { kappe, keinDelta, waehleBw, waehleSt } from './wahl';

/**
 * Das Spieljahr 2011. Es legt sich um die Regeln des Testmonats: tue() rechnet Termine, Akku, Presse und Level wie immer,
 * tueJahr() rechnet Geld, Partner, Gruppen und Länder dazu und führt durch den eigenen Kalender. Beschreibung: docs/jahr-2011-bau.md
 */
export const JAHR_ROLLEN: JahrRolle[] = ['bundesregierung', 'bundesopposition', 'mensch', 'gewerkschaft', 'umwelt'];
const BUND: Partial<Record<JahrRolle, 'regierung' | 'opposition'>> = { bundesregierung: 'regierung', bundesopposition: 'opposition' };
const regVon = (inhalte: Inhalte): JahrRegister => {
  if (!inhalte.jahr) throw new Error('Für das Spieljahr fehlen die Register');
  return inhalte.jahr;
};

/** Die Spieltage in diesem Tempo, ohne Krisentage. */
export const jahrTage = (inhalte: Inhalte, tempo: Tempo) => regVon(inhalte).spieljahr.tage.filter((t) => t.tempo.includes(tempo)).map((t) => t.tag);
/**
 * Stand der Regeln für neue Spiele. Wer einen Fehler behebt, der den Verlauf ändert, zählt hier hoch und fragt an der Stelle `j.regeln >= n`:
 * Ein Spielstand ist ein Protokoll und muss sich auf den Punkt genau nachspielen lassen, also auch mit dem Fehler von damals.
 * 1 (31.12.2026): Befunde K1 bis K8 aus docs/AUSTAUSCH-fassung-9-12.md
 * 2 (31.12.2026): Die beiden Punkte, die beim Auftraggeber lagen: Rückhalt-Gespräche im Land nur für die Regierung (K5), {gelb} als Helfer von Schwarz-Grün (K8)
 */
export const REGELN = 2;
export const neuesJahr = (rolle: JahrRolle, tempo: Tempo, inhalte: Inhalte, start?: LandId): JahrProtokoll => ({ fassung: inhalte.fassung, fragen: inhalte.fragenVersion, rolle, tempo, ...(start && { start }), denkpause: true, regeln: REGELN, aktionen: [] });

export function anfangJahr(p: JahrProtokoll, inhalte: Inhalte): JZ {
  if (!JAHR_ROLLEN.includes(p.rolle) || !Object.hasOwn(TAGE, p.tempo)) throw new Error('Diese Rolle oder dieses Tempo gibt es nicht');
  const bund = BUND[p.rolle] ?? null, reg = regVon(inhalte), tag = jahrTage(inhalte, p.tempo)[0]!, regeln = Number.isInteger(p.regeln) ? p.regeln! : 0;
  const z = anfang({ ...p, rolle: bund ? 'mensch' : (p.rolle as Rolle), aktionen: [] }, inhalte);
  const null0 = Object.fromEntries(reg.partner.map((x) => [x.id, 0])) as Record<PartnerId, number>;
  const jahr: Jahr = {
    bund, platzSeit: null, krisentage: [], vorhaben: [], einfluss: null0, basis: {}, regiert: ['schwarz', 'schwarz_sued', 'gelb'], gruppen: {}, stufen: {}, protest: {}, spaeter: [], laender: {}, druck: {}, abweichler: 0,
    weichen: { koalition2011: 'schwarz_gelb', krise2011: 'ruhe', vertrauen2011: 'nicht_gestellt', neuwahl2011: 'keine' },
    bundDelta: keinDelta(), zusagen: [], gesperrtBis: {}, krach: {}, ausschuss: null, ausschussBestellt: false, erfuellt: {}, gefallen: {}, verbraucht: {}, angebotTag: null, verhandlungSeit: null, vertrauen: null, misstrauen: null, wahltag: null, ausloeser: null, wahl: null,
    anrufe: [], drohungen: [], klagen: [], abstimmungen: [], haushalt: 'offen', land: landAnfang(), volk: volkAnfang(reg), direkt: null, geld: geldAnfang(), bitcoin: null, netz: regeln >= 1 && bund !== 'regierung' ? {} : { gelb: 2 }, hinter: [], gehoert: [], treffenTag: null, vorlagen: { tag: '', n: 0 }, druckTag: null, zwischenbild: false, denkpause: p.denkpause === true, regeln, sprung: null, meldungen: [], chronik: [], letzte: null,
  };
  const da: JZ = { ...z, tag, ereignisse: [], woche: { ...z.woche, ab: tag, ereignisse: [] }, jahr };
  oeffneToepfe(da, reg, true);
  return p.start ? gleichImLand(da, inhalte, p.start) : da;
}
/** Beginnt am ersten Spieltag nach der Wahl im Land, als wäre bis dahin alles gekommen wie in echt: Wahlen, Pause für die alten Reaktoren, Eckwerte. */
function gleichImLand(z: JZ, inhalte: Inhalte, land: LandId): JZ {
  const von = z.tag, tage = jahrTage(inhalte, z.tempo), erster = land === 'bw' ? WAHL_BW : tage.find((t) => t > WAHL_ST)!;
  Object.assign(z, { tag: erster, atomAntwort: 'moratorium', wahlSt: waehleSt(keinDelta(), 0), tagNr: tage.filter((t) => t < erster).length });
  z.jahr.direkt = land;
  if (land === 'st') {
    z.ereignisse = inhalte.ereignisse.filter((e) => `2011-${e.tag}` === erster).map((e) => e.id);
    morgen(z, inhalte, von);
    neu(z);
    return z;
  }
  z.wahlBw = waehleBw(keinDelta(), 'moratorium');
  geschehen(z, inhalte, von, WAHL_BW);
  const da = weiterBis(z, inhalte, (y, ziel) => inDenApril(y, inhalte, ziel));
  neu(da);
  return da;
}
/** Der erste Morgen nach dem Wahlabend in Stuttgart. */
function inDenApril(z: JZ, inhalte: Inhalte, ziel: string) {
  neu(z);
  z.jahr.zwischenbild = false;
  z.phase = 'planen';
  z.sendung = null;
  z.tagNr++;
  z.tag = ziel;
  z.ereignisse = [];
  morgen(z, inhalte, TAG.wahlBw);
}
export const istJahr = (z: Zustand): z is JZ => !!z.jahr;

// ---------- Kalender ----------
/** Der Morgen nach der Vertrauensfrage: Geht sie verloren, kann man da noch etwas tun */
function danach({ jahr: { denkpause, vertrauen, regeln } }: JZ) {
  if (!denkpause || !vertrauen) return [];
  let tag = tagPlus(vertrauen.tag, 1);
  // An einem stillen Tag verhandelt niemand, die Pause rückt auf den nächsten
  while (regeln >= 1 && (istStill(tag) || tag === WAHL_BW)) tag = tagPlus(tag, 1);
  return [tag];
}
/** Alle Tage nach heute, an denen gespielt werden könnte: aus dem Register oder ein Krisentag, zuletzt Silvester. */
const kommendeTage = (z: JZ, inhalte: Inhalte) => [...[...new Set([...jahrTage(inhalte, z.tempo), ...z.jahr.krisentage, ...danach(z)])].filter((d) => d > z.tag && d < TAG.silvester && d !== WAHL_BW).sort(), TAG.silvester];
/** Voraussichtlich der nächste Spieltag, für die Fristen auf den Zetteln. Welcher es wirklich wird, entscheidet weiterBis(). */
/** Ist an diesem Tag etwas offen? Auch die Frage, ob eine neue Mehrheit die Neuwahl noch abwendet, hält das Spiel an */
const offen = (z: JZ, inhalte: Inhalte) => lohnt(z, inhalte) || nurAlltag(z, inhalte) || (z.jahr.denkpause && !!abwendbarBis(z) && wege({ ...z, phase: 'planen' }, regVon(inhalte)).length > 0);
/** Die Alltagsfragen seit Fassung 12 reichen für einen Spieltag aus dem Register. Vorher fiel so ein Tag stumm weg */
const nurAlltag = (z: JZ, inhalte: Inhalte) => z.jahr.regeln >= 1 && jahrTage(inhalte, z.tempo).includes(z.tag) && tagesThemen(z, inhalte).some((t) => t.alltag);
export const naechsterSpieltag = (z: JZ, inhalte: Inhalte) => kommendeTage(z, inhalte).find((d) => d === TAG.silvester || offen({ ...z, tag: d }, inhalte))!;
/**
 * Geht zum nächsten Tag, an dem für dich etwas offen ist. Einen leeren Tag gibt es nicht, was an ihm geschah, läuft im Sprung.
 * Ob etwas offen ist, zeigt sich erst danach: In der Nacht kann ein Krach enden oder eine Regierung wechseln, und die Frage dazu fällt weg.
 */
function weiterBis(z: JZ, inhalte: Inhalte, geh: (z: JZ, ziel: string) => void): JZ {
  for (const ziel of kommendeTage(z, inhalte)) {
    const y = kopie(z);
    geh(y, ziel);
    if (y.phase !== 'planen' || offen(y, inhalte)) return y;
  }
  throw new Error('Nach Silvester geht es nicht weiter');
}

// ---------- Was wählbar ist ----------
/** Welche Partner eine Antwort etwas kostet, mit allem, was an Posten und Steuern hängt. */
function kosten(reg: JahrRegister, w: JahrWirkung, tag: string) {
  const summe: Partial<Record<PartnerId, number>> = { ...w.partner };
  for (const v of [...(w.subvention ?? []).filter((s) => s.hebel !== 'behalten').map((s) => wertSubvention(reg, s)), ...(w.steuer ?? []).map((s) => wertSteuer(reg, s, tag))])
    for (const [p, n] of Object.entries(v.partner) as [PartnerId, number][]) summe[p] = (summe[p] ?? 0) + n;
  return summe;
}
/** Warum eine Antwort im Spieljahr nicht geht, sonst null. Der echte Kurs geht immer. */
export function gesperrtJahr(z: Zustand, a: Antwort, inhalte: Inhalte): string | null {
  const grund = gesperrt(z, a), w = a.w.jahr;
  if (grund || !w || !istJahr(z) || a.echt) return grund;
  const reg = regVon(inhalte), j = z.jahr;
  if (w.subvention?.length && w.subvention.every((s) => stecktSchon(j, s.id))) return `Steckt schon in deiner Änderung bei „${steuer(reg, stecktSchon(j, w.subvention[0]!.id)!)!.name}“`;
  if (w.zusage) {
    const { an } = w.zusage;
    if (!j.regiert.includes(an)) return `Regiert nicht mehr mit: ${partnerName(reg, an)}`;
    if (verprellt(z, an)) return `Nach der gebrochenen Zusage glaubt man dir dort noch nicht: ${partnerName(reg, an)}`;
    if (j.zusagen.filter((s) => s.stand === 'offen').length >= ZUSAGE.offen) return 'Du schuldest schon drei Partnern etwas. Löse erst etwas ein';
  }
  // Wer Krach hat, trägt nichts Neues mit, was ihn etwas kostet. Ausschuss und Vertrauensfrage gehen immer
  if (a.beschluss && !w.schritt) {
    const k = kosten(reg, w, z.tag), gegen = (Object.keys(j.krach) as PartnerId[]).find((p) => (k[p] ?? 0) < 0);
    if (gegen) return `Krach mit ${partnerName(reg, gegen)}: Von dort kommt gerade kein Ja zu etwas, das diese Partei etwas kostet`;
  }
  return null;
}
/** Dasselbe für den Abend am Handy: Geld, Zusagen und Schritte beschließt man nie per Nachricht. */
export function gesperrtAlsNachrichtJahr(z: Zustand, a: Antwort, inhalte: Inhalte): string | null {
  const w = a.w.jahr;
  if (!a.echt && a.w.land && (a.w.land.kasse || a.w.land.etat || a.w.land.quorum || a.w.land.termin)) return 'Das beschließt man im Termin, nicht am Handy';
  if (!a.echt && w && (w.subvention || w.steuer || w.haushalt || w.zusage || w.schritt || w.haelt)) return 'Das beschließt man im Termin, nicht am Handy';
  return gesperrtAlsNachricht(z, a) ?? gesperrtJahr(z, a, inhalte);
}
/** Anrufe, die heute Morgen warten, höchstens drei. Der Rest meldet sich an den nächsten Tagen. */
export const anrufeHeute = (z: JZ, inhalte: Inhalte) => (z.phase !== 'planen' || istStill(z.tag) || z.jahr.bund !== 'regierung' ? [] : z.jahr.anrufe.filter((x) => x.ab <= z.tagNr).slice(0, 3).map((x) => ({ ...x, wer: posten(regVon(inhalte), x.posten)?.spiel.meldet.wer ?? regVon(inhalte).gruppen.find((g) => g.id === x.gruppe)!.name })));
/** Ohne eigene Mehrheit: Wem kannst du heute einen Wunsch erfüllen, und welchen? */
export function angebote(z: JZ, inhalte: Inhalte): { an: PartnerId; nr: number; text: string }[] {
  const reg = regVon(inhalte), j = z.jahr;
  if (z.phase !== 'planen' || !j.bund || hatMehrheit(j) || j.wahltag || j.angebotTag === z.tag) return [];
  // Der frühere Partner hilft nur einer neuen Koalition, der Stimmen fehlen. Wer nach dem Bruch allein regiert, bekommt ihn über ein neues Bündnis zurück
  const gelb = j.regeln >= 2 && j.weichen.koalition2011 === 'schwarz_gruen';
  return reg.partner.filter((p) => !j.regiert.includes(p.id) && p.id !== 'schwarz_sued' && (p.id !== 'gelb' || gelb) && !verprellt(z, p.id)).flatMap((p) => {
    const nr = naechsterWunsch(z, reg, p.id);
    return nr === null ? [] : [{ an: p.id, nr, text: p.will[nr]! }];
  });
}
/** Vorhaben, die der Länderkammer Geld wegnehmen und noch keinen Ausgleich haben. */
export const brauchtAusgleich = (z: JZ) => z.jahr.vorhaben.filter((v) => zaehlt(v) && v.stand !== 'beschlossen' && v.laender < 0 && !v.ausgeglichen);
export const ausgleichKostet = (v: Vorhaben) => rund(-v.laender * 0.5 * 0.67);

// ---------- Stationen und Abstimmungen ----------
function druckWirkt(z: JZ, reg: JahrRegister, tag: string) {
  const j = z.jahr;
  let nachgegeben = 0;
  for (const [id, d] of Object.entries(j.druck).sort(([a, x], [b, y]) => Math.abs(y) - Math.abs(x) || a.localeCompare(b))) {
    if (Math.abs(d) < DRUCK.ab || nachgegeben >= DRUCK.jeStation) continue;
    delete j.druck[id];
    const p = posten(reg, id), s = steuer(reg, id), war = aktiv(j, id);
    let w: JahrWirkung | null = null;
    if (p) {
      const hebel = d > 0 ? (p.art === 'neu' ? 'neu' : 'ausbauen') : 'kuerzen';
      if (p.spiel.hebel.includes(hebel) && !war && !stecktSchon(j, id)) w = { subvention: [{ id, hebel, um: hebel === 'neu' ? 100 : 25 }] };
    } else if (s) {
      const stufe = (war?.stufe ?? 0) + Math.sign(d);
      if (stufe === 0 || s.stufen.some((x) => x.stufe === stufe)) w = { steuer: [{ id, stufe }] };
    }
    if (!w) continue;
    nachgegeben++;
    wendeJahr(z, reg, w, { pfad: 'druck.' + id, name: (p ?? s)!.name, von: 'regierung' });
    melde(z, { art: 'druck', posten: id, text: `Dein Druck wirkt. Die Regierung ändert: ${(p ?? s)!.name}` }, tag);
  }
}
/** Jeder Partner streicht das Teuerste, das ihn 10 oder mehr kostet. Wer eine Zusage hat, hält still. */
function partnerStreichen(z: JZ, reg: JahrRegister, tag: string) {
  const j = z.jahr;
  for (const p of j.regiert) {
    if (j.zusagen.some((s) => s.an === p && s.stand !== 'gebrochen')) continue;
    const v = j.vorhaben.filter((x) => zaehlt(x) && x.stand !== 'beschlossen' && (x.partner[p] ?? 0) <= -10).sort((a, b) => a.partner[p]! - b.partner[p]!)[0];
    if (v) streiche(z, reg, v, p, tag);
  }
}
function laenderkammer(z: JZ, reg: JahrRegister, tag: string) {
  if (z.jahr.regiert.includes('rot') || standVon(z, reg, 'rot') >= HILFT_AB) return;
  for (const v of brauchtAusgleich(z)) streiche(z, reg, v, 'laender', tag);
}
/** Reicht es im Saal? Echt 307 zu 253. Ohne eigene Mehrheit zählen die Parteien mit, denen du etwas gegeben hast. */
function stimmeUeberHaushaltAb(z: JZ, reg: JahrRegister, tag: string) {
  const j = z.jahr, x = neinStimmen(z, reg), hilft = hatMehrheit(j) ? (j.weichen.koalition2011 === 'rot_gruen_gelb' ? (['dunkelrot'] as PartnerId[]) : []) : helfer(z, reg);
  const ja = Math.max(0, sitzeVon(j, tag, [...j.regiert, ...hilft]) - HAUSHALT_FEHLEN - x), nein = HAUSHALT.abgegeben - ja, angenommen = ja > nein;
  j.abstimmungen.push({ id: 'haushalt', tag, ja, nein, x, angenommen });
  melde(z, { art: 'abstimmung', text: `Haushalt 2012: ${ja} Ja, ${nein} Nein` }, tag);
  if (!hatMehrheit(j)) bezahle(z, hilft);
  if (!angenommen) {
    j.haushalt = 'gescheitert';
    j.weichen.haushalt2012 = 'vorlaeufig';
    return;
  }
  j.haushalt = 'beschlossen';
  for (const v of j.vorhaben) if (zaehlt(v)) v.stand = 'beschlossen';
  const e = ersparnis2012(j), ueber = reg.haushalt.jahr2012.schulden - e > grenze2012(reg, tag);
  hebe(z, { finanzen: finanzen(e) });
  j.weichen.haushalt2012 = ueber ? 'bremse' : j.vorhaben.some((v) => v.stand === 'beschlossen' && v.bund2012) ? 'anders' : 'plan';
  if (ueber) {
    hebe(z, { demokratie: -5 });
    if (j.regiert.includes('schwarz')) bewege(z, 'schwarz', -15);
    melde(z, { art: 'bremse', text: 'Die neuen Schulden liegen über der Grenze der Schuldenbremse. Eine Klage ist angekündigt' }, tag);
  }
}
function station(z: JZ, reg: JahrRegister, s: Station) {
  const j = z.jahr;
  if (s.id === 'entwurf' || s.id === 'bereinigung') {
    partnerStreichen(z, reg, s.tag);
    druckWirkt(z, reg, s.tag);
    for (const v of j.vorhaben) if (v.stand === 'vorhaben') v.stand = 'entwurf';
  }
  if (s.id === 'laender') laenderkammer(z, reg, s.tag);
  if (s.id === 'schluss') {
    laenderkammer(z, reg, s.tag);
    stimmeUeberHaushaltAb(z, reg, s.tag);
  }
  if (s.id === 'bundesrat' && j.haushalt === 'gescheitert') stimmeUeberHaushaltAb(z, reg, s.tag);
}
function efsf(z: JZ, reg: JahrRegister) {
  const j = z.jahr, x = neinStimmen(z, reg), eigene = j.weichen.koalition2011 === 'schwarz_gelb';
  const fremd = eigene ? EFSF_EIGENE - x < mehrheit(j, TAG.efsf) : !hatMehrheit(j);
  j.abstimmungen.push({ id: 'efsf', tag: TAG.efsf, ja: EFSF.ja - (eigene ? x : 0), nein: EFSF.nein + (eigene ? x : 0), x, angenommen: true });
  j.weichen.efsf2011 = fremd ? 'fremde_mehrheit' : 'eigene_mehrheit';
  if (eigene) melde(z, { art: 'abstimmung', text: `Rettungsschirm: ${EFSF_EIGENE - x} Ja aus der Koalition, ${mehrheit(j, TAG.efsf)} wären die eigene Mehrheit` }, TAG.efsf);
  if (!hatMehrheit(j)) bezahle(z, helfer(z, reg));
  if (eigene && fremd) for (const p of j.regiert) bewege(z, p, -8);
}
function vertrauensfrage(z: JZ, reg: JahrRegister, tag: string) {
  const j = z.jahr, v = j.vertrauen!, x = neinStimmen(z, reg), noetig = mehrheit(j, tag);
  // Absichtlich verlieren geht nur in der Krise. Dann bleiben so viele draußen, wie es braucht
  const gewollt = v.absichtlich && (!hatMehrheit(j) || j.weichen.krise2011 === 'ausschuss');
  // Wer einem einzelnen Gesetz hilft, spricht der Regierung noch kein Vertrauen aus: Hier zählen nur die eigenen Sitze
  const da = sitzeVon(j, tag, j.regiert) - x, ja = Math.max(0, gewollt ? Math.min(da, noetig - 1) : da), gewonnen = ja >= noetig;
  j.vertrauen = null;
  j.abstimmungen.push({ id: 'vertrauen', tag, ja, nein: noetig, x, angenommen: gewonnen });
  j.weichen.vertrauen2011 = gewonnen ? 'gewonnen' : 'verloren';
  melde(z, { art: 'vertrauen', text: `Vertrauensfrage: ${ja} Ja, nötig sind ${noetig}. ${gewonnen ? 'Gewonnen' : 'Verloren'}` }, tag);
  if (gewonnen) {
    for (const p of j.regiert) bewege(z, p, 10);
    return;
  }
  j.ausloeser ??= 'schwarz';
  j.wahltag = wahltagNach(tag);
  j.weichen.neuwahl2011 = 'angesetzt';
  j.krach = {};
  j.ausschuss = null;
  j.verhandlungSeit = null;
  j.misstrauen = null;
  j.krisentage.push(...[14, 35, 56].map((n) => tagPlus(tag, n)), j.wahltag);
  melde(z, { art: 'neuwahl', text: `Neuwahl am ${j.wahltag.slice(8)}.${j.wahltag.slice(5, 7)}.${j.wahltag.slice(0, 4)}` }, tag);
  if (tag >= OHNE_WAHLRECHT.von && tag <= OHNE_WAHLRECHT.bis) {
    hebe(z, { demokratie: -5 });
    melde(z, { art: 'klage', text: 'Ohne gültiges Wahlgesetz geht die Neuwahl vor Gericht. Der Wahltag bleibt' }, tag);
  }
}
function misstrauensvotum(z: JZ, reg: JahrRegister, tag: string) {
  const j = z.jahr, noetig = mehrheit(j, tag), hilft = standVon(z, reg, 'dunkelrot') >= HILFT_AB && !verprellt(z, 'dunkelrot');
  j.misstrauen = null;
  if (hatMehrheit(j) || j.regiert.includes('gelb') || j.regiert.includes('gruen') || j.wahltag) return;
  const ja = sitzeVon(j, tag, ['rot', 'gruen', 'gelb', ...(hilft ? (['dunkelrot'] as PartnerId[]) : [])]), da = ja >= noetig;
  j.abstimmungen.push({ id: 'misstrauen', tag, ja, nein: noetig, x: 0, angenommen: da });
  melde(z, { art: 'misstrauen', text: `Misstrauensvotum: ${ja} Ja, nötig sind ${noetig}` }, tag);
  if (!da) return;
  regiere(z, 'rot_gruen_gelb', 45);
  melde(z, { art: 'koalition', text: '{rot}, {gruen} und {gelb} regieren, geduldet von {dunkelrot}' }, tag);
}
function waehle(z: JZ, reg: JahrRegister, tag: string) {
  const j = z.jahr;
  j.wahl = neuwahl(reg, j.bundDelta, tag, j.ausloeser);
  j.wahltag = null;
  j.weichen.neuwahl2011 = 'gewaehlt';
  regiere(z, j.wahl.koalition, 50);
  melde(z, { art: 'neuwahl', text: j.wahl.koalition === 'geschaeftsfuehrend' ? 'Gewählt ist, eine Mehrheit steht noch nicht' : 'Ein neuer Bundestag ist gewählt' }, tag);
}
function zusagenFaellig(z: JZ, reg: JahrRegister, bis: string) {
  const j = z.jahr;
  for (const s of j.zusagen) if (s.stand === 'offen' && s.faellig < bis) {
    s.stand = 'gebrochen';
    if (!j.regiert.includes(s.an)) continue;
    bewege(z, s.an, ZUSAGE.gebrochen);
    j.gesperrtBis[s.an] = tagPlus(s.faellig, 61);
    melde(z, { art: 'zusage', partner: s.an, text: `Gebrochene Zusage an ${partnerName(reg, s.an)}: ${s.text}` });
  }
}

/** Alles, was zwischen dem Abend von `alt` und dem Morgen von `neu` ein Datum hat, der Reihe nach. */
function geschehen(z: JZ, inhalte: Inhalte, alt: string, neu: string) {
  const reg = regVon(inhalte), j = z.jahr, ende = neu === TAG.silvester ? '9999' : neu;
  // Jeder Monatserste zählt, auch wenn der Sprung über mehrere geht
  for (let m = Number(alt.slice(5, 7)) + 1; m <= 12; m++) {
    const erster = `2011-${String(m).padStart(2, '0')}-01`;
    if (erster > neu) break;
    zahltag(z, reg, erster);
    landMonat(z, reg, erster);
    bitcoinMonat(z, reg, erster);
  }
  if (neu === TAG.silvester) fliegtAuf(z, reg, neu);
  const termine: { tag: string; tu: () => void }[] = [];
  for (const s of reg.haushalt.stationen) termine.push({ tag: stationTag(reg, z.tempo, s), tu: () => station(z, reg, s) });
  termine.push({ tag: TAG.efsf, tu: () => efsf(z, reg) });
  if (!j.volk.ergebnis) termine.push({ tag: reg.land_bw.abstimmung.tag, tu: () => stimmeAb(z, reg) });
  if (j.vertrauen) termine.push({ tag: j.vertrauen.tag, tu: () => vertrauensfrage(z, reg, j.vertrauen!.tag) });
  if (j.misstrauen) termine.push({ tag: j.misstrauen.tag, tu: () => j.misstrauen && misstrauensvotum(z, reg, j.misstrauen.tag) });
  if (j.wahltag && imSpiel(j.wahltag)) termine.push({ tag: j.wahltag, tu: () => waehle(z, reg, j.wahltag!) });
  for (const t of termine.filter((x) => x.tag >= alt && x.tag < ende).sort((a, b) => a.tag.localeCompare(b.tag))) t.tu();
  zusagenFaellig(z, reg, neu);
  // Zwei Spieltage verhandeln, dann steht die neue Koalition, wenn {rot} es will und zwei Wünsche erfüllt sind
  if (j.verhandlungSeit !== null && z.tagNr - j.verhandlungSeit >= 2 && j.weichen.koalition2011 === 'minderheit' && !j.wahltag && !verprellt(z, 'rot') && standVon(z, reg, 'rot') >= HILFT_AB && erfuellteWuensche(j, 'rot') >= 2) {
    regiere(z, 'schwarz_rot', 50);
    melde(z, { art: 'koalition', text: '{schwarz} und {rot} regieren zusammen, ohne Neuwahl' });
    j.ausschussBestellt = true;
  }
}
function weichenAmMorgen(z: JZ, reg: JahrRegister) {
  const w = z.jahr.weichen, tag = z.tag, hat = (id: string, hebel: string) => z.jahr.vorhaben.some((v) => v.id === id && v.hebel === hebel && (zaehlt(v) || v.stand === 'spaeter'));
  if (tag >= '2011-07-08') w.sanierung2011 = hat('neu-daemmbonus', 'neu') ? 'ausgleich' : hat('sub-sanierung', 'ausbauen') ? 'zuschuss' : 'gestoppt';
  if (tag > TAG.paket && !w.steuern2011) {
    const war = z.antworten.r18;
    w.steuern2011 = w.koalition2011 !== 'schwarz_gelb' || war === 'r18.geplatzt' ? 'geplatzt' : war === 'r18.kleiner' || war === 'r18.kitas' ? 'kleiner' : 'paket';
  }
  if (tag >= TAG.zweiter && !w.entscheid2011) w.entscheid2011 = !z.jahr.regiert.includes('gelb') || z.jahr.wahl ? 'ausgefallen' : standVon(z, reg, 'gelb') < KRACH ? 'nein' : 'ja';
}
export const umfrageHeute = (z: JZ, inhalte: Inhalte) => sonntagsfrage(regVon(inhalte), z.jahr, z.tag);

/** Was nach der Nacht im Spieljahr geschieht. z.tag ist schon der neue Tag. */
function morgen(z: JZ, inhalte: Inhalte, alt: string) {
  const reg = regVon(inhalte), j = z.jahr;
  for (const l of z.liegen) {
    const w = thema(inhalte, l.thema).liegen.w.jahr;
    if (w) wendeJahr(z, reg, w, { pfad: 'liegen.' + l.thema, name: l.t });
  }
  geschehen(z, inhalte, alt, z.tag);
  if (!istStill(z.tag)) protestiere(z, reg);
  const tage = (Date.parse(z.tag) - Date.parse(alt)) / 864e5;
  beruhige(z, reg, tage);
  urteile(z, reg, z.tag === TAG.silvester);
  if (z.tag === TAG.silvester) z.phase = 'ende';
  pruefeKrise(z, reg, true);
  weichenAmMorgen(z, reg);
  pruefeLand(z);
  ladeGespraeche(z, inhalte, alt, z.tag);
  if (tage > 7) {
    z.akku = Math.max(z.akku, 70);
    // Über Wochen kühlt sich alles ab. Im Testmonat reicht die eine Nacht, im Jahr bliebe der Ton sonst nach einem lauten Tag bis Silvester vergiftet
    z.ton += Math.sign(TON_START - z.ton) * Math.min(TON_WOCHE * Math.floor(tage / 7), Math.abs(TON_START - z.ton));
    const f = z.folgen.at(-1), b = blatt(z, reg);
    j.sprung = {
      von: alt, bis: z.tag, folge: f ? { titel: f.titel, text: f.rueckblick } : null, umfrage: umfrageHeute(z, inhalte), schulden2011: b.schulden2011, schulden2012: b.schulden2012,
      ereignisse: reg.spieljahr.tage.filter((t) => t.tag > alt && t.tag < z.tag && !t.was.startsWith('Testmonat')).slice(-3).map((t) => t.was),
    };
    // Vor dem Testmonat und nach dem Sprung beginnt die Woche neu
    z.woche = { ab: z.tag, stand: wochenstand(z), liegen: [], ereignisse: [...z.ereignisse] };
  }
}

const neu = (z: JZ) => {
  z.jahr.meldungen = [];
  z.jahr.sprung = null;
  z.jahr.hinter = [];
};
const SCHRITTE: Record<string, (z: JZ, pfad: string) => void> = {
  ausschuss: (z) => void (z.jahr.ausschussBestellt = true),
  vertrauensfrage: (z, pfad) => stelleVertrauen(z, pfad === ABSICHTLICH),
  neue_koalition: (z) => void (z.jahr.verhandlungSeit ??= z.tagNr),
  misstrauen: (z) => {
    z.jahr.misstrauen = { tag: tagPlus(z.tag, 2) };
    z.jahr.krisentage.push(z.jahr.misstrauen.tag);
  },
  // Einzelstimmen suchen heißt weitermachen: Die Angebote am Morgen bleiben offen
  minderheit: () => undefined,
};

/** Rechnet dazu, was die Antwort im Spieljahr bewegt. */
function antworte(z: JZ, inhalte: Inhalte, vorher: Zustand, a: Antwort, id: string, alsNachricht: boolean) {
  const reg = regVon(inhalte), t = thema(inhalte, id), w = a.w.jahr, pfad = z.antworten[id]!, j = z.jahr;
  j.letzte = null;
  if (a.w.land) wendeLand(z, reg, t.gebiet as LandId, a.w.land, alsNachricht);
  if (istLandfrage(id)) stelleLandweichen(z);
  if (!w) return;
  // Auf dem Blatt und im Schlussbild steht, was du beschlossen hast. Der Titel der Szene sagt das nicht
  j.letzte = wendeJahr(z, reg, w, { pfad, name: a.t, drittel: alsNachricht });
  // Stimmung vor Wahlen geht wie im Testmonat mit Tempo, Presse und Beliebtheit
  if (w.bund) for (const [p, v] of Object.entries(wirklich(alsNachricht ? { ...vorher, presseHeute: false } : vorher, { bw: w.bund }, t.farbe, id).bw!) as [Partei, number][]) j.bundDelta[p] = kappe(j.bundDelta[p] + (alsNachricht ? rundeGanz(v, 1, 3) : v));
  if (alsNachricht) return pruefeKrise(z, reg);
  if (w.zusage) gibZusage(z, w.zusage, pfad);
  if (w.haelt) loeseEin(z, w.haelt);
  const rot = ROTE_ANTWORTEN[pfad];
  if (rot) ueberschreite(z, reg, rot, a.t);
  pruefeKrise(z, reg);
  if (w.schritt) SCHRITTE[w.schritt]?.(z, pfad);
}

/** Einzige Stelle, an der sich das Spieljahr ändert. */
export function tueJahr(alt: JZ, a: JahrAktion, inhalte: Inhalte): JZ {
  const reg = regVon(inhalte);
  const falsch = (warum: string): never => {
    throw new Error(`${a.a}: ${warum}`);
  };
  const morgens = () => alt.phase !== 'planen' && falsch('Das geht nur morgens, bevor der Tag beginnt');
  switch (a.a) {
    case 'platz': {
      morgens();
      if (!['regierung', 'opposition', 'keins'].includes(a.platz)) falsch('Diesen Platz gibt es nicht');
      const z = kopie(alt), j = z.jahr, bund = a.platz === 'keins' ? null : a.platz;
      if (bund === j.bund) falsch('Da sitzt du schon');
      if (j.platzSeit && Date.parse(z.tag) - Date.parse(j.platzSeit) <= 30 * 864e5) z.beliebt = grenze(z.beliebt - 10, 100);
      j.platzSeit = z.tag;
      j.bund = bund;
      j.anrufe = [];
      // Immer nur ein Amt: Wer nach Berlin geht, gibt das im Land ab
      if (bund) {
        verlasseLand(z);
        stelleLandweichen(z);
      }
      oeffneToepfe(z, reg);
      return z;
    }
    case 'amt': {
      const z = nimmAmt(alt, a);
      oeffneToepfe(z, reg);
      return z;
    }
    case 'etat':
      return dreheRegler(alt, reg, a);
    case 'blatt':
      return beschliesseBlatt(alt, reg, a);
    case 'bitcoin':
      return tauscheBitcoin(alt, reg, a);
    case 'druck': {
      const grund = druckBlattGrund(alt, reg, a.posten, a.um);
      if (grund) falsch(grund);
      const z = kopie(alt);
      z.jahr.druckTag = z.tag;
      z.akku = grenze(z.akku - DRUCK_AKKU, 100);
      druecke(z, a.posten, a.um, druckStaerke(geldRolle(z)));
      return z;
    }
    case 'verteile':
    case 'gib': {
      const grund = a.a === 'gib' ? gibGrund(alt, reg, a) : verteileGrund(alt, reg, a);
      if (grund) falsch(grund);
      const z = kopie(alt);
      if (a.a === 'gib') gib(z, reg, a);
      else verteile(z, reg, a);
      stelleLandweichen(z);
      return z;
    }
    case 'anruf': {
      if (!anrufeHeute(alt, inhalte).some((x) => x.posten === a.posten)) falsch('Hier ruft gerade niemand an');
      const z = kopie(alt), x = z.jahr.anrufe.find((y) => y.posten === a.posten)!;
      if (a.wahl === 'nachbessern') {
        if (!halbiere(z, reg, a.posten)) falsch('Weiter nachbessern geht hier nicht');
      } else if (a.wahl === 'erklaeren') {
        stimme(z, reg, x.gruppe, 3);
        z.akku = grenze(z.akku - 3, 100);
      } else if (a.wahl === 'auflegen') stimme(z, reg, x.gruppe, -3);
      else falsch('Diese Antwort gibt es nicht');
      z.jahr.anrufe = z.jahr.anrufe.filter((y) => y.posten !== a.posten);
      pruefeKrise(z, reg);
      return z;
    }
    case 'drohung': {
      morgens();
      if (!alt.jahr.drohungen.some((x) => x.posten === a.posten)) falsch('Hier droht gerade niemand');
      const z = kopie(alt);
      if (a.wahl === 'hart') bleibeHart(z, reg, a.posten);
      else if (a.wahl === 'nachgeben') halbiere(z, reg, a.posten);
      else if (a.wahl === 'bedingung') halbiere(z, reg, a.posten, 'bedingung');
      else falsch('Diese Antwort gibt es nicht');
      z.jahr.drohungen = z.jahr.drohungen.filter((x) => x.posten !== a.posten);
      pruefeKrise(z, reg);
      return z;
    }
    case 'wunsch': {
      morgens();
      if (!alt.jahr.ausschuss?.wuensche.some((w) => w.partner === a.partner && !w.antwort) || !['erfuellen', 'verschieben', 'ablehnen'].includes(a.antwort)) falsch('Diesen Wunsch gibt es gerade nicht');
      const z = kopie(alt);
      beantworte(z, reg, a.partner, a.antwort);
      pruefeKrise(z, reg);
      return z;
    }
    case 'angebot': {
      const x = angebote(alt, inhalte).find((y) => y.an === a.an);
      if (!x) return falsch('Dieses Angebot geht heute nicht');
      const z = kopie(alt), j = z.jahr;
      j.angebotTag = z.tag;
      if (j.bund === 'regierung') erfuelle(z, reg, x.an, x.nr, x.text);
      else {
        // In der Opposition kostet ein Versprechen kein Geld, aber Kraft
        (j.erfuellt[x.an] ??= []).push(x.nr);
        z.akku = grenze(z.akku - 5, 100);
      }
      bewege(z, x.an, 10);
      pruefeKrise(z, reg);
      return z;
    }
    case 'hinter': {
      morgens();
      const z = kopie(alt), grund = sprich(z, inhalte, reg, a.id, a.wahl);
      if (grund) falsch(grund);
      return z;
    }
    case 'treffen': {
      const grund = reg.partner.some((p) => p.id === a.an) ? treffenGrund(alt, a.an) : 'Diese Partei gibt es nicht';
      if (grund) falsch(grund);
      const z = kopie(alt);
      triff(z, a.an);
      pruefeKrise(z, reg);
      return z;
    }
    case 'mehrheit': {
      const w = wege(alt, reg).find((x) => x.id === a.mit);
      if (!w) return falsch('Diese Mehrheit gibt es heute nicht');
      if (w.grund) falsch(w.grund);
      const z = kopie(alt);
      schmiede(z, reg, w);
      pruefeKrise(z, reg);
      oeffneToepfe(z, reg);
      return z;
    }
    case 'ausgleich': {
      // Auch abends, denn die Länderkammer kann noch in derselben Nacht entscheiden
      if (!['planen', 'abend'].includes(alt.phase) || alt.jahr.bund !== 'regierung') falsch('Das geht nur morgens oder abends im Regierungsteam');
      const da = brauchtAusgleich(alt).find((v) => v.id === a.posten);
      if (!da) falsch('Hier gibt es nichts auszugleichen');
      const z = kopie(alt), v = z.jahr.vorhaben.find((x) => x.id === a.posten && zaehlt(x))!;
      v.ausgeglichen = true;
      v.bund2012 -= ausgleichKostet(v);
      return z;
    }
    case 'weiter':
      if (alt.jahr.zwischenbild) {
        // Nach dem Wahlabend in Stuttgart geht es in den April
        return weiterBis(alt, inhalte, (z, ziel) => {
          z.liegen = [];
          for (const t of ablaufend(z, ziel, inhalte)) bleibtLiegen(z, t, 4);
          inDenApril(z, inhalte, ziel);
        });
      }
      break;
    case 'schlafen': {
      if (alt.phase !== 'abend') falsch('Der Tag ist noch nicht vorbei');
      if (a.handyAus && alt.amHandy) falsch('Das Handy war heute Abend schon an');
      return weiterBis(alt, inhalte, (z, ziel) => {
        const von = z.tag;
        neu(z);
        if (von < WAHL_BW && ziel > WAHL_BW) {
          naechsterTag(z, inhalte, a.handyAus, WAHL_BW);
          z.jahr.zwischenbild = true;
          for (const l of z.liegen) {
            const w = thema(inhalte, l.thema).liegen.w.jahr;
            if (w) wendeJahr(z, reg, w, { pfad: 'liegen.' + l.thema, name: l.t });
          }
          geschehen(z, inhalte, von, WAHL_BW);
          return;
        }
        naechsterTag(z, inhalte, a.handyAus, ziel);
        morgen(z, inhalte, von);
      });
    }
  }
  if (a.a === 'beginne') {
    if (alt.jahr.drohungen.length || alt.jahr.ausschuss) {
      // Was morgens liegen blieb, ist auch eine Antwort: hart bleiben und verschieben
      const z = kopie(alt);
      for (const d of z.jahr.drohungen) bleibeHart(z, reg, d.posten);
      z.jahr.drohungen = [];
      for (const w of z.jahr.ausschuss?.wuensche ?? []) if (!w.antwort) beantworte(z, reg, w.partner, 'verschieben');
      pruefeKrise(z, reg);
      alt = z;
    }
    const z = tue(alt, a, inhalte) as JZ;
    z.jahr.letzte = null;
    return z;
  }
  if (a.a === 'antwort' && alt.phase === 'termin' && alt.runde) {
    const id = alt.plan[alt.stelle]!, w = sichtbar(alt, alt.runde).find((x) => x.id === a.wahl);
    if (w && gesperrtJahr(alt, w, inhalte)) falsch('Diese Antwort ist gesperrt');
    const z = tue(alt, a, inhalte) as JZ;
    antworte(z, inhalte, alt, w!, id, false);
    return z;
  }
  if (a.a === 'nachholen') {
    const t = inhalte.themen.find((x) => x.id === a.id), w = t && sichtbar(alt, t).find((x) => x.id === a.wahl);
    if (w && gesperrtAlsNachrichtJahr(alt, w, inhalte)) falsch('Diese Antwort geht nicht als Nachricht');
    const z = tue(alt, a, inhalte) as JZ;
    antworte(z, inhalte, alt, w!, a.id, true);
    return z;
  }
  const z = tue(alt, a, inhalte) as JZ;
  if (a.a === 'rolle') oeffneToepfe(z, reg);
  return z;
}
/** Warum du von außen gerade keinen Druck auf diesen Posten machen kannst, sonst null. */
export function druckBlattGrund(z: JZ, reg: JahrRegister, id: string, um: number): string | null {
  if (z.jahr.bund === 'regierung') return 'Du regierst doch selbst. Beschließ es einfach';
  if (!['planen', 'abend'].includes(z.phase) || istStill(z.tag)) return 'Das geht morgens oder abends, nicht zwischen zwei Terminen';
  if (z.jahr.druckTag === z.tag) return 'Heute warst du schon laut, morgen wieder';
  if (z.akku < DRUCK_AKKU) return `Dafür fehlt dir die Kraft: ${DRUCK_AKKU} Akku nötig`;
  return druckGrund(z, reg, id, um);
}
export const spieleJahr = (p: JahrProtokoll, inhalte: Inhalte): JZ => p.aktionen.reduce((z, a) => tueJahr(z, a, inhalte), anfangJahr(p, inhalte));

/** Liest einen fremden Spielstand des Jahres. Er zählt nur, wenn er sich von Anfang bis Ende nachspielen lässt. */
export function pruefeJahrStand(text: string, inhalte: Inhalte): JahrProtokoll {
  if (text.length > 1_000_000) throw new Error('Die Datei ist zu groß für einen Spielstand.');
  let p: JahrProtokoll;
  try {
    p = JSON.parse(text) as JahrProtokoll;
  } catch {
    throw new Error('Das ist kein Spielstand.');
  }
  if (!p || !Array.isArray(p.aktionen) || !Object.hasOwn(TAGE, p.tempo) || !JAHR_ROLLEN.includes(p.rolle)) throw new Error('Das ist kein Spielstand.');
  if (p.start !== undefined && p.start !== 'bw' && p.start !== 'st') throw new Error('Das ist kein Spielstand.');
  if (p.fassung !== inhalte.fassung) throw new Error('Dieser Spielstand ist aus einer anderen Fassung.');
  try {
    spieleJahr(p, inhalte);
  } catch {
    throw new Error(p.fragen === inhalte.fragenVersion ? 'Der Spielstand ist beschädigt.' : 'Die Fragen haben sich seitdem zu stark geändert.');
  }
  return p;
}

// ---------- Schluss ----------
export function ausgang(z: JZ): AusgangId {
  const j = z.jahr, k = j.weichen.koalition2011;
  if (j.wahl) return 'neuwahl';
  if (j.wahltag) return 'wahlkampf';
  if (j.weichen.haushalt2012 === 'vorlaeufig') return 'vorlaeufig';
  if (k === 'schwarz_rot' || k === 'schwarz_gruen') return k;
  if (k === 'rot_gruen_gelb') return 'rot_gruen_gelb';
  if (k !== 'schwarz_gelb') return 'minderheit';
  return j.bund === 'opposition' ? 'opposition' : 'schwarz_gelb';
}
const TITEL: Record<AusgangId, string> = {
  schwarz_gelb: 'Dein 2012 neben dem echten', schwarz_rot: 'Wer hat was bekommen?', schwarz_gruen: 'Ein Bündnis, das es nicht gab', minderheit: 'Gerettete und geplatzte Gesetze', rot_gruen_gelb: 'Was hast du anders gemacht als die anderen?',
  neuwahl: 'Wahlabend', wahlkampf: 'Ausblick auf den Wahltag 2012', vorlaeufig: 'Wer bekommt ab Januar Geld?', opposition: 'Was hat die Regierung von dir übernommen?',
};
/** Alles für das letzte Bild. Jede Liste ist immer da, der Ausgang sagt, welche vorn steht. */
export function schlussbild(z: JZ, inhalte: Inhalte) {
  const reg = regVon(inhalte), j = z.jahr, id = ausgang(z), b = blatt(z, reg), gilt = (v: Vorhaben) => v.stand === 'beschlossen';
  const ausblick: Bundeswahl | null = id === 'wahlkampf' ? { ...neuwahl(reg, j.bundDelta, tagPlus(TAG.silvester, 1), j.ausloeser), tag: j.wahltag! } : null;
  return {
    ausgang: id, titel: TITEL[id], blatt: b, echt: { schulden2011: reg.haushalt.jahr2011.ist.schulden, schulden2012: reg.haushalt.jahr2012.schulden, ausgaben2012: reg.haushalt.jahr2012.ausgaben },
    /** Ohne beschlossenen Haushalt gilt Zugesagtes weiter, Neues startet nicht */
    laeuftWeiter: id === 'vorlaeufig' ? j.vorhaben.filter((v) => zaehlt(v) && v.art !== 'geld' && v.hebel !== 'neu' && v.hebel !== 'ausbauen') : [], startetNicht: id === 'vorlaeufig' ? j.vorhaben.filter((v) => zaehlt(v) && (v.hebel === 'neu' || v.hebel === 'ausbauen')) : [],
    beschlossen: j.vorhaben.filter(gilt), geplatzt: j.vorhaben.filter((v) => v.stand === 'gestrichen' || v.stand === 'gekippt'),
    /** Ohne Haushalt nie beschlossen, oder erst nach dem Haushalt 2012 entschieden */
    offen: j.vorhaben.filter((v) => v.stand === 'vorhaben' || v.stand === 'entwurf' || v.stand === 'spaeter'), uebernommen: j.vorhaben.filter((v) => v.von === 'regierung' && v.pfad.startsWith('druck.')),
    gesetze: j.abstimmungen, zusagen: j.zusagen, klagen: [...j.klagen], bremse: j.weichen.haushalt2012 === 'bremse',
    partner: reg.partner.map((p) => ({ id: p.id, regiert: j.regiert.includes(p.id), stand: standVon(z, reg, p.id), wuensche: (j.erfuellt[p.id] ?? []).map((n) => p.will[n]!) })),
    gruppen: reg.gruppen.map((g) => ({ id: g.id, name: g.name, wert: j.gruppen[g.id] ?? 0 })).filter((g) => g.wert), laender: roteLaender(j), umfrage: umfrageHeute(z, inhalte), wahl: j.wahl, ausblick, laenderbilder: (['st', 'bw'] as LandId[]).map((l) => landbild(z, inhalte, l)), geld: geldbild(z, reg), weichen: { ...j.weichen }, chronik: j.chronik,
  };
}
export type Schlussbild = ReturnType<typeof schlussbild>;
