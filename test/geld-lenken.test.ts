import { describe, expect, it } from 'vitest';
import { inhalteJahr as inhalte } from '../src/inhalte';
import { etatGeld, etatGrund, etatStand, etatWirkung, vorlagenUebrig } from '../src/regeln/etat';
import { anfangJahr, neuesJahr, schlussbild, spieleJahr, tueJahr } from '../src/regeln/jahr';
import { blatt } from '../src/regeln/jahr-geld';
import type { JZ } from '../src/regeln/jahr-kern';
import type { EtatEbene, JahrAktion, JahrRolle, LandId } from '../src/regeln/jahr-typen';
import { frei, geldRolle } from '../src/regeln/toepfe';
import type { Tempo } from '../src/regeln/typen';
import { spielJahr, WIE_IN_ECHT, WUERFELN, type W } from './helfer-jahr';

const reg = inhalte.jahr!, TEMPI: Tempo[] = ['zuegig', 'normal', 'ausfuehrlich'];
const los = (rolle: JahrRolle, tempo: Tempo = 'normal', start?: LandId) => anfangJahr(neuesJahr(rolle, tempo, inhalte, start), inhalte);
const alle = (e: EtatEbene) => [...reg.etats[e].posten, ...reg.etats[e].einnahmen].filter((p) => p.stufen);
const land = (l: LandId, amt: 'regierung' | 'opposition' | 'beratung' = 'regierung') => tueJahr(los('mensch', 'normal', l), { a: 'amt', amt, ressort: 'geld', ...(l === 'bw' && { gebiet: 'bw' }) }, inhalte);
const nacht = (z: JZ) => tueJahr(tueJahr(z, { a: 'beginne', termine: [], privat: null, presse: false }, inhalte), { a: 'schlafen', handyAus: true }, inhalte);
/** Weiter bis zu diesem Tag, ohne Termine */
const bis = (z: JZ, tag: string) => {
  while (z.tag < tag && z.phase !== 'ende' || z.jahr.zwischenbild) z = z.jahr.zwischenbild ? tueJahr(z, { a: 'weiter' }, inhalte) : nacht(z);
  return z;
};
const frisch = (z: JZ): JZ => ({ ...z, akku: 100, jahr: { ...z.jahr, vorlagen: { tag: '', n: 0 }, druckTag: null } });

