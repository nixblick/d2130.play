export type Presse = 'nur_mit' | 'nur_ohne';
export interface Wirkung {
  werte?: Record<string, number>; wahl?: Record<string, Record<string, number>>;
  atom?: number; koalition?: number; nachahmer?: number; presse?: number; akku?: number; familie?: number; beliebt?: number; rueckhalt?: number;
}
export interface Antwort {
  id: string; text: string; folge: string; rueckblick?: string; handlung?: string; fuer?: string[]; echt?: true;
  klang?: 'laut' | 'kompromiss' | 'ruhig'; presse?: Presse; braucht?: { merkmal: string; sonst: string }; spart?: number;
  wirkung?: Wirkung; merkt?: string[]; weiter?: Runde; warum?: string; quelle?: string;
  spaeter?: { wert: string; gebiet?: string; staerke: number; nach_jahren: number; form: string; jahre?: number }[];
}
export interface Runde { satz: string; zwischenruf?: string; antworten: Antwort[] }
export interface Frage extends Runde {
  id: string; titel: string; reife: 'entwurf' | 'probe' | 'gut'; thema: string; gebiet: string; ort: string; fuer: string[]; presse?: Presse;
  zeit: { von: string; bis: string; stunden: number; art?: 'wartet' | 'heute' | 'sonst'; frist?: true; wieder?: number };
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
