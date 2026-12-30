import { describe, expect, it } from 'vitest';
import { NETZ } from '../src/regeln/netz';
import { inhalteJahr as inhalte } from '../src/inhalte';
import { anfangJahr, ausgang, gesperrtJahr, neuesJahr, pruefeJahrStand, schlussbild, spieleJahr, tueJahr } from '../src/regeln/jahr';
import { blatt, geldSteuer, geldSubvention } from '../src/regeln/jahr-geld';
import { bewege, neinStimmen, pruefeKrise, standVon, wendeJahr, type JZ } from '../src/regeln/jahr-kern';
import type { AusgangId, HebelId, JahrRolle, PartnerId } from '../src/regeln/jahr-typen';
import { letzteUmfrage, mehrheit, neuwahl, sitzeVon, tagPlus, wahltagNach } from '../src/regeln/jahr-wahl';
import { LEVEL_START, thema } from '../src/regeln/spiel';
import type { Antwort, Tempo } from '../src/regeln/typen';
import { keinDelta } from '../src/regeln/wahl';
import { echte, spielJahr, type JahrArt } from './helfer-jahr';

const reg = inhalte.jahr!, TEMPI: Tempo[] = ['ausfuehrlich', 'normal', 'zuegig'];
const am = (tag: string): JZ => ({ ...anfangJahr(neuesJahr('bundesregierung', 'ausfuehrlich', inhalte), inhalte), tag });
const geld = (a: Antwort) => (a.w.jahr?.subvention ?? []).reduce((s, x) => s + geldSubvention(reg, x).bund2012, 0) + (a.w.jahr?.steuer ?? []).reduce((s, x) => s + geldSteuer(reg, x).bund2012, 0) + (a.w.jahr?.haushalt?.[2012] ?? 0);

describe('Sitze und Mehrheiten', () => {
  it('stimmen mit dem Bundestag von 2011 überein', () => {
    const j = am('2011-06-06').jahr, s = (tag: string, ...p: PartnerId[]) => sitzeVon(j, tag, p);
    expect([s('2011-01-03', 'schwarz', 'schwarz_sued'), s('2011-06-06', 'schwarz', 'schwarz_sued'), s('2011-06-06', 'schwarz', 'schwarz_sued', 'rot'), s('2011-06-06', 'rot', 'gruen', 'gelb')]).toEqual([239, 237, 383, 307]);
    expect([mehrheit(j, '2011-03-02'), mehrheit(j, '2011-03-03'), mehrheit(j, '2011-12-01')]).toEqual([312, 311, 311]);
    expect([s('2011-01-03', 'schwarz_sued'), s('2011-03-03', 'schwarz_sued')]).toEqual([45, 44]);
    // Auch ohne den Süden allein fehlt die Mehrheit
    expect(s('2011-06-06', 'schwarz', 'gelb')).toBeLessThan(311);
  });
  it('Der Haushalt kippt bei 27 zusätzlichen Nein, die eigene Mehrheit am 29.09. bei 5', () => {
    for (const [x, haushalt, schirm] of [[4, true, 'eigene_mehrheit'], [5, true, 'fremde_mehrheit'], [26, true, 'fremde_mehrheit'], [27, false, 'fremde_mehrheit']] as const) {
      const mitX = (z: JZ, tag: string): JZ => ({ ...z, tag, phase: 'abend', jahr: { ...z.jahr, abweichler: x } });
      expect(neinStimmen(mitX(am('2011-09-29'), '2011-09-29'), reg)).toBe(x);
      expect(tueJahr(mitX(am('2011-09-29'), '2011-09-29'), { a: 'schlafen', handyAus: true }, inhalte).jahr.weichen.efsf2011).toBe(schirm);
      const z = tueJahr(mitX(am('2011-11-25'), '2011-11-25'), { a: 'schlafen', handyAus: true }, inhalte);
      expect(z.jahr.abstimmungen.at(-1), `x ${x}`).toMatchObject({ id: 'haushalt', angenommen: haushalt, ja: 307 - x });
    }
  });
});

