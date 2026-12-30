<script lang="ts">
  import { lager } from './lager.svelte';
  import { PARTEI_FARBE, prozent } from './namen';
  import { landWert, spanne, WERTE, type FilterId } from '../inhalte/laender';
  import { ECHT_BW, ECHT_ST, PARTEIEN, verschiebe } from '../regeln/wahl';
  const inhalte = $derived(lager.inhalte);
  const z = $derived(lager.z!);
  const wert = $derived(WERTE.find((w) => w.id === lager.filter));
  const quelle = (id: string) => inhalte.quellen.find((q) => q.id === id)!;
  const LISTE: [FilterId | null, string][] = [[null, 'Landschaft'], ['regierung', 'Wer regiert'], ...(lager.jahr ? [['aerger', 'Ärger über dich'] as [FilterId, string]] : []), ...WERTE.map((w): [FilterId, string] => [w.id, w.name])];
  /** Baustein „landkarte“: was auf der Karte zu sehen ist, und woher es kommt */
  const MEHR: Partial<Record<FilterId | 'landschaft', [string, string[]]>> = {
    landschaft: ['Flugzeuge: die zehn häufigsten Strecken 2010, eins je 330.000 Fluggäste im Jahr. Züge: eine Auswahl der Fernlinien von 2011, ihre Zahl ist Spielannahme.', ['k-fluege', 'k-zuege']],
    regierung: ['Fläche und Fahne in den Farben aller Parteien, die im Land regieren. Die führende steht oben, wie in der Fahne.', lager.jahr ? ['l-regierung', 'l-rlp', 'l-berlin'] : ['l-regierung']],
    arbeit: ['Bänder: wer in einem anderen Land arbeitet. Morgens hin, abends zurück. Ab 20.000 Menschen, Juni 2013, frühere Zahlen sind nicht mehr abrufbar.', ['k-pendler']],
    co2: ['Kohle ist der Grund für die dunklen Länder: Standorte ab 500 MW, enge Nachbarn als eins. Wind, Solar und Atom stoßen im Betrieb kein CO₂ aus. Ein Windrad steht hier für 720 MW, ein Solarfeld für 510 MW.', ['k-kraftwerke']],
    solar: ['Ein Feld steht für 170 MW, der Platz ist ausgedacht. Dazu die Atomkraftwerke an ihrem echten Platz.', ['k-kraftwerke']],
    wind: ['Ein Windrad steht für 240 MW, der Platz ist ausgedacht. Dazu die Atomkraftwerke an ihrem echten Platz.', ['k-kraftwerke']],
  };
  const mehr = $derived(lager.neueKarte ? MEHR[lager.filter ?? 'landschaft'] : undefined);
  const land = $derived(lager.land);
  const regiert = $derived(land ? lager.regierung(land) : []);
  /** In den beiden Wahlländern: Umfrage oder Ergebnis mit deinem Einfluss */
  const wahl = $derived.by(() => {
    if (land !== 'Baden-Württemberg' && land !== 'Sachsen-Anhalt') return null;
    const st = land === 'Sachsen-Anhalt', echt = st ? ECHT_ST : ECHT_BW, fertig = st ? z.wahlSt : z.wahlBw;
    const w = lager.zeigeEcht ? echt : (fertig?.werte ?? verschiebe(echt, st ? z.st : z.bw));
    return { fertig: !!fertig, zeilen: PARTEIEN.filter((p) => p !== 'andere' && w[p] > 0).map((p) => ({ p, w: w[p], d: w[p] - echt[p] })) };
  });
  const komma = (n: number) => (Math.abs(n) / 10).toFixed(1).replace('.', ',');
</script>

