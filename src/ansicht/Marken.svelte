<script lang="ts">
  import { onMount } from 'svelte';
  import { lager } from './lager.svelte';
  import { STADT_LAND, STAEDTE } from '../tisch/orte';
  import { LEVEL_NAME, PARTEI_FARBE } from './namen';
  import { landWert, WERTE } from '../inhalte/laender';
  import { busAm, busText } from '../inhalte/bus';
  import Zeichen from './Zeichen.svelte';
  import Nadel from './Nadel.svelte';
  import type { Folge, LevelId, Thema } from '../regeln/typen';
  const inhalte = $derived(lager.inhalte);
  let ebene: HTMLDivElement;
  const t = $derived(lager.tisch!);
  const ort = (n: string) => t.ort(n);
  const z = $derived(lager.z!);
  const abend = $derived(z.phase === 'abend' && !lager.zeigeEcht);
  /** Wo gerade der Termin ist, für den Ring auf der Karte ohne Tisch */
  const termin = $derived(z.phase === 'termin' ? inhalte.themen.find((x) => x.id === z.plan[z.stelle]) : undefined);
  const nachts = $derived(t.neu && (lager.zeit.minute < 380 || lager.zeit.minute > 1120));
  const heute = $derived(z.folgen.filter((f) => f.tag === z.tag));

  interface Karte { von: string; nach: [number, number]; gut: boolean; level: LevelId[]; titel: string }
  /** Je Folge höchstens ein grüner und ein roter Faden, zusammen höchstens fünf */
  const karten = $derived.by(() => {
    const l: Karte[] = [];
    // Baustein „tischblick“: gleich nach der Antwort nur deren Folge, dicht am Ort. Die Fäden gibt es weiter erst am Abend
    const f1 = lager.schaut ? z.folgen.at(-1) : null;
    if (f1) {
      const [x, y] = ort(f1.ort);
      if (f1.gut.length) l.push({ von: f1.ort, nach: [x - 45, y - 12], gut: true, level: f1.gut, titel: f1.titel });
      if (f1.schlecht.length) l.push({ von: f1.ort, nach: [x + 70, y - 12], gut: false, level: f1.schlecht, titel: f1.titel });
      return l;
    }
    heute.forEach((f: Folge, i) => {
      const [x, y] = ort(f.ort);
      const an = (dx: number, dy: number): [number, number] => [Math.max(t.rahmen[0], Math.min(t.rahmen[1], x + dx)), Math.max(t.rahmen[2], Math.min(t.rahmen[3], y + dy))];
      if (f.gut.length) l.push({ von: f.ort, nach: t.neu ? an(-150 - i * 22, 90 - i * 135) : an(-130 - i * 20, 60 - i * 110), gut: true, level: f.gut, titel: f.titel });
      if (f.schlecht.length) l.push({ von: f.ort, nach: t.neu ? an(130 + i * 10, 110 - i * 135) : an(120 + i * 20, 70 - i * 100), gut: false, level: f.schlecht, titel: f.titel });
    });
    return l.slice(0, 5);
  });
  $effect(() => {
    t.spanneFaeden(abend ? karten.map(({ von, nach, gut }) => ({ von, nach, gut })) : []);
    // Die Karte ohne Tisch fliegt am Abend immer zurück, das macht lager.svelte.ts
    if (abend && karten.length && !t.neu) t.fliege('tisch');
  });

  /** Baustein „adenauerbus“: Die Wirklichkeit von 2011 kennt ihn nicht */
  const bus = $derived(t.neu && lager.baustein('adenauerbus') && !lager.zeigeEcht ? busAm(lager.zeit.tag, inhalte) : null);
  let busAuf = $state(false);
  $effect(() => t.setzeBus?.(bus));

  const wert = $derived(WERTE.find((w) => w.id === lager.filter));

  /** Baustein „nadeln“: je Ort eine Nadel. Ein Klick zeigt, was dort wartet, gebucht wird erst auf der Karte daran */
  const orte = $derived.by(() => {
    const l = new Map<string, Thema[]>();
    for (const th of lager.themen) l.set(th.ort, [...(l.get(th.ort) ?? []), th]);
    return [...l];
  });
  let offen = $state<string | null>(null);
  let nadel = $state<HTMLElement>();
  const amOrt = $derived(z.phase === 'planen' && !lager.filter && lager.baustein('nadeln') ? orte.find(([o]) => o === offen) : undefined);

  // Verschwindet die Karte, weil der Tag beginnt oder das Gebiet wechselt, geht sie später nicht von selbst wieder auf
  $effect(() => {
    if (offen && !amOrt) offen = null;
  });

  function legeNadel() {
    if (!nadel || !offen) return;
    const p = t.aufBild(...ort(offen), 7), rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    if (!p) return;
    const b = nadel.offsetWidth, h = nadel.offsetHeight, kopf = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
    const unten = document.querySelector('.plan')?.getBoundingClientRect().top ?? innerHeight;
    // Rechts neben die Nadel, und wenn dort das Handy liegt, links
    const rechts = p.x + 1.4 * rem, grenze = innerWidth - 23.6 * rem;
    const x = Math.max(19.4 * rem, rechts + b <= grenze ? rechts : Math.min(grenze, p.x - 1.4 * rem) - b);
    const y = Math.max(kopf + 8, Math.min(unten - h - 8, p.y - h / 2));
    nadel.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
  }
  /** Namen der Nachbarn und Meere, nur auf der Karte ohne Tisch. Koordinaten in Kilometern */
  const NACHBARN: [string, number, number, boolean?][] = [['Frankreich', -400, 330], ['Belgien', -400, 45], ['Niederlande', -335, -120], ['Dänemark', -62, -472], ['Polen', 400, -120], ['Tschechien', 330, 175], ['Österreich', 270, 385], ['Schweiz', -170, 425], ['Nordsee', -235, -330, true], ['Ostsee', 292, -372, true], ['England', -720, -110]];
  /** Was über der Karte liegt. Ein Name darunter wäre nur halb zu lesen */
  let deckel: DOMRect[] = [], deckelZeit = -1e9;
  function lege() {
    if (!ebene) return;
    legeNadel();
    if (t.neu && performance.now() - deckelZeit > (lager.zeit.sofort ? 0 : 400)) {
      deckelZeit = performance.now();
      deckel = [...document.querySelectorAll('header > *, .level, .zettel, .plan, .wochen, .filter, .legende, section.land, .handy, .abend, .dialog')].map((e) => e.getBoundingClientRect());
    }
    const bo = t.busOrt, bp = bo ? t.aufBild(bo.x, bo.y) : null;
    const voll: [number, number, number, number][] = [], nadeln: [number, number, number, number][] = [];
    // Erst alle Maße lesen, dann schreiben, sonst rechnet der Browser je Schild neu
    const masse = [...(ebene.children as HTMLCollectionOf<HTMLElement>)].map((e) => [e, e.offsetWidth, e.offsetHeight] as const);
    for (const [e, b, h] of masse) {
      const fahrt = e.dataset.art === 'bus';
      const p = fahrt ? bp : t.aufBild(Number(e.dataset.x), Number(e.dataset.y), Number(e.dataset.h));
      const stadt = e.dataset.art === 'stadt';
      let y = 0;
      let x = p ? p.x - (stadt ? (e.classList.contains('links') ? b : 0) : b / 2) : 0;
      y = p ? p.y - (['punkt', 'land', 'nachbar'].includes(e.dataset.art!) ? h / 2 : h + 14) : 0;
      // Zettel an den Fäden weichen den Leisten und einander aus
      if (t.neu && p && e.dataset.art === 'karte') {
        for (const d of deckel) if (x < d.right + 8 && x + b > d.left - 8 && y < d.bottom + 8 && y + h > d.top - 8) {
          if (d.bottom < innerHeight / 3 && d.left > innerWidth * 0.3) y = d.bottom + 8;
          else if (d.left < innerWidth / 3) x = d.right + 8;
        }
        for (let i = 0; i < 12 && voll.some(([a, c, d, f]) => x < a + d + 6 && x + b + 6 > a && y < c + f + 6 && y + h + 6 > c); i++) y += y > innerHeight / 2 ? -h / 3 : h / 3;
      }
      // Steht ein Ortsschild vor dem Bus oder vor einer Nadel daneben, wird sein Mast länger und es rückt darüber
      if (stadt && t.neu) {
        let weg = p && bo && bp && x < bp.x + bo.b && x + b > bp.x - bo.b && y < bp.y + 6 && y + h > bp.y - 20 ? y + h - bp.y + 20 : 0;
        for (const [a, c, d, f] of p ? nadeln : []) if (x < a + d - 4 && x + b > a + 4 && y < c + f - 4 && y + h > c + 4) weg = Math.max(weg, y + h - c + 1);
        y -= weg;
        e.style.setProperty('--mast', `${14 + Math.round(weg)}px`);
      }
      // Das Schild am Bus nimmt den ersten freien Platz: darunter, rechts, links, darüber
      if (fahrt && p && bo) {
        const frei = ([a, c]: number[]) => ![...voll, ...nadeln].some(([d, f, g, i]) => a! < d + g + 3 && a! + b + 3 > d && c! < f + i + 3 && c! + h + 3 > f) && !deckel.some((d) => a! < d.right + 5 && a! + b > d.left - 5 && c! < d.bottom + 5 && c! + h > d.top - 5);
        const unten = p.y + bo.h + 5, oben = p.y - bo.h - 16 - h, quer = [p.x - b / 2, p.x - 24, p.x - b + 24];
        const wahl = [[quer[0]!, unten], [p.x + bo.b + 5, p.y - h / 2], [p.x - bo.b - 5 - b, p.y - h / 2], [quer[1]!, unten], [quer[2]!, unten], ...quer.map((q) => [q, oben]), ...quer.map((q) => [q, unten + 30])];
        // Sonst im Kreis immer weiter hinaus
        for (let r = 1; r < 9; r++) for (let w = 0; w < 16; w++) wahl.push([p.x - b / 2 + Math.cos(w * 0.3927) * (b / 2 + bo.b + r * 22), p.y - h / 2 + Math.sin(w * 0.3927) * (h / 2 + bo.h + r * 22)]);
        [x, y] = (wahl.find(frei) ?? wahl[0]!) as [number, number];
      }
      const kollidiert = stadt && voll.some(([a, c, d, f]) => x < a + d && x + b > a && y < c + f && y + h > c);
      const gut = p && x > -50 && y > 4 && x < innerWidth && y < innerHeight && !kollidiert && !(stadt && t.weit && e.dataset.gross !== '1') && !(t.neu && e.dataset.art !== 'karte' && e.dataset.art !== 'land' && deckel.some((d) => x < 2 || x + b > innerWidth - 2 || y + h > innerHeight - 2 || x < d.right + 4 && x + b > d.left - 4 && y < d.bottom + 4 && y + h > d.top - 4));
      e.style.visibility = gut ? 'visible' : 'hidden';
      if (!gut) continue;
      if (stadt || e.dataset.art === 'karte') voll.push([x, y, b, h]);
      if (e.dataset.art === 'punkt') nadeln.push([x, y, b, h]);
      e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
    }
  }
  onMount(() => {
    const tisch = t;
    tisch.beimBild = lege;
    tisch.beimKlick = (land) => {
      const ziel = land && ZIEL[land];
      // Im Termin bleibt der Blick am Ort
      if (!lager.zeigt('gebiete') || z.phase === 'termin' || z.phase === 'privat') return;
      if (ziel) lager.springe(ziel);
      else lager.land = land;
    };
    lege();
    return () => {
      tisch.beimBild = () => {};
      tisch.beimKlick = () => {};
    };
  });
  $effect(() => {
    void karten;
    void lager.themen;
    void abend;
    void lager.filter;
    void amOrt;
    void nadel;
    void lager.unterwegs;
    void z.phase;
    void lager.land;
    void bus;
    void busAuf;
    deckelZeit = -1e9;
    queueMicrotask(lege);
  });
  /** Länder mit eigenen Fragen. Ein Klick auf Land oder Hauptstadt öffnet sie */
  const ZIEL: Record<string, 'bund' | 'bw' | 'st'> = { Berlin: 'bund', 'Baden-Württemberg': 'bw', 'Sachsen-Anhalt': 'st' };
  const haupt = (n: string) => (z.phase === 'planen' && lager.zeigt('gebiete') ? lager.gebiete.find((g) => g.hauptstadt === n) : undefined);
  /** Diese Schilder hängen links am Mast, rechts läge die Nadel von Berlin darauf */
  const LINKS = ['Magdeburg'];
  const GROSS = ['Berlin', 'Hamburg', 'München', 'Köln', 'Frankfurt', 'Stuttgart', 'Leipzig', 'Magdeburg'];
