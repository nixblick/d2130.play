<script lang="ts">
  import { lager } from './lager.svelte';
  import { LAND_NAME } from './namen';
  import Figur from './Figur.svelte';
  import Person from './Person.svelte';
  /** Der Anfang für alle, die das Spiel nicht kennen: drei Karten, je ein Gedanke, dann geht es los */
  let { zurueck }: { zurueck: () => void } = $props();
  let karte = $state(0);
  let land = $state(false);
  let blatt = $state<HTMLElement>();
  $effect(() => {
    void karte;
    void land;
    blatt?.querySelector<HTMLElement>('.weiter, .wer button')?.focus();
  });
  // Der Name bestimmt, wie eine Figur aussieht. Diese drei lächeln
  const WER: ['mensch' | 'bund' | 'land', string, string, string, string][] = [
    ['mensch', 'Berlin', '#2b6ea6', 'Einen ganz normalen Menschen', 'Am leichtesten'],
    ['bund', 'Der Handwerker', '#1f3a5f', 'Die Regierung in Berlin', 'Ein ganzes Jahr'],
    ['land', 'Der Bäcker', '#2f7d4f', 'Die Regierung in einem Bundesland', 'Mit eigener Kasse'],
  ];
</script>

<div class="einstieg" bind:this={blatt}>
  {#if karte === 0}
    <div class="bild"><span><Figur name="Der Geflügelbauer" farbe="#2b6ea6" /></span><span><Figur name="Berlin" farbe="#2f7d4f" /></span><span><Figur name="Der Busfahrer" farbe="#b0402c" /></span></div>
    <h1>Alle wollen etwas von dir</h1>
    <p>Deutschland, 2011. Jeden Tag kommen Leute mit einer Frage. Du entscheidest.</p>
  {:else if karte === 1}
    <div class="bild"><span><Person wer="oma" laune="froh" winkt /></span><span><Person wer="schatz" laune="gut" /></span><span><Person wer="kind" laune="froh" /></span></div>
    <h1>Kriegst du es besser hin?</h1>
    <p>Was du sagst, verändert das Land. Am Ende steht dein Deutschland neben dem echten.</p>
  {:else if !land}
    <h1>Was willst du spielen?</h1>
    <div class="wer">
      {#each WER as [w, figur, farbe, name, dazu] (w)}
        <button onclick={() => (w === 'land' ? (land = true) : lager.neuEinfach(w))}><span class="fig"><Figur name={figur} {farbe} /></span><b>{name}</b><small>{dazu}</small></button>
      {/each}
    </div>
  {:else}
    <h1>Welches Land?</h1>
    <div class="wer zwei">{#each ['bw', 'st'] as const as l (l)}<button onclick={() => lager.neuEinfach(l)}><b>{LAND_NAME[l]}</b></button>{/each}</div>
  {/if}
  <div class="unten">
    <button class="zurueck" onclick={() => (land ? (land = false) : karte ? karte-- : zurueck())}>Zurück</button>
    <span class="punkte" aria-hidden="true">{#each [0, 1, 2] as n (n)}<i class={{ an: n === karte }}></i>{/each}</span>
    {#if karte < 2}<button class="knopf weiter" onclick={() => karte++}>Weiter</button>{:else}<span></span>{/if}
  </div>
</div>

<style>
  .bild { display: flex; justify-content: center; gap: 1.4rem; height: 12rem; margin-bottom: 1.2rem; }
  .bild span { height: 100%; }
  .bild span > :global(svg) { height: 100%; }
  h1 { font-size: 2.5rem; line-height: 1.08; }
  p { font-size: 1.45rem; line-height: 1.35; margin-top: 0.6rem; min-height: 4rem; }
  .wer { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.8rem; margin-top: 1.2rem; }
  .zwei { grid-template-columns: 1fr 1fr; }
  .wer button { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 0.4rem; background: #fff; border: 3px solid #cfc8b4; border-radius: 6px; padding: 1rem 0.8rem; }
  .wer button:hover { border-color: var(--rot); }
  .wer b { font-size: 1.25rem; line-height: 1.18; }
  .zwei button { padding: 2.2rem 0.8rem; }
  .wer small { font-size: 1rem; color: var(--leise); }
  .fig { height: 9rem; }
  .unten { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; margin-top: 1.8rem; }
  .punkte { display: flex; gap: 0.45rem; }
  .punkte i { width: 0.7rem; height: 0.7rem; border-radius: 50%; background: #cfc8b4; }
  .punkte .an { background: var(--rot); }
  .zurueck { justify-self: start; text-decoration: underline; }
  .weiter { justify-self: end; background: var(--rot); font-size: 1.35rem; padding: 0.8rem 2.2rem; }
  .weiter:hover { background: #a52f1a !important; }
</style>
