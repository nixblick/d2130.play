import { describe, expect, it } from 'vitest';
import { inhalteJahr as inhalte } from '../src/inhalte';
import { anfangJahr, anrufeHeute, brauchtAusgleich, neuesJahr, pruefeJahrStand, tueJahr } from '../src/regeln/jahr';
import { DRUCK } from '../src/regeln/jahr-daten';
import { blatt } from '../src/regeln/jahr-geld';
import { protestiere, stimme, urteile, wendeJahr, type JZ } from '../src/regeln/jahr-kern';
import type { JahrRolle, JahrWirkung } from '../src/regeln/jahr-typen';
import { rolleIn, tagesThemen } from '../src/regeln/spiel';

const reg = inhalte.jahr!;
const am = (tag: string, rolle: JahrRolle = 'bundesregierung'): JZ => ({ ...anfangJahr(neuesJahr(rolle, 'ausfuehrlich', inhalte), inhalte), tag });
const tu = (z: JZ, w: JahrWirkung) => wendeJahr(z, reg, w, { pfad: 'x', name: 'x' });
const nacht = (z: JZ) => tueJahr({ ...z, phase: 'abend' }, { a: 'schlafen', handyAus: true }, inhalte);

describe('Platz im Bund', () => {
  it('Jeder darf ins Regierungsteam. Wer binnen 30 Tagen wieder wechselt, verliert 10 Beliebtheit', () => {
    let z = am('2011-04-14', 'mensch');
    expect(rolleIn(z, 'bund')).toBe('mensch');
    z = tueJahr(z, { a: 'platz', platz: 'regierung' }, inhalte);
    expect([rolleIn(z, 'bund'), rolleIn(z, 'st'), z.beliebt]).toEqual(['bundesregierung', 'mensch', 30]);
    expect(tueJahr({ ...z, tag: '2011-05-12' }, { a: 'platz', platz: 'opposition' }, inhalte).beliebt).toBe(20);
    expect(tueJahr({ ...z, tag: '2011-06-06' }, { a: 'platz', platz: 'opposition' }, inhalte).beliebt).toBe(30);
  });
  it('Ein Amt im Land beendet das im Bund, und umgekehrt', () => {
    const wahl = { werte: {}, sitze: {}, regierung: ['schwarz', 'rot'] } as unknown as JZ['wahlSt'];
    const land = tueJahr({ ...am('2011-03-21'), wahlSt: wahl }, { a: 'amt', amt: 'regierung' }, inhalte);
    expect([land.jahr.bund, rolleIn(land, 'st')]).toEqual([null, 'landesregierung']);
    expect(tueJahr(land, { a: 'platz', platz: 'opposition' }, inhalte).amt).toBe('frei');
  });
  it('Fragen zu Geld und Macht sieht je Rolle nur, wer gemeint ist. In den Ländern ist man ohne Amt ein Mensch wie jeder', () => {
    for (const rolle of ['bundesregierung', 'bundesopposition', 'umwelt'] as JahrRolle[]) for (const t of tagesThemen(am('2011-06-06', rolle), inhalte)) expect(t.fuer, t.id).toContain((t.laenger || t.alltag) && rolle !== 'umwelt' ? 'mensch' : rolle);
  });
});

