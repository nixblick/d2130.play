<script lang="ts">
  import { lager } from './lager.svelte';
  import { LAND_NAME, mio, mrd } from './namen';
  import { prozentText } from './hebel';
  import { leer, probeEtat } from './vorschau';
  import { ANTRAG, etatStand } from '../regeln/etat';
  import { blatt } from '../regeln/jahr-geld';
  import type { EtatEbene, EtatPosten, Zahlen } from '../regeln/jahr-typen';
  import Beschluss from './Beschluss.svelte';
  import Effekt from './Effekt.svelte';
  import Quellen from './Quellen.svelte';
  import { holz } from './ton';
  /** Der Haushalt zum Drehen, im Bund und im Land. Was du schiebst, gilt erst mit „Beschließen“ */
  let { ebene }: { ebene: EtatEbene } = $props();
  const reg = lager.reg;
  const z = $derived(lager.jahr!);
  const etat = $derived(reg.etats[ebene]);
  let plan = $state<Zahlen>({});
  const steht = (p: EtatPosten) => plan[p.id] ?? etatStand(z, ebene, p.id);
  const neu = $derived(Object.fromEntries(Object.entries(plan).filter(([id, v]) => etatStand(z, ebene, id) !== v)));
  const anzahl = $derived(Object.keys(neu).length);
  const probe = $derived(anzahl ? probeEtat(z, ebene, neu) : null);
  const antrag = $derived(ebene !== 'bund' && lager.amt?.land === ebene && lager.amt.amt !== 'regierung' ? lager.amt.amt : null);
  /** Darf hier überhaupt jemand wie du drehen? Der Grund steht über den Reglern, nicht erst nach dem Schieben */
  const amt = $derived(ebene === 'bund' ? z.jahr.bund === 'regierung' : lager.amt?.land === ebene);
  const GRUPPE = $derived<[EtatPosten['art'], string, string][]>([
    ['aufgabe', 'Aufgaben', 'Hier arbeiten Menschen. Mehr oder weniger geht, alles streichen nicht.'],
    ['zuschuss', ebene === 'bund' ? 'Zuschuss für Vereine' : 'Subventionen und Zuschüsse', ebene === 'bund' ? 'Alle anderen Subventionen des Bundes liegen unter „Subventionen“.' : 'Geld für bestimmte Leute, Firmen oder Vereine. Hier kann auch alles weg.'],
    ['fest', 'Fest', 'Verträge, Zinsen, Gesetze. Daran dreht niemand.'],
  ]);
  const setze = (p: EtatPosten, pct: number) => { plan = { ...plan, [p.id]: pct }; };
  function beschliesse() {
    if (!lager.tue({ a: 'etat', ebene, plan: neu })) return;
    holz();
    plan = {};
    lager.sage(antrag ? 'Dein Antrag ist durch.' : 'Beschlossen. Der Haushalt ist geändert.');
  }
  const wort = $derived.by(() => {
    if (!probe) return '';
    const { geld, e } = probe, partner = Object.values(e?.partner ?? {}).reduce((s, v) => s + v, 0);
    // Im Bund haben Partner und Gruppen eine Meinung, im Land die Koalition und die Leute
    const rueckhalt = probe.rueckhalt + (ebene === 'bund' ? partner : 0), beliebt = probe.beliebt + (ebene === 'bund' ? Object.values(e?.gruppen ?? {}).reduce((s, v) => s + v, 0) : 0);
    if (e?.krach.length) return 'Das gibt Krach. Jemand hat schon den Mantel in der Hand.';
    if (geld < 0) return rueckhalt > 0 || beliebt > 0 ? 'Alle nicken. Nur im Finanzressort ist es sehr still.' : 'Kostet Geld. Der Beifall kommt später, vielleicht.';
    if (geld > 0) return rueckhalt < 0 || beliebt < 0 ? 'Die Kasse freut sich, sonst eher niemand.' : 'Gespart, und keiner hat gerufen. Das ist selten.';
    return 'Geht genau auf. Irgendwer prüft es zweimal nach.';
  });
  const schulden = $derived(ebene === 'bund' ? [blatt(z, reg).schulden2012, probe?.danach ? blatt(probe.danach, reg).schulden2012 : null] : null);
  const wieviel = (v: number) => `${v > 0 ? '+' : '−'}${Math.abs(v)}`;
</script>

