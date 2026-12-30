<script lang="ts">
  import { lager } from './lager.svelte';
  import { datum } from './namen';
  import { EFSF, EFSF_EIGENE, HAUSHALT } from '../regeln/jahr-daten';
  import { hatMehrheit } from '../regeln/jahr-kern';
  import { mehrheit, sitzeVon } from '../regeln/jahr-wahl';
  import type { Abstimmung } from '../regeln/jahr-typen';
  import Quellen from './Quellen.svelte';
  /** Ein Punkt je Sitz. Die Stimmen laufen ein, ein Klick zählt sofort zu Ende */
  let { a, zu }: { a: Abstimmung; zu: () => void } = $props();
  const j = $derived(lager.jahr!.jahr);
  /** Hier zählt nur, ob genug Ja da sind. In `nein` steht dann, wie viele nötig wären */
  const nurJa = $derived(a.id === 'vertrauen' || a.id === 'misstrauen');
  const alle = $derived(j.wahl && a.tag > j.wahl.tag ? 598 : a.tag >= '2011-05-28' ? 620 : a.tag >= '2011-03-03' ? 621 : 622);
  const noetig = $derived(nurJa ? a.nein : mehrheit(j, a.tag));
  const TITEL = { haushalt: 'Der Haushalt 2012', efsf: 'Mehr Geld für den Rettungsschirm', vertrauen: 'Die Vertrauensfrage', misstrauen: 'Eine andere Regierung?' };
  const FRAGE = {
    haushalt: 'Darf die Regierung 2012 so viel Geld ausgeben, wie es im Haushalt steht?', efsf: 'Deutschland bürgt für Kredite an Eurostaaten in Not. Das Ja ist sicher. Spannend ist, ob es ohne die Opposition reicht.',
    vertrauen: 'Hat die Regierung noch die Mehrheit hinter sich? Wer fehlt oder sich enthält, zählt wie ein Nein.', misstrauen: 'Der Bundestag kann die Regierung nur stürzen, wenn er im selben Moment eine neue wählt.',
  };
  let t = $state(0);
  $effect(() => {
    if (lager.einstellungen.wenigerBewegung) { t = 1; return; }
    let bild = 0, start = 0;
    const lauf = (n: number) => {
      start ||= n;
      // Auf der Zielgeraden langsamer, dort entscheidet es sich
      t = 1 - (1 - Math.min(1, (n - start) / 3600)) ** 2;
      if (n - start < 3600 && t < 1) bild = requestAnimationFrame(lauf);
      else t = 1;
    };
    bild = requestAnimationFrame(lauf);
    return () => cancelAnimationFrame(bild);
  });
  const fertig = $derived(t === 1);
  const ja = $derived(Math.round(a.ja * t)), nein = $derived(nurJa ? 0 : Math.round(a.nein * t));
  /** Halbkreis: Reihen von innen nach außen, sortiert von links nach rechts */
  const punkte = $derived.by(() => {
    const reihen = 11, r = Array.from({ length: reihen }, (_, i) => 78 + i * 11.2), umfang = r.reduce((x, y) => x + y, 0), l: { x: number; y: number; w: number }[] = [];
    let rest = alle;
    r.forEach((q, i) => {
      const n = i === reihen - 1 ? rest : Math.round((alle * q) / umfang);
      rest -= n;
      for (let k = 0; k < n; k++) { const w = Math.PI * (1 - k / (n - 1)); l.push({ x: 200 + q * Math.cos(w), y: 196 - q * Math.sin(w), w }); }
    });
    return l.sort((p, q) => q.w - p.w);
  });
  const eigene = $derived(a.id === 'efsf' && j.chronik.some((m) => m.art === 'abstimmung' && m.tag === a.tag && m.text.startsWith('Rettungsschirm')) ? EFSF_EIGENE - a.x : null);
  const urteil = $derived(a.id === 'efsf' ? (eigene === null ? 'Angenommen, mit Stimmen aus fast allen Fraktionen.' : eigene >= noetig ? `Angenommen. ${eigene} Ja kamen aus der Koalition, ${noetig} hätten gereicht. Sie trägt sich selbst.` : `Angenommen, aber nur mit fremder Hilfe. Aus der Koalition kamen ${eigene} Ja, ${noetig} wären nötig gewesen.`)
    : a.id === 'haushalt' ? (a.angenommen ? 'Angenommen. Der Haushalt 2012 steht.' : `Durchgefallen. ${a.tag < '2011-12-01' ? 'Am 16. Dezember gibt es einen zweiten Versuch.' : 'Ab Januar darf der Staat nur noch zahlen, was schon zugesagt ist.'}`)
    : a.id === 'vertrauen' ? (a.angenommen ? 'Gewonnen. Alle Partner rücken noch einmal zusammen.' : 'Verloren. Der Weg zur Neuwahl ist frei.') : a.angenommen ? 'Es reicht. Die Regierung ist abgelöst.' : 'Es reicht nicht. Die Regierung bleibt im Amt.');
  const fremd = $derived(a.id === 'haushalt' && !hatMehrheit(j) ? a.ja - Math.max(0, sitzeVon(j, a.tag, j.regiert) - 23 - a.x) : 0);