describe('Gruppen', () => {
  const pendler: JahrWirkung = { subvention: [{ id: 'sub-pendler', hebel: 'kuerzen', um: 100 }] };
  it('Wer etwas verliert, ruft am nächsten Spieltag an. Nachbessern halbiert den Schnitt', () => {
    const z = am('2011-06-06');
    tu(z, { subvention: [{ id: 'sub-reeder', hebel: 'kuerzen', um: 100 }] });
    expect(anrufeHeute(z, inhalte)).toEqual([]);
    const y = nacht(z);
    expect(anrufeHeute(y, inhalte)[0]).toMatchObject({ posten: 'sub-reeder', gruppe: 'kueste' });
    const x = tueJahr(y, { a: 'anruf', posten: 'sub-reeder', wahl: 'nachbessern' }, inhalte);
    expect(x.jahr.vorhaben).toMatchObject([{ id: 'sub-reeder', hebel: 'kuerzen', um: 50 }]);
    expect(anrufeHeute(x, inhalte)).toEqual([]);
  });
  it('Unter -12 Demo, unter -18 Klage. Ganz streichen fällt vor Gericht durch, mit Übergang hält es', () => {
    for (const uebergang of [false, true]) {
      const z = am('2011-06-06');
      tu(z, pendler);
      protestiere(z, reg);
      expect(z.jahr.chronik.map((m) => m.art)).toEqual(expect.arrayContaining(['demo', 'klage']));
      if (uebergang) tu(z, { subvention: [{ id: 'sub-pendler', hebel: 'auslaufen' }] });
      const demokratie = z.level.demokratie, vorher = blatt(z, reg).ersparnis2012;
      z.tagNr += 8;
      urteile(z, reg, false);
      expect([z.jahr.klagen[0]!.stand, blatt(z, reg).ersparnis2012, z.level.demokratie]).toEqual(uebergang ? ['gescheitert', vorher, demokratie] : ['erfolg', 0, demokratie - 3]);
    }
  });
  it('Standortdrohung: hart bleiben kostet Wohlstand und die Länder, nichts tun heißt hart bleiben', () => {
    const z = am('2011-06-06');
    tu(z, { subvention: [{ id: 'sub-spitzenausgleich', hebel: 'kuerzen', um: 100 }] });
    stimme(z, reg, 'industrie', -2);
    protestiere(z, reg);
    expect(z.jahr.drohungen).toEqual([{ posten: 'sub-spitzenausgleich' }]);
    const hart = tueJahr(z, { a: 'drohung', posten: 'sub-spitzenausgleich', wahl: 'hart' }, inhalte), stumm = tueJahr(z, { a: 'beginne', termine: [], privat: null, presse: false }, inhalte);
    expect(hart.level.wohlstand).toBe(z.level.wohlstand - 3);
    expect(hart.jahr.laender.nw).toBe(z.jahr.laender.nw! + 20);
    expect([stumm.level.wohlstand, stumm.jahr.laender, stumm.jahr.drohungen]).toEqual([hart.level.wohlstand, hart.jahr.laender, []]);
    expect(tueJahr(z, { a: 'drohung', posten: 'sub-spitzenausgleich', wahl: 'bedingung' }, inhalte).jahr.vorhaben[0]!.hebel).toBe('bedingung');
  });
  it('Am Tag des Gedenkens protestiert und ruft niemand', () => {
    const z = am('2011-11-10');
    tu(z, pendler);
    stimme(z, reg, 'pendler', -10);
    const y = nacht({ ...z, tag: '2011-11-10' });
    expect(y.tag).toBe('2011-11-22');
    expect(y.jahr.meldungen.filter((m) => m.art === 'demo' || (m.art === 'klage' && m.text.includes('klagen')))).toEqual([]);
    expect(anrufeHeute(y, inhalte)).toEqual([]);
    expect(nacht(y).jahr.meldungen.some((m) => m.art === 'demo')).toBe(true);
  });
});

describe('Länderkammer, Druck, Jahr', () => {
  it('Verlieren Länder Geld, sagt sie Nein, außer du gleichst die Hälfte aus', () => {
    const z = am('2011-07-08');
    tu(z, { steuer: [{ id: 'progression', stufe: -1 }] });
    expect(brauchtAusgleich(z).map((v) => v.id)).toEqual(['progression']);
    expect(nacht(z).jahr.vorhaben[0]).toMatchObject({ stand: 'gestrichen', durch: 'laender' });
    const y = nacht(tueJahr(z, { a: 'ausgleich', posten: 'progression' }, inhalte));
    expect(y.jahr.vorhaben[0]!.stand).not.toBe('gestrichen');
    expect(blatt(y, reg).ersparnis2012).toBeLessThan(blatt(z, reg).ersparnis2012);
  });
  it('Die Antwort zum Dämmbonus bringt ihren Ausgleich schon mit', () => {
    const z = am('2011-07-08');
    tu(z, { subvention: [{ id: 'neu-daemmbonus', hebel: 'neu', um: 100 }], haushalt: { 2012: -270 } });
    expect(brauchtAusgleich(z)).toEqual([]);
    expect(nacht(z).jahr.weichen.sanierung2011).toBe('ausgleich');
  });
  it('Druck wirkt erst ab der Schwelle und nur an den Stationen', () => {
    for (const [d, hebel] of [[1 - DRUCK.ab, undefined], [-DRUCK.ab, 'kuerzen'], [DRUCK.ab, 'ausbauen']] as const) {
      const z = am('2011-07-06', 'umwelt');
      z.jahr.druck['sub-kerosin'] = d;
      const v = nacht(z).jahr.vorhaben[0];
      expect([v?.hebel, v?.um, v?.von]).toEqual(hebel ? [hebel, 25, 'regierung'] : [undefined, undefined, undefined]);
    }
  });
  it('Nach einem Sprung ist der Akku mindestens 70, es gibt höchstens drei Ereignisse', () => {
    const y = nacht({ ...am('2011-07-08'), akku: 5 });
    expect(y.akku).toBeGreaterThanOrEqual(70);
    expect(y.jahr.sprung!.ereignisse.length).toBeLessThanOrEqual(3);
    expect(y.nah).toBe(60 + 6 - 3);
  });
  it('Fremde und kaputte Spielstände werden abgelehnt', () => {
    const p = neuesJahr('bundesregierung', 'normal', inhalte);
    expect(pruefeJahrStand(JSON.stringify(p), inhalte)).toEqual(p);
    for (const b of ['', 'null', '{}', JSON.stringify({ ...p, fassung: 'testmonat-8' }), JSON.stringify({ ...p, rolle: 'constructor' }), JSON.stringify({ ...p, aktionen: [{ a: 'platz', platz: 'kanzler' }] }), JSON.stringify({ ...p, aktionen: [{ a: 'gibtsnicht' }] })]) expect(() => pruefeJahrStand(b, inhalte), b).toThrow();
  });
});
