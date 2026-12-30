import type { JahrRegister } from '../regeln/jahr-typen';
import { posten, steuer } from '../regeln/jahr-geld';
import { istStill, nachrichten } from '../regeln/spiel';
import type { Inhalte, Nachricht, Zustand } from '../regeln/typen';

/** Alles, was gerade im Handy liegt: die geschriebenen Nachrichten, im Spieljahr dazu Gruppen und Schlagzeilen aus dem Spielstand */
export function handypost(z: Zustand, inhalte: Inhalte, bus: boolean): Nachricht[] {
  const l = nachrichten(z, inhalte).filter((n) => bus || !n.id.startsWith('bus-'));
  return z.jahr && !istStill(z.tag) ? [...l, ...jahrpost(z, inhalte.jahr!), ...geldpost(z, inhalte.jahr!)] : l;
}
/** Bis zu sieben Tage liegen zwischen zwei Spieltagen, ohne dass es ein Sprung ist. Vom letzten Monatsersten: was auf dem Konto ankam und was dein Geld bewirkt hat. Mehrere Gehälter nach einem Sprung sind eine Nachricht */
function geldpost(z: Zustand, reg: JahrRegister): Nachricht[] {
  const seit = z.jahr!.sprung?.von ?? new Date(Date.parse(z.tag) - 8 * 864e5).toISOString().slice(0, 10);
  const alle = z.jahr!.geld.post.map((p, i) => ({ p, i })).filter(({ p }) => p.tag > seit && p.tag <= z.tag);
  return alle.flatMap(({ p, i }): Nachricht[] => {
    const t = reg.geld.toepfe.find((x) => x.id === p.topf)!, ziel = p.ziel && reg.geld.ziele.find((x) => x.id === p.ziel)?.name;
    if (p.art === 'gehalt' && alle.some((x) => x.i > i && x.p.art === 'gehalt' && x.p.topf === p.topf)) return [];
    const text = p.art === 'gehalt' ? `${p.topf === 'privat' ? 'Gehalt ist da' : 'Neues Geld ist da'}: ${p.betrag} ${t.einheit} sind übrig. Du entscheidest, wohin.` : `${p.titel ? `${p.titel}. ` : ''}${p.text}.`;
    return [{ id: `geld-${i}`, von: p.art === 'gehalt' ? (p.topf === 'privat' ? 'Deine Bank' : t.name) : (ziel ?? 'Zu Hause'), app: 'nachrichten', ab: p.tag, bis: z.tag, teil: 0, text }];
  });
}
function jahrpost(z: Zustand, reg: JahrRegister): Nachricht[] {
  const j = z.jahr!, ab = j.chronik.length - j.meldungen.length;
  return j.meldungen.flatMap((m, i): Nachricht[] => {
    // Die Kennung bleibt nach dem Laden dieselbe, sonst wäre Gelesenes wieder neu
    const n = { id: `jahr-${m.tag}-${ab + i}`, ab: z.tag, bis: z.tag, teil: 0 as const };
    const g = m.gruppe && reg.gruppen.find((x) => x.id === m.gruppe), um = m.posten && (posten(reg, m.posten) ?? steuer(reg, m.posten))?.name;
    if (g && ['demo', 'klage', 'drohung'].includes(m.art)) return [{ ...n, von: g.name, app: 'nachrichten', text: { demo: `${m.text}.${um ? ` Es geht um: ${um}.` : ''}`, drohung: `Dann eben woanders. Es geht um: ${um}.`, klage: m.text.startsWith('Das Gericht') ? `${m.text}.` : `Wir ziehen vor Gericht. Es geht um: ${um}.` }[m.art as 'demo'] }];
    return ['krach', 'rueckzug', 'neuwahl', 'koalition', 'gestrichen', 'zusage', 'druck', 'bremse', 'abstimmung', 'vertrauen'].includes(m.art) ? [{ ...n, von: '{blatt}', app: 'schlagzeilen', text: m.text + '.' }] : [];
  });
}
