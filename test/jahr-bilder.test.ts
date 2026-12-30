import type { Component } from 'svelte';
import { render } from 'svelte/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  Object.assign(globalThis, { matchMedia: () => ({ matches: false }), localStorage: { getItem: () => null, setItem: () => {} } });
});
import Abend from '../src/ansicht/Abend.svelte';
import Anruf from '../src/ansicht/Anruf.svelte';
import Dialog from '../src/ansicht/Dialog.svelte';
import Haushalt from '../src/ansicht/Haushalt.svelte';
import Leute from '../src/ansicht/Leute.svelte';
import Macht from '../src/ansicht/Macht.svelte';
import Morgen from '../src/ansicht/Morgen.svelte';
import Schlussbild from '../src/ansicht/Schlussbild.svelte';
import Spiel from '../src/ansicht/Spiel.svelte';
import Sprung from '../src/ansicht/Sprung.svelte';
import Wochen from '../src/ansicht/Wochen.svelte';
import Zettel from '../src/ansicht/Zettel.svelte';
import { handypost } from '../src/ansicht/handypost';
import { probeBlatt, probeHebel, probeSteuer } from '../src/ansicht/vorschau';
import { WER_WILL } from '../src/ansicht/leute';
import { tagesPrivat } from '../src/regeln/spiel';
import { szenenAus } from '../src/ansicht/szenen';
import { lager } from '../src/ansicht/lager.svelte';
import { inhalteJahr as inhalte } from '../src/inhalte';
import { anfangJahr, gesperrtJahr, neuesJahr, tueJahr } from '../src/regeln/jahr';
import type { JZ } from '../src/regeln/jahr-kern';
import type { JahrRolle, Meldung } from '../src/regeln/jahr-typen';

/** Was auf dem Bildschirm steht, je Fehler aus der Abnahme vom 28.12.2026 ein Test. Gerendert ohne Browser */
const am = (tag: string, rolle: JahrRolle = 'bundesregierung'): JZ => ({ ...anfangJahr(neuesJahr(rolle, 'ausfuehrlich', inhalte), inhalte), tag });
type Bild = Component<any>;
const zeige = (z: JZ, bild: Bild, props = {}) => {
  lager.z = z;
  return render(bild, { props }).body.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
};
const zu = () => {};
const gewaehlt = (z: JZ) => {
  z.jahr.weichen.koalition2011 = 'rot_gruen';
  return z;
};
const nacht = (z: JZ) => tueJahr({ ...z, phase: 'abend' }, { a: 'schlafen', handyAus: true }, inhalte);
beforeEach(() => {
  lager.blick = 'tisch';
  lager.einstellungen.kennt = true;
  lager.morgen = true;
});

describe('Nach einem Regierungswechsel', () => {
  it('sind die Schlagzeilen von 2011 als Wirklichkeit gekennzeichnet', () => {
    expect(zeige(am('2011-06-06'), Morgen)).not.toContain('mit der alten Regierung');
    expect(zeige(gewaehlt(am('2011-06-06')), Morgen)).toContain('In Wirklichkeit an diesem Tag, mit der alten Regierung');
    const wochen = { von: '2011-05-24', bis: '2011-07-06', ganz: true };
    expect(zeige(am('2011-07-06'), Wochen, wochen)).not.toContain('In echt:');
    expect(zeige(gewaehlt(am('2011-07-06')), Wochen, wochen)).toContain('In echt:');
  });
  it('verspricht ein zweiter Bruch keine zweite Neuwahl', () => {
    const z = am('2011-07-06'), m: Meldung[] = [{ tag: z.tag, art: 'rueckzug', partner: 'gruen', text: 'Rückzug' }];
    expect(zeige(z, Macht, { m, zu })).toContain('oder die Vertrauensfrage stellen');
    z.jahr.wahl = { sitze: { schwarz: 202, rot: 169, gruen: 142, gelb: 33, dunkelrot: 52 } } as JZ['jahr']['wahl'];
    const danach = zeige(z, Macht, { m, zu });
    expect(danach).toContain('Noch einmal wählen will jetzt niemand');
    expect(danach).not.toContain('Vertrauensfrage stellen');
  });
});

