<script lang="ts">
  import type { LevelId, Verschiebung } from '../regeln/typen';
  import { lager } from './lager.svelte';
  import { LEVEL_NAME, PARTEI_FARBE } from './namen';
  let { gut, schlecht, mehr }: { gut: LevelId[]; schlecht: LevelId[]; mehr?: Verschiebung | undefined } = $props();
  const LAND = { bw: 'Baden-Württemberg', st: 'Sachsen-Anhalt' };
  const DU = { akku: 'dein Akku', nah: 'Familie und Freunde', beliebt: 'Beliebtheit', presse: 'Draht zur Presse', rueckhalt: 'Rückhalt der Koalition' };
  const du = $derived(mehr ? (Object.keys(DU) as (keyof typeof DU)[]).filter((k) => mehr.du[k]) : []);
  const gibt = $derived(gut.length + schlecht.length + (mehr ? mehr.parteien.length + Math.abs(mehr.atom) + Math.abs(mehr.koalition) + Math.abs(mehr.ton) + du.length : 0));
</script>

{#snippet pfeil(auf: boolean)}<i aria-hidden="true">{auf ? '▲' : '▼'}</i><span class="v">{auf ? 'steigt' : 'sinkt'}</span>{/snippet}

{#if gibt}
  <span class="w">
    {#each gut as k (k)}<span class="g">{@render pfeil(true)}{LEVEL_NAME[k]}</span>{/each}
    {#each schlecht as k (k)}<span class="s">{@render pfeil(false)}{LEVEL_NAME[k]}</span>{/each}
    {#if mehr}
      {#each du as k (k)}<span class={mehr.du[k] > 0 ? 'g' : 's'}>{@render pfeil(mehr.du[k] > 0)}{DU[k]}</span>{/each}
      {#if mehr.ton}<span class={mehr.ton > 0 ? 's' : 'g'}>{mehr.ton > 0 ? 'Ton wird rauer' : 'Ton wird ruhiger'}</span>{/if}
      {#if mehr.atom}<span>{@render pfeil(mehr.atom > 0)}Atomausstieg</span>{/if}
      {#if mehr.koalition}<span>{@render pfeil(mehr.koalition > 0)}Regierungswechsel in Magdeburg</span>{/if}
      {#each ['bw', 'st'] as const as g (g)}
        {const liste = $derived(mehr.parteien.filter((p) => p.gebiet === g))}
        {#if liste.length}<span class="land">Wahl {LAND[g]}:{#each liste as p (p.partei)}<span>{@render pfeil(p.auf)}<u style:background={PARTEI_FARBE[p.partei]}></u>{lager.partei(p.partei)}</span>{/each}</span>{/if}
      {/each}
    {/if}
  </span>
{/if}

<style>
  .w { display: flex; flex-wrap: wrap; gap: 0.2rem 0.8rem; font-size: 0.92rem; font-weight: 600; color: var(--tinte); }
  .w span { display: inline-flex; align-items: center; gap: 0.25rem; }
  .w .land { flex-wrap: wrap; gap: 0.1rem 0.6rem; font-weight: 500; }
  i { font-style: normal; font-size: 0.75rem; }
  u { width: 0.65rem; height: 0.65rem; }
  .w .g { color: #1f6b3e; }
  .w .s { color: #b02d17; }
  .w .v { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
