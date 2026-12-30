import { describe, expect, it } from 'vitest';
import { hinterzimmer } from '../src/inhalte/hinterzimmer';
import { NAMEN } from '../src/ansicht/namen';
import { inhalteJahr as inhalte } from '../src/inhalte';
import { anfangJahr, ausgang, neuesJahr, spieleJahr, tueJahr } from '../src/regeln/jahr';
import { bewege, hatMehrheit, pruefeKrise, wendeJahr, type JZ } from '../src/regeln/jahr-kern';
import type { HinterWirkung, JahrRolle, LandId } from '../src/regeln/jahr-typen';
import { abwendbarBis, kreis, wege } from '../src/regeln/netz';
import { spielJahr, WUERFELN, WIE_IN_ECHT, type JahrArt } from './helfer-jahr';

const reg = inhalte.jahr!;
const am = (tag: string, rolle: JahrRolle = 'bundesregierung'): JZ => ({ ...anfangJahr(neuesJahr(rolle, 'ausfuehrlich', inhalte), inhalte), tag });
/** Hotelrabatt ganz weg: rote Linie, {gelb} geht */
function zerbrochen(tag = '2011-10-21', rolle: JahrRolle = 'bundesregierung') {
  const z = am(tag, rolle);
  wendeJahr(z, reg, { subvention: [{ id: 'sub-hotels', hebel: 'kuerzen', um: 100 }] }, { pfad: 'h11.kuerzen', name: 'x' });
  pruefeKrise(z, reg);
  expect(z.jahr.weichen.koalition2011).toBe('minderheit');
  return z;
}
const redet = (wahl: (n: number) => number): Partial<JahrArt> => ({ morgens: (z) => z.jahr.hinter.map((h) => { const a = inhalte.hinter!.find((g) => g.id === h.id)!.antworten; return { a: 'hinter', id: h.id, wahl: a[wahl(a.length)]!.id }; }) });

describe('Gespräche in den Wochen dazwischen', () => {
  it('Jedes ist vollständig: Namen stimmen, zwei oder drei Antworten, kurz genug', () => {
    expect(new Set(hinterzimmer.map((g) => g.id)).size).toBe(hinterzimmer.length);
    for (const g of hinterzimmer) {
      const text = JSON.stringify(g);
      for (const [, n] of text.matchAll(/\{([a-z]+)\}/g)) expect(Object.keys(NAMEN), g.id).toContain(n);
      expect([2, 3], g.id).toContain(g.antworten.length);
      expect(new Set(g.antworten.map((a) => a.id)).size, g.id).toBe(g.antworten.length);
      expect(g.satz.split(' ').length, g.id).toBeLessThanOrEqual(35);
      if (g.von && g.bis) expect(g.von < g.bis, g.id).toBe(true);
      for (const a of g.antworten) for (const x of Object.keys(a.w.gruppen ?? {})) expect(reg.gruppen.map((y) => y.id), g.id).toContain(x);
    }
  });
  it('Keine Antwort ist einfach nur besser als eine andere', () => {
    const flach = (w: HinterWirkung) => Object.fromEntries(Object.entries(w).flatMap(([k, v]) => (typeof v === 'number' ? [[k, k === 'ton' ? -v : v]] : Object.entries(v as object).map(([x, n]) => [`${k}.${x}`, n]))) as [string, number][]);
    for (const g of hinterzimmer) for (const a of g.antworten) for (const b of g.antworten) if (a !== b) {
      const x = flach(a.w), y = flach(b.w), alle = [...new Set([...Object.keys(x), ...Object.keys(y)])];
      expect(alle.some((k) => (y[k] ?? 0) > (x[k] ?? 0)), `${g.id}: „${a.t}“ schlägt „${b.t}“ in allem`).toBe(true);
    }
  });
  const WER: [string, JahrRolle, LandId | undefined, number][] = [['regierung', 'bundesregierung', undefined, 18], ['opposition', 'bundesopposition', undefined, 12], ['frei', 'mensch', undefined, 24], ['land bw', 'mensch', 'bw', 12], ['land st', 'mensch', 'st', 12]];
  for (const [name, rolle, start, wenigstens] of WER)
    it(`In jedem Sprung über zwei Wochen meldet sich jemand, solange der Vorrat reicht: ${name}`, () => {
      const land: JahrArt = { ...WIE_IN_ECHT, ...(start && { start }) };
      let gehoert = 0, leer: string[] = [], tage = 0;
      const art: JahrArt = { ...land, morgens: (z, w) => {
        const amt = start && z.amt === null ? [{ a: 'amt' as const, amt: 'regierung' as const, ressort: 'geld' as const, ...(start === 'bw' && { gebiet: 'bw' as const }) }] : [];
        if (z.jahr.sprung) { tage++; if (!z.jahr.hinter.length && Date.parse(z.jahr.sprung.bis) - Date.parse(z.jahr.sprung.von) > 14 * 864e5) leer.push(z.tag); }
        for (const h of z.jahr.hinter) { expect(h.tag > z.jahr.sprung!?.von || !z.jahr.sprung).toBe(true); expect(h.tag < z.tag).toBe(true); }
        gehoert += z.jahr.hinter.length;
        return [...amt, ...redet((n) => Math.floor(w() * n)).morgens!(z, w)];
      } };
      const { z, p } = spielJahr(art, rolle, 'zuegig', 5);
      expect(new Set(z.jahr.gehoert).size).toBe(z.jahr.gehoert.length);
      expect(gehoert, `${name}: ${gehoert} Gespräche in ${tage} Sprüngen`).toBeGreaterThanOrEqual(wenigstens);
      // Vor einem stillen Tag ruft niemand an
      expect(leer.filter((t) => t !== '2011-12-31'), `${name}, gehört ${z.jahr.gehoert.join()}`).toEqual([]);
      expect(spieleJahr(p, inhalte)).toEqual(z);
    });
  it('Wer nicht antwortet, für den ändert sich nichts', () => {
    const { z } = spielJahr(WIE_IN_ECHT, 'bundesregierung', 'zuegig', 3);
    expect(z.jahr.netz).toEqual({ gelb: 2 });
    expect(z.jahr.gehoert).toEqual([]);
  });
});

