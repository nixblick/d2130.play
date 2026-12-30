export type Presse = 'nur_mit' | 'nur_ohne';
export interface Wirkung {
  werte?: Record<string, number>; wahl?: Record<string, Record<string, number>>;
  atom?: number; koalition?: number; nachahmer?: number; presse?: number; akku?: number; familie?: number; beliebt?: number; rueckhalt?: number;
  // Nur im Spieljahr 2011, siehe docs/format.md
  abweichler?: number; partner?: Record<string, number>; gruppen?: Record<string, number>; laender?: Record<string, number>; druck?: Record<string, number>;
  /** Regieren in Baden-Württemberg, nur Fragen mit b */
  kasse?: number; etat?: Record<string, number>; volk?: { ja?: number; beteiligung?: number; quorum?: number; termin?: 'ansetzen' | 'absagen' };
  haushalt?: Record<string, number>; subvention?: { id: string; hebel: string; um?: number }[]; steuer?: { id: string; stufe: number }[];
}
export interface Antwort {
  id: string; text: string; folge: string; rueckblick?: string; handlung?: string; fuer?: string[]; echt?: true;
  klang?: 'laut' | 'kompromiss' | 'ruhig'; presse?: Presse; braucht?: { merkmal: string; sonst: string }; spart?: number;
  wirkung?: Wirkung; /** Kommt in Spielen ab Fassung 0.13.0 zu den Werten dazu, immer minus */ preis?: Record<string, number>; merkt?: string[]; weiter?: Runde; warum?: string; quelle?: string;
  spaeter?: { wert: string; gebiet?: string; staerke: number; nach_jahren: number; form: string; jahre?: number }[];
  // Nur im Spieljahr 2011, siehe docs/format.md
  zusage?: { an: string; faellig: string; text: string }; haelt?: string[]; schritt?: string;
}
export interface Runde { satz: string; zwischenruf?: string; antworten: Antwort[] }
export interface Frage extends Runde {
  /** Worum es geht, in Alltagssprache. Entwürfe haben das noch nicht */
  worum?: string;
  id: string; /** nur in Spielen, die mit dieser Fassung oder später begannen */ seit?: string; titel: string; reife: 'entwurf' | 'probe' | 'gut'; thema: string; gebiet: string; ort: string; fuer: string[]; presse?: Presse;
  zeit: { von: string; bis: string; laenger?: string; alltag?: true; stunden: number; art?: 'wartet' | 'heute' | 'sonst'; frist?: true; wieder?: number };
  folgt_auf?: string[]; nicht_nach?: string[]; auch_ohne_dich?: true; stille_tage?: true;
  person: { name: string; rolle: string; lage: string };
  varianten?: { nach: string[]; lage?: string; satz?: string; zwischenruf?: string }[];
  liegenlassen: { text: string; wirkung: Wirkung };
  hintergrund?: { geschehen: string; quellen?: string[] };
}
/** Der Stand, aus dem folgt, was gerade möglich ist. `antworten`: Frage → Pfad der gegebenen Antwort */
export interface Lage { tag: string; rolle: string; presse: boolean; antworten: Record<string, string>; merkmale: string[]; weichen?: Record<string, string>; /** aus stillSeit() */ still?: string | undefined }
export function stillSeit(stilletage: { von: string; bis: string }[], tag: string): string | undefined;
export function pfade(frage: Frage): { pfad: string; antwort: Antwort }[];
export function gegeben(fragen: Frage[], lage: Lage, pfad: string, ohneDich?: boolean): boolean;
export function fuerRolle(x: { fuer?: string[] }, rolle: string): boolean;
export function kommt(fragen: Frage[], frage: Frage, lage: Lage): boolean;
export function worte(fragen: Frage[], frage: Frage, lage: Lage): { lage: string; satz: string; zwischenruf?: string };
export function presseGrund(x: { presse?: Presse }, presse: boolean): string | null;
export function gesperrt(antwort: Pick<Antwort, 'presse' | 'braucht'>, lage: Pick<Lage, 'presse' | 'merkmale'>): string | null;
export function antwortenFuer<A extends { fuer?: string[] }>(runde: { antworten: A[] }, rolle: string): A[];