describe('Regler im Haushalt', () => {
  it.each(['st', 'bw'] as LandId[])('%s: Jeder Regler lässt sich drehen, und hin und zurück bringt nie etwas', (l) => {
    for (const p of alle(l)) for (const pct of p.stufen?.filter(Boolean) ?? []) {
      const z = land(l), mach = (x: JZ, v: number) => tueJahr(frisch(x), { a: 'etat', ebene: l, plan: { [p.id]: v } }, inhalte);
      if (etatGrund(z, reg, { a: 'etat', ebene: l, plan: { [p.id]: pct } })) continue;
      const hin = mach(z, pct);
      expect(hin.jahr.land[l].kasse).toBe(etatGeld(p, pct));
      expect(etatStand(hin, l, p.id)).toBe(pct);
      if (hin.rueckhalt < 30) continue;
      const her = mach(hin, 0);
      expect(her.level, `${p.id} ${pct}`).toEqual(z.level);
      expect(her.jahr.land[l]).toMatchObject({ kasse: 0, etat: {} });
      expect(her.beliebt <= z.beliebt && her.rueckhalt <= z.rueckhalt, `${p.id} ${pct}`).toBe(true);
    }
  });
  it('Bund: hin und zurück bringt nie etwas, das Geld steht auf dem Blatt für 2012', () => {
    const z = bis(los('bundesregierung'), '2011-05-12');
    for (const p of alle('bund')) for (const pct of p.stufen?.filter(Boolean) ?? []) {
      const hin = tueJahr(frisch(z), { a: 'etat', ebene: 'bund', plan: { [p.id]: pct } }, inhalte);
      expect(blatt(hin, reg).ersparnis2012).toBe(etatGeld(p, pct));
      expect(etatStand(hin, 'bund', p.id)).toBe(pct);
      if (Object.keys(hin.jahr.krach).length) continue;
      const her = tueJahr(frisch(hin), { a: 'etat', ebene: 'bund', plan: { [p.id]: 0 } }, inhalte);
      expect(her.level).toEqual(z.level);
      expect(her.jahr.vorhaben).toEqual([]);
      for (const k of Object.keys(z.jahr.einfluss) as (keyof typeof z.jahr.einfluss)[]) expect(her.jahr.einfluss[k], `${p.id} ${pct} ${k}`).toBeLessThanOrEqual(z.jahr.einfluss[k]);
    }
  });
  it('Alles auf einmal streichen kostet das Amt, das Loch endet an der Grenze', () => {
    const z = land('bw'), weg = Object.fromEntries(reg.etats.bw.posten.filter((p) => p.art === 'zuschuss').map((p) => [p.id, -100]));
    const n = tueJahr({ ...z, akku: 100 }, { a: 'etat', ebene: 'bw', plan: weg }, inhalte);
    expect(n.jahr.land.bw.kasse).toBeGreaterThan(400);
    expect(nacht(n).jahr.land.bw.raus).not.toBeNull();
    const voll = Object.fromEntries(reg.etats.bw.posten.filter((p) => p.stufen).map((p) => [p.id, p.stufen!.at(-1)!]));
    expect(etatGrund({ ...z, akku: 100 }, reg, { a: 'etat', ebene: 'bw', plan: voll })).toContain('Landtag');
  });
  it('Ein großes Loch kostet jeden Monat Rückhalt', () => {
    const z = tueJahr(land('st'), { a: 'etat', ebene: 'st', plan: { schulen: 6, kommunen: 6 } }, inhalte);
    expect(z.jahr.land.st.kasse).toBeLessThan(-125);
    expect(bis(z, '2011-05-12').jahr.chronik.filter((m) => m.art === 'land')).toHaveLength(2);
  });
  it('Drei Vorlagen am Tag, nicht ohne Kraft, nicht an stillen Tagen, nicht ohne Amt', () => {
    let z = { ...land('bw'), akku: 100 };
    for (const id of ['theater', 'sport', 'hoefe']) z = tueJahr(z, { a: 'etat', ebene: 'bw', plan: { [id]: 25 } }, inhalte);
    expect(vorlagenUebrig(z)).toBe(0);
    const a: JahrAktion = { a: 'etat', ebene: 'bw', plan: { schulen: 2 } };
    expect(() => tueJahr(z, a, inhalte)).toThrow('Vorlagen');
    expect(() => tueJahr({ ...land('bw'), akku: 3 }, a, inhalte)).toThrow('Kraft');
    expect(() => tueJahr(land('st'), a, inhalte)).toThrow('Amt');
    expect(() => tueJahr(land('bw'), { a: 'etat', ebene: 'bw', plan: { schulen: 3 } }, inhalte)).toThrow('Stufe');
    expect(() => tueJahr(land('bw'), { a: 'etat', ebene: 'bw', plan: { zinsen: -100 } }, inhalte)).toThrow('Stufe');
  });
  it('Opposition: ein Antrag im Monat, eine Stufe, nur wenn man beliebt ist', () => {
    const z = { ...land('bw', 'opposition'), akku: 100, beliebt: 50 }, a = (plan: Record<string, number>): JahrAktion => ({ a: 'etat', ebene: 'bw', plan });
    expect(() => tueJahr({ ...z, beliebt: 20 }, a({ kita: 25 }), inhalte)).toThrow('beliebter');
    expect(() => tueJahr(z, a({ kita: 50 }), inhalte)).toThrow('eine Stufe');
    const n = tueJahr(z, a({ kita: 25 }), inhalte);
    expect(n.jahr.land.bw.etat).toEqual({ kita: 25 });
    expect(() => tueJahr(n, a({ sport: 25 }), inhalte)).toThrow('im Monat');
  });
  it('Im Bund ist nach der letzten Runde Schluss', () => {
    const z = bis(los('bundesregierung'), '2011-11-22');
    expect(etatGrund({ ...z, tag: '2011-11-25' }, reg, { a: 'etat', ebene: 'bund', plan: { bildung: 5 } })).toContain('letzte Runde');
  });
});

