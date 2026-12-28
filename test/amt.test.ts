import { describe, expect, it } from 'vitest';
import { inhalte } from '../src/inhalte';
import { register } from '../src/inhalte/fragen';
import { pruefe } from '../src/ansicht/speicher';
import { AMT_GEBIET, anfang, angebot, gesperrt, gesperrtAlsNachricht, neuesProtokoll, nachrichten, rolleIn, RUECKHALT_KNAPP, RUECKHALT_START, sichtbar, spiele, TAGE, tagesThemen, tue, verschiebung, WAHL_ST, wirklich } from '../src/regeln/spiel';
import type { Amt, Rolle, Tempo, Zustand } from '../src/regeln/typen';
import { keinDelta, waehleSt } from '../src/regeln/wahl';
import { durchlauf, passend, wieInEcht, wuerfeln } from './helfer';

const TEMPI: Tempo[] = ['zuegig', 'normal', 'ausfuehrlich'];
const ROLLEN: Rolle[] = ['mensch', 'gewerkschaft', 'umwelt'];
const AEMTER: Amt[] = ['regierung', 'opposition', 'beratung'];
const DANACH = TAGE.ausfuehrlich.filter((t) => t > WAHL_ST);
/** Ein Morgen nach der Wahl, sonst alles wie am Anfang */
const nach = (mehr: Partial<Zustand> = {}, rolle: Rolle = 'mensch'): Zustand => ({
  ...anfang(neuesProtokoll(rolle, 'ausfuehrlich', inhalte), inhalte), tag: '2011-03-21', tagNr: TAGE.ausfuehrlich.indexOf('2011-03-21'), wahlSt: waehleSt(keinDelta(), 0), ...mehr,
});

describe('Der Anruf nach der Wahl', () => {
  it('kommt erst nach der Wahl und hängt davon ab, was aus der eigenen Partei wurde', () => {
    expect(angebot(anfang(neuesProtokoll('mensch', 'normal', inhalte), inhalte), 'rot')).toBeNull();
    expect(angebot(nach(), 'rot')).toMatchObject({ wer: 'regierung', aemter: ['regierung', 'beratung', 'frei'] });
    expect(angebot(nach(), 'dunkelrot')).toMatchObject({ wer: 'opposition', aemter: ['opposition', 'frei'] });
    // Gelb kam nicht in den Landtag
    expect(angebot(nach(), 'gelb')).toMatchObject({ wer: 'rat', aemter: ['beratung', 'frei'] });
    expect(angebot(nach(), null)).toMatchObject({ wer: 'rat' });
    expect(angebot(nach({ wahlSt: waehleSt(keinDelta(), 40) }), 'dunkelrot')!.wer).toBe('regierung');
    expect(angebot(nach({ wahlSt: waehleSt(keinDelta(), 40) }), 'schwarz')!.wer).toBe('opposition');
  });
  it('Findet sich keine Mehrheit, bleibt die alte Regierung im Amt', () => {
    expect(angebot(nach({ wahlSt: { ...waehleSt(keinDelta(), 0), regierung: [] } }), 'schwarz')).toMatchObject({ wer: 'regierung', regierung: ['schwarz', 'rot'] });
  });
  it('Vor der Wahl, mitten am Tag oder mit erfundenem Titel geht es nicht, zurücktreten geht jeden Morgen', () => {
    const z = nach();
    expect(() => tue(anfang(neuesProtokoll('mensch', 'normal', inhalte), inhalte), { a: 'amt', amt: 'regierung' }, inhalte)).toThrow();
    expect(() => tue({ ...z, phase: 'abend' }, { a: 'amt', amt: 'regierung' }, inhalte)).toThrow();
    expect(() => tue(z, { a: 'amt', amt: 'kaiser' as Amt }, inhalte)).toThrow();
    const im = tue(z, { a: 'amt', amt: 'regierung' }, inhalte);
    expect(tue(im, { a: 'amt', amt: 'frei' }, inhalte)).toMatchObject({ amt: 'frei', rolle: 'mensch' });
    expect(tagesThemen(tue(im, { a: 'amt', amt: 'frei' }, inhalte), inhalte)).toEqual(tagesThemen(z, inhalte));
  });
  it('In jedem Tempo bleiben danach mindestens zwei Spieltage', () => {
    for (const t of TEMPI) expect(TAGE[t].filter((d) => d > WAHL_ST).length, t).toBeGreaterThanOrEqual(2);
  });
});

