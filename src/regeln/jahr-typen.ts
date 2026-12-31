import type { Gebiet, LevelId, Partei, Ressort, Rolle, Tempo, Aktion } from './typen';

/** Der Vertrag für das Spieljahr 2011. Geld in Mio. Euro, plus heißt immer: gut für die Kasse. Regeln: docs/jahr-2011-bau.md */
export type PartnerId = 'schwarz' | 'schwarz_sued' | 'gelb' | 'rot' | 'gruen' | 'dunkelrot';
export type HebelId = 'behalten' | 'kuerzen' | 'auslaufen' | 'bedingung' | 'ausbauen' | 'neu';
export type Zahlen = Record<string, number>;
export type JahrRolle = Rolle | 'bundesregierung' | 'bundesopposition';
export type Platz = 'regierung' | 'opposition' | 'keins';
export type Koalition = 'schwarz_gelb' | 'minderheit' | 'schwarz_rot' | 'schwarz_gruen' | 'rot_gruen' | 'rot_gruen_gelb' | 'rot_gruen_dunkelrot' | 'geschaeftsfuehrend';

export interface JahrWirkung {
  partner?: Partial<Record<PartnerId, number>>;
  gruppen?: Zahlen;
  laender?: Zahlen;
  druck?: Zahlen;
  /** Jahr → Mio. Euro */
  haushalt?: Zahlen;
  subvention?: { id: string; hebel: HebelId; um?: number }[];
  steuer?: { id: string; stufe: number }[];
  abweichler?: number;
  /** Sonntagsfrage im Bund, Zehntelpunkte */
  bund?: Partial<Record<Partei, number>>;
  zusage?: { an: PartnerId; faellig: string; text: string };
  haelt?: string[];
  schritt?: string;
}

// ---------- Regieren im Land ----------
export type LandId = 'bw' | 'st';
export interface LandWirkung {
  /** Landeskasse, Mio. Euro gegenüber dem echten Plan. Plus heißt Luft */
  kasse?: number;
  /** Ja zum Ausstieg aus dem Bahnhof, in Zehntelpunkten der gültigen Stimmen */
  ja?: number;
  beteiligung?: number;
  /** nötige Ja-Stimmen in Zehntelprozent aller Berechtigten */
  quorum?: number;
  termin?: 'ansetzen' | 'absagen';
  /** stellt Regler im Landeshaushalt. Gebucht wird nur das Geld, alles andere steht in der Antwort */
  etat?: Zahlen;
}
export type VolkAusgang = 'weiterbau' | 'ausstieg' | 'quorum';
export interface Volksabstimmung { tag: string; ja: number; beteiligung: number; /** Ja in Zehntelprozent aller Berechtigten */ jaVonAllen: number; quorum: number; ausgang: VolkAusgang }
export interface Baustelle { id: string; name: string; fragen: string[]; echt: string; quellen: string[] }
export interface LandRegister {
  abstimmung: { tag: string; ja: number; beteiligung: number; quorum: number; quellen: string[] };
  kasse: { text: string; quellen: string[] };
  sitze: { text: string; quellen: string[] };
  baustellen: Baustelle[];
}
/** Alles, was du in einem Land hinterlässt. Steht vom ersten Tag an da, bewegt sich aber erst nach der Wahl dort */
export interface Land {
  /** hat das Telefon von dort schon geklingelt? */
  gefragt: boolean;
  seit: string | null;
  /** hast du hier schon einmal regiert? Wiederkommen kostet Rückhalt */
  regierte: boolean;
  /** Tag, an dem du hier zuletzt ein Amt abgegeben hast. Am selben Tag gibt es keins mehr */
  ab: string | null;
  /** deine Chefsache: Dort wirken deine Entscheidungen stärker */
  ressort: Ressort | null;
  kasse: number;
  /** Regler im Landeshaushalt, Prozent gegenüber dem echten Plan. Was auf 0 steht, fehlt */
  etat: Zahlen;
  /** Regler, die eine Antwort gestellt hat, mit dem Stand von dort */
  zugesagt: Zahlen;
  /** Mio. Euro. Plus: Kredit aufgenommen, die Kasse ist voller. Minus: alte Schulden getilgt */
  kredit: number;
  /** Rückhalt beim letzten Ausscheiden */
  rueckhalt: number;
  /** Tag, an dem sich die Koalition von dir getrennt hat */
  raus: string | null;
  /** Monat, in dem dein letzter Antrag aus Opposition oder Beratung durchkam */
  antrag: string | null;
}
/** Volksabstimmung über den Bahnhof, nur Baden-Württemberg. Zehntelpunkte */
export interface VolkStand { ja: number; beteiligung: number; quorum: number; termin: 'ansetzen' | 'absagen' | null; ergebnis: Volksabstimmung | null }

