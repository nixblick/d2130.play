import type { LevelId, Verschiebung } from '../regeln/typen';
/** Baustein „danach“: Vor der Antwort steht nur, was sie dich selbst kostet oder dir bringt. */
export const nurDu = (m: Verschiebung): { gut: LevelId[]; schlecht: LevelId[]; mehr: Verschiebung } =>
  ({ gut: [], schlecht: [], mehr: { ...m, parteien: [], atom: 0, koalition: 0, ton: 0 } });
