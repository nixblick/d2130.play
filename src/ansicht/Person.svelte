<script lang="ts">
  import type { Laune, Wer } from './leute';
  /** Eine deiner Personen, selbst gezeichnet. Sie atmet, blinzelt, winkt, wenn sie etwas will, und schläft nachts */
  let { wer, laune = 'gut', winkt = false, schlaeft = false }: { wer: Wer; laune?: Laune; winkt?: boolean; schlaeft?: boolean } = $props();
  const AUS = {
    mama: { haut: '#e9bf95', haar: '#7a4a2c', kleid: '#c1443c', dunkel: '#9c332d' },
    oma: { haut: '#f0cfae', haar: '#e2e0da', kleid: '#7d6bab', dunkel: '#62528b' },
    schatz: { haut: '#d6a075', haar: '#2f2521', kleid: '#2b7f86', dunkel: '#1f6268' },
    kind: { haut: '#efc49b', haar: '#c98a3c', kleid: '#f2bd2c', dunkel: '#d29c12' },
    freunde: { haut: '#8d5b3b', haar: '#1f1917', kleid: '#3b7d4b', dunkel: '#2c6239' },
  } as const;
  const a = $derived(AUS[wer]);
  // Jede atmet und blinzelt im eigenen Takt
  const takt = $derived({ mama: 0, oma: 1.3, schatz: 2.1, kind: 0.6, freunde: 2.9 }[wer]);
  const mund = $derived(schlaeft ? 'M69 100Q75 104 81 100' : laune === 'froh' ? 'M57 94Q75 116 93 94Q75 101 57 94Z' : laune === 'gut' ? 'M60 97Q75 108 90 97' : 'M61 104Q75 95 89 104');
</script>