// ---------- Hinter den Kulissen ----------
/** In welcher Lage du gerade bist, davon hängt ab, wer sich meldet */
export type HinterKreis = 'regierung' | 'opposition' | 'land' | 'frei';
export type HinterLage = 'ruhe' | 'krach' | 'minderheit' | 'wahlkampf' | 'neu';
export interface HinterWirkung {
  /** Draht zu einer Partei, 0 bis 5. Er verblasst nicht */
  netz?: Partial<Record<PartnerId, number>>;
  partner?: Partial<Record<PartnerId, number>>; gruppen?: Zahlen; bund?: Partial<Record<Partei, number>>; level?: Partial<Record<LevelId, number>>;
  akku?: number; nah?: number; beliebt?: number; ton?: number; rueckhalt?: number;
}
export interface Hintergespraech {
  /** nur in Spielen ab dieser Fassung der Fragen, siehe standNr */
  seit?: number;
  id: string; fuer: HinterKreis[]; von?: string; bis?: string; partei: PartnerId | null; wie: 'Anruf' | 'Kaffee' | 'Flur' | 'Nachricht' | 'Zufall'; wo: string; wer: string; satz: string;
  wenn?: { lage?: HinterLage[]; regiert?: PartnerId; draussen?: PartnerId; /** du hast diesen Posten ganz oder teilweise gestrichen */ gestrichen?: string; /** du hast schon einen Draht dorthin */ draht?: PartnerId };
  antworten: { id: string; t: string; f: string; w: HinterWirkung }[];
}

