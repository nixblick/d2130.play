<script lang="ts">
  import { falle } from './falle';
  import { BAUSTEINE, type Baustein } from '../bausteine';
  import { lager } from './lager.svelte';
  import { AMT_HINWEIS, datum, NAHE_PARTEIEN, NAMEN, NAMEN_ART, JAHR_ROLLE_NAME, type NameId } from './namen';
  import { alsDatei, istJahrProtokoll, liesStand, PLAETZE, VON_SELBST } from './speicher';
  let { zu }: { zu: () => void } = $props();
  const e = $derived(lager.einstellungen);
  let sicher = $state<string | null>(null);
  let datei: HTMLInputElement;
  const merke = () => lager.merkeEinstellungen();
  const stand = (p: string) => lager.staende.find((s) => s.platz === p);
  function lade(p: string) {
    const s = stand(p);
    if (!s) return;
    try {
      lager.setze(liesStand(JSON.stringify(s.protokoll)), s);
      zu();
    } catch (x) {
      lager.sage((x as Error).message);
    }
  }
  function speichere(p: string) {
    if (stand(p) && sicher !== p) {
      sicher = p;
      return;
    }
    sicher = null;
    void lager.speichere(p);
  }
  async function ausDatei() {
    const f = datei.files?.[0];
    datei.value = '';
    if (!f) return;
    try {
      lager.setze(liesStand(f.size > 1_000_000 ? 'x'.repeat(1_000_001) : await f.text()));
      zu();
    } catch (x) {
      lager.sage((x as Error).message);
    }
  }
</script>

