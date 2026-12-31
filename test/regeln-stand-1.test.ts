import { describe, expect, it } from 'vitest';
import { urteil } from '../src/ansicht/urteil';
import { inhalteJahr as inhalte } from '../src/inhalte';
import { anfangJahr, ausgang, jahrTage, naechsterSpieltag, neuesJahr, REGELN, spieleJahr, tueJahr } from '../src/regeln/jahr';
import { pruefeKrise, stelleVertrauen, wendeJahr, type JZ } from '../src/regeln/jahr-kern';
import type { JahrProtokoll, JahrRolle } from '../src/regeln/jahr-typen';
import { ladeGespraeche, sprich } from '../src/regeln/netz';
import { alltag, LEVEL_START, tagesThemen, wirklich } from '../src/regeln/spiel';
import type { Antwort, Tempo, Zustand } from '../src/regeln/typen';
import { spielJahr, type JahrArt } from './helfer-jahr';
import fassung12 from './staende/jahr-fassung-12.json';

/**
 * Befunde der Prüfung vom 31.12.2026 (docs/AUSTAUSCH-fassung-9-12.md). Jede Korrektur gilt nur für Spiele, die mit `regeln: 1` begonnen wurden.
 * Ältere Spielstände tragen die Zahl nicht und laufen wie damals, auch mit dem Fehler.
 */
const reg = inhalte.jahr!;
/** null: ein Protokoll von vor dem 31.12.2026, ohne die Zahl */
const ALT = null;
function protokoll(rolle: JahrRolle, tempo: Tempo, regeln: number | null): JahrProtokoll {
  const { regeln: _weg, ...p } = neuesJahr(rolle, tempo, inhalte);
  return regeln === null ? p : { ...p, regeln };
}
const am = (tag: string, rolle: JahrRolle = 'bundesregierung', regeln: number | null = REGELN, tempo: Tempo = 'ausfuehrlich'): JZ => ({ ...anfangJahr(protokoll(rolle, tempo, regeln), inhalte), tag });
function zerbrochen(tag: string, rolle: JahrRolle, regeln: number | null) {
  const z = am(tag, rolle, regeln);
  wendeJahr(z, reg, { subvention: [{ id: 'sub-hotels', hebel: 'kuerzen', um: 100 }] }, { pfad: 'h11.kuerzen', name: 'x' });
  pruefeKrise(z, reg);
  expect(z.jahr.weichen.koalition2011).toBe('minderheit');
  return z;
}
const nacht = (z: JZ) => [{ a: 'beginne', termine: [], privat: null, presse: false }, { a: 'schlafen', handyAus: false }].reduce((y, a) => tueJahr(y, a as never, inhalte), z);

describe('Neue Spiele tragen den Stand der Regeln, alte nicht', () => {
  it('Ein neues Spiel beginnt mit dem neuesten Stand, ein Protokoll ohne die Zahl mit null', () => {
    expect(neuesJahr('mensch', 'zuegig', inhalte).regeln).toBe(REGELN);
    expect(am('2011-01-03', 'mensch', ALT).jahr.regeln).toBe(0);
    expect(anfangJahr({ ...neuesJahr('mensch', 'zuegig', inhalte), regeln: 'x' as never }, inhalte).jahr.regeln).toBe(0);
  });
});

describe('K1: Eine neue Koalition nimmt die gestellte Vertrauensfrage vom Tisch', () => {
  const lauf = (regeln: number | null) => {
    let z = zerbrochen('2011-10-21', 'bundesregierung', regeln);
    z.jahr.netz.rot = 2;
    stelleVertrauen(z, false);
    expect(z.jahr.vertrauen!.tag).toBe('2011-10-23');
    z = tueJahr({ ...z, tag: '2011-10-23' }, { a: 'mehrheit', mit: 'schwarz_rot' }, inhalte);
    return nacht(z);
  };
  // Die Weiche steht wieder auf „nicht gestellt“. Im Spiel kommt die Frage dazu (r23) trotzdem kein zweites Mal, sie hat kein `wieder`
  it('Neu: Über die neue Regierung wird nicht ungefragt abgestimmt', () => {
    const z = lauf(REGELN);
    expect(z.jahr.abstimmungen.filter((a) => a.id === 'vertrauen')).toEqual([]);
    expect([z.jahr.vertrauen, z.jahr.weichen.vertrauen2011, z.jahr.weichen.koalition2011]).toEqual([null, 'nicht_gestellt', 'schwarz_rot']);
  });
  it('Alt: Der Stand läuft wie damals, mit der Abstimmung', () => expect(lauf(ALT).jahr.abstimmungen.filter((a) => a.id === 'vertrauen')).toHaveLength(1));
});