describe('Kopfleiste', () => {
  it('sagt, wenn es keinen Haushalt und keine eigene Mehrheit gibt', () => {
    const z = am('2011-12-16');
    expect(zeige(z, Spiel)).not.toMatch(/kein Haushalt|Ohne eigene Mehrheit/);
    z.jahr.haushalt = 'gescheitert';
    z.jahr.weichen.koalition2011 = 'minderheit';
    const kopf = zeige(z, Spiel);
    expect(kopf).toContain('kein Haushalt');
    expect(kopf).toContain('Ohne eigene Mehrheit');
  });
});

describe('Zettel und Gespräch', () => {
  it('Ist ein Gebiet leer, steht da, wo Fragen warten', () => {
    const z = am('2011-03-14', 'mensch');
    z.gespielt = Object.fromEntries(inhalte.themen.filter((t) => t.gebiet === 'st').map((t) => [t.id, z.tagNr]));
    lager.blick = 'st';
    const text = zeige(z, Zettel);
    expect(text).toContain('Anderswo schon:');
    expect(text).toMatch(/Fragen?: Deutschland/);
  });
  it('Der Grund einer Sperre zeigt den Namen der Partei, nicht den Platzhalter', () => {
    let z = am('2011-02-11');
    z.jahr.krach.schwarz_sued = { seit: z.tagNr, rot: false, ausschuss: false };
    z = tueJahr(z, { a: 'beginne', termine: ['h04'], privat: null, presse: false }, inhalte);
    expect(z.runde!.antworten.some((a) => /\{\w+\}/.test(gesperrtJahr(z, a, inhalte) ?? ''))).toBe(true);
    const text = zeige(z, Dialog);
    expect(text).toContain('Krach mit Weiter-So-Union im Süden');
    expect(text).not.toMatch(/\{\w+\}/);
  });
});

describe('Stille Tage', () => {
  it('Vor einem stillen Tag zeigt der Sprung weder Kasse noch Umfrage', () => {
    const z = nacht(am('2011-05-24'));
    expect(zeige(z, Sprung, { zu })).toMatch(/Die Kasse.*Wenn Bundestagswahl wäre/);
    z.jahr.sprung!.bis = '2011-11-22';
    expect(zeige(z, Sprung, { zu })).not.toMatch(/Die Kasse|Bundestagswahl/);
  });
  it('Am Morgen steht kein Streit aus Politik und Straße', () => {
    const m: Meldung = { tag: '2011-11-22', art: 'zusage', partner: 'gelb', text: 'Gebrochene Zusage an {gelb}: Test' };
    for (const [tag, da] of [['2011-11-22', false], ['2011-11-25', true]] as const) {
      const z = am(tag);
      z.jahr.meldungen = [m];
      expect(zeige(z, Morgen).includes('Gebrochene Zusage'), tag).toBe(da);
    }
  });
});

describe('Schlussbild', () => {
  it('fragt jede Rolle ohne Regierungsamt, was die Regierung übernommen hat', () => {
    for (const rolle of ['bundesopposition', 'mensch', 'gewerkschaft', 'umwelt'] as JahrRolle[]) {
      const z = nacht({ ...am('2011-12-16', rolle), gespielt: Object.fromEntries(inhalte.themen.map((t) => [t.id, 0])) });
      expect(z.phase).toBe('ende');
      z.level.klima++; // sonst hieße es „Genau wie in echt“
      const text = zeige(z, Schlussbild);
      expect(text, rolle).toContain('Was hat die Regierung von dir übernommen?');
      expect(text, rolle).toContain('Du hast nicht regiert.');
    }
  });
});

