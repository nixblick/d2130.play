<script lang="ts">
  import { lager } from './lager.svelte';
  import { AMT_HINWEIS } from './namen';
  import { falle } from './falle';
  import { aufbau } from './aufbau';
  import { bildschirmfoto } from './bildschirmfoto';
  import { DIENST, issueLink, REPO, schicke } from './rueckmeldung';
  import { alsDatei } from './speicher';
  const inhalte = $derived(lager.inhalte);
  let art = $state<'Das nervt' | 'Das ist gut'>('Das nervt');
  let text = $state('');
  let mitBild = $state(true);
  let unterwegs = $state(false);
  let panne = $state('');
  let bild = $state<string | null>(null);
  // Sofort, damit zu sehen ist, worum es geht, und nicht dieser Zettel
  void bildschirmfoto(lager.tisch?.foto()).then((b) => (bild = b));
  const leer = $derived(!text.trim() && !(DIENST && mitBild && bild));
  const zu = () => (lager.testzettel = false);
  const sauber = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  /** Der Eintrag ist öffentlich. Amt, Partei und Spielstand bleiben deshalb weg */
  function wo() {
    const z = lager.z!;
    return `${z.tag}, ${z.phase}${z.phase === 'termin' ? `, Frage ${z.plan[z.stelle]}` : ''}, Rolle ${z.rolle}, Tempo ${z.tempo}, ${inhalte.fassung}, Fassung ${__STAND__}, Grafik ${lager.einstellungen.stufe}, Fenster ${innerWidth}×${innerHeight}`;
  }
  async function schickeAb() {
    if (unterwegs) return;
    unterwegs = true;
    panne = '';
    const wie = await schicke(DIENST!, { lob: art === 'Das ist gut', text, wo: `${wo()}\n${aufbau()}`, bild: mitBild ? bild : null });
    unterwegs = false;
    if (wie !== 'ok') return void (panne = wie === 'voll' ? 'Heute kamen schon sehr viele Zettel. Speichere ihn als Datei oder versuch es morgen noch mal.' : 'Der Zettel ist nicht angekommen. Dein Text steht noch hier: Versuch es gleich noch mal oder speichere ihn als Datei.');
    zu();
    lager.sage('Danke! Dein Zettel ist angekommen.');
  }
  function melde() {
    const link = issueLink(REPO!, art === 'Das ist gut', text, wo(), aufbau());
    if (!link) return lager.sage('Das ist zu lang für GitHub. Kürz es etwas oder speichere den Zettel als Datei.');
    window.open(link, '_blank', 'noopener');
    zu();
  }
  function sichere() {
    const z = lager.z!;
    const ort = `${z.tag}, ${z.phase}${z.phase === 'termin' ? ` ${z.plan[z.stelle]}` : ''}, Rolle ${z.rolle}, Amt ${z.amt ?? 'keins'}, Grafik ${lager.einstellungen.stufe}, ${innerWidth}×${innerHeight}`;
    alsDatei(`testzettel-${Date.now()}.html`, `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'"><title>${art}</title><h1>${art}</h1><p>${sauber(text)}</p><p>${sauber(ort)}</p><img src="${mitBild ? (bild ?? '') : ''}" style="max-width:100%"><pre>${sauber(aufbau())}</pre><pre>${sauber(JSON.stringify(lager.protokoll))}</pre>`, 'text/html');
    zu();
    lager.sage('Zettel liegt in deinen Downloads.');
  }
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && zu()} />
<div class="schleier oben nicht-im-bild">
  <form class="blatt" {@attach falle} onsubmit={(e) => { e.preventDefault(); if (DIENST) void schickeAb(); else if (REPO) melde(); else sichere(); }}>
    <h2>Zettel an die Bastler</h2>
    <div class="art">{#each ['Das ist gut', 'Das nervt'] as const as a (a)}<button class={{ an: art === a }} type="button" aria-pressed={art === a} onclick={() => (art = a)}>{a}</button>{/each}</div>
    <textarea aria-label="Was genau?" placeholder="Was genau? Ein Satz reicht." bind:value={text} rows="3" maxlength="2000" {@attach (t) => t.focus()}></textarea>
    <label class="foto"><input type="checkbox" bind:checked={mitBild} /><span>Bildschirmfoto {DIENST ? 'mitschicken' : 'in die Datei legen'}</span>{#if bild}<img class={{ aus: !mitBild }} src={bild} alt="So sieht das Bildschirmfoto aus" />{/if}</label>
    {#if panne}<p class="panne" role="alert">{panne}</p>{/if}
    <div class="reihe">
      <button class="knopf" disabled={leer || unterwegs}>{DIENST ? (unterwegs ? 'Geht raus …' : 'Abschicken') : REPO ? 'Auf GitHub öffnen' : 'Zettel speichern'}</button>
      <button type="button" class="knopf hell" onclick={zu}>Abbrechen</button>
      {#if DIENST || REPO}<button type="button" class="datei" disabled={!text.trim()} onclick={sichere}>Als Datei speichern</button>{/if}
    </div>
    <p class="klein">{#if DIENST}Dein Text steht danach öffentlich auf GitHub, ohne deinen Namen. Das Bild sehen nur die Bastler, nach 90 Tagen ist es gelöscht. Schreib nichts Privates hinein.{lager.z?.amt && mitBild ? ' Welcher Partei du dich nah fühlst, ist auf dem Bild nicht zu sehen, dein Amt schon.' : ''}
      {:else if REPO}Dein Text öffnet sich auf GitHub als fertiger Eintrag, abschicken musst du ihn selbst. Du brauchst dafür ein kostenloses Konto, und der Eintrag ist öffentlich. Das Bild kommt nur in die Datei.
      {:else}Der Zettel landet als Datei mit Text, Bild und Spielstand auf deinem Rechner. Nichts wird verschickt.{lager.z?.amt ? ` ${AMT_HINWEIS}` : ''}{/if}</p>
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
  .foto { display: flex; align-items: center; gap: 0.6rem; min-height: 5.2rem; cursor: pointer; font-weight: 600; }
  .foto input { width: 1.2rem; height: 1.2rem; }
  .foto img { height: 5.2rem; margin-left: auto; border: 3px solid #fff; box-shadow: 0 2px 6px #0005; transform: rotate(1deg); }
  .foto .aus { opacity: 0.25; }
  .panne { background: #fff; border-left: 5px solid var(--rot); padding: 0.5rem 0.7rem; margin-top: 0.7rem; }
  .klein { color: #453e12; margin-top: 0.8rem; }
  .reihe { display: flex; align-items: center; gap: 0.6rem; margin-top: 0.9rem; }
  .datei { margin-left: auto; text-decoration: underline; font-size: 0.88rem; }
  .datei:disabled { opacity: 0.45; }
</style>
