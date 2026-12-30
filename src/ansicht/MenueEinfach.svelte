<script lang="ts">
  import { falle } from './falle';
  import { lager } from './lager.svelte';
  /** Das kleine Menü für „Einfach spielen“ */
  let { zu, mehr }: { zu: () => void; mehr: () => void } = $props();
  const e = $derived(lager.einstellungen);
</script>

<svelte:window onkeydown={(x) => x.key === 'Escape' && zu()} />
<div class="schleier oben">
  <div class="blatt" role="dialog" aria-label="Menü" {@attach falle}>
    <h2>Menü</h2>
    <button class="knopf" onclick={zu}>Zurück ins Spiel</button>
    <button class="knopf hell" disabled={lager.z?.phase !== 'planen'} title={lager.z?.phase === 'planen' ? '' : 'Morgens, bevor der Tag beginnt'} onclick={() => { zu(); lager.rundgang = 0; }}>Alles noch einmal erklären</button>
    <button class="knopf hell" onclick={() => { zu(); lager.setzeAnsicht('alles'); }}>Mehr Knöpfe und Zahlen zeigen</button>
    <button class="knopf hell" onclick={() => { zu(); lager.verlasse(); }}>Zum Startbildschirm</button>
    <label><input type="checkbox" bind:checked={e.ton} onchange={() => lager.merkeEinstellungen()} /> Geräusche</label>
    <button class="alles" onclick={mehr}>Alle Einstellungen</button>
    <p class="klein">Gespeichert wird von selbst.</p>
  </div>
</div>

<style>
  .oben { position: fixed; z-index: 40; }
  .blatt { width: 24rem; padding: 1.6rem 1.8rem; display: grid; gap: 0.7rem; }
  h2 { font-size: 1.7rem; }
  .knopf { text-align: center; font-size: 1.1rem; }
  label { display: flex; gap: 0.5rem; align-items: center; margin-top: 0.3rem; }
  input { width: 1.1rem; height: 1.1rem; }
  .alles { text-decoration: underline; justify-self: start; }
</style>
