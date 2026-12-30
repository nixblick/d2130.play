import { inhalteJahr } from '../inhalte';
import { DRUCK } from '../regeln/jahr-daten';
import { posten, steuer } from '../regeln/jahr-geld';
import { mio } from './namen';
import type { HebelId, PartnerId, Regler, Vorhaben } from '../regeln/jahr-typen';
/** Hebel und Stand eines Vorhabens in Alltagsworten */
export const HEBEL_KNOPF = (h: HebelId, um: number) =>
  h === 'kuerzen' ? (um === 100 ? 'Ganz streichen' : um === 50 ? 'Halbieren' : `Um ${um} % kürzen`) : h === 'auslaufen' ? 'Auslaufen lassen' : h === 'bedingung' ? 'An Bedingungen knüpfen' : h === 'ausbauen' ? `Um ${um} % ausbauen` : h === 'neu' ? 'Neu einführen' : 'Behalten';
export const HEBEL_WIE: Record<HebelId, string> = {
  behalten: 'So war es in Wirklichkeit.', kuerzen: 'Wirkt schnell und tut sofort weh.', auslaufen: 'Jedes Jahr ein Viertel weniger, ab 2012. Ende 2015 ist Schluss.',
  bedingung: 'Geld nur gegen Gegenleistung. Spart wenig, ärgert wenig.', ausbauen: 'Mehr davon. Freude wiegt nur halb so viel wie Ärger.', neu: 'Gibt es 2011 noch nicht.',
};
/** Stellung eines Reglers: „10 % mehr“ */
export const prozentText = (um: number) => (um === -100 ? 'ganz gestrichen' : um ? `${Math.abs(um)} % ${um > 0 ? 'mehr' : 'weniger'}` : 'wie in echt');
/** Wie ein Regler steht: als Satz, in Mio. Euro oder in Prozent */
export function standWort(p: Regler, stand: number): string {
  if ('saetze' in p && p.saetze) return p.saetze[p.stufen!.indexOf(stand)]!;
  return p.einheit === 'mio' && stand ? mio(stand, true) : prozentText(stand);
}
const reglerVon = (id: string) => [...inhalteJahr.jahr!.etats.bund.posten, ...inhalteJahr.jahr!.etats.bund.einnahmen].find((p) => 'geld:etat.' + p.id === id);
export function hebelText(v: Vorhaben): string {
  if (v.art === 'subvention') return HEBEL_KNOPF(v.hebel!, v.um ?? 100);
  if (v.art === 'steuer') return v.stufe ? inhalteJahr.jahr!.steuern.find((s) => s.id === v.id)!.stufen.find((s) => s.stufe === v.stufe)!.satz : 'Wie bisher';
  if (v.id.startsWith('geld:etat.')) return standWort(reglerVon(v.id)!, v.um ?? 0);
  return v.bund2012 < 0 ? 'Neue Ausgabe' : 'Mehr in der Kasse';
}
/** Wohin der Druck von außen zeigt und ob er reicht, damit die Regierung nachgibt */
export function druckWort(id: string, stand: number): string {
  const reg = inhalteJahr.jahr!, p = posten(reg, id), was = p ? (stand > 0 ? (p.art === 'neu' ? 'einführen' : 'ausbauen') : 'kürzen') : stand > 0 ? 'erhöhen' : 'senken';
  return `„${(p ?? steuer(reg, id))!.name}“ ${was}, ${Math.abs(stand)} von ${DRUCK.ab}${Math.abs(stand) >= DRUCK.ab ? ', das reicht' : ''}`;
}
export function standText(v: Vorhaben, name: (p: PartnerId) => string): string {
  if (v.stand === 'gestrichen') return v.durch === 'laender' ? 'Von der Länderkammer gestoppt.' : `Gestrichen von ${name(v.durch as PartnerId)}.`;
  return { vorhaben: 'Angekündigt, noch nicht im Entwurf.', entwurf: 'Steht im Entwurf der Regierung.', beschlossen: 'Vom Bundestag beschlossen.', gekippt: 'Vom Gericht aufgehoben.', erledigt: 'Steckt in einer anderen Änderung.', spaeter: 'Zu spät für 2012, gilt danach.' }[v.stand];
}
/** Stationen, bevor sie da sind: Der Name im Register verrät schon, wie es ausging */
export const STATION: Record<string, [string, string]> = {
  eckwerte: ['Eckwerte', 'Die Regierung legt für jedes Ministerium eine Obergrenze fest'],
  schaetzung_mai: ['Steuerschätzung im Mai', 'Fachleute sagen, wie viel Geld hereinkommt'],
  entwurf: ['Entwurf der Regierung', 'Deine Vorhaben kommen hinein. Partner können streichen'],
  laender: ['Länderkammer', 'Was die Länder Geld kostet, braucht einen Ausgleich'],
  einbringung: ['Erste Lesung im Bundestag', 'Reden, Anträge, Bündnisse'],
  schaetzung_nov: ['Steuerschätzung im November', 'Der letzte Spielraum'],
  bereinigung: ['Bereinigung', 'Die letzte Runde. Jeder Posten kann noch wackeln'],
  schluss: ['Schlussabstimmung', 'Danach ist der Haushalt 2012 fest, oder es gibt keinen'],
  bundesrat: ['Letzte Sitzung der Länderkammer', 'Zweiter Anlauf, falls der erste schiefging'],
  abschluss: ['Kassensturz', 'Wie viele Schulden es 2011 wirklich wurden'],
};
