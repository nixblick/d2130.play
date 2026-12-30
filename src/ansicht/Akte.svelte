<script lang="ts">
  import { falle } from './falle';
  import { lager } from './lager.svelte';
  import { datum, LEVEL_NAME } from './namen';
  import type { LevelId } from '../regeln/typen';
  const inhalte = $derived(lager.inhalte);
  const k = $derived(lager.akte!);
  const TEXT: Record<LevelId | 'klima-app' | 'ton', { t: string; q: string[] }> = {
    demokratie: { t: 'Wie frei Wahlen, Gerichte und Presse sind. Grundlage ist ein Index der Forschung.', q: ['demokratie'] },
    luft: { t: 'Wie viel Feinstaub und Stickstoffdioxid in der Luft liegt. Auspuffe zählen mit.', q: ['luft'] },
    klima: { t: 'Wie viel Treibhausgas das Land ausstößt und wie es Wäldern, Böden und Tieren geht.', q: ['klima'] },
    wohlstand: { t: 'Einkommen, Bildung und Gesundheit zusammen.', q: ['wohlstand'] },
    zusammenhalt: { t: 'Ob Menschen einander und dem Land vertrauen. Dieser Startwert ist geschätzt, eine Quelle fehlt noch.', q: [] },
    finanzen: { t: 'Wie viel Spielraum der Bund hat, ohne neue Schulden zu machen.', q: ['finanzen'] },
    ton: { t: 'Wie man miteinander umgeht, von sachlich bis vergiftet. Laute Sätze und Tage ohne Termin machen ihn rauer. Zuhören und Kompromisse beruhigen ihn. Ist er vergiftet, sind Kompromisse gesperrt, Lautes wirkt stärker, und die Partei „{braun}“ legt zu. Zuhören geht immer. Ist er sachlich, ziehen Kompromisse besser. Alles Annahmen im Spiel.', q: [] },
    'klima-app': { t: 'Die Erwärmung ist das Mittel über zehn Jahre, selbst gerechnet aus der Messreihe. Wie viele Länder etwas nachmachen, ist eine Annahme im Spiel.', q: ['waerme', 'kopf'] },
  };
  const a = $derived(TEXT[k]);
  const folgen = $derived(lager.z!.folgen.filter((f) => [...f.gut, ...f.schlecht].some((x) => x === k)));
  const zu = () => (lager.akte = null);
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && zu()} />
<div class="schleier oben">
  <div class="blatt" role="dialog" aria-label="Akte" {@attach falle}>
    <h2>{k === 'klima-app' ? 'Klima-Thermometer' : k === 'ton' ? 'Umgangston' : LEVEL_NAME[k]}</h2>
    <p>{lager.text(a.t)}</p>
    {#if k !== 'klima-app' && k !== 'ton'}
      <p class="klein">0 heißt kaputt, 100 ist ein Ideal. Die Umrechnung in Punkte ist eine Annahme im Spiel.</p>
      <h3>Was du bewegt hast</h3>
      {#if folgen.length}<ul>{#each folgen as f (f.thema + f.tag)}<li><b class={{ gut: f.gut.some((x) => x === k) }}>{f.gut.some((x) => x === k) ? '▲ besser' : '▼ schlechter'}</b> {datum(f.tag).kurz} {lager.text(f.rueckblick)}</li>{/each}</ul>
      {:else}<p>Bisher nichts, was hier zählt.</p>{/if}
    {/if}
    {#if a.q.length}
      <h3>Quellen</h3>
      {#each a.q as id (id)}{const q = $derived(inhalte.quellen.find((x) => x.id === id)!)}<p class="q"><a href={q.link} target="_blank" rel="noopener noreferrer">{q.herausgeber}: {q.titel}</a><span class="klein">Stand {q.datum}, abgerufen {q.abruf}</span></p>{/each}
    {/if}
    <button class="knopf" onclick={zu}>Akte schließen</button>
  </div>
</div>

<style>
  .oben { position: fixed; z-index: 40; }
  .blatt { width: 36rem; padding: 1.8rem 2rem; }
  h2 { font-size: 1.8rem; margin-bottom: 0.5rem; }
  h3 { margin: 1.1rem 0 0.3rem; }
  p { margin-bottom: 0.4rem; line-height: 1.4; }
  ul { padding: 0; list-style: none; line-height: 1.45; }
  li b { color: var(--rot); }
  li .gut { color: #1f6b3e; }
  .q span { display: block; }
  .knopf { margin-top: 1rem; }
</style>
