import { AUSSCHUSS, EINFLUSS, GEFALLEN_AB, HILFT_AB, KRACH, LAND_ROT, PROTEST, RUECKZUG, TAG, VERGESSEN, WUENSCHE, WUNSCH_WERT, ZUSAGE } from './jahr-daten';
import { aktiv, minus, plus, posten, rund, STECKT, stationTag, stecktSchon, steuer, wertSteuer, wertSubvention, zaehlt } from './jahr-geld';
import type { HebelId, Jahr, JahrRegister, JahrWirkung, Koalition, Meldung, PartnerId, Vorhaben, Zahlen } from './jahr-typen';
import { partnerIn, sitzeVon, tagPlus } from './jahr-wahl';
import { grenze, KRAFT, LEVEL, rundeGanz } from './spiel';
import type { LevelId, Partei, Zustand } from './typen';

/** Zustand mitten im Spieljahr. Alles hier ändert z, aufgerufen wird es nur aus tueJahr(). */
export type JZ = Zustand & { jahr: Jahr };
export const partnerName = (reg: JahrRegister, p: PartnerId) => reg.partner.find((x) => x.id === p)!.name;
const zuNull = (v: number, um: number) => Math.sign(v) * Math.max(0, Math.abs(v) - um) || 0;
const kappe = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function melde(z: JZ, m: Omit<Meldung, 'tag'>, tag = z.tag) {
  const x = { ...m, tag };
  z.jahr.meldungen.push(x);
  z.jahr.chronik.push(x);
}

// ---------- Partner ----------
/** Basis ist die Wetterlage aus dem Register, nach einem Regierungswechsel ein fester Neubeginn. */
export const basisVon = (z: Pick<JZ, 'jahr' | 'tag'>, reg: JahrRegister, p: PartnerId) => z.jahr.basis[p] ?? reg.partner.find((x) => x.id === p)!.basis.filter((b) => b.ab <= z.tag).at(-1)!.wert;
/** Rückhalt, bei Parteien außerhalb der Regierung das Verhältnis zu dir. */
export const standVon = (z: Pick<JZ, 'jahr' | 'tag'>, reg: JahrRegister, p: PartnerId) => kappe(basisVon(z, reg, p) + z.jahr.einfluss[p], 0, 100);
export function bewege(z: JZ, p: PartnerId, v: number) {
  z.jahr.einfluss[p] = kappe(z.jahr.einfluss[p] + v, EINFLUSS.min, z.jahr.regiert.includes(p) ? EINFLUSS.max : EINFLUSS.aussen);
}
const erfuellteWuensche = (j: Jahr, p: PartnerId) => (j.erfuellt[p]?.length ?? 0) + (j.gefallen[p]?.length ?? 0);
export const verprellt = (z: JZ, p: PartnerId) => (z.jahr.gesperrtBis[p] ?? '') >= z.tag;
/** Parteien außerhalb der Regierung, die einem Gesetz zur Mehrheit verhelfen: gutes Verhältnis und ein erfüllter Wunsch. */
export const helfer = (z: JZ, reg: JahrRegister) => reg.partner.map((p) => p.id).filter((p) => !z.jahr.regiert.includes(p) && p !== 'schwarz_sued' && standVon(z, reg, p) >= HILFT_AB && erfuellteWuensche(z.jahr, p) > (z.jahr.verbraucht[p] ?? 0) && !verprellt(z, p));
/** Ein Gesetz kommt nur mit fremden Stimmen: Jede Partei, die hilft, hat damit einen Wunsch eingelöst. */
export function bezahle(z: JZ, partei: PartnerId[]) {
  for (const p of partei) z.jahr.verbraucht[p] = (z.jahr.verbraucht[p] ?? 0) + 1;
}
/** {schwarz} und {gruen} hatten in diesem Bundestag zusammen keine Mehrheit. Sie können regieren, brauchen aber bei jeder Abstimmung andere */
export const hatMehrheit = (j: Jahr) => istKoalition(j) && (j.weichen.koalition2011 !== 'schwarz_gruen' || !!j.wahl);
const istKoalition = (j: Jahr) => !['minderheit', 'geschaeftsfuehrend'].includes(j.weichen.koalition2011!);
export { erfuellteWuensche };

/** Zusätzliche Neinstimmen aus den eigenen Reihen, nie unter 0. Auf dem echten Kurs 0. */
export function neinStimmen(z: JZ, reg: JahrRegister) {
  const j = z.jahr, aus = j.regiert.reduce((s, p) => s + reg.partner.find((x) => x.id === p)!.groesse * Math.floor(Math.max(0, -j.einfluss[p]) / 5), 0);
  return Math.max(0, aus + j.abweichler + roteLaender(j).length);
}
export const roteLaender = (j: Jahr) => Object.keys(j.laender).filter((l) => j.laender[l]! >= LAND_ROT);

