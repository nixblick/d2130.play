<script lang="ts">
  import { untrack } from 'svelte';
  import { falle } from './falle';
  import { lager } from './lager.svelte';
  import { papier } from './ton';
  /** Einfach spielen: zeigt am ersten Morgen mit einem Lichtkegel, was wo liegt. Ein Satz je Halt, immer derselbe Knopf */
  const HALTE = $derived<[ziel: string, titel: string, text: string][]>([
    ['header .uhr', 'Oben links: heute', 'Das ist der Tag. Jeden Morgen warten neue Fragen auf dich.'],
    ...(lager.amt || lager.jahr?.jahr.bund === 'regierung' ? [['header .kasse', 'Daneben: das Geld', 'Antippen, wenn du mehr ausgeben oder sparen willst.'] as [string, string, string]] : []),
    ['.level', lager.amt ? 'Oben rechts: das Land' : 'Oben rechts: Deutschland', 'So geht es dem Land. Langer Balken heißt: läuft gut.'],
    ['.handy', 'Unten rechts: dein Handy', 'Hier schreibt man dir. Antworte, wenn du magst.'],
    ['.plan .reihe', 'Unten: dein Tag', 'Diese Leute wollen heute etwas von dir. Passt dir eine Frage nicht, tippst du sie an und tauschst.'],
    ['.leute, header .du', 'Deine Leute und dein Akku', 'Termine kosten Akku. Wer winkt, hat abends Zeit für dich, und das lädt ihn wieder auf.'],
    ['.plan .los .knopf', 'Und hier geht es los', 'Mehr musst du nicht wissen.'],
  ]);
  const i = $derived(lager.rundgang ?? 0), halt = $derived(HALTE[i]!);
  let loecher = $state<DOMRect[]>([]), karte = $state<HTMLDivElement>(), gross = $state([innerWidth, innerHeight]), da = $state({ x: 0, y: 0 });
  function messe() {
    gross = [innerWidth, innerHeight];
    loecher = halt[0].split(', ').flatMap((s) => { const e = document.querySelector(s)?.getBoundingClientRect(); return e?.width ? [new DOMRect(e.x - 8, e.y - 8, e.width + 16, e.height + 16)] : []; });
    if (!karte) return;
    const [b, h] = [karte.offsetWidth, karte.offsetHeight], l = loecher[0];
    if (!l) return void (da = { x: (innerWidth - b) / 2, y: (innerHeight - h) / 2 });
    // Unter den Halt, sonst daneben, sonst darüber. Hauptsache, die Karte liegt nicht darauf
    const mitte = l.x + l.width / 2 - b / 2, hoehe = l.y + l.height / 2 - h / 2;
    const wahl = [[mitte, l.bottom + 14], [l.right + 14, hoehe], [l.x - b - 14, hoehe], [mitte, l.y - h - 14]].map(([x, y]) => [Math.max(14, Math.min(innerWidth - b - 14, x!)), Math.max(14, Math.min(innerHeight - h - 14, y!))] as const);
    const frei = ([x, y]: readonly [number, number]) => !loecher.some((r) => x < r.right && x + b > r.x && y < r.bottom && y + h > r.y);
    const [x, y] = wahl.find(frei) ?? wahl[0]!;
    da = { x, y };
  }
  $effect(() => {
    void halt;
    void karte;
    untrack(messe);
    // Leisten messen sich nach und die Figuren bewegen sich, deshalb nicht nur einmal
    const t = setInterval(messe, 250);
    karte?.querySelector<HTMLElement>('.knopf')?.focus();
    return () => clearInterval(t);
  });
  const fertig = () => (lager.rundgang = null);
  function weiter() {
    papier();
    if (i + 1 < HALTE.length) lager.rundgang = i + 1;
    else fertig();
  }
</script>

<svelte:window onresize={messe} onkeydown={(e) => e.key === 'Escape' && !lager.davor && fertig()} />
<svg class="dunkel" width={gross[0]} height={gross[1]} aria-hidden="true">
  <path fill-rule="evenodd" d="M0 0H{gross[0]}V{gross[1]}H0Z{loecher.map((r) => `M${r.x} ${r.y}h${r.width}v${r.height}h${-r.width}Z`).join('')}" />
  {#each loecher as r, n (n)}<rect x={r.x} y={r.y} width={r.width} height={r.height} rx="6" />{/each}
</svg>
<div class="rundgang blatt" role="dialog" aria-label={halt[1]} style:left="{da.x}px" style:top="{da.y}px" bind:this={karte} {@attach falle}>
  <h2>{halt[1]}</h2>
  <p>{halt[2]}</p>
  <div class="unten">
    <span class="punkte" aria-label="{i + 1} von {HALTE.length}">{#each HALTE as _, n (n)}<i class={{ an: n === i }}></i>{/each}</span>
    {#if i + 1 < HALTE.length}<button class="aus" onclick={fertig}>Überspringen</button>{/if}
    <button class="knopf" onclick={weiter}>{i + 1 < HALTE.length ? 'Weiter' : 'Alles klar'}</button>
  </div>
</div>

<style>
  .dunkel { position: fixed; inset: 0; z-index: 28; }
  path { fill: #0b1422b8; }
  rect { fill: none; stroke: #ffcf4a; stroke-width: 4; }
  .rundgang { position: fixed; z-index: 29; width: 24rem; padding: 1.2rem 1.4rem 1.1rem; outline: none; }
  h2 { font-size: 1.5rem; line-height: 1.15; }
  p { font-size: 1.2rem; line-height: 1.35; margin: 0.35rem 0 1rem; }
  .unten { display: flex; align-items: center; gap: 0.9rem; }
  .punkte { display: flex; gap: 0.35rem; margin-right: auto; }
  .punkte i { width: 0.55rem; height: 0.55rem; border-radius: 50%; background: #cfc8b4; }
  .punkte .an { background: var(--rot); }
  .aus { text-decoration: underline; color: var(--leise); }
  .knopf { background: var(--rot); font-size: 1.15rem; }
  .knopf:hover { background: #a52f1a !important; }
</style>
