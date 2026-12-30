import type { Frage, Presse } from '../fragen/logik.js';
import type { Hintergespraech, Jahr, JahrRegister, JahrWirkung, LandWirkung } from './jahr-typen';
/** Der Vertrag zwischen Regeln, Inhalten und Ansicht. Alle Zahlen sind ganze Zahlen (Zehntel oder Prozent). */
export type Rolle = 'mensch' | 'gewerkschaft' | 'umwelt';
/** Nach der Wahl in Sachsen-Anhalt bietet dir jemand ein Amt an. Es gilt nur dort, sonst bleibst du in deiner Rolle. */
export type Amt = 'regierung' | 'opposition' | 'beratung' | 'frei';
export type Tempo = 'zuegig' | 'normal' | 'ausfuehrlich';
export type Farbe = 'energie' | 'verkehr' | 'soziales' | 'geld' | 'wahl';
export type Gebiet = 'bund' | 'bw' | 'st';
/** Deine Chefsache in einer Landesregierung. Dort wirken deine Entscheidungen stärker */
export type Ressort = Exclude<Farbe, 'wahl'>;
export type LevelId = 'demokratie' | 'luft' | 'klima' | 'wohlstand' | 'zusammenhalt' | 'finanzen';
/** Parteien heißen im Code nach ihrer Farbe. Die Namen stehen in den Einstellungen. */
export type Partei = 'schwarz' | 'rot' | 'gruen' | 'gelb' | 'dunkelrot' | 'braun' | 'andere';
export type Wahlwerte = Partial<Record<Partei, number>>;

/** Wie eine Antwort klingt. Danach richtet sich der Umgangston */
export type Tonfall = 'laut' | 'kompromiss' | 'ruhig';

export interface Wirkung {
  /** Zehntel eines Levelpunkts */
  level?: Partial<Record<LevelId, number>>;
  /** Zehntelprozentpunkte */
  bw?: Wahlwerte;
  st?: Wahlwerte;
  atom?: number;
  koalition?: number;
  nachahmer?: number;
  presse?: number;
  akku?: number;
  /** Familie und Freunde */
  nah?: number;
  beliebt?: number;
  /** Rückhalt der Koalition, zählt nur mit Regierungsamt */
  rueckhalt?: number;
  art?: Tonfall;
  /** wird aus `art` gerechnet: plus macht den Ton rauer */
  ton?: number;
  merke?: string[];
  /** nur im Spieljahr: Geld, Partner, Gruppen, Länder. Rechnet jahr.ts, der Testmonat kennt es nicht */
  jahr?: JahrWirkung;
  /** nur im Spieljahr: Landeskasse und Volksabstimmung. Rechnet land.ts */
  land?: LandWirkung;
}

export interface Antwort {
  /** bleibt gleich, auch wenn sich der Text ändert. Im Spielstand steht diese Kennung */
  id: string;
  t: string;
  /** was die Antwort ungefähr bedeutet */
  f: string;
  /** Rückblick in einem Satz */
  r?: string;
  w: Wirkung;
  /** ohne dieses Merkmal gesperrt, mit Begründung */
  braucht?: { merkmal: string; sonst: string };
  /** geht nur mit oder nur ohne Presse */
  presse?: Presse;
  /** nur für diese Rollen, sonst für alle, die das Thema sehen */
  fuer?: string[];
  /** wird beschlossen statt besprochen: geht nur mit Rückhalt der Koalition */
  beschluss?: boolean;
  /** gesparte Minuten: Der Feierabend beginnt früher */
  spart?: number;
  /** Was sie kostet, immer minus. Gilt nur in Spielen, die ab Fassung 0.13.0 der Fragen begannen */
  preis?: Partial<Record<LevelId, number>>;
  /** entspricht dem echten Verlauf und verändert deshalb nichts */
  echt?: boolean;
  /** führt in eine zweite Runde */
  weiter?: Runde;
}

export interface Runde {
  satz: string;
  /** Zwischenruf der Reporterin, nur wenn sie dabei ist */
  presse?: string;
  zweite?: boolean;
  /** Wo das Gespräch stattfindet. Davon hängt ab, in welcher Rolle du dort bist */
  gebiet?: Gebiet;
  antworten: Antwort[];
}

