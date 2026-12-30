<script lang="ts">
  import { onDestroy } from 'svelte';
  import { lager } from './lager.svelte';
  import { mio, mrd } from './namen';
  import { freiText, jahrText } from './zukunft-text';
  import { bitcoinWert } from '../regeln/bitcoin';
  import { zukunft, type Uebrig } from '../regeln/zukunft';
  import type { JZ } from '../regeln/jahr-kern';
  import type { EtatEbene } from '../regeln/jahr-typen';
  import Quellen from './Quellen.svelte';
  /** Zehn Jahre im Schnelldurchlauf. Auf dem Blatt rechnet es mit, während du schiebst. `ende`: im Schlussbild, dort löst sich auch die Kaffeekasse auf */
  let { ebene, danach = null, ende = false }: { ebene: EtatEbene; danach?: JZ | null; ende?: boolean } = $props();
  const REGEL: [Uebrig, string, string][] = [
    ['tilgen', 'Alles abzahlen', 'Weniger Schulden, weniger Zinsen, nächstes Jahr wieder mehr zum Abzahlen.'],
    ['halb', 'Halb abzahlen, halb Sonne und Wind', 'Jeder Euro in Sonne und Wind ist nach fünf Jahren wieder da und bringt danach weiter Geld.'],
    ['sonne', 'Erst Sonne und Wind, ab 2017 abzahlen', 'Fünf Jahre bauen, dann mit dem gesparten Strom die Schulden zahlen.'],
  ];
  let uebrig = $state<Uebrig>('tilgen');
  let i = $state(9);
  const z = $derived(danach ?? lager.jahr!);
  const f = $derived(zukunft(z, lager.reg, ebene, uebrig));
  const j = $derived(f.jahre[i]!);
  const mal = $derived([Math.max(1, ...f.jahre.map((x) => x.echt - x.schulden)), Math.max(1, ...f.jahre.map((x) => x.schulden - x.echt))] as const);
  /** Wie viel Platz oben und unten: Geht alles nach oben, steht unten kein leeres Feld */
  const hoehe = $derived.by(() => { const l = f.jahre.map((x) => x.echt - x.schulden), auf = Math.max(0, ...l), ab = Math.max(0, ...l.map((x) => -x)), alles = Math.max(1, auf + ab); return [Math.max(0.4, (auf / alles) * 8), Math.max(0.4, (ab / alles) * 8)] as const; });
  const muenzen = $derived(ende && z.jahr.bitcoin?.ebene === ebene ? z.jahr.bitcoin : null);
  const euro = (n: number) => (n >= 1e6 ? mio(Math.round(n / 1e6)) : `${String(n).replace(/\B(?=(\d{3})+$)/g, '.')} Euro`);
  let uhr: ReturnType<typeof setInterval> | undefined = $state();
  const halt = () => { clearInterval(uhr); uhr = undefined; };
  function ab() {
    if (uhr) return halt();
    i = 0;
    uhr = setInterval(() => (i < 9 ? i++ : halt()), 1100);
  }
  onDestroy(halt);
</script>

