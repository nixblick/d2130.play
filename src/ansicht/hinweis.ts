import { lager } from './lager.svelte';
import { TAGE, terminGrund, WAHL_BW } from '../regeln/spiel';
import type { Thema } from '../regeln/typen';
/** Die kurze Zeile unter einem Thema, am Zettel und an der Stecknadel dieselbe */
export function hinweis(t: Thema): string {
  const z = lager.z!, letzte = t.bis < (TAGE[z.tempo][z.tagNr + 1] ?? WAHL_BW);
  return terminGrund(t, lager.presse) ?? (t.frist ? (letzte ? 'Frist: heute letzte Gelegenheit' : `Frist bis ${Number(t.bis.slice(8))}. März`) : letzte ? 'nur noch heute' : t.art === 'sonst' ? 'entscheidet sonst das Land' : lager.folgt(t.id) ? 'Folge deiner Antwort' : 'wartet');
}
