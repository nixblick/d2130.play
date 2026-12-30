import { describe, expect, it } from 'vitest';
import { inhalteJahr as inhalte } from '../src/inhalte';
import { anfangJahr, neuesJahr, pruefeJahrStand, schlussbild, spieleJahr, tueJahr } from '../src/regeln/jahr';
import type { JZ } from '../src/regeln/jahr-kern';
import type { JahrAktion, LandId } from '../src/regeln/jahr-typen';
import { amtVon, angebotLand, LAND_RAUS, UMBILDUNG, zaehleAus } from '../src/regeln/land';
import { istLandfrage, LEVEL_START, rolleIn, tagesThemen, wirklich } from '../src/regeln/spiel';
import type { Amt, Tempo } from '../src/regeln/typen';
import { ECHT_BW, ECHT_ST } from '../src/regeln/wahl';
import { echte, spielJahr, WIE_IN_ECHT, WUERFELN } from './helfer-jahr';

const TEMPI: Tempo[] = ['zuegig', 'normal', 'ausfuehrlich'], LAENDER: LandId[] = ['st', 'bw'], reg = inhalte.jahr!;
const nimm = (land: LandId, amt: Amt = 'regierung', ressort: 'geld' | 'verkehr' | 'energie' | 'soziales' = 'geld'): JahrAktion => ({ a: 'amt', amt, ressort, ...(land === 'bw' && { gebiet: 'bw' }) });
const einmal = (a: JahrAktion) => (z: JZ) => (z.amt === null || z.amt === 'frei' ? [a] : []);
const da = (land: LandId, tempo: Tempo = 'normal') => anfangJahr(neuesJahr('mensch', tempo, inhalte, land), inhalte);

