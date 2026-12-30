import { aktiv, minus, plus, posten, stationTag, stecktSchon, steuer, wertSteuer, wertSubvention } from './jahr-geld';
import { nimmZurueck, partnerName, pruefeKrise, stelleLevel, setzeEtat, wendeJahr, type JZ } from './jahr-kern';
import type { EtatEbene, HebelId, JahrAktion, JahrRegister, PartnerId, Regler } from './jahr-typen';
import { kopie } from './kopie';
import { amtVon, bucheLand, etatGeld, etatPosten, etatWirkung, landDiff, stelleLandweichen } from './land';
import { grenze, istStill, RUECKHALT_KNAPP } from './spiel';

/**
 * Regieren mit Reglern, nur im Spieljahr: der Haushalt im Bund und im Land, Subventionen und Steuern direkt vom Blatt.
 * Alles ist reine Spielmechanik ohne Zufall. Wer nichts anfasst, bekommt genau die echten Zahlen. Beschreibung: docs/geld-lenken.md
 */
/** So viele Vorlagen schafft man an einem Spieltag */
export const VORLAGEN = 3;
export const VORLAGE_AKKU = { grund: 4, regler: 2, posten: 3 };
/** Höchstens so viele Subventionen und Steuern in einer Vorlage */
export const VORLAGE_POSTEN = 5;
/** Ohne Regierungsamt im Land: ein Antrag, eine Zeile, eine Stufe, höchstens ein Erfolg im Monat */
export const ANTRAG = { akku: 10, beliebt: { opposition: 40, beratung: 30 } };

export { etatGeld, etatPosten, etatWirkung };
/** Wo ein Regler gerade steht, in Prozent gegenüber echt */
export const etatStand = (z: JZ, ebene: EtatEbene, id: string) => (ebene === 'bund' ? (aktiv(z.jahr, 'geld:etat.' + id)?.um ?? 0) : (z.jahr.land[ebene].etat[id] ?? 0));
const heute = (z: JZ) => (z.jahr.vorlagen.tag === z.tag ? z.jahr.vorlagen.n : 0);
export const vorlagenUebrig = (z: JZ) => VORLAGEN - heute(z);
/** Was für jede Vorlage gilt */
function vorlageGrund(z: JZ, akku: number): string | null {
  if (!['planen', 'abend'].includes(z.phase)) return 'Das geht morgens oder abends, nicht zwischen zwei Terminen';
  if (istStill(z.tag)) return 'Heute ist ein stiller Tag, da beschließt niemand etwas';
  if (heute(z) >= VORLAGEN) return `Heute sind schon ${VORLAGEN} Vorlagen durch, mehr schafft kein Kabinett`;
  if (z.akku < akku) return `Dafür fehlt dir die Kraft: ${akku} Akku nötig, du hast ${z.akku}`;
  return null;
}
function verbuche(z: JZ, akku: number) {
  z.jahr.vorlagen = { tag: z.tag, n: heute(z) + 1 };
  z.akku = grenze(z.akku - akku, 100);
}
/** Wer Krach hat, trägt nichts mit, was ihn etwas kostet. */
function krachGrund(z: JZ, reg: JahrRegister, partner: Partial<Record<PartnerId, number>>): string | null {
  const gegen = (Object.keys(z.jahr.krach) as PartnerId[]).find((p) => (partner[p] ?? 0) < 0);
  return gegen ? `Krach mit ${partnerName(reg, gegen)}: Von dort kommt gerade kein Ja zu etwas, das diese Partei etwas kostet` : null;
}
const summe = (l: Partial<Record<PartnerId, number>>[]) => plus(...l);
/** Nach der letzten Runde über den Haushalt 2012 bewegt kein Regler mehr etwas */
export const haushaltZu = (z: JZ, reg: JahrRegister, tag = z.tag) => (tag === z.tag && z.jahr.haushalt !== 'offen') || tag > stationTag(reg, z.tempo, reg.haushalt.stationen.find((s) => s.id === 'bereinigung')!);

