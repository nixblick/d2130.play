<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { lager } from './lager.svelte';
  import { datum, LEVEL_NAME, PARTNER_FARBE } from './namen';
  import { LEVEL } from '../regeln/spiel';
  import type { JZ } from '../regeln/jahr-kern';
  import type { Hintergespraech, PartnerId } from '../regeln/jahr-typen';
  import Figur from './Figur.svelte';
  import Person from './Person.svelte';
  import { holz } from './ton';
  /** Ein Gespräch in den Wochen, die vergehen. Erst antworten, dann sieht man, was es bewegt hat */
  let { id, tag, von, bis, zu }: { id: string; tag: string; von: string; bis: string; zu: () => void } = $props();
  const g = $derived(lager.inhalte.hinter!.find((x) => x.id === id)!);
  let antwort = $state.raw<Hintergespraech['antworten'][number] | null>(null), bewegt = $state.raw<[text: string, wert: string, gut: boolean][]>([]);
  let knopf = $state<HTMLButtonElement>();
  const anteil = $derived((Date.parse(tag) - Date.parse(von)) / Math.max(1, Date.parse(bis) - Date.parse(von)));
  const vorzeichen = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;
  function was(a: JZ, b: JZ) {
    const l: [string, string, boolean][] = [], name = (p: string) => lager.text(lager.reg.partner.find((x) => x.id === p)!.name);
    const dazu = (t: string, n: number, gut = n > 0) => n && l.push([t, vorzeichen(n), gut]);
    for (const p of lager.reg.partner.map((x) => x.id)) dazu(`Draht zu ${name(p)}`, (b.jahr.netz[p] ?? 0) - (a.jahr.netz[p] ?? 0));
    for (const p of lager.reg.partner.map((x) => x.id)) dazu(b.jahr.regiert.includes(p) ? `Rückhalt ${name(p)}` : `Verhältnis ${name(p)}`, lager.stand(p) - Math.max(0, Math.min(100, lager.stand(p) - (b.jahr.einfluss[p] - a.jahr.einfluss[p]))));
    for (const k of LEVEL) if (b.level[k] !== a.level[k]) l.push([LEVEL_NAME[k], `${b.level[k] > a.level[k] ? '+' : '−'}${(Math.abs(b.level[k] - a.level[k]) / 10).toFixed(1).replace('.', ',')}`, b.level[k] > a.level[k]]);
    for (const x of lager.reg.gruppen) dazu(x.name, (b.jahr.gruppen[x.id] ?? 0) - (a.jahr.gruppen[x.id] ?? 0));
    dazu('Akku', b.akku - a.akku);
    dazu('Familie und Freunde', b.nah - a.nah);
    dazu('Beliebtheit', b.beliebt - a.beliebt);
    if (b.amt === 'regierung') dazu('Rückhalt im Land', b.rueckhalt - a.rueckhalt);
    if (b.ton !== a.ton) l.push(['Umgangston', b.ton > a.ton ? 'rauer' : 'freundlicher', b.ton < a.ton]);
    return l;
  }
  async function waehle(a: Hintergespraech['antworten'][number]) {
    if (antwort) return;
    const vorher = lager.jahr!;
    holz();
    if (!lager.tue({ a: 'hinter', id, wahl: a.id })) return zu();
    bewegt = untrack(() => was(vorher, lager.jahr!));
    antwort = a;
    await tick();
    knopf?.focus();
  }
  function taste(e: KeyboardEvent) {
    if (e.repeat || lager.davor || antwort) return;
    const a = g.antworten[Number(e.key) - 1];
    if (a) void waehle(a);
  }
</script>

<svelte:window onkeydown={taste} />
<div class="zeit" aria-hidden="true"><span>{datum(von).tag}</span><i><u style:width="{anteil * 100}%"></u><s style:left="{anteil * 100}%"></s></i><span>{datum(bis).tag}</span></div>
<div class="szene">
  <div class="fig">{#if g.wer === '{schatz}'}<Person wer="schatz" laune="gut" />{:else}<Figur name={g.wer + g.id} farbe={g.partei ? PARTNER_FARBE[g.partei as PartnerId] : '#5b6b78'} />{/if}</div>
  <div>
    <p class="klein">{datum(tag).wochentag}, {datum(tag).tag} · {g.wie} · {lager.text(g.wo)}</p>
    <h2>{lager.text(g.wer)}</h2>
    <p class="satz">{lager.text(g.satz)}</p>
  </div>
</div>
{#if !antwort}
  {#each g.antworten as a, i (a.id)}<button class="antwort" data-antwort={a.id} onclick={() => waehle(a)}><b>{i + 1}. {lager.text(a.t)}</b></button>{/each}
{:else}
  <p class="folge" role="status"><b>{lager.text(antwort.t)}.</b> {lager.text(antwort.f)}</p>
  <div class="bewegt">{#each lager.einfach ? bewegt.slice(0, 4) : bewegt as [t, w, gut] (t)}<span class={{ gut }}>{t} <b>{w}</b></span>{/each}</div>
  <button class="knopf" bind:this={knopf} onclick={zu}>Weiter</button>
{/if}

<style>
  .zeit { display: grid; grid-template-columns: auto 1fr auto; gap: 0.8rem; align-items: center; font-weight: 600; font-size: 0.95rem; margin-bottom: 1.1rem; }
  .zeit i { position: relative; height: 0.4rem; background: #d3d0c4; }
  .zeit u { display: block; height: 100%; background: var(--tinte); }
  .zeit s { position: absolute; top: 50%; width: 1.1rem; height: 1.1rem; border-radius: 50%; background: var(--rot); border: 3px solid #fff; translate: -50% -50%; box-shadow: 0 1px 4px #0006; }
  .szene { display: grid; grid-template-columns: 8rem 1fr; gap: 1.4rem; align-items: center; margin-bottom: 0.7rem; }
  .fig { height: 12rem; }
  .fig > :global(svg) { height: 100%; }
  h2 { font-size: 1.6rem; line-height: 1.12; margin: 0.15rem 0 0.4rem; }
  .satz { font-size: 1.35rem; line-height: 1.36; }
  .antwort { display: block; width: 100%; border: 2px solid var(--tinte); border-radius: 4px; background: #fff; padding: 0.75rem 1rem; margin-top: 0.55rem; font-size: 1.12rem; }
  .antwort:hover { background: #fff6d6; }
  .folge { font-size: 1.25rem; line-height: 1.4; border-left: 5px solid var(--tinte); padding-left: 0.9rem; margin: 0.9rem 0; }
  .bewegt { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  .bewegt span { background: #f7ddd3; padding: 0.3rem 0.7rem; border-radius: 1rem; }
  .bewegt .gut { background: #dcecd9; }
  .knopf { margin-top: 1.2rem; }
</style>
