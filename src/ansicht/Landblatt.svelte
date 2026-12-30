<script lang="ts">
  import { lager } from './lager.svelte';
  import { AMT_NAME, datum, LAND_NAME, mio, RESSORT_NAME } from './namen';
  import { inhalteJahr } from '../inhalte';
  import { LAND_RAUS, landbild, LAENDER, RESSORTS, UMBILDUNG } from '../regeln/land';
  import { RUECKHALT_KNAPP, WAHL_BW, WAHL_ST } from '../regeln/spiel';
  import type { Ressort } from '../regeln/typen';
  import Quellen from './Quellen.svelte';
  import Regler from './Regler.svelte';
  import Volk from './Volk.svelte';
  /** Das Land, wie du es regierst: Rückhalt, Kasse, Regler und was am Jahresende von dir bleibt */
  const z = $derived(lager.jahr!);
  const l = $derived(lager.blattLand);
  const b = $derived(landbild(z, inhalteJahr, l));
  const gewaehlt = $derived(l === 'st' ? !!z.wahlSt : !!z.wahlBw);
  const angebot = $derived(lager.angebotIn(l));
  const kasse = $derived(b.land.kasse);
  const tage = $derived(b.amt && b.land.seit ? Math.round((Date.parse(z.tag) - Date.parse(b.land.seit)) / 864e5) : 0);
  let tauscht = $state(false);
  function nimmChefsache(r: Ressort) {
    lager.tue({ a: 'amt', amt: 'regierung', ressort: r, ...(l === 'bw' && { gebiet: 'bw' as const }) });
    tauscht = false;
  }
</script>

