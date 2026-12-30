import { describe, expect, it } from 'vitest';
import { inhalteJahr } from '../src/inhalte';
import { busfrageOffen, buspost } from '../src/inhalte/buspost';
import { pruefeJahrStand } from '../src/regeln/jahr';
import fassung11 from './staende/jahr-fassung-11.json';
import alteStaende from './staende/jahr-fassung-8.json';
import { alleFragen } from '../src/inhalte/fragen';
import { anfangJahr, neuesJahr, spieleJahr, tueJahr } from '../src/regeln/jahr';
import type { JZ } from '../src/regeln/jahr-kern';
import { erledigtFrage, nachholbar, sichtbar, tagesThemen, gesperrtAlsNachricht } from '../src/regeln/spiel';

const am = (tag: string, mehr: Partial<JZ> = {}): JZ => ({ ...anfangJahr(neuesJahr('mensch', 'normal', inhalteJahr), inhalteJahr), tag, tagNr: 30, ...mehr });
const links = (z: JZ) => tagesThemen(z, inhalteJahr).map((t) => t.id);
const nr = (tag: string) => tag.slice(5);

describe('Am Handy erledigt heißt auch links erledigt', () => {
  it('Wer dem Bus am Handy Pannenhilfe schickt, findet die Panne links nicht wieder. Das kostet Akku', () => {
    const z = am('2011-04-14', { phase: 'termin', plan: ['h07'], tisch: ['a01'] });
    expect(links(z)).toContain('a01');
    const y = tueJahr(z, { a: 'handy', id: 'bus-1', wahl: 0, fertig: true }, inhalteJahr);
    expect(links(y)).not.toContain('a01');
    expect(links({ ...y, tag: '2011-05-12', tagNr: 31 })).not.toContain('a01');
    expect(y.akku).toBe(z.akku - 3);
    expect(y.antworten.a01).toBe('a01.werkstatt');
    expect(y.folgen.at(-1)).toMatchObject({ thema: 'a01', handy: true });
  });
  it('Wer nur ankündigt zu kommen, muss noch hin', () => {
    const z = am('2011-04-14', { phase: 'termin' }), y = tueJahr(z, { a: 'handy', id: 'bus-1', wahl: 1, fertig: true }, inhalteJahr);
    expect(links(y)).toContain('a01');
    expect(y.akku).toBe(z.akku);
  });
  it('Alte Stände ohne „fertig“ rechnen wie früher, links steht die Frage trotzdem nicht mehr', () => {
    const z = am('2011-04-14', { phase: 'termin' }), y = tueJahr(z, { a: 'handy', id: 'bus-1', wahl: 0 }, inhalteJahr);
    expect(y).toEqual({ ...z, handyFertig: { ...z.handyFertig, 'bus-1': 0 } });
    expect(busfrageOffen('a01', y)).toBe(false);
  });
  it('Was abends per Nachricht beantwortet ist, liegt morgen nicht wieder da', () => {
    const z = am('2011-05-12', { phase: 'abend', tisch: links(am('2011-05-12')) });
    let probiert = 0;
    for (const t of nachholbar(z, inhalteJahr)) {
      const a = sichtbar(z, t).find((x) => x.echt && !gesperrtAlsNachricht(z, x));
      if (!a) continue;
      probiert++;
      const y = tueJahr(z, { a: 'nachholen', id: t.id, wahl: a.id, fertig: true }, inhalteJahr);
      expect(links(y), t.id).not.toContain(t.id);
    }
    expect(probiert).toBeGreaterThan(3);
  });
  it('Jede Bus-Nachricht mit Frage kennt echte Antworten, und jede Rolle kann sie geben', () => {
    const mit = buspost.filter((n) => n.frage);
    expect(mit.map((n) => n.frage)).toEqual(['a01', 'a02', 'a03', 'a04']);
    for (const n of mit) for (const rolle of ['mensch', 'gewerkschaft', 'umwelt', 'bundesregierung', 'bundesopposition'] as const) {
      const z: JZ = { ...anfangJahr(neuesJahr(rolle, 'normal', inhalteJahr), inhalteJahr), tag: `2011-${n.ab}`, tagNr: 30 };
      n.antworten!.forEach((a, i) => {
        expect(!!a.wie, `${n.id} ${i}`).toBe(!a.hin);
        expect(!!erledigtFrage(z, inhalteJahr, n, i), `${n.id} ${i} ${rolle}`).toBe(!!a.wie);
      });
    }
  });
  it('Fährt der Bus weiter, ist die Panne vorbei', () => {
    const da = (tag: string) => busfrageOffen('a01', { tag, tempo: 'normal', handyFertig: {} });
    expect([da('2011-04-14'), da('2011-05-12')]).toEqual([true, false]);
  });
});