export interface Thema extends Omit<Runde, 'presse'> {
  id: string;
  /** Rollen, die dieses Thema sehen */
  fuer: string[];
  /** das Gespräch findet nur mit oder nur ohne Presse statt */
  presse?: Presse;
  /** Zwischenruf der Reporterin */
  ruf?: string;
  /** was in Wirklichkeit geschah */
  hintergrund?: { geschehen: string; quellen?: string[] };
  farbe: Farbe;
  titel: string;
  ort: string;
  gebiet: Gebiet;
  std: number;
  /** worum es geht, in Alltagssprache */
  worum?: string;
  /** ganze Tage, zum Beispiel 2011-03-11 */
  von: string;
  bis: string;
  /** zeitlose Alltagsfrage: im Spieljahr bis dahin offen */
  laenger?: string;
  /** Alltagsfrage: Auch mit Amt hörst du sie, dann als ganz normaler Mensch */
  alltag?: true;
  /** nur in Spielen, die ab dieser Fassung der Fragen begannen, siehe standNr */
  seit?: number;
  art: 'wartet' | 'heute' | 'sonst';
  figur: string;
  rolle: string;
  lage: string;
  /** liegt mit Frist auf deinem Tisch: Verstreicht sie, wird es schlechter */
  frist: boolean;
  liegen: { t: string; w: Wirkung };
  /** kommt nach so vielen Spieltagen wieder */
  wieder?: number;
}

export interface Privat {
  /** nur an stillen Tagen */
  still?: boolean;
  id: string;
  titel: string;
  std: number;
  akku: number;
  /** Gewinn für Familie und Freunde, fällt weg, wenn die Presse dabei ist */
  nah: number;
  ohne: string;
  mit: string;
  w?: Wirkung;
}

/** Beitrag auf der Kurzvideo-Plattform, einer je Abend */
export interface Beitrag {
  id: string;
  t: string;
  r: string;
  beliebt: number;
  nah: number;
}

export interface Nachricht {
  id: string;
  von: string;
  app: 'nachrichten' | 'schlagzeilen' | 'kurzvideos';
  text: string;
  ab: string;
  bis: string;
  teil: 0 | 1 | 2 | 3;
  wenn?: string;
  nicht?: string;
  /** nur, wer eins dieser Ämter hat */
  amt?: Amt[];
  /** wo dieses Amt liegt, sonst in Sachsen-Anhalt */
  gebiet?: 'bw';
  /** nur in diesen Tempi, sonst in allen */
  tempo?: Tempo[];
  /** die Frage, um die es hier geht */
  frage?: string;
  /** `wie`: So viel wie diese Antwort auf `frage`, die erste, die deine Rolle geben darf. Damit ist sie erledigt. `hin`: Dafür muss man einen Termin machen */
  antworten?: { t: string; r: string; w?: Wirkung; wie?: string[]; hin?: true }[];
}

export interface Ereignis {
  id: string;
  tag: string;
  titel: string;
  text: string;
  still?: boolean;
  quelle?: string;
}

export interface Quelle {
  id: string;
  herausgeber: string;
  titel: string;
  datum: string;
  link: string;
  abruf: string;
}

export interface Inhalte {
  fassung: string;
  /** Stand der Fragen aus d2130.fragen */
  fragenVersion: string;
  /** die Fragen im Original, mit Folgefragen und Bedingungen */
  fragen: Frage[];
  /** Tage, an denen der Humor schweigt */
  stilletage: { von: string; bis: string }[];
  themen: Thema[];
  privat: Privat[];
  beitraege: Beitrag[];
  nachrichten: Nachricht[];
  ereignisse: Ereignis[];
  quellen: Quelle[];
  /** Register des Spieljahrs, fehlt im Testmonat */
  jahr?: JahrRegister;
  /** Gespräche in den Wochen dazwischen, nur im Spieljahr */
  hinter?: Hintergespraech[];
}

export type Aktion =
  | { a: 'rolle'; rolle: Rolle }
  /** Antwort auf den Anruf nach der Wahl. „frei“ ist auch der Rücktritt */
  | { a: 'amt'; amt: Amt; /** Fehlt es, ist Sachsen-Anhalt gemeint, wie in allen älteren Ständen */ gebiet?: 'bw'; ressort?: Ressort }
  | { a: 'beginne'; termine: string[]; privat: string | null; presse: boolean; /** Kommt die Presse auch zum Privaten mit? Fehlt in älteren Ständen, dann gilt `presse`. */ presseAbend?: boolean }
  /** Kennung der Antwort */
  | { a: 'antwort'; wahl: string }
  /** `fertig`: Die Antwort erledigt auch die Frage, um die es geht. Fehlt in Ständen bis Fassung 8, dort blieb sie liegen */
  | { a: 'handy'; id: string; wahl: number; fertig?: true }
  /** ein Thema abends per Nachricht erledigen */
  | { a: 'nachholen'; id: string; wahl: string; fertig?: true }
  | { a: 'post'; id: string }
  | { a: 'weiter' }
  | { a: 'schlafen'; handyAus: boolean };

export interface Protokoll {
  fassung: string;
  /** Stand der Fragen, mit dem das Spiel begann */
  fragen?: string;
  rolle: Rolle;
  tempo: Tempo;
  aktionen: Aktion[];
}

/** Was eine Antwort neben den Leveln verschiebt: Parteien vor den Wahlen, Atomausstieg, Regierung in Magdeburg */
export interface Verschiebung {
  parteien: { gebiet: 'bw' | 'st'; partei: Partei; auf: boolean }[];
  atom: number;
  koalition: number;
  ton: number;
  /** was es dich selbst kostet oder dir bringt */
  du: Du;
}

