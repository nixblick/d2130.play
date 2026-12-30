import { describe, expect, it } from 'vitest';
import { inhalte } from '../src/inhalte';
import { register } from '../src/inhalte/fragen';
import { LAENDER, landWert, regierungEcht, WERTE, wertFarbe } from '../src/inhalte/laender';
import { gemischt, gespraech, istStill, anfang, neuesProtokoll, pfeile, TAGE, tagesThemen, tue, terminGrund, verschiebung, weichen, wirklich } from '../src/regeln/spiel';
import type { Rolle, Tempo, Zustand } from '../src/regeln/typen';
import { ECHT_BW, ECHT_ST, keinDelta, PARTEIEN, regierung, sitze, verschiebe } from '../src/regeln/wahl';
import { pruefe } from '../src/ansicht/speicher';
import { ort, STADT_LAND, STAEDTE } from '../src/tisch/orte';
import alterStand from './staende/vor-presse-abend.json';
import { durchlauf, wuerfeln, zufall } from './helfer';

const TEMPI: Tempo[] = ['zuegig', 'normal', 'ausfuehrlich'];
const ROLLEN: Rolle[] = ['mensch', 'gewerkschaft', 'umwelt'];

describe('Fähnchen', () => {
  it('kennen zu jeder Stadt das Land und dort eine Regierung', () => {
    expect(Object.keys(STADT_LAND).sort()).toEqual(STAEDTE.map(([n]) => n).sort());
    for (const land of Object.values(STADT_LAND)) expect(regierungEcht(land, '2011-02-28').length, land).toBeGreaterThan(0);
  });
});

describe('Wahlrechnung', () => {
  it('ergibt immer 100 %, nie weniger als null, und lässt sich in Sitze umrechnen', () => {
    const w = zufall(99);
    for (let i = 0; i < 4000; i++)
      for (const echt of [ECHT_BW, ECHT_ST]) {
        const d = keinDelta();
        for (const p of PARTEIEN) if (w() < 0.6) d[p] = Math.round((w() * 2 - 1) * 40);
        const neu = verschiebe(echt, d);
        expect(Object.values(neu).reduce((a, b) => a + b, 0)).toBe(1000);
        expect(Math.min(...Object.values(neu))).toBeGreaterThanOrEqual(0);
        expect(Object.values(sitze(neu, 120)).reduce((a, b) => a + b, 0)).toBe(120);
      }
  });
  it('Alle Großen im Plus: Die Kleinen rutschen nicht unter null', () => {
    const neu = verschiebe(ECHT_BW, { ...keinDelta(), schwarz: 30, gruen: 30, rot: 30, gelb: 10 });
    expect(neu.dunkelrot).toBeGreaterThan(0);
    expect(neu.andere).toBeGreaterThan(0);
  });
  it('Reicht es für niemanden, regiert niemand', () => expect(regierung({ schwarz: 50, rot: 30, gruen: 25 }, 120, [['rot', 'gruen']])).toEqual([]));
});

describe('Anzeige der Wirkung', () => {
  it('Jede Antwort, die etwas verschiebt, zeigt das auch, die echte zeigt nichts', () => {
    const z = anfang(neuesProtokoll('mensch', 'ausfuehrlich', inhalte), inhalte);
    for (const t of inhalte.themen)
      for (const a of t.antworten) {
        const w = wirklich(z, a.w, t.farbe, t.id), p = pfeile(w), v = verschiebung(z, w);
        const zeigt = p.gut.length + p.schlecht.length + v.parteien.length + Math.abs(v.atom) + Math.abs(v.koalition) + Math.abs(v.ton) + Object.values(v.du).filter(Boolean).length;
        const wirkt = [w.level, w.bw, w.st].some((o) => Object.values(o ?? {}).some(Boolean)) || w.atom || w.koalition || w.ton || w.akku || w.nah || w.beliebt || w.presse;
        expect(zeigt > 0, `${t.id}: ${a.t}`).toBe(!!wirkt);
      }
  });
});

