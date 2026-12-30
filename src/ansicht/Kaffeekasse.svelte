<script lang="ts">
  import { lager } from './lager.svelte';
  import { datum } from './namen';
  import { BITCOIN_KOSTET, bitcoinGrund, bitcoinWert, kurs } from '../regeln/bitcoin';
  import type { EtatEbene } from '../regeln/jahr-typen';
  import { holz } from './ton';
  import Quellen from './Quellen.svelte';
  /** Der Scherz im Finanzressort. Echter Kurs, sonst nichts */
  let { ebene }: { ebene: EtatEbene } = $props();
  const z = $derived(lager.jahr!);
  const b = $derived(z.jahr.bitcoin);
  const cent = $derived(kurs(lager.reg, z.tag));
  const tausend = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
  const preis = (c: number) => (c / 100).toFixed(2).replace('.', ',');
  const kaufen = $derived(bitcoinGrund(z, lager.reg, { a: 'bitcoin', ebene, tu: 'kaufen' }));
  const verkaufen = $derived(bitcoinGrund(z, lager.reg, { a: 'bitcoin', ebene, tu: 'verkaufen' }));
  function los(tu: 'kaufen' | 'verkaufen') {
    if (!lager.tue({ a: 'bitcoin', ebene, tu })) return;
    holz();
    lager.sage(tu === 'kaufen' ? 'Gekauft. Das Passwort klebt unter der Kaffeemaschine.' : 'Verkauft. Es gibt wieder Kaffee.');
  }
</script>

<div class="kaffee">
  <h3>Die Kaffeekasse</h3>
  {#if !b}
    <p>Der Praktikant im Finanzressort hat eine Idee: Die {tausend(lager.reg.etats[ebene].kaffeekasse)} Euro aus der Kaffeekasse könnten in dieses neue Internetgeld. Es heißt Bitcoin, eins kostet gerade {preis(cent)} Euro.</p>
    <button class="knopf hell" disabled={!!kaufen} onclick={() => los('kaufen')}>Na gut, kaufen</button>
    <p class="klein">Kostet {ebene === 'bund' ? `${BITCOIN_KOSTET.beliebt} Beliebtheit` : `${BITCOIN_KOSTET.rueckhalt} Rückhalt`}, denn der Rechnungshof fragt nach. Geht nur einmal.{kaufen ? ` ${kaufen}.` : ''}</p>
  {:else if b.ebene === ebene}
    {#if b.verkauft}<p>Für {tausend(b.euro)} Euro gekauft, für {tausend(b.verkauft.euro)} Euro verkauft. Der Praktikant hätte noch gewartet.</p>
    {:else}
      <p>{tausend(Math.floor(b.muenzen / 1000))} Bitcoin, gekauft am {datum(b.tag).tag} für {tausend(b.euro)} Euro. Heute wert: <b>{tausend(bitcoinWert(b.muenzen, cent))} Euro</b>. Kaffee gibt es solange keinen.</p>
      <button class="knopf hell" disabled={!!verkaufen} onclick={() => los('verkaufen')}>Verkaufen, wir wollen Kaffee</button>
    {/if}
  {:else}<p>Leer. In einem anderen Haus hast du damit schon einmal etwas Lustiges gemacht.</p>{/if}
  <p class="klein">Echter Kurs: <Quellen ids={lager.reg.geld.bitcoin.quellen} /></p>
</div>

<style>
  .kaffee { border: 2px dashed var(--geld); border-radius: 3px; padding: 0.7rem 0.9rem; margin-top: 1.4rem; line-height: 1.38; }
  h3 { font-size: 1.2rem; }
  .knopf { margin: 0.5rem 0; }
</style>
