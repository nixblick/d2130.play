import type { JahrRolle, LandId, PartnerId } from '../regeln/jahr-typen';
import type { Amt, LevelId, Partei, Ressort, Rolle, Farbe } from '../regeln/typen';

/** Vorgegebene Namen. Jeder lässt sich in den Einstellungen ändern, die Änderung bleibt auf dem Rechner. */
export const NAMEN = {
  schwarz: 'Weiter-So-Union', rot: 'Kompromisspartei', gruen: 'Bündnis Sonnenblume', gelb: 'Freie Fahrer', dunkelrot: 'Umverteiler',
  braun: 'Ewiggestrige', auto: 'Freie Fahrt', blatt: 'Das Blatt',
  mama: 'Mama', oma: 'Oma', schatz: 'Schatz', kind: 'Die Kleine', freunde: 'Freunde',
};
export type NameId = keyof typeof NAMEN;
export const NAMEN_ART: Record<NameId, string> = {
  schwarz: 'Partei Schwarz', rot: 'Partei Rot', gruen: 'Partei Grün', gelb: 'Partei Gelb', dunkelrot: 'Partei Dunkelrot', braun: 'Partei Braun',
  auto: 'Autoverband', blatt: 'Boulevardzeitung',
  mama: 'Deine Leute: Mama', oma: 'Deine Leute: Oma', schatz: 'Deine Leute: zu Hause', kind: 'Deine Leute: Kind', freunde: 'Deine Leute: Freunde',
};
export const PARTEI_FARBE: Record<Partei, string> = {
  schwarz: '#1b1d20', rot: '#d6322a', gruen: '#3f9a3a', gelb: '#f2c30f', dunkelrot: '#8d1f4f', braun: '#6b4a2b', andere: '#9aa3aa',
};
/** Zur Auswahl bei „Wem fühlst du dich nah?“. Die Ewiggestrigen stehen nicht zur Wahl (VORSCHLAG). */
export const NAHE_PARTEIEN = ['schwarz', 'rot', 'gruen', 'gelb', 'dunkelrot'] as const;
export const LEVEL_NAME: Record<LevelId, string> = {
  demokratie: 'Demokratie', luft: 'Luft', klima: 'Klima und Natur', wohlstand: 'Wohlstand', zusammenhalt: 'Zusammenhalt', finanzen: 'Finanzen',
};
export const FARBE_NAME: Record<Farbe, string> = { energie: 'Energie', verkehr: 'Verkehr', soziales: 'Soziales', geld: 'Geld', wahl: 'Wahl' };
/** Farben der Holzfiguren auf dem Tisch */
export const FARBE_HEX: Record<Farbe, string> = { energie: '#2f7d4f', verkehr: '#d08a1d', soziales: '#2b6ea6', geld: '#7a5a35', wahl: '#b0402c' };
export const ROLLE_NAME: Record<Rolle, string> = { mensch: 'Mensch ohne Amt', gewerkschaft: 'Gewerkschaft', umwelt: 'Umweltverband' };
/** Rollen im Spieljahr. Im Bund bist du eine Person im Team, nie ein echter Amtsträger */
/** Punkt ans Ende, wenn noch keiner da ist */
export const satz = (t: string) => (/[.?!]$/.test(t) ? t : t + '.');
export const JAHR_ROLLE_NAME: Record<JahrRolle, string> = { ...ROLLE_NAME, bundesregierung: 'Regierungsteam', bundesopposition: 'Opposition im Bund' };
export const PARTNER_FARBE: Record<PartnerId, string> = { schwarz: '#1b1d20', schwarz_sued: '#4a5563', gelb: '#f2c30f', rot: '#d6322a', gruen: '#3f9a3a', dunkelrot: '#8d1f4f' };
export const AMT_NAME: Record<Amt, string> = { regierung: 'Spitze der Landesregierung', opposition: 'Opposition im Land', beratung: 'Beratung der Regierung', frei: 'Kein Amt' };
export const LAND_NAME: Record<LandId, string> = { st: 'Sachsen-Anhalt', bw: 'Baden-Württemberg' };
export const LAND_STADT: Record<LandId, string> = { st: 'Magdeburg', bw: 'Stuttgart' };
export const RESSORT_NAME: Record<Ressort, [name: string, wozu: string]> = {
  verkehr: ['Verkehr', 'Bahnhöfe, Busse, Straßen'], energie: ['Energie', 'Wind, Kohle, Strom'], soziales: ['Schulen und Soziales', 'Schulen, Kitas, Krankenhäuser'], geld: ['Geld', 'Haushalt, Steuern, Förderung'],
};
/** Steht überall, wo ein Spielstand den Rechner verlassen kann */
export const AMT_HINWEIS = 'Deine Partei steht nicht drin, aber dein Amt. Daraus kann man schließen, ob sie mitregiert.';
export const AMT_TEXT: Record<Amt, string> = {
  regierung: 'Du stehst an der Spitze und beschließt selbst. Dafür brauchst du den Rückhalt der Koalition. Ist er weg, unterschreibt niemand mehr.',
  opposition: 'Du beschließt nichts, aber du fragst, deckst auf und legst eigene Entwürfe vor. Rückhalt brauchst du nur bei deinen Leuten.',
  beratung: 'Du rechnest, vermittelst und rätst. Unterschreiben tun andere. Dafür schuldest du niemandem etwas.',
  frei: 'Alles bleibt, wie es war. Du kannst es dir jeden Morgen anders überlegen.',
};
export const ROLLE_TEXT: Record<Rolle, string> = {
  mensch: 'Niemand hat dich geschickt. Deshalb reden die Leute mit dir. Stark bei Sozialem.',
  gewerkschaft: 'Hinter dir stehen Mitglieder. Manche mit Trillerpfeife. Stark bei Geld.',
  umwelt: 'Du weißt, was der Auerhahn denkt. Stark bei Energie.',
};
export const JAHR_ROLLE_TEXT: Record<JahrRolle, string> = {
  ...ROLLE_TEXT,
  bundesregierung: 'Du schreibst die Papiere, verhandelst und zählst Stimmen. Steuern, Subventionen und der Haushalt gehen über deinen Tisch.',
  bundesopposition: 'Du regierst nicht mit. Du stellst Anträge, deckst auf und machst Druck, bis die Regierung etwas ändert.',
};
const WOCHENTAG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const MONAT = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const datum = (tag: string) => {
  const d = new Date(tag + 'T12:00:00');
  return { wochentag: WOCHENTAG[d.getDay()]!, tag: `${d.getDate()}. ${MONAT[d.getMonth()]}`, kurz: `${d.getDate()}.${d.getMonth() + 1}.` };
};
export const prozent = (zehntel: number) => (zehntel / 10).toFixed(1).replace('.', ',') + ' %';
export const stunden = (min: number) => {
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h} Std ${m} Min` : `${h} Std`;
};
const tausender = (n: number) => String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+$)/g, '.');
const vorzeichen = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '');
/** Aus Mio. Euro: „26,1 Mrd. Euro“ */
export const mrd = (mio: number, zeichen = false) => `${zeichen ? vorzeichen(mio) : mio < 0 ? '−' : ''}${(Math.abs(mio) / 1000).toFixed(1).replace('.', ',').replace(/\B(?=(\d{3})+,)/g, '.')} Mrd. Euro`;
/** „306 Mio. Euro“, ab 10.000 in Mrd. */
export const mio = (n: number, zeichen = false) => (Math.abs(n) >= 10000 ? mrd(n, zeichen) : `${zeichen ? vorzeichen(n) : n < 0 ? '−' : ''}${tausender(n)} Mio. Euro`);
