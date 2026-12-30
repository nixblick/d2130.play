<script lang="ts">
  import { lager } from './lager.svelte';
  import { AMT_HINWEIS, datum, JAHR_ROLLE_NAME, LAND_NAME } from './namen';
  import { alsDatei, DAVOR, istJahrProtokoll, liesStand, PLAETZE, VON_SELBST, type Stand } from './speicher';
  import type { JahrProtokoll } from '../regeln/jahr-typen';
  /** Speichern und Laden, je eine Seite. Ein Klick auf den Platz genügt */
  let { art, fertig }: { art: 'speichern' | 'laden'; fertig: () => void } = $props();
  let sicher = $state<string | null>(null);
  let datei: HTMLInputElement;
  const stand = (p: string) => lager.staende.find((s) => s.platz === p);
  const NAME: Record<string, string> = { [VON_SELBST.jahr]: 'Zuletzt gespielt, das Jahr', [VON_SELBST.testmonat]: 'Zuletzt gespielt, der Testmonat', [DAVOR]: 'Das Spiel davor' };
  const plaetze = $derived(art === 'speichern' ? PLAETZE : [VON_SELBST.jahr, VON_SELBST.testmonat, DAVOR, ...PLAETZE].filter(stand));
  const uhr = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const wer = (s: Stand) => {
    const p = s.protokoll as JahrProtokoll;
    return p.start ? `${LAND_NAME[p.start]} regieren` : `${JAHR_ROLLE_NAME[p.rolle]}, ${istJahrProtokoll(p) ? 'das ganze Jahr' : 'Testmonat'}`;
  };
  function versuche(f: () => void) {
    try {
      f();
      fertig();
    } catch (x) {
      lager.sage((x as Error).message);
    }
  }
  function klick(p: string) {
    const s = stand(p);
    if (art === 'laden') return s && versuche(() => lager.setze(liesStand(JSON.stringify(s.protokoll)), s));
    if (s && sicher !== p) return void (sicher = p);
    sicher = null;
    void lager.speichere(p);
  }
  async function ausDatei() {
    const f = datei.files?.[0];
    datei.value = '';
    if (!f) return;
    const text = f.size > 1_000_000 ? 'x'.repeat(1_000_001) : await f.text();
    versuche(() => lager.setze(liesStand(text)));
  }
</script>

<p class="unter">{art === 'speichern' ? 'Such dir einen Platz aus. Zuletzt Gespieltes sichert das Spiel von selbst.' : plaetze.length ? 'Welches Spiel willst du weiterspielen?' : 'Hier liegt noch nichts.'}</p>
<div class="plaetze">
  {#each plaetze as p (p)}
    {const s = $derived(stand(p))}
    <button class={['platz', { leer: !s, frage: sicher === p }]} data-stand={p} onclick={() => klick(p)}>
      <b>{NAME[p] ?? `Platz ${p}`}</b>
      {#if sicher === p}<span>Überschreiben? Noch einmal klicken.</span>
      {:else if s}<span>{datum(s.tag).tag} 2011, {wer(s)}</span><small>gespeichert am {uhr.format(s.zeit)} Uhr</small>
      {:else}<span>frei</span>{/if}
    </button>
  {/each}
</div>
{#if art === 'laden' && lager.z}<p class="klein">Dein jetziges Spiel geht nicht verloren. Es liegt danach unter „Das Spiel davor“.</p>{/if}
<div class="datei">
  {#if art === 'speichern'}<button onclick={() => alsDatei(lager.jahr ? 'spielstand-d2130-jahr.json' : 'spielstand-d2130.json', JSON.stringify(lager.protokoll))}>Als Datei speichern</button>
  {:else}<button onclick={() => datei.click()}>Aus einer Datei laden</button>{/if}
  <input type="file" accept="application/json,.json" hidden bind:this={datei} onchange={ausDatei} />
</div>
<p class="klein">Alles bleibt auf diesem Rechner.{art === 'speichern' && lager.z?.amt ? ` Als Datei weitergeben: ${AMT_HINWEIS}` : ''}</p>

<style>
  .unter { font-size: 1.1rem; margin-bottom: 0.7rem; }
  .plaetze { display: grid; gap: 0.5rem; }
  .platz { display: grid; border: 2px solid var(--tinte); border-radius: 4px; background: #fff; padding: 0.55rem 0.9rem; line-height: 1.3; }
  .platz:hover { background: #fff6d6; }
  .platz b { font-size: 1.1rem; }
  .platz small { color: var(--leise); }
  .leer { border-color: #cfc8b4; }
  .frage { background: #f7ddd3; border-color: var(--rot); }
  .datei button { text-decoration: underline; padding: 0.3rem 0; }
  .datei, .klein { margin-top: 0.7rem; }
</style>
