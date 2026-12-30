<script lang="ts">
  import { lager } from './lager.svelte';
  import { ablaufend, handyRest, hatTermin, TON_VERGIFTET, tue } from '../regeln/spiel';
  import { tueJahr } from '../regeln/jahr';
  import { stunden } from './namen';
  import Wirkung from './Wirkung.svelte';
  const inhalte = $derived(lager.inhalte);
  const z = $derived(lager.z!);
  const heute = $derived(z.folgen.filter((f) => f.tag === z.tag));
  const eilig = $derived(ablaufend(z, lager.naechster, inhalte));
  const gehandelt = $derived(hatTermin(z));
  const rest = $derived(handyRest(z));
  /** Einfach: Das Handy geht nachts von selbst aus, das steht auch auf dem Knopf */
  const aus = $derived(lager.handyAus || (lager.einfach && !z.amHandy));
  /** Genau das, was der neue Tag zeigt: Die Regeln rechnen die Nacht auf einer Kopie durch */
  const morgen = $derived.by(() => {
    try {
      const a = { a: 'schlafen' as const, handyAus: aus && !z.amHandy };
      return (lager.jahr ? tueJahr(lager.jahr, a, inhalte) : tue(z, a, inhalte)).akku;
    } catch {
      return z.akku;
    }
  });
</script>

<section class="abend blatt" aria-label="Der Abend">
  <div class="oben">
    <h2>{gehandelt ? 'Das war dein Tag' : 'Ein Tag ohne dich'}</h2>
    <button class="knopf" onclick={() => lager.tue({ a: 'schlafen', handyAus: aus })}>{lager.einfach && aus ? 'Handy aus, schlafen' : 'Schlafen gehen'}</button>
  </div>
  {#if lager.baustein('laden')}<div class="nacht"><span>Akku über Nacht</span><b>{z.akku} → {morgen}</b><i aria-hidden="true"><u style:width="{z.akku}%"></u><s style:left="{Math.min(z.akku, morgen)}%" style:width="{Math.max(0, morgen - z.akku)}%"></s></i></div>{/if}
  {#if !lager.einfach}<button class="aus" role="switch" aria-checked={lager.handyAus} disabled={z.amHandy > 0} onclick={() => (lager.handyAus = !lager.handyAus)}>
    <span class={['hebel', { an: lager.handyAus }]}><i></i></span>
    <span><b>Handy aus für heute</b><small>{z.amHandy ? 'Zu spät, du warst schon dran' : 'Akku +10, Familie und Freunde +6'}</small></span>
  </button>
  {#if !lager.handyAus}<p class="klein">{rest ? `Oder am Handy noch bis zu ${stunden(rest)}: Liegengebliebenes beantworten${lager.zeigt('handy') ? ' oder etwas posten' : ''}. Jede Antwort kostet 3 Akku und 3 bei Familie und Freunden.` : 'Am Handy geht heute nichts mehr.'}</p>{/if}
  {#each eilig as t (t.id)}<p class="frist">Frist läuft heute ab: {lager.text(t.titel)}</p>{/each}
  {#if z.ton >= TON_VERGIFTET}<p class="frist">Der Ton ist vergiftet. Kompromisse will gerade niemand, und die Partei „{lager.name('braun')}“ legt zu.</p>{/if}
  {/if}
  <h3>{lager.einfach ? 'Das hast du bewirkt' : 'Der Tag im Rückblick'}</h3>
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
  .nacht { display: grid; grid-template-columns: 1fr auto; gap: 0.25rem 0.6rem; margin: 0.2rem 0 0.4rem; }
  .nacht b { font-size: 1.15rem; line-height: 1; }
  .nacht i { grid-column: 1/3; position: relative; height: 0.8rem; background: #d3d0c4; border-radius: 2px; overflow: hidden; }
  .nacht u { position: absolute; inset: 0 auto 0 0; background: var(--privat); }
  .nacht s { position: absolute; top: 0; bottom: 0; background: repeating-linear-gradient(120deg, var(--gruen) 0 6px, #63ab7f 6px 12px); transition: width 0.3s; }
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