describe('Neuwahl', () => {
  it('Der Wahltag ist der erste Sonntag nach 63 Tagen', () => {
    expect(wahltagNach('2011-10-16')).toBe('2011-12-18');
    expect(wahltagNach('2011-10-17') > '2011-12-18').toBe(true);
  });
  it('Ohne Abweichungen: 18.03. bis 06.10. Rot-Grün, ab 28.10. nur Schwarz-Rot, Schwarz-Gelb nie', () => {
    for (const u of reg.sonntagsfrage.umfragen) {
      const w = neuwahl(reg, keinDelta(), u.ab.slice(0, 8) + String(Number(u.ab.slice(8)) + 1).padStart(2, '0'), null);
      expect(w.umfrage).toBe(u.ab);
      expect(w.koalition, u.ab).not.toBe('schwarz_gelb');
      if (u.ab >= '2011-03-18' && u.ab <= '2011-10-06') expect(w.koalition, u.ab).toBe('rot_gruen');
      if (u.ab >= '2011-10-28') expect([w.koalition, (w.sitze.neue ?? 0) > 0], u.ab).toEqual(['schwarz_rot', true]);
      expect(Object.values(w.sitze).reduce((a, b) => a + b, 0)).toBe(598);
    }
    expect(letzteUmfrage(reg, '2011-01-03').ab).toBe('2011-01-06');
  });
});

describe('Rote Linien ohne Posten', () => {
  const geben = (frage: string, wahl: string, tag: string) => {
    const z = am(tag), t = thema(inhalte, frage), a = t.antworten.find((x) => x.id === wahl)!;
    let y = tueJahr(z, { a: 'beginne', termine: [frage], privat: null, presse: a.presse === 'nur_mit' }, inhalte);
    y = tueJahr(y, { a: 'antwort', wahl }, inhalte);
    return y;
  };
  it('Gemeinsame Schulden trifft {gelb}, ohne Betreuungsgeld den Süden', () => {
    expect(geben('r11', 'alleingang', '2011-06-06').jahr.krach.gelb?.rot).toBe(true);
    expect(geben('r18', 'kleiner', '2011-11-06').jahr.krach.schwarz_sued?.rot).toBe(true);
  });
  it('Den Ausstieg aufweichen: {gruen} hilft zwei Monate nicht, die Koalition hält', () => {
    const z = geben('r12', 'aufweichen_r', '2011-06-06');
    expect(z.jahr.gesperrtBis.gruen).toBe('2011-08-06');
    expect(z.jahr.krach).toEqual({});
  });
});

describe('Krach und Zusagen', () => {
  it('Wer Krach hat, sperrt Beschlüsse, die ihn etwas kosten, nie den echten Kurs', () => {
    const z = am('2011-06-06');
    bewege(z, 'gelb', -16);
    pruefeKrise(z, reg);
    expect(z.jahr.weichen.krise2011).toBe('krach');
    const h11 = thema(inhalte, 'h11').antworten;
    expect(gesperrtJahr(z, h11.find((a) => a.id === 'kuerzen')!, inhalte)).toContain('{gelb}');
    expect(gesperrtJahr(z, h11.find((a) => a.echt)!, inhalte)).toBeNull();
  });
  it('Nach einem Bruch kommt am nächsten Tag ein Krisentag', () => {
    const z = am('2011-10-21');
    wendeJahr(z, reg, { subvention: [{ id: 'sub-hotels', hebel: 'kuerzen', um: 100 }] }, { pfad: 'h11.kuerzen', name: 'x' });
    pruefeKrise(z, reg);
    expect(z.jahr.weichen.koalition2011).toBe('minderheit');
    expect(z.jahr.krisentage).toEqual(['2011-10-22']);
    expect(tueJahr({ ...z, phase: 'abend' }, { a: 'schlafen', handyAus: true }, inhalte).tag).toBe('2011-10-22');
  });
  it('Fällt die größte Partei unter 15, ist sofort die Vertrauensfrage gestellt', () => {
    const z = am('2011-06-06');
    bewege(z, 'schwarz', -42);
    pruefeKrise(z, reg);
    expect(z.jahr.vertrauen?.tag).toBe('2011-06-08');
  });
});

