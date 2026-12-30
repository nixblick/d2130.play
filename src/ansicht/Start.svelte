<script lang="ts">
  import { lager } from './lager.svelte';
  import { inhalte, inhalteJahr } from '../inhalte';
  import { liesStand, VON_SELBST } from './speicher';
  import { datum, JAHR_ROLLE_NAME, LAND_NAME, JAHR_ROLLE_TEXT, NAHE_PARTEIEN, PARTEI_FARBE } from './namen';
  import { JAHR_ROLLEN, jahrTage, spieleJahr } from '../regeln/jahr';
  import type { JahrProtokoll, JahrRolle, LandId } from '../regeln/jahr-typen';
  import { spiele } from '../regeln/spiel';
  import type { Partei, Protokoll, Rolle, Tempo } from '../regeln/typen';
  import Menue from './Menue.svelte';
  import Figur from './Figur.svelte';
  import Einstieg from './Einstieg.svelte';
  import { REPO } from './rueckmeldung';
  /** Baustein „jahr2011“: Vor der Rolle wählt man, welches Spiel */
  let jahr = $state(false);
  /** Gleich nach der Wahl in diesem Land beginnen und es regieren */
  let land = $state<LandId | null>(null);
  const AB: Record<LandId, string> = { st: '2011-03-21', bw: '2011-04-14' };
  let rolle = $state<JahrRolle>('mensch');
  let tempo = $state<Tempo>('normal');
  /** Laden und Einstellungen gibt es auch ohne Spiel */
  let menue = $state<'laden' | 'einstellungen' | null>(null);
  /** 0 Titel, 1 Rolle, 2 Partei, 3 Tempo */
  let schritt = $state(0);
  function fuehle(p: Partei | null) {
    lager.einstellungen.partei = p;
    lager.merkeEinstellungen();
    schritt = 3;
  }
  const tage = (t: Tempo) => jahrTage(inhalteJahr, t).filter((x) => !land || x >= AB[land]).length;
  const TEMPI = $derived<[Tempo, string, string][]>(jahr ? [
    ['zuegig', 'Zügig', `${tage('zuegig')} Spieltage, jeder zählt doppelt`],
    ['normal', 'Normal', `${tage('normal')} Spieltage`],
    ['ausfuehrlich', 'Ausführlich', `${tage('ausfuehrlich')} Spieltage, alles mitnehmen`],
  ] : [
    ['zuegig', 'Zügig', '6 Spieltage, jeder zählt doppelt'],
    ['normal', 'Normal', '9 Spieltage'],
    ['ausfuehrlich', 'Ausführlich', '12 Spieltage, alles mitnehmen'],
  ]);
  /** Der von selbst gesicherte Stand eines Spiels. `alt`: warum er sich nicht fortsetzen lässt. `vorbei`: zu Ende gespielt, dann gibt es nur noch das Ergebnis */
  function letzter(platz: string) {
    const s = lager.staende.find((x) => x.platz === platz);
    if (!s) return null;
    try {
      const p = liesStand(JSON.stringify(s.protokoll));
      const z = platz === VON_SELBST.jahr ? spieleJahr(p as JahrProtokoll, inhalteJahr) : spiele(p as Protokoll, inhalte);
      return { s, alt: null, vorbei: z.phase === 'ende' && !z.jahr?.zwischenbild };
    } catch (e) {
      return { s, alt: (e as Error).message, vorbei: false };
    }
  }
  /** Ohne Umwege: Wer zuletzt alles sehen wollte, landet gleich bei allen Spielen */
  let seite = $state<'titel' | 'einstieg' | 'alles'>(lager.einstellungen.ansicht === 'alles' || !lager.baustein('jahr2011') ? 'alles' : 'titel');
  const auto = $derived(letzter(VON_SELBST.testmonat)), autoJahr = $derived(lager.baustein('jahr2011') ? letzter(VON_SELBST.jahr) : null);
  const rollen = $derived<JahrRolle[]>(jahr ? JAHR_ROLLEN : ['mensch', 'gewerkschaft', 'umwelt']);
  const neu = (j: boolean) => { lager.setzeAnsicht('alles'); jahr = j; land = null; rolle = j ? 'bundesregierung' : 'mensch'; schritt = 1; };
  const regiere = (l: LandId) => { lager.setzeAnsicht('alles'); jahr = true; land = l; rolle = 'mensch'; schritt = 2; };
  const FARBE: Record<JahrRolle, string> = { bundesregierung: '#1f3a5f', bundesopposition: '#8a4b1f', mensch: '#2b6ea6', gewerkschaft: '#c23a22', umwelt: '#2f7d4f' };
