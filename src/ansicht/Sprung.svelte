<script lang="ts">
  import { lager } from './lager.svelte';
  import { datum, mrd, PARTEI_FARBE } from './namen';
  import { letzteUmfrage } from '../regeln/jahr-wahl';
  import { istStill } from '../regeln/spiel';
  import { PARTEIEN } from '../regeln/wahl';
  import type { Meldung } from '../regeln/jahr-typen';
  import Quellen from './Quellen.svelte';
  import Wochen from './Wochen.svelte';
  import Draht from './Draht.svelte';
  /** Nach dem Raffer: was in den Wochen geschah und wo das Land jetzt steht */
  let { zu }: { zu: () => void } = $props();
  const z = $derived(lager.jahr!), s = $derived(z.jahr.sprung!);
  const tage = $derived(Math.round((Date.parse(s.bis) - Date.parse(s.von)) / 864e5));
  const zeit = $derived(tage < 14 ? `${tage} Tage` : `${Math.round(tage / 7)} Wochen`);
  const vorher = $derived(letzteUmfrage(lager.reg, s.von));
  const DEIN: Meldung['art'][] = ['gestrichen', 'demo', 'klage', 'druck', 'zusage', 'bremse', 'drohung'];
  const dein = $derived(z.jahr.meldungen.filter((m) => DEIN.includes(m.art)).slice(0, 5));
  /** Wer dich inzwischen kennt. Das zählt, wenn eine neue Mehrheit gesucht wird */
  const netz = $derived(lager.reg.partner.filter((p) => !p.id.startsWith('schwarz') && (z.jahr.netz[p.id] ?? 0) > 0));
  const still = $derived(istStill(s.bis));
</script>

<p class="klein">{datum(s.von).tag} bis {datum(s.bis).tag} 2011</p>
<h2>{zeit} später</h2>
<Wochen von={s.von} bis={s.bis} ganz />
<div class="drei">
  <section><h3>Bei dir</h3>
    {#if s.folge}<p>{lager.text(s.folge.text)}.</p>{/if}
    {#each dein as m, i (i)}<p>{lager.text(m.text)}.</p>{/each}
    {#if !s.folge && !dein.length}<p>Nichts, was an dir hängt. Der Akku ist wieder geladen.</p>{/if}
  </section>
  <!-- Vor einem stillen Tag keine Umfrage: Beim Gedenken gibt es nichts zu gewinnen -->
  {#if !still && !lager.einfach}<section><h3>Die Kasse</h3>
    <p>Neue Schulden 2011: <b>{mrd(s.schulden2011)}</b></p>
    <p>Neue Schulden 2012: <b>{s.schulden2012 === null ? 'noch offen' : mrd(s.schulden2012)}</b></p>
  </section>
  <section><h3>Wenn Bundestagswahl wäre</h3>
    {#each PARTEIEN.filter((p) => p !== 'andere' && s.umfrage[p] >= 10) as p (p)}
      {const d = $derived(Math.round(s.umfrage[p] / 10) - (p === 'braun' ? 0 : vorher[p as 'rot']))}
      <div class={['u', { mein: p === lager.einstellungen.partei }]}><i style:background={PARTEI_FARBE[p]}></i><span>{lager.partei(p)}</span><b>{Math.round(s.umfrage[p] / 10)} %</b><em>{d ? `${d > 0 ? '+' : '−'}${Math.abs(d)}` : ''}</em></div>
    {/each}
    <p class="klein">Umfrage: <Quellen ids={[lager.reg.sonntagsfrage.quelle]} />, dazu dein Einfluss. Rechts der Unterschied zu vorher.</p>
  </section>{/if}
</div>
{#if !still && z.jahr.bund && netz.length}<p class="netz"><b>Dein Netzwerk:</b>{#each netz as p (p.id)}<span>{lager.text(p.name)} <Draht p={p.id} /></span>{/each}</p>{/if}
<button class="knopf" onclick={zu}>{still ? 'Weiter' : z.phase === 'ende' ? 'Zum Jahresende' : `Weiter am ${datum(s.bis).tag}`}</button>

<style>
  h2 { font-size: 2.1rem; line-height: 1.1; margin: 0.2rem 0 0.4rem; }
  .drei { display: grid; grid-template-columns: 1.1fr 0.9fr 1.1fr; gap: 1.5rem; margin-top: 1rem; border-top: 2px solid var(--holz); padding-top: 0.9rem; }
  h3 { font-size: 1.1rem; margin-bottom: 0.3rem; }
  p { line-height: 1.36; margin-bottom: 0.35rem; }
  .u { display: grid; grid-template-columns: 1rem 1fr auto 1.8rem; align-items: center; line-height: 1.4; }
  .u i { width: 0.7rem; height: 0.7rem; border-radius: 50%; }
  .u b, .u em { text-align: right; font-style: normal; }
  .mein { background: #f7e36a; box-shadow: 0 0 0 0.15rem #f7e36a; }
  .netz { display: flex; flex-wrap: wrap; gap: 0.3rem 1.2rem; border-top: 2px solid var(--holz); padding-top: 0.6rem; margin-top: 0.7rem; }
  .netz span { white-space: nowrap; }
  .knopf { margin-top: 1rem; }
</style>