/** Wählt feste Antworten, sonst die echte. Die festen Fragen kommen zuerst in den Tag. */
const plan = (fest: Record<string, string>, mehr: Partial<JahrArt> = {}): JahrArt => ({
  waehle: (_z, t) => [...t.filter((x) => fest[x.id]), ...t.filter((x) => !fest[x.id] && x.frist), ...t.filter((x) => !fest[x.id] && !x.frist)],
  antworte: (z, a, f) => a.find((x) => x.id === fest[f]) ?? echte(z, a, f), wunsch: () => 'ablehnen', presse: () => false, ...mehr,
});
/** Erst Speicher fördern, am selben Tag die Hotelsteuer streichen: rote Linie bei 23, {gelb} geht */
const BRUCH = { r12: 'speicher_r', h11: 'kuerzen' };
const WICHTIG: Record<string, string> = { ...BRUCH, r22: 'misstrauen' };
const WEGE: Record<AusgangId, [JahrRolle, JahrArt]> = {
  schwarz_gelb: ['bundesregierung', plan({ h02: 'auslaufen', h07: 'bedingung', h14: 'auslaufen' })],
  opposition: ['bundesopposition', plan({ h12: 'gegenrechnung', h21: 'reichtumssteuer' })],
  minderheit: ['bundesregierung', plan(BRUCH, { angebot: () => 'rot' })],
  schwarz_rot: ['bundesregierung', plan({ ...BRUCH, r22: 'buendnis' }, { angebot: () => 'rot', wunsch: (z) => (z.jahr.weichen.koalition2011 === 'schwarz_rot' ? 'erfuellen' : 'ablehnen') })],
  schwarz_gruen: ['bundesregierung', plan(BRUCH, { morgens: (z) => (z.jahr.weichen.koalition2011 === 'minderheit' ? [{ a: 'treffen', an: 'gruen' }, { a: 'mehrheit', mit: 'schwarz_gruen' }] : []), wunsch: () => 'erfuellen' })],
  rot_gruen_gelb: ['bundesregierung', plan({ ...BRUCH, r22: 'misstrauen' }, {
    platz: (z) => (z.jahr.weichen.koalition2011 === 'minderheit' && z.jahr.bund === 'regierung' ? 'opposition' : null), angebot: () => 'dunkelrot',
    waehle: (z, t) => t.filter((x) => x.id !== 'r22' || standVon(z, reg, 'dunkelrot') >= 40).sort((a, b) => Number(!!WICHTIG[b.id]) - Number(!!WICHTIG[a.id])),
  })],
  neuwahl: ['bundesregierung', plan({ ...BRUCH, r23: 'stellen' })],
  wahlkampf: ['bundesregierung', plan({ h21: 'spitze', r23: 'stellen' })],
  // 282 zu 278 mit {gruen}, zwei Freigaben machen daraus einen Gleichstand
  vorlaeufig: ['bundesregierung', plan({ ...BRUCH, h23: 'freigeben' })],
};

describe('Ausgänge: Jeder ist erreichbar und läuft bis zum Schlussbild', () => {
  for (const [id, [rolle, art]] of Object.entries(WEGE) as [AusgangId, [JahrRolle, JahrArt]][])
    for (const tempo of TEMPI)
      it(`${id}, ${tempo}`, () => {
        const { z, p, tage } = spielJahr(art, rolle, tempo, 5);
        if (ausgang(z) !== id) console.log(id, tempo, ausgang(z), z.jahr.chronik.map((m) => `${m.tag.slice(5)} ${m.text}`).join(' | '));
        expect(ausgang(z)).toBe(id);
        // Einzige Ausnahme: der Morgen, an dem sich eine angesetzte Neuwahl noch abwenden lässt. Da ist das die Frage
        const verloren = z.jahr.abstimmungen.find((a) => a.id === 'vertrauen' && !a.angenommen)?.tag;
        expect(tage.filter((t) => !t.themen && !(verloren && t.tag > verloren && t.tag <= tagPlus(verloren, NETZ.frist)))).toEqual([]);
        const s = schlussbild(z, inhalte);
        expect(s.titel).toBeTruthy();
        expect(z.jahr.krisentage.length).toBeLessThanOrEqual(6);
        if (id === 'neuwahl') expect(s.wahl!.tag <= '2011-12-18').toBe(true);
        if (id === 'wahlkampf') expect(s.ausblick!.tag > '2011-12-31').toBe(true);
        if (id === 'opposition') expect(s.uebernommen.map((v) => v.id)).toContain('einkommen_spitze');
        expect(spieleJahr(pruefeJahrStand(JSON.stringify(p), inhalte), inhalte)).toEqual(z);
      });
});