<section class="zukunft" aria-label="Blick bis 2021">
  <div class="kopf"><h3>Und wenn das zehn Jahre so weiterläuft?</h3><button class="knopf hell" onclick={ab}>{uhr ? 'Anhalten' : 'Abspielen'}</button></div>
  <div class="regel" role="group" aria-label="Was machst du mit dem, was übrig bleibt?"><span>Was übrig bleibt:</span>{#each REGEL as [id, name] (id)}<button class={{ an: id === uebrig }} aria-pressed={id === uebrig} onclick={() => (uebrig = id)}>{name}</button>{/each}</div>
  <p class="klein">{REGEL.find(([id]) => id === uebrig)![2]}</p>
  <div class="jahre" style:--auf="{hoehe[0]}rem" style:--ab="{hoehe[1]}rem">
    {#each f.jahre as x, n (x.jahr)}
      {const d = $derived(x.echt - x.schulden)}
      <button class={{ an: n === i }} aria-pressed={n === i} aria-label="{x.jahr}: {d >= 0 ? `${mio(d)} weniger` : `${mio(-d)} mehr`} Schulden als in echt" onclick={() => { halt(); i = n; }}>
        <span class="auf"><i style:height="{d > 0 ? (d / mal[0]) * 100 : 0}%"></i></span><span class="unter"><i style:height="{d < 0 ? (-d / mal[1]) * 100 : 0}%"></i></span><time>{x.jahr}</time>
      </button>
    {/each}
  </div>
  <p class="klein achse"><span class="g">nach oben: weniger Schulden als in echt</span><span class="s">nach unten: mehr</span></p>
  <p class="satz"><b>{j.jahr}.</b> {jahrText(f, i)}</p>
  <div class="drei">
    <p><small>Schulden</small><b>{mrd(j.schulden)}</b><small>in echt {mrd(j.echt)}*</small></p>
    <p><small>Zinsen in diesem Jahr</small><b>{mio(j.zinslast)}</b><small>{j.zinslast === j.zinslastEcht ? 'wie in echt' : mio(j.zinslast - j.zinslastEcht, true)}</small></p>
    <p><small>{j.netto < 0 ? 'Fehlt in diesem Jahr' : 'Übrig in diesem Jahr'}</small><b class={j.netto < 0 ? 'schlecht' : j.netto > 0 ? 'gut' : ''}>{mio(Math.abs(j.netto))}</b><small>{j.ertrag ? `davon ${mio(j.ertrag, true)} aus dem, was gewachsen ist` : 'gewachsen ist noch nichts'}</small></p>
  </div>
  <p class="ziel"><b>2021:</b> {freiText(f)}</p>
  {#if muenzen}
    <div class="btc">
      {#if muenzen.verkauft}<p><b>Die Kaffeekasse.</b> Aus {euro(muenzen.euro)} wurden {euro(muenzen.verkauft.euro)}, verkauft noch 2011. {muenzen.verkauft.euro > muenzen.euro ? 'Ein gutes Geschäft.' : 'Der Rechnungshof hat es kommen sehen.'} 2021 wären es {euro(bitcoinWert(muenzen.muenzen, lager.reg.geld.bitcoin.jahre[2021]!))} gewesen. Der Praktikant, der abgeraten hat, spricht nicht mehr mit euch.</p>
      {:else}<p><b>Die Kaffeekasse, {j.jahr}:</b> {euro(muenzen.euro)} in Bitcoin sind jetzt <b class="gross">{euro(j.bitcoin)}</b> wert. {j.jahr < 2013 ? 'Niemand fragt danach.' : j.jahr < 2017 ? 'Der Zettel mit dem Passwort klebt noch unter der Kaffeemaschine.' : j.jahr < 2021 ? 'Der Rechnungshof hat sein Gutachten von 2011 still zurückgezogen.' : 'Die Kaffeemaschine steht jetzt im Museum, unter Glas.'}</p>{/if}
      <p class="klein">Echter Kurs zum Jahresende: <Quellen ids={lager.reg.geld.bitcoin.quellen} />. Das ist ein Scherz und kein Tipp: 2011 wusste das niemand, und zwischendurch war mehrmals mehr als die Hälfte weg.</p>
    </div>
  {/if}
  <p class="klein">* Annahme: Ohne dich bleibt {ebene === 'bund' ? 'der Bund auf seinem Weg und macht ab 2015 keine neuen Schulden' : 'das Land nach 2011 bei seinem Plan und macht keine neuen Schulden'}. Was Schulen, Steuerprüfer, Sonne und Wind später zurückbringen, ist Spielannahme, und zwar eine zuversichtliche.</p>
</section>

<style>
  .zukunft { border: 3px solid var(--holz); border-radius: 3px; padding: 0.9rem 1rem; margin-top: 1.4rem; background: #fff; }
  .kopf { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
  .kopf .knopf { padding: 0.35rem 0.9rem; flex: none; }
  h3 { font-size: 1.3rem; line-height: 1.15; }
  .regel { display: flex; flex-wrap: wrap; gap: 0.35rem; align-items: center; margin: 0.6rem 0 0.3rem; }
  .regel span { font-weight: 600; margin-right: 0.2rem; }
  .regel button { background: var(--holz); border-radius: 3px; padding: 0.3rem 0.7rem; font-weight: 600; }
  .regel .an { background: var(--tinte); color: #fff; }
  .jahre { display: grid; grid-template-columns: repeat(10, 1fr); gap: 0.3rem; margin-top: 0.6rem; }
  .jahre button { display: grid; grid-template-rows: var(--auf) var(--ab) auto; border-radius: 3px; }
  .jahre .an { background: #fff0b3; }
  .auf, .unter { display: flex; justify-content: center; }
  .auf { align-items: end; border-bottom: 2px solid var(--tinte); }
  .jahre i { width: 62%; transition: height 0.4s; }
  .auf i { background: var(--gruen); }
  .unter i { background: var(--rot); }
  time { text-align: center; font-weight: 600; font-size: 0.92rem; padding: 0.15rem 0; }
  .achse { display: flex; justify-content: space-between; }
  .g { color: #1f6b3e; }
  .s { color: #b02d17; }
  .satz { margin: 0.6rem 0; font-size: 1.1rem; line-height: 1.35; min-height: 2.7em; }
  .drei { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.8rem; background: var(--holz); padding: 0.6rem 0.8rem; border-radius: 3px; }
  .drei p { line-height: 1.2; margin: 0; }
  .drei small { display: block; color: var(--leise); }
  .drei b { font-size: 1.2rem; }
  .gut { color: #1f6b3e; }
  .schlecht { color: #b02d17; }
  .ziel { margin: 0.7rem 0 0.4rem; font-size: 1.1rem; }
  .btc { border-left: 5px solid #f2c30f; padding: 0.3rem 0 0.3rem 0.8rem; margin: 0.6rem 0; line-height: 1.38; }
  .gross { font-size: 1.35rem; white-space: nowrap; }
  @container (max-width: 34rem) { .drei { grid-template-columns: 1fr; } time { font-size: 0.75rem; } }
</style>
