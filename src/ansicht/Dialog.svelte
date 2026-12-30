<script lang="ts">
  import { lager } from './lager.svelte';
  import { FARBE_HEX, FARBE_NAME } from './namen';
  import { AKKU_MATT, istStill, gemischt, gesperrt, pfeile, privatGewinn, sichtbar, verschiebung, wirklich } from '../regeln/spiel';
  import Figur from './Figur.svelte';
  import Person from './Person.svelte';
  import { launeVon, WER_WILL } from './leute';
  import Wirkung from './Wirkung.svelte';
  import Effekt from './Effekt.svelte';
  import { ausLetzte, leer, probe, roteLinien } from './vorschau';
  import { gesperrtJahr } from '../regeln/jahr';
  import { aktiv } from '../regeln/jahr-geld';
  import { nurDu } from './nurDu';
  import type { Antwort } from '../regeln/typen';
  import { glocke, papier } from './ton';
  const inhalte = $derived(lager.inhalte);
  const z = $derived(lager.z!);
  const t = $derived(z.phase === 'termin' ? inhalte.themen.find((x) => x.id === z.plan[z.stelle])! : null);
  const p = $derived(z.phase === 'privat' ? inhalte.privat.find((x) => x.id === z.privatHeute)! : null);
  const wer = $derived(p ? WER_WILL[p.id]?.[0] : undefined);
  const gewinn = $derived(p ? privatGewinn(p, z.presseAbend) : null);
  const antworten = $derived(z.runde && t ? gemischt(t.id, sichtbar(z, z.runde)).map((a) => {
    const w = wirklich(z, a.w, t.farbe, t.id);
    const j = lager.jahr, zu = j ? gesperrtJahr(z, a, inhalte) : gesperrt(z, a);
    // Geld, Partner und Gruppen zeigt das Spieljahr vorher: Wer beschließt, hat die Zahlen vor sich. An stillen Tagen rechnet niemand vor
    const e = j && a.w.jahr && !zu && !istStill(z.tag) ? probe(j, { a: 'antwort', wahl: a.id }) : null;
    return { a, zu, e: e && !leer(e) ? e : null, rot: j && !zu ? roteLinien(z.runde!.zweite ? z.antworten[t.id]! : t.id, a) : [], w: lager.baustein('danach') ? nurDu(verschiebung(z, w)) : { ...pfeile(w), mehr: verschiebung(z, w) } };
  }) : []);
  /** Steht zu einem der Posten schon etwas auf dem Blatt, ist die Zahl daneben kleiner als im Text der Antwort */
  const schonDran = (a: Antwort) => [...(a.w.jahr?.subvention ?? []), ...(a.w.jahr?.steuer ?? [])].some((s) => aktiv(lager.jahr!.jahr, s.id));
  const folge = $derived(z.phase === 'termin' && !z.runde ? z.folgen.at(-1)! : null);
  /** Einfach: Die Folge samt Haken steht erst nach der Antwort da. So sieht man, woher das Minus kommt */
  const haken = $derived.by(() => {
    if (!folge || !t || !lager.einfach || folge.echt) return null;
    let l = t.antworten, a: Antwort | undefined;
    for (const id of z.antworten[t.id]?.split('.').slice(1) ?? []) l = (a = l.find((x) => x.id === id))?.weiter?.antworten ?? [];
    return a ? a.f + (/[.!?“]$/.test(a.f) ? '' : '.') : null;
  });
  const gewirkt = $derived(folge && lager.jahr && !istStill(z.tag) ? ausLetzte(lager.jahr) : null);
  let blatt = $state<HTMLDivElement>();
  /** Einfach: höchstens drei Antworten, keine gesperrten. Der Rest liegt hinter einem Knopf */
  let alleAntworten = $state(false), echtAuf = $state(false);
  const offen = $derived(antworten.filter((x) => !x.zu));
  const gezeigt = $derived(!lager.einfach ? antworten : alleAntworten ? offen : offen.slice(0, 3));

  function antworte(id: string) {
    papier();
    lager.tue({ a: 'antwort', wahl: id });
    if (!lager.z!.runde && t) {
      glocke();
      if (!lager.leute) lager.tisch?.stelleFiguren(t.ort, 9, FARBE_HEX[t.farbe]);
    }
  }
  const weiter = () => lager.tue({ a: 'weiter' });
  /** So viele Antworten liegen unter dem Rand. Ohne Hinweis bemerkt man sie nicht, wenn der Rand genau zwischen zwei Antworten liegt */
  let unten = $state(0);
  function sichte() {
    const rand = blatt?.getBoundingClientRect().bottom ?? 0;
    unten = [...(blatt?.querySelectorAll('.antwort') ?? [])].filter((a) => a.getBoundingClientRect().bottom > rand + 4).length;
  }
  /** Fenster, Schrift und Bausteine ändern die Höhe */
  function messe(e: HTMLElement) {
    const o = new ResizeObserver(sichte);
    o.observe(e);
    return () => o.disconnect();
  }
  $effect(() => {
    void z.runde;
    alleAntworten = echtAuf = false;
    blatt?.focus();
    // Jede Runde beginnt oben, auch wenn man eben noch ganz unten geantwortet hat
    blatt?.scrollTo(0, 0);
    sichte();
  });
  function taste(e: KeyboardEvent) {
    if (e.repeat || lager.davor || (e.target instanceof Element && e.target.closest('input, select, textarea'))) return;
    // Eingabe oder Leertaste blättert weiter, außer ein Knopf oder Link ist gerade selbst dran
    if ((e.key === 'Enter' || e.key === ' ') && !z.runde && !(e.target instanceof Element && e.target.closest('button, a, summary'))) {
      e.preventDefault();
      weiter();
      return;
    }
    const n = Number(e.key) - 1;
    if (gezeigt[n] && !gezeigt[n].zu) antworte(gezeigt[n].a.id);
  }