describe('K2: Ein Spieltag, an dem nur neue Alltagsfragen offen sind, wird nicht stumm übersprungen', () => {
  /** Alles außer den Alltagsfragen ist an diesem Tag schon gespielt */
  const vor = (regeln: number | null) => {
    const tage = jahrTage(inhalte, 'normal'), ziel = '2011-11-10', davor = tage[tage.indexOf(ziel) - 1]!;
    const z = am(davor, 'mensch', regeln, 'normal'), dann = { ...z, tag: ziel };
    for (const t of tagesThemen(dann, inhalte)) if (!alltag(dann, t)) z.gespielt[t.id] = 0;
    expect(tagesThemen({ ...z, tag: ziel }, inhalte).filter((t) => t.alltag).length).toBeGreaterThanOrEqual(3);
    return z;
  };
  it('Neu: Das Spiel hält an', () => expect(naechsterSpieltag(vor(REGELN), inhalte)).toBe('2011-11-10'));
  it('Alt: Der Tag fällt weg wie damals', () => expect(naechsterSpieltag(vor(ALT), inhalte) > '2011-11-10').toBe(true));
});

describe('K3: Das Urteil am Ende rechnet das Tempo mit', () => {
  const wert = (z: Zustand, a: Antwort) => Object.values(wirklich(z, a.w).level ?? {}).reduce<number>((x, y) => x + (y ?? 0), 0);
  const klug: JahrArt = { antworte: (z, a) => [...a].sort((x, y) => wert(z, y) - wert(z, x))[0]!, presse: () => false, abends: false };
  it('Wer im ausführlichen Tempo immer die beste Antwort nimmt, ist deutlich besser, genau wie im zügigen', () => {
    for (const tempo of ['ausfuehrlich', 'zuegig'] as const) expect(urteil(spielJahr(klug, 'mensch', tempo, 14).z), tempo).toBe('deutlich');
  });
  it('Ohne eine einzige Entscheidung macht ein Zehntelpunkt noch kein „deutlich besser“', () => {
    const z = am('2011-01-03', 'mensch');
    expect(urteil({ ...z, folgen: [], level: { ...LEVEL_START, luft: LEVEL_START.luft + 1 } })).toBe('anders');
  });
});

describe('K4: Den Draht zu {gelb} hat am Anfang nur, wer mit {gelb} regiert', () => {
  it('Neu: Die Opposition muss sich erst treffen. Alt: wie damals', () => {
    expect(am('2011-01-03', 'bundesregierung').jahr.netz).toEqual({ gelb: 2 });
    expect(am('2011-01-03', 'bundesopposition').jahr.netz).toEqual({});
    expect(am('2011-01-03', 'mensch').jahr.netz).toEqual({});
    expect(am('2011-01-03', 'bundesopposition', ALT).jahr.netz).toEqual({ gelb: 2 });
  });
});

describe('K5: Ein Gespräch, das den letzten Rückhalt kostet, wirkt sofort', () => {
  const lauf = (regeln: number | null) => {
    const p = { ...protokoll('mensch', 'zuegig', regeln), start: 'st' as const };
    let z = anfangJahr(p, inhalte);
    z = tueJahr(z, { a: 'amt', amt: 'regierung', ressort: 'soziales' }, inhalte);
    z.rueckhalt = 31;
    z.jahr.hinter = [{ id: 'l3', tag: z.tag, von: z.tag }];
    expect(sprich(z, inhalte, reg, 'l3', 'selbst')).toBeNull();
    return z;
  };
  it('Neu: Unter 30 heißt es am selben Morgen Krach', () => expect([lauf(REGELN).rueckhalt, lauf(REGELN).jahr.weichen.land2011]).toEqual([27, 'krach']));
  it('Alt: Es bleibt ruhig bis zum nächsten Morgen', () => expect(lauf(ALT).jahr.weichen.land2011).toBe('ruhe'));
});

