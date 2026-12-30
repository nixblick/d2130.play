<script lang="ts">
  import { BAUSTEINE, type Baustein } from '../bausteine';
  import { lager } from './lager.svelte';
  import { NAHE_PARTEIEN, NAMEN, NAMEN_ART, type NameId } from './namen';
  import Umschalter from './Umschalter.svelte';
  /** Eine Seite im Menü. Gilt sofort, bestätigen muss man nichts */
  const e = $derived(lager.einstellungen);
  const merke = () => lager.merkeEinstellungen();
</script>

<div class="spalten">
  <section>
    <h3 class="erst">Wie viel willst du sehen?</h3>
    <Umschalter />
    <h3>Bild und Ton</h3>
    <label>Grafik <select bind:value={e.stufe} onchange={() => { e.gewaehlt = true; merke(); }}><option value="hoch">Hoch, alles bewegt sich</option><option value="mittel">Mittel</option><option value="sparsam">Sparsam, für alte Rechner</option></select></label>
    <label>Schrift <select bind:value={e.schrift} onchange={merke}><option value={1}>Normal</option><option value={1.08}>Größer</option><option value={1.16}>Groß</option></select></label>
    <label><input type="checkbox" bind:checked={e.ton} onchange={merke} /> Geräusche</label>
    <label><input type="checkbox" bind:checked={e.wenigerMeldungen} onchange={merke} /> Weniger Meldungen am Handy</label>
    <label><input type="checkbox" bind:checked={e.wenigerBewegung} onchange={merke} /> Weniger Bewegung</label>
    <label>Partei, der du dich nah fühlst <select bind:value={e.partei} onchange={merke}><option value={null}>Keine</option>{#each NAHE_PARTEIEN as p (p)}<option value={p}>{lager.partei(p)}</option>{/each}</select></label>
  </section>
  <section>
    <h3 class="erst">Eigene Namen</h3>
    <p class="klein">Leer lassen heißt: Name wie im Spiel. Deine Namen bleiben auf diesem Rechner und stehen nicht im Spielstand.</p>
    <div class="namen">
      {#each Object.keys(NAMEN) as NameId[] as k (k)}<label><span>{NAMEN_ART[k]}</span><input maxlength="24" placeholder={NAMEN[k]} bind:value={e.namen[k]} onchange={merke} /></label>{/each}
    </div>
    <h3>Zum Ausprobieren</h3>
    {#each Object.keys(BAUSTEINE) as Baustein[] as b (b)}<label><input type="checkbox" checked={lager.baustein(b)} onchange={(x) => lager.setzeBaustein(b, x.currentTarget.checked)} /> {BAUSTEINE[b].name}</label>{/each}
  </section>
</div>
<p class="klein karte-q">Kartendaten: © OpenStreetMap-Mitwirkende (ODbL), Natural Earth, EOxCloudless 2016 by EOX IT Services GmbH mit veränderten Copernicus-Sentinel-Daten 2016 (CC BY 4.0), Höhen aus Terrain Tiles (EU-DEM: hergestellt mit Copernicus-Daten, gefördert von der Europäischen Union; SRTM und GMTED2010: U.S. Geological Survey; ETOPO1: NOAA), Global Power Plant Database (WRI, CC BY 4.0). Flugstrecken 2010: © Statistisches Bundesamt (Destatis), vereinfacht dargestellt. Pendler 2013: © Statistik der Bundesagentur für Arbeit, eigene Auswahl. Schrift: Barlow (SIL OFL 1.1)</p>

<style>
  .spalten { display: grid; grid-template-columns: 1fr 1fr; gap: 2.2rem; }
  h3 { margin: 1.1rem 0 0.4rem; }
  .erst { margin-top: 0; }
  section > label { display: flex; align-items: center; gap: 0.5rem; padding: 0.3rem 0; }
  select, .namen input { background: #fff; border: 2px solid #cfc8b4; border-radius: 3px; padding: 0.35rem 0.5rem; }
  .namen { display: grid; grid-template-columns: 1fr 1fr; gap: 0.4rem 0.8rem; margin-top: 0.4rem; }
  .namen span { display: block; font-size: 0.88rem; }
  .namen input { width: 100%; }
  input[type='checkbox'] { width: 1.1rem; height: 1.1rem; }
  .karte-q { margin-top: 0.9rem; font-size: 0.78rem; }
</style>
