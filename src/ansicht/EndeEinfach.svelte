<script lang="ts">
  import { lager } from './lager.svelte';
  import { datum, LEVEL_NAME, mrd } from './namen';
  import { inhalteJahr } from '../inhalte';
  import { schlussbild } from '../regeln/jahr';
  import { LEVEL, LEVEL_START } from '../regeln/spiel';
  import { urteil, type Urteil } from './urteil';
  /** Einfach spielen: das Ende auf einen Blick. Dein Deutschland neben dem echten, drei Dinge, die bleiben. Alles andere hinter „Genau ansehen“ */
  let { genau }: { genau: () => void } = $props();
  const z = $derived(lager.z!);
  const weiter = $derived(!!lager.jahr?.jahr.zwischenbild);
  const s = $derived(lager.jahr && !weiter ? schlussbild(lager.jahr, inhalteJahr) : null);
  const SATZ: Record<Urteil, [string, string]> = {
    gleich: ['Genau wie in echt', 'Trau dich ruhig, etwas anders zu machen.'],
    schlechter: ['Das echte Deutschland steht besser da', 'Regieren ist schwer. Versuch es noch einmal anders.'],
    anders: ['Anders, aber nicht besser', 'Was hier gewonnen hat, fehlt dort.'],
    etwas: ['Dein Deutschland steht etwas besser da', 'Da geht noch mehr.'],
    deutlich: ['Dein Deutschland steht deutlich besser da', 'Gut gemacht.'],
  };
  const satz = $derived(SATZ[urteil(z)]);
  const bleibt = $derived(z.folgen.filter((f) => !f.echt).sort((a, b) => b.gut.length + b.schlecht.length - a.gut.length - a.schlecht.length).slice(0, 3));
  const zahl = (n: number) => `${n > 0 ? '+' : '−'}${(Math.abs(n) / 10).toFixed(1).replace('.', ',')}`;
</script>

<section class="ende blatt" aria-label="Das Ende">
  <p class="klein">{datum(z.tag).tag} 2011</p>
  <h1>{satz[0]}</h1>
  <p class="satz">{satz[1]}</p>
  {#if s && !['schwarz_gelb', 'opposition'].includes(s.ausgang)}<p class="lage">{s.titel}</p>{/if}
  <div class="zwei">
    <div>
      {#each LEVEL as k (k)}{const d = $derived(z.level[k] - LEVEL_START[k])}
        <div class="z"><span>{LEVEL_NAME[k]}</span><i><u class={{ gut: d > 0, schlecht: d < 0 }} style:width="{z.level[k] / 10}%"></u><s style:left="{LEVEL_START[k] / 10}%"></s></i><b class={{ gut: d > 0, schlecht: d < 0 }}>{d ? zahl(d) : 'gleich'}</b></div>
      {/each}
      <p class="klein"><span class="strich"></span> So war es in echt</p>
      {#if s && s.blatt.schulden2012 !== null && (lager.amt || lager.jahr?.jahr.bund)}<p class="schulden">Neue Schulden 2012: <b>{mrd(s.blatt.schulden2012)}</b><br />In echt geplant: {mrd(s.echt.schulden2012)}</p>{/if}
    </div>
    <div>
      <h2>Das bleibt von dir</h2>
      {#each bleibt as f (f.thema + f.tag)}<p class="b"><small>{lager.text(f.titel)}</small>{lager.text(f.rueckblick)}.</p>{:else}<p>Du hast alles so entschieden, wie es wirklich kam.</p>{/each}
    </div>
  </div>
  <div class="reihe">
    {#if weiter}<button class="knopf" onclick={() => lager.tue({ a: 'weiter' })}>Weiter in den April</button>
    {:else}<button class="knopf" onclick={() => lager.verlasse()}>Noch einmal, anders</button>{/if}
    <button class="knopf hell" onclick={genau}>Genau ansehen</button>
  </div>
</section>

<style>
  .ende { position: fixed; left: 50%; top: 50%; translate: -50% -50%; width: 60rem; max-width: 95vw; max-height: calc(100vh - 2rem); padding: 1.8rem 2.2rem; z-index: 20; }
  h1 { font-size: 2.7rem; line-height: 1.05; margin: 0.2rem 0 0.3rem; }
  .satz { margin-bottom: 1.1rem; }
  h2 { font-size: 1.4rem; margin-bottom: 0.4rem; }
  .lage { font-size: 1.25rem; margin: -0.7rem 0 1.1rem; }
  .zwei { display: grid; grid-template-columns: 1.15fr 1fr; gap: 2.4rem; }
  .z { display: grid; grid-template-columns: 8.6rem 1fr 3.4rem; gap: 0.7rem; align-items: center; font-size: 1.1rem; padding: 0.28rem 0; }
  .z i { position: relative; height: 1.1rem; background: var(--holz); }
  .z u { display: block; height: 100%; background: var(--tinte); }
  .z s, .strich { position: absolute; top: -0.2rem; bottom: -0.2rem; width: 4px; margin-left: -2px; background: var(--tinte); outline: 1px solid #fff; }
  .strich { position: static; display: inline-block; height: 0.9rem; vertical-align: -0.1rem; margin: 0 0.3rem 0 0; }
  .z b { text-align: right; }
  u.gut { background: var(--gruen); }
  u.schlecht { background: var(--rot); }
  b.gut { color: #1f6b3d; }
  b.schlecht { color: #9a2a14; }
  .klein { margin-top: 0.3rem; }
  .schulden { margin-top: 0.9rem; font-size: 1.1rem; line-height: 1.4; }
  .b { border-left: 5px solid var(--gruen); padding: 0.2rem 0 0.2rem 0.8rem; margin-bottom: 0.7rem; font-size: 1.12rem; line-height: 1.35; }
  .b small { display: block; color: var(--leise); }
  .reihe { display: flex; gap: 0.7rem; margin-top: 1.5rem; }
  .reihe .knopf { font-size: 1.15rem; }
</style>
