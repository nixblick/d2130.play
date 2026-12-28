import type { Inhalte } from '../regeln/typen';
import { fragen, fragenVersion, register, themen } from './fragen';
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
