<script lang="ts">
  import { lager, inhalte } from './lager.svelte';
  import { ablaufend, handyRest, hatTermin, TAGE, TON_VERGIFTET, WAHL_BW } from '../regeln/spiel';
  import { stunden } from './namen';
  import Wirkung from './Wirkung.svelte';
  const z = $derived(lager.z!);
  const heute = $derived(z.folgen.filter((f) => f.tag === z.tag));
  const naechster = $derived(TAGE[z.tempo][z.tagNr + 1] ?? WAHL_BW);
  const eilig = $derived(ablaufend(z, naechster, inhalte));
  const gehandelt = $derived(hatTermin(z));
  const rest = $derived(handyRest(z));
</script>

<section class="abend blatt" aria-label="Der Abend">
  <div class="oben">
    <h2>{gehandelt ? 'Das war dein Tag' : 'Ein Tag ohne dich'}</h2>
    <button class="knopf" onclick={() => lager.tue({ a: 'schlafen', handyAus: lager.handyAus })}>Schlafen gehen</button>
  </div>
  <button class="aus" role="switch" aria-checked={lager.handyAus} disabled={z.amHandy > 0} onclick={() => (lager.handyAus = !lager.handyAus)}>
    <span class={['hebel', { an: lager.handyAus }]}><i></i></span>
    <span><b>Handy aus für heute</b><small>{z.amHandy ? 'Zu spät, du warst schon dran' : 'Akku +10, Familie und Freunde +6'}</small></span>
  </button>
  {#if !lager.handyAus}<p class="klein">{rest ? `Oder am Handy noch bis zu ${stunden(rest)}: Liegengebliebenes beantworten${lager.zeigt('handy') ? ' oder etwas posten' : ''}. Jede Antwort kostet 3 Akku und 3 bei Familie und Freunden.` : 'Am Handy geht heute nichts mehr.'}</p>{/if}
  {#each eilig as t (t.id)}<p class="frist">Frist läuft heute ab: {lager.text(t.titel)}</p>{/each}
  {#if z.ton >= TON_VERGIFTET}<p class="frist">Der Ton ist vergiftet. Kompromisse will gerade niemand, und die Partei „{lager.name('braun')}“ legt zu.</p>{/if}
  <h3>Der Tag im Rückblick</h3>
  {#each heute as f (f.thema)}
    <div class="f"><b>{lager.text(f.rueckblick)}</b><small class="klein">{lager.text(f.titel)}{f.handy ? ', per Nachricht' : `, ${f.ort}`}</small>
      {#if f.echt}<small class="klein">Kurs wie in echt</small>{:else}<Wirkung gut={f.gut} schlecht={f.schlecht} mehr={f.mehr} />{/if}</div>
  {/each}
  <p class="klein">{gehandelt ? 'Alles andere läuft weiter wie in echt.' : 'Was heute liegen blieb, steht morgen schlechter da.'}</p>
</section>

<style>
  /* Bleibt stehen, auch wenn die Liste lang ist */
  .oben { position: sticky; top: 0; z-index: 1; background: var(--papier); display: flex; justify-content: space-between; align-items: center; gap: 0.8rem; margin: 0 -1.3rem 0.4rem; padding: 1rem 1.3rem 0.8rem; border-bottom: 2px solid var(--holz); }
  .oben .knopf { margin: 0; white-space: nowrap; }
  .abend { position: fixed; left: 1rem; top: var(--oben); width: 21rem; max-height: calc(100vh - 1.1rem - var(--oben)); padding: 0 1.3rem 1.3rem; z-index: 5; }
  h2 { font-size: 1.5rem; line-height: 1.1; }
  h3 { font-size: 1.15rem; margin: 1rem 0 0.4rem; border-top: 2px solid var(--holz); padding-top: 0.8rem; }
  .f { border-top: 2px solid var(--holz); padding: 0.5rem 0; }
  .f b { display: block; line-height: 1.25; }
  .f small { display: block; margin: 0.15rem 0; }
  .frist { color: var(--rot); font-weight: 600; margin-top: 0.4rem; }
  .aus { display: flex; gap: 0.8rem; align-items: center; width: 100%; padding: 0.4rem 0; }
  .aus b, .aus small { display: block; }
  .aus small { color: var(--leise); }
  .aus:disabled { opacity: 0.55; }
  .hebel { width: 3.2rem; height: 1.8rem; border-radius: 1rem; background: #b9b29d; padding: 0.2rem; flex: none; }
  .hebel i { display: block; width: 1.4rem; height: 1.4rem; border-radius: 50%; background: #fff; transition: translate 0.15s; }
  .hebel.an { background: var(--gruen); }
  .hebel.an i { translate: 1.4rem 0; }
  .knopf { margin-top: 0.9rem; }
</style>