// ---------- Gruppen, Länder, Level ----------
const TEMPO = (z: Zustand, v: number) => rundeGanz(v, KRAFT[z.tempo], 10);
/** Ein Bündel Levelpunkte im gewählten Tempo */
export const imTempo = (z: Zustand, l: Partial<Record<LevelId, number>>) => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, TEMPO(z, v)])) as Partial<Record<LevelId, number>>;
/** Schreibt fertig gerechnete Zehntelpunkte gut */
export function stelleLevel(z: Zustand, l: Partial<Record<LevelId, number>>) {
  for (const k of LEVEL) if (l[k]) z.level[k] = grenze(z.level[k] + l[k]!, 1000);
}
/** Level gehen mit dem Tempo wie im Testmonat, Geld, Rückhalt, Gruppen und Länder nie. */
export function hebe(z: JZ, l: Partial<Record<LevelId, number>>, mal = 1) {
  for (const k of LEVEL) if (l[k]) z.level[k] = grenze(z.level[k] + mal * TEMPO(z, l[k]!), 1000);
}
export function stimme(z: JZ, reg: JahrRegister, id: string, v: number, jetzt = false) {
  const g = reg.gruppen.find((x) => x.id === id), j = z.jahr;
  if (!g || !v) return;
  if (g.merkt === 'spaeter' && !jetzt) {
    const m = Number(z.tag.slice(5, 7)) + 1;
    j.spaeter.push({ gruppe: id, wert: v, ab: m > 12 ? TAG.silvester : `2011-${String(m).padStart(2, '0')}-01` });
    return;
  }
  j.gruppen[id] = kappe((j.gruppen[id] ?? 0) + (g.merkt === 'selten' ? rund(v / 5) || Math.sign(v) : v), -100, 100);
  // Je Zehnerstufe Ärger verlieren die Regierungsparteien einmal Stimmen
  const stufe = Math.floor(Math.max(0, -j.gruppen[id]!) / 10), neu = stufe - (j.stufen[id] ?? 0);
  if (neu > 0) {
    j.stufen[id] = stufe;
    for (const [p, w] of Object.entries(g.stimmen) as [Partei, number][]) if (j.regiert.includes(p as PartnerId)) j.bundDelta[p] -= w * neu;
  }
}
export function aergere(z: JZ, land: string, v: number) {
  z.jahr.laender[land] = kappe((z.jahr.laender[land] ?? 0) + v, 0, 100);
}

// ---------- Vorhaben ----------
const leer = (): Pick<Vorhaben, 'level' | 'partner' | 'gruppen' | 'aerger'> => ({ level: {}, partner: {}, gruppen: {}, aerger: {} });
/** Kappt je Antwort: höchstens `max` je Schlüssel, über alle Posten der Antwort zusammen. */
const kappeAntwort = <K extends string>(schon: Partial<Record<K, number>>, w: Partial<Record<K, number>>, max: number) => {
  const aus: Partial<Record<K, number>> = {};
  for (const [k, v] of Object.entries(w) as [K, number][]) {
    const vorher = schon[k] ?? 0, danach = kappe(vorher + v, -max, max);
    schon[k] = danach;
    if (danach !== vorher) aus[k] = danach - vorher;
  }
  return aus;
};
/** Etwas zurücknehmen versöhnt nur halb, sonst wäre jeder Streit mit einem Klick vergessen. Wer noch mehr bekommt, freut sich ganz. */
export const versoehnt = (neu: number, alt: number, warSchon: boolean) => {
  const d = neu - alt;
  return warSchon && d > 0 && alt < 0 ? Math.floor(Math.min(d, -alt) / 2) + Math.max(0, neu) : d;
};
interface Kontext { pfad: string; name: string; von: 'du' | 'regierung'; buendel: boolean; /** Vom Blatt aus kostet es die Partner immer alles, auch vor den Eckwerten */ voll?: boolean; /** Regler haben ihre eigene Skala und werden nicht gekappt */ regler?: boolean; /** für diese Partei zählt die Rechnung schon woanders */ ohne?: PartnerId; schon: { level: Partial<Record<LevelId, number>>; partner: Partial<Record<PartnerId, number>>; gruppen: Zahlen; laender: Zahlen } }