describe('Kürzen, zusagen, behalten', () => {
  const nurKuerzen: JahrArt = {
    waehle: (_z, t) => [...t.filter((x) => x.antworten.some((a) => a.w.jahr?.subvention)), ...t], antworte: (z, a, f) => a.filter((x) => x.w.jahr?.subvention?.some((s) => s.hebel === 'kuerzen')).sort((x, y) => geld(y) - geld(x))[0] ?? echte(z, a, f),
    wunsch: () => 'ablehnen', anruf: () => 'auflegen', drohung: () => 'hart',
  };
  const einmalig = (art: JahrArt): JahrArt => ({ ...art, waehle: (z, t, w) => [...new Set(art.waehle!(z, t, w))] });
  const klug = (hebel: HebelId[], hoechstens = 100): JahrArt => ({
    waehle: (_z, t) => [...t.filter((x) => x.frist), ...t.filter((x) => !x.frist && x.antworten.some((a) => a.w.jahr?.subvention)), ...t.filter((x) => !x.frist && !x.antworten.some((a) => a.w.jahr?.subvention))],
    antworte: (z, a, f) => a.find((x) => x.w.jahr?.subvention?.some((s) => hebel.includes(s.hebel) && (s.um ?? 100) <= hoechstens)) ?? echte(z, a, f), wunsch: () => 'erfuellen', anruf: () => 'erklaeren', drohung: () => 'bedingung',
  });
  const summe = (z: JZ) => (Object.keys(LEVEL_START) as (keyof typeof LEVEL_START)[]).reduce((s, k) => s + z.level[k] - LEVEL_START[k], 0);
  for (const tempo of TEMPI) {
    it(`Nur kürzen, was geht: Die Koalition bricht (${tempo})`, () => {
      const { z } = spielJahr(einmalig(nurKuerzen), 'bundesregierung', tempo, 2);
      expect(z.jahr.chronik.some((m) => m.art === 'rueckzug')).toBe(true);
    });
    it(`Nur zusagen: Zusagen platzen oder der Haushalt reißt die Grenze (${tempo})`, () => {
      const { z } = spielJahr({ antworte: (z, a, f) => a.find((x) => x.w.jahr?.zusage) ?? echte(z, a, f), waehle: (_z, t) => [...new Set([...t.filter((x) => x.antworten.some((a) => a.w.jahr?.zusage)), ...t])] }, 'bundesregierung', tempo, 2);
      expect(z.jahr.zusagen.some((s) => s.stand === 'gebrochen') || z.jahr.weichen.haushalt2012 === 'bremse').toBe(true);
    });
    it(`Behutsam kürzen lohnt sich so gut wie behalten, und die Koalition hält (${tempo})`, () => {
      const stufe = { ausfuehrlich: 10, normal: 14, zuegig: 20 }[tempo] / 10;
      for (const art of [klug(['auslaufen']), klug(['kuerzen'], 50)]) {
        const { z } = spielJahr(art, 'bundesregierung', tempo, 2);
        expect(z.jahr.weichen.koalition2011).toBe('schwarz_gelb');
        expect(blatt(z, reg).schulden2012).toBeLessThan(25000);
        // Behalten steht bei 0. Eine ganze Stufe eines Levels sind 10
        expect(Math.abs(summe(z))).toBeLessThanOrEqual(10 * stufe);
      }
    });
  }
});