</script>

<p class="klein">{datum(a.tag).wochentag}, {datum(a.tag).tag} 2011, im Bundestag</p>
<h2>{TITEL[a.id]}</h2>
<p>{FRAGE[a.id]}</p>
<div class="saal">
  <svg viewBox="0 0 400 206" aria-hidden="true">
    {#each punkte as p, i (i)}<circle cx={p.x} cy={p.y} r="3.6" class={i < ja ? 'ja' : i >= punkte.length - nein ? 'nein' : ''} />{/each}
  </svg>
  <div class="zahl" aria-hidden="true"><b class="j">{ja}</b><span>Ja</span>{#if nurJa}<b>{noetig}</b><span>nötig</span>{:else}<b class="n">{nein}</b><span>Nein</span>{/if}</div>
</div>
<div aria-live="polite">
  {#if fertig}
    <p class="urteil">{a.ja} Ja, {nurJa ? `nötig sind ${noetig}` : `${a.nein} Nein`}. {urteil}</p>
    {#if a.x}<p>{a.x === 1 ? 'Eine Stimme aus den eigenen Reihen fehlte' : `${a.x} Stimmen aus den eigenen Reihen fehlten`}, weil Partner oder Länder verärgert sind.</p>{/if}
    {#if fremd > 0}<p>{fremd} Ja kamen von Parteien, denen du vorher einen Wunsch erfüllt hast.</p>{/if}
    {#if a.id === 'haushalt' && a.tag < '2011-12-01'}<p class="klein">In echt: {HAUSHALT.ja} Ja, {HAUSHALT.abgegeben - HAUSHALT.ja} Nein. Quelle: <Quellen ids={['bt_nov']} /></p>
    {:else if a.id === 'efsf'}<p class="klein">In echt: {EFSF.ja} Ja, {EFSF.nein} Nein, {EFSF_EIGENE} Ja aus der Koalition. Quelle: <Quellen ids={['bt_efsf']} /></p>
    {:else}<p class="klein">Diese Abstimmung gab es 2011 nicht. Die Sitze sind echt, das Ergebnis ist Spielannahme.</p>{/if}
  {/if}
</div>
<button class="knopf" onclick={() => (fertig ? zu() : (t = 1))}>{fertig ? 'Weiter' : 'Gleich zum Ergebnis'}</button>

<style>
  h2 { font-size: 2rem; line-height: 1.1; margin: 0.2rem 0 0.4rem; }
  p { line-height: 1.38; margin-top: 0.3rem; }
  .saal { position: relative; width: min(30rem, 100%); margin: 0.6rem auto 0; }
  svg { display: block; width: 100%; }
  circle { fill: #cfc9b8; }
  .ja { fill: #2f7d4f; }
  .nein { fill: #c23a22; }
  .zahl { position: absolute; left: 0; right: 0; bottom: 0.1rem; margin: 0 auto; width: max-content; display: grid; grid-template-columns: 5rem 5rem; grid-auto-flow: column; grid-template-rows: auto auto; text-align: center; line-height: 1; }
  .zahl b { font-size: 2.1rem; font-variant-numeric: tabular-nums; }
  .zahl .j { color: #1f6b3e; }
  .zahl .n { color: #b02d17; }
  .urteil { font-size: 1.3rem; font-weight: 600; line-height: 1.3; }
  .knopf { margin-top: 1rem; }
</style>
