<script lang="ts">
  import { falle } from './falle';
  import { lager, type MenueSeite } from './lager.svelte';
  import Einstellungen from './Einstellungen.svelte';
  import Spielstaende from './Spielstaende.svelte';
  import Umschalter from './Umschalter.svelte';
  /** Das eine Menü für beide Ansichten und für die Startseite: speichern, laden, einstellen, umschalten */
  let { zu, seite }: { zu: () => void; /** von der Startseite aus gleich diese eine Seite */ seite?: MenueSeite } = $props();
  // Die Seite steht im Lager: Beim Wechsel der Grafik baut sich das Spiel neu auf, das Menü bleibt, wo es war
  const jetzt = $derived(seite ?? lager.menueSeite);
  const geh = (s: MenueSeite) => (lager.menueSeite = s);
  let fenster = $state<HTMLDivElement>();
  // Beim Blättern beginnt der Fokus wieder oben, beim Schließen gibt ihn die Falle an den Menüknopf zurück
  $effect(() => { if (jetzt) fenster?.focus(); });
  const TITEL = { menue: 'Menü', speichern: 'Spiel speichern', laden: 'Spiel laden', einstellungen: 'Einstellungen' };
  const zurueck = () => (seite || jetzt === 'menue' ? zu() : geh('menue'));
</script>

<svelte:window onkeydown={(x) => x.key === 'Escape' && zurueck()} />
<div class="schleier oben">
  <div bind:this={fenster} class={['blatt', { breit: jetzt === 'einstellungen' }]} role="dialog" aria-label={TITEL[jetzt]} {@attach falle}>
    <div class="kopf"><h2>{TITEL[jetzt]}</h2>{#if jetzt !== 'menue'}<button class="zurueck" onclick={zurueck}>Zurück</button>{/if}</div>
    {#if jetzt === 'menue'}
      <div class="liste">
        <button class="knopf" onclick={zu}>Weiterspielen</button>
        <button class="knopf hell" onclick={() => geh('speichern')}>Spiel speichern</button>
        <button class="knopf hell" onclick={() => geh('laden')}>Spiel laden</button>
        <button class="knopf hell" onclick={() => geh('einstellungen')}>Einstellungen</button>
        {#if lager.einfach}<button class="knopf hell" disabled={lager.z?.phase !== 'planen'} title={lager.z?.phase === 'planen' ? '' : 'Morgens, bevor der Tag beginnt'} onclick={() => { zu(); lager.rundgang = 0; }}>Alles noch einmal erklären</button>{/if}
        <button class="knopf hell" onclick={() => { zu(); lager.verlasse(); }}>Zum Startbildschirm</button>
      </div>
      <h3>Wie viel willst du sehen?</h3>
      <Umschalter />
      <p class="klein">Du kannst jederzeit hin und her wechseln. Am Spiel ändert das nichts.</p>
    {:else if jetzt === 'einstellungen'}<Einstellungen />
    {:else}<Spielstaende art={jetzt} fertig={zu} />{/if}
  </div>
</div>

<style>
  .oben { position: fixed; z-index: 40; }
  .blatt { width: 30rem; padding: 1.5rem 1.8rem; }
  .breit { width: 56rem; }
  .kopf { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 0.7rem; }
  h2 { font-size: 1.8rem; }
  h3 { font-size: 1.1rem; margin: 1.1rem 0 0.4rem; }
  .zurueck { text-decoration: underline; font-weight: 600; padding: 0.3rem; }
  .liste { display: grid; gap: 0.6rem; }
  .liste .knopf { text-align: center; font-size: 1.1rem; }
  .klein { margin-top: 0.4rem; }
</style>
