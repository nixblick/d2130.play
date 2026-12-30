<script lang="ts">
  import { lager } from './lager.svelte';
  import { stunden } from './namen';
  import { AKKU_MATT, akkuVorschau, privatGewinn, tagesPrivat } from '../regeln/spiel';
  import { holz, papier } from './ton';
  import Leute from './Leute.svelte';
  const inhalte = $derived(lager.inhalte);
  /** Baustein „landkarte“: Plan und Tageslauf in einer Leiste. Die Sonne wandert über die Termine, abends der Mond */
  const z = $derived(lager.z!);
  const plant = $derived(z.phase === 'planen');
  const plan = $derived(plant ? lager.plan : z.plan);
  const angebote = $derived(tagesPrivat(z, inhalte));
  const priv = $derived(plant ? lager.privat : z.privatHeute);
  const gewaehlt = $derived(angebote.find((p) => p.id === priv) ?? null);
  const vorschau = $derived(akkuVorschau(z, lager.plan.length, gewaehlt, lager.presseAbend));
  let hoch = $state(0);
  $effect(() => document.documentElement.style.setProperty('--plan', `${hoch}px`));
  const uhr = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  /** Drei Plätze zwischen acht und fünf. Was frei bleibt, teilt sich den Rest */
  const plaetze = $derived.by(() => {
    const th = [0, 1, 2].map((i) => inhalte.themen.find((t) => t.id === plan[i])), belegt = th.reduce((s, t) => s + (t ? t.std * 60 : 0), 0), leer = th.filter((t) => !t).length;
    let m = 480;
    return th.map((t) => {
      const von = m;
      m += t ? t.std * 60 : Math.max(0, 540 - belegt) / leer;
      return { t, von, bis: m };
    });
  });
  /** Uhrzeit → Stelle in der Leiste. Die Plätze sind gleich breit, damit jeder Titel ganz zu lesen ist, die Zeit läuft darin verschieden schnell */
  let kanten = $state<number[]>([]);
  function messe(e: HTMLElement) {
    const lies = () => {
      const b = e.getBoundingClientRect(), k = [...e.children] as HTMLElement[];
      kanten = b.width ? k.map((x) => ((x.getBoundingClientRect().left - b.left) / b.width) * 100) : [];
    };
    const o = new ResizeObserver(lies);
    o.observe(e);
    for (const k of e.children) o.observe(k);
    return () => o.disconnect();
  }
  const stelle = (m: number) => {
    const p: [number, number][] = [[0, 0], [300, 0], [480, kanten[0] ?? 0], [plaetze[1]!.von, kanten[1] ?? 25], [plaetze[2]!.von, kanten[2] ?? 45], [1020, kanten[3] ?? 60], [1260, kanten[4] ?? 85], [1440, 100]];
    for (let i = 1; i < p.length; i++) if (m <= p[i]![0]) { const [a, x] = p[i - 1]!, [b, y] = p[i]!; return b > a ? x + ((m - a) / (b - a)) * (y - x) : y; }
    return 100;
  };
  const wo = $derived(stelle(lager.zeit.minute));
  const nacht = $derived(lager.zeit.minute < 390 || lager.zeit.minute > 1110);
  /** Himmel über den Tag: Morgenrot, Mittag, Abendrot, Nacht */
  const himmel = $derived(`linear-gradient(90deg, ${([[300, '#1a2747'], [390, '#e8956a'], [480, '#f3d9a4'], [600, '#a9d3ea'], [780, '#8cc4e6'], [960, '#a9d3ea'], [1050, '#f2c27c'], [1100, '#d9735a'], [1150, '#4b3f6b'], [1230, '#16203c']] as const).map(([m, f]) => `${f} ${stelle(m).toFixed(1)}%`).join(', ')})`);
  function waehle(id: string) {
    lager.privat = lager.privat === id ? null : id;
    papier();
  }
  function los() {
    holz();
    lager.tue({ a: 'beginne', termine: [...lager.plan], privat: lager.privat, presse: lager.presse, presseAbend: !!lager.privat && lager.presseAbend });
  }
</script>

