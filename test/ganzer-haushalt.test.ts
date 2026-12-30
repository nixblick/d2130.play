import { describe, expect, it } from 'vitest';
import { inhalteJahr as inhalte } from '../src/inhalte';
import { bitcoinWert } from '../src/regeln/bitcoin';
import { etatGrund } from '../src/regeln/etat';
import { anfangJahr, gesperrtAlsNachrichtJahr, neuesJahr, tueJahr } from '../src/regeln/jahr';
import type { JZ } from '../src/regeln/jahr-kern';
import type { EtatEbene, LandId } from '../src/regeln/jahr-typen';
import { etatGeld, etatPosten, wendeLand } from '../src/regeln/land';
import { waage, zukunft } from '../src/regeln/zukunft';
import { jahrText } from '../src/ansicht/zukunft-text';

/** Der ganze Haushalt muss aufgehen, und wer regiert, muss aus den Schulden herauskommen können (Auftraggeber, 30.12.2026) */
const reg = inhalte.jahr!, EBENEN: EtatEbene[] = ['bund', 'bw', 'st'];
const bund = () => anfangJahr(neuesJahr('bundesregierung', 'normal', inhalte), inhalte);
const land = (l: LandId, amt: 'regierung' | 'opposition' = 'regierung'): JZ => ({ ...tueJahr(anfangJahr(neuesJahr('mensch', 'normal', inhalte, l), inhalte), { a: 'amt', amt, ressort: 'geld', ...(l === 'bw' && { gebiet: 'bw' }) }, inhalte), akku: 100 });
const dreh = (z: JZ, ebene: EtatEbene, plan: Record<string, number>, kredit?: number) => ({ ...tueJahr(z, { a: 'etat', ebene, plan, ...(kredit !== undefined && { kredit }) }, inhalte), akku: 100 });
const nacht = (z: JZ) => tueJahr(tueJahr(z, { a: 'beginne', termine: [], privat: null, presse: false }, inhalte), { a: 'schlafen', handyAus: true }, inhalte);
const KLUG = { grunderwerb: 20, finanzamt: 20, wirtschaft: -50, sonnenwind: 1000, kita: 25 };

describe('Der ganze Haushalt', () => {
  it.each(EBENEN)('%s: Alle Posten mit den Subventionen ergeben genau die Summe, alle Einnahmen auch', (n) => {
    const e = reg.etats[n], hilfe = (id: string) => { const s = reg.subventionen.find((x) => x.id === id)!; return Math.round((s.rechenwert ?? s.plan2011).bund!); };
    expect(e.posten.reduce((s, p) => s + p.betrag + (p.darin ?? []).reduce((t, id) => t + hilfe(id), 0), 0)).toBe(e.gesamt);
    expect(e.einnahmen.reduce((s, p) => s + p.betrag, 0) + e.schulden.neu).toBe(e.gesamt);
    expect(new Set([...e.posten, ...e.einnahmen].filter((p) => p.stufen).map((p) => p.id)).size).toBe([...e.posten, ...e.einnahmen].filter((p) => p.stufen).length);
  });
  it('Die Waage steht ohne Eingriff auf dem echten Plan und geht mit jedem Eingriff auf', () => {
    expect(waage(land('bw'), reg, 'bw')).toEqual({ rein: 38847, raus: 38847, neu: 0, offen: 0, fragen: 0 });
    expect(waage(land('st'), reg, 'st')).toEqual({ rein: 9257, raus: 9798, neu: 541, offen: 0, fragen: 0 });
    expect(waage(bund(), reg, 'bund')).toMatchObject({ rein: 257400, raus: 305800, neu: 48400 });
    const z = dreh(land('st'), 'st', { grunderwerb: 11, wirtschaft: -25 }, 25), w = waage(z, reg, 'st');
    expect(w.raus - w.rein).toBe(w.neu - w.offen);
    // Von 51 gestrichenen Millionen gehören dem Land nur 30 Prozent, der Rest fehlt bei den Einnahmen
    expect(w.raus).toBe(9798 - 51);
    expect(w.rein).toBe(9257 + 10 - 36);
    const b = dreh(bund(), 'bund', { versicherung: 5, bildung: 5 }), v = waage(b, reg, 'bund');
    expect([v.rein, v.raus]).toEqual([257400 + 531, 305800 + 582]);
  });
});

