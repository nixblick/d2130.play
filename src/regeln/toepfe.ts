import { druecke, druckGrund } from './etat';
import type { JZ } from './jahr-kern';
import type { GeldPost, GeldStand, GeldWirkung, JahrAktion, JahrRegister, Topf, TopfId, Ziel } from './jahr-typen';
import { amtVon } from './land';
import { tagPlus } from './jahr-wahl';
import { grenze, istStill, LEVEL } from './spiel';

/** So viele Tage muss man vor dem ersten Zahltag dabei sein */
export const EINARBEITEN = 7;

/**
 * Geld lenken in jeder Rolle, nur im Spieljahr: Gehalt, Verbandskasse, Parteikasse, Stiftung.
 * Am Monatsersten kommt Geld, dein Dauerauftrag verteilt es, der Rest bleibt auf dem Konto. Monate zählen nach dem Kalender,
 * das Tempo ändert also nichts. Wer nichts verteilt, verändert nichts. Beschreibung: docs/geld-lenken.md
 */
export const geldAnfang = (): GeldStand => ({ toepfe: {}, gegeben: {}, marken: {}, kampagne: null, pannen: 0, post: [] });
/** Als wer du bezahlt wirst: Landesamt vor Bund vor eigener Rolle */
export function geldRolle(z: JZ): string {
  const amt = amtVon(z);
  return amt ? 'landes' + amt.amt : z.jahr.bund ? 'bundes' + z.jahr.bund : z.rolle;
}
export const topfReg = (reg: JahrRegister, id: string) => reg.geld.toepfe.find((t) => t.id === id);
export const zielReg = (reg: JahrRegister, id: string) => reg.geld.ziele.find((t) => t.id === id);
export const meineToepfe = (z: JZ, reg: JahrRegister) => reg.geld.toepfe.filter((t) => t.einkommen[geldRolle(z)]);
/** Was im Monat übrig bleibt, nachdem alles Feste bezahlt ist */
export const frei = (reg: JahrRegister, topf: TopfId, rolle: string | null) => {
  const e = rolle && topfReg(reg, topf)!.einkommen[rolle];
  return e ? e.netto - e.fest : 0;
};
const melde = (z: JZ, p: GeldPost) => void z.jahr.geld.post.push(p);

/** Geld wirkt unabhängig vom Tempo, denn es kommt in jedem Tempo gleich oft */
function wirke(z: JZ, w: GeldWirkung) {
  for (const k of LEVEL) if (w[k]) z.level[k] = grenze(z.level[k] + w[k]!, 1000);
  for (const k of ['beliebt', 'nah', 'akku'] as const) if (w[k]) z[k] = grenze(z[k] + w[k]!, 100);
  if (w.rueckhalt && z.amt === 'regierung') z.rueckhalt = grenze(z.rueckhalt + w.rueckhalt, 100);
}
/** Gibt Geld an ein Ziel. Jede Marke löst nur einmal etwas aus, Hin- und Herschieben bringt also nichts. */
function gibAn(z: JZ, ziel: Ziel, betrag: number, tag: string) {
  const g = z.jahr.geld, vorher = g.gegeben[ziel.id] ?? 0, nachher = vorher + betrag;
  g.toepfe[ziel.topf]!.konto -= betrag;
  g.gegeben[ziel.id] = nachher;
  if (ziel.art === 'kampagne') {
    const punkte = Math.floor(nachher / ziel.je!) - Math.floor(vorher / ziel.je!);
    if (punkte && g.kampagne) druecke(z, g.kampagne.posten, g.kampagne.um, punkte);
    return;
  }
  // Bei Verbotenem ist die zweite Marke der Tag, an dem es auffliegt
  const marken = ziel.art === 'verboten' ? ziel.marken.slice(0, 1) : ziel.marken;
  for (let n = g.marken[ziel.id] ?? 0; n < marken.length && marken[n]!.ab <= nachher; n++) {
    g.marken[ziel.id] = n + 1;
    wirke(z, marken[n]!.wirkung);
    melde(z, { tag, art: 'marke', topf: ziel.topf, ziel: ziel.id, text: marken[n]!.text, gut: true });
  }
}
/** Verbotene Hilfe fliegt immer auf: spätestens am nächsten Monatsersten, zuletzt an Silvester. */
export function fliegtAuf(z: JZ, reg: JahrRegister, tag: string) {
  const g = z.jahr.geld;
  for (const ziel of reg.geld.ziele) {
    if (ziel.art !== 'verboten' || !g.gegeben[ziel.id] || (g.marken[ziel.id] ?? 0) >= ziel.marken.length) continue;
    const m = ziel.marken.at(-1)!, zurueck = g.gegeben[ziel.id]! * (m.strafe?.mal ?? 0), topf = m.strafe && g.toepfe[m.strafe.topf];
    g.marken[ziel.id] = ziel.marken.length;
    wirke(z, m.wirkung);
    if (topf) topf.konto -= zurueck;
    delete g.toepfe[ziel.topf]!.plan[ziel.id];
    melde(z, { tag, art: 'aufgeflogen', topf: m.strafe?.topf ?? ziel.topf, ziel: ziel.id, text: m.text, betrag: -zurueck, gut: false });
  }
}
const wohin = (reg: JahrRegister, plan: Record<string, number>) => Object.entries(plan).filter(([, v]) => v > 0).map(([id, v]) => [zielReg(reg, id)!, v] as const);
/** Der Dauerauftrag für einen Monat. Reicht das Konto nicht, bekommen die ersten Ziele alles und die letzten den Rest. */
function verteileMonat(z: JZ, reg: JahrRegister, id: TopfId, tag: string) {
  const t = z.jahr.geld.toepfe[id]!;
  t.verteilt = tag.slice(0, 7);
  for (const [ziel, v] of wohin(reg, t.plan)) {
    // Wo Druck nichts mehr bewegt, bleibt das Geld auf dem Konto
    if (ziel.art === 'kampagne' && (!z.jahr.geld.kampagne || druckGrund(z, reg, z.jahr.geld.kampagne.posten, z.jahr.geld.kampagne.um, tag))) continue;
    const da = Math.min(v, Math.max(0, t.konto));
    if (da) gibAn(z, ziel, da, tag);
  }
}
/** Neuer Zugang zu einem Topf. Nur zu Spielbeginn ist das Geld dieses Monats schon da, sonst kommt es am nächsten Monatsersten. */
export function oeffneToepfe(z: JZ, reg: JahrRegister, beginn = false) {
  const rolle = geldRolle(z), g = z.jahr.geld;
  for (const { id } of meineToepfe(z, reg)) {
    const t = g.toepfe[id];
    if (!t) g.toepfe[id] = { konto: beginn ? frei(reg, id, rolle) : 0, plan: {}, bezahlt: z.tag.slice(0, 7), verteilt: null, rolle, seit: beginn ? '' : z.tag };
    else if (!t.rolle) Object.assign(t, { rolle, seit: z.tag });
  }
  // Wer geht, ist raus. Kommt er zurück, zählt die Zeit von vorn
  const meine = meineToepfe(z, reg).map((x) => x.id);
  for (const [id, t] of Object.entries(g.toepfe) as [TopfId, Topf][]) if (!meine.includes(id)) t.rolle = null;
}
/**
 * Zahltag, je Topf und Monat genau einmal. Wer seit dem letzten Zahltag die Rolle gewechselt hat, bekommt für den angebrochenen Monat
 * das kleinere der beiden Einkommen. So lohnt es nicht, für einen Tag das Amt zu wechseln.
 */
