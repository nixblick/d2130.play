import { describe, expect, it } from 'vitest';
import { inhalte } from '../src/inhalte';
import { anfang, gesperrtAlsNachricht, LEVEL, nachholbar, neuesProtokoll, sichtbar, tagesThemen, tue } from '../src/regeln/spiel';
import type { Rolle, Zustand } from '../src/regeln/typen';

const los = (mehr: Partial<Zustand> = {}, rolle: Rolle = 'mensch'): Zustand => ({ ...anfang(neuesProtokoll(rolle, 'ausfuehrlich', inhalte), inhalte), ...mehr });
const leererTag = (z: Zustand) => tue(tue(z, { a: 'beginne', termine: [], privat: null, presse: false }, inhalte), { a: 'schlafen', handyAus: false }, inhalte);
const schaden = (z: Zustand) => {
  const n = leererTag(z);
  return { level: LEVEL.map((k) => n.level[k] - z.level[k]), bw: n.bw, st: n.st, liegen: n.liegen };
};

// Aus der Gegenprüfung vom 28.12., Punkte K1 und K5
describe('Liegenlassen', () => {
  it('trifft alle gleich: Weder ein leerer Akku noch Beliebtheit oder Kameras ändern die Strafe', () => {
    const soll = schaden(los());
    expect(soll.liegen.length).toBeGreaterThan(5);
    for (const mehr of [{ akku: 0 }, { beliebt: 90 }, { presseHeute: true }, { akku: 0, beliebt: 90, presseHeute: true }]) expect(schaden(los(mehr)), JSON.stringify(mehr)).toEqual(soll);
  });
  it('wird auch im schnellen Tempo und beim dritten Mal nicht größer, nur weil man beliebt ist', () => {
    const lauf = (beliebt: number) => {
      let z: Zustand = { ...anfang(neuesProtokoll('mensch', 'zuegig', inhalte), inhalte), beliebt };
      for (let i = 0; i < 3; i++) z = { ...leererTag(z), beliebt };
      return [z.level, z.bw, z.st];
    };
    expect(lauf(95)).toEqual(lauf(30));
  });
  it('kennt keinen Zuschlag im eigenen Fachgebiet', () => {
    for (const t of inhalte.themen.filter((x) => x.fuer.includes('mensch') && x.fuer.includes('gewerkschaft'))) {
      const wie = (rolle: Rolle) => leererTag(los({}, rolle)).liegen.some((l) => l.thema === t.id);
      if (!wie('mensch') || !wie('gewerkschaft')) continue;
      const allein = { ...inhalte, themen: [t] };
      const s = (rolle: Rolle) => { const z = los({}, rolle), n = tue(tue(z, { a: 'beginne', termine: [], privat: null, presse: false }, allein), { a: 'schlafen', handyAus: false }, allein); return [n.level, n.bw, n.st]; };
      expect(s('mensch'), t.id).toEqual(s('gewerkschaft'));
    }
  });
  it('Presse vom Vortag wirkt am nächsten Morgen nicht nach', () => {
    const z = tue(tue(los(), { a: 'beginne', termine: [], privat: null, presse: true }, inhalte), { a: 'schlafen', handyAus: false }, inhalte);
    expect(z.presseHeute).toBe(false);
  });
});

describe('Per Nachricht erledigt', () => {
  const abend = (z: Zustand) => tue(z, { a: 'beginne', termine: [], privat: null, presse: false }, inhalte);
  const schreibe = (z: Zustand, id: string) => {
    const t = nachholbar(z, inhalte).find((x) => x.id === id)!;
    return tue(z, { a: 'nachholen', id, wahl: sichtbar(z, t).find((a) => !gesperrtAlsNachricht(z, a))!.id }, inhalte);
  };
  it('Ein beantwortetes Thema wird auch an späteren leeren Tagen nicht bestraft, bleibt aber für einen Termin offen', () => {
    const z = abend(los()), t = nachholbar(z, inhalte).find((x) => !x.wieder && !x.frist && x.bis >= '2011-03-10')!;
    let n = tue(schreibe(z, t.id), { a: 'schlafen', handyAus: false }, inhalte);
    expect(n.liegen.map((l) => l.thema)).not.toContain(t.id);
    expect(tagesThemen(n, inhalte).map((x) => x.id)).toContain(t.id);
    n = leererTag(n);
    expect(n.liegen.map((l) => l.thema)).not.toContain(t.id);
  });
  it('Wiederkehrendes lässt sich nach ein paar Tagen wieder beantworten und zieht dann schwächer', () => {
    for (const t of inhalte.themen.filter((x) => x.wieder)) {
      const z: Zustand = { ...los({}, t.fuer[0] as Rolle), phase: 'abend', tisch: [t.id] };
      const n = schreibe(z, t.id);
      expect(nachholbar(n, inhalte)).toEqual([]);
      expect(n.male[t.id]).toBe(1);
      const spaeter = { ...n, tagNr: n.tagNr + t.wieder!, amHandy: 0, abend: 240 };
      expect(nachholbar(spaeter, inhalte).map((x) => x.id), t.id).toEqual([t.id]);
    }
  });
  it('Was eine zweite Runde braucht, geht nicht als Nachricht, sonst fiele sie weg', () => {
    const z = los({ phase: 'abend' });
    const lang = inhalte.themen.flatMap((t) => t.antworten.filter((a) => a.weiter));
    expect(lang.length).toBeGreaterThan(0);
    for (const a of lang) expect(gesperrtAlsNachricht(z, a), a.id).toBeTruthy();
  });
});