function setze(z: JZ, reg: JahrRegister, neu: Omit<Vorhaben, 'seit' | 'pfad' | 'von' | 'stand' | 'ausgeglichen' | 'name'>, k: Kontext): Vorhaben | null {
  const j = z.jahr, war = aktiv(j, neu.id);
  if (stecktSchon(j, neu.id)) return null;
  // Im Paket gilt der stärkere Schnitt: Wer schon halbiert hat, für den ändert der Rasenmäher nichts
  if (war && k.buendel && war.voll >= neu.voll) return null;
  const drin = neu.art === 'steuer' && (neu.stufe ?? 0) >= 1 ? (STECKT[neu.id] ?? []).flatMap((id) => aktiv(j, id) ?? []) : [];
  const alte = [...(war ? [war] : []), ...drin], alt = alte.reduce((s, v) => ({ level: plus(s.level, v.level), partner: plus(s.partner, v.partner), gruppen: plus(s.gruppen, v.gruppen) as Zahlen, aerger: plus(s.aerger, v.aerger) as Zahlen }), leer());
  // Bis zu den Eckwerten vorgemerkt: Partner ärgert es nur halb
  if (z.tag <= TAG.eckwerte && !k.voll) for (const p of j.regiert) if ((neu.partner[p] ?? 0) < 0) neu.partner[p] = -Math.max(1, rund(-neu.partner[p]! / 2));
  if (k.ohne) delete neu.partner[k.ohne];
  if (!k.regler) neu.level = kappeAntwort(k.schon.level, neu.level, 10);
  neu.partner = kappeAntwort(k.schon.partner, neu.partner, 20);
  neu.gruppen = kappeAntwort(k.schon.gruppen, neu.gruppen, 20) as Zahlen;
  neu.aerger = kappeAntwort(k.schon.laender, neu.aerger, 20) as Zahlen;
  const zuSpaet = z.tag > stationTag(reg, z.tempo, reg.haushalt.stationen.find((s) => s.id === (neu.art === 'geld' ? 'schluss' : 'bereinigung'))!);
  const v: Vorhaben = { ...neu, name: k.name, seit: z.tag, pfad: k.pfad, von: k.von, stand: zuSpaet ? 'spaeter' : 'vorhaben', ausgeglichen: false };
  if (zuSpaet) v.bund2012 = 0;
  // Gerechnet je Stand, nicht je Bewegung: Hin und zurück führt genau zum Anfang
  stelleLevel(z, minus(imTempo(z, v.level), alte.reduce((s, x) => plus(s, imTempo(z, x.level)), {})));
  for (const [p, d] of Object.entries(minus(v.partner, alt.partner)) as [PartnerId, number][]) if (d) bewege(z, p, versoehnt(v.partner[p] ?? 0, alt.partner[p] ?? 0, !!alte.length));
  for (const [g, d] of Object.entries(minus(v.gruppen, alt.gruppen)) as [string, number][]) if (d) stimme(z, reg, g, versoehnt(v.gruppen[g] ?? 0, alt.gruppen[g] ?? 0, !!alte.length));
  for (const [l, d] of Object.entries(minus(v.aerger, alt.aerger)) as [string, number][]) aergere(z, l, d);
  // Wer zahlt, merkt es selten: je volle Milliarde ein Punkt
  const mrd = Math.trunc((v.bund2012 - alte.reduce((s, x) => s + (zaehlt(x) ? x.bund2012 : 0), 0)) / 1000);
  if (mrd) stimme(z, reg, 'steuerzahler', mrd * 5);
  if (war) j.vorhaben = j.vorhaben.filter((x) => x !== war);
  for (const d of drin) d.stand = 'erledigt';
  j.vorhaben.push(v);
  for (const p of v.rot) ueberschreite(z, reg, p, v.name);
  if (k.von === 'du' && v.art !== 'geld') {
    const g = Object.keys(v.gruppen).filter((x) => v.gruppen[x]! < (alt.gruppen[x] ?? 0) && v.gruppen[x]! < 0 && reg.gruppen.find((y) => y.id === x)?.merkt !== 'selten').sort((a, b) => v.gruppen[a]! - v.gruppen[b]!)[0];
    j.anrufe = j.anrufe.filter((x) => x.posten !== v.id);
    if (g) j.anrufe.push({ posten: v.id, gruppe: g, ab: z.tagNr + 1 });
  }
  return v;
}