describe('K7: Gespräche an den Rändern eines Sprungs', () => {
  const hinter = (regeln: number | null, von: string, bis: string, rolle: JahrRolle = 'mensch') => {
    const z = am(bis, rolle, regeln, 'zuegig');
    ladeGespraeche(z, inhalte, von, bis);
    return z.jahr.hinter.map((h) => ({ ...h, g: inhalte.hinter!.find((g) => g.id === h.id)! }));
  };
  it('Neu: Keins wird nach seinem letzten Tag angesetzt, und keins belegt einen Platz, den es dann nicht bekommt', () => {
    for (const rolle of ['mensch', 'bundesregierung', 'bundesopposition'] as const) for (const [von, bis] of [['2011-06-30', '2011-07-06'], ['2011-08-31', '2011-09-06'], ['2011-03-10', '2011-03-18'], ['2011-03-27', '2011-04-14']] as const)
      for (const h of hinter(REGELN, von, bis, rolle)) {
        expect(!h.g.bis || h.tag <= h.g.bis, `${rolle} ${h.id} am ${h.tag}, gilt bis ${h.g.bis}`).toBe(true);
        expect(!h.g.von || h.tag >= h.g.von, `${rolle} ${h.id} am ${h.tag}, gilt ab ${h.g.von}`).toBe(true);
      }
  });
  it('Neu: Zwei Leute ohne Partei dürfen sich im selben Sprung melden', () => {
    // Nur mit den Parteilosen im Vorrat, sonst drängen sich die anderen vor
    const ohne = { ...inhalte, hinter: inhalte.hinter!.filter((g) => g.partei === null) };
    const viele = (regeln: number | null) => {
      const z = am('2011-12-16', 'mensch', regeln, 'zuegig');
      ladeGespraeche(z, ohne, '2011-09-29', '2011-12-16');
      return z.jahr.hinter.length;
    };
    expect(viele(ALT)).toBe(1);
    expect(viele(REGELN)).toBe(3);
  });
});

describe('Stände aus Fassung 12, mit dem Code von damals gespielt', () => {
  it('führen auf den Punkt genau zum selben Ende: Sie tragen keinen Stand der Regeln, also gilt für sie keine der Korrekturen', () => {
    expect(fassung12.length).toBe(12);
    for (const { p, ende } of fassung12) {
      expect('regeln' in p).toBe(false);
      const z = spieleJahr(p as never, inhalte);
      expect({ level: z.level, akku: z.akku, nah: z.nah, beliebt: z.beliebt, rueckhalt: z.rueckhalt, tagNr: z.tagNr, gehoert: z.jahr.gehoert, antworten: z.antworten, netz: z.jahr.netz, weichen: z.jahr.weichen, abstimmungen: z.jahr.abstimmungen.length, ausgang: ausgang(z) }).toEqual(ende);
    }
    expect(new Set(fassung12.map((x) => [x.p.rolle, x.p.tempo, 'start' in x.p ? x.p.start : ''].join(' '))).size).toBe(11);
  });
});

describe('K8: Die Denkpause nach der Vertrauensfrage fällt nicht auf einen stillen Tag', () => {
  const lauf = (regeln: number | null) => {
    let z = { ...zerbrochen('2011-10-21', 'bundesregierung', regeln), tag: '2011-11-08' };
    Object.assign(z.jahr, { vertrauen: { tag: '2011-11-10', absichtlich: false }, krisentage: ['2011-11-10'] });
    while (!z.jahr.wahltag) z = nacht(z);
    return z;
  };
  it('Neu: Der 11.11. ist still, also hält das Spiel am 12.11.', () => expect(lauf(REGELN).tag).toBe('2011-11-12'));
  it('Alt: wie damals, ohne Halt direkt danach', () => expect(lauf(ALT).tag).not.toBe('2011-11-12'));
});
