<script lang="ts">
  import { lager } from './lager.svelte';
  import { AMT_NAME, LEVEL_NAME, PARTEI_FARBE, prozent } from './namen';
  import { gruende, LEVEL, LEVEL_START, RUECKHALT_KNAPP, TON_START, tonName } from '../regeln/spiel';
  import { ECHT_BW, ECHT_ST, PARTEIEN } from '../regeln/wahl';
  import type { Partei, Wahlergebnis } from '../regeln/typen';
  const inhalte = $derived(lager.inhalte);
  const z = $derived(lager.z!);
  const quelle = (id: string) => inhalte.quellen.find((q) => q.id === id)!;
  const wahlen = $derived([
    { g: 'bw' as const, n: 'Baden-Württemberg', w: z.wahlBw!, echt: ECHT_BW, r: ['gruen', 'rot'] as Partei[], q: quelle('wahlbw') },
    { g: 'st' as const, n: 'Sachsen-Anhalt', w: z.wahlSt!, echt: ECHT_ST, r: ['schwarz', 'rot'] as Partei[], q: quelle('wahlst') },
  ]);
  /** zeigt statt der Balken, welche Entscheidung welcher Partei half */
  let warum = $state(false);
  const vz = (d: number) => `${d > 0 ? '+' : d < 0 ? '−' : '±'}${komma(Math.abs(d))}`;
  const mein = $derived(lager.einstellungen.partei);
  const gegenEcht = (d: number) => (d ? `${komma(Math.abs(d))} Punkte ${d > 0 ? 'mehr' : 'weniger'} als in echt` : 'genau wie in echt');
  const summe = $derived(LEVEL.reduce((s, k) => s + z.level[k] - LEVEL_START[k], 0));
  const gleich = $derived(wahlen.every((x) => PARTEIEN.every((p) => x.w.werte[p] === x.echt[p])));
  const regiert = (r: Partei[]) => (r.length ? r.map((p) => lager.partei(p)).join(' und ') : 'noch niemand, es wird verhandelt');
  const anders = (w: Wahlergebnis, r: Partei[]) => w.regierung.join() !== r.join();
  const TITEL = $derived(!z.folgen.length ? 'Vier Wochen ohne dich' : gleich && !summe ? 'Genau wie in echt' : wahlen.some((x) => anders(x.w, x.r)) ? 'Das stand so nicht im Geschichtsbuch' : summe >= 0 ? 'Ein bisschen besser als in echt' : 'Ein bisschen schlechter als in echt');
  /** Was du im Amt am Verhandlungstisch hinterlassen hast */
  const werk = $derived(z.amt && z.amt !== 'frei' ? z.folgen.filter((f) => !f.echt && inhalte.themen.find((t) => t.id === f.thema)?.fuer.includes('landesregierung')) : []);
  const HALT = $derived(z.rueckhalt < RUECKHALT_KNAPP ? 'Die Koalition redet nur noch schriftlich miteinander.' : z.rueckhalt < 60 ? 'Die Koalition hält. Man hört sie knirschen.' : 'Die Koalition hält und hat dir das Du angeboten.');
  const ATOM = { moratorium: 'Drei Monate Pause, wie in echt', aus: 'Die alten Reaktoren sind endgültig aus', pruefen: 'Es wird geprüft, abgeschaltet wird nichts' };
</script>