/** Wendet an, was eine Antwort im Spieljahr auslöst. Gibt zurück, was sie wirklich verschoben hat. */
export function wendeJahr(z: JZ, reg: JahrRegister, w: JahrWirkung, k: { pfad: string; name: string; von?: 'du' | 'regierung'; ohne?: PartnerId; /** Nachrichten wirken zu einem Drittel */ drittel?: boolean; voll?: boolean }) {
  const j = z.jahr, teil = (v: number) => (k.drittel ? rundeGanz(v, 1, 3) : v), schon: Kontext['schon'] = { level: {}, partner: {}, gruppen: {}, laender: {} };
  const buendel = (w.subvention?.length ?? 0) + (w.steuer?.length ?? 0) > 1, kon: Kontext = { pfad: k.pfad, name: '', von: k.von ?? 'du', buendel, ...(k.ohne && { ohne: k.ohne }), ...(k.voll && { voll: true }), schon };
  const neue: Vorhaben[] = [], merke = (v: Vorhaben | null) => v && neue.push(v);
  const vorher = { partner: { ...j.einfluss }, gruppen: { ...j.gruppen }, laender: { ...j.laender }, druck: { ...j.druck }, geld: j.vorhaben.reduce((s, v) => s + (zaehlt(v) ? v.bund2012 : 0), 0) };
  for (const s of w.subvention ?? []) merke(s.hebel === 'behalten' ? null : setze(z, reg, { id: s.id, art: 'subvention', hebel: s.hebel, um: s.um ?? 100, ...wertSubvention(reg, s) }, { ...kon, name: posten(reg, s.id)!.name }));
  for (const s of w.steuer ?? []) merke(setze(z, reg, { id: s.id, art: 'steuer', stufe: s.stufe, ...wertSteuer(reg, s, z.tag) }, { ...kon, name: steuer(reg, s.id)!.name }));
  const h = w.haushalt;
  if (h) merke(setze(z, reg, { id: 'geld:' + k.pfad, art: 'geld', bund2012: h[2012] ?? 0, geld2011: h[2011] ?? 0, voll: h[2013] ?? h[2012] ?? 0, laender: 0, rot: [], ...leer() }, { ...kon, name: k.name }));
  // Ersetzt dieselbe Antwort den Ländern mindestens die Hälfte ihres Ausfalls von 2012, ist das der Ausgleich
  const verlust = neue.reduce((s, v) => s + Math.min(0, v.laender), 0);
  if (verlust && -(h?.[2012] ?? 0) >= rund(-verlust * 0.5 * 0.67)) for (const v of neue) v.ausgeglichen = true;
  for (const [p, v] of Object.entries(kappeAntwort(schon.partner, w.partner ?? {}, 20)) as [PartnerId, number][]) if (p !== k.ohne) bewege(z, p, teil(v));
  for (const [g, v] of Object.entries(kappeAntwort(schon.gruppen, w.gruppen ?? {}, 20)) as [string, number][]) stimme(z, reg, g, teil(v));
  for (const [l, v] of Object.entries(kappeAntwort(schon.laender, w.laender ?? {}, 20)) as [string, number][]) aergere(z, l, teil(v));
  for (const [d, v] of Object.entries(w.druck ?? {})) j.druck[d] = (j.druck[d] ?? 0) + teil(v);
  j.abweichler += teil(w.abweichler ?? 0);
  // Wer einer Partei außerhalb der Regierung etwas gönnt, hat einen Wunsch erfüllt. Einmal je Frage
  if (!k.drittel && kon.von === 'du' && !k.ohne) {
    const frage = k.pfad.split('.')[0]!;
    for (const [p, v] of Object.entries(schon.partner) as [PartnerId, number][]) if (!j.regiert.includes(p) && v >= GEFALLEN_AB && !(j.gefallen[p] ??= []).includes(frage)) j.gefallen[p]!.push(frage);
  }
  const dort = <K extends string>(neu: Record<string, number>, alt: Record<string, number>) => minus(neu, alt) as Partial<Record<K, number>>;
  return { pfad: k.pfad, vorhaben: neue.map((v) => v.id), partner: dort<PartnerId>(j.einfluss, vorher.partner), gruppen: dort(j.gruppen, vorher.gruppen) as Zahlen, laender: dort(j.laender, vorher.laender) as Zahlen, druck: dort(j.druck, vorher.druck) as Zahlen, geld2012: j.vorhaben.reduce((s, v) => s + (zaehlt(v) ? v.bund2012 : 0), 0) - vorher.geld };
}