<div class="wahl" role="group" aria-label="Welches Land?">{#each LAENDER as x (x)}<button class={{ an: x === l }} aria-pressed={x === l} onclick={() => { lager.blattLand = x; tauscht = false; }}>{LAND_NAME[x]}</button>{/each}</div>
<div class="zwei">
  <div>
    {#if !gewaehlt}
      <h3>{LAND_NAME[l]} wählt am {datum(l === 'st' ? WAHL_ST : WAHL_BW).tag}</h3>
      <p>Danach klingelt dein Telefon. Bis dahin kannst du hier nachsehen, wofür das Land sein Geld ausgibt.</p>
    {:else}
      <h3>{b.amt ? AMT_NAME[b.amt] : `Es regieren ${b.regierung.map((p) => lager.partei(p)).join(' und ')}`}</h3>
      <p>{#if b.amt}{b.regierung.map((p) => lager.partei(p)).join(' und ')} regieren.{tage ? ` Du bist seit ${tage} ${tage === 1 ? 'Tag' : 'Tagen'} dabei.` : ' Heute ist dein erster Tag.'}{:else if b.land.raus}Die Koalition hat sich am {datum(b.land.raus).tag} von dir getrennt.{:else}Du hast hier kein Amt.{lager.heuteWeg(l) ? ' Heute hast du eins abgegeben, morgen geht es wieder.' : ''}{/if}</p>
      {#if !b.amt && angebot && z.phase === 'planen'}<button class="knopf nimm" onclick={() => { lager.chefsache = l; lager.blatt = null; }}>{angebot.aemter.includes('regierung') ? 'Das Land regieren' : 'Hier ein Amt annehmen'}</button>{/if}
      {#if b.amt === 'regierung'}
        <div class="stand">
          <div><b>Rückhalt {b.rueckhalt}</b><span class="balken" aria-hidden="true"><i style:width="{b.rueckhalt}%" class={{ rot: b.rueckhalt < RUECKHALT_KNAPP }}></i><s style:left="{LAND_RAUS}%"></s><s style:left="{RUECKHALT_KNAPP}%"></s></span>
            <small>{b.rueckhalt < RUECKHALT_KNAPP ? `Unter ${RUECKHALT_KNAPP} trägt die Koalition nichts mehr mit, was wehtut. Bei ${LAND_RAUS} trennt sie sich von dir.` : `Unter ${RUECKHALT_KNAPP} gibt es Krach, bei ${LAND_RAUS} ist dein Amt weg.`}</small></div>
          <div><b>Chefsache: {b.land.ressort ? RESSORT_NAME[b.land.ressort][0] : 'keine'}</b><small>Was du dazu entscheidest, wirkt stärker.</small>{#if z.phase === 'planen' && !tauscht}<button class="link" onclick={() => (tauscht = true)}>Tauschen, kostet {UMBILDUNG} Rückhalt</button>{/if}
            {#if tauscht}<div class="ressorts">{#each RESSORTS.filter((r) => r !== b.land.ressort) as r (r)}<button onclick={() => nimmChefsache(r)}>{RESSORT_NAME[r][0]}</button>{/each}</div>{/if}</div>
        </div>
      {/if}
    {/if}
    <h3 class="ab">Landeskasse: {kasse ? mio(kasse, true) : 'wie geplant'}</h3>
    <div class="kasse" aria-hidden="true"><i class={{ rot: kasse < 0 }} style:left="{kasse < 0 ? Math.max(0, 50 + (kasse / b.grenze) * 50) : 50}%" style:width="{Math.min(50, (Math.abs(kasse) / b.grenze) * 50)}%"></i><u></u></div>
    <p class="klein skala"><span>−{b.grenze} Mio.: Schluss</span><span>wie in echt</span><span>+{b.grenze} Mio.</span></p>
    <p class="klein">So viel steht das Land besser oder schlechter da als in Wirklichkeit. Steht mehr als die Hälfte des Erlaubten im Minus, kostet das jeden Monat Rückhalt.</p>
    <h3 class="ab">Wofür das Land Geld ausgibt</h3>
    {#key l}<Regler ebene={l} />{/key}
  </div>
  <aside>
    {#if b.volk}
      <h3>Der Bahnhof</h3>
      <Volk v={b.volk.stand} geplant={b.volk.geplant} vorbei={b.volk.vorbei} />
    {/if}
    {#if b.baustellen.length}
      <h3 class={{ ab: b.volk }}>Woran man dich misst</h3>
      {#each b.baustellen as x (x.id)}<div class={['bau', x.wer]}><b>{x.name}</b>{#if x.wer === 'du'}<span>{lager.text(x.text)}.</span>{:else}<span>{x.wer === 'echt' ? 'Noch nichts von dir. In echt: ' : 'Noch offen. In echt: '}{lager.text(x.text)}. <Quellen ids={x.quellen} /></span>{/if}</div>{/each}
    {:else}
      <h3>Was du hier entschieden hast</h3>
      {#each b.beschluesse.slice(-8).reverse() as f, i (f.thema + i)}<div class="bau du"><b>{lager.text(f.titel)}</b><span>{lager.text(f.rueckblick)}.</span></div>{:else}<p>Noch nichts. Fragen aus {LAND_NAME[l]} liegen morgens links, sobald du dorthin schaust.</p>{/each}
    {/if}
  </aside>
</div>

<style>
  .wahl { display: flex; gap: 0.4rem; margin-bottom: 1rem; }
  .wahl button { background: var(--holz); padding: 0.4rem 0.9rem; font-weight: 700; border-radius: 3px; }
  .wahl .an { background: var(--tinte); color: #fff; }
  .zwei { display: grid; grid-template-columns: minmax(0, 1fr) 19rem; gap: 2rem; }
  .zwei > div { min-width: 0; --bis-rechts: 0; }
  h3 { font-size: 1.4rem; line-height: 1.15; }
  .ab { margin-top: 1.4rem; }
  p { line-height: 1.38; margin-top: 0.2rem; }
  .nimm { margin-top: 0.6rem; background: var(--rot); }
  .nimm:hover { background: #a52f1a !important; }
  .stand { display: grid; grid-template-columns: 1.2fr 1fr; gap: 1.4rem; background: var(--holz); padding: 0.7rem 0.9rem; border-radius: 3px; margin-top: 0.7rem; }
  .stand b, .stand small { display: block; }
  .stand small { color: var(--leise); line-height: 1.3; margin-top: 0.15rem; }
  .balken { display: block; position: relative; height: 0.9rem; background: #d3d0c4; margin: 0.3rem 0; }
  .balken i { display: block; height: 100%; background: var(--gruen); transition: width 0.6s; }
  .balken .rot, .kasse .rot { background: var(--rot); }
  .balken s { position: absolute; top: -0.2rem; bottom: -0.2rem; width: 3px; background: var(--tinte); }
  .link { text-decoration: underline; font-weight: 600; margin-top: 0.2rem; }
  .ressorts { display: flex; flex-wrap: wrap; gap: 0.3rem; margin-top: 0.4rem; }
  .ressorts button { background: #fff; border: 2px solid var(--tinte); border-radius: 3px; padding: 0.2rem 0.6rem; font-weight: 600; }
  .kasse { position: relative; height: 1.1rem; background: var(--holz); margin-top: 0.4rem; }
  .kasse i { position: absolute; top: 0; bottom: 0; background: var(--gruen); transition: all 0.6s; }
  .kasse u { position: absolute; left: 50%; top: -0.25rem; bottom: -0.25rem; width: 4px; margin-left: -2px; background: var(--tinte); }
  .skala { display: flex; justify-content: space-between; }
  .bau { border-left: 5px solid #cfc8b4; padding: 0.15rem 0 0.15rem 0.7rem; margin-top: 0.6rem; line-height: 1.33; }
  .bau b, .bau span { display: block; }
  .bau span { color: var(--leise); font-size: 0.95rem; }
  .bau.du { border-color: var(--gruen); }
  .bau.du span { color: inherit; }
  @container (max-width: 46rem) {
    .zwei, .stand { grid-template-columns: 1fr; gap: 1.2rem; }
    .zwei > div { --bis-rechts: 1; }
  }
</style>
