<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { lager } from './ansicht/lager.svelte';
  import { PARTEI_FARBE } from './ansicht/namen';
  import type { Karte } from './karte/art';
  import { Land } from './karte/land';
  import { Tisch } from './tisch/tisch';
  import Start from './ansicht/Start.svelte';
  import Spiel from './ansicht/Spiel.svelte';
  import Marken from './ansicht/Marken.svelte';

  let halter: HTMLDivElement;
  let anteil = $state(0);
  let fehler = $state('');
  let breite = $state(1600);
  let hoehe = $state(1000);
  const e = $derived(lager.einstellungen);
  const mass = $derived(Math.max(0.68, Math.min(1.3, Math.min(breite / 1600, hoehe / 1000))) * e.schrift);

  $effect(() => document.documentElement.style.setProperty('--mass', String(mass)));
  $effect(() => void document.documentElement.classList.toggle('ruhig', e.wenigerBewegung));

  /** Der Tisch, der steht oder gerade gebaut wird. Nur der jüngste Bau darf noch etwas ändern. */
  let gebaut: Karte | undefined, bau = 0;
  async function baue() {
    const ich = ++bau;
    // Erst die Oberfläche abbauen, dann den Tisch darunter wegziehen
    anteil = 0;
    fehler = '';
    await tick();
    if (ich !== bau) return;
    gebaut?.weg();
    gebaut = undefined;
    lager.tisch = null;
    try {
      const neu: Karte = (gebaut = lager.baustein('landkarte') ? new Land(halter, e.stufe, e.wenigerBewegung) : new Tisch(halter, e.stufe, e.wenigerBewegung));
      neu.beimVerlust = () => {
        if (gebaut !== neu) return;
        bau++;
        neu.weg();
        gebaut = undefined;
        lager.tisch = null;
        fehler = 'Der Browser hat der Karte die Grafik weggenommen. Dein Spiel ist gespeichert.';
      };
      await neu.lade((a) => ich === bau && (anteil = a));
      if (ich !== bau) return;
      lager.fahnenFarben = (l) => l.forEach(([g, p]) => neu.setzeFahne(g, p.map((x) => PARTEI_FARBE[x])));
      neu.setzeGerade(lager.baustein('gerade'));
      lager.tisch = neu;
      if (!lager.z) lager.zeit.leere();
      lager.zeigeTisch();
      Object.assign(window, { __tisch: neu, __zeit: lager.zeit });
    } catch (x) {
      if (ich !== bau) return;
      console.error(x);
      gebaut?.weg();
      gebaut = undefined;
      fehler = 'Die Karte lässt sich hier nicht aufbauen. Das Spiel braucht einen Browser mit WebGL 2. Oder es fehlen die Kartendaten im Ordner public.';
    }
  }
  onMount(baue);
  const wahl = $derived(`${e.stufe}, ${lager.baustein('landkarte')}`);
  let steht = '';
  $effect(() => {
    if (steht && wahl !== steht) void baue();
    steht = wahl;
  });
  $effect(() => void (lager.zeit.sofort = e.wenigerBewegung || e.stufe === 'sparsam'));
  // Zurück am Startbildschirm: früher Morgen über ganz Deutschland
  $effect(() => {
    if (lager.z || !lager.tisch?.neu) return;
    lager.zeit.leere();
    lager.tisch.setzeFrei?.({ l: breite * 0.42, o: 30, r: breite - 30, u: hoehe - 30 });
    lager.tisch.fliege('tisch');
  });
  $effect(() => {
    if (lager.tisch) lager.tisch.ruhig = e.wenigerBewegung;
  });
  $effect(() => lager.tisch?.setzeGerade(lager.baustein('gerade')));
  $effect(() => {
    void lager.baustein('farbfahnen');
    if (lager.tisch && lager.z) lager.zeigeFahnen();
  });
</script>

<svelte:window bind:innerWidth={breite} bind:innerHeight={hoehe} />
<div class={['tisch', { neu: lager.baustein('landkarte') }]} bind:this={halter}></div>
{#if !lager.baustein('landkarte')}
  {#if e.stufe !== 'sparsam'}<div class="weich"></div>{/if}
  <div class="rand"></div>
{/if}

{#if breite < 1000}
  <div class="schleier"><div class="blatt hinweis"><h2>Zu klein für die Karte</h2><p>Dieses Spiel braucht einen Bildschirm ab 1000 Punkten Breite, also Notebook oder Rechner.</p></div></div>
{:else if fehler}
  <div class="schleier"><div class="blatt hinweis"><h2>Das hat nicht geklappt</h2><p>{fehler}</p><button class="knopf" onclick={() => void baue()}>Noch einmal versuchen</button></div></div>
{:else if anteil < 1 || !lager.tisch}
  <div class="laedt" role="status">Deutschland wird aufgebaut <i style:width="{anteil * 100}%"></i></div>
{:else if lager.z}
  <Marken />
  <Spiel />
{:else}
  <Start />
{/if}
{#if lager.meldung}<div class="meldung karte" role="status">{lager.meldung}</div>{/if}

<style>
  .tisch { position: fixed; inset: 0; }
  .neu { background: #6fb0cd; }
  .tisch :global(canvas) { display: block; touch-action: none; cursor: grab; }
  .tisch :global(canvas:active) { cursor: grabbing; }
  .weich { position: fixed; inset: 0; pointer-events: none; backdrop-filter: blur(5px); mask-image: linear-gradient(#000 0, #0000 22%, #0000 78%, #000 98%); }
  .rand { position: fixed; inset: 0; pointer-events: none; background: radial-gradient(ellipse 66% 78% at 48% 48%, #0000 62%, #1a0f0688); }
  .laedt { position: fixed; left: 50%; bottom: 12%; translate: -50%; width: 22rem; background: var(--karton); padding: 0.9rem 1.2rem 1.2rem; border-radius: 3px; font-weight: 600; }
  .laedt i { position: absolute; left: 0; bottom: 0; height: 0.35rem; background: var(--rot); transition: width 0.3s; }
  .hinweis { padding: 2rem; max-width: 30rem; }
  .hinweis .knopf { margin-top: 1.2rem; }
  .hinweis p { margin-top: 0.8rem; font-size: 1.1rem; }
  .meldung { position: fixed; left: 50%; bottom: 11.5rem; translate: -50%; padding: 0.8rem 1.4rem; font-weight: 600; z-index: 60; background: var(--tinte); color: #fff; }
</style>