/** Regieren im Land, eigenes Geld, die Leute: was der Auftraggeber am 30.12.2026 verlangt hat, muss auf dem Bildschirm stehen */
describe('An der Spitze eines Landes', () => {
  const regiert = (land: 'st' | 'bw') => tueJahr(anfangJahr(neuesJahr('mensch', 'zuegig', inhalte, land), inhalte), { a: 'amt', amt: 'regierung', ressort: 'geld', ...(land === 'bw' && { gebiet: land }) }, inhalte);
  it('klingelt beim Direktstart nur das eine Land', () => {
    for (const [land, name] of [['st', 'Sachsen-Anhalt'], ['bw', 'Baden-Württemberg']] as const) {
      const text = zeige(anfangJahr(neuesJahr('mensch', 'zuegig', inhalte, land), inhalte), Anruf);
      expect(text).toContain(`Das Amt gilt nur in ${name}`);
      expect(text).toContain('Amt annehmen');
      lager.z = regiert(land);
      expect(lager.angebot, land).toBeNull();
    }
  });
  it('hat Regler für jeden Posten, streicht Zuschüsse und zeigt oben die Landeskasse', () => {
    for (const land of ['st', 'bw'] as const) {
      const z = regiert(land);
      lager.blatt = 'land';
      lager.blattLand = land;
      const text = zeige(z, Haushalt);
      for (const p of inhalte.jahr!.etats[land].posten) expect(text, p.id).toContain(p.name);
      expect(text).toContain('Weg damit');
      lager.blatt = null;
      expect(zeige(z, Spiel)).toMatch(/Landeskasse wie geplant/);
    }
  });
  it('Das Schlussbild sagt, dass man regiert hat, auch wenn Berlin ohne einen weiterging', () => {
    const z = nacht({ ...regiert('bw'), tag: '2011-12-16', gespielt: Object.fromEntries(inhalte.themen.map((t) => [t.id, 0])) });
    expect(z.phase).toBe('ende');
    const text = zeige(z, Schlussbild);
    expect(text).toContain('Du hast Baden-Württemberg regiert');
    expect(text).not.toContain('Du hast nicht regiert');
  });
  it('Volksabstimmung und Rauswurf bekommen ihr eigenes Bild', () => {
    const vor = { ...regiert('bw'), tag: '2011-11-25', phase: 'abend' as const }, nach = tueJahr(vor, { a: 'schlafen', handyAus: true }, inhalte);
    expect(szenenAus(vor, nach, true).map((s) => s.art)).toContain('volk');
    const raus = structuredClone(vor);
    raus.jahr.land.bw.raus = raus.tag;
    expect(szenenAus(vor, raus, false)).toMatchObject([{ art: 'raus', land: 'bw' }]);
  });
});

describe('Dein Geld und deine Leute', () => {
  it('Das Gehalt kommt als eine Nachricht aufs Handy, auch nach einem Sprung über Monate', () => {
    const z = am('2011-04-04', 'mensch');
    z.jahr.geld.post = ['2011-03-01', '2011-04-01'].map((tag) => ({ tag, topf: 'privat', art: 'gehalt', betrag: 350, text: 'Test' }) as (typeof z.jahr.geld.post)[number]);
    z.jahr.sprung = { von: '2011-02-15', bis: '2011-04-04' } as typeof z.jahr.sprung;
    expect(handypost(z, inhalte, false).filter((n) => n.von === 'Deine Bank')).toHaveLength(1);
  });
  it('Die Leute stehen mit Namen da, und jeder Feierabend gehört höchstens einem', () => {
    const z = am('2011-02-14', 'mensch'), angebote = tagesPrivat(z, inhalte);
    const text = zeige(z, Leute, { angebote, gewaehlt: null, waehle: zu });
    for (const n of ['Mama', 'Oma', 'Schatz', 'Die Kleine', 'Freunde']) expect(text).toContain(n);
    for (let tagNr = 0; tagNr < 12; tagNr++) {
      const wer = tagesPrivat({ ...z, tagNr }, inhalte).flatMap((p) => WER_WILL[p.id]?.[0] ?? []);
      expect(new Set(wer).size, `Tag ${tagNr}`).toBe(wer.length);
    }
    for (const p of inhalte.privat) expect(p.id === 'schlafen' || p.id in WER_WILL, p.id).toBe(true);
  });
  it('Am Abend steht, bis wohin der Akku über Nacht lädt', () => {
    const z = { ...am('2011-02-14', 'mensch'), phase: 'abend' as const, akku: 30 };
    expect(zeige(z, Abend)).toContain(`30 → ${tueJahr(z, { a: 'schlafen', handyAus: false }, inhalte).akku}`);
  });
});

