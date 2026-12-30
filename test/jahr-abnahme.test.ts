import { describe, expect, it } from 'vitest';
import { druckWort } from '../src/ansicht/hebel';
import { satz } from '../src/ansicht/namen';
import { probe } from '../src/ansicht/vorschau';
import { inhalteJahr as inhalte } from '../src/inhalte';
import { busAm } from '../src/inhalte/bus';
import { anfangJahr, gesperrtJahr, neuesJahr, schlussbild, tueJahr } from '../src/regeln/jahr';
import { DRUCK, TON_WOCHE } from '../src/regeln/jahr-daten';
import { wertSubvention } from '../src/regeln/jahr-geld';
import { protestiere, stimme, wendeJahr, type JZ } from '../src/regeln/jahr-kern';
import type { JahrRolle } from '../src/regeln/jahr-typen';
import { istStill, tagesThemen, thema, TON_START } from '../src/regeln/spiel';
import type { Tempo } from '../src/regeln/typen';
import { spielJahr, WUERFELN } from './helfer-jahr';

/** Fehler aus der Abnahme vom 28.12.2026, je Fehler ein Test */
const reg = inhalte.jahr!;
const am = (tag: string, tempo: Tempo = 'ausfuehrlich', rolle: JahrRolle = 'bundesregierung'): JZ => ({ ...anfangJahr(neuesJahr(rolle, tempo, inhalte), inhalte), tag });
const nacht = (z: JZ) => tueJahr({ ...z, phase: 'abend' }, { a: 'schlafen', handyAus: true }, inhalte);
const antwort = (frage: string, id: string) => thema(inhalte, frage).antworten.find((a) => a.id === id)!;

describe('Kalender', () => {
  it('Endet der Krach in der Nacht, fällt der Tag aus, an dem nur noch die Krisenfrage offen war', () => {
    const z = am('2011-12-07');
    z.gespielt = Object.fromEntries(inhalte.themen.filter((t) => t.id !== 'r23').map((t) => [t.id, z.tagNr]));
    z.jahr.krach.gelb = { seit: z.tagNr, rot: false, ausschuss: true };
    z.jahr.weichen.krise2011 = 'ausschuss';
    expect(tagesThemen({ ...z, tag: '2011-12-16' }, inhalte).map((t) => t.id)).toEqual(['r23']);
    expect(nacht(z)).toMatchObject({ tag: '2011-12-31', phase: 'ende' });
  });
});

describe('Umgangston', () => {
  it('Über Wochen kühlt er ab, über eine Nacht nur so wenig wie im Testmonat', () => {
    const nach = (tag: string, ton: number) => nacht({ ...am(tag), ton, folgen: [{ tag } as JZ['folgen'][number]] });
    const wochen = nach('2011-01-03', 90);
    expect(wochen.tag).toBe('2011-01-18');
    expect(wochen.ton).toBe(90 - 2 - 2 * TON_WOCHE);
    expect(nach('2011-07-06', 90).ton).toBe(88);
    expect(nach('2011-07-08', 90).ton).toBe(TON_START);
  });
  it('An einem stillen Tag sperrt er nichts', () => {
    const a = antwort('r19', 'unabhaengig_r');
    expect(a.w.art).toBe('kompromiss');
    expect(gesperrtJahr({ ...am('2011-11-22'), ton: 95 }, a, inhalte)).toBeNull();
    expect(gesperrtJahr({ ...am('2011-11-25'), ton: 95 }, a, inhalte)).toContain('vergiftet');
  });
});

describe('Protest', () => {
  it('Fällt eine Gruppe in einer Nacht über beide Stufen, steht der Protest einmal da', () => {
    const z = am('2011-02-11');
    wendeJahr(z, reg, { subvention: [{ id: 'sub-agrardiesel', hebel: 'kuerzen', um: 100 }] }, { pfad: 'h04.streichen', name: 'x' });
    stimme(z, reg, 'bauern', -20);
    protestiere(z, reg);
    expect(z.jahr.protest.bauern).toBe(2);
    expect(z.jahr.chronik.filter((m) => m.gruppe === 'bauern' && m.art === 'demo')).toHaveLength(1);
  });
  it('Mehr Geld verärgert kein Land, in dem es ankommt', () => {
    for (const s of reg.subventionen) for (const hebel of s.spiel.hebel) {
      const mehr = reg.hebel.find((h) => h.id === hebel)!.geld < 0;
      if (mehr) expect(wertSubvention(reg, { id: s.id, hebel, um: hebel === 'neu' ? 100 : 25 }).aerger, `${s.id} ${hebel}`).toEqual({});
    }
    expect(Object.keys(wertSubvention(reg, { id: 'sub-solar', hebel: 'kuerzen', um: 100 }).aerger)).toContain('by');
  });
});