describe('Alltag das ganze Jahr', () => {
  const lang = inhalteJahr.themen.filter((t) => t.laenger);
  it('Zeitlose Fragen bleiben bis zu ihrem Tag offen und keinen Tag länger, im Testmonat gilt das nicht', () => {
    expect(lang.length).toBeGreaterThan(15);
    const t = lang.find((x) => x.id === 'g06')!;
    expect(links(am('2011-09-06'))).toContain('g06');
    expect(links(am('2011-11-25'))).not.toContain('g06');
    expect(nr(t.laenger!)).toBe('11-10');
    const { jahr: _, ...ohne } = am('2011-09-06');
    expect(tagesThemen(ohne as never, inhalteJahr).map((x) => x.id)).not.toContain('g06');
  });
  it('An jedem Spieltag bis Oktober liegen in beiden Ländern mindestens drei Themen, auch für Leute mit Amt', () => {
    for (const tag of ['2011-04-14', '2011-05-12', '2011-06-30', '2011-07-06', '2011-09-06', '2011-09-29', '2011-10-21'])
      for (const amt of [null, 'st', 'bw'] as const) {
        const z = am(tag, amt ? { amt: 'regierung', ...(amt === 'bw' && { amtGebiet: 'bw' as const }) } : {}), l = tagesThemen(z, inhalteJahr);
        for (const g of ['bw', 'st'] as const) expect(l.filter((t) => t.gebiet === g).length, `${tag} ${amt} ${g}`).toBeGreaterThanOrEqual(3);
        for (const t of l) expect(sichtbar(z, t).length, `${tag} ${amt} ${t.id}`).toBeGreaterThan(1);
      }
  });
});

describe('Alte Stände', () => {
  it('Angefangene Spiele aus Fassung 8 lassen sich weiterspielen, obwohl jetzt mehr offen ist', () => {
    for (const p of alteStaende) expect(() => pruefeJahrStand(JSON.stringify(p), inhalteJahr)).not.toThrow();
  });
});

describe('Stände aus Fassung 11, mit dem Code von damals gespielt', () => {
  it('führen auf den Punkt genau zum selben Ende: ohne Preise, ohne neue Fragen, mit denselben Gesprächen', () => {
    expect(fassung11.length).toBe(12);
    for (const { p, ende } of fassung11) {
      const z = spieleJahr(p as never, inhalteJahr);
      expect({ level: z.level, akku: z.akku, nah: z.nah, beliebt: z.beliebt, gehoert: z.jahr.gehoert, antworten: z.antworten }).toEqual(ende);
    }
    expect(fassung11.reduce((n, x) => n + x.ende.gehoert.length, 0)).toBeGreaterThan(100);
  });
});

describe('Worum es geht', () => {
  it('Jede Frage im Spiel sagt es in Alltagssprache, kurz und als Frage oder Satz', () => {
    for (const t of inhalteJahr.themen) {
      expect(t.worum, t.id).toBeTruthy();
      expect(t.worum!.length, t.id).toBeLessThanOrEqual(200);
      expect(t.worum, t.id).not.toMatch(/„|“|;|–|—/);
    }
    expect(alleFragen.filter((f) => f.reife === 'entwurf').length).toBeLessThan(12);
  });
});
