<script lang="ts">
  import { lager } from './lager.svelte';
  import { FARBE_NAME } from './namen';
  import { hinweis } from './hinweis';
  import { terminGrund } from '../regeln/spiel';
  import { papier } from './ton';
  import type { Thema } from '../regeln/typen';
  let { ort, themen, feld = $bindable(), zu }: { ort: string; themen: Thema[]; feld?: HTMLElement | undefined; zu: () => void } = $props();
  function lege(id: string) {
    const grund = lager.planeUm(id);
    if (grund) lager.sage(grund);
    else papier();
  }
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && zu()} onpointerdown={(e) => !(e.target as Element).closest?.('.nadelkarte, .nadel, .plan, .zettel') && zu()} />
<section class="nadelkarte blatt" aria-label="Fragen in {ort}" bind:this={feld}>
  <div class="kopf"><b>{ort}</b><button onclick={zu}>Schließen</button></div>
  {#each themen as t (t.id)}
    {const drin = $derived(lager.plan.includes(t.id))}
    <div class="t" style:--c="var(--{t.farbe})">
      <b>{lager.text(t.titel)}</b>
      <small>{FARBE_NAME[t.farbe]}, {t.std} Std, <span class={{ eilig: t.frist }}>{hinweis(t)}</span></small>
      <button class={['knopf', { hell: drin }]} disabled={!drin && !!terminGrund(t, lager.presse)} onclick={() => lege(t.id)}>{drin ? 'Herausnehmen' : 'In den Plan'}</button>
    </div>
  {/each}
</section>

<style>
  .nadelkarte { position: fixed; left: 0; top: 0; width: 21rem; max-height: min(24rem, 52vh); overflow: auto; scrollbar-width: thin; padding: 0.7rem 0.9rem; z-index: 6; box-shadow: 0 6px 20px #0008; }
  .kopf { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 0.3rem; }
  .kopf b { font-size: 1.2rem; }
  .kopf button { text-decoration: underline; font-size: 0.88rem; }
  .t { display: grid; grid-template-columns: 1fr auto; gap: 0 0.7rem; align-items: center; border-left: 0.45rem solid var(--c); padding: 0.35rem 0 0.35rem 0.6rem; margin-top: 0.4rem; }
  .t b { line-height: 1.2; }
  .t small { grid-column: 1; color: var(--leise); }
  .t .knopf { grid-column: 2; grid-row: 1 / 3; padding: 0.35rem 0.6rem; font-size: 0.88rem; }
  .eilig { color: var(--rot); font-weight: 600; }
</style>
