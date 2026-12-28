<script lang="ts">
  import { inhalte, lager } from './lager.svelte';
  import { AMT_HINWEIS } from './namen';
  import { falle } from './falle';
  import { aufbau } from './aufbau';
  import { issueLink, REPO } from './rueckmeldung';
  import { alsDatei } from './speicher';
  let art = $state<'Das nervt' | 'Das ist gut'>('Das nervt');
  let text = $state('');
  const zu = () => (lager.testzettel = false);
  const sauber = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  /** Der Eintrag ist öffentlich. Amt, Partei und Spielstand bleiben deshalb weg */
  function melde() {
    const z = lager.z!;
    const wo = `${z.tag}, ${z.phase}${z.phase === 'termin' ? `, Frage ${z.plan[z.stelle]}` : ''}, Rolle ${z.rolle}, Tempo ${z.tempo}, ${inhalte.fassung}, Grafik ${lager.einstellungen.stufe}, Fenster ${innerWidth}×${innerHeight}`;
    const link = issueLink(REPO!, art === 'Das ist gut', text, wo, aufbau());
    if (!link) return lager.sage('Das ist zu lang für GitHub. Kürz es etwas oder speichere den Zettel als Datei.');
    window.open(link, '_blank', 'noopener');
    zu();
  }
  function sichere() {
    const z = lager.z!;
    const wo = `${z.tag}, ${z.phase}${z.phase === 'termin' ? ` ${z.plan[z.stelle]}` : ''}, Rolle ${z.rolle}, Amt ${z.amt ?? 'keins'}, Grafik ${lager.einstellungen.stufe}, ${innerWidth}×${innerHeight}`;
    alsDatei(`testzettel-${Date.now()}.html`, `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'"><title>${art}</title><h1>${art}</h1><p>${sauber(text)}</p><p>${sauber(wo)}</p><img src="${lager.tisch?.foto() ?? ''}" style="max-width:100%"><pre>${sauber(aufbau())}</pre><pre>${sauber(JSON.stringify(lager.protokoll))}</pre>`, 'text/html');
    zu();
    lager.sage('Zettel liegt in deinen Downloads.');
  }
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && zu()} />
<div class="schleier oben">
  <form class="blatt" {@attach falle} onsubmit={(e) => { e.preventDefault(); if (REPO) melde(); else sichere(); }}>
    <h2>Zettel an die Bastler</h2>
    <div class="art">{#each ['Das nervt', 'Das ist gut'] as const as a (a)}<button class={{ an: art === a }} type="button" aria-pressed={art === a} onclick={() => (art = a)}>{a}</button>{/each}</div>
    <label>Was genau?<textarea bind:value={text} rows="4" maxlength="2000"></textarea></label>
    {#if REPO}<p class="klein"><b>Auf GitHub:</b> Dein Text öffnet sich dort als fertiger Eintrag, abschicken musst du ihn selbst. Du brauchst ein kostenloses Konto, und der Eintrag ist öffentlich. Dabei stehen Spieltag, Frage, Rolle, Fenstergröße und welche Flächen wo liegen, aber weder Spielstand noch Partei.</p>{/if}
    <p class="klein">{#if REPO}<b>Als Datei:</b>{' '}{/if}Speichert deinen Satz, ein Bild vom Tisch, welche Flächen gerade wo liegen, und den Spielstand als Datei auf deinem Rechner. Dialoge sind auf dem Bild nicht zu sehen, beschreib sie kurz. Nichts wird verschickt.{lager.z?.amt ? ` ${AMT_HINWEIS}` : ''}</p>
    <div class="reihe">{#if REPO}<button class="knopf" disabled={!text.trim()}>Auf GitHub öffnen</button><button type="button" class="knopf hell" disabled={!text.trim()} onclick={sichere}>Zettel speichern</button>{:else}<button class="knopf" disabled={!text.trim()}>Zettel speichern</button>{/if}<button type="button" class="knopf hell" onclick={zu}>Abbrechen</button></div>
  </form>
</div>

<style>
  .oben { position: fixed; z-index: 40; }
  form { background: #f7e36a; width: 30rem; padding: 1.6rem 1.8rem; }
  h2 { font-size: 1.5rem; margin-bottom: 0.7rem; }
  .art { display: flex; gap: 0.5rem; margin-bottom: 0.8rem; }
  .art button { flex: 1; text-align: center; font-weight: 600; padding: 0.6rem; background: #fff8; border-radius: 3px; }
  .art .an { background: var(--tinte); color: #fff; }
  textarea { display: block; width: 100%; font: inherit; padding: 0.5rem; border: 2px solid var(--tinte); border-radius: 3px; background: #fffdf4; margin: 0.3rem 0 0.6rem; }
  .klein { color: #453e12; margin-top: 0.4rem; }
  .reihe { display: flex; gap: 0.6rem; margin-top: 1rem; }
</style>