describe('Im Amt', () => {
  it('gilt es nur in Sachsen-Anhalt, sonst behält man Rolle und Fragen', () => {
    for (const rolle of ROLLEN) for (const amt of AEMTER) for (const tag of DANACH) {
      const ohne = nach({ tag }, rolle), mit = nach({ tag, amt }, rolle);
      for (const g of ['bund', 'bw'] as const) {
        expect(rolleIn(mit, g)).toBe(rolle);
        expect(tagesThemen(mit, inhalte, g)).toEqual(tagesThemen(ohne, inhalte, g));
        expect(tagesThemen(mit, inhalte, g).length).toBeGreaterThanOrEqual(3);
      }
      const st = tagesThemen(mit, inhalte, AMT_GEBIET);
      expect(st.length, `${amt} ${tag}`).toBeGreaterThanOrEqual(3);
      for (const t of st) {
        expect(t.fuer).toContain(rolleIn(mit, 'st'));
        expect(sichtbar(mit, t).length, t.id).toBeGreaterThanOrEqual(3);
      }
    }
  });
  it('beschließt nur die Regierung', () => {
    for (const t of inhalte.themen.filter((x) => x.fuer.includes('landesregierung'))) {
      expect(sichtbar(nach({ amt: 'regierung' }), t).some((a) => a.beschluss), t.id).toBe(true);
      for (const amt of ['opposition', 'beratung'] as Amt[]) expect(sichtbar(nach({ amt }), t).some((a) => a.beschluss), t.id).toBe(false);
    }
  });
  it('Jede eigene Antwort verschiebt noch etwas, obwohl die Wahl vorbei ist', () => {
    for (const amt of AEMTER) {
      const z = nach({ amt });
      for (const t of inhalte.themen.filter((x) => x.fuer.includes(rolleIn(z, 'st')))) for (const a of sichtbar(z, t).filter((x) => !x.echt)) {
        const vor = JSON.stringify({ ...z, phase: 'termin', plan: [t.id] });
        const n = tue({ ...z, phase: 'termin', plan: [t.id], presseHeute: a.presse === 'nur_mit', runde: { ...t, gebiet: 'st' } as never }, { a: 'antwort', wahl: a.id }, inhalte);
        expect([n.level, n.bw, n.beliebt], `${t.id}.${a.id}`).not.toEqual([z.level, z.bw, z.beliebt]);
        expect(JSON.stringify({ ...z, phase: 'termin', plan: [t.id] })).toBe(vor);
      }
    }
  });
});

