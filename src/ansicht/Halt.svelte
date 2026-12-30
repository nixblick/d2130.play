<script lang="ts">
  import { lager } from './lager.svelte';
  import { PARTNER_FARBE } from './namen';
  import type { PartnerId } from '../regeln/jahr-typen';
  import { AUSSCHUSS, HILFT_AB, KRACH, RUECKZUG } from '../regeln/jahr-daten';
  /** Rückhalt eines Partners als Balken mit den Schwellen, bei Parteien draußen das Verhältnis zu dir */
  let { p, klein = false }: { p: PartnerId; klein?: boolean } = $props();
  const drin = $derived(lager.jahr!.jahr.regiert.includes(p));
  const v = $derived(lager.stand(p));
  const name = $derived(lager.text(lager.reg.partner.find((x) => x.id === p)!.name));
  const lage = $derived(!drin ? 'gut' : v < AUSSCHUSS ? 'rot' : v < KRACH || lager.jahr!.jahr.krach[p] ? 'gelb' : 'gut');
</script>

<span class={['h', lage, { klein }]}>
  <i class="punkt" style:background={PARTNER_FARBE[p]}></i>
  {#if !klein}<span class="n">{name}</span>{/if}
  <span class="balken" aria-hidden="true"><u style:width="{v}%"></u>{#each drin ? [RUECKZUG, AUSSCHUSS, KRACH] : [HILFT_AB] as m (m)}<s style:left="{m}%"></s>{/each}</span>
  <b><span class="v">{klein ? `${name}: ` : ''}</span>{v}</b>
</span>

<style>
  .h { display: grid; grid-template-columns: 0.9rem 10.5rem 1fr 2rem; gap: 0.6rem; align-items: center; }
  .klein { grid-template-columns: 0.7rem 2.2rem 1.3rem; gap: 0.3rem; font-size: 0.95rem; }
  .punkt { width: 0.8rem; height: 0.8rem; border-radius: 50%; box-shadow: 0 0 0 1px #0004; }
  .klein .punkt { width: 0.7rem; height: 0.7rem; }
  .n { font-weight: 600; line-height: 1.15; }
  .balken { position: relative; height: 0.9rem; background: #d3d0c4; }
  .klein .balken { height: 0.45rem; }
  .klein s { display: none; }
  u { display: block; height: 100%; background: #2f7d4f; transition: width 0.6s; }
  .gelb u { background: #d08a1d; }
  .rot u { background: var(--rot); }
  s { position: absolute; top: -0.2rem; bottom: -0.2rem; width: 3px; margin-left: -1px; background: var(--tinte); outline: 1px solid #fff; }
  b { text-align: right; }
  .rot b { color: var(--rot); }
  .v { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