describe('Rolle, Gebiet, Presse und Folgefragen', () => {
  const am = (rolle: Rolle, tag: string, mehr: Partial<Zustand> = {}) => ({ ...anfang(neuesProtokoll(rolle, 'ausfuehrlich', inhalte), inhalte), tag, ...mehr });
  const ids = (z: Zustand) => tagesThemen(z, inhalte).map((t) => t.id);
  it('Jede Ansicht zeigt nur ihr Gebiet, zusammen sind es alle', () => {
    const z = am('mensch', '2011-03-07');
    const je = (['bund', 'bw', 'st'] as const).map((g) => tagesThemen(z, inhalte, g));
    je.forEach((l, i) => l.forEach((t) => expect(t.gebiet).toBe(['bund', 'bw', 'st'][i])));
    expect(je.flat().map((t) => t.id).sort()).toEqual(ids(z).sort());
  });
  it('Für fremde Rollen ist eine Frage nicht nur unsichtbar, sondern unmöglich', () => {
    for (const rolle of ROLLEN) {
      const z = am(rolle, '2011-03-07'), fremd = inhalte.themen.find((t) => !t.fuer.includes(rolle) && t.von <= z.tag && t.bis >= z.tag);
      if (fremd) expect(() => tue(z, { a: 'beginne', termine: [fremd.id], privat: null, presse: false }, inhalte)).toThrow();
    }
  });
  it('Alles, was das Land beschließen kann, steht als Weiche in den Fragen', () => {
    const da = new Set((register.weichen as { id: string; stellungen: { id: string }[] }[]).flatMap((w) => w.stellungen.map((s) => `${w.id}.${s.id}`)));
    for (let s = 1; s < 150; s++) for (const [k, v] of Object.entries(weichen(durchlauf(wuerfeln, ROLLEN[s % 3]!, TEMPI[s % 3]!, s * 13).z))) expect(da.has(`${k}.${v}`), `${k}.${v}`).toBe(true);
  });
  it('Eine Folgefrage kommt nach der passenden Antwort und spricht passend zur Vorgeschichte', () => {
    for (const f of inhalte.fragen.filter((x) => x.folgt_auf && x.reife !== 'entwurf')) {
      const rolle = f.fuer[0] as Rolle, tag = TAGE.ausfuehrlich.find((d) => d >= f.zeit.von && d <= f.zeit.bis)!;
      if (!f.auch_ohne_dich) expect(ids(am(rolle, tag)), f.id).not.toContain(f.id);
      for (const p of f.folgt_auf!.filter((x) => !x.startsWith('weiche:'))) expect(ids(am(rolle, tag, { antworten: { [p.split('.')[0]!]: p } })), p).toContain(f.id);
    }
  });
  it('Was nur ohne Presse geht, lässt sich mit Presse nicht planen', () => {
    for (const t of inhalte.themen.filter((x) => x.presse)) {
      const falsch = t.presse === 'nur_ohne', z = am(t.fuer[0] as Rolle, TAGE.ausfuehrlich.find((d) => d >= t.von && d <= t.bis)!);
      expect(terminGrund(t, falsch)).toBeTruthy();
      expect(() => tue(z, { a: 'beginne', termine: [t.id], privat: null, presse: falsch }, inhalte)).toThrow();
      tue(z, { a: 'beginne', termine: [t.id], privat: null, presse: !falsch }, inhalte);
    }
  });
});

describe('Fremde Spielstände', () => {
  const p = () => neuesProtokoll('mensch', 'normal', inhalte);
  it('Stände aus der Zeit vor den Fragen je Rolle werden mit klarer Ansage abgelehnt', () => {
    expect(() => pruefe(JSON.stringify(alterStand), inhalte)).toThrow(/ältere|alte/i);
  });
  it('Ein heiler Stand geht durch, alles andere wird abgelehnt', () => {
    expect(pruefe(JSON.stringify(durchlauf(wuerfeln, 'mensch', 'normal', 3).p), inhalte).aktionen.length).toBeGreaterThan(10);
    const boese = [
      '', '{}', '[]', 'null',
      JSON.stringify({ ...p(), fassung: 'alt' }), JSON.stringify({ ...p(), rolle: '<img>' }), JSON.stringify({ ...p(), tempo: 'toString' }),
      JSON.stringify({ ...p(), aktionen: [{ a: 'rolle', rolle: '<img src=x onerror=alert(1)>' }] }),
      JSON.stringify({ ...p(), aktionen: [{ a: 'rolle', rolle: 'constructor' }] }),
      JSON.stringify({ ...p(), aktionen: [{ a: 'schlafen', handyAus: true }] }),
      JSON.stringify({ ...p(), aktionen: [null] }), JSON.stringify({ ...p(), aktionen: [{ a: 'gibtsnicht' }] }),
    ];
    for (const b of boese) expect(() => pruefe(b, inhalte), b).toThrow();
  });
});