describe('Alle Blätter', () => {
  it('lassen sich in jeder Rolle, in jedem Amt und zu jeder Jahreszeit aufschlagen, ohne Platzhalter und Rechenfehler', () => {
    const rollen: [JahrRolle, 'st' | 'bw' | null, 'regierung' | 'opposition' | 'beratung' | null][] = [['bundesregierung', null, null], ['bundesopposition', null, null], ['mensch', null, null], ['umwelt', null, null], ['mensch', 'st', 'regierung'], ['gewerkschaft', 'bw', 'opposition'], ['mensch', 'bw', 'beratung']];
    for (const [rolle, land, amt] of rollen) {
      let z = anfangJahr(neuesJahr(rolle, 'ausfuehrlich', inhalte, land ?? undefined), inhalte);
      if (amt) z = tueJahr(z, { a: 'amt', amt, ...(amt === 'regierung' && { ressort: 'geld' as const }), ...(land === 'bw' && { gebiet: 'bw' as const }) }, inhalte);
      for (const tag of ['', '2011-07-06', '2011-11-22', '2011-12-16']) {
        const da = tag ? { ...z, tag } : z;
        for (const b of ['geld', 'land', 'haushalt', 'subventionen', 'steuern', 'koalition'] as const) for (const topf of b === 'geld' ? (Object.keys(z.jahr.geld.toepfe) as (typeof lager.topf)[]) : [lager.topf]) for (const l of b === 'land' ? (['st', 'bw'] as const) : [lager.blattLand]) {
          Object.assign(lager, { blatt: b, topf, blattLand: l });
          expect(zeige(da, Haushalt), `${rolle} ${amt} ${tag} ${b} ${topf} ${l}`).not.toMatch(/\{\w+\}|undefined|NaN|\bnull\b/);
        }
      }
    }
    lager.blatt = null;
  });
});

describe('Vorschau', () => {
  it('zeigt für jeden Posten genau das, was die Vorlage dann auslöst', () => {
    for (const tag of ['2011-01-18', '2011-05-12']) {
      const z = { ...am(tag), phase: 'planen' as const };
      for (const s of inhalte.jahr!.subventionen) for (const h of s.spiel.hebel) {
        const um = inhalte.jahr!.hebel.find((x) => x.id === h)!.um[0]!;
        expect(probeHebel(z, s.id, h, um), `${tag} ${s.id} ${h}`).toEqual(probeBlatt(z, { subvention: [{ id: s.id, hebel: h, um }] }).e);
      }
      for (const s of inhalte.jahr!.steuern) for (const { stufe } of s.stufen) expect(probeSteuer(z, s.id, stufe), `${tag} ${s.id} ${stufe}`).toEqual(probeBlatt(z, { steuer: [{ id: s.id, stufe }] }).e);
    }
  });
});
describe('Post von der Bank', () => {
  it('Kein Monatserster geht zwischen zwei Spieltagen verloren', () => {
    for (const tempo of ['zuegig', 'normal', 'ausfuehrlich'] as const) {
      let z = anfangJahr(neuesJahr('mensch', tempo, inhalte), inhalte);
      const da = new Set<string>();
      while (z.phase !== 'ende' || z.jahr.zwischenbild) {
        if (z.phase === 'planen') {
          for (const n of handypost(z, inhalte, false)) if (n.von === 'Deine Bank') da.add(n.ab!);
          z = tueJahr(z, { a: 'beginne', termine: [], privat: null, presse: false }, inhalte);
        }
        z = tueJahr(z, z.jahr.zwischenbild ? { a: 'weiter' } : { a: 'schlafen', handyAus: true }, inhalte);
      }
      const monate = new Set([...z.jahr.geld.post.filter((p) => p.art === 'gehalt').map((p) => p.tag)]);
      // Wo ein Sprung zwei Monatserste enthält, zählt der letzte. Der Juli liegt sechs Tage vor dem Spieltag, ohne Sprung
      expect(da.has('2011-07-01'), tempo).toBe(true);
      expect(da.size, tempo).toBeGreaterThan(5);
      expect(da.size).toBeLessThanOrEqual(monate.size);
    }
  });
});