/** Ein Regler im Bundeshaushalt. Er steht als Vorhaben auf dem Blatt, also dürfen Partner ihn streichen wie alles andere. */
export function setzeEtat(z: JZ, reg: JahrRegister, x: { id: string; name: string; um: number; geld: number; /** Geld je Jahr danach */ voll: number; level: Vorhaben['level']; partner: Vorhaben['partner']; gruppen: Zahlen }) {
  const { level, partner, gruppen } = x, v = setze(z, reg, { id: 'geld:etat.' + x.id, art: 'geld', um: x.um, bund2012: x.geld, voll: x.voll, laender: 0, geld2011: 0, rot: [], aerger: {}, level, partner, gruppen }, { pfad: 'etat.' + x.id, name: x.name, von: 'du', buendel: false, voll: true, regler: true, schon: { level: {}, partner: {}, gruppen: {}, laender: {} } });
  if (!x.um) z.jahr.vorhaben = z.jahr.vorhaben.filter((y) => y !== v);
}
/** Du ziehst selbst zurück, was noch nicht beschlossen ist: Level ganz, Ärger nur halb, Freude ganz weg. */
export function nimmZurueck(z: JZ, reg: JahrRegister, id: string) {
  const v = aktiv(z.jahr, id)!, halb = (n: number) => (n < 0 ? Math.floor(-n / 2) : -n);
  stelleLevel(z, imTempo(z, minus({}, v.level)));
  for (const [p, n] of Object.entries(v.partner) as [PartnerId, number][]) bewege(z, p, halb(n));
  for (const [g, n] of Object.entries(v.gruppen)) stimme(z, reg, g, halb(n));
  for (const [l, n] of Object.entries(v.aerger)) aergere(z, l, -Math.floor(n / 2));
  const mrd = zaehlt(v) ? Math.trunc(v.bund2012 / 1000) : 0;
  if (mrd) stimme(z, reg, 'steuerzahler', -mrd * 5);
  z.jahr.vorhaben = z.jahr.vorhaben.filter((x) => x !== v);
  z.jahr.anrufe = z.jahr.anrufe.filter((a) => a.posten !== id);
  z.jahr.drohungen = z.jahr.drohungen.filter((a) => a.posten !== id);
  for (const p of v.rot) entspanne(z, p);
}

/** Gestrichen: Das Level kommt ganz zurück, Gruppen und Länder nur halb. Freude (plus) geht genauso zur Hälfte wieder weg. */
export function streiche(z: JZ, reg: JahrRegister, v: Vorhaben, durch: PartnerId | 'laender', tag = z.tag) {
  v.stand = 'gestrichen';
  v.durch = durch;
  hebe(z, v.level, -1);
  // Wer streichen durfte, ist halb versöhnt
  if (durch !== 'laender' && (v.partner[durch] ?? 0) < 0) bewege(z, durch, Math.trunc(-v.partner[durch]! / 2));
  for (const [g, w] of Object.entries(v.gruppen)) stimme(z, reg, g, Math.trunc(-w / 2));
  for (const [l, w] of Object.entries(v.aerger)) aergere(z, l, Math.trunc(-w / 2));
  z.jahr.anrufe = z.jahr.anrufe.filter((a) => a.posten !== v.id);
  z.jahr.drohungen = z.jahr.drohungen.filter((a) => a.posten !== v.id);
  for (const p of v.rot) entspanne(z, p);
  melde(z, { art: 'gestrichen', posten: v.id, ...(durch !== 'laender' && { partner: durch }), text: durch === 'laender' ? `Die Länderkammer sagt Nein: ${v.name}` : `Auf Druck von ${partnerName(reg, durch)} aus dem Entwurf gestrichen: ${v.name}` }, tag);
}
/** Nimmt die rote Linie weg, wenn kein anderes Vorhaben sie noch überschreitet. */
const entspanne = (z: JZ, p: PartnerId) => {
  const k = z.jahr.krach[p];
  if (k && !z.jahr.vorhaben.some((v) => zaehlt(v) && v.rot.includes(p))) k.rot = false;
};

/** Hebel halbieren: der Kompromiss nach einem Anruf oder einer Drohung. */
export function halbiere(z: JZ, reg: JahrRegister, id: string, hebel?: HebelId) {
  const v = aktiv(z.jahr, id);
  if (!v || v.art !== 'subvention') return false;
  const kann = posten(reg, id)!.spiel.hebel, ziel: { hebel: HebelId; um: number } = hebel ? { hebel, um: 100 } : v.hebel === 'kuerzen' && v.um! > 25 ? { hebel: 'kuerzen', um: v.um! / 2 } : { hebel: 'bedingung', um: 100 };
  if (!kann.includes(ziel.hebel) || v.hebel === ziel.hebel && v.um === ziel.um) return false;
  wendeJahr(z, reg, { subvention: [{ id, ...ziel }] }, { pfad: v.pfad, name: v.name, von: v.von });
  z.jahr.anrufe = z.jahr.anrufe.filter((a) => a.posten !== id);
  for (const p of v.rot) entspanne(z, p);
  return true;
}