</script>

<svelte:window onkeydown={taste} />
{#if !lager.schaut}<div class={['dunkel', { neu: lager.neueKarte }]}></div>{/if}
<div class={['dialog blatt', { schaut: lager.schaut, seite: lager.neueKarte && !lager.schaut }]} role="dialog" aria-label={t ? lager.text(t.titel) : p?.titel} tabindex="-1" bind:this={blatt} onscroll={sichte} {@attach messe}>
  {#if t}
    <div class="links">
      <div class="fig"><Figur name={t.figur} farbe={FARBE_HEX[t.farbe]} /></div>
      <b>{lager.text(t.figur)}</b><small>{lager.text(t.rolle)}</small>
      {#if !lager.einfach}<p>{lager.text(z.runde?.lage ?? t.lage)}</p>
      <span class="art" style:background="var(--{t.farbe})">{FARBE_NAME[t.farbe]}, {t.std} Std</span>{/if}
    </div>
    <div class="rechts" {@attach messe}>
      {#if z.runde}
        {#if t.worum && !z.runde.zweite}<p class={['worum', { gross: lager.einfach }]}><b>Worum es geht</b> {lager.text(t.worum)}</p>{/if}
        <p class={['satz', { leise: lager.einfach && t.worum && !z.runde.zweite }]}>{lager.text(z.runde.satz)}</p>
        {#if z.presseHeute && z.runde.presse}<p class="ruf"><b>Die Reporterin:</b> {lager.text(z.runde.presse)}</p>{/if}
        {#if z.akku < AKKU_MATT}<p class="leer">Dein Akku ist fast leer. Alles, was du sagst, wirkt nur halb.</p>{/if}
        {#each gezeigt as { a, zu, w, e, rot } (a.id)}
          <button class="antwort" data-id={a.id} disabled={!!zu} onclick={() => antworte(a.id)}>
            <b>{lager.text(a.t)}</b>
            {#if !lager.einfach}{#if a.spart}<em>{a.spart / 60} Std eher Feierabend</em>{/if}
            <small>{lager.text(zu ?? a.f)}</small>
            {#if !zu}<Wirkung {...w} />{/if}{/if}
            {#each rot as p (p)}<strong>Rote Linie: {lager.text(lager.reg.partner.find((x) => x.id === p)!.name)}. {lager.jahr!.jahr.regiert.includes(p) ? 'Das gibt sofort Krach.' : 'Hilft dir danach zwei Monate nicht.'}</strong>{/each}
            {#if e && !lager.einfach}<div class="jahr"><Effekt {e} zeile level={false} />{#if schonDran(a)}<p>Gerechnet ist nur, was zu deinen früheren Beschlüssen dazukommt.</p>{/if}</div>{/if}
          </button>
        {/each}
        {#if lager.einfach && offen.length > gezeigt.length}<button class="andere" onclick={() => (alleAntworten = true)}>{offen.length - gezeigt.length === 1 ? 'Noch eine andere Antwort' : `Noch ${offen.length - gezeigt.length} andere Antworten`}</button>{/if}
        {#if lager.baustein('danach') && z.tagNr === 0 && !lager.einfach}<p class="klein">{lager.jahr ? 'An den Antworten stehen Geld, Parteien und Gruppen und was sie dich selbst kosten. Was sie sonst im Land bewirken, siehst du danach.' : 'An den Antworten steht nur, was sie dich selbst kosten oder dir bringen. Was sie im Land bewirken, siehst du danach.'}</p>{/if}
        <!-- Nur fürs Auge und die Maus: Mit Tab und Vorlesen erreicht man die Antworten ohnehin -->
        {#if unten}<button class="mehr" tabindex="-1" aria-hidden="true" onclick={() => blatt?.scrollTo(0, blatt.scrollHeight)}>{unten === 1 ? 'Noch eine Antwort' : `Noch ${unten} Antworten`} weiter unten ▼</button>{/if}
      {:else if folge}
        <p class="satz">{lager.text(folge.rueckblick)}.</p>
        {#if haken}<p class="haken">{lager.text(haken)}</p>{/if}
        {#if gewirkt && !lager.einfach}<div class="kasse"><Effekt e={gewirkt} level={false} zeile /></div>{/if}
        {#if folge.echt && !gewirkt}<p class="echt">Kurs wie in echt. Es ändert sich nichts.</p>
        {:else}<div class="folgen"><Wirkung gut={folge.gut} schlecht={folge.schlecht} mehr={folge.mehr} /></div>{/if}
        {#if t.hintergrund && lager.einfach && !echtAuf}<button class="andere" onclick={() => (echtAuf = true)}>Und wie war es wirklich?</button>
        {:else if t.hintergrund}
          <div class="wahr"><b>Was wirklich geschah</b> {lager.text(t.hintergrund.geschehen)}
            {#each t.hintergrund.quellen ?? [] as id (id)}{const q = $derived(inhalte.quellen.find((x) => x.id === id)!)}<a href={q.link} target="_blank" rel="noopener noreferrer" title="{q.titel}, {q.datum}, abgerufen {q.abruf}">{q.herausgeber}</a>{/each}
          </div>
        {/if}
        <button class="knopf" onclick={weiter}>Weiter</button>
      {/if}
    </div>
  {:else if p}
    <div class="links privat"><div class="fig">{#if lager.leute}<Person wer={wer ?? 'schatz'} laune={z.presseAbend ? launeVon(z.nah) : 'froh'} winkt={!!wer && !z.presseAbend} schlaeft={!wer} />{:else}<Figur name={p.id} farbe="#7a4a86" />{/if}</div>
      {#if lager.leute && wer}<b>{lager.name(wer)}</b><small>Feierabend, {p.std} Std</small>{:else}<b>Feierabend</b><small>{p.std} Std</small>{/if}</div>
    <div class="rechts">
      <p class="satz">{p.titel}</p>
      <p class="text">{lager.text(z.presseAbend ? p.mit : p.ohne)}</p>
      {#if gewinn}<p class="plus">{[['Akku', gewinn.akku], ['Familie und Freunde', gewinn.nah], ['Beliebtheit', gewinn.beliebt]].filter(([, v]) => v).map(([n, v]) => `${n} +${v}`).join(', ')}</p>{/if}
      <button class="knopf" onclick={weiter}>Weiter</button>
    </div>
  {/if}
</div>

<style>
  .haken { font-size: 1.12rem; line-height: 1.4; margin: -0.4rem 0 0.8rem; max-width: 46rem; }
  .wahr { background: var(--holz); padding: 0.7rem 0.9rem; border-radius: 3px; line-height: 1.4; margin-bottom: 1.4rem; }
  .wahr b { display: block; }
  .wahr a { margin-right: 0.8rem; }
  .plus { font-weight: 700; font-size: 1.15rem; margin-bottom: 1rem; }
  .leer { color: #9a2a14; font-weight: 600; margin-bottom: 0.6rem; }
  .dunkel { position: fixed; inset: 0; background: #120c0677; z-index: 6; }
  .dialog { position: fixed; left: 19.4rem; right: 23.6rem; max-width: 60rem; margin: 0 auto; top: 6.6rem; max-height: calc(100vh - 8rem); z-index: 21; display: grid; grid-template-columns: 15rem 1fr; min-height: 32rem; outline: none; }
  /* Karte ohne Tisch: Der Ort bleibt links zu sehen, das Gespräch steht rechts daneben */
  .dunkel.neu { background: linear-gradient(90deg, #0b172a00 30%, #0b172a66 62%); }
  .seite { left: auto; right: 23.6rem; margin: 0; width: min(41rem, calc(100vw - 23.6rem - 24rem)); top: calc(var(--oben) + 0.2rem); max-height: calc(100vh - var(--oben) - var(--plan, 0px) - 2.2rem); min-height: 0; grid-template-columns: 11.5rem 1fr; box-shadow: 0 0.8rem 2.4rem #0b1a2a66; }
  .seite .links { padding: 1.1rem 0.5rem; }
  .seite .links b { font-size: 1.1rem; }
  .seite .fig { height: 10rem; }
  .seite .links p { font-size: 0.95rem; }
  .seite .rechts { padding: 1.1rem 1.2rem; }
  .seite .satz { font-size: 1.32rem; }
  /* Unten schmal, damit man den Tisch sieht */
  .schaut { top: auto; bottom: 1rem; left: 1rem; min-height: 0; max-height: 46vh; grid-template-columns: 9rem 1fr; box-shadow: 0 6px 24px #0009; }
  .schaut .links { padding: 1rem 0.4rem; }
  .schaut .links p, .schaut .art { display: none; }
  .schaut .links b { font-size: 1.05rem; }
  .schaut .fig { height: 8rem; }
  .schaut .rechts { padding: 1.1rem 1.5rem; }
  .schaut .satz { font-size: 1.3rem; margin-bottom: 0.6rem; }
  .schaut .folgen, .schaut .echt, .schaut .wahr { margin-bottom: 0.8rem; }
  .links { background: var(--holz); padding: 1.5rem 1.1rem; text-align: center; }
  .fig { height: 14rem; margin-bottom: 0.7rem; }
  .links b { display: block;  font-size: 1.25rem; line-height: 1.2; }
  .links small { color: var(--leise); font-size: 0.95rem; }
  .links p { margin: 1rem 0; line-height: 1.35; }
  .art { color: #fff; font-weight: 600; font-size: 0.9rem; padding: 0.2rem 0.6rem; border-radius: 2px; }
  .rechts { padding: 1.6rem 1.8rem; }
  .satz { font-size: 1.5rem; font-weight: 600; line-height: 1.26; margin-bottom: 1rem; }
  .worum { background: #e6eef6; border-radius: 3px; padding: 0.55rem 0.8rem; font-size: 1.08rem; line-height: 1.35; margin-bottom: 0.8rem; }
  .worum b { display: block; font-size: 0.92rem; }
  .worum.gross { font-size: 1.4rem; font-weight: 600; line-height: 1.3; }
  .satz.leise { font-size: 1.1rem; font-weight: 500; color: var(--leise); }
  .andere { text-decoration: underline; font-weight: 600; padding: 0.3rem 0; margin-bottom: 0.8rem; display: block; }
  .ruf { border-left: 5px solid var(--rot); padding: 0.15rem 0 0.15rem 0.75rem; font-size: 1.06rem; margin-bottom: 1.1rem; }
  .text { font-size: 1.2rem; line-height: 1.4; margin-bottom: 1.6rem; }
  .antwort { display: grid; grid-template-columns: 1fr auto; gap: 0.15rem 0.8rem; width: 100%; border: 2px solid var(--tinte); border-radius: 4px; background: #fff; padding: 0.6rem 0.9rem; margin-bottom: 0.55rem; }
  .antwort:hover:not(:disabled) { background: #fff6d6; }
  .antwort b { font-size: 1.1rem; font-weight: 600; line-height: 1.2; }
  .antwort em { font-style: normal; font-weight: 600; }
  .antwort small { grid-column: 1/3; font-size: 0.96rem; color: var(--leise); }
  .antwort :global(.w) { grid-column: 1/3; }
  .antwort strong, .antwort .jahr { grid-column: 1/3; }
  .antwort strong { justify-self: start; background: var(--rot); color: #fff; font-size: 0.92rem; font-weight: 600; padding: 0.1rem 0.5rem; border-radius: 2px; }
  .antwort .jahr { border-top: 2px solid var(--holz); padding-top: 0.25rem; }
  .kasse :global(.zeile) { font-size: 1.02rem; line-height: 1.45; }
  .kasse { background: #e6eef6; border-radius: 3px; padding: 0.7rem 0.9rem; margin-bottom: 1rem; }
  .antwort:disabled { border: 2px dashed #aaa292; background: #f1ecdd; color: #6a6558; }
  /* Schwebt am unteren Rand und nimmt keinen Platz weg, sonst würde beim Verschwinden alles springen */
  .mehr { display: block; position: sticky; bottom: 0.6rem; width: max-content; height: 2rem; margin: -2rem auto 0; padding: 0 1rem; border-radius: 1rem; background: var(--tinte); color: #fff; font-weight: 600; font-size: 0.95rem; box-shadow: 0 2px 8px #0006; }
  .folgen :global(.w) { font-size: 1.2rem; }
  .folgen, .echt { margin-bottom: 1.6rem; }
  .echt { font-size: 1.1rem; color: var(--leise); }
</style>
