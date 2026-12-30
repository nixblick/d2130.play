import { lager } from './lager.svelte';
import { terminGrund } from '../regeln/spiel';
import { datum } from './namen';
import type { Thema } from '../regeln/typen';
/** Die kurze Zeile unter einem Thema, am Zettel und an der Stecknadel dieselbe */
export function hinweis(t: Thema): string {
  const letzte = (t.laenger && lager.jahr ? t.laenger : t.bis) < lager.naechster;
  return terminGrund(t, lager.presse) ?? (t.frist ? (letzte ? 'Frist: heute letzte Gelegenheit' : `Frist bis ${datum(t.bis).tag}`) : letzte ? 'nur noch heute' : t.art === 'sonst' ? 'entscheidet sonst das Land' : lager.folgt(t.id) ? 'Folge deiner Antwort' : 'wartet');
}