{#snippet links(ids: string[])}{#each ids as id, i (id)}{i ? ', ' : ''}<a href={quelle(id).link} target="_blank" rel="noopener noreferrer" title="{quelle(id).titel}, abgerufen {quelle(id).abruf}">{quelle(id).herausgeber}</a>{/each}{/snippet}
<section class={['filter karte', { abends: z.phase === 'abend' }]} aria-label="Was zeigt die Karte?">
  <h3>Karte zeigt</h3>
  {#each LISTE as [id, name] (name)}<button class={{ an: lager.filter === id }} aria-pressed={lager.filter === id} onclick={() => lager.setzeFilter(id)}>{name}</button>{/each}
</section>
{#if wert}
  {const [von, bis] = $derived(spanne(wert))}
  <div class={['legende karte', { neu: lager.neueKarte }]}>
    <i style:background="linear-gradient(90deg, {wert.farben[0]}, {wert.farben[1]})"></i>
    <span>{wert.zeige(von)}</span><span>{wert.zeige(bis)}</span>
    <p>{wert.kurz}. {wert.stand}, echte Zahlen: <a href={quelle(wert.quelle).link} target="_blank" rel="noopener noreferrer">{quelle(wert.quelle).herausgeber}</a></p>
    {#if mehr}<p>{mehr[0]} {@render links(mehr[1])}</p>{/if}
  </div>
{:else if lager.filter === 'aerger'}
  <div class={['legende karte', { neu: lager.neueKarte }]}><i style:background="linear-gradient(90deg, #e9e6dc, #f6dfc3, #e8743a 60%, #c8201a 62%)"></i><span>ruhig</span><span>ab 30 rot</span><p>Wie sehr deine Beschlüsse ein Land treffen. Ein rotes Land kostet die Regierung bei Abstimmungen eine Stimme. Spielannahme.</p></div>
{:else if mehr}
  <div class="legende karte neu"><p>{mehr[0]} {@render links(mehr[1])}</p></div>
{:else if lager.filter === 'regierung'}
  <div class="legende karte"><p>Farbe der Partei, die das Land führt. Punkte: alle, die mitregieren. <a href={quelle('l-regierung').link} target="_blank" rel="noopener noreferrer">{quelle('l-regierung').herausgeber}</a></p></div>
{/if}

{#if land}
  <section class="land karte" aria-label={land}>
    <div class="kopf"><h2>{land}</h2><button onclick={() => (lager.land = null)} aria-label="Landeskarte schließen">Schließen</button></div>
    <p class="reg">{#each regiert as p (p)}<u style:background={PARTEI_FARBE[p]}></u>{/each}{regiert.length ? regiert.map((p) => lager.partei(p)).join(', ') : 'Regierung wird verhandelt'}</p>
    <table>
      <thead><tr><th>Echte Werte</th><th>hier</th><th>Bund</th></tr></thead>
      <tbody>
        {#each WERTE as w (w.id)}
          <tr class={{ an: lager.filter === w.id }}><td>{w.name}</td><td>{w.zeige(landWert(land, w.id))}</td><td>{w.summe ? `${Math.round((landWert(land, w.id) / w.bund) * 100)} % davon` : w.zeige(w.bund)}</td></tr>
        {/each}
      </tbody>
    </table>
    {#if wahl}
      <h3>{wahl.fertig ? 'So wurde gewählt' : 'Wenn heute Wahl wäre'}</h3>
      {#each wahl.zeilen as { p, w, d } (p)}
        <div class={['partei', { mein: p === lager.einstellungen.partei }]}><u style:background={PARTEI_FARBE[p]}></u><span>{lager.partei(p)}</span><b>{prozent(w)}</b><em class={{ gut: d > 0 }}>{d ? `${d > 0 ? '+' : '−'}${komma(d)}` : ''}</em></div>
      {/each}
      <p class="klein">Rechts: dein Einfluss gegenüber echt.</p>
    {/if}
  </section>
{/if}

<style>
  .filter { position: fixed; left: 19.4rem; top: calc(var(--oben) + 0.8rem); width: 10.6rem; padding: 0.45rem; z-index: 4; display: grid; }
  h3 { font-size: 0.93rem; font-weight: 600; color: var(--leise); padding: 0 0.4rem 0.2rem; }
  .abends { left: 23.4rem; }
  .filter button { padding: 0.24rem 0.5rem; font-size: 0.95rem; font-weight: 600; border-radius: 2px; }
  .filter button:hover { background: var(--holz); }
  .filter .an { background: var(--tinte) !important; color: #fff; }
  .legende { position: fixed; right: 23.6rem; bottom: max(15.6rem, calc(var(--plan, 0px) + 1.8rem)); width: 13rem; z-index: 3; display: grid; grid-template-columns: 1fr auto; font-size: 0.85rem; line-height: 1.25; padding: 0.55rem 0.7rem; }
  /* Unten links über Frankreich, dort verdeckt sie Deutschland nicht */
  .legende.neu { right: auto; left: 19.4rem; bottom: calc(var(--plan, 0px) + 1.7rem); width: 12.6rem; font-size: 0.8rem; line-height: 1.22; }
  .abends ~ .legende.neu { left: 23.4rem; }
  .legende i { grid-column: 1/3; height: 0.7rem; margin-bottom: 0.15rem; }
  .legende p { grid-column: 1/3; margin-top: 0.2rem; }
  .land { position: fixed; right: 23.6rem; top: calc(var(--oben) + 0.8rem); width: 18.6rem; padding: 0.7rem 0.85rem 0.8rem; z-index: 4; max-height: calc(100vh - 0.8rem - max(14.8rem, calc(var(--plan, 0px) + 1.8rem)) - var(--oben)); overflow-y: auto; }
  /* Hier rutscht die Leiste mit Akku und Beliebtheit in die zweite Zeile */
  .kopf { display: flex; justify-content: space-between; align-items: start; gap: 0.6rem; }
  h2 { font-size: 1.2rem; line-height: 1.15; }
  .kopf button { font-size: 0.85rem; text-decoration: underline; }
  .reg { font-size: 0.92rem; margin: 0.2rem 0 0.5rem; line-height: 1.25; }
  u { display: inline-block; width: 0.7rem; height: 0.7rem; border-radius: 50%; margin-right: 0.3rem; }
  table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
  th { font-weight: 600; color: var(--leise); font-size: 0.82rem; }
  th, td { text-align: right; padding: 0.13rem 0.2rem; white-space: nowrap; }
  th:first-child, td:first-child { text-align: left; }
  td:nth-child(2) { font-weight: 700; }
  tr.an { background: var(--holz); }
  .land h3 { padding: 0.55rem 0 0.15rem; }
  .partei { display: grid; grid-template-columns: 1rem 1fr auto 2.4rem; align-items: center; font-size: 0.9rem; line-height: 1.35; }
  .partei b { text-align: right; }
  .partei em { font-style: normal; font-weight: 700; text-align: right; color: #b0301a; }
  .partei em.gut { color: #1f6b3a; }
  .mein { background: #f7e36a; box-shadow: 0 0 0 0.15rem #f7e36a; }
</style>