describe('Regieren im Land', () => {
  it.each(LAENDER.flatMap((l) => TEMPI.map((t) => [l, t] as const)))('Direktstart %s %s: gleicher Stand wie nach einem echten Kurs bis dahin', (land, tempo) => {
    const a = da(land, tempo), b = spielJahr(WIE_IN_ECHT, 'mensch', tempo, 3, a.tag).z;
    expect(a.tag).toBe(land === 'st' ? '2011-03-21' : '2011-04-14');
    expect([a.tag, a.phase]).toEqual([b.tag, b.phase]);
    expect(a.level).toEqual(LEVEL_START);
    expect(b.level).toEqual(LEVEL_START);
    expect([a.wahlSt, a.wahlBw, a.atomAntwort, a.jahr.weichen]).toEqual([b.wahlSt, b.wahlBw, b.atomAntwort, b.jahr.weichen]);
    expect(a.wahlSt!.werte).toEqual(ECHT_ST);
    if (land === 'bw') expect(a.wahlBw!.werte).toEqual(ECHT_BW);
    // Das Gehalt läuft auch vor dem Direktstart, in jedem Tempo gleich
    expect(a.jahr.geld.toepfe.privat!.konto).toBe(b.jahr.geld.toepfe.privat!.konto);
  });
  it.each(LAENDER.flatMap((l) => TEMPI.map((t) => [l, t] as const)))('%s %s: An der Spitze bis Silvester, an jedem Tag gibt es im Land etwas zu tun', (land, tempo) => {
    const { z, p, tage } = spielJahr({ ...WIE_IN_ECHT, start: land, morgens: einmal(nimm(land)) }, 'mensch', tempo, 5);
    expect(z.tag).toBe('2011-12-31');
    expect(amtVon(z)).toEqual({ land, amt: 'regierung' });
    expect(z.jahr.land[land].raus).toBeNull();
    // Der Auftrag verlangt mindestens einen Monat an der Spitze. Es sind über acht
    expect(Date.parse(z.tag) - Date.parse(z.jahr.land[land].seit!)).toBeGreaterThan(240 * 864e5);
    expect(tage.length).toBeGreaterThan(9);
    let y = anfangJahr(p, inhalte), leere = 0, mit = 0;
    for (const a of p.aktionen) {
      if (a.a === 'beginne' && y.tag !== '2011-11-22') (y.tag >= '2011-04-14' && !tagesThemen(y, inhalte).some((t) => istLandfrage(t.id)) ? leere++ : mit++);
      y = tueJahr(y, a, inhalte);
    }
    expect(mit).toBeGreaterThan(leere);
    expect(z.level).toEqual(LEVEL_START);
    expect(schlussbild(z, inhalte).laenderbilder.find((x) => x.id === land)).toMatchObject({ amt: 'regierung', echteRegierung: true });
  });
  it('Magdeburg läuft nach dem Wahlabend in Stuttgart weiter, mit gemerktem Rückhalt', () => {
    const { z } = spielJahr({ ...WIE_IN_ECHT, morgens: einmal(nimm('st')) }, 'umwelt', 'normal', 5, '2011-05-12');
    expect(amtVon(z)).toEqual({ land: 'st', amt: 'regierung' });
    expect(rolleIn(z, 'st')).toBe('landesregierung');
    expect(rolleIn(z, 'bw')).toBe('umwelt');
  });
  it('Land wechseln, kündigen und wiederkommen bringt nie Rückhalt', () => {
    let z = tueJahr(da('bw'), nimm('st'), inhalte);
    z.rueckhalt = 34;
    z = tueJahr(z, nimm('bw'), inhalte);
    expect([z.rueckhalt, amtVon(z)!.land]).toEqual([50, 'bw']);
    z.rueckhalt = 40;
    // Absage in Magdeburg ändert in Stuttgart nichts
    expect(amtVon(tueJahr(z, { a: 'amt', amt: 'frei' }, inhalte))!.land).toBe('bw');
    z = tueJahr(z, { a: 'amt', amt: 'frei', gebiet: 'bw' }, inhalte);
    expect(amtVon(z)).toBeNull();
    // Am selben Morgen gibt es weder dort noch in Magdeburg ein neues Amt, sonst nähme man jeden Tag, was gerade passt
    for (const l of LAENDER) expect(() => tueJahr(z, nimm(l, 'beratung'), inhalte)).toThrow('heute schon ein Amt abgegeben');
    const morgen = (x: JZ): JZ => ({ ...x, tag: '2011-04-15' });
    expect(tueJahr(morgen(z), nimm('bw'), inhalte).rueckhalt).toBe(40 - UMBILDUNG);
    z = tueJahr(morgen(z), nimm('st'), inhalte);
    expect(z.rueckhalt).toBe(34 - UMBILDUNG);
    expect(() => tueJahr(z, nimm('st'), inhalte)).toThrow('Da sitzt du schon');
    expect(tueJahr(z, nimm('st', 'regierung', 'energie'), inhalte).rueckhalt).toBe(34 - 2 * UMBILDUNG);
  });
  it('Als Beratung kürzen und am selben Morgen zurück an die Spitze geht nicht', () => {
    const z = tueJahr(tueJahr(da('bw'), nimm('bw'), inhalte), nimm('bw', 'beratung'), inhalte);
    expect(() => tueJahr(z, nimm('bw'), inhalte)).toThrow('heute schon ein Amt abgegeben');
  });
  it('Die Chefsache wirkt nur im eigenen Land und nur im Amt', () => {
    const z = tueJahr(da('bw'), nimm('bw', 'regierung', 'verkehr'), inhalte), w = (x: JZ, id: string) => wirklich(x, { level: { klima: 80 } }, 'verkehr', id).level!.klima!;
    expect(w(z, 'b01')).toBeGreaterThan(w(z, 'c01'));
    expect(w(tueJahr(z, { a: 'amt', amt: 'frei', gebiet: 'bw' }, inhalte), 'b01')).toBe(w(z, 'c01'));
  });
  it('Immer nur ein Amt: Land beendet Bund, Bund beendet Land', () => {
    let z = tueJahr(da('bw'), { a: 'platz', platz: 'regierung' }, inhalte);
    z = tueJahr(z, nimm('bw'), inhalte);
    expect(z.jahr.bund).toBeNull();
    z = tueJahr(z, { a: 'platz', platz: 'opposition' }, inhalte);
    expect([amtVon(z), z.jahr.bund]).toEqual([null, 'opposition']);
  });
  it('Ohne Rückhalt ist das Amt am Morgen weg, und die Regierung nimmt dich nicht wieder', () => {
    let z = tueJahr(da('st'), nimm('st'), inhalte);
    z.rueckhalt = LAND_RAUS - 5;
    z = tueJahr(z, { a: 'beginne', termine: [], privat: null, presse: false }, inhalte);
    z = tueJahr(z, { a: 'schlafen', handyAus: true }, inhalte);
    expect(z.jahr.land.st.raus).toBe(z.tag);
    expect(amtVon(z)).toBeNull();
    expect(z.jahr.meldungen.some((m) => m.art === 'land')).toBe(true);
    expect(() => tueJahr(z, nimm('st'), inhalte)).toThrow('getrennt');
    expect(angebotLand(z, 'st', null)!.aemter).not.toContain('regierung');
    expect(amtVon(tueJahr(z, nimm('st', 'opposition'), inhalte))!.amt).toBe('opposition');
  });
  it('Wer gleich im Land anfängt, darf mit jeder Partei an die Spitze', () => {
    for (const land of LAENDER) for (const partei of [null, 'schwarz', 'rot', 'gruen', 'gelb', 'dunkelrot'] as const) expect(angebotLand(da(land), land, partei)!.aemter, `${land} ${partei}`).toContain('regierung');
    expect(() => tueJahr(da('st'), nimm('bw'), inhalte)).toThrow('Vor der Wahl');
  });
  it('Volksabstimmung: echt, Ausstieg und am Quorum gescheitert', () => {
    const v = da('bw').jahr.volk, aus = (x: Partial<typeof v>) => zaehleAus({ ...v, ...x }, reg).ausgang;
    expect(zaehleAus(v, reg)).toMatchObject({ ja: reg.land_bw.abstimmung.ja, ausgang: 'weiterbau' });
    expect(aus({ ja: 120 })).toBe('quorum');
    expect(aus({ ja: 120, beteiligung: 100, quorum: 250 })).toBe('ausstieg');
  });
  it('Zufallsspiele in beiden Ländern, jede Rolle: heil, in den Grenzen, nachspielbar', () => {
    const w = (n: number) => (['regierung', 'opposition', 'beratung'] as const)[n % 3]!;
    let raus = 0;
    for (let i = 0; i < 24; i++) {
      const land = LAENDER[i % 2]!, { z, p, neu } = spielJahr({ ...WUERFELN, start: land, morgens: einmal(nimm(land, w(Math.floor(i / 2)))) }, 'mensch', TEMPI[i % 3]!, i);
      expect(z.phase).toBe('ende');
      for (const v of [z.rueckhalt, z.beliebt, z.nah, z.akku]) expect(v >= 0 && v <= 100).toBe(true);
      if (z.jahr.land[land].raus) raus++;
      if (i < 4) {
        expect(neu()).toEqual(z);
        expect(spieleJahr(pruefeJahrStand(JSON.stringify(p), inhalte), inhalte)).toEqual(z);
      }
    }
    expect(raus).toBeLessThan(24);
  });
  it('Antworten im Land bewegen nur die eigene Kasse', () => {
    const { z } = spielJahr({ ...WUERFELN, start: 'st', morgens: einmal(nimm('st')), antworte: (_z, a) => a.find((x) => x.w.land?.kasse) ?? echte(_z, a, '') }, 'mensch', 'ausfuehrlich', 2);
    expect(z.jahr.land.st.kasse).not.toBe(0);
    expect(z.jahr.land.bw.kasse).toBe(0);
  });
});
