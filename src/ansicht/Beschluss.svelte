<script lang="ts">
  import type { Snippet } from 'svelte';
  /** Die Leiste unter Reglern und Vorlagen: was es bewirkt, was es kostet, ein Knopf */
  let { titel, akku = 0, grund = null, knopf = 'Beschließen', los, leeren, children }: { titel: string; akku?: number; grund?: string | null; knopf?: string; los: () => void; leeren: () => void; children?: Snippet } = $props();
</script>

<div class="beschluss" role="group" aria-label={titel}>
  <div class="was"><b class="t">{titel}</b>{@render children?.()}{#if grund}<p class="nein">{grund}.</p>{/if}</div>
  <div class="tun">
    <button class="knopf los" disabled={!!grund} onclick={los}>{knopf}{#if akku}<small>kostet {akku} Akku</small>{/if}</button>
    <button class="leer" onclick={leeren}>Doch nicht</button>
  </div>
</div>

<style>
  .beschluss { position: sticky; bottom: -1.2rem; z-index: 2; display: grid; grid-template-columns: 1fr auto; gap: 1.2rem; align-items: center; margin: 0.9rem calc(-1.3rem * var(--bis-rechts, 1)) -1.2rem -1.3rem; padding: 0.8rem 1.3rem 0.9rem; background: #fff3c4; border-top: 3px solid var(--tinte); box-shadow: 0 -6px 16px #0002; }
  .was { min-width: 0; max-height: 11rem; overflow: auto; scrollbar-width: thin; }
  .t { display: block; font-size: 1.1rem; margin-bottom: 0.2rem; }
  .nein { margin-top: 0.3rem; color: var(--rot); font-weight: 600; line-height: 1.3; }
  .tun { display: grid; gap: 0.35rem; justify-items: center; }
  .los { background: var(--rot); font-size: 1.15rem; text-align: center; }
  .los:hover:not(:disabled) { background: #a52f1a; }
  .los small { display: block; font-size: 0.82rem; font-weight: 500; }
  .leer { text-decoration: underline; font-weight: 600; font-size: 0.95rem; }
</style>
