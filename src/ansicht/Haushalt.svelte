<script lang="ts">
  import { falle } from './falle';
  import { lager, type Blatt } from './lager.svelte';
  import Kasse from './Kasse.svelte';
  import Posten from './Posten.svelte';
  import Koalition from './Koalition.svelte';
  import Landblatt from './Landblatt.svelte';
  import Toepfe from './Toepfe.svelte';
  /** Das Blatt, das im Spieljahr immer erreichbar ist: dein Geld, Land, Bund, Subventionen, Steuern. Die Koalition hat ihr eigenes */
  const REITER = [['geld', 'Dein Geld'], ['land', 'Land'], ['haushalt', 'Bund'], ['subventionen', 'Subventionen'], ['steuern', 'Steuern']] as const;
  const N = REITER.length;
  const b = $derived(lager.blatt as Exclude<Blatt, 'einfach'>);
  const zu = () => (lager.blatt = null);
  function pfeil(e: KeyboardEvent) {
    const n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0, i = REITER.findIndex(([id]) => id === b);
    if (!n || i < 0) return;
    e.preventDefault();
    lager.blatt = REITER[(i + n + N) % N]![0];
    (e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('button')[(i + n + N) % N]?.focus();
  }
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && !lager.menue && !lager.testzettel && zu()} />
<div class="schleier hoch">
  <div class="blatt hb" role="dialog" aria-label={b === 'koalition' ? 'Koalition' : 'Geld, Haushalte, Subventionen und Steuern'} {@attach falle}>
    <div class="kopf">
      {#if b === 'koalition'}<h2>Koalition</h2>
      {:else}<div class="reiter" role="tablist" tabindex="-1" aria-label="Was aufschlagen?" onkeydown={pfeil}>
        {#each REITER as [id, name] (id)}<button role="tab" aria-selected={b === id} tabindex={b === id ? 0 : -1} class={{ an: b === id }} onclick={() => (lager.blatt = id)}>{name}</button>{/each}
      </div>{/if}
      <button class="knopf hell" onclick={zu} aria-label="Blatt schließen">Schließen</button>
    </div>
    <div class={['inhalt', { fest: b === 'subventionen' || b === 'steuern' }]}>
      {#if b === 'geld'}<Toepfe />{:else if b === 'land'}<Landblatt />{:else if b === 'haushalt'}<Kasse />{:else if b === 'koalition'}<Koalition />{:else}{#key b}<Posten art={b} />{/key}{/if}
    </div>
  </div>
</div>

<style>
  .hoch { position: fixed; z-index: 29; }
  .hb { display: flex; flex-direction: column; width: min(76rem, calc(100vw - 25.5rem)); height: calc(100vh - 2.6rem); max-height: 58rem; overflow: hidden; }
  .kopf { display: flex; justify-content: space-between; align-items: end; gap: 1rem; padding: 0.8rem 1.3rem 0; background: var(--holz); }
  .kopf .knopf { padding: 0.4rem 0.9rem; margin-bottom: 0.7rem; flex: none; }
  h2 { font-size: 1.7rem; line-height: 1.1; padding-bottom: 0.8rem; }
  .reiter { display: flex; gap: 0.3rem; outline: none; min-width: 0; }
  .reiter button { font-size: clamp(0.85rem, 1.35vw, 1.2rem); font-weight: 700; padding: 0.6em 0.85em; white-space: nowrap; border-radius: 5px 5px 0 0; background: #ddd0af; }
  .reiter button:hover { background: #f3ead5; }
  .reiter .an { background: var(--papier) !important; }
  .inhalt { flex: 1; min-height: 0; overflow: auto; scrollbar-width: thin; padding: 1.1rem 1.3rem 1.2rem; container-type: inline-size; }
  /* Liste und Posten rollen für sich, die Vorlage bleibt darunter stehen */
  .fest { display: flex; flex-direction: column; overflow: hidden; }
</style>