<div class="regler">
  {#if !amt}<p class="hinweis">{ebene === 'bund' ? 'Nur ansehen: Drehen darf hier das Regierungsteam. Von außen machst du Druck, unter „Subventionen“ und „Steuern“.' : `Nur ansehen: Drehen darf, wer in ${LAND_NAME[ebene]} ein Amt hat.`}</p>
  {:else if antrag}<p class="hinweis">Du regierst nicht, aber du kannst einen Antrag stellen: einen Regler, eine Stufe, einmal im Monat. Kostet {ANTRAG.akku} Akku, und du musst bei mindestens {ANTRAG.beliebt[antrag]} Beliebtheit stehen.</p>{/if}
  {#each GRUPPE as [art, titel, was] (art)}
    {const posten = $derived(etat.posten.filter((p) => p.art === art))}
    {#if posten.length}
      <h4>{titel}</h4><p class="klein">{was}</p>
      {#each posten as p (p.id)}
        {const stufen = $derived(p.stufen ?? [])}
        {const pct = $derived(steht(p))}
        <div class={['r', { neu: p.id in neu, anders: pct !== 0 }]} data-regler={p.id}>
          <div class="n"><b>{p.name}</b><small>{pct > 0 ? p.dagegen : p.dafuer}</small></div>
          {#if stufen.length}
            <div class="s">
              <input type="range" min="0" max={stufen.length - 1} step="1" value={stufen.indexOf(pct)} disabled={!amt} aria-label={p.name} aria-valuetext={prozentText(pct)} oninput={(e) => setze(p, stufen[Number(e.currentTarget.value)]!)} />
              <span class="striche" aria-hidden="true">{#each stufen as s (s)}<i class={{ null: s === 0 }}></i>{/each}</span>
            </div>
            <div class="w"><b>{mio(Math.round(p.betrag * (1 + pct / 100)))}{p.herkunft ? '*' : ''}</b><small>{prozentText(pct)}</small></div>
            {#if art === 'zuschuss' && amt && !antrag && stufen.includes(-100)}<button class={['weg', { an: pct === -100 }]} onclick={() => setze(p, pct === -100 ? 0 : -100)}>{pct === -100 ? 'Doch zahlen' : 'Weg damit'}</button>{:else}<span></span>{/if}
          {:else}<div class="s"></div><div class="w"><b>{mio(p.betrag)}{p.herkunft ? '*' : ''}</b></div><span></span>{/if}
        </div>
      {/each}
    {/if}
  {/each}
  <p class="klein fuss">{etat.name} {etat.jahr}, zusammen {mrd(etat.gesamt)}. Quellen: <Quellen ids={[...etat.quellen, ...etat.posten.flatMap((p) => p.quellen)]} />.{#if etat.posten.some((p) => p.herkunft)} * Betrag geschätzt.{/if} Was ein Regler auslöst, ist Spielannahme.</p>
</div>
{#if probe}
  <Beschluss titel={antrag ? 'Dein Antrag' : anzahl === 1 ? 'Deine Vorlage: ein Regler' : `Deine Vorlage: ${anzahl} Regler`} akku={probe.akku} grund={probe.grund} knopf={antrag ? 'Antrag stellen' : 'Beschließen'} los={beschliesse} leeren={() => (plan = {})}>
    <p class="zahlen">
      <span class={probe.geld > 0 ? 'gut' : probe.geld < 0 ? 'schlecht' : ''}>{ebene === 'bund' ? 'Kasse des Bundes' : 'Landeskasse'} {probe.geld ? mio(probe.geld, true) : '±0'}</span>
      {#if schulden?.[0] != null && schulden[1] != null}<span>Neue Schulden 2012: {mrd(schulden[0])} → <b>{mrd(schulden[1])}</b></span>{/if}
      {#if probe.rueckhalt}<span class={probe.rueckhalt > 0 ? 'gut' : 'schlecht'}>Rückhalt {wieviel(probe.rueckhalt)}</span>{/if}
      {#if probe.beliebt}<span class={probe.beliebt > 0 ? 'gut' : 'schlecht'}>Beliebtheit {wieviel(probe.beliebt)}</span>{/if}
    </p>
    {#if probe.e && !(leer(probe.e) && !Object.keys(probe.e.level).length)}<Effekt e={{ ...probe.e, geld2012: 0, voll: 0 }} zeile />{/if}
    <p class="wort">{wort}</p>
  </Beschluss>
{/if}

<style>
  h4 { font-size: 1.15rem; margin-top: 1.1rem; }
  .hinweis { background: #dfe9f3; padding: 0.55rem 0.8rem; border-radius: 3px; line-height: 1.38; }
  .r { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(8rem, 1fr) 7.6rem 6.4rem; gap: 0.9rem; align-items: center; padding: 0.4rem 0.4rem; border-top: 2px solid var(--holz); }
  .n b { font-weight: 600; line-height: 1.2; }
  .n small, .w small { display: block; color: var(--leise); font-size: 0.88rem; line-height: 1.25; }
  .w { text-align: right; }
  .w b { white-space: nowrap; }
  .anders .w small { color: var(--tinte); font-weight: 600; }
  .neu { background: #fff3c4; }
  .s { position: relative; }
  input { width: 100%; height: 1.6rem; accent-color: var(--rot); position: relative; z-index: 1; cursor: pointer; }
  input:disabled { cursor: not-allowed; opacity: 0.55; }
  .striche { position: absolute; left: 0.5rem; right: 0.5rem; bottom: -0.15rem; display: flex; justify-content: space-between; pointer-events: none; }
  .striche i { width: 2px; height: 0.35rem; margin: 0 -1px; background: #b9b29d; }
  .striche .null { height: 0.6rem; width: 3px; background: var(--tinte); }
  .weg { border: 2px solid var(--rot); color: var(--rot); font-weight: 600; font-size: 0.92rem; border-radius: 3px; padding: 0.25rem 0.4rem; text-align: center; background: #fff; }
  .weg:hover { background: var(--rot); color: #fff; }
  .weg.an { border-color: var(--tinte); color: var(--tinte); }
  .weg.an:hover { background: var(--tinte); color: #fff; }
  .fuss { margin-top: 0.9rem; line-height: 1.4; }
  .zahlen { display: flex; flex-wrap: wrap; gap: 0.1rem 1.1rem; font-weight: 600; line-height: 1.35; }
  .gut { color: #1f6b3e; }
  .schlecht { color: #b02d17; }
  .wort { font-style: italic; margin-top: 0.15rem; }
  @container (max-width: 46rem) {
    .r { grid-template-columns: minmax(0, 1fr) 7.6rem; gap: 0.3rem 0.8rem; }
    .s { grid-row: 2; }
    .weg { grid-row: 2; grid-column: 2; }
  }
</style>
