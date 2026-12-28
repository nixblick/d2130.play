import daten from '../fragen/fragen.json';
import type { Antwort as FragenAntwort, Frage, Runde as FragenRunde, Wirkung as FragenWirkung } from '../fragen/logik.js';
import type { Antwort, Farbe, Gebiet, Runde, Thema, Wirkung } from '../regeln/typen';

/**
 * Übersetzt die Fragen aus d2130.fragen in die Form, mit der die Regeln rechnen.
 * Kennt das Spiel ein Feld nicht, bricht der Bau ab, statt es still zu übergehen.
 */
const bekannt = (wo: string, x: object, ...felder: string[]) => {
  for (const k of Object.keys(x)) if (!felder.includes(k)) throw new Error(`${wo}: Das Spiel kennt das Feld „${k}“ noch nicht`);
};
if (daten.format !== 1) throw new Error(`Fragen haben Format ${daten.format}, das Spiel kennt nur 1`);

function wirkung(wo: string, w: FragenWirkung = {}, a?: FragenAntwort): Wirkung {
  bekannt(wo, w, 'werte', 'wahl', 'atom', 'koalition', 'nachahmer', 'presse', 'akku', 'familie', 'beliebt', 'rueckhalt');
  const { werte, wahl, familie, ...rest } = w;
  return {
    ...rest, ...(werte && { level: werte }), ...(wahl?.bw && { bw: wahl.bw }), ...(wahl?.st && { st: wahl.st }), ...(familie && { nah: familie }),
    ...(a?.merkt && { merke: a.merkt }), ...(a?.klang && { art: a.klang }),
  };
}
function antwort(wo: string, a: FragenAntwort): Antwort {
  wo += '.' + a.id;
  // spaeter, warum und quelle sind für Menschen und spätere Jahre, der Testmonat rechnet nicht damit
  bekannt(wo, a, 'id', 'text', 'folge', 'rueckblick', 'handlung', 'fuer', 'echt', 'klang', 'presse', 'braucht', 'spart', 'wirkung', 'merkt', 'weiter', 'spaeter', 'warum', 'quelle');
  return {
    id: a.id, t: a.text, f: a.folge, w: wirkung(wo, a.wirkung, a), ...(a.rueckblick && { r: a.rueckblick }), ...(a.echt && { echt: true }), ...(a.braucht && { braucht: a.braucht }),
    ...(a.spart && { spart: a.spart }), ...(a.presse && { presse: a.presse }), ...(a.fuer && { fuer: a.fuer }), ...(a.handlung === 'entscheiden' && { beschluss: true }), ...(a.weiter && { weiter: runde(wo, a.weiter) }),
  };
}
const runde = (wo: string, r: FragenRunde): Runde => ({ satz: r.satz, ...(r.zwischenruf && { presse: r.zwischenruf }), antworten: r.antworten.map((a) => antwort(wo, a)) });

export function thema(f: Frage): Thema {
  bekannt(f.id, f, 'id', 'titel', 'reife', 'thema', 'gebiet', 'ort', 'fuer', 'zeit', 'person', 'satz', 'zwischenruf', 'antworten', 'liegenlassen', 'hintergrund', 'presse', 'stille_tage', 'folgt_auf', 'nicht_nach', 'auch_ohne_dich', 'varianten');
  bekannt(f.id, f.zeit, 'von', 'bis', 'stunden', 'art', 'frist', 'wieder');
  return {
    id: f.id, farbe: f.thema as Farbe, titel: f.titel, ort: f.ort, gebiet: f.gebiet as Gebiet, std: f.zeit.stunden, von: f.zeit.von, bis: f.zeit.bis, art: f.zeit.art ?? 'wartet',
    fuer: f.fuer, ...(f.presse && { presse: f.presse }), ...(f.zwischenruf && { ruf: f.zwischenruf }), ...(f.hintergrund && { hintergrund: f.hintergrund }),
    figur: f.person.name, rolle: f.person.rolle, lage: f.person.lage, frist: !!f.zeit.frist, liegen: { t: f.liegenlassen.text, w: wirkung(f.id, f.liegenlassen.wirkung) }, ...(f.zeit.wieder && { wieder: f.zeit.wieder }), satz: f.satz, antworten: f.antworten.map((a) => antwort(f.id, a)),
  };
}
export const fragen = daten.fragen as unknown as Frage[];
export const register = daten.register;
/** Entwürfe und spätere Jahre bleiben draußen, bis das Spiel so weit ist. */
export const themen: Thema[] = fragen.filter((f) => f.reife !== 'entwurf').map(thema);
export const fragenVersion = daten.version;