<svelte:window onkeydown={(x) => x.key === 'Escape' && zu()} />
<div class="schleier oben">
  <div class="blatt" role="dialog" aria-label="Einstellungen und Spielstände" {@attach falle}>
    <div class="spalten">
      <section>
        <h2>Spielstände</h2>
        <p class="klein">Nach jeder Handlung wird automatisch gespeichert. Alles bleibt auf diesem Rechner.</p>
        {#each [...lager.baustein('jahr2011') ? [VON_SELBST.jahr] : [], VON_SELBST.testmonat, ...PLAETZE] as p (p)}
          {const s = $derived(stand(p))}
          <div class="platz">
            <span><b>{p === 'auto' ? (lager.baustein('jahr2011') ? 'Testmonat, automatisch' : 'Automatisch') : p === 'jahr-auto' ? 'Das ganze Jahr, automatisch' : `Platz ${p}`}</b><small class="klein">{s ? `${datum(s.tag).tag} 2011, ${JAHR_ROLLE_NAME[s.protokoll.rolle]}${!p.endsWith('auto') && lager.baustein('jahr2011') ? (istJahrProtokoll(s.protokoll) ? ', das ganze Jahr' : ', Testmonat') : ''}` : 'leer'}</small></span>
            {#if lager.z && !p.endsWith('auto')}<button class="knopf hell" onclick={() => speichere(p)}>{sicher === p ? 'Überschreiben?' : 'Speichern'}</button>{/if}
            <button class="knopf hell" disabled={!s} onclick={() => lade(p)}>Laden</button>
          </div>
        {/each}
        <div class="reihe">
          {#if lager.protokoll}<button class="knopf hell" onclick={() => alsDatei(lager.jahr ? 'spielstand-d2130-jahr.json' : 'spielstand-d2130.json', JSON.stringify(lager.protokoll))}>Als Datei</button>{/if}
          <button class="knopf hell" onclick={() => datei.click()}>Aus Datei laden</button>
          <input type="file" accept="application/json,.json" hidden bind:this={datei} onchange={ausDatei} />
        </div>
        {#if lager.z?.amt}<p class="klein">Als Datei weitergeben: {AMT_HINWEIS}</p>{/if}
        <h3>Zum Ausprobieren</h3>
        {#each Object.keys(BAUSTEINE) as Baustein[] as b (b)}<label><input type="checkbox" checked={lager.baustein(b)} onchange={(x) => lager.setzeBaustein(b, x.currentTarget.checked)} /> {BAUSTEINE[b].name}</label>{/each}
      </section>
      <section>
        <h2>Einstellungen</h2>
        <label>Ansicht <select value={e.ansicht === 'einfach' ? 'einfach' : 'alles'} onchange={(x) => lager.setzeAnsicht(x.currentTarget.value as 'einfach')}><option value="einfach">Einfach, nur das Nötige</option><option value="alles">Alles, mit jedem Knopf</option></select></label>
        <label>Grafik <select bind:value={e.stufe} onchange={() => { e.gewaehlt = true; merke(); }}><option value="hoch">Hoch, alles bewegt sich</option><option value="mittel">Mittel</option><option value="sparsam">Sparsam, für alte Rechner</option></select></label>
        <label>Schrift <select bind:value={e.schrift} onchange={merke}><option value={1}>Normal</option><option value={1.08}>Größer</option><option value={1.16}>Groß</option></select></label>
        <label><input type="checkbox" bind:checked={e.ton} onchange={merke} /> Geräusche</label>
        <label><input type="checkbox" bind:checked={e.wenigerMeldungen} onchange={merke} /> Weniger Meldungen am Handy</label>
        <label><input type="checkbox" bind:checked={e.wenigerBewegung} onchange={merke} /> Weniger Bewegung</label>
        <label>Partei, der du dich nah fühlst <select bind:value={e.partei} onchange={merke}><option value={null}>Keine</option>{#each NAHE_PARTEIEN as p (p)}<option value={p}>{lager.partei(p)}</option>{/each}</select></label>
        <h3>Eigene Namen</h3>
        <p class="klein">Leer lassen heißt: Name wie im Spiel. Deine Namen bleiben auf diesem Rechner und stehen nicht im Spielstand.</p>
        <div class="namen">
          {#each Object.keys(NAMEN) as NameId[] as k (k)}<label><span>{NAMEN_ART[k]}</span><input maxlength="24" placeholder={NAMEN[k]} bind:value={e.namen[k]} onchange={merke} /></label>{/each}
        </div>
      </section>
    </div>
    <div class="reihe ende">
      <button class="knopf" onclick={zu}>{lager.z ? 'Zurück ins Spiel' : 'Fertig'}</button>
      {#if lager.z}<button class="knopf hell" onclick={() => { zu(); lager.verlasse(); }}>Zum Startbildschirm</button>{/if}
    </div>
    <p class="klein karte-q">Kartendaten: © OpenStreetMap-Mitwirkende (ODbL), Natural Earth, EOxCloudless 2016 by EOX IT Services GmbH mit veränderten Copernicus-Sentinel-Daten 2016 (CC BY 4.0), Höhen aus Terrain Tiles (EU-DEM: hergestellt mit Copernicus-Daten, gefördert von der Europäischen Union; SRTM und GMTED2010: U.S. Geological Survey; ETOPO1: NOAA), Global Power Plant Database (WRI, CC BY 4.0). Flugstrecken 2010: © Statistisches Bundesamt (Destatis), vereinfacht dargestellt. Pendler 2013: © Statistik der Bundesagentur für Arbeit, eigene Auswahl. Schrift: Barlow (SIL OFL 1.1)</p>
  </div>
</div>

<style>
  .oben { position: fixed; z-index: 40; }
  .blatt { width: 62rem; max-width: 94vw; padding: 1.8rem 2rem; }
  .spalten { display: grid; grid-template-columns: 1fr 1fr; gap: 2.2rem; }
  h2 { font-size: 1.5rem; margin-bottom: 0.4rem; }
  h3 { margin-top: 1.1rem; }
  .platz { display: flex; gap: 0.5rem; align-items: center; border-top: 2px solid var(--holz); padding: 0.5rem 0; }
  .platz span { flex: 1; }
  .platz small { display: block; }
  .platz .knopf { padding: 0.4rem 0.8rem; font-size: 0.93rem; }
  .reihe { display: flex; gap: 0.6rem; margin-top: 0.9rem; }
  /* Bleibt am unteren Rand stehen, auch wenn das Blatt länger ist als das Fenster */
  .ende { position: sticky; bottom: 0; z-index: 1; background: var(--papier); border-top: 2px solid var(--holz); padding: 0.9rem 0; }
  section > label { display: flex; align-items: center; gap: 0.5rem; padding: 0.3rem 0; }
  select, .namen input { background: #fff; border: 2px solid #cfc8b4; border-radius: 3px; padding: 0.35rem 0.5rem; }
  .namen { display: grid; grid-template-columns: 1fr 1fr; gap: 0.4rem 0.8rem; margin-top: 0.4rem; }
  .namen span { display: block; font-size: 0.88rem; }
  .namen input { width: 100%; }
  input[type='checkbox'] { width: 1.1rem; height: 1.1rem; }
  .karte-q { margin-top: 0.9rem; font-size: 0.78rem; }
</style>
