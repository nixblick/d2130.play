<script lang="ts">
  import type { Farbe } from '../regeln/typen';
  let { art }: { art: Farbe } = $props();
  /** Jede Farbe hat zusätzlich ein Zeichen: Blitz, Rad, zwei Menschen, Münze, Wahlkreuz */
  const PFAD: Record<Farbe, string> = {
    energie: 'M11 2L4 11H9L7 18L16 8H11Z',
    verkehr: 'M10 3A7 7 0 1 0 10 17A7 7 0 1 0 10 3M10 8A2 2 0 1 0 10 12A2 2 0 1 0 10 8M10 3V8M4 13.5L8.3 11M16 13.5L11.7 11',
    soziales: 'M7 4A2.5 2.5 0 1 0 7 9A2.5 2.5 0 1 0 7 4M14 5.5A2 2 0 1 0 14 9.5A2 2 0 1 0 14 5.5M2 17C2 12 12 12 12 17M13 12.5C16.5 12.3 18 14 18 17',
    geld: 'M10 3A7 7 0 1 0 10 17A7 7 0 1 0 10 3M13 7.5C10 5.5 7.5 7.5 7.5 10S10 14.5 13 12.5M6 9H11M6 11H11',
    wahl: 'M3.5 3.5H16.5V16.5H3.5ZM6.5 6.5L13.5 13.5M13.5 6.5L6.5 13.5',
  };
</script>

<svg viewBox="0 0 20 20" aria-hidden="true"><path d={PFAD[art]} fill={art === 'energie' ? 'currentColor' : 'none'} /></svg>

<style>
  svg { width: 1.15rem; height: 1.15rem; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; display: block; }
</style>