describe('Werte der Länder', () => {
  it('Alle 16 Länder haben alle Werte, die Summen stimmen mit der amtlichen Tabelle überein', () => {
    expect(LAENDER).toHaveLength(16);
    for (const w of WERTE) {
      const l = LAENDER.map((n) => landWert(n, w.id));
      expect(l.every((v) => Number.isInteger(v) && v > 0)).toBe(true);
      if (w.summe) expect(Math.abs(l.reduce((a, b) => a + b, 0) - w.bund)).toBeLessThanOrEqual(3);
      else expect(w.bund > Math.min(...l) && w.bund < Math.max(...l)).toBe(true);
      expect(inhalte.quellen.some((q) => q.id === w.quelle)).toBe(true);
      for (const n of LAENDER) expect(wertFarbe(w, n)).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
  it('Zahlen werden deutsch geschrieben', () => {
    expect(WERTE.find((w) => w.id === 'solar')!.zeige(6365)).toBe('6.365 MW');
    expect(WERTE.find((w) => w.id === 'arbeit')!.zeige(40)).toBe('4,0 %');
  });
  it('In Hamburg wechselt die Regierung am 7. März', () => {
    expect(regierungEcht('Hamburg', '2011-02-28')).toEqual(['schwarz']);
    expect(regierungEcht('Hamburg', '2011-03-07')).toEqual(['rot']);
  });
});

describe('Inhalte', () => {
  it('An jedem Tag hat jede Rolle in jedem Gebiet mindestens drei Fragen, wenn der Tag noch frisch ist', () => {
    for (const rolle of ROLLEN) for (const tag of TAGE.ausfuehrlich) for (const g of ['bund', 'bw', 'st'] as const) {
      const z = { ...anfang(neuesProtokoll(rolle, 'normal', inhalte), inhalte), tag };
      expect(tagesThemen(z, inhalte, g).length, `${rolle} ${tag} ${g}`).toBeGreaterThanOrEqual(3);
    }
  });
  it('Auch wer jeden Tag spielt, hat nie weniger als sechs Fragen', () => {
    for (let s = 1; s < 60; s++) expect(Math.min(...durchlauf(wuerfeln, ROLLEN[s % 3]!, TEMPI[s % 3]!, s * 7).themenJeTag)).toBeGreaterThanOrEqual(6);
  });
  it('Jede Rolle hat je Thema genau eine echte Antwort, die nichts verschiebt, und eine Folge fürs Liegenlassen', () => {
    for (const t of inhalte.themen) {
      for (const rolle of t.fuer) expect(t.antworten.filter((a) => a.echt && (!a.fuer || a.fuer.includes(rolle))).length, `${t.id} ${rolle}`).toBe(1);
      for (const a of t.antworten.filter((x) => x.echt)) {
        const { level, bw, st, atom, koalition } = a.w;
        expect([level, bw, st, atom, koalition].filter(Boolean), t.id).toEqual([]);
        expect(a.presse || a.braucht, t.id).toBeFalsy();
      }
      expect(t.liegen.t.length, t.id).toBeGreaterThan(10);
      expect(t.antworten.length, t.id).toBeGreaterThanOrEqual(2);
      expect(t.std >= 1 && t.std <= 4, t.id).toBe(true);
    }
  });
  it('Jedes Thema kommt in mindestens einem Tempo vor, Fristen in jedem', () => {
    // Fragen, die erst nach dem Testmonat oder vor ihm liegen, gehören ins Spieljahr
    for (const t of inhalte.themen.filter((x) => !x.alltag)) {
      const da = TEMPI.filter((x) => TAGE[x].some((d) => d >= t.von && d <= t.bis));
      expect(da.length, t.id).toBeGreaterThan(t.frist ? 2 : 0);
    }
  });
  it('Kennungen sind eindeutig, Texte haben keine Platzhalterfehler', () => {
    for (const l of [inhalte.themen, inhalte.nachrichten, inhalte.privat, inhalte.ereignisse, inhalte.quellen]) {
      const ids = l.map((x) => x.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
    const erlaubt = new Set(['schwarz', 'rot', 'gruen', 'gelb', 'dunkelrot', 'braun', 'auto', 'blatt']);
    for (const [, n] of JSON.stringify(inhalte).matchAll(/\{([a-zä-ü]+)\}/g)) expect(erlaubt.has(n!), n).toBe(true);
  });
});

// Aus der Gegenprüfung vom 28.12., Punkt K13
describe('Verweise', () => {
  it('Jeder Ort liegt auf dem Tisch', () => {
    for (const n of new Set([...inhalte.themen.map((t) => t.ort), ...STAEDTE.map((s) => s[0]).filter((s) => ['Berlin', 'Stuttgart', 'Magdeburg'].includes(s))])) {
      const [x, y] = ort(n);
      expect(x > 0 && x < 900 && y > 0 && y < 1200, `${n}: ${x}, ${y}`).toBe(true);
    }
  });
  it('Jede genannte Quelle und jedes Merkmal gibt es', () => {
    const quellen = new Set(inhalte.quellen.map((q) => q.id)), merkmale = new Set((register.merkmale as { id: string }[]).map((m) => m.id));
    for (const t of inhalte.themen) for (const q of t.hintergrund?.quellen ?? []) expect(quellen.has(q), `${t.id}: ${q}`).toBe(true);
    for (const e of inhalte.ereignisse) if (e.quelle) expect(quellen.has(e.quelle), e.id).toBe(true);
    // Merkmale entstehen auch durch Antworten am Handy
    const amHandy = new Set(inhalte.nachrichten.flatMap((n) => (n.antworten ?? []).flatMap((a) => a.w?.merke ?? [])));
    for (const n of inhalte.nachrichten) for (const m of [n.wenn, n.nicht]) if (m) expect(merkmale.has(m) || amHandy.has(m), `${n.id}: ${m}`).toBe(true);
  });
  it('Die echte Antwort kostet nie Rückhalt', () => {
    for (const t of inhalte.themen) for (const a of t.antworten) if (a.echt) expect(a.w.rueckhalt ?? 0, `${t.id}.${a.id}`).toBe(0);
  });
});

describe('Reihenfolge der Antworten', () => {
  it('bleibt je Frage gleich, und der echte Kurs steht nicht erkennbar oben', () => {
    const plaetze = inhalte.themen.map((t) => {
      const liste = gemischt(t.id, t.antworten);
      expect(gemischt(t.id, [...t.antworten].reverse())).toEqual(liste);
      expect(liste).toHaveLength(t.antworten.length);
      return liste.findIndex((a) => a.echt) / (liste.length - 1);
    });
    const oben = plaetze.filter((p) => p === 0).length / plaetze.length, mitte = plaetze.reduce((a, b) => a + b, 0) / plaetze.length;
    expect(oben).toBeLessThan(0.35);
    expect(mitte).toBeGreaterThan(0.35);
    expect(mitte).toBeLessThan(0.65);
  });
});

describe('Stille Tage', () => {
  const tage = TAGE.ausfuehrlich;
  it('Spiel und Fragen meinen dieselben Tage', () => {
    for (const tag of tage) expect(inhalte.stilletage.some((s) => s.von <= tag && tag <= s.bis), tag).toBe(istStill(tag));
  });
  it('bringen für jede Rolle überall drei leise Fragen, ohne Zwischenruf aus der Zeit davor', () => {
    for (const rolle of ROLLEN)
      for (const tag of tage.filter(istStill)) {
        const z = { ...anfang(neuesProtokoll(rolle, 'ausfuehrlich', inhalte), inhalte), tag, tagNr: tage.indexOf(tag) };
        for (const gebiet of ['bund', 'bw', 'st'] as const) expect(tagesThemen(z, inhalte, gebiet).length, `${rolle} ${tag} ${gebiet}`).toBeGreaterThanOrEqual(3);
        for (const t of tagesThemen(z, inhalte)) {
          const f = inhalte.fragen.find((x) => x.id === t.id)!;
          expect(f.stille_tage || istStill(f.zeit.von), f.id).toBeTruthy();
          if (!istStill(f.zeit.von)) expect(gespraech(z, inhalte, f.id).presse, f.id).toBeUndefined();
        }
      }
  });
});

describe('Nachrichten am Handy', () => {
  it('Was eine Antwort voraussetzt, lässt sich auch erreichen', () => {
    const merkt = new Set(inhalte.themen.flatMap((t) => t.antworten.flatMap((a) => [a, ...(a.weiter?.antworten ?? [])]).flatMap((a) => a.w.merke ?? [])));
    for (const n of inhalte.nachrichten) if (n.wenn) expect([...merkt], n.id).toContain(n.wenn);
  });
});
