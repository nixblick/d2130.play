import { spiele, TAGE } from '../regeln/spiel';
import type { Inhalte, Protokoll } from '../regeln/typen';

/** Was am Handy gelesen und weggeräumt ist, gehört zum Spielstand, ändert aber nichts am Spiel und steht deshalb nicht im Protokoll. */
export interface Handystand { gelesen: string[]; weg: string[] }
export interface Stand extends Partial<Handystand> { platz: string; zeit: number; tag: string; protokoll: Protokoll }
export const PLAETZE = ['1', '2', '3', '4', '5'];

const oeffne = () =>
  new Promise<IDBDatabase>((gut, schlecht) => {
    const a = indexedDB.open('game-d2130', 1);
    a.onupgradeneeded = () => a.result.createObjectStore('staende', { keyPath: 'platz' });
    a.onsuccess = () => gut(a.result);
    a.onerror = () => schlecht(a.error);
  });
async function mit<X>(modus: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<X>): Promise<X> {
  const db = await oeffne();
  try {
    return await new Promise<X>((gut, schlecht) => {
      const t = db.transaction('staende', modus), a = f(t.objectStore('staende'));
      t.oncomplete = () => gut(a.result);
      t.onerror = t.onabort = () => schlecht(t.error);
    });
  } finally {
    db.close();
  }
}
export const speichere = (s: Stand) => mit('readwrite', (o) => o.put(s));
export const alleStaende = () => mit<Stand[]>('readonly', (o) => o.getAll());

/** Liest einen fremden Spielstand vorsichtig: Er zählt nur, wenn er sich von Anfang bis Ende nachspielen lässt. */
export function pruefe(text: string, inhalte: Inhalte): Protokoll {
  if (text.length > 500_000) throw new Error('Die Datei ist zu groß für einen Spielstand.');
  let p: Protokoll;
  try {
    p = JSON.parse(text) as Protokoll;
  } catch {
    throw new Error('Das ist kein Spielstand.');
  }
  if (!p || !Array.isArray(p.aktionen) || !Object.hasOwn(TAGE, p.tempo) || !['mensch', 'gewerkschaft', 'umwelt'].includes(p.rolle)) throw new Error('Das ist kein Spielstand.');
  if (p.fassung !== inhalte.fassung) throw new Error('Dieser Spielstand ist aus einer älteren Fassung. Seitdem haben sich die Regeln geändert, er lässt sich nicht weiterspielen.');
  try {
    spiele(p, inhalte);
  } catch {
    throw new Error(p.fragen === inhalte.fragenVersion ? 'Der Spielstand ist beschädigt.' : 'Die Fragen haben sich seitdem zu stark geändert.');
  }
  return p;
}

export function alsDatei(name: string, inhalt: string, art = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([inhalt], { type: art }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
