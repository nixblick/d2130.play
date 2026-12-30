<script lang="ts">
  import { falle } from './falle';
  import { lager } from './lager.svelte';
  import { datum, PARTNER_FARBE } from './namen';
  import { partnerIn, sitzeVon } from '../regeln/jahr-wahl';
  import { abwendbarBis, NETZ, treffenGrund, type Weg, type WegId } from '../regeln/netz';
  import type { PartnerId } from '../regeln/jahr-typen';
  import Draht from './Draht.svelte';
  import Quellen from './Quellen.svelte';
  import { holz } from './ton';
  /** Die Koalition ist weg oder die Vertrauensfrage verloren: Wer könnte jetzt mit wem? Eine Neuwahl ist nur eine Möglichkeit von mehreren */
  const z = $derived(lager.jahr!), l = $derived(lager.wege), frist = $derived(abwendbarBis(z));
  const alle = $derived(z.tag < '2011-03-03' ? 622 : z.tag < '2011-05-28' ? 621 : 620);
  const name = (p: PartnerId) => lager.text(lager.reg.partner.find((x) => x.id === p)!.name);
  const TITEL: Record<WegId, [string, string]> = {
    schwarz_gelb: ['Noch einmal mit dem alten Partner', 'Die Mehrheit steht wieder. Das Vertrauen noch nicht.'],
    schwarz_rot: ['Die beiden Großen zusammen', 'Eine riesige Mehrheit. Leicht einig wird man sich trotzdem nicht.'],
    schwarz_gruen: ['Etwas ganz Neues', 'Das gab es im Bund noch nie.'],
  };
  const zu = () => (lager.wegeVertagt = true);
  function nimm(w: Weg) {
    holz();
    if (lager.tue({ a: 'mehrheit', mit: w.id })) zu();
  }
</script>

<div class="schleier fest">
  <div class="blatt" role="dialog" aria-label="Wer regiert jetzt?" {@attach falle}>
    <h2>Wer regiert jetzt?</h2>
    <p class="unter">{frist ? `Die Neuwahl ist angesetzt. Bis zum ${datum(frist).tag} lässt sie sich noch abwenden, wenn eine neue Mehrheit steht.` : z.jahr.bund === 'opposition' ? 'Die Regierung hat ihre Mehrheit verloren und sucht Partner. Du kannst mitregieren.' : 'Neu gewählt werden muss nicht. Andere Parteien können mit euch regieren, wenn ihr euch einigt.'}</p>
    <div class="wege">
      {#each l as w (w.id)}
        {const treff = $derived(treffenGrund(z, w.mit))}
        <section data-weg={w.id}>
          <h3>{TITEL[w.id][0]}</h3>
          <p class="wer">{#each ['schwarz', w.mit] as const as p (p)}<span><i style:background={PARTNER_FARBE[p]}></i>{name(p)}</span>{/each}</p>
          <div class="sitze" role="img" aria-label="{w.sitze} Sitze, {w.noetig} sind die Mehrheit">{#each partnerIn(w.id) as p (p)}<u style:width="{(sitzeVon(z.jahr, z.tag, [p]) / alle) * 100}%" style:background={PARTNER_FARBE[p]}></u>{/each}<s style:left="{(w.noetig / alle) * 100}%"></s></div>
          <p><b>{w.sitze} Sitze</b>, {w.sitze >= w.noetig ? `${w.noetig} reichen.` : `${w.noetig - w.sitze} fehlen. Jede Abstimmung wird knapp.`}</p>
          <p>{TITEL[w.id][1]}</p>
          {#if w.preis.length}<p class="preis"><b>{z.jahr.bund === 'opposition' ? 'Das setzt ihr durch:' : 'Das wollen sie dafür:'}</b>{#each w.preis as x (x.nr)}<span>{lager.text(x.text)}</span>{/each}</p>{/if}
          <p class="kennt">Ihr kennt euch: <Draht p={w.mit} /></p>
          {#if !w.grund}<button class="knopf ja" onclick={() => nimm(w)}>Zusammen regieren</button>
          {:else}<p class="klein">{w.grund}.</p><button class="knopf hell" disabled={!!treff} onclick={() => { holz(); lager.tue({ a: 'treffen', an: w.mit }); }}>Unter vier Augen treffen<small>{treff ?? `Akku −${NETZ.treffenAkku}`}</small></button>{/if}
        </section>
      {/each}
    </div>
    <div class="reihe"><button class="knopf hell" onclick={zu}>{frist ? 'Es bei der Neuwahl lassen' : 'Heute nicht entscheiden'}</button>
      <p class="klein">Du kannst das jeden Morgen oben über „{z.jahr.wahltag ? 'Wahlkampf' : 'Ohne eigene Mehrheit'}“ wieder öffnen. So steht es im Grundgesetz: <Quellen ids={['gg_regierung']} /> Sitze: <Quellen ids={['dhb_fraktionen', 'dhb_mitglieder']} /></p></div>
  </div>
</div>

<style>
  .fest { position: fixed; }
  .blatt { width: 66rem; max-width: calc(100vw - 2rem); padding: 1.5rem 1.8rem; max-height: calc(100vh - 2rem); }
  h2 { font-size: 2.1rem; line-height: 1.1; }
  .unter { font-size: 1.2rem; line-height: 1.36; margin: 0.3rem 0 1rem; }
  .wege { display: grid; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); gap: 0.9rem; }
  section { display: flex; flex-direction: column; gap: 0.45rem; background: #fff; border: 2px solid #cfc8b4; border-radius: 4px; padding: 0.9rem 1rem 1rem; line-height: 1.34; }
  h3 { font-size: 1.25rem; line-height: 1.15; }
  .wer { display: flex; flex-wrap: wrap; gap: 0 0.9rem; font-weight: 600; }
  .wer i { display: inline-block; width: 0.8rem; height: 0.8rem; border-radius: 50%; margin: 0 0.3rem 0 0; }
  .sitze { position: relative; display: flex; height: 1.3rem; background: #d3d0c4; }
  .sitze u { height: 100%; }
  .sitze s { position: absolute; top: -0.35rem; bottom: -0.35rem; width: 4px; margin-left: -2px; background: var(--rot); outline: 1px solid #fff; }
  .preis span { display: block; padding-left: 0.8rem; border-left: 4px solid #d08a1d; margin-top: 0.25rem; }
  .kennt { margin-top: auto; padding-top: 0.4rem; display: flex; align-items: center; gap: 0.6rem; }
  .ja { background: var(--rot); }
  .ja:hover { background: #a52f1a !important; }
  .knopf small { display: block; font-weight: 500; font-size: 0.85rem; }
  .reihe { display: flex; align-items: center; gap: 1.2rem; margin-top: 1.1rem; }
  .reihe .knopf { flex: none; }
</style>