// ---------- Geld lenken ----------
export type EtatEbene = 'bund' | LandId;
export interface EtatWirkung extends Partial<Record<LevelId, number>> { partner?: Partial<Record<PartnerId, number>>; gruppen?: Zahlen; beliebt?: number; rueckhalt?: number }
/** laufend: Prozent vom Mehr je Jahr. aufbau: Prozent von allem, was sich angesammelt hat. flut: Schutz beim Hochwasser 2013. `ab` zählt Jahre nach dem ersten */
export interface Rendite { art: 'laufend' | 'aufbau' | 'flut'; prozent: number; ab: number; wie: string }
interface Drehbar {
  id: string; name: string; /** Mio. Euro */ betrag: number; herkunft?: string;
  /** Prozent, mit `einheit: mio` Mio. Euro. 0 heißt wie in echt. Fehlt bei Festem */
  stufen?: number[]; schritt?: number; einheit?: 'mio'; mehr?: EtatWirkung; weniger?: EtatWirkung;
  /** so viele Schritte wirken ganz, danach nur noch ein Viertel */
  satt?: number; /** so viel Prozent zahlt das Land selbst */ eigen?: number; rendite?: Rendite; quellen: string[];
}
export interface EtatPosten extends Drehbar { art: 'aufgabe' | 'zuschuss' | 'fest'; bereich: string; dafuer: string; dagegen: string; /** Finanzhilfen des Bundes aus diesem Ministerium, die einzeln gedreht werden */ darin?: string[] }
export interface Einnahme extends Drehbar { art: 'satz' | 'steuer' | 'fest'; warum: string; /** Beschriftung der Stufen */ saetze?: string[]; steuern?: string[]; /** was ein Land im Bundesrat verlangen kann */ fordern?: string[]; /** bringt nur in einem Jahr Geld */ einmal?: boolean }
export type Regler = EtatPosten | Einnahme;
export interface Schulden { stand: number; am: string; /** laut Plan */ neu: number; /** Tausendstel */ zins: number; kredit?: { schritt: number; hoechstens: number; rueckhalt: number }; quellen: string[] }
export interface Etat { name: string; jahr: string; gesamt: number; /** größtes Minus, das der Landtag mitmacht */ grenze?: number; quellen: string[]; posten: EtatPosten[]; einnahmen: Einnahme[]; schulden: Schulden; /** Euro */ kaffeekasse: number }
/** Kurs in Euro-Cent je Bitcoin */
export interface Bitcoinkurs { monate: Zahlen; jahre: Zahlen; quellen: string[] }
export type TopfId = 'privat' | 'verband' | 'partei' | 'stiftung';
export interface Einkommen { netto: number; fest: number; wovon: string; quellen?: string[] }
export interface TopfRegister { id: TopfId; name: string; einheit: string; schritt: number; was: string; quellen?: string[]; einkommen: Record<string, Einkommen>; ausgaben: [string, number][] }
export interface GeldWirkung extends Partial<Record<LevelId, number>> { beliebt?: number; nah?: number; akku?: number; rueckhalt?: number }
export interface Marke { ab: number; text: string; wirkung: GeldWirkung; strafe?: { topf: TopfId; mal: number } }
export interface Ziel { id: string; topf: TopfId; name: string; was: string; art?: 'kampagne' | 'verboten'; je?: number; marken: Marke[]; quellen?: string[] }
export interface Panne { ab: string; kosten: number; titel: string; da: string; ohne: string; wirkung: GeldWirkung }
export interface GeldRegister { toepfe: TopfRegister[]; ziele: Ziel[]; pannen: Panne[]; bitcoin: Bitcoinkurs }
export interface Topf {
  konto: number;
  /** Dauerauftrag: Ziel → Betrag im Monat */
  plan: Zahlen;
  /** zuletzt bezahlter und zuletzt verteilter Monat, 2011-04 */
  bezahlt: string; verteilt: string | null;
  /** deine Rolle am letzten Zahltag. null: Da hattest du keinen Zugang */
  rolle: string | null;
  /** Seit wann du an diesen Topf herankommst */
  seit: string;
}
/** Was das Handy über Geld meldet. Eigene Liste, damit Gehalt nicht zwischen Krach und Klagen steht */
export interface GeldPost { tag: string; art: 'gehalt' | 'marke' | 'panne' | 'aufgeflogen'; topf: TopfId; ziel?: string; titel?: string; text: string; betrag?: number; gut: boolean }
export interface GeldStand {
  toepfe: Partial<Record<TopfId, Topf>>;
  /** Ziel → was es insgesamt bekommen hat, und wie viele Marken erreicht sind */
  gegeben: Zahlen; marken: Zahlen;
  kampagne: { posten: string; um: 1 | -1 } | null;
  pannen: number;
  post: GeldPost[];
}

