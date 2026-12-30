import { describe, expect, it } from 'vitest';
import { inhalteJahr as inhalte } from '../src/inhalte';
import { ausgang, schlussbild, spieleJahr, tueJahr, anfangJahr, umfrageHeute } from '../src/regeln/jahr';
import { blatt } from '../src/regeln/jahr-geld';
import { standVon } from '../src/regeln/jahr-kern';
import type { JahrRolle, PartnerId } from '../src/regeln/jahr-typen';
import { letzteUmfrage } from '../src/regeln/jahr-wahl';
import { LEVEL_START } from '../src/regeln/spiel';
import type { Partei, Tempo } from '../src/regeln/typen';
import { ECHT_BW, ECHT_ST } from '../src/regeln/wahl';
import { spielJahr, WIE_IN_ECHT } from './helfer-jahr';

const reg = inhalte.jahr!, TEMPI: Tempo[] = ['zuegig', 'normal', 'ausfuehrlich'], ROLLEN: JahrRolle[] = ['bundesregierung', 'bundesopposition', 'mensch', 'gewerkschaft', 'umwelt'];

describe('Prüfliste: Wer alles wie in echt entscheidet, bekommt das echte 2011', () => {
  for (const tempo of TEMPI)
    for (const rolle of ROLLEN)
      for (const presse of [false, true])
        it(`${tempo}, ${rolle}, ${presse ? 'mit' : 'ohne'} Presse`, () => {
          const { p, tage } = spielJahr({ ...WIE_IN_ECHT, presse: () => presse }, rolle, tempo, 3);
          let z = anfangJahr(p, inhalte), tiefster = 100;
          const jeden = () => {
            const u = letzteUmfrage(reg, z.tag), da = umfrageHeute(z, inhalte);
            for (const k of ['schwarz', 'rot', 'gruen', 'gelb', 'dunkelrot', 'andere'] as Partei[]) expect(da[k], `${z.tag} ${k}`).toBe(u[k as 'schwarz'] * 10);
            for (const s of ['schwarz', 'schwarz_sued', 'gelb'] as PartnerId[]) tiefster = Math.min(tiefster, standVon(z, reg, s));
            expect(Object.values({ ...z.jahr.gruppen, ...z.jahr.laender, ...z.jahr.einfluss, ...z.jahr.druck }).filter(Boolean), z.tag).toEqual([]);
            expect(z.jahr.vorhaben).toEqual([]);
            expect(z.jahr.chronik.filter((m) => m.art !== 'abstimmung')).toEqual([]);
          };
          for (const a of p.aktionen) {
            z = tueJahr(z, a, inhalte);
            if (a.a === 'schlafen' || a.a === 'weiter') jeden();
          }
          expect(z.tag).toBe('2011-12-31');
          expect(tiefster).toBe(34);
          expect(z.level).toEqual(LEVEL_START);
          expect(z.wahlBw!.werte).toEqual(ECHT_BW);
          expect(z.wahlSt!.werte).toEqual(ECHT_ST);
          const b = blatt(z, reg), s = schlussbild(z, inhalte);
          expect([b.schulden2011, b.schulden2012, b.ausgaben2012]).toEqual([17300, 26100, 306200]);
          expect(z.jahr.abstimmungen).toMatchObject([{ id: 'efsf', ja: 523, nein: 85, x: 0 }, { id: 'haushalt', ja: 307, nein: 253, x: 0 }]);
          expect(z.jahr.chronik[0]!.text).toContain('315 Ja');
          expect(z.jahr.weichen).toEqual({ koalition2011: 'schwarz_gelb', krise2011: 'ruhe', vertrauen2011: 'nicht_gestellt', neuwahl2011: 'keine', sanierung2011: 'gestoppt', efsf2011: 'eigene_mehrheit', steuern2011: 'paket', haushalt2012: 'plan', entscheid2011: 'ja', abstimmung2011: 'geplant', land2011: 'ruhe', volk2011: 'weiterbau' });
          expect(ausgang(z)).toBe(rolle === 'bundesopposition' ? 'opposition' : 'schwarz_gelb');
          expect(s.partner.filter((x) => x.regiert)).toHaveLength(3);
          // Ein Tag fällt nur aus, wenn für dich alles beantwortet ist.
          const kalender = reg.spieljahr.tage.filter((t) => t.tempo.includes(tempo)).map((t) => t.tag), fehlen = kalender.filter((d) => !tage.some((t) => t.tag === d));
          expect(tage.every((t) => kalender.includes(t.tag))).toBe(true);
          expect(fehlen.length).toBeLessThanOrEqual(kalender.length / 5);
          expect(tage.filter((t) => !t.themen)).toEqual([]);
          expect(spieleJahr(p, inhalte)).toEqual(z);
        });
});
