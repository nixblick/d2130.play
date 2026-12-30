import type { Zukunft } from '../regeln/zukunft';
import { mio, mrd } from './namen';

/** Ein Satz zu einem Jahr der Vorausschau. Er hängt an der Rechnung, nicht am Zufall */
export function jahrText(f: Zukunft, i: number): string {
  const j = f.jahre[i]!, vor = f.jahre[i - 1], weniger = j.echt - j.schulden;
  if (!j.regler && !j.ertrag && !weniger) return 'Alles wie in echt. Dreh oben an etwas, dann bewegt sich hier das Bild.';
  if (!vor) return j.netto > 0 ? 'Im ersten Jahr bleibt etwas übrig. Im Finanzressort hängt jemand den Kontoauszug an die Wand.' : j.netto < 0 ? 'Das erste Jahr kostet. Bezahlt ist schon, gewachsen noch nichts.' : 'Das erste Jahr geht genau auf. Gewachsen ist noch nichts.';
  if (j.flut > 0) return `Im Juni kommt das große Hochwasser. Deine Deiche halten, das spart ${mio(j.flut)} Schaden.`;
  if (j.flut < 0) return 'Im Juni kommt das große Hochwasser. An den Deichen hattest du gespart.';
  if (vor.netto <= 0 && j.netto > 0) return 'Der Knick: Zum ersten Mal kommt in einem Jahr mehr herein, als deine Änderungen kosten.';
  if (vor.echt - vor.schulden <= 0 && weniger > 0) return 'Ab jetzt hat das Land weniger Schulden als in echt. Jemand rechnet es zur Sicherheit noch einmal nach.';
  if (j.netto > 0 && j.gebaut > 0) return `${mio(j.gebaut)} gehen in Sonne und Wind. Die Stromrechnung sinkt, und nächstes Jahr ist mehr übrig als dieses.`;
  if (j.netto > 0 && j.zinsen > 0 && j.zinsen >= j.ertrag) return `Die Bank bekommt ${mio(j.zinsen)} weniger als in echt. Dort heißt das ein schwieriges Jahr.`;
  if (j.netto > 0 && j.ertrag > 0) return `Was du 2011 angefangen hast, bringt jetzt ${mio(j.ertrag)} im Jahr.`;
  if (j.netto > 0) return j.ertrag < 0 ? `Es bleibt etwas übrig, aber das Sparen kostet inzwischen ${mio(-j.ertrag)} im Jahr: weniger Betriebe, weniger Steuern.` : 'Es bleibt jedes Jahr etwas übrig. Spektakulär ist das nicht, es hilft nur.';
  if (j.zinsen < 0 && -j.zinsen >= Math.max(0, j.ertrag)) return `Allein die Zinsen auf deine neuen Schulden kosten ${mio(-j.zinsen)} im Jahr. Dafür wurde noch keine Schule gestrichen. Noch.`;
  return j.ertrag > vor.ertrag ? `Es kostet noch, aber jedes Jahr weniger. Schon ${mio(j.ertrag)} kommen zurück.` : 'Es kostet jedes Jahr dasselbe, und zurück kommt wenig.';
}
/** Wie es ausgeht */
export const freiText = (f: Zukunft): string => {
  const e = f.jahre.at(-1)!, d = e.echt - e.schulden;
  const am = d > 0 ? `${d >= 1000 ? mrd(d) : mio(d)} weniger Schulden als in echt` : d < 0 ? `${-d >= 1000 ? mrd(-d) : mio(-d)} mehr Schulden als in echt` : 'Genau so viele Schulden wie in echt';
  return `${am}. ${f.frei ? `Geht es so weiter, ist ${f.frei} alles abbezahlt.` : 'Ganz schuldenfrei ist es so auch 2130 noch nicht.'}`;
};
