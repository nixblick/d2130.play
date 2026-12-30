<script lang="ts">
  import { lager } from './lager.svelte';
  import { datum, LEVEL_NAME } from './namen';
  import { EINARBEITEN, geldRolle, gibGrund, meineToepfe, topfReg, verteileGrund } from '../regeln/toepfe';
  import { druckGrund } from '../regeln/etat';
  import { LEVEL } from '../regeln/spiel';
  import type { GeldWirkung, TopfId, Zahlen, Ziel } from '../regeln/jahr-typen';
  import Beschluss from './Beschluss.svelte';
  import Quellen from './Quellen.svelte';
  import { holz, papier } from './ton';
  /** Dein Gehalt und jede Kasse, an die du herankommst. Du stellst ein, wohin es jeden Monat geht, der Rest bleibt auf dem Konto */
  const reg = lager.reg;
  const z = $derived(lager.jahr!);
  const meine = $derived(meineToepfe(z, reg));
  const topf = $derived(topfReg(reg, lager.topf)!);
  const t = $derived(z.jahr.geld.toepfe[topf.id]);
  const lohn = $derived(topf.einkommen[geldRolle(z)]);
  const frei = $derived(lohn ? lohn.netto - lohn.fest : 0);
  const ziele = $derived(reg.geld.ziele.filter((x) => x.topf === topf.id));
  const KURZ: Record<TopfId, string> = { privat: 'Mein Geld', verband: 'Verband', partei: 'Partei', stiftung: 'Stiftung' };
  const zahl = (n: number) => `${n < 0 ? '−' : ''}${String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g, '.')} ${topf.einheit}`;

  /** Was du gerade verschiebst, je Topf. Gilt erst mit dem Knopf unten */
  let entwurf = $state<Partial<Record<TopfId, Zahlen>>>({});
  const plan = $derived<Zahlen>(entwurf[topf.id] ?? t?.plan ?? {});
  const summe = $derived(Object.values(plan).reduce((s, v) => s + v, 0));
  const setze = (id: string, v: number) => {
    const rest = frei - summe + (plan[id] ?? 0), alt = plan[id] ?? 0;
    // Weniger geht immer, auch wenn der alte Auftrag nach einem Rollenwechsel zu groß ist
    entwurf[topf.id] = { ...plan, [id]: v < alt ? Math.max(0, v) : Math.max(alt, Math.min(v, Math.floor(rest / topf.schritt) * topf.schritt)) };
  };
  let wo = $state<{ posten: string; um: 1 | -1 } | null>(null);
  const kampagne = $derived(wo ?? z.jahr.geld.kampagne);
  const posten = $derived([...reg.subventionen, ...reg.steuern].map((p) => ({ id: p.id, name: p.name, dafuer: !druckGrund(z, reg, p.id, 1), dagegen: !druckGrund(z, reg, p.id, -1) })).filter((p) => p.dafuer || p.dagegen).sort((a, b) => a.name.localeCompare(b.name, 'de')));
  const kern = (o: Zahlen) => JSON.stringify(Object.entries(o).filter(([, v]) => v).sort());
  const kampagneNeu = $derived(!!plan.kampagne && !!wo && (wo.posten !== z.jahr.geld.kampagne?.posten || wo.um !== z.jahr.geld.kampagne?.um));
  const geaendert = $derived(!!t && !!lohn && (kern(plan) !== kern(t.plan) || kampagneNeu));
  const auftrag = $derived({ a: 'verteile' as const, topf: topf.id, plan: Object.fromEntries(Object.entries(plan).filter(([, v]) => v)), ...(plan.kampagne && kampagne && { kampagne }) });
  const grund = $derived(geaendert ? verteileGrund(z, reg, auftrag) : null);
  const schon = $derived(t?.verteilt === z.tag.slice(0, 7));
  const MONAT = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const naechster = $derived(MONAT[Number(z.tag.slice(5, 7))] ?? null);
  function los() {
    // Vorher merken: Nach der Überweisung ist für diesen Monat schon verteilt
    const sofort = !schon && !!t?.konto;
    if (!lager.tue(auftrag)) return;
    holz();
    wo = null;
    delete entwurf[topf.id];
    lager.sage(!sofort ? 'Dauerauftrag steht. Er läuft ab dem nächsten Monatsersten.' : 'Überwiesen. Ab jetzt läuft es jeden Monat von selbst.');
  }
  /** Aus dem Ersparten bis zur nächsten Marke */
  function einmal(x: Ziel, betrag: number) {
    if (lager.tue({ a: 'gib', topf: topf.id, ziel: x.id, betrag, ...(x.art === 'kampagne' && kampagne && { kampagne }) })) papier();
  }
  const gegeben = (x: Ziel) => z.jahr.geld.gegeben[x.id] ?? 0;
  const marke = (x: Ziel) => z.jahr.geld.marken[x.id] ?? 0;
  /** Bei Verbotenem steht nie da, wann es auffliegt. Nur, dass es verboten ist */
  const naechste = (x: Ziel) => (x.art === 'verboten' && marke(x) ? undefined : x.marken[marke(x)]);
  const fehlt = (x: Ziel) => {
    const n = x.art === 'kampagne' ? x.je! - (gegeben(x) % x.je!) : (naechste(x)?.ab ?? 0) - gegeben(x);
    return Math.ceil(n / topf.schritt) * topf.schritt;
  };
  const DU = { beliebt: 'Beliebtheit', nah: 'Familie und Freunde', akku: 'Akku', rueckhalt: 'Rückhalt' };
  const bringt = (w: GeldWirkung) => [...LEVEL.filter((k) => w[k]).map((k) => [LEVEL_NAME[k], w[k]!] as const), ...(Object.keys(DU) as (keyof typeof DU)[]).filter((k) => w[k] && (k !== 'rueckhalt' || z.amt === 'regierung')).map((k) => [DU[k], w[k]!] as const)];
  const post = $derived(z.jahr.geld.post.filter((p) => p.topf === topf.id).slice(-7).reverse());
