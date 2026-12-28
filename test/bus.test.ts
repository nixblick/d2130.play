import { describe, expect, it } from 'vitest';
import { busAm, busText } from '../src/inhalte/bus';

const am = (tag: string, stilletage: { von: string; bis: string }[] = []) => busAm(tag, { stilletage });
describe('Adenauer-Bus', () => {
  it('ist vor dem 14.04. und ab dem 26.10. nicht da', () => {
    for (const t of ['2011-02-28', '2011-03-11', '2011-04-13', '2011-10-26', '2011-12-31']) expect(am(t), t).toBeNull();
  });
  it('hält nach Fahrplan', () => {
    expect(busText(am('2011-04-14')!)).toBe('Steht mit einer Panne in Magdeburg');
    for (const t of ['2011-06-06', '2011-06-29']) expect(am(t), t).toMatchObject({ nach: 'Hannover', zustand: 'festgesetzt' });
    expect(am('2011-07-06')).toMatchObject({ nach: 'Berlin', zustand: 'steht' });
    for (const t of ['2011-09-19', '2011-10-25']) expect(am(t), t).toMatchObject({ nach: 'Stuttgart', zustand: 'steht' });
  });
  it('fährt dazwischen jeden Tag ein Stück weiter', () => {
    expect(busText(am('2011-06-30')!)).toBe('Fährt nach Berlin');
    let vorher = am('2011-07-07')!;
    expect(vorher.anteil).toBeGreaterThan(0);
    for (let i = 8; i <= 31; i++) {
      const b = am(`2011-07-${String(i).padStart(2, '0')}`)!;
      expect(b).toMatchObject({ von: 'Berlin', nach: 'Stuttgart', zustand: 'faehrt' });
      expect(b.anteil).toBeGreaterThan(vorher.anteil);
      expect(b.anteil).toBeLessThan(1);
      vorher = b;
    }
  });
  it('fehlt an stillen Tagen', () => expect(am('2011-05-10', [{ von: '2011-05-10', bis: '2011-05-11' }])).toBeNull());
});
