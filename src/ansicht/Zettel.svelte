<script lang="ts">
  import { lager } from './lager.svelte';
  import { AMT_NAME, FARBE_NAME } from './namen';
  import { FARBEN, terminGrund } from '../regeln/spiel';
  import Zeichen from './Zeichen.svelte';
  import type { Thema } from '../regeln/typen';
  import { hinweis } from './hinweis';
  import { papier } from './ton';
  const z = $derived(lager.z!);
  const anderswo = $derived(z.phase === 'planen' && lager.zeigt('gebiete') ? lager.gebiete.filter((g) => g.zahl && g.id !== lager.gebiet) : []);
  let zieht = $state<{ t: Thema; x: number; y: number; weit: boolean } | null>(null);

  function runter(e: PointerEvent, t: Thema) {
    if (z.phase !== 'planen' || e.button) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    zieht = { t, x: e.clientX, y: e.clientY, weit: false };
  }
  function bewegt(e: PointerEvent) {
    if (!zieht) return;
    if (!zieht.weit && Math.hypot(e.clientX - zieht.x, e.clientY - zieht.y) < 6) return;
    zieht = { ...zieht, x: e.clientX, y: e.clientY, weit: true };
  }
  function hoch(e: PointerEvent) {
    const q = zieht;
    zieht = null;
    if (!q?.weit) return;
    const ziel = document.elementsFromPoint(e.clientX, e.clientY).map((n) => (n as HTMLElement).closest<HTMLElement>('[data-platz]')).find(Boolean);
    if (ziel) lege(q.t.id, Number(ziel.dataset.platz));
    geradeGezogen = true;
    setTimeout(() => (geradeGezogen = false));
  }
  let geradeGezogen = false;
  function lege(id: string, stelle?: number) {
    const grund = lager.planeUm(id, stelle);
    if (grund) lager.sage(grund);
    else papier();
  }
</script>