// ---------- Regler ----------
type EtatAktion = Extract<JahrAktion, { a: 'etat' }>;
const geaendert = (z: JZ, reg: JahrRegister, a: EtatAktion) => Object.entries(a.plan).flatMap(([id, pct]) => {
  const p = etatPosten(reg, a.ebene, id);
  return p && etatStand(z, a.ebene, id) !== pct ? [[p, pct] as [Regler, number]] : [];
});
const borgt = (z: JZ, a: EtatAktion) => a.ebene !== 'bund' && a.kredit !== undefined && a.kredit !== z.jahr.land[a.ebene].kredit;
export function etatAkku(z: JZ, reg: JahrRegister, a: EtatAktion) {
  const amt = amtVon(z);
  return a.ebene !== 'bund' && amt && amt.amt !== 'regierung' ? ANTRAG.akku : VORLAGE_AKKU.grund + VORLAGE_AKKU.regler * (geaendert(z, reg, a).length + Number(borgt(z, a)));
}
/** Warum dieser Plan gerade nicht geht, sonst null */
export function etatGrund(z: JZ, reg: JahrRegister, a: EtatAktion): string | null {
  const { ebene } = a;
  if (!Object.hasOwn(reg.etats, ebene) || !a.plan || typeof a.plan !== 'object') return 'Diesen Haushalt gibt es nicht';
  for (const [id, pct] of Object.entries(a.plan)) if (!etatPosten(reg, ebene, id)?.stufen?.includes(pct)) return 'Diese Stufe gibt es nicht';
  const leiht = reg.etats[ebene].schulden.kredit;
  if (a.kredit !== undefined && (!leiht || !Number.isInteger(a.kredit) || a.kredit % leiht.schritt || Math.abs(a.kredit) > leiht.hoechstens)) return 'Diesen Kredit gibt es nicht';
  const neu = geaendert(z, reg, a), amt = amtVon(z);
  if (ebene === 'bund' ? z.jahr.bund !== 'regierung' : amt?.land !== ebene) return 'Dafür brauchst du dort ein Amt';
  if (!neu.length && !borgt(z, a)) return 'Es hat sich nichts geändert';
  const grund = vorlageGrund(z, etatAkku(z, reg, a));
  if (grund) return grund;
  if (ebene === 'bund') {
    if (haushaltZu(z, reg)) return 'Die letzte Runde ist vorbei, der Haushalt 2012 steht';
    return krachGrund(z, reg, summe(neu.map(([p, pct]) => minus(etatWirkung(p, pct).partner, etatWirkung(p, etatStand(z, 'bund', p.id)).partner))));
  }
  const l = z.jahr.land[ebene], d = landDiff(z, reg, ebene, neu, a.kredit), g = reg.etats[ebene].grenze!, um = d.kasse + d.kredit;
  if ((a.kredit ?? l.kredit) < 0 && l.kasse + um < 0) return d.kredit < 0 ? 'Abzahlen geht nur mit Geld, das übrig ist' : 'Dieses Geld hast du schon zum Abzahlen benutzt. Zahl weniger ab, dann geht es';
  if (um < 0 && l.kasse + um < -g) return `Der Landtag macht bei ${g} Millionen Euro Minus Schluss. Nimm irgendwo etwas weg, dreh an einer Steuer oder nimm Kredit auf`;
  if (amt!.amt === 'regierung') return d.rueckhalt < 0 && z.rueckhalt < RUECKHALT_KNAPP ? `Dafür fehlt dir der Rückhalt der Koalition: ${z.rueckhalt}, nötig sind ${RUECKHALT_KNAPP}` : null;
  if (borgt(z, a) || neu.some(([p]) => p.art === 'satz')) return 'Steuern und Kredit beschließt nur die Regierung';
  const [[p, pct]] = neu as [[Regler, number]], noetig = ANTRAG.beliebt[amt!.amt as 'opposition' | 'beratung'];
  if (neu.length > 1 || Math.abs(p.stufen!.indexOf(pct) - p.stufen!.indexOf(etatStand(z, ebene, p.id))) > 1) return 'Ein Antrag dreht einen Regler um eine Stufe';
  if (l.antrag === z.tag.slice(0, 7)) return 'Ein Antrag im Monat kommt durch, mehr gönnt dir die Regierung nicht';
  return z.beliebt < noetig ? `Dafür musst du beliebter sein: ${noetig} nötig, du hast ${z.beliebt}` : null;
}
/** Dreht Regler. Die Regierung beschließt, alle anderen im Landtag stellen einen Antrag. */
export function dreheRegler(alt: JZ, reg: JahrRegister, a: EtatAktion): JZ {
  const grund = etatGrund(alt, reg, a);
  if (grund) throw new Error('etat: ' + grund);
  const z = kopie(alt), neu = geaendert(z, reg, a);
  verbuche(z, etatAkku(alt, reg, a));
  if (a.ebene === 'bund') {
    for (const [p, pct] of neu) {
      const { level, partner, gruppen } = etatWirkung(p, pct), geld = etatGeld(p, pct);
      setzeEtat(z, reg, { id: p.id, name: p.name, um: pct, geld, voll: 'einmal' in p && p.einmal ? 0 : geld, level, partner, gruppen });
    }
    pruefeKrise(z, reg);
    return z;
  }
  const l = z.jahr.land[a.ebene], d = landDiff(z, reg, a.ebene, neu, a.kredit), regiert = z.amt === 'regierung';
  for (const [p, pct] of neu) {
    if (pct) l.etat[p.id] = pct;
    else delete l.etat[p.id];
    delete l.zugesagt[p.id];
  }
  bucheLand(z, reg, a.ebene, d.kasse, d.kredit);
  stelleLevel(z, d.level);
  z.beliebt = grenze(z.beliebt + d.beliebt, 100);
  if (regiert) z.rueckhalt = grenze(z.rueckhalt + d.rueckhalt, 100);
  else l.antrag = z.tag.slice(0, 7);
  stelleLandweichen(z);
  return z;
}

