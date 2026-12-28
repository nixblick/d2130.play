<script lang="ts">
  import { inhalte, lager } from './lager.svelte';
  import { pruefe } from './speicher';
  import { datum, NAHE_PARTEIEN, PARTEI_FARBE, ROLLE_NAME, ROLLE_TEXT } from './namen';
  import { spiele } from '../regeln/spiel';
  import type { Partei, Rolle, Tempo } from '../regeln/typen';
  import Einstellungen from './Einstellungen.svelte';
  import Figur from './Figur.svelte';
  import { REPO } from './rueckmeldung';
  let rolle = $state<Rolle>('mensch');
  let tempo = $state<Tempo>('normal');
  let einst = $state(false);
  /** 0 Titel, 1 Rolle, 2 Partei, 3 Tempo */
  let schritt = $state(0);
  function fuehle(p: Partei | null) {
    lager.einstellungen.partei = p;
    lager.merkeEinstellungen();
    schritt = 3;
  }
  const TEMPI: [Tempo, string, string][] = [
    ['zuegig', 'Zügig', '6 Spieltage, jeder zählt doppelt'],
    ['normal', 'Normal', '9 Spieltage'],
    ['ausfuehrlich', 'Ausführlich', '12 Spieltage, alles mitnehmen'],
  ];
  const auto = $derived(lager.staende.find((s) => s.platz === 'auto'));
  /** Grund, warum sich der letzte Stand nicht fortsetzen lässt */
  const alt = $derived.by(() => {
    if (!auto) return null;
    try {
      pruefe(JSON.stringify(auto.protokoll), inhalte);
      return null;
    } catch (e) {
      return (e as Error).message;
    }
  });
  /** Zu Ende gespielt: Dann gibt es nichts weiterzuspielen, nur noch das Ergebnis */
  const vorbei = $derived(!!auto && !alt && spiele(auto.protokoll, inhalte).phase === 'ende');
  const FARBE: Record<Rolle, string> = { mensch: '#2b6ea6', gewerkschaft: '#c23a22', umwelt: '#2f7d4f' };
</script>

<div class="start">
  <div class="blatt">
    <h1>Du spielst Deutschland</h1>
    <p class="unter">28. Februar bis 27. März 2011. Vier Wochen, zwei Wahlen und am Anfang kein Amt.</p>
    {#if schritt}{:else if auto && alt}<p class="klein">Dein letztes Spiel lässt sich nicht fortsetzen. {alt}</p>
    {:else if auto && vorbei}
      <button class="knopf hell weiter" onclick={() => lager.setze(auto.protokoll, auto)}>Letztes Ergebnis ansehen</button>
    {:else if auto}
      <button class="knopf weiter" onclick={() => lager.setze(auto.protokoll, auto)}>Weiterspielen, {datum(auto.tag).tag}</button>
    {/if}
    {#if schritt === 0}
      <div class="unten">
        <button class="knopf los" onclick={() => (schritt = 1)}>Neues Spiel</button>
        <button class="knopf hell" onclick={() => (einst = true)}>Einstellungen und Spielstände</button>
      </div>
    {:else if schritt === 1}
      <h2>Wer bist du?</h2>
      <div class="rollen">
        {#each ['mensch', 'gewerkschaft', 'umwelt'] as const as r (r)}
          <button class="rolle" onclick={() => { rolle = r; schritt = 2; }}>
            <span class="fig"><Figur name={r} farbe={FARBE[r]} /></span><b>{ROLLE_NAME[r]}</b><span class="klein">{ROLLE_TEXT[r]}</span>
          </button>
        {/each}
      </div>
      <p class="klein">Jede Rolle bekommt eigene Fragen und eigene Antworten. Wechseln geht jeden Morgen.</p>
    {:else if schritt === 2}
      <h2>Welcher Partei fühlst du dich nah?</h2>
      <div class="parteien">
        {#each NAHE_PARTEIEN as p (p)}<button style:--p={PARTEI_FARBE[p]} onclick={() => fuehle(p)}>{lager.partei(p)}</button>{/each}
        <button style:--p="#cfc8b4" onclick={() => fuehle(null)}>Keiner davon</button>
      </div>
      <p class="klein">Du hast kein Amt und kein Parteibuch. Das Spiel zeigt dir in Umfragen und am Wahlabend, wie es deiner Partei geht. Auf deine Wirkung hat das keinen Einfluss. Nur wer dich nach der Wahl anruft, hängt davon ab. Die Antwort bleibt auf diesem Rechner. Gibst du später einen Spielstand weiter, steht nur dein Amt darin.</p>
      <button class="knopf hell" onclick={() => (einst = true)}>Parteien umbenennen</button>
    {:else}
      <h2>Wie schnell?</h2>
      <div class="tempi" role="radiogroup" aria-label="Wie schnell?">
        {#each TEMPI as [t, n, f] (t)}
          <button class={{ an: tempo === t }} role="radio" aria-checked={tempo === t} onclick={() => (tempo = t)}><b>{n}</b><span class="klein">{f}</span></button>
        {/each}
      </div>
      <label class="ton"><input type="checkbox" bind:checked={lager.einstellungen.ton} onchange={() => lager.merkeEinstellungen()} /> Mit Geräuschen</label>
      {#if lager.baustein('einstieg')}<label class="ton"><input type="checkbox" bind:checked={lager.einstellungen.kennt} onchange={() => lager.merkeEinstellungen()} /> Ich kenne das Spiel schon, zeig gleich alles</label>{/if}
      <div class="unten"><button class="knopf los" onclick={() => lager.neu(rolle, tempo)}>Los geht’s</button></div>
    {/if}
    {#if schritt}<button class="zurueck" onclick={() => schritt--}>Zurück</button>{/if}
    <p class="alter"><b>12</b><span>Ab 12 Jahren: politische Themen, echtes Reaktorunglück<br />Einstufung durch den Anbieter. Keine Käufe, keine Werbung, kein Chat</span></p>
    <p class="klein fuss">Testfassung. Figuren, Gespräche und Wirkungen sind erfunden. Beide Wahlen und Fukushima gab es wirklich.{#if REPO}{' '}<a href="https://github.com/{REPO}" target="_blank" rel="noopener noreferrer">Quelltext und Rückmeldungen</a>{/if} Fassung {__STAND__}</p>
  </div>
</div>
{#if einst}<Einstellungen zu={() => (einst = false)} />{/if}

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
</style>