<div class={['zettel', { ruht: z.phase !== 'planen' }]}>
  {#if lager.einfach}<h2>Such dir etwas aus</h2>
  {:else}
  {#if lager.zeigt('gebiete')}<div class="gebiete" role="group" aria-label="Fragen aus welchem Gebiet?">
    {#each lager.gebiete as g (g.id)}<button class={{ an: g.id === lager.gebiet }} aria-pressed={g.id === lager.gebiet} onclick={() => lager.springe(g.id === 'bund' ? 'tisch' : g.id)}>{g.name}<b>{g.zahl}</b></button>{/each}
  </div>{/if}
  <h2>{lager.amtHier ? `Hier sprichst du im Amt: ${AMT_NAME[lager.amtHier]}` : 'Drei Termine am Tag schaffst du'}</h2>
  <div class="arten">{#each FARBEN as f (f)}<span style:--c="var(--{f})"><i><Zeichen art={f} /></i>{FARBE_NAME[f]}</span>{/each}</div>
  {/if}
  {#each lager.themen as t, i (t.id)}
    <button
      data-frage={t.id} class={['z', { drin: lager.plan.includes(t.id), zu: !!terminGrund(t, lager.presse), frist: t.frist }]}
      style:--c="var(--{t.farbe})" style:--r="{[-0.5, 0.4, -0.2, 0.6, -0.4, 0.3][i % 6]}deg" disabled={z.phase !== 'planen'}
      onpointerdown={(e) => runter(e, t)} onpointermove={bewegt} onpointerup={hoch} onpointercancel={() => (zieht = null)}
      onclick={() => !geradeGezogen && lege(t.id)} title={t.worum && lager.text(t.worum)}
    ><i class="zeichen"><Zeichen art={t.farbe} /></i><b>{lager.text(t.titel)}</b><em>{t.std} Std</em><small>{#if lager.einfach}{t.ort}{:else}{t.ort}, <span class={{ eilig: t.frist }}>{hinweis(t)}</span>{/if}</small></button>
  {:else}{#if !lager.einfach}<p class="leer">{anderswo.length ? `Hier wartet heute nichts auf dich. Anderswo schon:` : 'Hier wartet heute nichts auf dich.'}</p>{/if}
    {#each anderswo as g (g.id)}<button class="hin" onclick={() => lager.springe(g.id === 'bund' ? 'tisch' : g.id)}>{g.zahl === 1 ? 'Eine Frage' : `${g.zahl} Fragen`}: {g.name}</button>{/each}
  {/each}
  {#if lager.einfach && lager.neueKarte}<button class="mehr" onclick={() => lager.tausche()}>Doch wie vorher</button>{/if}
</div>
{#if zieht?.weit}<div class="z geist" style:--c="var(--{zieht.t.farbe})" style:left="{zieht.x}px" style:top="{zieht.y}px"><i class="zeichen"><Zeichen art={zieht.t.farbe} /></i><b>{lager.text(zieht.t.titel)}</b><em>{zieht.t.std} Std</em></div>{/if}

<style>
  .zettel { position: fixed; left: 1rem; top: var(--oben); width: 17.8rem; max-height: calc(100vh - 0.4rem - var(--oben)); overflow: hidden auto; scrollbar-width: thin; padding: 0 0.4rem 0.4rem 0; z-index: 4; }
  .ruht { opacity: 0.55; }
  h2 { font-size: 1.08rem; color: #fff; text-shadow: 0 1px 4px #000, 0 0 10px #000; margin-bottom: 0.35rem; }
  .arten { display: flex; justify-content: space-between; background: var(--tinte); color: #fff; font-size: 0.86rem; font-weight: 600; padding: 0.28rem 0.5rem; margin-bottom: 0.4rem; border-radius: 2px; }
  .arten span { display: grid; justify-items: center; }
  .arten i { background: var(--c); padding: 0.12rem; border-radius: 2px; margin-bottom: 0.1rem; }
  .zeichen { position: absolute; left: 0; top: 0; bottom: 0; width: 1.6rem; background: var(--c); color: #fff; display: grid; place-items: center; }
  .z { display: grid; grid-template-columns: 1fr auto; column-gap: 0.5rem; width: 100%; background: var(--papier); position: relative; padding: 0.3rem 0.55rem 0.35rem 2.1rem; margin-bottom: 0.34rem; box-shadow: 1px 3px 5px #0005; transform: rotate(var(--r, 0deg)); touch-action: none; cursor: grab; transition: transform 0.12s, translate 0.12s; }
  .z:hover:not(:disabled) { translate: 0.3rem 0; }
  .z b { font-weight: 600; line-height: 1.13; font-size: 0.98rem; }
  .z em { font-style: normal; font-weight: 600; font-size: 0.92rem; }
  .z small { grid-column: 1/3; font-size: 0.83rem; color: var(--leise); line-height: 1.2; }
  .eilig { color: var(--rot); font-weight: 700; }
  .zu { opacity: 0.6; }
  .leer { color: #fff; text-shadow: 0 1px 4px #000; margin-bottom: 0.4rem; }
  .hin { display: block; width: 100%; background: var(--papier); font-weight: 600; padding: 0.4rem 0.6rem; margin-bottom: 0.3rem; border-radius: 2px; box-shadow: 1px 3px 5px #0005; text-align: left; }
  .mehr { color: #fff; font-weight: 600; text-decoration: underline; text-shadow: 0 1px 4px #000, 0 0 10px #000; padding: 0.3rem 0.2rem; }
  .gebiete { display: grid; gap: 0.2rem; margin-bottom: 0.5rem; }
  .gebiete button { display: flex; justify-content: space-between; background: var(--papier); padding: 0.22rem 0.6rem; font-weight: 600; font-size: 0.95rem; border-radius: 2px; box-shadow: 0 1px 3px #0005; }
  .gebiete button:hover { background: var(--holz); }
  .gebiete .an { background: var(--tinte) !important; color: #fff; }
  .drin { background: #cbc5b4; color: #45402f; box-shadow: none; }
  .drin small { color: #45402f; }
  .geist { position: fixed !important; width: 16rem; translate: -50% -50%; rotate: 2deg; pointer-events: none; z-index: 50; }
</style>
