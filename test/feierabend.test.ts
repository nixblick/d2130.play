import { describe, expect, it } from 'vitest';
import { inhalte } from '../src/inhalte';
import { akkuVorschau, alsNachricht, anfang, handyRest, LEVEL, nachholbar, neuesProtokoll, tagesBeitraege, tagesPrivat, tue, sichtbar, wirklich } from '../src/regeln/spiel';
import type { Tempo, Zustand } from '../src/regeln/typen';
import { durchlauf, garNichts, wuerfeln } from './helfer';

const TEMPI: Tempo[] = ['zuegig', 'normal', 'ausfuehrlich'];

describe('Feierabend und Handy', () => {
  const los = () => tue(anfang(neuesProtokoll('mensch', 'normal', inhalte), inhalte), { a: 'beginne', termine: [], privat: null, presse: false }, inhalte);
  const schreibe = (z: Zustand) => {
    const t = nachholbar(z, inhalte)[0]!;
    return { a: 'nachholen', id: t.id, wahl: sichtbar(z, t).find((a) => a.echt)!.id } as const;
  };
  it('Antworten am Handy kosten keine Arbeitszeit', () => {
    const z = anfang(neuesProtokoll('mensch', 'normal', inhalte), inhalte);
    expect(tue(z, { a: 'handy', id: 'n01', wahl: 0 }, inhalte).rest).toBe(z.rest);
  });
  it('Privates und Handy teilen sich vier Stunden, das Handy bekommt höchstens zwei', () => {
    let z = los();
    expect(handyRest(z)).toBe(120);
    for (let i = 0; i < 4; i++) z = tue(z, schreibe(z), inhalte);
    expect(handyRest(z)).toBe(0);
    expect(() => tue(z, schreibe(z), inhalte)).toThrow();
    expect(() => tue(z, { a: 'schlafen', handyAus: true }, inhalte)).toThrow();
    const a = tue(z, { a: 'schlafen', handyAus: false }, inhalte), b = tue(los(), { a: 'schlafen', handyAus: true }, inhalte);
    expect(b.nah).toBeGreaterThan(a.nah);
    expect(b.akku).toBeGreaterThan(a.akku);
  });
  const tag = (akku: number, presse: boolean, presseAbend?: boolean) => {
    const z = anfang(neuesProtokoll('mensch', 'normal', inhalte), inhalte);
    z.akku = akku;
    return tue(z, { a: 'beginne', termine: [], privat: tagesPrivat(z, inhalte)[0]!.id, presse, ...(presseAbend === undefined ? {} : { presseAbend }) }, inhalte);
  };
  it('Presse bei den Terminen verdirbt den Feierabend nicht, nur Presse am Abend halbiert ihn', () => {
    const p = tagesPrivat(tag(20, false), inhalte)[0]!;
    expect(tag(20, true, false)).toMatchObject({ akku: 20 + p.akku, nah: 60 + p.nah, beliebt: 30 });
    expect(tag(20, false, true)).toMatchObject({ akku: 20 + Math.floor(p.akku / 2), nah: 60, beliebt: 36 });
  });
  it('Die Vorschau im Plan stimmt mit dem Tag überein', () => {
    for (const abend of [true, false]) {
      const z = tag(50, false, abend), p = tagesPrivat(z, inhalte)[0]!;
      expect(akkuVorschau({ ...z, akku: 50 }, 0, p, abend).abend).toBe(z.akku);
    }
    expect(akkuVorschau({ ...los(), akku: 43 }, 3, null, false)).toEqual({ danach: 7, abend: 7, matt: true });
    expect(akkuVorschau({ ...los(), akku: 44 }, 3, null, false).matt).toBe(false);
  });
  it('Drei Termine am Tag hält man durch, wenn man abends ohne Presse etwas Privates macht', () => {
    for (const tempo of TEMPI) for (let s = 1; s < 15; s++) {
      const { p } = durchlauf({ ...wuerfeln, abends: false, handy: () => false, presse: () => true }, 'mensch', tempo, s);
      let z = anfang(p, inhalte), tief = 100;
      for (const a of p.aktionen) {
        z = tue(z, a.a === 'beginne' ? { ...a, presseAbend: false } : a, inhalte);
        if (z.phase === 'planen') tief = Math.min(tief, z.akku);
      }
      expect(tief).toBeGreaterThanOrEqual(50);
    }
  });
  it('Eine Nachricht wirkt schwächer als ein Besuch', () => {
    const z = los();
    for (const t of inhalte.themen)
      for (const a of t.antworten)
        for (const k of LEVEL) expect(Math.abs(alsNachricht(z, a.w, t.farbe).level![k] ?? 0)).toBeLessThanOrEqual(Math.abs(wirklich(z, a.w, t.farbe).level![k] ?? 0));
  });
  it('Nachrichten allein gelten nicht als Handeln', () => {
    const z = los();
    const n = tue(z, schreibe(z), inhalte);
    expect(tue(n, { a: 'schlafen', handyAus: false }, inhalte).liegen.length).toBeGreaterThan(5);
  });
});

describe('Nichts wird doppelt gezählt', () => {
  it('Tag ohne Termin mit ablaufender Frist: ein Eintrag je Thema', () => {
    for (const tempo of TEMPI) {
      const { p } = durchlauf(garNichts, 'mensch', tempo);
      let z = anfang(p, inhalte);
      for (const a of p.aktionen) {
        z = tue(z, a, inhalte);
        const ids = z.liegen.map((l) => l.thema);
        expect(new Set(ids).size).toBe(ids.length);
      }
    }
  });
  it('Dasselbe Thema zieht beim zweiten Mal nur halb', () => {
    const z = anfang(neuesProtokoll('mensch', 'normal', inhalte), inhalte);
    const einmal = wirklich(z, { level: { demokratie: 40 } }, 'geld', 'g90').level!.demokratie!;
    expect(wirklich({ ...z, male: { g90: 1 } }, { level: { demokratie: 40 } }, 'geld', 'g90').level!.demokratie).toBe(einmal / 2);
  });
  it('Meldungen kann nur beantworten, wer sie bekommen hat', () => {
    const z = anfang(neuesProtokoll('mensch', 'normal', inhalte), inhalte);
    expect(() => tue(z, { a: 'handy', id: 'n35', wahl: 0 }, inhalte)).toThrow();
  });
  it('Meldungen ohne Vorgeschichte verschieben das Land nicht', () => {
    for (const n of inhalte.nachrichten) if (!n.wenn) for (const a of n.antworten ?? []) expect([a.w?.level, a.w?.bw, a.w?.st, a.w?.atom].filter(Boolean), n.id).toEqual([]);
  });
});

describe('Stille Tage', () => {
  it('Am 11. und 12. März gibt es keine Beiträge und nur ein ruhiges Angebot', () => {
    for (const tag of ['2011-03-11', '2011-03-12']) {
      const z = { ...anfang(neuesProtokoll('mensch', 'normal', inhalte), inhalte), tag };
      expect(tagesBeitraege(z, inhalte)).toEqual([]);
      expect(tagesPrivat(z, inhalte).map((p) => p.id)).toEqual(['zuhause']);
    }
  });
});
