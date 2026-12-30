<script lang="ts">
  import { lager } from './lager.svelte';
  /** Einfach oder alles: immer derselbe Schalter mit zwei Hälften, man sieht, was gilt */
  const an = $derived(lager.einfach);
</script>

<div class="ansicht" role="group" aria-label="Wie viel willst du sehen?">
  <button class={{ an }} aria-pressed={an} onclick={() => lager.setzeAnsicht('einfach')}><b>Einfach</b><small>nur das Nötige</small></button>
  <button class={{ an: !an }} aria-pressed={!an} onclick={() => lager.setzeAnsicht('alles')}><b>Alles</b><small>jeder Knopf, jede Zahl</small></button>
</div>

<style>
  .ansicht { display: grid; grid-template-columns: 1fr 1fr; border: 2px solid var(--tinte); border-radius: 4px; overflow: hidden; }
  button { padding: 0.55rem 0.8rem; text-align: center; background: #fff; }
  button:hover { background: var(--holz); }
  b { display: block; font-size: 1.1rem; }
  small { font-size: 0.88rem; }
  .an { background: var(--tinte) !important; color: #fff; }
</style>