describe('Texte', () => {
  it('Kein Satz beugt ein Tätigkeitswort nach einem Namen: Parteien und Gruppen heißen auch „Freie Fahrer“', () => {
    const namen = [...reg.partner.map((p) => p.name), ...reg.gruppen.map((g) => g.name)];
    const arten = new Set<string>();
    for (let s = 1; s <= 12; s++) for (const m of spielJahr(WUERFELN, 'bundesregierung', 'ausfuehrlich', s).z.jahr.chronik) {
      arten.add(m.art);
      for (const n of namen) expect(m.text.split(n)[1] ?? '', m.text).not.toMatch(/^ (verlässt|trägt|streicht|klagen|klagt|droht|sagt|glaubt|regiert)( |$|[.:,])/);
    }
    expect([...arten]).toEqual(expect.arrayContaining(['krach', 'rueckzug', 'gestrichen', 'zusage', 'klage']));
  });
  it('Auf dem Blatt steht, was beschlossen wurde, nicht der Titel der Szene', () => {
    let z = am('2011-11-06');
    z = tueJahr(z, { a: 'beginne', termine: ['r18'], privat: null, presse: true }, inhalte);
    z = tueJahr(z, { a: 'antwort', wahl: 'einloesen' }, inhalte);
    expect(z.jahr.vorhaben.find((v) => v.art === 'geld')!.name).toBe(antwort('r18', 'einloesen').t);
  });
  it('Nach einem Namen mit Fragezeichen kommt kein Punkt mehr', () => {
    expect([satz('Wer zahlt mit?'), satz('Erste Lesung')]).toEqual(['Wer zahlt mit?', 'Erste Lesung.']);
  });
});

describe('Druck ohne Amt', () => {
  /** Alle Antworten, die in einer Rolle Druck machen, nur aus Fragen, die vor der letzten Station liegen */
  const stark = (rolle: JahrRolle) => {
    const beste: Record<string, number> = {};
    for (const t of inhalte.themen) if (t.fuer.includes(rolle) && t.von <= '2011-11-10' && !/^r2[5-8]$/.test(t.id)) for (const a of t.antworten) if (!a.fuer || a.fuer.includes(rolle)) for (const [k, v] of Object.entries(a.w.jahr?.druck ?? {})) beste[k] = Math.max(beste[k] ?? 0, Math.abs(v));
    return Object.values(beste).filter((v) => v >= DRUCK.ab).length;
  };
  it('Jede Rolle ohne Amt kann mit einer einzigen deutlichen Antwort bei mehreren Posten etwas bewegen', () => {
    for (const rolle of ['bundesopposition', 'mensch', 'gewerkschaft', 'umwelt'] as JahrRolle[]) expect(stark(rolle), rolle).toBeGreaterThanOrEqual(5);
  });
  it('Je Station gibt die Regierung höchstens zweimal nach, das Lauteste zuerst, der Rest bleibt stehen', () => {
    const z = am('2011-07-06', 'ausfuehrlich', 'umwelt');
    z.jahr.druck = { 'sub-pendler': -12, 'sub-kerosin': -14, 'sub-diesel': -20, 'sub-reeder': -8 };
    const y = nacht(z);
    expect(y.jahr.vorhaben.filter((v) => v.von === 'regierung').map((v) => v.id).sort()).toEqual(['sub-diesel', 'sub-kerosin']);
    expect(y.jahr.druck).toEqual({ 'sub-pendler': -12, 'sub-reeder': -8 });
  });
  it('Die Vorschau zeigt den Druck und ob er reicht, nach der letzten Station nicht mehr', () => {
    let z = am('2011-07-08', 'ausfuehrlich', 'umwelt');
    z = tueJahr(z, { a: 'beginne', termine: ['h14'], privat: null, presse: false }, inhalte);
    const wahl = z.runde!.antworten.find((a) => a.w.jahr?.druck?.['sub-kerosin'] && probe(z, { a: 'antwort', wahl: a.id }))!;
    const d = wahl.w.jahr!.druck!['sub-kerosin'];
    expect(probe(z, { a: 'antwort', wahl: wahl.id })!.druck['sub-kerosin']).toEqual([d, d]);
    expect(druckWort('sub-kerosin', -14)).toMatch(/kürzen, 14 von 12, das reicht$/);
    expect(probe({ ...z, tag: '2011-11-25' }, { a: 'antwort', wahl: wahl.id })!.druck).toEqual({});
  });
});

describe('Koalition und Schluss', () => {
  it('Kitas statt Betreuungsgeld überschreitet die rote Linie im Süden wie „kleiner“', () => {
    let z = am('2011-11-06');
    z = tueJahr(z, { a: 'beginne', termine: ['r18'], privat: null, presse: false }, inhalte);
    expect(tueJahr(z, { a: 'antwort', wahl: 'kitas' }, inhalte).jahr.krach.schwarz_sued?.rot).toBe(true);
    expect(tueJahr(z, { a: 'antwort', wahl: 'geplatzt' }, inhalte).jahr.krach.schwarz_sued?.rot).not.toBe(true);
  });
  it('Ohne Haushalt nennt das Schlussbild, was noch im Entwurf liegt', () => {
    const z = am('2011-12-31');
    wendeJahr(z, reg, { subvention: [{ id: 'sub-agrardiesel', hebel: 'auslaufen' }] }, { pfad: 'x', name: 'x' });
    z.jahr.vorhaben[0]!.stand = 'entwurf';
    z.jahr.haushalt = 'gescheitert';
    const s = schlussbild(z, inhalte);
    expect([s.beschlossen, s.geplatzt]).toEqual([[], []]);
    expect(s.offen.map((v) => v.id)).toEqual(['sub-agrardiesel']);
  });
});

describe('Stille Tage', () => {
  it('Der Bus ist an keinem davon unterwegs', () => {
    const still = ['2011-03-11', '2011-03-12', '2011-11-04', '2011-11-11', '2011-11-22'];
    for (const tag of still) expect([istStill(tag), busAm(tag, inhalte)], tag).toEqual([true, null]);
    for (const tag of still) for (const t of tagesThemen(am(tag), inhalte)) expect(t.id, tag).not.toMatch(/^a\d/);
  });
});