<section class={['plan', { einfach: lager.einfach, laeuft: !plant, abends: z.phase === 'abend' }]} aria-label="Tagesplan" bind:offsetHeight={hoch}>
  {#if lager.leute && z.phase !== 'termin'}<Leute {angebote} gewaehlt={priv} {waehle} />{/if}
  <div class="himmel" style:background={himmel}>
    <span class="weg" style:width="{wo}%"></span>
    {#each [...plaetze.map((p) => p.von), 1020, 1260] as m, i (i)}<i class={{ aus: Math.abs(stelle(m) - wo + 2) < 5 }} style:left="{stelle(m)}%">{uhr(Math.round(m))}</i>{/each}
    <b class={['stand', { nacht }]} style:left="{wo}%"></b>
  </div>
  <div class="reihe" {@attach messe}>
    {#each plaetze as { t, von, bis }, i (i)}
      <div data-platz={i}>
        {#if t}
          <button class={['platz voll', { jetzt: i === z.stelle && z.phase === 'termin', vorbei: !plant && (i < z.stelle || z.phase !== 'termin') }]} style:--c="var(--{t.farbe})" disabled={!plant} onclick={() => { if (lager.einfach) lager.tausche(t.id); else lager.planeUm(t.id); papier(); }} title={plant ? (lager.einfach ? 'Tauschen' : 'Zurück auf den Stapel') : ''}>
            <b>{lager.text(t.titel)}</b><small>{uhr(von)} bis {uhr(bis)}, {t.ort}</small></button>
        {:else}<div class="platz">{!plant ? 'frei' : !lager.einfach ? 'Zettel hierher ziehen' : lager.alleFragen ? 'Links aussuchen' : 'Zeit für dich'}</div>{/if}
      </div>
    {/each}
    <div class="privat">
      {#if plant && !(lager.einfach && lager.leute)}
        {#each angebote as p (p.id)}<button class={{ an: priv === p.id }} aria-pressed={priv === p.id} onclick={() => waehle(p.id)}><span>{p.titel}</span><small>{p.std} Std, Akku +{privatGewinn(p, lager.presseAbend).akku}</small></button>{/each}
      {:else}<div class={['platz voll', { leer: !gewaehlt, jetzt: z.phase === 'privat', vorbei: z.phase === 'abend' }]} style:--c="var(--privat)"><b>{gewaehlt?.titel ?? 'Feierabend'}</b>{#if plant && !gewaehlt && angebote.length}<small>Wer winkt, hat Zeit</small>{/if}{#if gewaehlt}<small>ab 17:00, {gewaehlt.std} Std</small>{/if}</div>{/if}
    </div>
    <div class="los">
      {#if plant && lager.einfach}
        {#if vorschau.matt && !lager.privat}<p class="matt">Dein Akku wird knapp</p>{/if}
        <button class={['knopf', 'gross', { winkt: z.folgen.length === 0 && lager.rundgang === null }]} onclick={los} disabled={lager.frei < 0}>{lager.plan.length || lager.privat ? 'Tag beginnen' : 'Weiter'}</button>
      {:else if plant}
        <div class="presse"><span>Presse dabei?</span>
          <button class={{ an: lager.presse }} aria-pressed={lager.presse} onclick={() => lager.setzePresse(true)}>Ja</button>
          <button class={{ an: !lager.presse }} aria-pressed={!lager.presse} onclick={() => lager.setzePresse(false)}>Nein</button>
        </div>
        {#if lager.privat}<label><input type="checkbox" bind:checked={lager.presseAbend} /> Abends auch, Akku halb</label>
        {:else}<p>{lager.plan.length} von 3 Terminen, noch {stunden(Math.max(0, lager.frei))} frei</p>{/if}
        <p class={{ matt: vorschau.matt }}>Akku {z.akku}, am Abend etwa <b>{vorschau.abend}</b>{#if vorschau.matt}. Unter {AKKU_MATT} wirkt alles halb{/if}</p>
        <button class="knopf" onclick={los} disabled={lager.frei < 0}>{lager.plan.length || lager.privat ? 'Tag beginnen' : 'Heute nichts tun'}</button>
      {:else if !lager.einfach}<p>{z.presseHeute ? 'Mit Presse' : 'Ohne Presse'}</p>{/if}
    </div>
  </div>
</section>

<style>
  .plan { position: fixed; left: 19.4rem; right: 23.6rem; bottom: 1rem; background: var(--karton); border-radius: 5px; z-index: 4; box-shadow: 0 6px 22px #0b1a2a55; }
  .laeuft { left: 1rem; }
  .abends { left: 23.4rem; }
  .himmel { position: relative; height: 1.5rem; border-radius: 5px 5px 0 0; }
  .weg { position: absolute; inset: 0 auto 0 0; background: #0a122052; border-radius: 5px 0 0 0; }
  .himmel i { position: absolute; top: 0.18rem; padding-left: 0.4rem; border-left: 2px solid #fff9; font-style: normal; font-size: 0.8rem; font-weight: 600; color: #fff; text-shadow: 0 1px 3px #000c; }
  .himmel .aus { opacity: 0; }
  .stand { position: absolute; top: -0.35rem; width: 2.2rem; height: 2.2rem; margin-left: -1.1rem; border-radius: 50%; background: radial-gradient(#fff, #ffd458 45%, #ffb52e 62%, #ffcf6a00 72%); z-index: 1; }
  .stand.nacht { background: radial-gradient(circle at 34% 40%, #0000 36%, #eef3ff 39%, #dfe8ff 60%, #0000 62%); }
  .reihe { display: grid; grid-template-columns: repeat(3, 1fr) 1.5fr 1.2fr; gap: 0.5rem; padding: 0.55rem 0.6rem 0.6rem; }
  .laeuft .reihe { grid-template-columns: repeat(3, 1fr) 1fr 5.4rem; padding: 0.4rem 0.5rem 0.45rem; }
  .platz { display: block; width: 100%; height: 100%; min-height: 5.6rem; border: 2px dashed #a89870; border-radius: 3px; padding: 0.4rem 0.55rem; color: #6b5f45; font-size: 0.95rem; }
  .laeuft .platz { min-height: 3rem; padding: 0.25rem 0.5rem; }
  .voll { background: var(--papier); border: 0; border-left: 0.4rem solid var(--c); color: var(--tinte); box-shadow: 0 1px 4px #0003; }
  .voll b { display: block; line-height: 1.13; font-weight: 600; font-size: 0.96rem; }
  .laeuft .voll b { font-size: 0.9rem; }
  .voll small { display: block; font-size: 0.8rem; line-height: 1.2; color: var(--leise); margin-top: 0.1rem; }
  .leer { opacity: 0.6; }
  .jetzt { box-shadow: 0 0 0 3px #ffcf4a, 0 2px 8px #0005; }
  .vorbei { background: #dfe3dd; opacity: 0.75; }
  .privat { display: grid; gap: 0.2rem; align-content: start; }
  .privat button { display: flex; justify-content: space-between; gap: 0.4rem; background: var(--papier); padding: 0.18rem 0.5rem; border-radius: 3px; font-size: 0.87rem; line-height: 1.1; min-height: 1.72rem; align-items: center; }
  .privat button small { white-space: nowrap; font-size: 0.8rem; }
  .privat .an { background: var(--privat); color: #fff; }
  .los { display: flex; flex-direction: column; gap: 0.15rem; font-size: 0.82rem; line-height: 1.15; }
  .los .knopf { margin-top: auto; padding: 0.42rem 0.5rem; text-align: center; font-size: 1rem; }
  .einfach .reihe { grid-template-columns: repeat(3, 1fr) 0.8fr 1fr; }
  .einfach.laeuft .reihe { grid-template-columns: repeat(3, 1fr) 1fr 0; }
  .einfach .platz { min-height: 3.6rem; }
  .einfach .privat { align-content: stretch; }
  .einfach .los { justify-content: center; }
  .los .gross { margin: 0; flex: 1; font-size: 1.2rem; background: var(--rot); }
  .los .gross:hover { background: #a52f1a !important; }
  .winkt { animation: winkt 1.6s ease-in-out infinite; }
  @keyframes winkt { 50% { box-shadow: 0 0 0 0.35rem #ffcf4a; } }
  .presse { display: flex; gap: 0.25rem; align-items: center; }
  .presse span { flex: 1; font-weight: 600; }
  .presse button { font-weight: 600; background: var(--papier); padding: 0.22rem 0.6rem; border-radius: 3px; font-size: 0.9rem; }
  .presse .an { background: var(--tinte); color: #fff; }
  label { display: flex; gap: 0.35rem; align-items: center; }
  .laeuft .los { justify-content: center; font-weight: 600; color: var(--leise); }
  .matt { color: #9a2a14; font-weight: 600; }
</style>