export interface Du {
  akku: number;
  nah: number;
  beliebt: number;
  presse: number;
  rueckhalt: number;
}

export interface Folge {
  tag: string;
  thema: string;
  titel: string;
  ort: string;
  gebiet: Gebiet;
  rueckblick: string;
  gut: LevelId[];
  schlecht: LevelId[];
  echt?: boolean;
  /** abends per Nachricht statt in einem Termin */
  handy?: boolean;
  mehr?: Verschiebung;
  /** Was es den Parteien wirklich brachte, in Zehntelpunkten. Fehlt, wenn es keine Wahl betraf */
  stimmen?: { bw: Wahlwerte; st: Wahlwerte };
}

export type AtomAntwort = 'moratorium' | 'aus' | 'pruefen';
export interface Wahlergebnis {
  werte: Record<Partei, number>;
  sitze: Partial<Record<Partei, number>>;
  regierung: Partei[];
}

/** Stand zu Beginn einer Woche, damit die Sendung am Sonntag vergleichen kann */
export interface Wochenstand {
  level: Record<LevelId, number>;
  bw: Record<Partei, number>;
  st: Record<Partei, number>;
  beliebt: number;
  ton: number;
}
/** Die Sendung am Sonntagabend */
export interface Sendung {
  sonntag: string;
  vorher: Wochenstand;
  nachher: Wochenstand;
  folgen: Folge[];
  liegen: { thema: string; t: string }[];
  ereignisse: string[];
}

export interface Zustand {
  rolle: Rolle;
  /** null: noch hat niemand gefragt, oder du hast noch nicht geantwortet */
  amt: Amt | null;
  /** nur im Spieljahr: Das Amt liegt in Stuttgart. Fehlt es, liegt es in Magdeburg */
  amtGebiet?: 'bw';
  /** Rückhalt der Koalition, 0 bis 100 */
  rueckhalt: number;
  tempo: Tempo;
  /** Fassung der Fragen, mit der das Spiel begann, siehe standNr. Fehlt vor 0.13.0: Dort bleibt alles, wie es war */
  stand?: number;
  tagNr: number;
  tag: string;
  phase: 'planen' | 'termin' | 'privat' | 'abend' | 'ende';
  /** Arbeitsminuten, die vom Tag übrig sind. Das Handy zählt hier nicht. */
  rest: number;
  presseHeute: boolean;
  /** Presse beim Privaten */
  presseAbend: boolean;
  ohnePresseSerie: number;
  plan: string[];
  stelle: number;
  /** `lage` steht da, wenn die Vorgeschichte die Szene verändert */
  runde: (Runde & { lage?: string }) | null;
  privatHeute: string | null;
  /** Minuten Feierabend, die übrig sind */
  abend: number;
  /** davon am Handy verbracht */
  amHandy: number;
  gepostet: string | null;
  /** Familie und Freunde, 0 bis 100 */
  nah: number;
  /** Umgangston, 0 sachlich bis 100 vergiftet */
  ton: number;
  /** Beliebtheit, 0 bis 100 */
  beliebt: number;
  level: Record<LevelId, number>;
  presse: number;
  akku: number;
  bw: Record<Partei, number>;
  st: Record<Partei, number>;
  atom: number;
  koalition: number;
  nachahmer: number;
  merkmale: string[];
  gespielt: Record<string, number>;
  /** Frage → Pfad der gegebenen Antwort, zum Beispiel e07 → e07.aus.kohle. Daran hängen die Folgefragen */
  antworten: Record<string, string>;
  /** wie oft ein wiederkehrendes Thema schon dran war */
  male: Record<string, number>;
  /** abends per Nachricht beantwortet: hält die Frist, das Thema bleibt aber auf dem Tisch */
  geschrieben: Record<string, number>;
  folgen: Folge[];
  /** die zwölf dringendsten Themen von heute */
  tisch: string[];
  /** wie oft ein Thema schon liegen geblieben ist */
  druck: Record<string, number>;
  /** Was seit gestern schlechter wurde, weil es liegen blieb */
  liegen: { thema: string; t: string }[];
  handyFertig: Record<string, number>;
  /** läuft gerade die Woche: Stand am Anfang und was seither liegen blieb */
  woche: { ab: string; stand: Wochenstand; liegen: { thema: string; t: string }[]; ereignisse: string[] };
  /** Sendung vom letzten Sonntag, nur am Morgen danach gesetzt */
  sendung: Sendung | null;
  ereignisse: string[];
  atomAntwort: AtomAntwort | null;
  wahlSt: Wahlergebnis | null;
  wahlBw: Wahlergebnis | null;
  /** nur im Spieljahr 2011 */
  jahr?: Jahr;
}
