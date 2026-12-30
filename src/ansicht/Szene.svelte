<script lang="ts">
  import { lager } from './lager.svelte';
  import Abstimmung from './Abstimmung.svelte';
  import Macht from './Macht.svelte';
  import Bundeswahl from './Bundeswahl.svelte';
  import Sprung from './Sprung.svelte';
  import Hinterzimmer from './Hinterzimmer.svelte';
  import { falle } from './falle';
  import { datum, LAND_NAME, LAND_STADT } from './namen';
  import { LAND_RAUS } from '../regeln/land';
  import Volk from './Volk.svelte';
  import { istStill } from '../regeln/spiel';
  /** Große Augenblicke des Spieljahrs, einer nach dem anderen */
  const s = $derived(lager.szene!);
  const zu = () => lager.naechsteSzene();
  const NAME = { abstimmung: 'Abstimmung im Bundestag', macht: 'Die Regierung', wahl: 'Wahlabend', sprung: 'Die Zeit dazwischen', volk: 'Volksabstimmung', raus: 'Dein Amt ist weg', hinter: 'Hinter den Kulissen' };
</script>

<div class={['schleier', { still: istStill(s.tag) }]}>
  {#key s}
    <div class="blatt" role="dialog" aria-label={NAME[s.art]} data-szene={s.art} {@attach falle}>
      {#if s.art === 'hinter'}<Hinterzimmer id={s.id} tag={s.tag} von={s.von} bis={s.bis} {zu} />
      {:else if s.art === 'abstimmung'}<Abstimmung a={s.a} {zu} />
      {:else if s.art === 'macht'}<Macht m={s.m} {zu} />
      {:else if s.art === 'wahl'}
        <p class="klein">Sonntag, {datum(s.tag).tag} 2011, 18 Uhr</p><h2>Deutschland hat neu gewählt</h2>
        <Bundeswahl wahl={lager.jahr!.jahr.wahl!} /><button class="knopf" onclick={zu}>Weiter</button>
      {:else if s.art === 'volk'}
        <p class="klein">Sonntag, {datum(s.tag).tag} 2011, 18 Uhr</p><h2>Das Land hat abgestimmt</h2>
        <p class="gross">Es geht um den Bahnhof. Zum ersten Mal entscheiden das nicht die im Landtag.</p>
        <Volk v={s.v} geplant vorbei />
        {#if lager.amt?.land === 'bw'}<p class="gross">{s.v.ausgang === 'weiterbau' ? 'Du sagst: Wir halten uns daran. Es ist der kürzeste Satz des Abends, und der wichtigste.' : s.v.ausgang === 'ausstieg' ? 'Jetzt musst du die Verträge auflösen. Der Stapel ist höher als der Bauzaun.' : 'Die einen haben gewonnen und verloren. Du musst es ihnen erklären, vor Kameras.'}</p>{/if}
        <button class="knopf" onclick={zu}>Weiter</button>
      {:else if s.art === 'raus'}
        <p class="klein">{datum(s.tag).wochentag}, {datum(s.tag).tag} 2011</p><h2>Dein Amt in {LAND_STADT[s.land]} ist weg</h2>
        <p class="gross">Der Rückhalt lag bei {LAND_RAUS} oder darunter. Die Koalition macht ohne dich weiter. Der Pförtner nimmt den Hausausweis und fragt, ob du den Kaktus mitnimmst.</p>
        <p class="gross">{lager.einfach ? 'Ab jetzt redest du mit wie jeder andere auch.' : `In ${LAND_NAME[s.land]} kannst du noch in die Opposition oder beraten, anderswo steht dir alles offen: oben unter „Rolle wechseln“.`}</p>
        <button class="knopf" onclick={zu}>Kaktus mitnehmen</button>
      {:else}<Sprung {zu} />{/if}
    </div>
  {/key}
</div>

<style>
  .schleier { position: fixed; }
  .blatt { width: 52rem; max-width: calc(100vw - 25rem); max-height: calc(100vh - 3rem); padding: 1.6rem 2rem; }
  .still { background: #0b1117d9; }
  h2 { font-size: 2rem; line-height: 1.1; margin: 0.2rem 0 0.8rem; }
  .gross { font-size: 1.15rem; line-height: 1.42; margin: 0.5rem 0; }
  .knopf { margin-top: 1.2rem; }
</style>
