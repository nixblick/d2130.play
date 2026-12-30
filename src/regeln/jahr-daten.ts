import type { JahrWirkung, PartnerId } from './jahr-typen';
import type { LevelId } from './typen';

/** Zahlen und Stellschrauben des Spieljahrs, die nicht in den Registern stehen. Ohne Quelle heißt: SPIELANNAHME. */
const T = (tag: string) => '2011-' + tag;

/**
 * Sitze im 17. Bundestag. Amtlich: Fraktion 239, davon 45 für den Süden, am Ende 237 [dhb_fraktionen, btw2009_sitze]. 622 Mitglieder, ab 03.03. 621, ab 28.05. 620 [dhb_mitglieder].
 * Gerechnet: Der Sitz vom 03.03. fehlt im Süden (45 → 44), der vom 28.05. bei {schwarz} (194 → 193). Beides waren Überhangmandate, niemand rückte nach.
 */
export const SITZE: { ab: string; sitze: Record<PartnerId, number>; alle: number }[] = [
  { ab: T('01-01'), sitze: { schwarz: 194, schwarz_sued: 45, gelb: 93, rot: 146, gruen: 68, dunkelrot: 76 }, alle: 622 },
  { ab: T('03-03'), sitze: { schwarz: 194, schwarz_sued: 44, gelb: 93, rot: 146, gruen: 68, dunkelrot: 76 }, alle: 621 },
  { ab: T('05-28'), sitze: { schwarz: 193, schwarz_sued: 44, gelb: 93, rot: 146, gruen: 68, dunkelrot: 76 }, alle: 620 },
];
/** 29.09.: 315 Ja aus der Koalition [bt_efsf]. 25.11.: 307 zu 253 [bt_nov], also fehlten 23 der 330 eigenen Stimmen */
export const EFSF_EIGENE = 315;
export const EFSF = { ja: 523, nein: 85 };
export const HAUSHALT = { ja: 307, abgegeben: 560 };
export const HAUSHALT_FEHLEN = 23;

export const TAG = { eckwerte: T('03-18'), efsf: T('09-29'), paket: T('11-06'), schluss: T('11-25'), zweiter: T('12-16'), silvester: T('12-31'), letzteWahl: T('12-18'), wahlBw: T('03-27'), april: T('04-14') };
/** Ohne gültiges Wahlgesetz: 01.07. bis zum Beschluss am 29.09. */
export const OHNE_WAHLRECHT = { von: T('07-01'), bis: T('09-28') };

export const KRACH = 30, AUSSCHUSS = 25, RUECKZUG = 15, HILFT_AB = 40;
export const EINFLUSS = { min: -60, max: 20, /** wer nicht mitregiert, kann dir näher kommen */ aussen: 60 };
/** So viel Einfluss vergeht je angefangene Woche */
export const VERGESSEN = 4;
export const LAND_ROT = 30;
/** Druck ohne Amt: Ab so viel gibt die Regierung an der nächsten Station nach, je Station höchstens so oft, das Lauteste zuerst */
export const DRUCK = { ab: 12, jeStation: 2 };
/** So weit geht der Umgangston in einem Sprung je volle Woche zurück in Richtung normal */
export const TON_WOCHE = 10;
/** Stufen, ab denen sich eine Gruppe wehrt */
export const PROTEST = [-12, -18] as const;
/** Zehntelpunkte Finanzen je 1 Mrd. Euro weniger neue Schulden 2012. Stand in der Bauvorlage bei 2, siehe docs/jahr-2011-bau.md, „Kürzen oder behalten“ */
export const FINANZEN = { jeMilliarde: 8, hoechstens: 40 };
export const ZUSAGE = { sofort: 10, gehalten: 5, gebrochen: -15, offen: 3 };
export const WUNSCH_WERT = { erfuellen: 10, verschieben: -3, ablehnen: -10 } as const;
/** Ab so viel Gewinn zählt eine Antwort bei einer Partei außerhalb der Regierung als erfüllter Wunsch */
export const GEFALLEN_AB = 8;

/** Antworten, die eine rote Linie aus partner.yaml überschreiten, ohne dass ein Posten oder eine Steuer daran hängt */
export const ROTE_ANTWORTEN: Record<string, PartnerId> = { 'r11.alleingang': 'gelb', 'r12.aufweichen_r': 'gruen', 'r18.kleiner': 'schwarz_sued', 'r18.kitas': 'schwarz_sued' };
/** Vorschlag, die Vertrauensfrage absichtlich zu verlieren */
export const ABSICHTLICH = 'r23.absichtlich';
/** Eine Steuer, in der Posten schon stecken: Beides zugleich zählte dasselbe Geld doppelt */
export const STECKT_IN: Record<string, string[]> = { umsatz_ermaessigt: ['sub-hotels', 'sub-kultur', 'sub-siebenprozent'] };

/** Was ein erfüllter Wunsch kostet, in der Reihenfolge von `will` in partner.yaml. Wo es Posten oder Steuer gibt, läuft er darüber und zählt nie doppelt. */
export const WUENSCHE: Record<PartnerId, (JahrWirkung & { level?: Partial<Record<LevelId, number>> })[]> = {
  schwarz: [
    { haushalt: { 2012: 500 }, gruppen: { mieter: -4, schicht: -4 }, partner: { rot: -3 } },
    { haushalt: { 2012: -400 }, partner: { gelb: -3 }, level: { zusammenhalt: 2 } },
    { partner: { gelb: -4 }, level: { demokratie: -2 } },
  ],
  schwarz_sued: [
    { haushalt: { 2012: -400 }, partner: { gelb: -3, rot: -5 } },
    { haushalt: { 2012: -500 }, level: { wohlstand: 1, klima: -1 } },
    { subvention: [{ id: 'neu-breitband', hebel: 'neu' }] },
  ],
  gelb: [
    { steuer: [{ id: 'progression', stufe: -1 }] },
    { steuer: [{ id: 'soli', stufe: -1 }] },
    { partner: { schwarz: -4, schwarz_sued: -4 }, level: { demokratie: 2 } },
  ],
  rot: [
    { partner: { schwarz: -4, gelb: -8 }, gruppen: { schicht: 5, mittelstand: -5 }, level: { zusammenhalt: 2 } },
    { steuer: [{ id: 'einkommen_spitze', stufe: 1 }] },
    { haushalt: { 2012: -400 }, partner: { schwarz_sued: -3 }, level: { zusammenhalt: 2 } },
  ],
  gruen: [
    { subvention: [{ id: 'sub-dienstwagen', hebel: 'kuerzen', um: 50 }] },
    { subvention: [{ id: 'sub-sanierung', hebel: 'ausbauen', um: 25 }] },
    { gruppen: { solar: 5, industrie: -5 }, level: { klima: 2 } },
  ],
  dunkelrot: [
    { partner: { schwarz: -4, gelb: -8 }, gruppen: { schicht: 5, mittelstand: -5 }, level: { zusammenhalt: 2 } },
    { haushalt: { 2012: -500 }, level: { zusammenhalt: 2 } },
    { steuer: [{ id: 'vermoegen', stufe: 1 }] },
  ],
};