// ---------- Subventionen und Steuern direkt vom Blatt ----------
type BlattAktion = Extract<JahrAktion, { a: 'blatt' }>;
const zahl = (a: BlattAktion) => (a.subvention?.length ?? 0) + (a.steuer?.length ?? 0) + (a.weg?.length ?? 0);
export const blattAkku = (a: BlattAktion) => VORLAGE_AKKU.grund + VORLAGE_AKKU.posten * zahl(a);
/** Steht dieser Hebel an diesem Posten zur Wahl? */
const kenntHebel = (reg: JahrRegister, s: { id: string; hebel: HebelId; um?: number }) => {
  const p = posten(reg, s.id), h = reg.hebel.find((x) => x.id === s.hebel);
  return !!p && !!h && s.hebel !== 'behalten' && p.spiel.hebel.includes(s.hebel) && h.um.includes(s.um ?? 100);
};
export function blattGrund(z: JZ, reg: JahrRegister, a: BlattAktion): string | null {
  const j = z.jahr, n = zahl(a), ids = [...(a.subvention ?? []).map((s) => s.id), ...(a.steuer ?? []).map((s) => s.id), ...(a.weg ?? [])];
  if (j.bund !== 'regierung') return 'Das beschließt nur das Regierungsteam im Bund';
  if (haushaltZu(z, reg)) return 'Die letzte Runde ist vorbei, der Haushalt 2012 steht';
  if (!n || n > VORLAGE_POSTEN || new Set(ids).size !== n) return `In eine Vorlage passen 1 bis ${VORLAGE_POSTEN} Posten`;
  if ((a.subvention ?? []).some((s) => !kenntHebel(reg, s)) || (a.steuer ?? []).some((s) => !steuer(reg, s.id)?.stufen.some((x) => x.stufe === s.stufe && s.stufe))) return 'Diesen Hebel gibt es nicht';
  for (const id of ids) {
    const v = aktiv(j, id), in_ = stecktSchon(j, id);
    if (in_) return `Steckt schon in deiner Änderung bei „${steuer(reg, in_)!.name}“`;
    if (v?.stand === 'beschlossen') return 'Das hat der Bundestag schon beschlossen';
    if (a.weg?.includes(id) && (!v || v.art === 'geld')) return 'Hier gibt es nichts zurückzunehmen';
  }
  if ((a.subvention ?? []).some((s) => { const v = aktiv(j, s.id); return v?.hebel === s.hebel && v.um === (s.um ?? 100); }) || (a.steuer ?? []).some((s) => aktiv(j, s.id)?.stufe === s.stufe)) return 'Das ist schon auf dem Weg';
  return vorlageGrund(z, blattAkku(a)) ?? krachGrund(z, reg, summe([
    ...(a.subvention ?? []).map((s) => minus(wertSubvention(reg, s).partner, aktiv(j, s.id)?.partner ?? {})), ...(a.steuer ?? []).map((s) => minus(wertSteuer(reg, s, z.tag).partner, aktiv(j, s.id)?.partner ?? {})),
    ...(a.weg ?? []).map((id) => minus({}, aktiv(j, id)!.partner)),
  ]));
}
/** Eine Vorlage aus dem Regierungsteam. Jeder Posten zählt einzeln, im Paket wird nichts billiger. */
export function beschliesseBlatt(alt: JZ, reg: JahrRegister, a: BlattAktion): JZ {
  const grund = blattGrund(alt, reg, a);
  if (grund) throw new Error('blatt: ' + grund);
  const z = kopie(alt);
  verbuche(z, blattAkku(a));
  for (const id of a.weg ?? []) nimmZurueck(z, reg, id);
  for (const s of a.subvention ?? []) wendeJahr(z, reg, { subvention: [s] }, { pfad: 'blatt.' + s.id, name: posten(reg, s.id)!.name, voll: true });
  for (const s of a.steuer ?? []) wendeJahr(z, reg, { steuer: [s] }, { pfad: 'blatt.' + s.id, name: steuer(reg, s.id)!.name, voll: true });
  pruefeKrise(z, reg);
  return z;
}