export function zahltag(z: JZ, reg: JahrRegister, tag: string) {
  const g = z.jahr.geld, rolle = geldRolle(z), monat = tag.slice(0, 7);
  fliegtAuf(z, reg, tag);
  for (const [id, t] of Object.entries(g.toepfe) as [TopfId, Topf][]) {
    const e = topfReg(reg, id)!.einkommen[rolle];
    if (!e) {
      t.rolle = null;
      continue;
    }
    if (t.bezahlt >= monat) continue;
    const betrag = t.rolle === rolle ? frei(reg, id, rolle) : Math.min(frei(reg, id, rolle), frei(reg, id, t.rolle));
    t.bezahlt = monat;
    t.rolle = rolle;
    // Für eine Nacht vor dem Zahltag das Amt zu wechseln bringt nichts
    if (t.seit > tagPlus(tag, -EINARBEITEN)) continue;
    t.konto += betrag;
    melde(z, { tag, art: 'gehalt', topf: id, text: e.wovon, betrag, gut: true });
    verteileMonat(z, reg, id, tag);
    // Erst nach dem Dauerauftrag: Nur wer etwas zurücklegt, ist vorbereitet
    if (id === 'privat') panne(z, reg, tag);
  }
}
function panne(z: JZ, reg: JahrRegister, tag: string) {
  const g = z.jahr.geld, p = reg.geld.pannen[g.pannen], t = g.toepfe.privat!;
  if (!p || p.ab > tag) return;
  g.pannen++;
  const reicht = t.konto >= p.kosten;
  if (reicht) t.konto -= p.kosten;
  else wirke(z, p.wirkung);
  melde(z, { tag, art: 'panne', topf: 'privat', titel: p.titel, text: reicht ? p.da : p.ohne, ...(reicht && { betrag: -p.kosten }), gut: reicht });
}

