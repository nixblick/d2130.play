/**
 * Rückmeldung als Eintrag auf GitHub. Welches Repo, steht nicht hier, sondern kommt beim Bauen aus VITE_RUECKMELDUNG
 * (Form: besitzer/repo). Fehlt es, gibt es nur den Zettel als Datei.
 */
const ziel: string = import.meta.env.VITE_RUECKMELDUNG ?? '';
export const REPO = /^[\w.-]+\/[\w.-]+$/.test(ziel) ? ziel : null;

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