// ---------- Vom Krach zum Bruch ----------
/** Rote Linie: bei Partnern sofort Krach, bei allen anderen zwei Monate keine Hilfe. */
export function ueberschreite(z: JZ, reg: JahrRegister, p: PartnerId, was: string) {
  const j = z.jahr;
  if (!j.regiert.includes(p)) {
    j.gesperrtBis[p] = tagPlus(z.tag, 61);
    return;
  }
  const k = j.krach[p];
  if (k) k.rot = true;
  else {
    j.krach[p] = { seit: z.tagNr, rot: true, ausschuss: false };
    melde(z, { art: 'krach', partner: p, text: `Rote Linie von ${partnerName(reg, p)}: ${was}` });
  }
}
/** Solange neu gewählt wird oder keine Koalition da ist, gibt es keinen Koalitionskrach mehr. */
const ruht = (j: Jahr) => !!j.wahltag || !istKoalition(j);

export function pruefeKrise(z: JZ, reg: JahrRegister, nacht = false) {
  const j = z.jahr;
  if (z.phase !== 'ende' && !j.wahltag) {
    // Fällt die größte Partei selbst, geht es sofort um das Vertrauen
    if (j.regiert[0] === 'schwarz' && standVon(z, reg, 'schwarz') < RUECKZUG && !j.vertrauen && j.weichen.vertrauen2011 === 'nicht_gestellt') {
      j.ausloeser ??= 'schwarz';
      stelleVertrauen(z, false);
    }
  }
  if (ruht(j)) {
    j.krach = {};
    j.ausschuss = null;
    j.ausschussBestellt = false;
    j.weichen.krise2011 = 'ruhe';
    return;
  }
  for (const p of [...j.regiert]) {
    const s = standVon(z, reg, p), k = j.krach[p];
    if (p !== j.regiert[0] && (s < RUECKZUG || (k?.rot && s < AUSSCHUSS))) return rueckzug(z, reg, p);
    if (s < KRACH && !k) {
      j.krach[p] = { seit: z.tagNr, rot: false, ausschuss: false };
      melde(z, { art: 'krach', partner: p, text: `Krach mit ${partnerName(reg, p)}: Von dort kommt kein Ja mehr zu Neuem` });
    }
    if (k && !k.rot && s >= KRACH) delete j.krach[p];
  }
  if (nacht && !j.ausschuss) {
    const reif = Object.entries(j.krach).filter(([p, k]) => !k.ausschuss && (z.tagNr - k.seit >= 2 || standVon(z, reg, p as PartnerId) < AUSSCHUSS));
    if (reif.length || j.ausschussBestellt) beruf(z, reg);
  }
  j.weichen.krise2011 = !Object.keys(j.krach).length && !j.ausschuss ? 'ruhe' : j.ausschuss || Object.values(j.krach).some((k) => k.ausschuss) ? 'ausschuss' : 'krach';
}

/** Der nächste Wunsch, den eine Partei noch hat. Was schon beschlossen ist, wünscht niemand mehr. */
export const naechsterWunsch = (z: JZ, reg: JahrRegister, p: PartnerId): number | null => {
  const nr = offeneWuensche(z, p)[0];
  return nr === undefined || !reg.partner.find((x) => x.id === p)!.will[nr] ? null : nr;
};
export function offeneWuensche(z: JZ, p: PartnerId): number[] {
  const da = z.jahr.erfuellt[p] ?? [];
  return WUENSCHE[p].flatMap((w, i) => (!da.includes(i) && !(w.steuer ?? []).some((s) => aktiv(z.jahr, s.id)?.stufe === s.stufe) && !(w.subvention ?? []).some((s) => aktiv(z.jahr, s.id)?.hebel === s.hebel || stecktSchon(z.jahr, s.id)) ? [i] : []));
}
function beruf(z: JZ, reg: JahrRegister) {
  const j = z.jahr;
  j.ausschussBestellt = false;
  for (const k of Object.values(j.krach)) k.ausschuss = true;
  const wuensche = j.regiert.flatMap((p) => {
    const nr = naechsterWunsch(z, reg, p);
    return nr === null ? [] : [{ partner: p, nr, text: reg.partner.find((x) => x.id === p)!.will[nr]!, antwort: null }];
  });
  if (!wuensche.length) return;
  j.ausschuss = { tag: z.tag, wuensche };
  melde(z, { art: 'ausschuss', text: 'Koalitionsausschuss: Jeder Partner hat einen Wunsch' });
  // Ohne dich einigt sich die Runde: Wer Krach macht, bekommt etwas, die anderen warten
  if (j.bund !== 'regierung') for (const w of wuensche) beantworte(z, reg, w.partner, j.krach[w.partner] ? 'erfuellen' : 'verschieben');
}
export function beantworte(z: JZ, reg: JahrRegister, p: PartnerId, a: 'erfuellen' | 'verschieben' | 'ablehnen') {
  const j = z.jahr, w = j.ausschuss!.wuensche.find((x) => x.partner === p && !x.antwort)!;
  w.antwort = a;
  if (a === 'erfuellen') {
    erfuelle(z, reg, p, w.nr, w.text);
    if (j.krach[p]) j.krach[p]!.rot = false;
  }
  bewege(z, p, WUNSCH_WERT[a]);
  // Erst die rote Linie, dann auch noch ein Nein: Damit ist der Partner weg
  if (a === 'ablehnen' && j.krach[p]?.rot && p !== j.regiert[0]) return rueckzug(z, reg, p);
  if (j.ausschuss?.wuensche.every((x) => x.antwort)) j.ausschuss = null;
}
/** Setzt einen Wunsch um. Er kostet Geld oder Ärger bei anderen, die Freude der Partei selbst steht fest. */
export function erfuelle(z: JZ, reg: JahrRegister, p: PartnerId, nr: number, text: string) {
  const { level, ...w } = WUENSCHE[p][nr]!;
  (z.jahr.erfuellt[p] ??= []).push(nr);
  wendeJahr(z, reg, w, { pfad: `wunsch.${p}.${nr}`, name: text, von: z.jahr.bund === 'regierung' ? 'du' : 'regierung', ohne: p });
  hebe(z, level ?? {});
}