// ---------- Register aus d2130.fragen (ausgabe/jahr-2011.json) ----------
export interface Betrag { bund?: number; gesamt?: number; /** woher die Zahl kommt, oder dass sie Spielannahme ist */ herkunft?: string }
export interface Posten {
  id: string; name: string; art: 'finanzhilfe' | 'steuer' | 'beides' | 'umlage' | 'neu';
  plan2011: Betrag; rechenwert?: Betrag; bekommt: string; dafuer: string; dagegen: string; bewertung?: string; hinweis?: string; quellen: string[];
  spiel: {
    hebel: HebelId[]; ertrag: number; frei_2012: number; sofort: Partial<Record<LevelId, number>>; gruppen: Zahlen; partner: Partial<Record<PartnerId, number>>;
    laender: string[]; rote_linie: PartnerId[]; gericht: boolean; meldet: { wie: string; wer: string };
  };
}
export interface Steuer {
  id: string; name: string; satz2011: string; stufen: { stufe: number; satz: string; bund: number; gesamt: number }[]; ausweichen: number; wirkt_ab: string;
  dafuer: string; dagegen: string; sofort: Partial<Record<LevelId, number>>; gruppen: Zahlen; partner: Partial<Record<PartnerId, number>>; rote_linie: PartnerId[]; quellen: string[];
  herkunft?: string; aufkommen2011?: number; bund2011?: number;
}
export interface Hebel { id: HebelId; name: string; um: number[]; geld: number; gruppen: number; partner: number; level: number; wie: string }
export interface Partner { id: PartnerId; name: string; lage: string; start: number; basis: { ab: string; wert: number }[]; groesse: number; will: string[]; rote_linien: string[] }
export interface Gruppe { id: string; name: string; stimmen: Partial<Record<Partei, number>>; meldet_sich: string; merkt: 'sofort' | 'spaeter' | 'selten' }
export interface Station { id: string; tag: string; spieltag: string; name: string; was_du_tust: string; schulden2011?: number; schulden2012?: number; ausgaben2012?: number; quellen: string[] }
export interface Umfrage { ab: string; schwarz: number; rot: number; gruen: number; gelb: number; dunkelrot: number; andere: number; davon_neue?: number }
export interface Kasse { ausgaben: number; steuern: number; sonstige: number; schulden: number }
export interface JahrRegister {
  spieljahr: { schluss: string; tage: { tag: string; tempo: Tempo[]; was: string; quellen: string[] }[] };
  haushalt: { stationen: Station[]; jahr2011: { soll: Kasse; ist: Kasse; quellen: string[] }; jahr2012: { ausgaben: number; schulden: number; einnahmen: number; quellen: string[] }; ausgaben2011: { name: string; soll: number; ist: number }[]; schuldenbremse: { jahr: number; ab: string; hoechstens: number; quellen: string[] }[] };
  subventionen: Posten[]; steuern: Steuer[]; hebel: Hebel[]; partner: Partner[]; gruppen: Gruppe[]; laender: { id: string; name: string }[];
  schritte: { id: string; name: string; wann: string; frist: string; folge: string }[]; sonntagsfrage: { quelle: string; umfragen: Umfrage[] };
  land_bw: LandRegister;
  etats: Record<EtatEbene, Etat>;
  geld: GeldRegister;
}

// ---------- Stand ----------
/**
 * Ein Vorhaben auf dem Blatt. Je Posten und je Steuer gibt es höchstens eins, das zählt.
 * vorhaben → entwurf → beschlossen, oder gestrichen (Partner, Länderkammer), gekippt (Gericht), erledigt (steckt in einer anderen Steuer),
 * spaeter (nach der Bereinigung beschlossen, zählt nicht mehr für 2012).
 */
