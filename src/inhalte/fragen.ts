import daten from '../fragen/fragen.json';
import type { Antwort as FragenAntwort, Frage, Runde as FragenRunde, Wirkung as FragenWirkung } from '../fragen/logik.js';
import type { JahrWirkung } from '../regeln/jahr-typen';
import { standNr } from '../regeln/spiel';
import type { Antwort, Farbe, Gebiet, Runde, Thema, Wirkung } from '../regeln/typen';

/**
 * Übersetzt die Fragen aus d2130.fragen in die Form, mit der die Regeln rechnen.
 * Kennt das Spiel ein Feld nicht, bricht der Bau ab, statt es still zu übergehen.
 */
const bekannt = (wo: string, x: object, ...felder: string[]) => {
  for (const k of Object.keys(x)) if (!felder.includes(k)) throw new Error(`${wo}: Das Spiel kennt das Feld „${k}“ noch nicht`);
};
if (daten.format !== 1) throw new Error(`Fragen haben Format ${daten.format}, das Spiel kennt nur 1`);

const JAHR = ['partner', 'gruppen', 'laender', 'druck', 'haushalt', 'subvention', 'steuer', 'abweichler'] as const;
/** Nur Fragen mit h (Geld) und r (Macht) dürfen Geld und Macht bewegen. */
const imJahr = (wo: string) => /^[hr]\d/.test(wo);

/** Fragen mit b (Stuttgart) und c (Magdeburg) gehören zum Regieren im Land: Landeskasse und Volksabstimmung. */
const imLand = (wo: string) => /^[bc]\d/.test(wo);

/** Alles, was nur das Spieljahr rechnet, steht zusammen unter `jahr`. */
function jahr(w: FragenWirkung, a?: FragenAntwort): JahrWirkung | undefined {
  const x = { ...Object.fromEntries(JAHR.filter((k) => w[k] !== undefined).map((k) => [k, w[k]])), ...(w.wahl?.bund && { bund: w.wahl.bund }), ...(a?.zusage && { zusage: a.zusage }), ...(a?.haelt && { haelt: a.haelt }), ...(a?.schritt && { schritt: a.schritt }) };
  return Object.keys(x).length ? (x as JahrWirkung) : undefined;
}

function wirkung(wo: string, w: FragenWirkung = {}, a?: FragenAntwort): Wirkung {
  bekannt(wo, w, 'werte', 'wahl', 'atom', 'koalition', 'nachahmer', 'presse', 'akku', 'familie', 'beliebt', 'rueckhalt', ...(imJahr(wo) ? JAHR : []), ...(imLand(wo) ? ['kasse', 'volk', 'etat'] : []));
  bekannt(wo, w.wahl ?? {}, 'bw', 'st', ...(imJahr(wo) ? ['bund'] : []));
  const { werte, wahl, familie, partner: _1, gruppen: _2, laender: _3, druck: _4, haushalt: _5, subvention: _6, steuer: _7, abweichler: _8, kasse, volk, etat, ...rest } = w, j = jahr(w, a);
  return {
    ...rest, ...(werte && { level: werte }), ...(wahl?.bw && { bw: wahl.bw }), ...(wahl?.st && { st: wahl.st }), ...(familie && { nah: familie }),
    ...(a?.merkt && { merke: a.merkt }), ...(a?.klang && { art: a.klang }), ...(j && { jahr: j }), ...((kasse || volk || etat) && { land: { ...volk, ...(kasse && { kasse }), ...(etat && { etat }) } }),
  };
}
function antwort(wo: string, a: FragenAntwort): Antwort {
  wo += '.' + a.id;
  const preis = a.preis as Antwort['preis'];
  // spaeter, warum und quelle sind für Menschen und spätere Jahre, der Testmonat rechnet nicht damit
  bekannt(wo, a, 'id', 'text', 'folge', 'rueckblick', 'handlung', 'fuer', 'echt', 'klang', 'presse', 'braucht', 'spart', 'wirkung', 'preis', 'merkt', 'weiter', 'spaeter', 'warum', 'quelle', ...(imJahr(wo) ? ['zusage', 'haelt', 'schritt'] : []));
  return {
    id: a.id, t: a.text, f: a.folge, w: wirkung(wo, a.wirkung, a), ...(preis && { preis }), ...(a.rueckblick && { r: a.rueckblick }), ...(a.echt && { echt: true }), ...(a.braucht && { braucht: a.braucht }),
    ...(a.spart && { spart: a.spart }), ...(a.presse && { presse: a.presse }), ...(a.fuer && { fuer: a.fuer }), ...(['entscheiden', 'haushalten', 'buendnis'].includes(a.handlung ?? '') && { beschluss: true }), ...(a.weiter && { weiter: runde(wo, a.weiter) }),
  };
}
const runde = (wo: string, r: FragenRunde): Runde => ({ satz: r.satz, ...(r.zwischenruf && { presse: r.zwischenruf }), antworten: r.antworten.map((a) => antwort(wo, a)) });

export function thema(f: Frage): Thema {
  bekannt(f.id, f, 'id', 'seit', 'titel', 'reife', 'thema', 'gebiet', 'ort', 'fuer', 'zeit', 'person', 'worum', 'satz', 'zwischenruf', 'antworten', 'liegenlassen', 'hintergrund', 'presse', 'stille_tage', 'folgt_auf', 'nicht_nach', 'auch_ohne_dich', 'varianten');
  bekannt(f.id, f.zeit, 'von', 'bis', 'laenger', 'alltag', 'stunden', 'art', 'frist', 'wieder');
  return {
    id: f.id, farbe: f.thema as Farbe, titel: f.titel, ort: f.ort, gebiet: f.gebiet as Gebiet, std: f.zeit.stunden, von: f.zeit.von, bis: f.zeit.bis, ...(f.zeit.laenger && { laenger: f.zeit.laenger }), ...(f.zeit.alltag && { alltag: true as const }), ...(f.seit && { seit: standNr(f.seit) }), ...(f.worum && { worum: f.worum }), art: f.zeit.art ?? 'wartet',
    fuer: f.fuer, ...(f.presse && { presse: f.presse }), ...(f.zwischenruf && { ruf: f.zwischenruf }), ...(f.hintergrund && { hintergrund: f.hintergrund }),
    figur: f.person.name, rolle: f.person.rolle, lage: f.person.lage, frist: !!f.zeit.frist, liegen: { t: f.liegenlassen.text, w: wirkung(f.id, f.liegenlassen.wirkung) }, ...(f.zeit.wieder && { wieder: f.zeit.wieder }), satz: f.satz, antworten: f.antworten.map((a) => antwort(f.id, a)),
  };
}
export const alleFragen = daten.fragen as unknown as Frage[];
/** Der Testmonat behält seinen Bestand. Geld (h), Macht (r), der Bus (a) und das Regieren im Land (b, c) gehören ins Spieljahr. */
export const fragen = alleFragen.filter((f) => !/^[hrabc]\d/.test(f.id));
export const register = daten.register;
/** Entwürfe und spätere Jahre bleiben draußen, bis das Spiel so weit ist. */
export const themen: Thema[] = fragen.filter((f) => f.reife !== 'entwurf').map(thema);
export const jahrThemen: Thema[] = alleFragen.filter((f) => f.reife !== 'entwurf').map(thema);
export const fragenVersion = daten.version;
