<script lang="ts">
  import { lager } from './lager.svelte';
  import { datum, PARTEI_FARBE, prozent } from './namen';
  import { letzteUmfrage, parteienIn } from '../regeln/jahr-wahl';
  import type { Bundeswahl, BundPartei } from '../regeln/jahr-typen';
  import type { Partei } from '../regeln/typen';
  import { PARTEIEN } from '../regeln/wahl';
  import Quellen from './Quellen.svelte';
  /** Ergebnis einer Bundestagswahl, die es 2011 nicht gab. `blick`: nur ein Ausblick auf 2012 */
  let { wahl, blick = false }: { wahl: Bundeswahl; blick?: boolean } = $props();
  const u = $derived(letzteUmfrage(lager.reg, wahl.umfrage));
  const sitze = $derived(Object.entries(wahl.sitze) as [BundPartei, number][]);
  const summe = $derived(sitze.reduce((s, [, n]) => s + n, 0));
  const name = (p: BundPartei) => (p === 'neue' ? 'Eine neue Partei' : lager.partei(p));
  const farbe = (p: BundPartei) => (p === 'neue' ? '#e07b1c' : PARTEI_FARBE[p]);
  const k = $derived(parteienIn(wahl.koalition).map((p) => lager.partei(p)));
  /** Deutsche Reihenfolge im Saal, von links nach rechts */
  const SAAL: BundPartei[] = ['dunkelrot', 'rot', 'gruen', 'neue', 'schwarz', 'gelb'];
</script>

<div class="zwei">
  <div>
    {#each PARTEIEN.filter((p) => wahl.werte[p] >= 5) as p (p)}
      <div class={['z', { mein: p === lager.einstellungen.partei }]}><span>{lager.partei(p as Partei)}</span><i><u style:width="{wahl.werte[p] / 4.5}%" style:background={PARTEI_FARBE[p]}></u></i><b>{prozent(wahl.werte[p])}</b></div>
    {/each}
    {#if wahl.davonNeue >= 5}<p class="klein">In „Andere“ stecken {prozent(wahl.davonNeue)} für eine neue Partei{wahl.sitze.neue ? '. Sie kommt in den Bundestag' : ''}.</p>{/if}
  </div>
  <div>
    <h3>Sitze, {summe} im Bundestag</h3>
    <div class="reihe" aria-hidden="true">{#each SAAL.filter((p) => wahl.sitze[p]) as p (p)}<u style:flex={wahl.sitze[p]} style:background={farbe(p)}></u>{/each}</div>
    <p>{#each SAAL.filter((p) => wahl.sitze[p]) as p (p)}<span class="s"><i style:background={farbe(p)}></i>{name(p)} <b>{wahl.sitze[p]}</b></span>{' '}{/each}</p>
    <p class="satz">{k.length ? `${blick ? 'Reichen würde es für' : 'Es regieren'}: ${k.join(' und ')}.` : 'Keine Mehrheit in Sicht. Die alte Regierung bleibt geschäftsführend im Amt, also ohne neue Aufträge, bis sich jemand einigt.'}</p>
  </div>
</div>
<p class="klein">Diese Wahl {blick ? 'wäre' : 'ist'} erfunden. Gerechnet aus der Umfrage vom {datum(u.ab).tag} 2011 und deinen Entscheidungen: <Quellen ids={[lager.reg.sonntagsfrage.quelle]} />{#if lager.jahr!.jahr.ausloeser}. Wer den Bruch ausgelöst hat, verliert einen Punkt{/if}.</p>

<style>
  .zwei { display: grid; grid-template-columns: 1fr 1fr; gap: 1.8rem; }
  .z { display: grid; grid-template-columns: 9.6rem 1fr 3.8rem; gap: 0.5rem; align-items: center; padding: 0.15rem 0; }
  .z b { text-align: right; }
  .z i { height: 1rem; background: var(--holz); }
  .z u { display: block; height: 100%; }
  .mein { font-weight: 700; background: #f7e36a; box-shadow: 0 0 0 0.2rem #f7e36a; }
  .reihe { display: flex; height: 1.6rem; margin: 0.3rem 0 0.5rem; gap: 2px; }
  .s { display: inline-flex; align-items: center; gap: 0.3rem; margin-right: 0.7rem; }
  .s i { width: 0.7rem; height: 0.7rem; border-radius: 50%; }
  p { line-height: 1.38; margin-top: 0.4rem; }
  .satz { font-size: 1.2rem; font-weight: 600; }
</style>
