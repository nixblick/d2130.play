import { describe, expect, it } from 'vitest';
import { inhalte } from '../src/inhalte';
import { anfang, neuesProtokoll, TAGE, tagesThemen, TON_SACHLICH, TON_START, TON_VERGIFTET, gesperrt, sichtbar } from '../src/regeln/spiel';
import type { Rolle, Tempo } from '../src/regeln/typen';
import { durchlauf, garNichts, nachTon, wuerfeln } from './helfer';

const TEMPI: Tempo[] = ['zuegig', 'normal', 'ausfuehrlich'];
const ROLLEN: Rolle[] = ['mensch', 'gewerkschaft', 'umwelt'];

describe('Umgangston', () => {
  const start = () => anfang(neuesProtokoll('mensch', 'normal', inhalte), inhalte);
  const runden = inhalte.themen.flatMap((t) => [{ id: t.id, fuer: t.fuer, antworten: t.antworten }, ...t.antworten.flatMap((a) => (a.weiter ? [{ id: t.id + ' zweite Runde', fuer: a.fuer ?? t.fuer, antworten: a.weiter.antworten }] : []))]);
  it('Ist er vergiftet, sind Kompromisse zu, aber kein Gespräch ist eine Sackgasse', () => {
    for (const presseHeute of [true, false]) for (const rolle of ROLLEN) {
      const z = { ...start(), ton: TON_VERGIFTET, presseHeute, rolle };
      for (const r of runden.filter((x) => x.fuer.includes(rolle))) {
        expect(sichtbar(z, r as never).some((a) => !gesperrt(z, a)), `${r.id} ${rolle}`).toBe(true);
        for (const a of r.antworten) if (a.w.art === 'kompromiss') expect(gesperrt(z, a), r.id).toBeTruthy();
      }
    }
  });
  it('Der Rückweg steht jeden Tag offen: Zuhören ist nie gesperrt', () => {
    for (const tag of TAGE.ausfuehrlich) {
      const z = { ...start(), tag, ton: 100 };
      const wege = tagesThemen(z, inhalte).filter((t) => t.antworten.some((a) => a.w.art === 'ruhig' && !gesperrt(z, a)));
      expect(wege.length, tag).toBeGreaterThan(0);
    }
  });
  it('Jede Zuordnung trifft eine vorhandene Antwort, nie die echte', () => {
    expect(runden.flatMap((r) => r.antworten).filter((a) => a.w.art).length).toBeGreaterThan(30);
    expect(runden.flatMap((r) => r.antworten).filter((a) => a.w.art && a.echt)).toEqual([]);
  });
  it('Nichtstun macht ihn rauer, Klicken führt mal hierhin, mal dorthin', () => {
    for (const tempo of TEMPI) expect(durchlauf(garNichts, 'mensch', tempo).z.ton).toBeGreaterThan(TON_START);
    const werte = Array.from({ length: 120 }, (_, s) => durchlauf(wuerfeln, 'mensch', TEMPI[s % 3]!, s + 1).z.ton).sort((a, b) => a - b);
    console.log('Ton nach Zufallsspiel, 10/50/90 %:', werte[12], werte[60], werte[108], 'nichts:', TEMPI.map((t) => durchlauf(garNichts, 'mensch', t).z.ton));
    expect(werte[12]).toBeLessThan(TON_START);
    expect(werte[108]).toBeGreaterThan(TON_START);
  });
  it('Wer laut sein will, vergiftet ihn in jedem Tempo, wer zuhört, macht ihn sachlich', () => {
    for (const tempo of TEMPI) {
      const laut = durchlauf(nachTon('laut'), 'mensch', tempo, 4).z, ruhig = durchlauf(nachTon('ruhig', 'kompromiss'), 'mensch', tempo, 4).z;
      console.log(tempo, 'laut', laut.ton, 'ruhig', ruhig.ton);
      expect(laut.ton).toBeGreaterThanOrEqual(TON_VERGIFTET - 5);
      expect(ruhig.ton).toBeLessThanOrEqual(TON_SACHLICH);
    }
  });
});
