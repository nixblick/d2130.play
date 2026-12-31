import { describe, expect, it } from 'vitest';
import { inhalteJahr as inhalte } from '../src/inhalte';
import { anfangJahr, angebote, ausgang, neuesJahr, REGELN, spieleJahr, tueJahr } from '../src/regeln/jahr';
import { hatMehrheit, pruefeKrise, ueberschreite, wendeJahr, type JZ } from '../src/regeln/jahr-kern';
import type { JahrAktion, JahrProtokoll, LandId } from '../src/regeln/jahr-typen';
import { ladeGespraeche } from '../src/regeln/netz';
import { spielJahr, WUERFELN, type JahrArt } from './helfer-jahr';
import fassung13 from './staende/jahr-fassung-13.json';

/**
 * Die beiden Punkte, die nach der Prüfung vom 31.12.2026 beim Auftraggeber lagen (docs/AUSTAUSCH-fassung-9-12.md, K5 und K8).
 * Sie gelten nur für Spiele, die mit `regeln: 2` begonnen wurden. Fassung 13 trägt `regeln: 1` und läuft wie damals.
 */
const reg = inhalte.jahr!;
const mit = (p: JahrProtokoll, regeln: number): JahrProtokoll => ({ ...p, regeln });
const kostet = (id: string) => inhalte.hinter!.find((g) => g.id === id)!.antworten.some((a) => a.w.rueckhalt);

describe('Der Stand der Regeln ist 2', () => {
  it('Ein neues Spiel beginnt damit', () => expect([REGELN, neuesJahr('mensch', 'zuegig', inhalte).regeln]).toEqual([2, 2]));
});

describe('K5: Gespräche, deren Preis Rückhalt ist, bekommt nur, wer im Land regiert', () => {
  const SIEBEN = ['l1', 'l10', 'l2', 'l3', 'l7', 'l8', 'l9'];
  /** Alles, was sich in einem Jahr melden könnte: jeden Monat neu geladen, das Gehörte abgehakt */
  const gemeldet = (amt: 'regierung' | 'opposition' | 'beratung', regeln: number, start: LandId = 'st') => {
    let z: JZ = anfangJahr(mit(neuesJahr('mensch', 'zuegig', inhalte, start), regeln), inhalte);
    z = tueJahr(z, { a: 'amt', amt, ressort: 'geld', ...(start === 'bw' && { gebiet: 'bw' as const }) }, inhalte);
    const alle = new Set<string>();
    for (let m = 4; m <= 12; m++) for (let runde = 0; runde < 6; runde++) {
      const von = `2011-${String(m).padStart(2, '0')}-01`, bis = `2011-${String(m).padStart(2, '0')}-27`;
      z = { ...z, tag: bis };
      ladeGespraeche(z, inhalte, von, bis);
      for (const h of z.jahr.hinter) alle.add(h.id);
      z.jahr.gehoert.push(...z.jahr.hinter.map((h) => h.id));
    }
    return [...alle].sort();
  };
  it('Es sind genau sieben, alle aus dem Land', () => expect(inhalte.hinter!.filter((g) => kostet(g.id)).map((g) => g.id).sort()).toEqual(SIEBEN));
  it('Neu: Wer regiert, hört alle sieben', () => expect(gemeldet('regierung', 2).filter(kostet)).toEqual(SIEBEN));
  for (const amt of ['opposition', 'beratung'] as const) {
    it(`Neu: In der ${amt} meldet sich keins davon, die übrigen aus dem Land schon`, () => {
      for (const land of ['st', 'bw'] as const) {
        const l = gemeldet(amt, 2, land);
        expect(l.filter(kostet)).toEqual([]);
        expect(l).toEqual(expect.arrayContaining(['l4', 'l5', 'l6']));
      }
    });
    it(`Alt: In der ${amt} kamen sie und kosteten nichts`, () => expect(gemeldet(amt, 1).filter(kostet)).toEqual(SIEBEN));
  }
  it('Neu: Auch ohne die sieben meldet sich in jedem langen Sprung jemand', () => {
    for (const [amt, start] of [['opposition', 'st'], ['beratung', 'bw'], ['opposition', 'bw'], ['beratung', 'st']] as const) {
      const leer: string[] = [];
      let gehoert = 0;
      const art: JahrArt = { ...WUERFELN, start, morgens: (z, w) => {
        if (z.jahr.sprung && !z.jahr.hinter.length && Date.parse(z.jahr.sprung.bis) - Date.parse(z.jahr.sprung.von) > 14 * 864e5) leer.push(z.tag);
        gehoert += z.jahr.hinter.length;
        const rede = z.jahr.hinter.map((h): JahrAktion => { const a = inhalte.hinter!.find((g) => g.id === h.id)!.antworten; return { a: 'hinter', id: h.id, wahl: a[Math.floor(w() * a.length)]!.id }; });
        return [...(z.amt === null ? [{ a: 'amt', amt, ressort: 'geld', ...(start === 'bw' && { gebiet: 'bw' }) } as JahrAktion] : []), ...rede];
      } };
      const { z, p } = spielJahr(art, 'mensch', 'zuegig', 21);
      expect(p.regeln).toBe(2);
      expect(z.jahr.gehoert.filter(kostet), `${amt} ${start}`).toEqual([]);
      expect(leer.filter((t) => t !== '2011-12-31'), `${amt} ${start}, gehört ${z.jahr.gehoert.join()}`).toEqual([]);
      expect(gehoert, `${amt} ${start}`).toBeGreaterThanOrEqual(12);
      expect(spieleJahr(p, inhalte)).toEqual(z);
    }
  });
});

