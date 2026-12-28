<script lang="ts">
  let { name, farbe }: { name: string; farbe: string } = $props();
  const zahl = $derived([...name].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, 7));
  const HAUT = ['#e3b98a', '#c98f60', '#f0cfa8', '#8d5b3b', '#d9a878'];
  const HAAR = ['#5b4630', '#2b2320', '#b98a4a', '#8f8f8c', '#7a2f1c', '#d8d2c6'];
  const haut = $derived(HAUT[zahl % 5]);
  const haar = $derived(HAAR[(zahl >> 3) % 6]);
  const art = $derived((zahl >> 2) % 4);
  const mund = $derived(['M58 97Q76 108 94 94', 'M60 100L92 98', 'M58 101Q76 93 94 101'][(zahl >> 4) % 3]);
</script>

<svg viewBox="0 0 150 250" aria-hidden="true">
  <ellipse cx="75" cy="236" rx="62" ry="11" fill="#0004" />
  {#if art === 1}<path d="M30 84Q24 150 40 150L110 150Q126 150 120 84Z" fill={haar} />{/if}
  <path d="M30 234Q26 130 75 122Q124 130 120 234Z" fill={farbe} />
  <path d="M75 124Q113 130 117 234L120 234Q124 130 75 122Z" fill="#0003" />
  {#if art === 0}<path d="M66 128L75 200L84 128Z" fill="#0006" />{/if}
  <circle cx="75" cy="78" r="44" fill={haut} />
  <circle cx="60" cy="78" r="4.5" fill="#18222d" /><circle cx="90" cy="78" r="4.5" fill="#18222d" />
  <path d={mund} stroke="#18222d" stroke-width="4" fill="none" stroke-linecap="round" />
  {#if art === 0}<path d="M34 62Q40 26 78 30Q116 32 117 64Q92 46 34 62Z" fill={haar} />
  {:else if art === 1}<path d="M31 84Q28 30 76 32Q122 30 119 84Q112 52 76 52Q42 50 31 84Z" fill={haar} />
  {:else if art === 2}<circle cx="75" cy="30" r="15" fill={haar} /><path d="M33 68Q36 34 75 34Q114 34 117 68Q96 48 33 68Z" fill={haar} />
  {:else}<path d="M31 80Q30 58 40 52L38 84ZM119 80Q120 58 110 52L112 84Z" fill={haar} /><g fill="none" stroke="#18222d" stroke-width="3"><circle cx="60" cy="78" r="11" /><circle cx="90" cy="78" r="11" /><path d="M71 78H79" /></g>{/if}
</svg>

<style>
  svg { height: 100%; display: block; margin: 0 auto; }
</style>
