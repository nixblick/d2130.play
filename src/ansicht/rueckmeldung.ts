/**
 * Rückmeldung aus dem Spiel. Wohin sie geht, steht nicht hier, sondern kommt beim Bauen aus zwei Angaben:
 * VITE_ZETTEL (https-Adresse eines Dienstes, der Zettel ohne Konto annimmt) und VITE_RUECKMELDUNG (besitzer/repo auf GitHub).
 * Ohne VITE_ZETTEL öffnet sich ein fertiger Eintrag auf GitHub, ohne beides gibt es den Zettel als Datei.
 */
const repo: string = import.meta.env.VITE_RUECKMELDUNG ?? '', dienst: string = import.meta.env.VITE_ZETTEL ?? '';
export const REPO = /^[\w.-]+\/[\w.-]+$/.test(repo) ? repo : null;
export const DIENST = /^https:\/\/[\w.-]+\/[\w./-]+$/.test(dienst) ? dienst : null;

export interface Zettel { lob: boolean; text: string; wo: string; bild: string | null }
/** Was der Dienst bekommt. Er nimmt nur JPEG und höchstens 1,5 MB, ein größeres Bild bleibt weg */
export function post(z: Zettel) {
  const text = z.text.trim(), titel = [...(text.split('\n')[0] || 'Ohne Worte, siehe Bild')].slice(0, 70).join('');
  const passt = z.bild?.startsWith('data:image/jpeg;base64,') && z.bild.length < 1_900_000;
  return { kind: 'feedback', typ: z.lob ? 'lob' : 'kritik', titel, text, zustand: z.wo, ...(passt ? { bild: z.bild! } : {}) };
}
/** ok: angekommen. voll: heute oder von hier schon zu viele. weg: nicht angekommen */
export async function schicke(ziel: string, z: Zettel): Promise<'ok' | 'voll' | 'weg'> {
  try {
    const a = await fetch(ziel, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(post(z)), signal: AbortSignal.timeout(25_000), credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (a.status === 429) return 'voll';
    return a.ok && (await a.json()).ok === true ? 'ok' : 'weg';
  } catch {
    return 'weg';
  }
}

/** GitHub nimmt nur Adressen bis zu einer gewissen Länge an, die Zahl ist vorsichtig gewählt */
const GRENZE = 7000;
/**
 * Adresse, die GitHub mit ausgefülltem Eintrag öffnet. Abschicken muss man dort selbst.
 * null, wenn der Text zu lang ist. Die Liste der Flächen fällt vorher weg.
 */
export function issueLink(repo: string, lob: boolean, text: string, wo: string, flaechen: string): string | null {
  const sauber = text.trim(), erste = sauber.split('\n')[0]!, kurz = [...erste].slice(0, 70).join('');
  const baue = (mehr: string) => {
    const q = new URLSearchParams({ title: `${lob ? 'Lob' : 'Kritik'}: ${kurz}`, body: `${sauber}\n\n---\n${wo}${mehr}` });
    return `https://github.com/${repo}/issues/new?${q}`;
  };
  return [baue(`\n\n<details><summary>Was gerade auf dem Bildschirm lag</summary>\n\n\`\`\`\n${flaechen}\n\`\`\`\n</details>`), baue('')].find((l) => l.length <= GRENZE) ?? null;
}