function rueckzug(z: JZ, reg: JahrRegister, p: PartnerId) {
  const j = z.jahr;
  j.ausloeser = p;
  j.regiert = j.regiert.filter((x) => x !== p);
  j.weichen.koalition2011 = j.regiert[0] === 'schwarz' ? 'minderheit' : 'geschaeftsfuehrend';
  j.krisentage.push(tagPlus(z.tag, 1));
  melde(z, { art: 'rueckzug', partner: p, text: `Rückzug aus dem Kabinett: ${partnerName(reg, p)}. Die Regierung hat keine eigene Mehrheit mehr` });
  pruefeKrise(z, reg);
}
export function stelleVertrauen(z: JZ, absichtlich: boolean) {
  const j = z.jahr;
  if (j.vertrauen || j.weichen.vertrauen2011 !== 'nicht_gestellt') return;
  j.vertrauen = { tag: tagPlus(z.tag, 2), absichtlich };
  j.krisentage.push(j.vertrauen.tag);
  melde(z, { art: 'vertrauen', text: 'Die Vertrauensfrage ist gestellt. In 48 Stunden stimmt der Bundestag ab' });
}
/** Neue Regierung im selben Bundestag oder nach der Wahl: Alle fangen neu an. */
export function regiere(z: JZ, k: Koalition, stand: number) {
  const j = z.jahr;
  j.weichen.koalition2011 = k;
  if (k !== 'geschaeftsfuehrend') {
    j.regiert = partnerIn(k);
    for (const p of j.regiert) {
      j.basis[p] = stand;
      j.einfluss[p] = 0;
    }
  }
  j.abweichler = 0;
  j.krach = {};
  j.ausschuss = null;
  j.verhandlungSeit = null;
  j.misstrauen = null;
  // Die Vertrauensfrage galt der alten Regierung. Sonst stimmt der Bundestag nachts ungefragt über die neue ab
  if (j.regeln >= 1) j.vertrauen = null;
  // Was ein Partner gestrichen hat, der nicht mehr dabei ist, liegt wieder auf dem Tisch
  for (const v of j.vorhaben) if (v.stand === 'gestrichen' && v.durch && v.durch !== 'laender' && !j.regiert.includes(v.durch) && !j.vorhaben.some((x) => x !== v && x.id === v.id && zaehlt(x)) && !stecktSchon(j, v.id)) {
    v.stand = 'vorhaben';
    delete v.durch;
    hebe(z, v.level);
  }
}
export { sitzeVon };