describe('Die Waage des Bundes', () => {
  it('stimmt an jedem Tag des Jahres, auch wenn die Ausgaben für 2012 noch fehlen', () => {
    for (let z = bund(); z.phase !== 'ende'; z = z.jahr.zwischenbild ? tueJahr(z, { a: 'weiter' }, inhalte) : nacht(z)) {
      const w = waage(z, reg, 'bund');
      expect(w.raus - w.rein, z.tag).toBe(w.neu);
      expect(w.rein, z.tag).toBeGreaterThan(200000);
    }
  });
});

describe('Steuern der Länder', () => {
  it('Der Satz steht im Haushalt und in der Frage auf demselben Regler, das Geld zählt nur einmal', () => {
    const w = inhalte.themen.find((t) => t.id === 'b02')!.antworten.find((a) => a.id === 'sechs')!.w.land!;
    expect(w.etat).toEqual({ grunderwerb: 20, kita: 50 });
    const g = (id: string, v: number) => etatGeld(etatPosten(reg, 'bw', id)!, v), z = structuredClone(land('bw')), y = structuredClone(dreh(land('bw'), 'bw', { grunderwerb: 20 }));
    for (const x of [z, y]) {
      wendeLand(x, reg, 'bw', w);
      expect(x.jahr.land.bw).toMatchObject({ kasse: g('grunderwerb', 20) + g('kita', 50), etat: { grunderwerb: 20, kita: 50 } });
    }
  });
  it('Vor der Frage billig machen und dann zusagen bringt nichts, danach zurückdrehen auch nicht', () => {
    const themen = inhalte.themen.find((t) => t.id === 'b02')!.antworten, sechs = themen.find((a) => a.id === 'sechs')!.w.land!, vier = themen.find((a) => a.id === 'vier')!.w.land!;
    const z = land('bw'), x = structuredClone(dreh(z, 'bw', { grunderwerb: -30 }));
    expect(x.beliebt).toBeGreaterThan(z.beliebt);
    wendeLand(x, reg, 'bw', sechs);
    expect(x.beliebt).toBe(z.beliebt);
    expect(x.level.wohlstand).toBe(z.level.wohlstand);
    const y = structuredClone(z);
    wendeLand(y, reg, 'bw', vier);
    const her = dreh(y, 'bw', { grunderwerb: 0, kita: 0 });
    expect(her.jahr.land.bw).toMatchObject({ kasse: 0, etat: {}, zugesagt: {} });
    expect(her.rueckhalt).toBeLessThanOrEqual(y.rueckhalt);
    expect(her.beliebt).toBeLessThanOrEqual(y.beliebt);
    for (const k of ['wohlstand', 'zusammenhalt'] as const) expect(her.level[k]).toBeLessThanOrEqual(y.level[k]);
  });
  it('Am Handy hebt niemand eine Steuer an', () => {
    const a = inhalte.themen.find((t) => t.id === 'b02')!.antworten.find((x) => x.id === 'sechs')!;
    expect(gesperrtAlsNachrichtJahr(land('bw'), a, inhalte)).toContain('nicht am Handy');
  });
  it('Die Opposition dreht weder Steuern noch Kredit', () => {
    const z = { ...land('bw', 'opposition'), beliebt: 90 };
    expect(etatGrund(z, reg, { a: 'etat', ebene: 'bw', plan: { grunderwerb: 10 } })).toContain('nur die Regierung');
    expect(etatGrund(z, reg, { a: 'etat', ebene: 'bw', plan: {}, kredit: 100 })).toContain('nur die Regierung');
  });
});

