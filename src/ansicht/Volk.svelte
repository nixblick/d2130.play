<script lang="ts">
  import { lager } from './lager.svelte';
  import { datum, prozent } from './namen';
  import type { Volksabstimmung } from '../regeln/jahr-typen';
  import Quellen from './Quellen.svelte';
  /** Volksabstimmung über den Bahnhof: zwei Hürden, beide auf einen Blick */
  let { v, geplant, vorbei }: { v: Volksabstimmung; geplant: boolean; vorbei: boolean } = $props();
  const echt = lager.reg.land_bw.abstimmung;
  const SATZ = $derived({
    weiterbau: vorbei ? 'Die Mehrheit wollte den Bahnhof. Es wird gebaut.' : 'So würde weitergebaut.',
    ausstieg: vorbei ? 'Das Land steigt aus. Die Bagger stehen still.' : 'So stiege das Land aus.',
    quorum: vorbei ? 'Mehr Ja als Nein, und trotzdem reicht es nicht: Es waren zu wenige da.' : 'Mehr Ja als Nein, aber zu wenige Leute. So würde trotzdem gebaut.',
  }[v.ausgang]);
</script>

{#if !geplant && !vorbei}<p>Es gibt keine Volksabstimmung. In echt war sie am {datum(echt.tag).tag}. <Quellen ids={echt.quellen} /></p>
{:else}
  <p>{vorbei ? `Volksabstimmung am ${datum(v.tag).tag}.` : `Volksabstimmung am ${datum(v.tag).tag}. Wäre sie heute:`}</p>
  <div class="z"><span>Ja zum Ausstieg</span><b>{prozent(v.ja)}</b><i aria-hidden="true"><u style:width="{v.ja / 10}%"></u><s style:left="50%"></s></i></div>
  <div class="z"><span>Ja von allen Berechtigten, nötig {prozent(v.quorum)}</span><b>{prozent(v.jaVonAllen)}</b><i aria-hidden="true"><u style:width="{v.jaVonAllen / 10}%"></u><s style:left="{v.quorum / 10}%"></s></i></div>
  <p class="satz">{SATZ}</p>
  <p class="klein">{prozent(v.beteiligung)} gehen hin. In echt: {prozent(echt.ja)} Ja bei {prozent(echt.beteiligung)} Beteiligung. <Quellen ids={echt.quellen} /></p>
{/if}

<style>
  p { line-height: 1.36; margin-top: 0.2rem; }
  .z { display: grid; grid-template-columns: 1fr auto; gap: 0.1rem 0.6rem; margin-top: 0.5rem; line-height: 1.25; }
  .z i { grid-column: 1/3; position: relative; height: 0.9rem; background: #d3d0c4; }
  .z u { display: block; height: 100%; background: var(--verkehr); transition: width 0.6s; }
  .z s { position: absolute; top: -0.2rem; bottom: -0.2rem; width: 4px; margin-left: -2px; background: var(--tinte); }
  .satz { font-weight: 700; margin-top: 0.5rem; }
</style>