export interface Vorhaben {
  id: string; art: 'subvention' | 'steuer' | 'geld'; hebel?: HebelId; um?: number; stufe?: number; name: string;
  bund2012: number; voll: number; laender: number; geld2011: number;
  seit: string; pfad: string; von: 'du' | 'regierung';
  stand: 'vorhaben' | 'entwurf' | 'beschlossen' | 'gestrichen' | 'gekippt' | 'erledigt' | 'spaeter';
  /** wer es gestrichen hat */
  durch?: PartnerId | 'laender';
  ausgeglichen: boolean;
  /** was es wirklich ausgelöst hat, damit man es genau zurücknehmen kann */
  level: Partial<Record<LevelId, number>>; partner: Partial<Record<PartnerId, number>>; gruppen: Zahlen; aerger: Zahlen; rot: PartnerId[];
}
export interface Zusage { pfad: string; an: PartnerId; faellig: string; text: string; stand: 'offen' | 'gehalten' | 'gebrochen' }
export interface Wunsch { partner: PartnerId; nr: number; text: string; antwort: WunschAntwort | null }
export type WunschAntwort = 'erfuellen' | 'verschieben' | 'ablehnen';
export interface Klage { posten: string; gruppe: string; faelligNr: number; stand: 'laeuft' | 'erfolg' | 'gescheitert' }
/** Was über Nacht oder nach einer Antwort geschah. `text` ist fertig zum Zeigen, mit Platzhaltern wie {gelb} */
export interface Meldung {
  tag: string;
  art: 'krach' | 'ausschuss' | 'rueckzug' | 'vertrauen' | 'misstrauen' | 'neuwahl' | 'koalition' | 'station' | 'gestrichen' | 'zusage' | 'demo' | 'klage' | 'drohung' | 'abstimmung' | 'druck' | 'bremse' | 'land' | 'bitcoin';
  text: string; posten?: string; partner?: PartnerId; gruppe?: string;
}
export interface Abstimmung { id: 'efsf' | 'haushalt' | 'vertrauen' | 'misstrauen'; tag: string; ja: number; nein: number; x: number; angenommen: boolean }
export type BundPartei = 'schwarz' | 'rot' | 'gruen' | 'gelb' | 'dunkelrot' | 'neue';
export interface Bundeswahl { tag: string; umfrage: string; werte: Record<Partei, number>; davonNeue: number; sitze: Partial<Record<BundPartei, number>>; koalition: Koalition }
export interface Sprung { von: string; bis: string; ereignisse: string[]; folge: { titel: string; text: string } | null; umfrage: Record<Partei, number>; schulden2011: number; schulden2012: number | null }
export interface Jahr {
  bund: 'regierung' | 'opposition' | null;
  platzSeit: string | null;
  weichen: Record<string, string>;
  /** Krisentage, die zum Kalender dazukommen */
  krisentage: string[];
  vorhaben: Vorhaben[];
  /** dein Einfluss je Partner, der Stand ist Basis des Tages plus Einfluss */
  einfluss: Record<PartnerId, number>;
  /** gilt nach einem Regierungswechsel statt der Basis aus dem Register */
  basis: Partial<Record<PartnerId, number>>;
  regiert: PartnerId[];
  gruppen: Zahlen;
  /** höchste Stufe, für die Parteien schon Stimmen verloren haben */
  stufen: Zahlen;
  /** 0 ruhig, 1 Demo, 2 Klage oder Drohung */
  protest: Zahlen;
  spaeter: { gruppe: string; wert: number; ab: string }[];
  laender: Zahlen;
  druck: Zahlen;
  abweichler: number;
  bundDelta: Record<Partei, number>;
  zusagen: Zusage[];
  /** nimmt bis zu diesem Tag keine Zusage an (gebrochen) oder hilft nicht (rote Linie außerhalb der Regierung) */
  gesperrtBis: Partial<Record<PartnerId, string>>;
  krach: Partial<Record<PartnerId, { seit: number; rot: boolean; ausschuss: boolean }>>;
  ausschuss: { tag: string; wuensche: Wunsch[] } | null;
  ausschussBestellt: boolean;
  erfuellt: Partial<Record<PartnerId, number[]>>;
  gefallen: Partial<Record<PartnerId, string[]>>;
  /** Wünsche, mit denen schon ein Gesetz bezahlt ist: Ohne eigene Mehrheit braucht jedes Gesetz einen neuen */
  verbraucht: Partial<Record<PartnerId, number>>;
  angebotTag: string | null;
  verhandlungSeit: number | null;
  vertrauen: { tag: string; absichtlich: boolean } | null;
  misstrauen: { tag: string } | null;
  wahltag: string | null;
  ausloeser: PartnerId | null;
  wahl: Bundeswahl | null;
  anrufe: { posten: string; gruppe: string; ab: number }[];
  drohungen: { posten: string }[];
  klagen: Klage[];
  abstimmungen: Abstimmung[];
  haushalt: 'offen' | 'gescheitert' | 'beschlossen';
  land: Record<LandId, Land>;
  volk: VolkStand;
  /** Das Spiel begann erst nach der Wahl in diesem Land, mit dem echten Ergebnis */
  direkt: LandId | null;
  denkpause: boolean;
  /** Stand der Regeln, mit dem das Spiel begann, siehe REGELN in jahr.ts. 0: vor dem 31.12.2026 */
  regeln: number;
  geld: GeldStand;
  /** der Scherz mit der Kaffeekasse. muenzen in Tausendsteln */
  /** dein Draht zu den Parteien, 0 bis 5 */
  netz: Partial<Record<PartnerId, number>>;
  /** wer sich in den übersprungenen Wochen gemeldet hat und noch auf eine Antwort wartet, und was du schon gehört hast */
  hinter: { id: string; tag: string; von: string }[]; gehoert: string[];
  treffenTag: string | null;
  bitcoin: { ebene: EtatEbene; tag: string; euro: number; muenzen: number; verkauft: { tag: string; euro: number } | null } | null;
  /** so viele Vorlagen hast du an diesem Tag schon beschlossen */
  vorlagen: { tag: string; n: number };
  /** zuletzt Druck auf dem Blatt gemacht */
  druckTag: string | null;
  /** Zwischenbild nach der Wahl in Baden-Württemberg: `weiter` führt in den April */
  zwischenbild: boolean;
  sprung: Sprung | null;
  /** neu seit dem letzten Morgen */
  meldungen: Meldung[];
  chronik: Meldung[];
  /** was die letzte Antwort im Spieljahr bewirkt hat, für die Anzeige danach */
  letzte: { pfad: string; vorhaben: string[]; partner: Partial<Record<PartnerId, number>>; gruppen: Zahlen; laender: Zahlen; druck: Zahlen; geld2012: number } | null;
}