</script>

{#snippet tuch(stadt: string)}
  {#if lager.baustein('farbfahnen')}
    {const wer = $derived(lager.fahne(STADT_LAND[stadt]!))}
    <span class="tuch" role="img" aria-label="Es regiert: {wer.map((p) => lager.partei(p)).join(' und ')}">{#each wer as p (p)}<i style:background={PARTEI_FARBE[p]}></i>{/each}</span>
  {/if}
{/snippet}
<div class={['ebene', { nachts }]} style:opacity={t.neu && lager.zeit.gross ? 1 - lager.zeit.gross : null} bind:this={ebene}>
  {#if t.neu}
    {#each NACHBARN as [n, x, y, meer] (n)}<span class={['nachbar', { meer }]} data-art="nachbar" data-x={x} data-y={y} data-h="0">{n}</span>{/each}
    {#if termin}{const [x, y] = $derived(ort(termin.ort))}<i class="hier" data-art="punkt" data-x={x} data-y={y} data-h="0"></i>{/if}
  {/if}
  {#if abend || lager.schaut}
    {#each karten as k, i (i)}
      <div class={['folge', { gut: k.gut }]} data-art="karte" data-x={k.nach[0]} data-y={k.nach[1]} data-h="4">
        <b>{k.level.map((l) => LEVEL_NAME[l]).join(', ')} {k.gut ? '▲' : '▼'}</b><small>{lager.text(k.titel)}</small>
      </div>
    {/each}
  {/if}
  {#if lager.filter}
    {#each t.laender as l (l.n)}
      <button class={['land', { an: lager.land === l.n }]} data-art="land" data-x={l.mitte[0]} data-y={l.mitte[1]} data-h="3" onclick={() => (lager.land = l.n)}>
        <small>{l.n}</small>{#if wert}<b>{wert.zeige(landWert(l.n, wert.id))}</b>{:else if t.neu}<em class="fahne" role="img" aria-label="Es regiert: {lager.regierung(l.n).map((p) => lager.partei(p)).join(' und ')}">{#each lager.regierung(l.n) as p (p)}<u style:background={PARTEI_FARBE[p]}></u>{/each}</em>{:else}<span>{#each lager.regierung(l.n) as p (p)}<i style:background={PARTEI_FARBE[p]} title={lager.partei(p)}></i>{/each}</span>{/if}
      </button>
    {/each}
  {/if}
  {#if z.phase === 'planen' && !lager.filter && lager.baustein('nadeln')}
    {#each orte as [o, l] (o)}
      {const [x, y] = $derived(ort(o))}
      {const drin = $derived(l.filter((th) => lager.plan.includes(th.id)).length)}
      <button class={['punkt nadel', { drin, an: offen === o }]} style:background={l.length === 1 ? `var(--${l[0]!.farbe})` : 'var(--tinte)'} data-art="punkt" data-x={x} data-y={y} data-h="7"
        aria-expanded={offen === o} aria-label="{o}: {l.length === 1 ? lager.text(l[0]!.titel) : `${l.length} Fragen`}" title={l.length === 1 ? lager.text(l[0]!.titel) : `${o}, ${l.length} Fragen`}
        onclick={() => (offen = offen === o ? null : o)}>{#if l.length === 1}<Zeichen art={l[0]!.farbe} />{:else}{l.length}{/if}</button>
    {/each}
  {:else if z.phase === 'planen' && !lager.filter}
    {#each lager.themen as th (th.id)}
      {const [x, y] = $derived(ort(th.ort))}
      <i class={['punkt', { drin: lager.plan.includes(th.id) }]} style:background="var(--{th.farbe})" data-art="punkt" data-x={x} data-y={y} data-h="7"><Zeichen art={th.farbe} /></i>
    {/each}
  {/if}
  {#each lager.filter ? [] : STAEDTE as [n, a, b] (n)}
    {const [x, y] = $derived(t.punkt(a, b))}
    {const g = $derived(haupt(n))}
    {#if g}
      <button class={['stadt haupt', { an: g.id === lager.gebiet, links: LINKS.includes(n) }]} data-art="stadt" data-gross="1" data-x={x} data-y={y} data-h="0" title="Fragen: {g.name}" onclick={() => lager.springe(g.id)}>{@render tuch(n)}{n}<b>{g.zahl}</b></button>
    {:else}<div class={['stadt', { links: LINKS.includes(n) }]} data-art="stadt" data-gross={GROSS.includes(n) ? '1' : '0'} data-x={x} data-y={y} data-h="0">{@render tuch(n)}{n}</div>{/if}
  {/each}
  {#if bus && !lager.filter}
    <button class={['bus', { auf: busAuf }]} data-art="bus" aria-expanded={busAuf} onclick={() => (busAuf = !busAuf)}><b>Adenauer SRP+</b>{#if busAuf}<span>{busText(bus)}</span><small>Spielannahme: In Wirklichkeit fährt er erst seit 2025.</small>{/if}</button>
  {/if}
</div>
{#if amOrt}<Nadel ort={amOrt[0]} themen={amOrt[1]} bind:feld={nadel} zu={() => (offen = null)} />{/if}

<style>
  .ebene { position: fixed; inset: 0; pointer-events: none; overflow: hidden; }
  .ebene > * { position: absolute; left: 0; top: 0; visibility: hidden; }
  .stadt { background: #fff; font-weight: 600; font-size: 0.92rem; padding: 0.05rem 0.45rem 0.12rem; box-shadow: 0 2px 5px #0006; }
  .stadt::before { content: ''; position: absolute; left: 0; top: 0; width: 2px; height: calc(100% + var(--mast, 14px)); background: #e9edf0; box-shadow: 1px 1px 2px #0008; }
  .tuch { display: inline-flex; flex-direction: column; vertical-align: top; width: 1.7rem; height: 1.62rem; margin: -0.05rem 0.45rem -0.12rem -0.45rem; clip-path: polygon(0 0, 100% 0, 78% 50%, 100% 100%, 0 100%); }
  .tuch i { flex: 1; }
  .stadt.links { display: flex; flex-direction: row-reverse; }
  .stadt.links::before { left: auto; right: 0; }
  .stadt.links b { margin: 0 0.4rem 0 0; align-self: center; }
  .bus { pointer-events: auto; z-index: 2; background: #17365f; color: #fff; text-align: left; padding: 0.1rem 0.5rem 0.18rem; font-size: 0.88rem; line-height: 1.25; border-radius: 2px; box-shadow: 0 2px 5px #0006; }
  .bus:hover, .bus.auf { outline: 2px solid #fff; }
  .bus.auf { z-index: 4; width: 14.5rem; padding: 0.4rem 0.65rem 0.5rem; }
  .bus span, .bus small { display: block; }
  .bus span { font-size: 1rem; margin: 0.1rem 0 0.2rem; }
  .bus small { font-size: 0.82rem; color: #d3deee; }
  .links .tuch { margin: -0.05rem -0.45rem -0.12rem 0.45rem; clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%, 22% 50%); }
  .haupt { pointer-events: auto; z-index: 2; }
  .haupt b { margin-left: 0.4rem; background: var(--rot); color: #fff; padding: 0 0.35rem; border-radius: 0.6rem; font-size: 0.85rem; }
  .haupt:hover, .haupt.an { background: #fff3b8; }
  .land { pointer-events: auto; background: #fffdf4; text-align: center; padding: 0.1rem 0.4rem 0.15rem; line-height: 1.1; border-radius: 2px; box-shadow: 0 1px 4px #0007; }
  .land:hover, .land.an { outline: 3px solid var(--tinte); z-index: 3; }
  .land small { display: block; font-size: 0.72rem; font-weight: 600; color: var(--leise); white-space: nowrap; }
  .land b { font-size: 0.98rem; white-space: nowrap; }
  .land span { display: flex; justify-content: center; gap: 0.2rem; padding: 0.15rem 0; }
  .land i { width: 0.8rem; height: 0.8rem; border-radius: 50%; }
  .nachbar { font-weight: 600; font-size: 1.1rem; letter-spacing: 0.04em; color: #4b5a55; opacity: 0.62; }
  .nachbar.meer { color: #fff; opacity: 0.9; font-style: italic; }
  .nachts .nachbar { color: #dfe6f5; opacity: 0.55; }
  .hier { width: 1.35rem; height: 1.35rem; border-radius: 50%; background: var(--rot); border: 0.24rem solid #fff; box-shadow: 0 2px 8px #0007; }
  .hier::after { content: ''; position: absolute; inset: -1.9rem; border-radius: 50%; border: 0.24rem solid #fff; animation: ring 1.8s ease-out infinite; }
  @keyframes ring { from { transform: scale(0.25); opacity: 1; } to { transform: scale(1.1); opacity: 0; } }
  .fahne { display: grid; width: 1.9rem; height: 1.25rem; margin: 0.1rem auto 0.05rem; box-shadow: 0 0 0 1px #0002; }
  .fahne u { display: block; }
  .punkt { width: 1.5rem; height: 1.5rem; color: #fff; display: grid; place-items: center; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 2px 5px #0008; }
  .nadel { pointer-events: auto; width: 1.9rem; height: 1.9rem; font-weight: 700; z-index: 3; }
  .nadel:hover, .nadel.an { outline: 3px solid #f7e36a; }
  .punkt.drin { width: 2rem; height: 2rem; outline: 3px solid var(--rot); }
  .folge { background: var(--papier); padding: 0.4rem 0.75rem; border-bottom: 5px solid #e0452b; box-shadow: 1px 3px 6px #0006; max-width: 15rem; z-index: 2; }
  .folge.gut { border-color: #2fa75f; }
  .folge b { display: block; line-height: 1.2; }
  .folge small { font-size: 0.85rem; color: var(--leise); }
</style>