// ---------- Handlungen ----------
type Verteile = Extract<JahrAktion, { a: 'verteile' }>;
type Gib = Extract<JahrAktion, { a: 'gib' }>;
function zielGrund(z: JZ, reg: JahrRegister, topf: TopfId, id: string, betrag: number, kampagne?: Verteile['kampagne']): string | null {
  const ziel = zielReg(reg, id), g = z.jahr.geld, schritt = topfReg(reg, topf)!.schritt;
  if (!ziel || ziel.topf !== topf) return 'Dieses Ziel gibt es nicht';
  if (!Number.isInteger(betrag) || betrag < 0 || betrag % schritt) return 'Dieser Betrag geht nicht';
  if (!betrag) return null;
  if (ziel.art === 'verboten' && (g.marken[id] ?? 0) >= ziel.marken.length) return 'Das ist schon einmal aufgeflogen, das macht niemand mehr mit';
  if (ziel.art !== 'kampagne') return null;
  const wo = kampagne ?? g.kampagne;
  if (!wo) return 'Such dir zuerst einen Posten für die Kampagne aus';
  return druckGrund(z, reg, wo.posten, wo.um);
}
function topfGrund(z: JZ, reg: JahrRegister, topf: TopfId): string | null {
  if (z.phase === 'ende') return 'Das Jahr ist vorbei';
  if (!['planen', 'abend'].includes(z.phase)) return 'Überweisen geht morgens oder abends, nicht zwischen zwei Terminen';
  if (topf !== 'privat' && istStill(z.tag)) return 'Heute ist ein stiller Tag, da gibt niemand Geld für Politik aus';
  return meineToepfe(z, reg).some((t) => t.id === topf) && z.jahr.geld.toepfe[topf] ? null : 'An diesen Topf kommst du gerade nicht heran';
}
export function verteileGrund(z: JZ, reg: JahrRegister, a: Verteile): string | null {
  const zu = topfGrund(z, reg, a.topf);
  if (zu) return zu;
  if (!a.plan || typeof a.plan !== 'object') return 'Dieser Plan geht nicht';
  if (a.kampagne && !Object.entries(a.plan).some(([id, v]) => v > 0 && zielReg(reg, id)?.art === 'kampagne')) return 'Für die Kampagne fehlt das Geld';
  for (const [id, v] of Object.entries(a.plan)) {
    const grund = zielGrund(z, reg, a.topf, id, v, a.kampagne);
    if (grund) return grund;
  }
  const summe = Object.values(a.plan).reduce((s, v) => s + v, 0), da = frei(reg, a.topf, geldRolle(z));
  return summe > da ? `So viel kommt im Monat nicht herein: ${summe} von ${da}` : null;
}
/** Stellt den Dauerauftrag. Ist dieser Monat noch nicht verteilt, fließt das Geld sofort. */
export function verteile(z: JZ, reg: JahrRegister, a: Verteile) {
  const t = z.jahr.geld.toepfe[a.topf]!;
  if (a.kampagne) z.jahr.geld.kampagne = { posten: a.kampagne.posten, um: a.kampagne.um };
  // Die Reihenfolge aus dem Register zählt, nicht die der Klicks
  t.plan = Object.fromEntries(reg.geld.ziele.filter((x) => a.plan[x.id]).map((x) => [x.id, a.plan[x.id]!]));
  if (t.verteilt !== z.tag.slice(0, 7) && Object.keys(t.plan).length) verteileMonat(z, reg, a.topf, z.tag);
}
export function gibGrund(z: JZ, reg: JahrRegister, a: Gib): string | null {
  const zu = topfGrund(z, reg, a.topf) ?? zielGrund(z, reg, a.topf, a.ziel, a.betrag, a.kampagne);
  if (zu) return zu;
  if (a.kampagne && zielReg(reg, a.ziel)!.art !== 'kampagne') return 'Das ist keine Kampagne';
  return !a.betrag ? 'Dieser Betrag geht nicht' : a.betrag > z.jahr.geld.toepfe[a.topf]!.konto ? 'So viel ist nicht auf dem Konto' : null;
}
export function gib(z: JZ, reg: JahrRegister, a: Gib) {
  if (a.kampagne) z.jahr.geld.kampagne = { posten: a.kampagne.posten, um: a.kampagne.um };
  gibAn(z, zielReg(reg, a.ziel)!, a.betrag, z.tag);
}

/** Was dein Geld 2011 ermöglicht hat, für das Schlussbild: je Ziel die höchste erreichte Marke. */
export function geldbild(z: JZ, reg: JahrRegister) {
  const g = z.jahr.geld;
  return {
    ziele: reg.geld.ziele.filter((x) => g.gegeben[x.id]).map((x) => ({ id: x.id, name: x.name, topf: x.topf, gegeben: g.gegeben[x.id]!, einheit: topfReg(reg, x.topf)!.einheit, text: x.marken[(g.marken[x.id] ?? 0) - 1]?.text ?? null, schlecht: x.art === 'verboten' })).sort((a, b) => Number(!!b.text) - Number(!!a.text)),
    konten: (Object.entries(g.toepfe) as [TopfId, Topf][]).map(([id, t]) => ({ id, name: topfReg(reg, id)!.name, einheit: topfReg(reg, id)!.einheit, konto: t.konto })),
  };
}
export type Geldbild = ReturnType<typeof geldbild>;