describe('Subventionen direkt vom Blatt', () => {
  it('Weg damit: kürzen, stehen lassen, zurücknehmen', () => {
    const z = bis(los('bundesregierung'), '2011-05-12'), id = reg.subventionen.find((s) => s.spiel.hebel.includes('kuerzen') && !s.spiel.rote_linie.length && (s.plan2011.bund ?? 0) > 500)!.id;
    const n = tueJahr(z, { a: 'blatt', subvention: [{ id, hebel: 'kuerzen', um: 100 }] }, inhalte);
    expect(n.jahr.vorhaben).toMatchObject([{ id, hebel: 'kuerzen', um: 100, stand: 'vorhaben' }]);
    expect(blatt(n, reg).ersparnis2012).toBeGreaterThan(0);
    const w = tueJahr(n, { a: 'blatt', weg: [id] }, inhalte);
    expect(w.jahr.vorhaben).toEqual([]);
    expect(w.level).toEqual(z.level);
    for (const k of Object.keys(z.jahr.einfluss) as (keyof typeof z.jahr.einfluss)[]) expect(w.jahr.einfluss[k]).toBeLessThanOrEqual(z.jahr.einfluss[k]);
    expect(() => tueJahr(z, { a: 'blatt', weg: [id] }, inhalte)).toThrow('nichts zurückzunehmen');
    expect(() => tueJahr(los('mensch'), { a: 'blatt', subvention: [{ id, hebel: 'kuerzen', um: 100 }] }, inhalte)).toThrow('Regierungsteam');
  });
  it('Nach der letzten Runde kommt nichts mehr aufs Blatt, und Stufen außerhalb der Liste gibt es nicht', () => {
    const z = los('bundesregierung'), mehr = (um?: number): JahrAktion => ({ a: 'blatt', subvention: [{ id: 'sub-sanierung', hebel: 'ausbauen', ...(um && { um }) }] });
    expect(() => tueJahr(z, mehr(100), inhalte)).toThrow('Hebel');
    expect(() => tueJahr(z, mehr(), inhalte)).toThrow('Hebel');
    expect(() => tueJahr({ ...z, tag: '2011-11-25' }, mehr(50), inhalte)).toThrow('letzte Runde');
  });
  it('In drei Schritten hoch bringt so viel wie in einem', () => {
    const dreh = (x: JZ, v: number) => tueJahr(frisch(x), { a: 'etat', ebene: 'bund', plan: { bildung: v } }, inhalte), z = los('bundesregierung');
    const einer = dreh(z, 20), drei = dreh(dreh(dreh(z, 5), 10), 20);
    expect(drei.jahr.einfluss).toEqual(einer.jahr.einfluss);
    expect(dreh(drei, 0).jahr.einfluss).toEqual(z.jahr.einfluss);
  });
  it('Jede Subvention und jede Steuer lässt sich vom Blatt aus ändern', () => {
    const z = { ...bis(los('bundesregierung'), '2011-05-12'), akku: 100 };
    for (const s of reg.subventionen.filter((x) => x.spiel.hebel.length)) {
      const hebel = s.spiel.hebel.find((h) => h !== 'behalten')!, um = reg.hebel.find((h) => h.id === hebel)!.um?.[0] ?? 100;
      expect(tueJahr(z, { a: 'blatt', subvention: [{ id: s.id, hebel, um }] }, inhalte).jahr.vorhaben.some((v) => v.id === s.id), s.id).toBe(true);
    }
    for (const s of reg.steuern) expect(tueJahr(z, { a: 'blatt', steuer: [{ id: s.id, stufe: s.stufen.find((x) => x.stufe)!.stufe }] }, inhalte).jahr.vorhaben.some((v) => v.id === s.id), s.id).toBe(true);
  });
  it('Druck von außen: einmal am Tag, gedeckelt, und im Juli gibt die Regierung nach', () => {
    const id = reg.subventionen.find((s) => s.spiel.hebel.includes('kuerzen'))!.id, a: JahrAktion = { a: 'druck', posten: id, um: -1 };
    let z = tueJahr(los('bundesopposition'), a, inhalte);
    expect(z.jahr.druck[id]).toBe(-6);
    expect(() => tueJahr(z, a, inhalte)).toThrow('schon laut');
    for (let i = 0; i < 3; i++) z = tueJahr(frisch(z), a, inhalte);
    expect(z.jahr.druck[id]).toBe(-24);
    expect(() => tueJahr(frisch(z), a, inhalte)).toThrow('Lauter');
    expect(bis(z, '2011-09-06').jahr.vorhaben).toMatchObject([{ id, von: 'regierung' }]);
    expect(() => tueJahr(los('bundesregierung'), a, inhalte)).toThrow('regierst');
  });
});

