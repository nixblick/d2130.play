<script lang="ts">
  import { falle } from './falle';
  import { lager } from './lager.svelte';
  import { AMT_NAME, AMT_TEXT } from './namen';
  import { holz } from './ton';
  import type { Amt } from '../regeln/typen';
  import Figur from './Figur.svelte';
  const an = $derived(lager.angebot!);
  const partei = $derived(lager.einstellungen.partei);
  const namen = $derived(an.regierung.map((p) => lager.partei(p)).join(' und '));
  const verhandelt = $derived(!lager.z!.wahlSt!.regierung.length);
  const WER = { regierung: 'Die Frau aus der Parteizentrale', opposition: 'Der Mann aus der Fraktion', rat: 'Die Vorzimmerdame der Staatskanzlei' };
  const satz = $derived({
    regierung: '„Wir sitzen mit am Tisch. Uns fehlt jemand, der zuhören und rechnen kann, möglichst gleichzeitig. Heute noch.“',
    opposition: '„Wir regieren nicht. Also brauchen wir jemanden, der merkt, wenn die anderen es auch nicht tun.“',
    rat: '„Man sagt, Sie hätten vier Wochen lang mit allen geredet. Freiwillig. So jemanden suchen wir.“',
  }[an.wer]);
  const lage = $derived(verhandelt ? `Noch hat niemand eine Mehrheit. Solange bleiben ${namen} geschäftsführend im Amt.` : {
    regierung: `${namen} verhandeln ab heute über eine Regierung. Deine Partei ist dabei.`,
    opposition: `${namen} verhandeln über eine Regierung. ${partei ? `${lager.partei(partei)} sitzt im Landtag, aber nicht am Tisch.` : ''}`,
    rat: `${namen} verhandeln ab heute über eine Regierung. ${partei ? `${lager.partei(partei)} sitzt nicht im Landtag. ` : ''}Gefragt ist Rat, kein Parteibuch.`,
  }[an.wer]);
  const KNOPF: Record<Amt, string> = { regierung: 'Amt annehmen', opposition: 'In die Opposition gehen', beratung: 'Nur beraten', frei: 'Frei bleiben' };
  function nimm(a: Amt) {
    holz();
    lager.nimm(a);
  }
</script>

<div class="schleier">
  <div class="blatt anruf" role="dialog" aria-label="Das Telefon klingelt" {@attach falle}>
    <div class="links privat"><div class="fig"><Figur name={WER[an.wer]} farbe="#b0402c" /></div><b>{WER[an.wer]}</b><small>Magdeburg, 7:40 Uhr</small></div>
    <div class="rechts">
      <h2>Das Telefon klingelt</h2>
      <p class="lage privat">{lage}</p>
      <p class="satz privat">{satz}</p>
      {#each an.aemter as a (a)}
        <button class="wahl privat" onclick={() => nimm(a)}><b>{KNOPF[a]}</b>{#if a !== 'frei'}<em>{AMT_NAME[a]}</em>{/if}<small>{AMT_TEXT[a]}</small></button>
      {/each}
      <p class="klein">Das Amt gilt nur in Sachsen-Anhalt. In Berlin und Stuttgart bleibst du, wer du warst. Zurücktreten geht jeden Morgen, oben unter „Rolle wechseln“. Der Anruf ist erfunden.</p>
    </div>
  </div>
</div>

<style>
  .anruf { display: grid; grid-template-columns: 14rem 1fr; width: 56rem; max-width: 94vw; }
  .links { background: var(--holz); padding: 1.5rem 1.1rem; text-align: center; }
  .fig { height: 13rem; margin-bottom: 0.7rem; }
  .links b { display: block; font-size: 1.15rem; line-height: 1.2; }
  .links small { color: var(--leise); }
  .rechts { padding: 1.6rem 1.8rem; }
  h2 { font-size: 1.9rem; line-height: 1.1; margin-bottom: 0.5rem; }
  .lage { font-size: 1.08rem; line-height: 1.35; margin-bottom: 0.8rem; }
  .satz { font-size: 1.35rem; font-weight: 600; line-height: 1.28; margin-bottom: 1rem; }
  .wahl { display: grid; grid-template-columns: 1fr auto; gap: 0.15rem 0.8rem; width: 100%; border: 2px solid var(--tinte); border-radius: 4px; background: #fff; padding: 0.65rem 0.9rem; margin-bottom: 0.55rem; }
  .wahl:hover { background: #fff6d6; }
  .wahl b { font-size: 1.12rem; }
  .wahl em { font-style: normal; font-weight: 600; color: var(--leise); }
  .wahl small { grid-column: 1/3; font-size: 0.96rem; color: var(--leise); line-height: 1.3; }
  .klein { margin-top: 0.7rem; line-height: 1.35; }
</style>