</script>

{#snippet wege()}<div class="wege"><button class="knopf hell" disabled={!lager.staende.length} title={lager.staende.length ? '' : 'Hier liegt noch kein Spiel'} onclick={() => (menue = 'laden')}>Spiel laden</button><button class="knopf hell" onclick={() => (menue = 'einstellungen')}>Einstellungen</button></div>{/snippet}

<div class="start">
  <div class="blatt">
    {#if seite === 'einstieg'}<Einstieg zurueck={() => (seite = 'titel')} />
    {:else if seite === 'titel'}
      <h1>Du spielst Deutschland</h1>
      <p class="unter">Entscheide, was du anders gemacht hättest.</p>
      <div class="titel">
        {#each [autoJahr, auto] as s, n (n)}{#if s && !s.alt && !s.vorbei}<button class="knopf hell" onclick={() => lager.setze(s.s.protokoll, s.s)}>Weiterspielen, {datum(s.s.tag).tag}</button>{/if}{/each}
        <button class="knopf los" onclick={() => (seite = 'einstieg')}>Neu hier? Einfach anfangen</button>
        {@render wege()}
        <button class="zurueck" onclick={() => (seite = 'alles')}>Ich kenne mich aus, zeig mir alles</button>
      </div>
    {:else}
    <h1>Du spielst Deutschland</h1>
    <p class="unter">{schritt ? (land ? `${LAND_NAME[land]} regieren, vom ${datum(AB[land]).tag} bis Silvester 2011` : jahr ? 'Das ganze Jahr 2011' : 'Der Testmonat, 28. Februar bis 27. März 2011') : lager.baustein('jahr2011') ? 'Deutschland 2011: Regieren, streiten, rechnen. Und am Ende neben der Wirklichkeit stehen.' : '28. Februar bis 27. März 2011. Vier Wochen, zwei Wahlen und am Anfang kein Amt.'}</p>
    {#if schritt}{:else if lager.baustein('jahr2011')}
      <button class="knopf hell" onclick={() => (seite = 'einstieg')}>Neu hier? Einfach anfangen</button>
      <section class="spiel gross">
        <h2>Das ganze Jahr 2011</h2>
        <p>Regiere mit oder mach Opposition. Haushalt, Steuern und 36 Subventionen liegen vor dir. Subventionen sind Geld oder Steuerrabatte vom Staat für bestimmte Leute oder Firmen. Übertreibst du es, zerbricht die Koalition.</p>
        {#if autoJahr?.alt}<p class="klein">Dein letztes Jahr lässt sich nicht fortsetzen. {autoJahr.alt}</p>{/if}
        <div class="knoepfe">
          {#if autoJahr && !autoJahr.alt}<button class={['knopf', autoJahr.vorbei ? 'hell' : 'los']} onclick={() => lager.setze(autoJahr.s.protokoll, autoJahr.s)}>{autoJahr.vorbei ? 'Jahresergebnis ansehen' : `Jahr weiterspielen, ${datum(autoJahr.s.tag).tag}`}</button>{/if}
          <button class={['knopf', autoJahr && !autoJahr.alt && !autoJahr.vorbei ? 'hell' : 'los']} onclick={() => neu(true)}>Das Jahr beginnen</button>
        </div>
        <p class="gleich"><b>Oder gleich an die Spitze eines Landes, mit eigenem Haushalt:</b></p>
        <div class="knoepfe">{#each ['st', 'bw'] as const as l (l)}<button class="knopf hell" onclick={() => regiere(l)}>{LAND_NAME[l]} regieren<small>ab {datum(AB[l]).tag}</small></button>{/each}</div>
      </section>
      <section class="spiel">
        <h2>Testmonat</h2>
        <p>28. Februar bis 27. März 2011. Vier Wochen, zwei Landtagswahlen und am Anfang kein Amt.</p>
        {#if auto?.alt}<p class="klein">Dein letztes Spiel lässt sich nicht fortsetzen. {auto.alt}</p>{/if}
        <div class="knoepfe">
          {#if auto && !auto.alt}<button class={['knopf', { hell: auto.vorbei }]} onclick={() => lager.setze(auto.s.protokoll, auto.s)}>{auto.vorbei ? 'Letztes Ergebnis ansehen' : `Weiterspielen, ${datum(auto.s.tag).tag}`}</button>{/if}
          <button class="knopf hell" onclick={() => neu(false)}>Neues Spiel</button>
        </div>
      </section>
      {@render wege()}
    {:else if auto?.alt}<p class="klein">Dein letztes Spiel lässt sich nicht fortsetzen. {auto.alt}</p>
    {:else if auto?.vorbei}
      <button class="knopf hell weiter" onclick={() => lager.setze(auto.s.protokoll, auto.s)}>Letztes Ergebnis ansehen</button>
    {:else if auto}
      <button class="knopf weiter" onclick={() => lager.setze(auto.s.protokoll, auto.s)}>Weiterspielen, {datum(auto.s.tag).tag}</button>
    {/if}
    {#if schritt === 0}{#if !lager.baustein('jahr2011')}
      <div class="unten">
        <button class="knopf los" onclick={() => neu(false)}>Neues Spiel</button>
        {@render wege()}
      </div>{/if}
    {:else if schritt === 1}
      <h2>Wer bist du?</h2>
      <div class={['rollen', { fuenf: jahr }]}>
        {#each rollen as r (r)}
          <button class="rolle" onclick={() => { rolle = r; schritt = 2; }}>
            <span class="fig"><Figur name={r} farbe={FARBE[r]} /></span><b>{JAHR_ROLLE_NAME[r]}</b><span class="klein">{JAHR_ROLLE_TEXT[r]}</span>
          </button>
        {/each}
      </div>
      <p class="klein">Jede Rolle bekommt eigene Fragen und eigene Antworten. Wechseln geht jeden Morgen.{jahr ? ' Im Regierungsteam bist du eine erfundene Person ohne Titel, zur Not eine Fachkraft ohne Parteibuch.' : ''}</p>
    {:else if schritt === 2}
      <h2>Welcher Partei fühlst du dich nah?</h2>
      <div class="parteien">
        {#each NAHE_PARTEIEN as p (p)}<button style:--p={PARTEI_FARBE[p]} onclick={() => fuehle(p)}>{lager.partei(p)}</button>{/each}
        <button style:--p="#cfc8b4" onclick={() => fuehle(null)}>Keiner davon</button>
      </div>
      <p class="klein">{rolle === 'bundesregierung' || rolle === 'bundesopposition' ? 'Das ist nur deine private Meinung.' : 'Du hast kein Amt und kein Parteibuch.'} Das Spiel zeigt dir in Umfragen und am Wahlabend, wie es deiner Partei geht. Auf deine Wirkung hat das keinen Einfluss. Nur wer dich nach der Wahl anruft, hängt davon ab. Die Antwort bleibt auf diesem Rechner. Gibst du später einen Spielstand weiter, steht nur dein Amt darin.{land ? ' An die Spitze des Landes kommst du hier mit jeder Antwort.' : ''}</p>
      <button class="knopf hell" onclick={() => (menue = 'einstellungen')}>Parteien umbenennen</button>
    {:else}
      <h2>Wie schnell?</h2>
      <div class="tempi" role="radiogroup" aria-label="Wie schnell?">
        {#each TEMPI as [t, n, f] (t)}
          <button class={{ an: tempo === t }} role="radio" aria-checked={tempo === t} onclick={() => (tempo = t)}><b>{n}</b><span class="klein">{f}</span></button>
        {/each}
      </div>
      <label class="ton"><input type="checkbox" bind:checked={lager.einstellungen.ton} onchange={() => lager.merkeEinstellungen()} /> Mit Geräuschen</label>
      {#if lager.baustein('einstieg')}<label class="ton"><input type="checkbox" bind:checked={lager.einstellungen.kennt} onchange={() => lager.merkeEinstellungen()} /> Ich kenne das Spiel schon, zeig gleich alles</label>{/if}
      <div class="unten"><button class="knopf los" onclick={() => (jahr ? lager.neuJahr(rolle, tempo, land ?? undefined) : lager.neu(rolle as Rolle, tempo))}>Los geht’s</button></div>
    {/if}
    {#if schritt}<button class="zurueck" onclick={() => (schritt = land && schritt === 2 ? 0 : schritt - 1)}>Zurück</button>{/if}
    {/if}
    {#if seite !== 'einstieg'}
    <p class="alter"><b>12</b><span>Ab 12 Jahren: politische Themen, echtes Reaktorunglück<br />Einstufung durch den Anbieter. Keine Käufe, keine Werbung, kein Chat</span></p>
    <p class="klein fuss">Testfassung. Figuren, Gespräche und Wirkungen sind erfunden. {lager.baustein('jahr2011') ? 'Haushalt, Gesetze und Wahlen von 2011 sind echt und haben Quellen.' : 'Beide Wahlen und Fukushima gab es wirklich.'}{#if REPO}{' '}<a href="https://github.com/{REPO}" target="_blank" rel="noopener noreferrer">Quelltext und Rückmeldungen</a>{/if} Fassung {__STAND__}</p>
    {/if}
  </div>
</div>
{#if menue}<Menue seite={menue} zu={() => (menue = null)} />{/if}

<style>
  .start { position: fixed; inset: 0; display: flex; align-items: center; padding-left: 4vw; }
  .blatt { padding: 2rem 2.2rem; width: 46rem; }
  .alter { display: flex; gap: 0.7rem; align-items: center; margin-top: 1.4rem; font-size: 0.95rem; line-height: 1.3; }
  .alter b { border: 3px solid var(--tinte); border-radius: 0.5rem; padding: 0.15rem 0.5rem; font-size: 1.3rem; }
  h1 { font-size: 2.7rem; line-height: 1.05; font-weight: 700; }
  .unter { font-size: 1.2rem; margin: 0.5rem 0 1.2rem; }
  h2 { font-size: 1.25rem; margin: 1.3rem 0 0.6rem; }
  .rollen, .tempi { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.7rem; }
  .rolle, .tempi button { display: flex; flex-direction: column; gap: 0.2rem; padding: 0.8rem; border: 2px solid #cfc8b4; border-radius: 4px; background: #fff; }
  .rolle:hover, .tempi button:hover { border-color: var(--tinte); }
  .parteien button:hover { background: var(--holz); }
  .parteien { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; margin-bottom: 0.8rem; }
  .parteien button { background: #fff; border: 2px solid #cfc8b4; border-left: 1.4rem solid var(--p); border-radius: 4px; padding: 0.8rem; font-size: 1.1rem; font-weight: 600; }
  .parteien ~ .knopf { margin-top: 0.9rem; }
  .zurueck { display: block; margin-top: 1.1rem; text-decoration: underline; padding: 0.3rem 0; }
  .fuenf { grid-template-columns: repeat(6, 1fr); }
  .fuenf .rolle { grid-column: span 2; }
  .fuenf .rolle:nth-child(-n + 2) { grid-column: span 3; }
  .fuenf .fig { height: 5rem; }
  .spiel { border: 2px solid #cfc8b4; border-radius: 4px; background: #fff; padding: 0.9rem 1.1rem 1rem; margin-top: 0.8rem; }
  .spiel h2 { margin: 0 0 0.25rem; }
  .gross { border-color: var(--tinte); }
  .gross h2 { font-size: 1.7rem; }
  .knoepfe { display: flex; flex-wrap: wrap; gap: 0.7rem; margin-top: 0.8rem; }
  .knoepfe small { display: block; font-weight: 500; font-size: 0.85rem; }
  .gleich { margin-top: 0.9rem; border-top: 2px solid var(--holz); padding-top: 0.7rem; }
  .gleich + .knoepfe { margin-top: 0.4rem; }
  .rolle b { font-size: 1.1rem; }
  .fig { height: 7.5rem; align-self: center; }
  .an { border-color: var(--tinte) !important; background: var(--holz) !important; }
  .rollen + .klein { margin-top: 0.5rem; }
  .ton { display: flex; gap: 0.5rem; align-items: center; margin-top: 1.1rem; }
  .ton input { width: 1.1rem; height: 1.1rem; }
  .unten { display: flex; gap: 0.7rem; margin-top: 1.5rem; }
  .los { font-size: 1.2rem; padding: 0.8rem 2rem; background: var(--rot); }
  .los:hover { background: #a52f1a !important; }
  .fuss { margin-top: 1rem; }
  .titel { display: grid; gap: 0.8rem; justify-items: start; margin-top: 1.6rem; }
  .wege { display: flex; gap: 0.7rem; margin-top: 0.9rem; }
  .titel .wege { margin: 0; }
  .titel .wege .knopf { font-size: 1.05rem; padding: 0.6rem 1.3rem; }
  .titel > .knopf { font-size: 1.35rem; padding: 0.95rem 2rem; }
</style>