<section class="ende blatt" aria-label="Wahlabend">
  <p class="klein">Sonntag, 27. März 2011, 18 Uhr</p>
  <h1>{TITEL}</h1>
  <div class="umschalter" role="group" aria-label="Was zeigen?">
    <button class={{ an: !warum }} aria-pressed={!warum} onclick={() => (warum = false)}>Ergebnis</button>
    <button class={{ an: warum }} aria-pressed={warum} onclick={() => (warum = true)}>Was hast du bewirkt?</button>
  </div>
  <div class="wahlen">
    {#each wahlen as x (x.n)}
      <div>
        <h2>{x.n}</h2>
        {#if warum}
          {const alle = $derived(gruende(z, x.g))}{const nur = $derived(alle.filter((g) => !g.taten.length && !g.rest))}
          {#each alle.filter((g) => !nur.includes(g)) as g (g.partei)}
            {const mehr = $derived(g.taten.slice(2))}
            <div class="grund"><b><u style:background={PARTEI_FARBE[g.partei]}></u>{lager.partei(g.partei)}<span>{g.gesamt ? vz(g.gesamt) : '±0'}</span></b>
              {#each g.taten.slice(0, 2) as t (t.titel + t.text)}<small>{vz(t.d)} {lager.text(t.titel)}</small>{/each}
              {#if mehr.length}<small>{vz(mehr.reduce((s, t) => s + t.d, 0))} {mehr.length === 1 ? 'durch eine weitere Entscheidung' : `durch ${mehr.length} weitere Entscheidungen`}</small>{/if}
              {#if g.rest}<small>{vz(g.rest)} {g.partei === 'braun' ? 'vergifteter Ton und Liegengebliebenes' : 'Liegengebliebenes'}</small>{/if}
              {#if g.ausgleich}<small>{vz(g.ausgleich)} {x.g === 'bw' && z.atomAntwort !== 'moratorium' ? 'deine Antwort auf Fukushima und der Ausgleich auf 100 %' : 'Ausgleich auf 100 %'}</small>{/if}
            </div>
          {:else}<p>Hier hast du keiner Partei geholfen oder geschadet.</p>{/each}
          {#if nur.length}<p class="nur">{alle.length > nur.length ? 'Nur' : 'Verschoben hat sich trotzdem etwas,'} durch {x.g === 'bw' && z.atomAntwort !== 'moratorium' ? 'die Antwort auf Fukushima und den Ausgleich' : 'den Ausgleich'}: {nur.map((g) => `${lager.partei(g.partei)} ${vz(g.gesamt)}`).join(', ')}</p>{/if}
          <p class="klein">Hinter dem Parteinamen steht der Unterschied zu echt. Gewinnt eine Partei, geben alle anderen nach ihrer Größe etwas ab. Das ist der Ausgleich.</p>
        {:else}
        <div class="kopf klein"><span></span><span></span><span>du</span><span>in echt</span></div>
        {#each PARTEIEN.filter((p) => x.w.werte[p] || x.echt[p]) as p (p)}
          <div class={['zeile', { mein: p === mein }]}><span>{lager.partei(p)}</span><i><u style:width="{x.w.werte[p] / 4.3}%" style:background={PARTEI_FARBE[p]}></u><s style:left="{x.echt[p] / 4.3}%"></s></i><b>{prozent(x.w.werte[p])}</b><span class="klein">{prozent(x.echt[p])}</span></div>
        {/each}
        {#if mein && (x.w.werte[mein] || x.echt[mein])}<p class="deine privat">Deine Partei, {lager.partei(mein)}: {gegenEcht(x.w.werte[mein] - x.echt[mein])}</p>{/if}
        <p><b>Es regiert:</b> {regiert(x.w.regierung)}</p>
        {#if anders(x.w, x.r)}<p class="klein">In echt: {regiert(x.r)}</p>{/if}
        <p class="klein">Echte Zahlen: <a href={x.q.link} target="_blank" rel="noopener noreferrer">{x.q.herausgeber}, {x.q.titel}</a>, abgerufen {x.q.abruf}</p>
        {/if}
      </div>
    {/each}
  </div>
  <div class="unten">
    <div class="lv">
      <h2>Dein Land gegenüber der Wirklichkeit</h2>
      {#each LEVEL as k (k)}{const d = $derived(z.level[k] - LEVEL_START[k])}{#if d}<span class={{ gut: d > 0 }}><i>{d > 0 ? '▲' : '▼'}</i> {LEVEL_NAME[k]} {komma(Math.abs(d))}</span>{/if}{/each}
      {#if LEVEL.every((k) => z.level[k] === LEVEL_START[k])}<p>Kein Unterschied. Du hast entschieden wie in echt.</p>{/if}
    </div>
    <div><h2>Atomkraft</h2><p>{ATOM[z.atomAntwort ?? 'moratorium']}</p><h2 class="ton">Umgangston</h2><p>{tonName(z.ton)}{z.ton === TON_START ? ', wie in echt' : z.ton > TON_START ? ', rauer als in echt' : ', ruhiger als in echt'}</p></div>
  </div>
  {#if z.amt && z.amt !== 'frei'}
    <div class="amt"><h2>Dein Amt in Sachsen-Anhalt: {AMT_NAME[z.amt]}</h2>
      <p>{werk.length ? werk.slice(-4).map((f) => lager.text(f.rueckblick)).join('. ') + '.' : 'Du hast alles gelassen, wie es in echt kam.'}{z.amt === 'regierung' ? ` ${HALT}` : ''}</p>
    </div>
  {/if}
  {#if lager.jahr}<p class="klein schluss">Das war erst März. Der Rest des Jahres hängt daran, was in Berlin passiert.</p>
  <div class="reihe"><button class="knopf" onclick={() => lager.tue({ a: 'weiter' })}>Weiter in den April</button></div>
  {:else}<p class="klein schluss">Hier endet der Testmonat.{lager.baustein('jahr2011') ? ' Das ganze Jahr liegt auf der Startseite.' : ' Weiter geht es noch nicht.'}</p>
  <div class="reihe"><button class="knopf" onclick={() => { lager.z = null; lager.protokoll = null; }}>Noch einmal, anders</button><button class="knopf hell" onclick={() => (lager.testzettel = true)}>Sag uns, was nervt</button></div>{/if}
</section>

<script module lang="ts">
  const komma = (n: number) => (n / 10).toFixed(1).replace('.', ',');
</script>

<style>
  .ende { position: fixed; left: 50%; top: 5.2rem; translate: -50%; width: 68rem; max-width: 95vw; max-height: calc(100vh - 6.5rem); padding: 1.8rem 2.2rem; z-index: 20; }
  h1 { font-size: 2.6rem; line-height: 1.05; margin: 0.2rem 0 1.1rem; }
  h2 { font-size: 1.2rem; margin-bottom: 0.4rem; }
  .wahlen { display: grid; grid-template-columns: 1fr 1fr; gap: 2.4rem; }
  .zeile, .kopf { display: grid; grid-template-columns: 10rem 1fr 3.8rem 3.8rem; gap: 0.6rem; align-items: center; padding: 0.17rem 0; }
  .zeile b, .zeile .klein, .kopf span { text-align: right; }
  .mein { font-weight: 700; background: #f7e36a; box-shadow: 0 0 0 0.2rem #f7e36a; }
  .deine { font-weight: 600; margin-top: 0.4rem; }
  .zeile i { height: 1rem; background: var(--holz); position: relative; }
  .zeile u { display: block; height: 100%; }
  .zeile s { position: absolute; top: -3px; bottom: -3px; width: 3px; background: var(--tinte); outline: 1px solid #fff; }
  .wahlen p { margin-top: 0.5rem; }
  .unten { display: grid; grid-template-columns: 1.6fr 1fr; gap: 2.4rem; margin-top: 1.3rem; border-top: 2px solid var(--holz); padding-top: 1rem; }
  .ton { margin-top: 0.8rem; }
  .umschalter { display: flex; gap: 0.3rem; margin-bottom: 0.8rem; }
  .umschalter button { padding: 0.4rem 1rem; font-weight: 600; background: var(--holz); border-radius: 2px; }
  .umschalter .an { background: var(--tinte); color: #fff; }
  .grund { padding: 0.2rem 0; }
  .grund b { display: flex; align-items: center; gap: 0.5rem; }
  .grund b span { margin-left: auto; }
  .grund u { width: 0.8rem; height: 0.8rem; border-radius: 50%; }
  .grund small { display: block; padding-left: 1.3rem; font-size: 0.95rem; line-height: 1.25; }
  .nur { font-size: 0.95rem; line-height: 1.3; padding: 0.3rem 0; }
  .schluss { margin-top: 0.9rem; }
  .amt { margin-top: 1rem; border-top: 2px solid var(--holz); padding-top: 0.8rem; }
  .amt p { line-height: 1.35; }
  .lv span { display: inline-block; margin-right: 1.3rem; font-weight: 600; color: #b02d17; }
  .lv .gut { color: #1f6b3e; }
  .lv i { font-style: normal; font-size: 0.8rem; }
  .reihe { display: flex; gap: 0.7rem; margin-top: 0.6rem; }
</style>
