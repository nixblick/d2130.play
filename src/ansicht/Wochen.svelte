<script lang="ts">
  import { lager } from './lager.svelte';
  import { datum } from './namen';
  import { tagePlus } from './zeit.svelte';
  import { inhalteJahr } from '../inhalte';
  import { istStill } from '../regeln/spiel';
  /** Über der Karte, während Wochen vergehen: Jeder Strich ist ein Tag, montags ein langer. Was geschah, steht an seinem Datum */
  let { von, bis, ganz = false }: { von: string; bis: string; ganz?: boolean } = $props();
  const reg = inhalteJahr.jahr!;
  const jetzt = $derived(ganz ? bis : lager.zeit.tag);
  const tage = $derived(Array.from({ length: Math.round((Date.parse(bis) - Date.parse(von)) / 864e5) + 1 }, (_, i) => tagePlus(von, i)));
  const wo = (t: string) => (tage.indexOf(t) / (tage.length - 1)) * 100;
  const wochen = $derived(Math.max(1, Math.round((tage.length - 1) / 7)));
  const vorbei = $derived(Math.min(wochen, Math.floor(tage.indexOf(jetzt) / 7)));
  const was = $derived([
    ...reg.spieljahr.tage.filter((t) => t.tag > von && t.tag < bis && !t.was.startsWith('Testmonat')).map((t) => ({ tag: t.tag, was: t.was })),
    ...reg.haushalt.stationen.filter((s) => s.tag > von && s.tag < bis && !reg.spieljahr.tage.some((t) => t.tag === s.tag)).map((s) => ({ tag: s.tag, was: s.name })),
    ...(von < '2011-03-28' && bis > '2011-03-28' ? [{ tag: '2011-03-27', was: 'Baden-Württemberg wählt' }] : []),
  ].filter((x) => !istStill(x.tag)).sort((a, b) => a.tag.localeCompare(b.tag)).slice(-5));
</script>

<div class={['w', { ganz, wochen: !ganz }]}>
  {#if !ganz}<div class="datum"><b>{datum(jetzt).tag}</b><span>{vorbei < 1 ? 'Die Tage ziehen vorbei' : vorbei === 1 ? 'Eine Woche vergeht' : `${vorbei} Wochen vergehen`}</span></div>{/if}
  <div class="band" aria-hidden="true">
    {#each tage as t, i (t)}<i class={{ mo: datum(t).wochentag === 'Montag', da: t <= jetzt }} style:left="{(i / (tage.length - 1)) * 100}%"></i>{#if t.endsWith('-01') && i > 2 && i < tage.length - 3}<em style:left="{(i / (tage.length - 1)) * 100}%">{datum(t).tag.slice(3)}</em>{/if}{/each}
    <u style:left="{wo(jetzt)}%"></u>
  </div>
  <ul>{#each was as w (w.tag + w.was)}<li class={{ da: w.tag <= jetzt }}><time>{datum(w.tag).kurz}</time><span>{lager.anders ? 'In echt: ' : ''}{lager.text(w.was)}</span></li>{/each}</ul>
</div>

<style>
  .w { position: fixed; left: 1rem; right: 23.6rem; bottom: 1rem; min-height: 11.5rem; display: grid; grid-template-columns: 19rem 1fr; gap: 0 1.6rem; align-items: start; color: #fff; z-index: 24; pointer-events: none; background: #12233a; border-radius: 5px; box-shadow: 0 6px 22px #0b1a2a88; padding: 0.9rem 1.6rem 1rem; }
  .w.ganz { position: static; display: block; min-height: 0; box-shadow: none; color: var(--tinte); background: none; padding: 0; }
  .datum { grid-row: 1 / 3; align-self: center; }
  .datum b { display: block; font-size: 3.6rem; line-height: 1; font-variant-numeric: tabular-nums; }
  .datum span { font-size: 1.2rem; font-weight: 600; }
  .band { position: relative; height: 3.1rem; margin: 0 0.6rem 0.2rem; }
  .band i { position: absolute; bottom: 1.2rem; width: 2px; height: 0.7rem; margin-left: -1px; background: #ffffff59; }
  .band .mo { height: 1.4rem; }
  .band .da { background: #ffd458; }
  .band em { position: absolute; bottom: -0.2rem; transform: translateX(-50%); font-style: normal; font-size: 0.85rem; font-weight: 600; }
  .band u { position: absolute; bottom: 1rem; width: 0.9rem; height: 0.9rem; margin-left: -0.45rem; border-radius: 50%; background: radial-gradient(#fff, #ffd458 60%); box-shadow: 0 0 0.8rem #ffd458; }
  .ganz .band i { background: #a89870; }
  .ganz .band .da { background: var(--tinte); }
  .ganz .band u { display: none; }
  ul { list-style: none; padding: 0; margin: 0.2rem 0 0; display: grid; gap: 0.15rem; }
  li { display: grid; grid-template-columns: 3.4rem 1fr; gap: 0.5rem; opacity: 0; transition: opacity 0.4s; font-size: 1.05rem; line-height: 1.28; }
  li.da { opacity: 1; }
  time { font-weight: 700; }
</style>
