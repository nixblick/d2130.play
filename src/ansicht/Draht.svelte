<script lang="ts">
  import { lager } from './lager.svelte';
  import { NETZ } from '../regeln/netz';
  import type { PartnerId } from '../regeln/jahr-typen';
  /** Wie gut man sich kennt, als Punkte */
  let { p }: { p: PartnerId } = $props();
  const n = $derived(lager.jahr!.jahr.netz[p] ?? 0);
</script>

<span class="draht" role="img" aria-label="Draht: {n} von {NETZ.hoechstens}">{#each { length: NETZ.hoechstens }, i (i)}<i class={{ an: i < n }}></i>{/each}</span>

<style>
  .draht { display: inline-flex; gap: 0.25rem; }
  i { width: 0.75rem; height: 0.75rem; border-radius: 50%; box-shadow: inset 0 0 0 2px var(--leise); }
  .an { background: #d08a1d; box-shadow: inset 0 0 0 2px #8a5a10; }
</style>
