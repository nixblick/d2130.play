import { describe, expect, it } from 'vitest';
import { inhalteJahr as inhalte } from '../src/inhalte';
import { anfangJahr, neuesJahr } from '../src/regeln/jahr';
import { blatt, finanzen, geldSteuer, geldSubvention, wertSteuer, zaehlt } from '../src/regeln/jahr-geld';
import { standVon, wendeJahr, type JZ } from '../src/regeln/jahr-kern';
import type { HebelId, JahrWirkung } from '../src/regeln/jahr-typen';
import soll from './staende/geld-soll.json';

const reg = inhalte.jahr!;
export const am = (tag: string, mehr: Partial<JZ> = {}): JZ => ({ ...anfangJahr(neuesJahr('bundesregierung', 'ausfuehrlich', inhalte), inhalte), tag, ...mehr });
const tu = (z: JZ, w: JahrWirkung, pfad: string) => wendeJahr(z, reg, w, { pfad, name: pfad });

describe('Geld', () => {
  it('Jeder Hebel und jede Steuerstufe rechnet auf den Euro wie die Vorlage in d2130.fragen', () => {
    expect(soll.subventionen.length).toBeGreaterThan(200);
    for (const s of soll.subventionen) expect(geldSubvention(reg, s as { id: string; hebel: HebelId; um: number }), `${s.id} ${s.hebel} ${s.um}`).toEqual(s.soll);
    for (const s of soll.steuern) expect(geldSteuer(reg, s), `${s.id} ${s.stufe}`).toEqual(s.soll);
  });
  it('Die Beispiele aus der Bauvorlage stimmen', () => {
    const g = (id: string, hebel: HebelId, um: number) => Object.values(geldSubvention(reg, { id, hebel, um }));
    expect(g('sub-hotels', 'kuerzen', 100)).toEqual([306, 456, 399]);
    expect(g('sub-hotels', 'auslaufen', 100)).toEqual([76, 456, 399]);
    expect(g('sub-agrardiesel', 'kuerzen', 25)).toEqual([56, 84, 0]);
    expect(g('sub-steinkohle', 'kuerzen', 100)).toEqual([108, 1080, 0]);
    expect(Object.values(geldSteuer(reg, { id: 'umsatz_regel', stufe: 1 }))).toEqual([2745, 4096, 3504]);
    const alle = reg.subventionen.filter((s) => s.spiel.hebel.includes('kuerzen')).map((s) => geldSubvention(reg, { id: s.id, hebel: 'kuerzen', um: 25 }));
    expect([alle.reduce((s, x) => s + x.bund2012, 0), alle.reduce((s, x) => s + x.voll, 0)]).toEqual([2775, 4893]);
  });
  it('Derselbe Posten zählt nie doppelt: Es gilt die letzte Entscheidung, im Paket die stärkere', () => {
    const z = am('2011-02-01');
    tu(z, { subvention: [{ id: 'sub-handwerker', hebel: 'kuerzen', um: 50 }] }, 'h02.kuerzen');
    const einmal = blatt(z, reg).ersparnis2012, gruppen = { ...z.jahr.gruppen };
    expect(einmal).toBe(geldSubvention(reg, { id: 'sub-handwerker', hebel: 'kuerzen', um: 50 }).bund2012);
    tu(z, { subvention: [{ id: 'sub-handwerker', hebel: 'kuerzen', um: 25 }, { id: 'sub-kerosin', hebel: 'kuerzen', um: 25 }] }, 'h22.sparen');
    expect(z.jahr.vorhaben.filter((v) => v.id === 'sub-handwerker')).toHaveLength(1);
    expect(blatt(z, reg).ersparnis2012).toBe(einmal + geldSubvention(reg, { id: 'sub-kerosin', hebel: 'kuerzen', um: 25 }).bund2012);
    expect(z.jahr.gruppen.handwerk).toBe(gruppen.handwerk);
    tu(z, { subvention: [{ id: 'sub-handwerker', hebel: 'auslaufen' }] }, 'x');
    expect(blatt(z, reg).zeilen.filter((v) => v.id === 'sub-handwerker').map((v) => v.hebel)).toEqual(['auslaufen']);
  });
  it('Eine Steuer zweimal auf dieselbe Stufe zu stellen ändert nichts mehr', () => {
    const z = am('2011-10-21');
    tu(z, { steuer: [{ id: 'progression', stufe: -1 }] }, 'h21.einloesen');
    const e = blatt(z, reg).ersparnis2012, level = { ...z.level }, partner = { ...z.jahr.einfluss };
    tu(z, { steuer: [{ id: 'progression', stufe: -1 }] }, 'r18.einloesen');
    expect([blatt(z, reg).ersparnis2012, z.level, z.jahr.einfluss]).toEqual([e, level, partner]);
  });
  it('Die Reform der 7 Prozent enthält Hotels und Bücher, vorher wie nachher', () => {
    for (const vorher of [true, false]) {
      const z = am('2011-10-21'), hotel = () => tu(z, { subvention: [{ id: 'sub-hotels', hebel: 'kuerzen', um: 100 }] }, 'h11.kuerzen');
      if (vorher) hotel();
      tu(z, { steuer: [{ id: 'umsatz_ermaessigt', stufe: 1 }] }, 'h19.reform');
      if (!vorher) hotel();
      expect(blatt(z, reg).ersparnis2012).toBe(geldSteuer(reg, { id: 'umsatz_ermaessigt', stufe: 1 }).bund2012);
      expect(z.jahr.vorhaben.filter(zaehlt)).toHaveLength(1);
    }
  });
  it('Je Antwort höchstens 10 je Level und 20 je Partner, Gruppe und Land, auch beim Rasenmäher', () => {
    const z = am('2011-08-31'), vorher = { ...z.level };
    tu(z, { subvention: reg.subventionen.filter((s) => s.spiel.hebel.includes('kuerzen')).map((s) => ({ id: s.id, hebel: 'kuerzen', um: 100 })) }, 'alles');
    for (const v of [z.jahr.einfluss, z.jahr.gruppen, z.jahr.laender]) for (const [k, n] of Object.entries(v)) expect(Math.abs(n), k).toBeLessThanOrEqual(20);
    for (const k of Object.keys(vorher) as (keyof typeof vorher)[]) expect(Math.abs(z.level[k] - vorher[k]), k).toBeLessThanOrEqual(10);
  });
  it('Vor den Eckwerten ärgert es Partner nur halb, eine Zahl für 2013 landet nie in 2012', () => {
    const frueh = am('2011-03-18'), spaet = am('2011-04-14'), w: JahrWirkung = { subvention: [{ id: 'sub-region', hebel: 'kuerzen', um: 100 }] };
    tu(frueh, w, 'a');
    tu(spaet, w, 'a');
    expect([frueh.jahr.einfluss.schwarz, spaet.jahr.einfluss.schwarz]).toEqual([-4, -8]);
    tu(spaet, { haushalt: { 2013: 1000 } }, 'r18.kleiner');
    expect(blatt(spaet, reg).ersparnis2012).toBe(geldSubvention(reg, { id: 'sub-region', hebel: 'kuerzen', um: 100 }).bund2012);
  });
  it('Energie und Tabak wirken schon 2011, je Restmonat ein Zwölftel', () => {
    expect(wertSteuer(reg, { id: 'tabak', stufe: 1 }, '2011-09-06').geld2011).toBe(Math.round((geldSteuer(reg, { id: 'tabak', stufe: 1 }).voll * 3) / 12));
    expect(wertSteuer(reg, { id: 'soli', stufe: 1 }, '2011-09-06').geld2011).toBe(0);
  });
  it('Finanzen steigen mit der Ersparnis und haben eine Grenze', () => {
    expect(finanzen(0)).toBe(0);
    expect(finanzen(-1000)).toBe(-finanzen(1000));
    expect(finanzen(1e6)).toBe(finanzen(2e6));
  });
  it('Das Beispiel Hotelsteuer: im Juni Krach, am 21. Oktober Bruch', () => {
    const z = am('2011-06-06');
    tu(z, { subvention: [{ id: 'sub-hotels', hebel: 'kuerzen', um: 100 }] }, 'h11.kuerzen');
    expect([standVon(z, reg, 'gelb'), z.jahr.krach.gelb?.rot]).toEqual([26, true]);
    expect(standVon({ ...z, tag: '2011-10-21' }, reg, 'gelb')).toBe(16);
  });
});