</script>

<div class="toepfe">
  {#if meine.length > 1}
    <div class="wahl" role="group" aria-label="Welche Kasse?">{#each meine as m (m.id)}<button class={{ an: m.id === topf.id }} aria-pressed={m.id === topf.id} onclick={() => (lager.topf = m.id)}>{KURZ[m.id]}<small>{(z.jahr.geld.toepfe[m.id]?.konto ?? 0).toLocaleString('de-DE')} {m.einheit}</small></button>{/each}</div>
  {/if}
  <div class="zwei">
    <div>
      <h3>{topf.name}</h3>
      <p>{topf.was}{#if topf.quellen}{' '}<Quellen ids={topf.quellen} />{/if}</p>
      <h4>Wohin damit? <span class={{ leer: frei - summe < topf.schritt }}>{summe ? `${zahl(frei - summe)} im Monat bleiben übrig` : `${zahl(frei)} im Monat hast du frei`}</span></h4>
      {#each ziele as x (x.id)}
        {const n = $derived(naechste(x))}
        {const v = $derived(plan[x.id] ?? 0)}
        {const aus = $derived(x.art === 'verboten' && marke(x) >= x.marken.length)}
        <div class={['ziel', { an: v > 0, verboten: x.art === 'verboten' }]} data-ziel={x.id}>
          <div class="kopf"><b>{x.name}</b>{#if x.quellen}<small><Quellen ids={x.quellen} /></small>{/if}<output>{v ? `${zahl(v)} im Monat` : 'nichts'}</output></div>
          <p class="was">{x.was}</p>
          {#if x.art === 'kampagne'}
            <div class="kampagne">
              <select aria-label="Worum geht es in der Kampagne?" value={kampagne?.posten ?? ''} onchange={(e) => { const p = posten.find((y) => y.id === e.currentTarget.value); if (p) wo = { posten: p.id, um: p.dagegen ? -1 : 1 }; }}>
                <option value="" disabled>Worum geht es?</option>{#each posten as p (p.id)}<option value={p.id}>{p.name}</option>{/each}
              </select>
              {#if kampagne}{const p = $derived(posten.find((y) => y.id === kampagne.posten))}
                <button class={{ an: kampagne.um === -1 }} aria-pressed={kampagne.um === -1} disabled={!p?.dagegen} onclick={() => (wo = { posten: kampagne.posten, um: -1 })}>Weniger davon</button>
                <button class={{ an: kampagne.um === 1 }} aria-pressed={kampagne.um === 1} disabled={!p?.dafuer} onclick={() => (wo = { posten: kampagne.posten, um: 1 })}>Mehr davon</button>
                {#if !p}<p class="klein">Deine Kampagne ist am Ziel oder zu spät. Dafür fließt kein Geld mehr, such dir etwas Neues.</p>{/if}{/if}
            </div>
          {/if}
          <input type="range" min="0" max={Math.max(v, Math.floor(frei / topf.schritt) * topf.schritt)} step={topf.schritt} value={v} disabled={!lohn || aus} aria-label={x.name} aria-valuetext="{v} {topf.einheit} im Monat" oninput={(e) => { setze(x.id, Number(e.currentTarget.value)); e.currentTarget.value = String(plan[x.id] ?? 0); }} />
          {#if marke(x)}<p class={['da', { schlecht: aus }]}>{x.marken[marke(x) - 1]!.text}.</p>{/if}
          <div class="fuss">
            {#if x.art === 'kampagne'}<span>{gegeben(x) ? `Bisher ${zahl(gegeben(x))} für Kampagnen. ` : ''}Je {zahl(x.je!)} ein Punkt Druck.</span>
            {:else if n}<span><i class="weg" aria-hidden="true"><u style:width="{Math.min(100, (gegeben(x) / n.ab) * 100)}%"></u></i>{zahl(gegeben(x))} von {zahl(n.ab)}{#if x.art !== 'verboten'}, dann: {#each bringt(n.wirkung) as [name, w], i (name)}{i ? ', ' : ''}<b class={w > 0 ? 'gut' : 'schlecht'}>{name} {w > 0 ? '▲' : '▼'}</b>{/each}{/if}</span>
            {:else}<span>{aus ? 'Das macht niemand mehr mit.' : x.art === 'verboten' ? `Insgesamt ${zahl(gegeben(x))}. Läuft. Noch hat niemand gefragt.` : `Insgesamt ${zahl(gegeben(x))}. Mehr geht hier 2011 nicht, mehr freut sie trotzdem.`}</span>{/if}
            {#if t && lohn && !aus && fehlt(x) > 0 && !geaendert && !gibGrund(z, reg, { a: 'gib', topf: topf.id, ziel: x.id, betrag: fehlt(x), ...(x.art === 'kampagne' && kampagne && { kampagne }) })}<button class="gleich" onclick={() => einmal(x, fehlt(x))}>Einmalig {zahl(fehlt(x))} geben</button>{/if}
          </div>
        </div>
      {/each}
      <p class="klein">Alle Ziele und was sie bewirken sind erfunden. Gehälter und Kassen ohne Quelle sind Spielannahmen.</p>
    </div>
    <aside>
      <h3>{zahl(t?.konto ?? 0)}</h3><p class="klein">liegen auf dem Konto. {topf.id === 'privat' ? 'Lass etwas liegen: Irgendwann geht etwas kaputt.' : ''}</p>
      {#if lohn}
        <h4>Jeden Monat</h4>
        <p class="zeile"><span>{lohn.wovon}{#if lohn.quellen}{' '}<Quellen ids={lohn.quellen} />{/if}</span><b>{zahl(lohn.netto)}</b></p>
        <div class="stapel" aria-hidden="true">{#each topf.ausgaben as [n, a], i (n)}<i style:width="{(a / 100) * (lohn.fest / lohn.netto) * 100}%" style:opacity={0.9 - i * 0.14}></i>{/each}<u></u></div>
        {#each topf.ausgaben as [n, a] (n)}<p class="zeile fest"><span>{n}</span><span>−{zahl(Math.round((lohn.fest * a) / 100))}</span></p>{/each}
        <p class="zeile summe"><span>Bleibt für dich</span><b>{zahl(frei)}</b></p>
        {#if !t?.konto && !post.length}<p class="klein">Das erste Geld kommt am Monatsersten, wenn du dann mindestens {EINARBEITEN} Tage dabei bist.</p>{/if}
      {/if}
      {#if post.length}<h4>Zuletzt</h4>{#each post as p, i (p.tag + p.art + (p.ziel ?? '') + i)}<p class={['post', p.gut ? 'gut' : 'schlecht']}><time>{datum(p.tag).kurz}</time>{p.titel ? `${p.titel}. ` : ''}{p.text}.{#if p.betrag}{' '}<b>{p.betrag > 0 ? '+' : ''}{zahl(p.betrag)}</b>{/if}</p>{/each}{/if}
    </aside>
  </div>
</div>
{#if geaendert}
  <Beschluss titel="Dein Dauerauftrag: {zahl(summe)} im Monat" {grund} knopf="So überweisen" {los} leeren={() => { delete entwurf[topf.id]; wo = null; }}>
    <p>{schon ? `Für diesen Monat ist schon überwiesen.${naechster ? ` Der neue Auftrag läuft ab dem 1. ${naechster}.` : ''}` : t?.konto ? 'Das Geld geht sofort raus, danach an jedem Monatsersten.' : `Los geht es, sobald Geld da ist${naechster ? `, frühestens am 1. ${naechster}` : ''}.`}{frei - summe >= topf.schritt ? ` ${zahl(frei - summe)} bleiben jeden Monat auf dem Konto.` : ' Es bleibt nichts übrig.'}</p>
  </Beschluss>
{/if}

<style>
  .wahl { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-bottom: 1rem; }
  .wahl button { background: var(--holz); padding: 0.4rem 0.9rem; font-weight: 700; border-radius: 3px; }
  .wahl small { display: block; font-weight: 500; font-size: 0.85rem; }
  .wahl .an { background: var(--tinte); color: #fff; }
  .zwei { display: grid; grid-template-columns: minmax(0, 1fr) 18.5rem; gap: 2rem; }
  h3 { font-size: 1.5rem; line-height: 1.15; }
  h4 { font-size: 1.12rem; margin: 1rem 0 0.4rem; }
  h4 span { font-weight: 600; background: #dfe9f3; padding: 0.05rem 0.55rem; border-radius: 3px; margin-left: 0.3rem; font-size: 1rem; }
  h4 .leer { background: #fbe3dc; }
  p { line-height: 1.38; }
  .ziel { border: 2px solid var(--holz); border-radius: 4px; padding: 0.55rem 0.85rem 0.6rem; margin-bottom: 0.5rem; }
  .ziel.an { border-color: var(--privat); background: #faf5fb; }
  .verboten { border-style: dashed; border-color: var(--rot); }
  .kopf { display: flex; gap: 0.6rem; align-items: baseline; }
  .kopf b { font-size: 1.12rem; }
  output { margin-left: auto; font-weight: 700; white-space: nowrap; }
  .was { color: var(--leise); font-size: 0.95rem; }
  input { width: 100%; height: 1.6rem; margin-top: 0.25rem; accent-color: var(--privat); cursor: pointer; }
  input:disabled { cursor: not-allowed; opacity: 0.5; }
  .da { border-left: 4px solid var(--gruen); padding-left: 0.6rem; font-weight: 600; margin-bottom: 0.25rem; }
  .da.schlecht { border-color: var(--rot); color: inherit; }
  .fuss { display: flex; justify-content: space-between; align-items: center; gap: 0.8rem; font-size: 0.92rem; line-height: 1.3; }
  .weg { display: inline-block; width: 5rem; height: 0.5rem; background: #d3d0c4; margin-right: 0.5rem; }
  .weg u { display: block; height: 100%; background: var(--privat); transition: width 0.5s; }
  .gleich { flex: none; border: 2px solid var(--privat); color: var(--privat); background: #fff; font-weight: 600; border-radius: 3px; padding: 0.15rem 0.6rem; }
  .gleich:hover { background: var(--privat); color: #fff; }
  .kampagne { display: flex; flex-wrap: wrap; gap: 0.4rem; margin: 0.4rem 0; }
  select { flex: 1 1 14rem; min-width: 0; background: #fff; border: 2px solid #cfc8b4; border-radius: 3px; padding: 0.3rem 0.5rem; }
  .kampagne button { border: 2px solid var(--tinte); border-radius: 3px; padding: 0.25rem 0.7rem; font-weight: 600; background: #fff; }
  .kampagne .an { background: var(--tinte); color: #fff; }
  .kampagne button:disabled { opacity: 0.45; }
  .zeile { display: flex; justify-content: space-between; gap: 0.8rem; padding: 0.12rem 0; }
  .zeile > :last-child { white-space: nowrap; }
  .fest { color: var(--leise); font-size: 0.95rem; }
  .summe { border-top: 2px solid var(--tinte); font-weight: 700; margin-top: 0.2rem; padding-top: 0.3rem; }
  .stapel { display: flex; height: 0.9rem; margin: 0.3rem 0; background: var(--privat); }
  .stapel i { background: var(--tinte); }
  .post { border-left: 4px solid var(--gruen); padding: 0.1rem 0 0.1rem 0.6rem; margin-top: 0.5rem; font-size: 0.95rem; }
  .post.schlecht { border-color: var(--rot); }
  .post time { font-weight: 700; margin-right: 0.4rem; }
  .fuss .gut { color: #1f6b3e; }
  .fuss .schlecht { color: #b02d17; }
  .fuss b { white-space: nowrap; }
  @container (max-width: 46rem) {
    .zwei { grid-template-columns: 1fr; gap: 1rem; }
    aside { grid-row: 1; }
    aside .post:nth-of-type(n + 12) { display: none; }
  }
</style>
