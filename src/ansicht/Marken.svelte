<script lang="ts">
  import { onMount } from 'svelte';
  import { lager } from './lager.svelte';
  import { ort, punkt, STADT_LAND, STAEDTE } from '../tisch/orte';
  import { LEVEL_NAME, PARTEI_FARBE } from './namen';
  import { landWert, WERTE } from '../inhalte/laender';
  import Zeichen from './Zeichen.svelte';
  import Nadel from './Nadel.svelte';
  import type { Folge, LevelId, Thema } from '../regeln/typen';
  let ebene: HTMLDivElement;
  const t = $derived(lager.tisch!);
  const z = $derived(lager.z!);
  const abend = $derived(z.phase === 'abend' && !lager.zeigeEcht);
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
      const an = (dx: number, dy: number): [number, number] => [Math.max(120, Math.min(790, x + dx)), Math.max(150, Math.min(1080, y + dy))];
      if (f.gut.length) l.push({ von: f.ort, nach: an(-130 - i * 20, 60 - i * 110), gut: true, level: f.gut, titel: f.titel });
      if (f.schlecht.length) l.push({ von: f.ort, nach: an(120 + i * 20, 70 - i * 100), gut: false, level: f.schlecht, titel: f.titel });
    });
    return l.slice(0, 5);
  });
  $effect(() => {
    t.spanneFaeden(abend ? karten.map(({ von, nach, gut }) => ({ von, nach, gut })) : []);
    if (abend && karten.length) t.fliege('tisch');
  });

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
  function lege() {
    if (!ebene) return;
    legeNadel();
    const voll: [number, number, number, number][] = [];
    // Erst alle Maße lesen, dann schreiben, sonst rechnet der Browser je Schild neu
    const masse = [...(ebene.children as HTMLCollectionOf<HTMLElement>)].map((e) => [e, e.offsetWidth, e.offsetHeight] as const);
    for (const [e, b, h] of masse) {
      const p = t.aufBild(Number(e.dataset.x), Number(e.dataset.y), Number(e.dataset.h));
      const stadt = e.dataset.art === 'stadt';
      const x = p ? p.x - (stadt ? (e.classList.contains('links') ? b : 0) : b / 2) : 0, y = p ? p.y - (e.dataset.art === 'punkt' || e.dataset.art === 'land' ? h / 2 : h + 14) : 0;
      const kollidiert = stadt && voll.some(([a, c, d, f]) => x < a + d && x + b > a && y < c + f && y + h > c);
      const gut = p && x > -50 && y > 4 && x < innerWidth && y < innerHeight && !kollidiert && !(stadt && t.abstand > 1500 && e.dataset.gross !== '1');
      e.style.visibility = gut ? 'visible' : 'hidden';
      if (!gut) continue;
      if (e.dataset.art !== 'punkt' && e.dataset.art !== 'land') voll.push([x, y, b, h]);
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
<div class="ebene" bind:this={ebene}>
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
        <small>{l.n}</small>{#if wert}<b>{wert.zeige(landWert(l.n, wert.id))}</b>{:else}<span>{#each lager.regierung(l.n) as p (p)}<i style:background={PARTEI_FARBE[p]} title={lager.partei(p)}></i>{/each}</span>{/if}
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
    {const [x, y] = $derived(punkt(a, b))}
    {const g = $derived(haupt(n))}
    {#if g}
      <button class={['stadt haupt', { an: g.id === lager.gebiet, links: LINKS.includes(n) }]} data-art="stadt" data-gross="1" data-x={x} data-y={y} data-h="0" title="Fragen: {g.name}" onclick={() => lager.springe(g.id)}>{@render tuch(n)}{n}<b>{g.zahl}</b></button>
    {:else}<div class={['stadt', { links: LINKS.includes(n) }]} data-art="stadt" data-gross={GROSS.includes(n) ? '1' : '0'} data-x={x} data-y={y} data-h="0">{@render tuch(n)}{n}</div>{/if}
  {/each}
</div>
{#if amOrt}<Nadel ort={amOrt[0]} themen={amOrt[1]} bind:feld={nadel} zu={() => (offen = null)} />{/if}

<style>
  .ebene { position: fixed; inset: 0; pointer-events: none; overflow: hidden; }
  .ebene > * { position: absolute; left: 0; top: 0; visibility: hidden; }
  .stadt { background: #fff; font-weight: 600; font-size: 0.92rem; padding: 0.05rem 0.45rem 0.12rem; box-shadow: 0 2px 5px #0006; }
  .stadt::before { content: ''; position: absolute; left: 0; top: 0; width: 2px; height: calc(100% + 14px); background: #e9edf0; box-shadow: 1px 1px 2px #0008; }
  .tuch { display: inline-flex; flex-direction: column; vertical-align: top; width: 1.7rem; height: 1.62rem; margin: -0.05rem 0.45rem -0.12rem -0.45rem; clip-path: polygon(0 0, 100% 0, 78% 50%, 100% 100%, 0 100%); }
  .tuch i { flex: 1; }
  .stadt.links { display: flex; flex-direction: row-reverse; }
  .stadt.links::before { left: auto; right: 0; }
  .stadt.links b { margin: 0 0.4rem 0 0; align-self: center; }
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
  .punkt { width: 1.5rem; height: 1.5rem; color: #fff; display: grid; place-items: center; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 2px 5px #0008; }
  .nadel { pointer-events: auto; width: 1.9rem; height: 1.9rem; font-weight: 700; z-index: 3; }
  .nadel:hover, .nadel.an { outline: 3px solid #f7e36a; }
  .punkt.drin { width: 2rem; height: 2rem; outline: 3px solid var(--rot); }
  .folge { background: var(--papier); padding: 0.4rem 0.75rem; border-bottom: 5px solid #e0452b; box-shadow: 1px 3px 6px #0006; max-width: 15rem; z-index: 2; }
  .folge.gut { border-color: #2fa75f; }
  .folge b { display: block; line-height: 1.2; }
  .folge small { font-size: 0.85rem; color: var(--leise); }
</style>