export type JahrAktion =
  | Aktion
  | { a: 'platz'; platz: Platz }
  /** Anruf am Morgen beantworten */
  | { a: 'anruf'; posten: string; wahl: 'erklaeren' | 'nachbessern' | 'auflegen' }
  | { a: 'drohung'; posten: string; wahl: 'nachgeben' | 'bedingung' | 'hart' }
  /** im Koalitionsausschuss */
  | { a: 'wunsch'; partner: PartnerId; antwort: WunschAntwort }
  /** ohne eigene Mehrheit: einer anderen Partei einen Wunsch erfüllen, einmal am Tag */
  | { a: 'angebot'; an: PartnerId }
  /** Gespräch in den Wochen dazwischen. Wer nicht antwortet, hat es überhört */
  | { a: 'hinter'; id: string; wahl: string }
  /** vertraulich mit einer Partei reden, einmal am Tag */
  | { a: 'treffen'; an: PartnerId }
  /** neue Mehrheit im selben Bundestag, auch noch kurz nach einer verlorenen Vertrauensfrage */
  | { a: 'mehrheit'; mit: 'schwarz_gelb' | 'schwarz_rot' | 'schwarz_gruen' }
  /** den Ländern die Hälfte ihres Ausfalls ersetzen */
  | { a: 'ausgleich'; posten: string }
  /** Regler im Haushalt: Posten → Prozent gegenüber echt. In der Opposition und als Beratung ist es ein Antrag */
  | { a: 'etat'; ebene: EtatEbene; plan: Zahlen; /** nur im Land: wo Kredit (plus) oder Tilgung (minus) stehen soll, Mio. Euro */ kredit?: number }
  /** die Kaffeekasse der Regierung, genau einmal */
  | { a: 'bitcoin'; ebene: EtatEbene; tu: 'kaufen' | 'verkaufen' }
  /** eine Vorlage zu Subventionen und Steuern, direkt vom Blatt */
  | { a: 'blatt'; subvention?: { id: string; hebel: HebelId; um?: number }[]; steuer?: { id: string; stufe: number }[]; weg?: string[] }
  /** ohne Amt im Bund: öffentlich Druck auf einen Posten machen. um: 1 mehr, -1 weniger */
  | { a: 'druck'; posten: string; um: 1 | -1 }
  /** Dauerauftrag für einen Topf */
  | { a: 'verteile'; topf: TopfId; plan: Zahlen; kampagne?: { posten: string; um: 1 | -1 } }
  /** einmal aus dem Ersparten geben */
  | { a: 'gib'; topf: TopfId; ziel: string; betrag: number; kampagne?: { posten: string; um: 1 | -1 } };

/** Der Spielstand des Jahres. Eine Partei steht nie darin. */
export interface JahrProtokoll { fassung: string; fragen?: string; rolle: JahrRolle; tempo: Tempo; /** Beginn gleich nach der Wahl in diesem Land, mit dem echten Ergebnis */ start?: LandId; /** Hält nach einer verlorenen Vertrauensfrage an, damit man die Neuwahl noch abwenden kann. Stände vor dem 30.12.2026 haben das nicht und springen weiter wie damals */ denkpause?: boolean; /** Stand der Regeln beim Beginn. Fehlt in Ständen vor dem 31.12.2026: Sie laufen weiter wie damals, auch mit den Fehlern von damals */ regeln?: number; aktionen: JahrAktion[] }
export type AusgangId = 'schwarz_gelb' | 'schwarz_rot' | 'schwarz_gruen' | 'minderheit' | 'rot_gruen_gelb' | 'neuwahl' | 'wahlkampf' | 'vorlaeufig' | 'opposition';
export type { Gebiet };