// ---------- Druck von außen ----------
export const DRUCK_AKKU = 6;
/** Mehr Druck als das bringt vom Blatt und aus Kampagnen nichts */
export const DRUCK_DECKEL = 24;
/** Wie laut deine Stimme ist */
export const druckStaerke = (rolle: string) => ({ bundesopposition: 6, landesregierung: 6, gewerkschaft: 5, umwelt: 5, landesopposition: 4, landesberatung: 4 })[rolle] ?? 3;
/** Kann die Regierung an diesem Posten überhaupt in diese Richtung nachgeben? */
export function druckGrund(z: JZ, reg: JahrRegister, id: string, um: number, tag = z.tag): string | null {
  const p = posten(reg, id), s = steuer(reg, id), war = aktiv(z.jahr, id);
  if ((!p && !s) || Math.abs(um) !== 1) return 'Diesen Posten gibt es nicht';
  if (haushaltZu(z, reg, tag)) return 'Die letzte Runde ist vorbei, der Haushalt 2012 steht';
  if (p && (war || stecktSchon(z.jahr, id))) return 'Hier hat sich die Regierung schon bewegt';
  if (p && !p.spiel.hebel.includes(um < 0 ? 'kuerzen' : p.art === 'neu' ? 'neu' : 'ausbauen')) return 'In diese Richtung geht hier nichts';
  if (s && (war?.stufe ?? 0) + um !== 0 && !s.stufen.some((x) => x.stufe === (war?.stufe ?? 0) + um)) return 'In diese Richtung geht hier nichts';
  return (z.jahr.druck[id] ?? 0) * um >= DRUCK_DECKEL ? 'Lauter geht es nicht, jetzt muss die Regierung antworten' : null;
}
export function druecke(z: JZ, id: string, um: number, staerke: number) {
  const war = z.jahr.druck[id] ?? 0;
  if (war * um < DRUCK_DECKEL) z.jahr.druck[id] = um > 0 ? Math.min(DRUCK_DECKEL, war + staerke) : Math.max(-DRUCK_DECKEL, war - staerke);
}