describe('K8: Schwarz-Grün ohne eigene Mehrheit darf auch dem früheren Partner einen Wunsch erfüllen', () => {
  const schwarzGruen = (regeln: number) => {
    let z: JZ = { ...anfangJahr(mit(neuesJahr('bundesregierung', 'ausfuehrlich', inhalte), regeln), inhalte), tag: '2011-10-21' };
    wendeJahr(z, reg, { subvention: [{ id: 'sub-hotels', hebel: 'kuerzen', um: 100 }] }, { pfad: 'h11.kuerzen', name: 'x' });
    pruefeKrise(z, reg);
    expect(z.jahr.weichen.koalition2011).toBe('minderheit');
    const allein = angebote(z, inhalte).map((x) => x.an);
    z = tueJahr(z, { a: 'treffen', an: 'gruen' }, inhalte);
    z = tueJahr({ ...z, tag: '2011-10-24' }, { a: 'mehrheit', mit: 'schwarz_gruen' }, inhalte);
    expect([z.jahr.weichen.koalition2011, hatMehrheit(z.jahr)]).toEqual(['schwarz_gruen', false]);
    return { z: { ...z, tag: '2011-10-25' } as JZ, allein };
  };
  it('Neu: {gelb} steht unter den Angeboten, und das Angebot lässt sich machen', () => {
    const { z } = schwarzGruen(2);
    expect(angebote(z, inhalte).map((x) => x.an)).toContain('gelb');
    const nr = angebote(z, inhalte).find((x) => x.an === 'gelb')!.nr, danach = tueJahr(z, { a: 'angebot', an: 'gelb' }, inhalte);
    expect(danach.jahr.erfuellt.gelb).toContain(nr);
    expect(angebote(danach, inhalte)).toEqual([]);
  });
  it('Neu: Wer bei {gelb} eine rote Linie überschritten hat, bekommt zwei Monate kein Gehör', () => {
    const { z } = schwarzGruen(2);
    ueberschreite(z, reg, 'gelb', 'x');
    expect(angebote(z, inhalte).map((x) => x.an)).not.toContain('gelb');
    expect(() => tueJahr(z, { a: 'angebot', an: 'gelb' }, inhalte)).toThrow('geht heute nicht');
    expect(angebote({ ...z, tag: '2011-12-27' }, inhalte).map((x) => x.an)).toContain('gelb');
  });
  it('Neu: Am Tag nach dem Bruch, noch allein, bleibt {gelb} außen vor. Dafür gibt es das neue Bündnis', () => expect(schwarzGruen(2).allein).not.toContain('gelb'));
  it('Alt: {gelb} fehlt in jedem Fall', () => {
    const { z, allein } = schwarzGruen(1);
    expect([...allein, ...angebote(z, inhalte).map((x) => x.an)]).not.toContain('gelb');
    expect(() => tueJahr(z, { a: 'angebot', an: 'gelb' }, inhalte)).toThrow('geht heute nicht');
  });
});

describe('Stände aus Fassung 13, mit dem Code von damals gespielt', () => {
  it('führen auf den Punkt genau zum selben Ende: Sie tragen `regeln: 1`, also gilt für sie keine der beiden neuen Regeln', () => {
    expect(fassung13.length).toBe(12);
    for (const { p, ende } of fassung13) {
      expect(p.regeln).toBe(1);
      const z = spieleJahr(p as never, inhalte);
      expect({ level: z.level, akku: z.akku, nah: z.nah, beliebt: z.beliebt, rueckhalt: z.rueckhalt, tagNr: z.tagNr, gehoert: z.jahr.gehoert, antworten: z.antworten, netz: z.jahr.netz, weichen: z.jahr.weichen, abstimmungen: z.jahr.abstimmungen.length, ausgang: ausgang(z), amt: z.amt }).toEqual(ende);
    }
    // Darunter Opposition und Beratung im Land, die damals Gespräche mit Rückhalt hörten, und ein Schwarz-Grün ohne Mehrheit
    expect(fassung13.filter((x) => ['opposition', 'beratung'].includes(x.ende.amt ?? '') && x.ende.gehoert.some(kostet)).length).toBe(3);
    expect(fassung13.some((x) => x.ende.ausgang === 'schwarz_gruen')).toBe(true);
  });
});