{#snippet kopf(haut: string)}
  <circle cx="75" cy="76" r="42" fill={haut} />
  <circle cx="50" cy="90" r="7" fill="#e0684a" opacity="0.28" /><circle cx="100" cy="90" r="7" fill="#e0684a" opacity="0.28" />
  {#if schlaeft}<path d="M53 79Q60 85 67 79M83 79Q90 85 97 79" stroke="#18222d" stroke-width="4" fill="none" stroke-linecap="round" />
  {:else}<g class="augen"><circle cx="60" cy="77" r="4.8" fill="#18222d" /><circle cx="90" cy="77" r="4.8" fill="#18222d" /><circle cx="61.6" cy="75.4" r="1.5" fill="#fff" /><circle cx="91.6" cy="75.4" r="1.5" fill="#fff" /></g>{/if}
  <path d={mund} stroke="#18222d" stroke-width="3.6" fill={laune === 'froh' && !schlaeft ? '#8c2a22' : 'none'} stroke-linecap="round" stroke-linejoin="round" />
{/snippet}

<svg viewBox="0 0 150 250" aria-hidden="true" style:--takt="-{takt}s" class={{ winkt: winkt && !schlaeft, schlaeft }}>
  <ellipse cx="75" cy="238" rx="56" ry="9" fill="#0003" />
  <g class={['ganz', { klein: wer === 'kind' }]}>
    {#if wer === 'freunde'}
      <!-- Der zweite Freund schaut über die Schulter -->
      <g transform="translate(50 -6) scale(0.86)"><path d="M34 280Q30 132 75 124Q120 132 116 280Z" fill="#c8662b" />{@render kopf('#efc8a0')}<path d="M34 70Q34 30 76 30Q118 30 117 70Q104 48 84 52Q58 58 34 70Z" fill="#b5522a" /></g>
    {/if}
    <!-- Haare hinten -->
    {#if wer === 'mama'}<path d="M29 82Q24 28 75 28Q126 28 121 82Q124 122 106 124L44 124Q26 122 29 82Z" fill={a.haar} />
    {:else if wer === 'oma'}<circle cx="75" cy="25" r="17" fill={a.haar} />
    {:else if wer === 'kind'}<g class="zopf"><path d="M34 70Q6 66 10 100Q22 110 36 88Z" fill={a.haar} /></g><g class="zopf rechts"><path d="M116 70Q144 66 140 100Q128 110 114 88Z" fill={a.haar} /></g>{/if}
    <g class="arm"><path d="M108 140Q136 128 138 92" stroke={a.dunkel} stroke-width="17" fill="none" stroke-linecap="round" /><circle cx="138" cy="86" r="10" fill={a.haut} /></g>
    <g class="leib">
      <path d="M32 238Q26 132 75 122Q124 132 118 238Z" fill={a.kleid} />
      {#if wer === 'mama'}<path d="M75 124L64 238H86Z" fill="#f6ead6" /><g fill="#fff"><circle cx="58" cy="168" r="3" /><circle cx="58" cy="192" r="3" /><circle cx="58" cy="216" r="3" /></g>
      {:else if wer === 'oma'}<path d="M30 176Q38 124 75 121Q112 124 120 176Q98 156 75 188Q52 156 30 176Z" fill="#d9c4e6" /><g fill="#fff"><circle cx="62" cy="131" r="3.4" /><circle cx="70" cy="135" r="3.4" /><circle cx="79" cy="135" r="3.4" /><circle cx="88" cy="131" r="3.4" /></g>
      {:else if wer === 'schatz'}<path d="M54 127Q75 146 96 127L92 121H58Z" fill="#f3efe4" /><path d="M31 190H119M31 206H119" stroke={a.dunkel} stroke-width="6" />
      {:else if wer === 'kind'}<path d="M75 124V238" stroke={a.dunkel} stroke-width="4" /><g fill="#fff"><circle cx="75" cy="160" r="5" /><circle cx="75" cy="186" r="5" /><circle cx="75" cy="212" r="5" /></g>
      {:else}<path d="M42 128Q75 152 108 128L110 142Q75 168 40 142Z" fill="#fff" /><path d="M50 133L48 147M66 141L65 156M84 141L85 156M100 133L102 147" stroke="#c1443c" stroke-width="7" /><path d="M88 146L98 202L82 205L78 150Z" fill="#c1443c" />{/if}
    </g>
    <g class="kopf">
      {@render kopf(a.haut)}
      {#if wer === 'mama'}<path d="M31 80Q30 32 76 32Q120 32 119 80Q112 58 92 50Q60 66 31 80Z" fill={a.haar} /><circle cx="34" cy="96" r="4" fill="#f2c94c" /><circle cx="116" cy="96" r="4" fill="#f2c94c" />
      {:else if wer === 'oma'}<path d="M33 74Q34 34 75 34Q116 34 117 74Q100 50 75 50Q50 50 33 74Z" fill={a.haar} /><g fill="none" stroke="#5a4a7c" stroke-width="3"><circle cx="60" cy="78" r="12" /><circle cx="90" cy="78" r="12" /><path d="M72 77Q75 74 78 77" /></g>
      {:else if wer === 'schatz'}<g fill={a.haar}><circle cx="42" cy="54" r="14" /><circle cx="56" cy="40" r="15" /><circle cx="76" cy="35" r="16" /><circle cx="96" cy="41" r="15" /><circle cx="109" cy="55" r="13" /></g>
      {:else if wer === 'kind'}<path d="M33 70Q36 33 75 33Q114 33 117 70Q96 52 75 54Q54 52 33 70Z" fill={a.haar} /><circle cx="33" cy="72" r="6" fill="#c1443c" /><circle cx="117" cy="72" r="6" fill="#c1443c" />
      {:else}<path d="M32 66Q30 28 75 28Q120 28 118 66Z" fill="#2b6ea6" /><path d="M28 62Q75 48 122 62L121 72Q75 58 29 72Z" fill="#1f5480" /><circle cx="75" cy="25" r="8" fill="#fff" />{/if}
    </g>
  </g>
</svg>

<style>
  svg { height: 100%; display: block; margin: 0 auto; overflow: visible; }
  g { transform-box: fill-box; }
  .klein { transform-box: view-box; transform-origin: 75px 238px; transform: scale(0.78); }
  .leib { transform-origin: 50% 100%; animation: atmen 3.6s ease-in-out var(--takt) infinite; }
  .kopf { transform-origin: 50% 90%; animation: nicken 3.6s ease-in-out var(--takt) infinite; }
  .augen { transform-origin: 50% 50%; animation: blinzeln 5.2s linear var(--takt) infinite; }
  .arm { transform-origin: 8% 96%; transform: rotate(118deg); }
  .winkt .arm { animation: winken 1.1s ease-in-out infinite; transform: none; }
  .winkt .zopf { transform-origin: 100% 10%; animation: wippen 0.55s ease-in-out infinite alternate; }
  .winkt .zopf.rechts { transform-origin: 0 10%; animation-direction: alternate-reverse; }
  .schlaeft .kopf { rotate: 7deg; }
  @keyframes atmen { 50% { transform: scale(1.015, 1.022); } }
  @keyframes nicken { 50% { transform: translateY(-2.4px); } }
  @keyframes blinzeln { 0%, 95%, 100% { transform: none; } 97.5% { transform: scaleY(0.08); } }
  @keyframes winken { 0%, 100% { transform: rotate(-10deg); } 50% { transform: rotate(16deg); } }
  @keyframes wippen { to { transform: rotate(9deg); } }
  :global(.ruhig) g { animation: none !important; }
</style>
