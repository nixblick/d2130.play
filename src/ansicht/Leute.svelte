<script lang="ts">
  import { lager } from './lager.svelte';
  import { LEUTE, launeVon, WER_WILL } from './leute';
  import Person from './Person.svelte';
  import type { Privat } from '../regeln/typen';
  /** Baustein „leute“: Deine Familie und Freunde stehen auf der Tagesleiste. Wer heute etwas mit dir vorhat, winkt und sagt es. Ein Klick verabredet euch */
  let { angebote, gewaehlt, waehle }: { angebote: Privat[]; gewaehlt: string | null; waehle: (id: string) => void } = $props();
  const z = $derived(lager.z!);
  const nachts = $derived(lager.zeit.minute < 390 || lager.zeit.minute > 1300);
  const laune = $derived(launeVon(z.nah));
  const reihe = $derived(LEUTE.map((wer) => {
    const p = z.phase === 'planen' && !nachts && !lager.unterwegs ? angebote.find((x) => WER_WILL[x.id]?.[0] === wer) : undefined;
    // Abends steht noch das Herz bei dem Menschen, mit dem du den Abend verbracht hast
    const dabei = z.phase !== 'planen' && !!z.privatHeute && WER_WILL[z.privatHeute]?.[0] === wer && !z.presseAbend;
    return { wer, p, dabei, an: !!p && gewaehlt === p.id };
  }));
</script>

<div class="leute" role="group" aria-label="Deine Leute. Familie und Freunde: {z.nah} von 100">
  {#each reihe as { wer, p, dabei, an }, i (wer)}
    <button class={['person', { will: !!p, an }]} disabled={!p} aria-pressed={p ? an : undefined} onclick={() => p && waehle(p.id)}
      title={laune === 'traurig' ? 'Ihr seht euch zu selten. Dein Akku lädt nachts nur halb' : p ? `${p.titel}, ${p.std} Stunden` : ''}>
      {#if p && (an || !gewaehlt)}<span class={['sagt', { hoch: !an && reihe[i - 1]?.p && !(reihe[i - 2]?.p && reihe[i - 1]?.p) }]}>{an ? 'Bis nachher!' : WER_WILL[p.id]![1]}</span>{/if}
      {#if an || dabei}<svg class="herz" viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21C-4 10 3 0 9 2q2 1 3 4 1-3 3-4c6-2 13 8-3 19z" /></svg>{/if}
      {#if nachts}<i class="zzz" aria-hidden="true">Zzz</i>{/if}
      <span class="bild"><Person {wer} laune={an || dabei ? 'froh' : laune} winkt={!!p && !an} schlaeft={nachts} /></span>
      <b>{lager.name(wer)}</b>
    </button>
  {/each}
</div>

<style>
  /* Hinter der Leiste, damit die Füße darin verschwinden wie hinter einer Tischkante */
  .leute { position: absolute; right: 0.4rem; bottom: calc(100% - 0.35rem); display: flex; align-items: flex-end; gap: 0.1rem; z-index: -1; pointer-events: none; }
  .person { position: relative; display: block; width: 4.1rem; text-align: center; color: inherit; opacity: 1; }
  .will { pointer-events: auto; cursor: pointer; }
  .bild { display: block; height: 4.7rem; transition: translate 0.18s; filter: drop-shadow(0 2px 3px #0b1a2a66); }
  .will:hover .bild, .will:focus-visible .bild { translate: 0 -0.35rem; }
  .an .bild { animation: huepf 0.5s ease-out; }
  b { position: absolute; left: 50%; bottom: 0.5rem; translate: -50%; max-width: 4.5rem; overflow: hidden; text-overflow: ellipsis; background: var(--papier); border-radius: 1rem; padding: 0.02rem 0.45rem; font-size: 0.8rem; font-weight: 600; white-space: nowrap; box-shadow: 0 1px 4px #0b1a2a66; }
  .an b { background: var(--privat); color: #fff; }
  .sagt { position: absolute; left: 50%; bottom: 5.1rem; pointer-events: none; translate: -50%; width: max-content; max-width: 7.4rem; background: #fff; border-radius: 0.7rem; padding: 0.28rem 0.55rem; font-size: 0.84rem; line-height: 1.15; font-weight: 600; box-shadow: 0 2px 8px #0b1a2a55; }
  /* Stehen zwei Rufende nebeneinander, ruft einer über den anderen hinweg */
  .hoch { bottom: 7.7rem; }
  .hoch::after { height: 3rem !important; width: 3px !important; margin-left: -1px !important; rotate: none !important; bottom: -2.9rem !important; }
  .sagt::after { content: ''; position: absolute; left: 50%; bottom: -0.36rem; width: 0.7rem; height: 0.7rem; margin-left: -0.35rem; background: #fff; rotate: 45deg; }
  .herz { position: absolute; right: 0.1rem; bottom: 3.9rem; width: 1.3rem; fill: #d8392f; animation: steigen 1.9s ease-out infinite; }
  .an .herz { right: -0.2rem; }
  .zzz { position: absolute; right: 0; bottom: 4.4rem; font-weight: 700; color: #fff; text-shadow: 0 1px 4px #04102e; animation: steigen 2.6s ease-out infinite; }
  @keyframes huepf { 35% { translate: 0 -0.9rem; } 70% { translate: 0 0.1rem; } }
  @keyframes steigen { 0% { translate: 0 0.6rem; opacity: 0; } 25% { opacity: 1; } 100% { translate: 0.3rem -1rem; opacity: 0; } }
  :global(.ruhig) :is(.herz, .zzz, .bild) { animation: none !important; }
</style>