describe('Geld lenken', () => {
  it('Jede Rolle bekommt Geld, in jedem Tempo gleich viel', () => {
    for (const rolle of ['mensch', 'gewerkschaft', 'umwelt', 'bundesregierung', 'bundesopposition'] as JahrRolle[]) {
      const k = TEMPI.map((t) => Object.fromEntries(Object.entries(bis(los(rolle, t), '9999').jahr.geld.toepfe).map(([i, x]) => [i, x.konto])));
      expect(k[1]).toEqual(k[0]);
      expect(k[2]).toEqual(k[0]);
      expect(k[0]!.privat).toBe(12 * frei(reg, 'privat', rolle) - reg.geld.pannen.reduce((s, p) => s + p.kosten, 0));
    }
  });
  it('Dauerauftrag: fließt sofort, dann jeden Monat, Marken lösen genau einmal aus', () => {
    let z = tueJahr(los('mensch'), { a: 'verteile', topf: 'privat', plan: { tafel: 100 } }, inhalte);
    expect([z.jahr.geld.gegeben.tafel, z.jahr.geld.toepfe.privat!.konto, z.beliebt]).toEqual([100, 250, 31]);
    // Im selben Monat zählt nur der erste Plan
    z = tueJahr(z, { a: 'verteile', topf: 'privat', plan: { tafel: 50, verein: 50 } }, inhalte);
    expect(z.jahr.geld.gegeben).toEqual({ tafel: 100 });
    z = bis(z, '9999');
    expect(z.jahr.geld.gegeben).toEqual({ tafel: 650, verein: 550 });
    expect(z.jahr.geld.marken).toEqual({ tafel: 3, verein: 2 });
    expect(z.jahr.geld.post.filter((p) => p.ziel === 'tafel')).toHaveLength(3);
    expect(schlussbild(z, inhalte).geld.ziele).toHaveLength(2);
  });
  it('Wer alles ausgibt, den trifft die Panne', () => {
    const a = bis(tueJahr(los('mensch'), { a: 'verteile', topf: 'privat', plan: { auskunft: 350 } }, inhalte), '2011-02-11'), b = bis(los('mensch'), '2011-02-11');
    expect(a.jahr.geld.post.find((p) => p.art === 'panne')).toMatchObject({ gut: false });
    expect(b.jahr.geld.post.find((p) => p.art === 'panne')).toMatchObject({ gut: true });
    expect([a.nah - b.nah]).toEqual([-4]);
  });
  it('Auch mit gutem Gehalt trifft die Panne, wer nichts zurücklegt', () => {
    const z = los('bundesregierung'), alles = tueJahr(z, { a: 'verteile', topf: 'privat', plan: { nothilfe: frei(reg, 'privat', 'bundesregierung') } }, inhalte);
    expect(bis(alles, '2011-02-11').jahr.geld.post.find((p) => p.art === 'panne')).toMatchObject({ gut: false });
  });
  it('Am selben Morgen durch alle Rollen: Neue Kassen sind leer, das Geld kommt am Monatsersten', () => {
    let z = tueJahr(tueJahr(los('mensch'), { a: 'rolle', rolle: 'gewerkschaft' }, inhalte), { a: 'platz', platz: 'regierung' }, inhalte);
    expect(Object.entries(z.jahr.geld.toepfe).filter(([id]) => id !== 'privat').map(([, t]) => t.konto)).toEqual([0, 0, 0]);
    z = bis(z, '2011-02-11');
    expect(z.jahr.geld.toepfe.partei!.konto).toBe(frei(reg, 'partei', 'bundesregierung'));
    // Wer kurz weg war und zurückkommt, bekommt keinen Zettel über null Euro
    z = bis(tueJahr(z, { a: 'platz', platz: 'keins' }, inhalte), '2011-03-03');
    z = bis(tueJahr(z, { a: 'platz', platz: 'regierung' }, inhalte), '2011-04-14');
    expect(z.jahr.geld.post.filter((p) => p.art === 'gehalt' && !p.betrag)).toEqual([]);
  });
  it('Zwischen zwei Terminen überweist niemand, an stillen Tagen nur Privates', () => {
    const z = los('bundesregierung'), gib = (ziel: string, topf: 'privat' | 'partei' = 'partei'): JahrAktion => ({ a: 'gib', topf, ziel, betrag: 50 });
    expect(() => tueJahr({ ...z, phase: 'termin' }, gib('plakate'), inhalte)).toThrow('zwischen zwei Terminen');
    expect(() => tueJahr({ ...z, tag: '2011-11-22' }, gib('plakate'), inhalte)).toThrow('stiller Tag');
    expect(tueJahr({ ...z, tag: '2011-11-22' }, gib('nothilfe', 'privat'), inhalte).jahr.geld.gegeben.nothilfe).toBe(50);
    expect(() => tueJahr(z, { ...gib('nothilfe', 'privat'), kampagne: { posten: 'quatsch', um: 1 } } as JahrAktion, inhalte)).toThrow('keine Kampagne');
  });
  it('Die Kampagne im November läuft noch, und wo Druck nichts mehr bewegt, bleibt das Geld liegen', () => {
    const id = reg.subventionen.find((s) => s.spiel.hebel.includes('kuerzen'))!.id;
    for (const t of TEMPI) {
      const z = bis(tueJahr(los('umwelt', t), { a: 'verteile', topf: 'verband', plan: { kampagne: 50 }, kampagne: { posten: id, um: -1 } }, inhalte), '9999');
      // Nach fünf Monaten geht es nicht lauter, danach fließt nichts mehr
      expect(z.jahr.geld.gegeben.kampagne, t).toBe(250);
      expect(z.jahr.geld.toepfe.verband!.konto).toBe(12 * frei(reg, 'verband', 'umwelt') - 250);
      const spaet = bis(tueJahr(bis(los('umwelt', t), '2011-09-06'), { a: 'verteile', topf: 'verband', plan: { kampagne: 10 }, kampagne: { posten: id, um: -1 } }, inhalte), '9999');
      // Für September ist schon überwiesen, im Dezember steht der Haushalt
      expect(spaet.jahr.geld.gegeben.kampagne, `${t}: Oktober, November`).toBe(20);
    }
  });
  it('Falsche Pläne gehen nicht', () => {
    const z = los('mensch'), v = (plan: Record<string, number>): JahrAktion => ({ a: 'verteile', topf: 'privat', plan });
    for (const p of [{ tafel: 400 } as Record<string, number>, { tafel: -10 }, { tafel: 15 }, { tafel: 1.5 }, { solidarfonds: 10 }, { quatsch: 10 }]) expect(() => tueJahr(z, v(p), inhalte), JSON.stringify(p)).toThrow();
    expect(() => tueJahr(z, { a: 'verteile', topf: 'partei', plan: {} }, inhalte)).toThrow('kommst du');
    expect(() => tueJahr(z, { a: 'gib', topf: 'privat', ziel: 'tafel', betrag: 9990 }, inhalte)).toThrow('Konto');
  });
  it('Kurz das Amt wechseln bringt kein Geld', () => {
    let z = los('mensch');
    const ohne = bis(z, '2011-05-12').jahr.geld.toepfe.privat!.konto;
    while (z.tag < '2011-05-12') z = z.jahr.zwischenbild ? tueJahr(z, { a: 'weiter' }, inhalte) : nacht(tueJahr(z, { a: 'platz', platz: z.jahr.bund ? 'keins' : 'regierung' }, inhalte));
    expect(z.jahr.geld.toepfe.privat!.konto - ohne).toBeLessThanOrEqual(2 * 1150);
    const t = z.jahr.geld.toepfe.partei!;
    expect(t.konto).toBeLessThanOrEqual(3 * frei(reg, 'partei', 'bundesregierung'));
  });
  it('Eine Nacht im Verband über den Monatsersten bringt kein Verbandsgeld, eine Woche davor schon', () => {
    const rolle = (z: JZ, r: 'mensch' | 'gewerkschaft') => tueJahr(z, { a: 'rolle', rolle: r }, inhalte);
    let z = rolle(rolle(bis(los('mensch'), '2011-02-28'), 'gewerkschaft'), 'mensch');
    z = nacht(rolle(z, 'gewerkschaft'));
    expect(z.tag >= '2011-03-01').toBe(true);
    expect(z.jahr.geld.toepfe.verband!.konto).toBe(0);
    expect(nacht(bis(z, '2011-03-28')).jahr.geld.toepfe.verband!.konto).toBeGreaterThan(0);
  });
  it('Die Stiftung darf keinen Wahlkampf bezahlen: Es fliegt immer auf und kostet mehr, als es brachte', () => {
    for (const tag of ['2011-01-03', '2011-12-16']) {
      const z = bis(los('bundesopposition'), tag), n = tueJahr(z, { a: 'gib', topf: 'stiftung', ziel: 'wahlkampf', betrag: 40 }, inhalte);
      expect(n.beliebt).toBe(z.beliebt + 8);
      const m = nacht(bis(n, '2011-01-18'));
      const spaeter = tag > '2011-02' ? m : bis(m, '2011-02-11');
      expect(spaeter.jahr.geld.post.some((p) => p.art === 'aufgeflogen')).toBe(true);
      expect(spaeter.jahr.geld.toepfe.partei!.konto).toBeLessThan(bis(z, spaeter.tag).jahr.geld.toepfe.partei!.konto - 100);
      if (spaeter.phase !== 'ende') expect(() => tueJahr(spaeter, { a: 'gib', topf: 'stiftung', ziel: 'wahlkampf', betrag: 5 }, inhalte)).toThrow('aufgeflogen');
    }
  });
  it('Verband: Eine Kampagne macht Druck auf einen Posten, und die Regierung gibt im Juli nach', () => {
    const id = reg.subventionen.find((s) => s.spiel.hebel.includes('kuerzen'))!.id, z = los('umwelt');
    expect(() => tueJahr(z, { a: 'verteile', topf: 'verband', plan: { kampagne: 50 } }, inhalte)).toThrow('Posten');
    const n = tueJahr(z, { a: 'verteile', topf: 'verband', plan: { kampagne: 50 }, kampagne: { posten: id, um: -1 } }, inhalte);
    expect(n.jahr.druck[id]).toBe(-5);
    expect(bis(n, '2011-09-06').jahr.vorhaben).toMatchObject([{ id, von: 'regierung' }]);
  });
  it('Im Landesamt gibt es Gehalt, Parteikasse und Stiftung des Landes', () => {
    const z = land('st');
    expect(geldRolle(z)).toBe('landesregierung');
    expect(Object.keys(z.jahr.geld.toepfe).sort()).toEqual(['partei', 'privat', 'stiftung']);
  });
});