// ---------- Nacht ----------
export function protestiere(z: JZ, reg: JahrRegister) {
  const j = z.jahr;
  for (const { id: g, name } of reg.gruppen) {
    const wert = j.gruppen[g] ?? 0, stufe = wert < PROTEST[1] ? 2 : wert < PROTEST[0] ? 1 : 0, war = j.protest[g] ?? 0;
    j.protest[g] = stufe && stufe < war ? war : stufe;
    const v = j.vorhaben.filter((x) => zaehlt(x) && x.gruppen[g]! < 0).sort((a, b) => a.gruppen[g]! - b.gruppen[g]!)[0], p = v && posten(reg, v.id);
    for (let s = war + 1; s <= stufe; s++) {
      const wie = p?.spiel.meldet.wie;
      if (s === 2 && v && p?.spiel.gericht) {
        if (j.klagen.some((k) => k.posten === v.id && k.stand === 'laeuft')) continue;
        j.klagen.push({ posten: v.id, gruppe: g, faelligNr: z.tagNr + 8, stand: 'laeuft' });
        melde(z, { art: 'klage', posten: v.id, gruppe: g, text: `Klage gegen den Schnitt bei „${v.name}“. Vor Gericht zieht die Gruppe: ${name}` });
      } else if (s === 2 && v && wie === 'standort') {
        melde(z, { art: 'drohung', posten: v.id, gruppe: g, text: `${p!.spiel.meldet.wer} droht: Dann eben woanders (${v.name})` });
        if (j.bund === 'regierung') j.drohungen.push({ posten: v.id });
        else bleibeHart(z, reg, v.id);
      } else {
        z.ton = grenze(z.ton + 5, 100);
        for (const l of p?.spiel.laender ?? []) aergere(z, l, 10);
        // Beide Stufen in einer Nacht sind ein großer Protest, nicht zweimal derselbe Satz
        if (s === 2 && war === 0) continue;
        melde(z, { art: 'demo', gruppe: g, ...(v && { posten: v.id }), text: reg.gruppen.find((x) => x.id === g)!.meldet_sich + (s === 2 ? ', zum zweiten Mal' : '') });
      }
    }
  }
}
export function bleibeHart(z: JZ, reg: JahrRegister, id: string) {
  hebe(z, { wohlstand: -3 });
  for (const l of posten(reg, id)?.spiel.laender ?? []) aergere(z, l, 20);
}
/** Karlsruhe: Ganz streichen ohne Übergang fällt durch, Auslaufen und Bedingungen halten. */
export function urteile(z: JZ, reg: JahrRegister, alle: boolean) {
  for (const k of z.jahr.klagen) {
    if (k.stand !== 'laeuft' || (!alle && z.tagNr < k.faelligNr)) continue;
    const v = aktiv(z.jahr, k.posten);
    k.stand = v?.hebel === 'kuerzen' && v.um === 100 ? 'erfolg' : 'gescheitert';
    if (k.stand === 'erfolg') {
      v!.stand = 'gekippt';
      hebe(z, { demokratie: -3 });
    }
    melde(z, { art: 'klage', posten: k.posten, gruppe: k.gruppe, text: `Das Gericht ${k.stand === 'erfolg' ? 'gibt der Klage recht, die Ersparnis ist weg' : 'weist die Klage ab'}: ${posten(reg, k.posten)!.name}` });
  }
}
/**
 * Alles beruhigt sich: Gruppen und Länder um 2 je Spieltag. Partner vergessen nach dem Kalender, VERGESSEN je angefangene Woche, damit das Tempo
 * die Koalition nicht bruchfester oder brüchiger macht. Wen eine Regierung ohne Mehrheit für sich gewonnen hat, der bleibt gewonnen.
 */
export function beruhige(z: JZ, reg: JahrRegister, tage: number) {
  const j = z.jahr, wochen = Math.max(1, Math.ceil(tage / 7));
  for (const p of Object.keys(j.einfluss) as PartnerId[]) if (hatMehrheit(j) || j.regiert.includes(p) || j.einfluss[p] < 0) j.einfluss[p] = zuNull(j.einfluss[p], VERGESSEN * wochen);
  for (const o of [j.gruppen, j.laender]) for (const k of Object.keys(o)) o[k] = zuNull(o[k]!, 2);
  for (const s of j.spaeter.filter((x) => x.ab <= z.tag)) stimme(z, reg, s.gruppe, s.wert, true);
  j.spaeter = j.spaeter.filter((x) => x.ab > z.tag);
}
export function gibZusage(z: JZ, zusage: NonNullable<JahrWirkung['zusage']>, pfad: string) {
  z.jahr.zusagen.push({ pfad, ...zusage, stand: 'offen' });
  bewege(z, zusage.an, ZUSAGE.sofort);
}
export function loeseEin(z: JZ, pfade: string[]) {
  for (const s of z.jahr.zusagen) if (s.stand === 'offen' && pfade.includes(s.pfad)) {
    s.stand = 'gehalten';
    bewege(z, s.an, ZUSAGE.gehalten);
  }
}