describe('Kredit und Schulden abzahlen', () => {
  it('Kredit füllt die Kasse, macht die Finanzen nicht besser und kostet Rückhalt', () => {
    const z = land('bw'), k = dreh(z, 'bw', {}, 300);
    expect(k.jahr.land.bw).toMatchObject({ kasse: 300, kredit: 300 });
    expect(k.level.finanzen).toBe(z.level.finanzen);
    expect(k.rueckhalt).toBe(z.rueckhalt - 6);
    const her = dreh(k, 'bw', {}, 0);
    expect(her.jahr.land.bw).toMatchObject({ kasse: 0, kredit: 0 });
    expect(her.rueckhalt).toBeLessThan(z.rueckhalt);
  });
  it('Abzahlen geht nur mit Geld, das da ist, und zählt bei den Finanzen extra', () => {
    const z = land('bw');
    expect(etatGrund(z, reg, { a: 'etat', ebene: 'bw', plan: {}, kredit: -100 })).toContain('übrig');
    const voll = dreh(z, 'bw', { grunderwerb: 20 }), weg = dreh(voll, 'bw', {}, -200);
    expect(weg.jahr.land.bw).toMatchObject({ kasse: 44, kredit: -200 });
    expect(weg.level.finanzen).toBeGreaterThan(voll.level.finanzen);
    expect(dreh(weg, 'bw', {}, 0).level).toEqual(voll.level);
    for (const kredit of [50, 1300, 0.5, NaN]) expect(etatGrund(z, reg, { a: 'etat', ebene: 'bw', plan: {}, kredit })).toContain('gibt es nicht');
    expect(etatGrund(bund(), reg, { a: 'etat', ebene: 'bund', plan: {}, kredit: 100 })).toContain('gibt es nicht');
  });
  it('Erst sparen und abzahlen, dann das Gesparte wieder ausgeben: Das geht nicht', () => {
    const z = dreh(dreh(land('st'), 'st', { wirtschaft: -100 }), 'st', {}, -50);
    expect(etatGrund(z, reg, { a: 'etat', ebene: 'st', plan: { wirtschaft: 0 } })).toContain('schon zum Abzahlen benutzt');
    expect(etatGrund(z, reg, { a: 'etat', ebene: 'st', plan: { wirtschaft: 0 }, kredit: 0 })).toBeNull();
    // Reißt ein Gespräch ein Loch, zählt das Abbezahlte bei den Finanzen nicht mehr extra
    const loch = structuredClone(z);
    wendeLand(loch, reg, 'st', { kasse: -61 });
    expect(loch.level.finanzen).toBe(land('st').level.finanzen);
  });
  it('Einen Kredit kleiner machen geht auch mit einem Loch in der Kasse', () => {
    const z = dreh(land('bw'), 'bw', { schulen: 4 }, 200);
    expect(z.jahr.land.bw.kasse).toBeLessThan(0);
    expect(etatGrund(z, reg, { a: 'etat', ebene: 'bw', plan: {}, kredit: 100 })).toBeNull();
  });
});

describe('Der Blick bis 2021', () => {
  const ende = (z: JZ, l: EtatEbene, u: 'tilgen' | 'halb' | 'sonne' = 'tilgen') => { const f = zukunft(z, reg, l, u), e = f.jahre.at(-1)!; return { f, weniger: e.echt - e.schulden, e }; };
  it.each(EBENEN)('%s: Wer nichts anfasst, bekommt genau den echten Weg', (l) => {
    for (const j of zukunft(l === 'bund' ? bund() : land(l), reg, l, 'halb').jahre) expect(j).toMatchObject({ schulden: j.echt, netto: 0, ertrag: 0, zinsen: 0, bitcoin: 0 });
  });
  it('Der Kreislauf trägt: Jedes Jahr ist mehr übrig, und wer in Sonne und Wind steckt, ist früher fertig', () => {
    const z = dreh(land('bw'), 'bw', KLUG), a = ende(z, 'bw'), h = ende(z, 'bw', 'halb');
    for (let i = 2; i < 10; i++) expect(a.f.jahre[i]!.netto).toBeGreaterThan(a.f.jahre[i - 1]!.netto);
    expect(a.weniger).toBeGreaterThan(1500);
    expect(a.e.zinslast).toBeLessThan(a.e.zinslastEcht);
    expect(h.f.jahre.at(-1)!.netto).toBeGreaterThan(a.f.jahre.at(-1)!.netto);
    expect(h.f.frei!).toBeLessThan(a.f.frei!);
  });
  it('Verteilen auf Pump frisst sich selbst, Bauen auf Pump trägt sich später', () => {
    const pump = ende(dreh(land('st'), 'st', { kommunen: 6, schulen: 6, strassen: 50 }, 175), 'st'), bau = ende(dreh(land('st'), 'st', { sonnenwind: 200 }, 200), 'st');
    expect(pump.weniger).toBeLessThan(-1500);
    expect(pump.f.frei).toBeNull();
    expect(pump.e.zinsen).toBeLessThan(-50);
    expect(bau.f.jahre[1]!.netto).toBeLessThan(0);
    expect(bau.e.netto).toBeGreaterThan(50);
  });
  it('Wer an Schulen spart, zahlt später drauf, und wer Geld liegen lässt, verliert die Hälfte', () => {
    expect(ende(dreh(land('bw'), 'bw', { schulen: -4 }), 'bw').e.ertrag).toBeLessThan(-50);
    const liegt = dreh(land('bw'), 'bw', { grunderwerb: 20 }), weg = dreh(liegt, 'bw', {}, -200);
    expect(ende(liegt, 'bw').f.jahre[0]!.netto).toBe(122);
    expect(ende(weg, 'bw').f.jahre[0]!.netto).toBe(222);
  });
  it('Deiche helfen genau 2013', () => {
    const j = ende(dreh(land('st'), 'st', { hochwasser: 100 }, 100), 'st').f.jahre;
    expect(j[1]!.ertrag).toBeGreaterThan(200);
    expect(j[2]!.ertrag).toBeLessThan(20);
  });
  it('Vom Hochwasser redet nur, wer an den Deichen gedreht hat', () => {
    expect(jahrText(zukunft(dreh(bund(), 'bund', { finanzen: 20 }), reg, 'bund'), 1)).not.toContain('Hochwasser');
    expect(jahrText(zukunft(dreh(land('st'), 'st', { hochwasser: 100 }, 100), reg, 'st'), 1)).toContain('Deiche halten');
  });
  it('Geliehenes Geld, das liegen bleibt, wird weder weniger noch mehr', () => {
    expect(ende(dreh(land('bw'), 'bw', {}, 400), 'bw').f.jahre[0]!.netto).toBe(0);
  });
  it('An der Heizung sparen kostet im Jahr nie mehr, als es spart', () => {
    for (const j of zukunft(dreh(land('bw'), 'bw', { gebaeude: -20 }), reg, 'bw').jahre) expect(j.netto).toBeGreaterThanOrEqual(-130);
  });
  it('Aktien verkaufen bringt einmal Geld und fehlt danach jedes Jahr', () => {
    const j = ende(dreh(bund(), 'bund', { verkauf: 5000 }), 'bund').f.jahre;
    expect(j[0]!.netto).toBe(5000);
    expect(j[1]).toMatchObject({ regler: 0, ertrag: -300 });
  });
  it('Zu jedem Jahr gibt es einen heilen Satz', () => {
    for (const z of [land('bw'), dreh(land('bw'), 'bw', KLUG), dreh(land('bw'), 'bw', { schulen: 4 }), dreh(land('bw'), 'bw', { schulen: -4, wasser: -40 })]) for (const u of ['tilgen', 'halb', 'sonne'] as const) {
      const f = zukunft(z, reg, 'bw', u);
      f.jahre.forEach((_, i) => expect(jahrText(f, i)).toMatch(/^[^{}]+\.$/));
      expect(jahrText(f, 3)).not.toMatch(/undefined|NaN|null/);
    }
  });
});

