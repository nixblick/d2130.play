import { describe, expect, it } from 'vitest';
import { szenenAus } from '../src/ansicht/szenen';
import { handypost } from '../src/ansicht/handypost';
import { leer, probeHebel, wege } from '../src/ansicht/vorschau';
import { STATION } from '../src/ansicht/hebel';
import { FAHRPLAN } from '../src/inhalte/bus';
import { buspost } from '../src/inhalte/buspost';
import { inhalte, inhalteJahr } from '../src/inhalte';
import { anfangJahr, jahrTage, neuesJahr, tueJahr } from '../src/regeln/jahr';
import type { JZ } from '../src/regeln/jahr-kern';
import { istStill, nachrichten } from '../src/regeln/spiel';
import type { Tempo } from '../src/regeln/typen';
import { spielJahr, WIE_IN_ECHT, WUERFELN } from './helfer-jahr';

const TEMPI: Tempo[] = ['ausfuehrlich', 'normal', 'zuegig'];
const am = (tag: string, tempo: Tempo = 'zuegig'): JZ => ({ ...anfangJahr(neuesJahr('bundesregierung', tempo, inhalteJahr), inhalteJahr), tag });
/** Alle Szenen eines Spiels, der Reihe nach */
function szenen(p: ReturnType<typeof spielJahr>['p']) {
  let z = anfangJahr(p, inhalteJahr);
  return p.aktionen.flatMap((a) => {
    const v = z;
    z = tueJahr(z, a, inhalteJahr);
    return szenenAus(v, z, a.a === 'schlafen' || (a.a === 'weiter' && v.jahr.zwischenbild));
  });
}

describe('Post der Busfahrerin', () => {
  it('kommt in jedem Tempo an, eine nach der anderen, der Abschied vor dem 04.11.', () => {
    for (const tempo of TEMPI) {
      const da = new Set<string>();
      for (const tag of jahrTage(inhalteJahr, tempo)) {
        const l = nachrichten({ ...am(tag, tempo), phase: 'abend' }, inhalteJahr).filter((n) => n.id.startsWith('bus-'));
        for (const n of l) da.add(n.id);
        if (tag > '2011-11-03') expect(l, tag).toEqual([]);
        // Am 21.10. wartet neben dem Abschied vielleicht noch die Nachricht aus Stuttgart
        expect(l.length, `${tempo} ${tag}`).toBeLessThanOrEqual(l.some((n) => n.id === 'bus-8b') ? 2 : 1);
      }
      for (const id of ['bus-0', 'bus-1', 'bus-4', 'bus-5', 'bus-7']) expect(da.has(id), `${tempo} ${id}`).toBe(true);
      expect([...da].filter((id) => id.startsWith('bus-8')), tempo).toHaveLength(1);
    }
  });
  it('passt zum Fahrplan auf der Karte und hat nie eine Wirkung', () => {
    for (const [id, ort] of [['bus-1', 'Magdeburg'], ['bus-3', 'Hannover'], ['bus-7', 'Stuttgart']] as const) {
      const n = buspost.find((x) => x.id === id)!, h = FAHRPLAN.find((x) => x.ort === ort)!;
      expect(n.text).toContain(ort);
      expect('2011-' + n.ab).toBe(h.an);
    }
    for (const n of buspost) {
      expect(n.text.length, n.id).toBeLessThanOrEqual(140);
      expect(n.antworten!.length).toBe(3);
      expect(n.antworten!.some((a) => a.w)).toBe(false);
    }
  });
  it('steht nicht im Testmonat und verschwindet mit dem Baustein', () => {
    expect(inhalte.nachrichten.some((n) => n.id.startsWith('bus-'))).toBe(false);
    const z: JZ = { ...am('2011-04-14'), phase: 'abend' };
    expect(handypost(z, inhalteJahr, true).some((n) => n.id === 'bus-1')).toBe(true);
    expect(handypost(z, inhalteJahr, false).some((n) => n.id === 'bus-1')).toBe(false);
  });
});

describe('Szenen', () => {
  it('Auf dem echten Kurs: zwei Abstimmungen, kein Krach, und jeder Sprung kommt genau einmal', () => {
    for (const tempo of TEMPI) {
      const { p } = spielJahr(WIE_IN_ECHT, 'bundesregierung', tempo), l = szenen(p);
      expect(l.filter((s) => s.art === 'abstimmung').map((s) => s.tag)).toEqual(['2011-09-29', '2011-11-25']);
      expect(l.some((s) => s.art === 'macht' || s.art === 'wahl')).toBe(false);
      const spruenge = l.filter((s) => s.art === 'sprung').map((s) => s.tag);
      expect(new Set(spruenge).size).toBe(spruenge.length);
      expect(spruenge.at(-1)).toBe('2011-12-31');
    }
  });
  it('Jede Abstimmung wird gezeigt, und was am Abend geschah, kommt vor dem Sprung', () => {
    for (let saat = 1; saat <= 12; saat++) {
      const { p, z } = spielJahr(WUERFELN, 'bundesregierung', 'zuegig', saat), l = szenen(p);
      expect(l.filter((s) => s.art === 'abstimmung').length, `Saat ${saat}`).toBe(z.jahr.abstimmungen.length);
      expect(l.filter((s) => s.art === 'wahl').length).toBe(z.jahr.wahl ? 1 : 0);
      l.forEach((s, i) => s.abends && l[i - 1]?.art === 'sprung' && expect(l[i - 1]!.tag <= s.tag, `Saat ${saat}, ${s.tag}`).toBe(true));
    }
  }, 60000);
});

describe('Vorschau auf dem Blatt', () => {
  it('ändert den Spielstand nie und hat für jeden Hebel etwas zu sagen', () => {
    const z = am('2011-06-06'), vorher = JSON.stringify(z);
    for (const s of inhalteJahr.jahr!.subventionen) for (const h of s.spiel.hebel) for (const um of inhalteJahr.jahr!.hebel.find((x) => x.id === h)!.um) {
      const e = probeHebel(z, s.id, h, um);
      expect(typeof e === 'string' || !leer(e), `${s.id} ${h} ${um}`).toBe(true);
    }
    expect(JSON.stringify(z)).toBe(vorher);
  });
  it('Ganz streichen der Hotelsteuer löst sichtbar Krach aus', () => {
    const e = probeHebel(am('2011-06-06'), 'sub-hotels', 'kuerzen', 100);
    expect(typeof e !== 'string' && e.krach.map((m) => m.partner)).toContain('gelb');
    expect(wege(am('2011-06-06'), 'sub-hotels').map((w) => w.t.id)).toContain('h11');
  });
  it('Jede Station hat einen Namen, der nichts verrät', () => {
    for (const s of inhalteJahr.jahr!.haushalt.stationen) if (s.id !== 'start') expect(STATION[s.id], s.id).toBeDefined();
  });
  it('An stillen Tagen schreibt keine Gruppe', () => {
    for (const tag of ['2011-03-12', '2011-11-22']) {
      const z = am(tag);
      z.jahr.meldungen = z.jahr.chronik = [{ tag, art: 'demo', gruppe: 'bauern', text: 'x' }];
      expect(istStill(tag) ? handypost(z, inhalteJahr, true).some((n) => n.id.startsWith('jahr-')) : false, tag).toBe(false);
    }
    expect(istStill('2011-11-22')).toBe(true);
  });
});
