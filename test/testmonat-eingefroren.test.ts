import { describe, expect, it } from 'vitest';
import { pruefe } from '../src/ansicht/speicher';
import { inhalte } from '../src/inhalte';
import { spiele } from '../src/regeln/spiel';
import type { Protokoll } from '../src/regeln/typen';
import staende from './staende/testmonat-062.json';

/** 30 Spielstände aus der Zeit vor dem Spieljahr (Fragen 0.6.2). Sie müssen für immer auf dasselbe Ergebnis führen. */
describe('Testmonat vor dem Spieljahr', () => {
  it('Alte Spielstände laden und rechnen auf die Zahl genau wie vorher', () => {
    expect(staende).toHaveLength(30);
    for (const { p, z } of staende) {
      expect(pruefe(JSON.stringify(p), inhalte)).toEqual(p);
      expect(spiele(p as unknown as Protokoll, inhalte)).toMatchObject(z);
    }
  });
});
