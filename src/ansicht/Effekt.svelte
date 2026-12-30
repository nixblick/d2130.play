<script lang="ts">
  import { lager } from './lager.svelte';
  import { LEVEL_NAME, mio, PARTNER_FARBE } from './namen';
  import { druckWort } from './hebel';
  import type { Effekt } from './vorschau';
  import type { PartnerId } from '../regeln/jahr-typen';
  import type { LevelId } from '../regeln/typen';
  /** Was eine Entscheidung auslöst, in Worten und Zahlen. `kurz` lässt das Geld in späteren Jahren weg */
  let { e, kurz = false, level = true, zeile = false }: { e: Effekt; kurz?: boolean; level?: boolean; /** eng gesetzt, für Antworten im Gespräch */ zeile?: boolean } = $props();
  const gruppe = (id: string) => lager.reg.gruppen.find((g) => g.id === id)?.name ?? id;
  const partner = (id: string) => lager.text(lager.reg.partner.find((p) => p.id === id)!.name);
  const land = (id: string) => lager.reg.laender.find((l) => l.id === id)?.name ?? id;
  const nach = <K extends string>(o: Partial<Record<K, number>>, auf: boolean) => (Object.entries(o) as [K, number][]).filter(([, v]) => v > 0 === auf).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  const punkte = (v: number) => `${v > 0 ? '+' : '−'}${Math.abs(v)}`;
  const komma = (v: number) => `${v > 0 ? '+' : '−'}${(Math.abs(v) / 10).toFixed(1).replace('.', ',')}`;
</script>

<dl class={['e', { zeile }]}>
  {#if e.geld2012 || e.voll}
    <div><dt>Kasse des Bundes 2012</dt><dd class={{ gut: e.geld2012 > 0, schlecht: e.geld2012 < 0 }}>{e.zuSpaet ? 'zu spät für 2012' : e.geld2012 ? mio(e.geld2012, true) : 'noch nichts'}</dd></div>
    {#if !kurz && !(zeile && e.voll === e.geld2012)}<div><dt>Je Jahr, wenn alles wirkt</dt><dd class={{ gut: e.voll > 0, schlecht: e.voll < 0 }}>{mio(e.voll, true)}</dd></div>
{/if}
    {#if !kurz && e.laenderGeld}<div><dt>Länder und Gemeinden</dt><dd class={{ gut: e.laenderGeld > 0, schlecht: e.laenderGeld < 0 }}>{mio(e.laenderGeld, true)}</dd></div>{/if}
  {/if}
  {#each [false, true] as auf (auf)}
    {#if nach(e.gruppen, auf).length}<div><dt>{auf ? 'Freuen sich' : 'Ärgern sich'}</dt><dd>{#each nach(e.gruppen, auf) as [g, v], i (g)}{i ? ', ' : ''}{gruppe(g)} <b class={auf ? 'gut' : 'schlecht'}>{punkte(v)}</b>{e.spaeter.includes(g) ? ' (merken es später)' : ''}{/each}</dd></div>{/if}
  {/each}
  {#if Object.keys(e.partner).length}<div><dt>Parteien</dt><dd>{#each [...nach(e.partner, false), ...nach(e.partner, true)] as [p, v] (p)}<span class="p"><i style:background={PARTNER_FARBE[p as PartnerId]}></i>{partner(p)} <b class={v > 0 ? 'gut' : 'schlecht'}>{punkte(v)}</b></span>{' '}{/each}</dd></div>{/if}
  {#if nach(e.laender, true).length}<div><dt>Ärger in</dt><dd>{nach(e.laender, true).map(([l]) => land(l)).join(', ')}</dd></div>{/if}
  {#if Object.keys(e.druck).length}<div><dt>Dein Druck</dt><dd>{#each Object.entries(e.druck) as [k, [, stand]], i (k)}{i ? ', ' : ''}{druckWort(k, stand)}{/each}</dd></div>{/if}
  {#if level && Object.keys(e.level).length}<div><dt>Im Land</dt><dd>{#each Object.entries(e.level) as [k, v], i (k)}{i ? ', ' : ''}{LEVEL_NAME[k as LevelId]} <b class={v! > 0 ? 'gut' : 'schlecht'}>{komma(v!)}</b>{/each}</dd></div>{/if}
</dl>
{#each e.krach as m, i (i)}<p class="warn">Sofort: {lager.text(m.text)}</p>{/each}

<style>
  .e { display: grid; gap: 0.22rem; margin: 0; font-size: 0.97rem; line-height: 1.32; }
  .e div { display: grid; grid-template-columns: 11.5rem 1fr; gap: 0.7rem; }
  dt { color: var(--leise); }
  dd { margin: 0; font-weight: 600; }
  dd b { white-space: nowrap; }
  .zeile { font-size: 0.9rem; gap: 0.1rem; line-height: 1.25; }
  .zeile { display: block; }
  .zeile div { display: inline; margin-right: 0.7rem; }
  .zeile dt, .zeile dd { display: inline; }
  .zeile dt::after { content: ':\00a0'; }
  .zeile .p { margin-right: 0.4rem; }
  .gut { color: #1f6b3e; }
  .schlecht { color: #b02d17; }
  .p { display: inline-flex; align-items: baseline; gap: 0.3rem; margin-right: 0.8rem; }
  .p i { width: 0.7rem; height: 0.7rem; border-radius: 50%; box-shadow: 0 0 0 1px #0003; }
  .warn { margin-top: 0.45rem; padding: 0.4rem 0.7rem; background: #fbe3dc; border-left: 5px solid var(--rot); font-weight: 600; line-height: 1.3; }
</style>