describe('Zufall mit Reglern und Geld', () => {
  const zieh = <X>(l: X[], w: W) => l[Math.floor(w() * l.length)]!;
  const wild = (z: JZ, w: W): JahrAktion[] => {
    const ebene = zieh(['bund', 'bw', 'st'] as EtatEbene[], w), p = zieh(alle(ebene), w), s = zieh(reg.subventionen, w), t = zieh(reg.geld.toepfe, w), k = { posten: zieh(reg.subventionen, w).id, um: zieh([1, -1] as const, w) };
    const plan = Object.fromEntries(reg.geld.ziele.filter((x) => x.topf === t.id && w() < 0.4).map((x) => [x.id, t.schritt * Math.floor(w() * 6)]));
    return [
      ...(w() < 0.3 && z.wahlSt ? [{ a: 'amt', amt: zieh(['regierung', 'opposition', 'beratung', 'frei'] as const, w), ressort: 'energie', ...(z.wahlBw && w() < 0.5 && { gebiet: 'bw' }) } as JahrAktion] : []),
      ...(w() < 0.15 ? [{ a: 'platz', platz: zieh(['regierung', 'opposition', 'keins'] as const, w) } as JahrAktion] : []),
      { a: 'etat', ebene, plan: { [p.id]: zieh(p.stufen!, w) }, ...(ebene !== 'bund' && w() < 0.4 && { kredit: reg.etats[ebene].schulden.kredit!.schritt * (Math.floor(w() * 9) - 4) }) }, { a: 'bitcoin', ebene, tu: zieh(['kaufen', 'verkaufen'] as const, w) }, { a: 'blatt', subvention: [{ id: s.id, hebel: zieh(s.spiel.hebel, w), um: zieh([25, 50, 100], w) }] }, { a: 'druck', posten: s.id, um: zieh([1, -1] as const, w) },
      { a: 'verteile', topf: t.id, plan, kampagne: k }, { a: 'gib', topf: t.id, ziel: zieh(reg.geld.ziele, w).id, betrag: t.schritt * 2 },
    ];
  };
  it.each(TEMPI)('%s: bleibt heil, in den Grenzen und nachspielbar', (tempo) => {
    for (let i = 0; i < 12; i++) {
      const rolle = zieh(['mensch', 'umwelt', 'bundesregierung', 'bundesopposition'] as JahrRolle[], () => (i % 4) / 4), { z, p } = spielJahr({ ...(i % 2 ? WUERFELN : WIE_IN_ECHT), morgens: wild }, rolle, tempo, i);
      expect(z.phase).toBe('ende');
      for (const v of [z.rueckhalt, z.beliebt, z.nah, z.akku]) expect(v >= 0 && v <= 100 && Number.isInteger(v)).toBe(true);
      for (const v of Object.values(z.level)) expect(v >= 0 && v <= 1000 && Number.isInteger(v)).toBe(true);
      for (const l of ['bw', 'st'] as LandId[]) expect(Number.isInteger(z.jahr.land[l].kasse)).toBe(true);
      schlussbild(z, inhalte);
      if (!i) expect(spieleJahr(p, inhalte)).toEqual(z);
    }
  });
  it('Jeder Reglerstand hat ganze Wirkungen', () => {
    for (const e of Object.values(reg.etats)) for (const p of [...e.posten, ...e.einnahmen]) for (const s of p.stufen ?? []) { const w = etatWirkung(p, s); for (const v of [w.beliebt, w.rueckhalt, ...Object.values(w.level), ...Object.values(w.partner)]) expect(Number.isInteger(v)).toBe(true); }
  });
});
