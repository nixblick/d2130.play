/** Deine Leute: wer zu welchem Feierabend gehört und was dann in der Sprechblase steht. „Schlafen“ gehört niemandem */
export type Wer = 'mama' | 'oma' | 'schatz' | 'kind' | 'freunde';
export const LEUTE: Wer[] = ['mama', 'oma', 'schatz', 'kind', 'freunde'];
export const WER_WILL: Record<string, [wer: Wer, ruft: string]> = {
  essen: ['schatz', 'Essen, nur wir zwei?'],
  benefiz: ['oma', 'Kommst du mit zum Hospiz?'],
  zoo: ['kind', 'Der Eisbär hat Geburtstag!'],
  fussball: ['freunde', 'Stehplatz, heute?'],
  eltern: ['schatz', 'Heute ist Elternabend!'],
  wandern: ['freunde', 'Raus hier, ohne Handy!'],
  mama: ['mama', 'Du warst lange nicht da.'],
  chor: ['oma', 'Der Chor zählt auf dich.'],
  zuhause: ['oma', 'Schön, dass du anrufst.'],
};
export type Laune = 'froh' | 'gut' | 'traurig';
/** Unter 40 lädt auch der Akku nachts nur halb, siehe schlafe() in regeln/spiel.ts */
export const launeVon = (nah: number): Laune => (nah < 40 ? 'traurig' : nah < 65 ? 'gut' : 'froh');
