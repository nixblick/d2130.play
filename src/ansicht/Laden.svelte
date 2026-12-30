<script lang="ts">
  import { lager } from './lager.svelte';
  /** Baustein „laden“: Nachts füllt sich der Akku sichtbar bis zu dem Wert, mit dem der neue Tag beginnt */
  const v = $derived(lager.akku);
</script>

<div class="laden" role="status" aria-label="Dein Akku lädt">
  <div class="akku"><i style:height="{v}%" class={{ knapp: v < 25 }}></i><svg viewBox="0 0 24 40" aria-hidden="true"><path d="M14 2L3 23h8l-2 15L21 16h-8z" /></svg></div>
  <b>{v} %</b>
</div>

<style>
  .laden { position: fixed; left: 50%; top: 57%; translate: -50%; display: flex; align-items: center; gap: 1rem; z-index: 26; pointer-events: none; color: #fff; text-shadow: 0 2px 14px #041028d0; }
  .akku { position: relative; width: 3.4rem; height: 5.6rem; border: 0.3rem solid #fff; border-radius: 0.6rem; background: #0b172a99; box-shadow: 0 3px 20px #04102890; }
  .akku::before { content: ''; position: absolute; left: 50%; top: -0.95rem; width: 1.4rem; height: 0.6rem; margin-left: -0.7rem; background: #fff; border-radius: 0.25rem 0.25rem 0 0; }
  i { position: absolute; left: 0.18rem; right: 0.18rem; bottom: 0.18rem; max-height: calc(100% - 0.36rem); background: linear-gradient(#7ddc9b, #2f9a58); border-radius: 0.2rem; }
  .knapp { background: linear-gradient(#f0a08a, #c23a22); }
  svg { position: absolute; inset: 0; margin: auto; height: 2.6rem; fill: #fff; opacity: 0.95; animation: puls 1.1s ease-in-out infinite; }
  b { font-size: 2.6rem; font-variant-numeric: tabular-nums; min-width: 6.4rem; }
  @keyframes puls { 50% { opacity: 0.45; } }
</style>
