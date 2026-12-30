import registerJahr from '../fragen/jahr-2011.json';
import type { JahrRegister } from '../regeln/jahr-typen';
import type { Inhalte } from '../regeln/typen';
import { alleFragen, fragen, fragenVersion, jahrThemen, register, themen } from './fragen';
import { buspost } from './buspost';
import { hinterzimmer } from './hinterzimmer';
import { beitraege, ereignisse, nachrichten, privat, quellen } from './rest';

export const inhalte: Inhalte = {
  fassung: 'testmonat-8',
  fragenVersion,
  fragen,
  stilletage: register.stilletage,
  themen,
  privat,
  beitraege,
  nachrichten,
  ereignisse,
  quellen: [...quellen, ...register.quellen],
};
/** Das ganze Jahr: derselbe Testmonat, dazu die Fragen zu Geld und Macht. */
export const inhalteJahr: Inhalte = {
  ...inhalte, fassung: 'jahr2011-2', fragen: alleFragen, themen: jahrThemen,
  nachrichten: [...nachrichten, ...buspost],
  // Im Jahr ist der Testmonat nicht der Anfang, und vielleicht hat man schon ein Amt
  ereignisse: ereignisse.map((e) => (e.id === 'start' ? { ...e, titel: 'Zwei Wahlen in vier Wochen', text: 'Am 20. März wählt Sachsen-Anhalt, am 27. März Baden-Württemberg. Bis dahin liegen neben Berlin auch Fragen aus beiden Ländern bereit.' } : e)),
  jahr: registerJahr as unknown as JahrRegister,
  hinter: hinterzimmer,
  quellen: [
    ...inhalte.quellen,
    // Regierungswechsel nach dem Testmonat, src/inhalte/laender.ts
    { id: 'l-rlp', herausgeber: 'Deutsche Handwerks Zeitung', titel: 'Rheinland-Pfalz: neue Regierung im Landtag vereidigt', datum: '2011-05-18', link: 'https://www.deutsche-handwerks-zeitung.de/?p=110405', abruf: '2026-12-28' },
    { id: 'l-berlin', herausgeber: 'Wikipedia', titel: 'Wahl zum Abgeordnetenhaus von Berlin 2011, neuer Senat seit 01.12.2011', datum: 'laufend', link: 'https://de.wikipedia.org/wiki/Wahl_zum_Abgeordnetenhaus_von_Berlin_2011', abruf: '2026-12-28' },
    // Belegt die Sitze je Partner in src/regeln/jahr-daten.ts
    { id: 'dhb_fraktionen', herausgeber: 'Deutscher Bundestag', titel: 'Datenhandbuch, Kapitel 5.3: Fraktions- und Gruppenstärke', datum: '16.04.2025', link: 'https://www.bundestag.de/resource/blob/196150/1bea50df2e5a746538376057283bd59f/Kapitel_05_03_Fraktions-_und_Gruppenst__rke.pdf', abruf: '2026-12-28' },
    { id: 'dhb_mitglieder', herausgeber: 'Deutscher Bundestag', titel: 'Datenhandbuch, Kapitel 5.1: Bildung von Fraktionen und Gruppen, Zahl der Mitglieder', datum: 'ohne Datum', link: 'https://www.bundestag.de/blob/196146/d8ec89d5da6d4dea9a022eb89c0b837b/kapitel_05_01_bildung_von_fraktionen_und_gruppen-data.pdf', abruf: '2026-12-28' },
    { id: 'btw2009_sitze', herausgeber: 'Bundeswahlleiter', titel: 'Endgültiges Ergebnis der Bundestagswahl 2009, Wirtschaft und Statistik 11/2009', datum: 'November 2009', link: 'https://www.bundeswahlleiterin.de/dam/jcr/0fa4385f-ce8f-47e0-9823-368ff14cdcc3/btw09_wista_11-2009.pdf', abruf: '2026-12-28' },
  ],
};