describe('Die Kaffeekasse', () => {
  const kauf = { a: 'bitcoin', ebene: 'st', tu: 'kaufen' } as const;
  it('Einmal, nur wer regiert, zum echten Kurs, und die Landeskasse merkt nichts', () => {
    const z = land('st'), n = tueJahr(z, kauf, inhalte), b = n.jahr.bitcoin!, monat = reg.geld.bitcoin.monate[z.tag.slice(5, 7)]!;
    expect(bitcoinWert(b.muenzen, monat)).toBe(10000);
    expect(n.jahr.land.st.kasse).toBe(0);
    expect(n.level).toEqual(z.level);
    expect(n.rueckhalt).toBe(z.rueckhalt - 2);
    expect(() => tueJahr(n, kauf, inhalte)).toThrow('Einmal reicht');
    expect(() => tueJahr(z, { ...kauf, ebene: 'bw' }, inhalte)).toThrow('wer hier regiert');
    expect(() => tueJahr(z, { ...kauf, tu: 'verkaufen' }, inhalte)).toThrow('nichts zu verkaufen');
    expect(zukunft(n, reg, 'st').jahre.at(-1)!.bitcoin).toBe(bitcoinWert(b.muenzen, reg.geld.bitcoin.jahre[2021]!));
    const v = tueJahr(n, { ...kauf, tu: 'verkaufen' }, inhalte);
    expect(v.jahr.bitcoin!.verkauft!.euro).toBe(10000);
    expect(() => tueJahr(v, kauf, inhalte)).toThrow('Einmal reicht');
  });
  it('Springt der Kurs, redet der Flur darüber', () => {
    let z = tueJahr(land('st'), kauf, inhalte);
    while (z.tag < '2011-07-01') z = z.jahr.zwischenbild ? tueJahr(z, { a: 'weiter' }, inhalte) : nacht(z);
    expect(z.jahr.chronik.filter((m) => m.art === 'bitcoin').map((m) => m.tag)).toEqual(['2011-04-01', '2011-05-01', '2011-06-01']);
  });
});