describe('Eine andere Mehrheit statt einer Neuwahl', () => {
  it('{gruen} will erst reden, wenn ihr euch kennt. Dann steht das Bündnis, ohne eigene Mehrheit', () => {
    let z = zerbrochen();
    // {gruen} mochte den Hotelrabatt nie. Ohne diese Freude wäre es:
    z.jahr.einfluss.gruen = 0;
    expect(wege(z, reg).map((w) => [w.id, w.sitze, w.noetig])).toEqual([['schwarz_gelb', 330, 311], ['schwarz_rot', 383, 311], ['schwarz_gruen', 305, 311]]);
    expect(() => tueJahr(z, { a: 'mehrheit', mit: 'schwarz_gruen' }, inhalte)).toThrow('zu wenig');
    z = tueJahr(z, { a: 'treffen', an: 'gruen' }, inhalte);
    expect(() => tueJahr(z, { a: 'treffen', an: 'gruen' }, inhalte)).toThrow('Ein Treffen am Tag');
    z = { ...z, tag: '2011-10-22' };
    z = tueJahr(z, { a: 'treffen', an: 'gruen' }, inhalte);
    z = tueJahr(z, { a: 'mehrheit', mit: 'schwarz_gruen' }, inhalte);
    expect(z.jahr.regiert).toEqual(['schwarz', 'schwarz_sued', 'gruen']);
    expect(z.jahr.erfuellt.gruen).toHaveLength(2);
    expect(hatMehrheit(z.jahr)).toBe(false);
    expect(ausgang(z)).toBe('schwarz_gruen');
    expect(wege(z, reg)).toEqual([]);
    // Auch dieses Bündnis kann zerbrechen
    bewege(z, 'gruen', -45);
    pruefeKrise(z, reg);
    expect(z.jahr.weichen.koalition2011).toBe('minderheit');
  });
  it('Eine angesetzte Neuwahl fällt aus, aber nur in den ersten 21 Tagen', () => {
    const verloren = (tage: string) => {
      const z = zerbrochen();
      z.jahr.abstimmungen.push({ id: 'vertrauen', tag: '2011-10-23', ja: 280, nein: 311, x: 0, angenommen: false });
      z.jahr.wahltag = '2011-12-25';
      z.jahr.weichen.neuwahl2011 = 'angesetzt';
      z.jahr.krisentage.push('2011-11-20');
      z.jahr.netz.rot = 2;
      z.tag = tage;
      return z;
    };
    expect(abwendbarBis(verloren('2011-11-06'))).toBe('2011-11-13');
    const z = tueJahr(verloren('2011-11-06'), { a: 'mehrheit', mit: 'schwarz_rot' }, inhalte);
    expect([z.jahr.wahltag, z.jahr.weichen.neuwahl2011, z.jahr.weichen.koalition2011]).toEqual([null, 'abgewendet', 'schwarz_rot']);
    expect(z.jahr.krisentage.filter((d) => d > '2011-11-06')).toEqual(['2011-11-07']);
    expect(z.jahr.chronik.at(-1)!.text).toContain('Die Neuwahl fällt aus');
    expect(hatMehrheit(z.jahr)).toBe(true);
    expect(wege(verloren('2011-11-14'), reg)).toEqual([]);
  });
  it('Nach der verlorenen Vertrauensfrage hält das Spiel am nächsten Tag an. Alte Stände springen wie früher', () => {
    const naechster = (denkpause: boolean) => {
      let z = zerbrochen();
      Object.assign(z.jahr, { denkpause, vertrauen: { tag: '2011-10-23', absichtlich: false }, krisentage: ['2011-10-23'] });
      while (!z.jahr.wahltag) for (const a of [{ a: 'beginne', termine: [], privat: null, presse: false }, { a: 'schlafen', handyAus: false }] as const) z = tueJahr(z, a as never, inhalte);
      return z;
    };
    expect(naechster(true).tag).toBe('2011-10-24');
    expect(wege(naechster(true), reg)).toHaveLength(3);
    expect(naechster(false).tag > '2011-10-24').toBe(true);
  });
  it('Aus der Opposition heraus ziehst du mit ins Kabinett', () => {
    const z0 = zerbrochen('2011-10-21', 'bundesopposition');
    z0.jahr.netz.rot = 2;
    const z = tueJahr(z0, { a: 'mehrheit', mit: 'schwarz_rot' }, inhalte);
    expect(kreis(z)).toBe('regierung');
    expect(z.jahr.erfuellt.rot).toHaveLength(2);
  });
  it('Solange die Koalition hält, gibt es nichts zu schmieden. Ohne Amt im Bund auch nicht', () => {
    expect(wege(am('2011-06-06'), reg)).toEqual([]);
    expect(wege({ ...zerbrochen(), jahr: { ...zerbrochen().jahr, bund: null } }, reg)).toEqual([]);
  });
  it('60 wilde Jahre mit Gesprächen, Treffen und Bündnissen: nichts stürzt ab, alles lässt sich nachspielen', () => {
    const gesehen: Record<string, number> = {};
    for (let s = 1; s <= 60; s++) {
      const { z, neu } = spielJahr({ ...WUERFELN, morgens: (y, w) => [...redet((n) => Math.floor(w() * n)).morgens!(y, w), { a: 'treffen', an: (['rot', 'gruen', 'gelb'] as const)[Math.floor(w() * 3)]! }, { a: 'mehrheit', mit: (['schwarz_rot', 'schwarz_gruen', 'schwarz_gelb'] as const)[Math.floor(w() * 3)]! }] }, s % 3 ? 'bundesregierung' : 'bundesopposition', 'zuegig', s);
      gesehen[ausgang(z)] = (gesehen[ausgang(z)] ?? 0) + 1;
      if (s % 10 === 0) expect(neu()).toEqual(z);
    }
    expect(Object.keys(gesehen).length, JSON.stringify(gesehen)).toBeGreaterThanOrEqual(4);
    expect(gesehen.schwarz_gruen ?? 0, JSON.stringify(gesehen)).toBeGreaterThan(0);
  });
});