describe('Rückhalt der Koalition', () => {
  const themen = inhalte.themen.filter((t) => t.fuer.includes('landesregierung'));
  it('Fehlt er, geht kein eigener Beschluss mehr, aber jedes Gespräch hat einen Ausweg', () => {
    for (const presseHeute of [true, false]) for (const ton of [40, 100]) {
      const z = nach({ amt: 'regierung', rueckhalt: RUECKHALT_KNAPP - 1, presseHeute, ton });
      for (const t of themen) {
        const alle = sichtbar(z, t);
        for (const a of alle.filter((x) => x.beschluss && !x.echt)) expect(gesperrt(z, a), `${t.id}.${a.id}`).toBeTruthy();
        expect(alle.some((a) => !gesperrt(z, a)), t.id).toBe(true);
        if (ton === 40 && !presseHeute) expect(alle.some((a) => !gesperrt(z, a) && (a.w.rueckhalt ?? 0) > 0), `${t.id}: kein Weg zurück`).toBe(true);
      }
    }
  });
  it('Zwei harte Alleingänge verbrauchen ihn, eine Nacht bringt etwas zurück', () => {
    const wahl = (z: Zustand, id: string, a: string) => tue({ ...z, phase: 'termin', plan: [id], stelle: 0, runde: { ...inhalte.themen.find((t) => t.id === id)! } as never }, { a: 'antwort', wahl: a }, inhalte);
    let z = wahl(nach({ amt: 'regierung' }), 's15', 'alle');
    expect(z.rueckhalt).toBeLessThan(RUECKHALT_START);
    z = wahl(z, 's14', 'sofort');
    expect(z.rueckhalt).toBeLessThan(RUECKHALT_KNAPP);
    const morgen = tue({ ...z, phase: 'abend', runde: null }, { a: 'schlafen', handyAus: false }, inhalte);
    expect(morgen.rueckhalt).toBe(z.rueckhalt + 5);
  });
  it('zählt nur mit Regierungsamt und wird nur dort gezeigt', () => {
    const a = themen.find((t) => t.id === 'w14')!.antworten.find((x) => x.id === 'posten')!;
    for (const [amt, soll] of [['regierung', 1], ['beratung', 0], [null, 0]] as const) {
      const z = nach({ amt });
      expect(verschiebung(z, wirklich(z, a.w, 'wahl', 'w14')).du.rueckhalt).toBe(soll);
    }
  });
  it('Beschlüsse fallen am Tisch, nicht am Handy', () => {
    const z = nach({ amt: 'regierung', phase: 'abend' });
    for (const t of themen) for (const a of sichtbar(z, t)) if (a.beschluss) expect(!!gesperrtAlsNachricht(z, a), `${t.id}.${a.id}`).toBe(!a.echt);
  });
});

describe('Spielstand und Nachrichten im Amt', () => {
  it('Der Spielstand merkt sich das Amt, aber nie die Partei', () => {
    for (let s = 1; s < 40; s++) {
      const { z, p } = durchlauf(wuerfeln, ROLLEN[s % 3]!, TEMPI[s % 3]!, s * 5);
      expect(pruefe(JSON.stringify(p), inhalte)).toEqual(p);
      expect(spiele(p, inhalte)).toEqual(z);
      expect(JSON.stringify(p)).not.toMatch(/partei/i);
    }
  });
  it('Post fürs Amt bekommt nur, wer eins hat', () => {
    const mitAmt = inhalte.nachrichten.filter((n) => n.amt).map((n) => n.id);
    const da = (amt: Amt | null) => DANACH.flatMap((tag) => nachrichten(nach({ amt, tag, phase: 'abend' }), inhalte)).map((n) => n.id).filter((id) => mitAmt.includes(id));
    expect(da(null)).toEqual([]);
    expect(da('frei')).toEqual([]);
    for (const a of AEMTER) expect(new Set(da(a)).size, a).toBeGreaterThanOrEqual(2);
  });
  it('Spiel und Fragen meinen dasselbe Gebiet und denselben ersten Tag', () => {
    for (const r of (register.rollen as { id: string; amt?: { gebiet: string; ab: string } }[]).filter((x) => x.amt)) {
      expect(r.amt!.gebiet).toBe(AMT_GEBIET);
      expect(r.amt!.ab).toBe(DANACH[0]);
    }
  });
  it('Wer nur im Amt arbeitet, hat jeden Tag etwas zu tun', () => {
    for (const tempo of TEMPI) for (const amt of AEMTER) {
      let kleinste = 9;
      durchlauf({ ...wieInEcht, amt: () => amt, abends: false, waehle: (z, themen) => {
        const st = passend(themen.filter((t) => z.wahlSt && t.gebiet === 'st'));
        if (z.wahlSt) kleinste = Math.min(kleinste, st.length);
        return st;
      } }, 'mensch', tempo, 2);
      expect(kleinste, `${tempo} ${amt}`).toBeGreaterThanOrEqual(2);
    }
  });
});
