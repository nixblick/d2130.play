<script lang="ts">
  import { falle } from './falle';
  import { lager } from './lager.svelte';
  import { AMT_NAME, AMT_TEXT, LAND_NAME, LAND_STADT, RESSORT_NAME } from './namen';
  import { RESSORTS, UMBILDUNG } from '../regeln/land';
  import { holz } from './ton';
  import type { Amt, Ressort } from '../regeln/typen';
  import Figur from './Figur.svelte';
  const an = $derived(lager.angebot!);
  const partei = $derived(lager.einstellungen.partei);
  const namen = $derived(an.regierung.map((p) => lager.partei(p)).join(' und '));
  const land = $derived(an.land);
  const verhandelt = $derived(!(land === 'bw' ? lager.z!.wahlBw : lager.z!.wahlSt)!.regierung.length);
  const WER = $derived({ regierung: 'Die Frau aus der Parteizentrale', opposition: 'Der Mann aus der Fraktion', rat: land === 'bw' ? 'Der Mann aus der Villa auf dem Hügel' : 'Die Vorzimmerdame der Staatskanzlei' });
  /** Im Spieljahr wählt, wer regiert, eine Chefsache. Von „Rolle wechseln“ aus geht es gleich dorthin */
  let oben = $state(false);
  const fragt = $derived(oben || (lager.chefsache === land && an.aemter.includes('regierung')));
  const RUF: Record<Ressort, string> = { verkehr: '„Alles, was rollt, steht oder streikt.“', energie: '„Alles, was brummt, raucht oder sich dreht.“', soziales: '„Alles, was wächst, lernt oder Hilfe braucht.“', geld: '„Alles, was fehlt.“' };
  const satz = $derived({
    regierung: '„Wir sitzen mit am Tisch. Uns fehlt jemand, der zuhören und rechnen kann, möglichst gleichzeitig. Heute noch.“',
    opposition: '„Wir regieren nicht. Also brauchen wir jemanden, der merkt, wenn die anderen es auch nicht tun.“',
    rat: lager.jahr?.jahr.direkt === land ? '„Sie wollten doch regieren, heißt es hier. Der Stuhl ist frei, der Kaffee ist kalt. Kommen Sie?“' : '„Man sagt, Sie hätten vier Wochen lang mit allen geredet. Freiwillig. So jemanden suchen wir.“',
  }[an.wer]);
  const lage = $derived(verhandelt ? `Noch hat niemand eine Mehrheit. Solange bleiben ${namen} geschäftsführend im Amt.` : {
    regierung: `${namen} verhandeln gerade über eine Regierung. Deine Partei ist dabei.`,
    opposition: `${namen} verhandeln über eine Regierung. ${partei ? `${lager.partei(partei)} sitzt im Landtag, aber nicht am Tisch.` : ''}`,
    rat: `${namen} verhandeln gerade über eine Regierung. ${partei ? `${lager.partei(partei)} sitzt nicht im Landtag. ` : ''}Gefragt ist Rat, kein Parteibuch.`,
  }[an.wer]);
  const KNOPF: Record<Amt, string> = { regierung: 'Amt annehmen', opposition: 'In die Opposition gehen', beratung: 'Nur beraten', frei: 'Frei bleiben' };
  function nimm(a: Amt, ressort?: Ressort) {
    holz();
    // Erst nach der Chefsache ist das Amt angenommen
    if (a === 'regierung' && lager.jahr && !ressort) oben = true;
    else {
      oben = false;
      lager.nimm(a, land, ressort);
    }
  }
  const zurueck = $derived(!!lager.jahr?.jahr.land[land].regierte);
  const berlin = $derived(!!lager.jahr?.jahr.bund), anderes = $derived(lager.amt && lager.amt.land !== land ? LAND_STADT[lager.amt.land] : null);
</script>

<div class="schleier">
  <div class="blatt anruf" role="dialog" aria-label="Das Telefon klingelt" {@attach falle}>
    <div class="links privat"><div class="fig"><Figur name={WER[an.wer]} farbe="#b0402c" /></div><b>{WER[an.wer]}</b><small>{LAND_STADT[land]}, 7:40 Uhr</small></div>
    <div class="rechts">
      {#if fragt}
        <h2>Was machst du zur Chefsache?</h2>
        <p class="lage privat">Du stehst an der Spitze von {LAND_NAME[land]}. In einem Bereich hast du selbst das letzte Wort: Was du dort entscheidest, wirkt stärker.{zurueck ? ` Du kommst zurück, das kostet ${UMBILDUNG} Rückhalt.` : ''}</p>
        {#each RESSORTS as r (r)}<button class="wahl privat" data-ressort={r} onclick={() => nimm('regierung', r)}><b>{RESSORT_NAME[r][0]}</b><em>{RESSORT_NAME[r][1]}</em><small>{RUF[r]}</small></button>{/each}
        <button class="doch" onclick={() => { oben = false; lager.chefsache = null; }}>Doch nicht</button>
        <p class="klein">{berlin ? 'Dein Platz in Berlin ist damit frei. ' : anderes ? `Dein Amt in ${anderes} gibst du damit ab. ` : ''}Gleich danach liegen die Regler für den Landeshaushalt oben unter „Landeskasse“.</p>
      {:else}
      <h2>Das Telefon klingelt</h2>
      <p class="lage privat">{lage}</p>
      <p class="satz privat">{satz}</p>
      {#each an.aemter as a (a)}
        <button class="wahl privat" onclick={() => nimm(a)}><b>{KNOPF[a]}</b>{#if a !== 'frei'}<em>{AMT_NAME[a]}</em>{/if}<small>{AMT_TEXT[a]}</small></button>
      {/each}
      <p class="klein">Das Amt gilt nur in {LAND_NAME[land]}. {berlin ? 'Sagst du zu, gibst du deinen Platz in Berlin auf: immer nur ein Amt.' : anderes ? `Sagst du zu, gibst du dein Amt in ${anderes} ab: immer nur eins.` : 'Anderswo bleibst du, wer du warst.'} Zurücktreten geht jeden Morgen, oben unter „Rolle wechseln“. Der Anruf ist erfunden.</p>
      {/if}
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
  .doch { text-decoration: underline; font-weight: 600; padding: 0.2rem 0; }
</style>
