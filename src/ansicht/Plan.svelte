<script lang="ts">
  import { lager } from './lager.svelte';
  import { stunden } from './namen';
  import { ABEND_MINUTEN, AKKU_MATT, akkuVorschau, HANDY_ABEND, planMinuten, privatGewinn, tagesPrivat } from '../regeln/spiel';
  import { holz, papier } from './ton';
  const inhalte = $derived(lager.inhalte);
  const z = $derived(lager.z!);
  const plant = $derived(z.phase === 'planen');
  const plan = $derived(plant ? lager.plan : z.plan);
  const angebote = $derived(tagesPrivat(z, inhalte));
  const priv = $derived(plant ? lager.privat : z.privatHeute);
  /** geplante Minuten, die noch vor einem liegen */
  const offen = $derived(plant ? lager.planMin : planMinuten(inhalte, z.phase === 'termin' ? z.plan.slice(z.stelle + (z.runde ? 0 : 1)) : []));
  const abendPresse = $derived(plant ? lager.presseAbend : z.presseAbend);
  const gewaehlt = $derived(angebote.find((p) => p.id === lager.privat) ?? null);
  const vorschau = $derived(akkuVorschau(z, lager.plan.length, gewaehlt, lager.presseAbend));
  /** In schmalen Fenstern wird der Plan höher, dann rückt nach oben, was darüber liegt */
  let hoch = $state(0);
  $effect(() => document.documentElement.style.setProperty('--plan', `${hoch}px`));
  const NAMEN = ['Vormittag', 'Mittag', 'Nachmittag'];
  function waehle(id: string) {
    if (lager.privat === id) lager.privat = null;
    else lager.privat = id;
    papier();
  }
  function los() {
    holz();
    lager.tue({ a: 'beginne', termine: [...lager.plan], privat: lager.privat, presse: lager.presse, presseAbend: !!lager.privat && lager.presseAbend });
  }
</script>

<section class="plan" aria-label="Tagesplan" bind:offsetHeight={hoch}>
  <div class="kopf">
    <span class="zeit"><i class="weg" style:width="{((540 - z.rest) / 540) * 100}%"></i><i style:width="{(offen / 540) * 100}%"></i></span>
    <b>{plant ? `${lager.plan.length} von 3 Terminen, noch ${stunden(Math.max(0, lager.frei))} frei` : `noch ${stunden(z.rest)}`}</b>
    {#if plant}<button class="knopf" onclick={los} disabled={lager.frei < 0}>{lager.plan.length || lager.privat ? 'Tag beginnen' : 'Heute nichts tun'}</button>
    {:else}<span class="knopf laeuft">Der Tag läuft</span>{/if}
  </div>
  <div class="reihe">
    {#each NAMEN as n, i (n)}
      {const t = $derived(plan[i] ? inhalte.themen.find((x) => x.id === plan[i]) : undefined)}
      <div data-platz={i}>
        <h3>{n}</h3>
        {#if t}
          <button class={['platz voll', { jetzt: !plant && i === z.stelle && z.phase === 'termin', vorbei: !plant && (i < z.stelle || z.phase === 'privat') }]} style:--c="var(--{t.farbe})" disabled={!plant} onclick={() => { lager.planeUm(t.id); papier(); }} title={plant ? 'Zurück auf den Stapel' : ''}>
            <b>{lager.text(t.titel)}</b><small>{t.ort}, {t.std} Std</small></button>
        {:else}<div class="platz">{plant ? 'Zettel hierher ziehen' : 'frei gelassen'}</div>{/if}
      </div>
    {/each}
    <div>
      <h3>{plant && gewaehlt ? `Feierabend, danach ${stunden(Math.min(HANDY_ABEND, ABEND_MINUTEN - gewaehlt.std * 60))} fürs Handy` : 'Feierabend, wenn du magst'}</h3>
      <div class="privat">
        {#each angebote as p (p.id)}<button class={{ an: priv === p.id }} disabled={!plant} aria-pressed={priv === p.id} onclick={() => waehle(p.id)}><span>{p.titel}</span><small>{p.std} Std, Akku +{privatGewinn(p, abendPresse).akku}</small></button>{/each}
      </div>
    </div>
    <div>
      <h3>Presse bei Terminen?</h3>
      <div class="presse">
        <button class={{ an: plant ? lager.presse : z.presseHeute }} disabled={!plant} aria-pressed={lager.presse} onclick={() => lager.setzePresse(true)}>Ja</button>
        <button class={{ an: plant ? !lager.presse : !z.presseHeute }} disabled={!plant} aria-pressed={!lager.presse} onclick={() => lager.setzePresse(false)}>Nein</button>
      </div>
      {#if plant && lager.privat}<label class="mit"><input type="checkbox" bind:checked={lager.presseAbend} /> Abends auch, Akku halb</label>{/if}
      {#if plant}<p class={['akku', { matt: vorschau.matt }]}>Akku jetzt {z.akku}, am Abend etwa <b>{vorschau.abend}</b>{#if vorschau.matt}. Unter {AKKU_MATT} wirken Termine nur halb{/if}</p>{/if}
    </div>
  </div>
</section>

<style>
  .plan { position: fixed; left: 19.4rem; right: 23.6rem; bottom: 1rem; background: var(--holz); border-radius: 4px; padding: 0.7rem 0.9rem 0.85rem; box-shadow: 0 3px 0 #0005; z-index: 4; max-width: 62rem; margin: 0 auto; }
  .kopf { display: flex; align-items: center; gap: 0.9rem; margin-bottom: 0.55rem; }
  .zeit { flex: 1; height: 0.8rem; background: #fffdf4; position: relative; display: flex; overflow: hidden; border-radius: 2px; }
  .zeit i { background: var(--rot); transition: width 0.25s; }
  .zeit .weg { background: #a89870; }
  .laeuft { opacity: 0.6; }
  .reihe { display: grid; grid-template-columns: repeat(3, 1fr) 1.75fr 1.15fr; gap: 0.6rem; }
  h3 { font-size: 0.93rem; font-weight: 600; color: #4b4232; margin-bottom: 0.3rem; }
  .platz { display: block; width: 100%; min-height: 5.5rem; border: 2px dashed #a89870; border-radius: 3px; padding: 0.5rem 0.6rem; color: #6b5f45; }
  .voll { background: var(--papier); border: 0; border-left: 0.45rem solid var(--c); color: var(--tinte); box-shadow: 1px 3px 5px #0004; transform: rotate(-0.6deg); overflow: hidden; }
  .voll b { display: block; line-height: 1.15; font-weight: 600; margin-bottom: 0.15rem; }
  .voll small { font-size: 0.85rem; color: var(--leise); }
  .jetzt { outline: 3px solid var(--rot); }
  .vorbei { opacity: 0.55; }
  .privat { display: grid; gap: 0.25rem; }
  .privat button { display: flex; justify-content: space-between; gap: 0.4rem; background: #fffdf4; padding: 0.3rem 0.5rem; border-radius: 2px; font-size: 0.9rem; line-height: 1.15; min-height: 1.67rem; align-items: center; }
  .privat small { white-space: nowrap; }
  .privat .an { background: var(--privat); color: #fff; }
  .presse { display: flex; gap: 0.35rem; margin-bottom: 0.3rem; }
  .presse button { flex: 1; text-align: center; font-weight: 600; background: #fffdf4; padding: 0.6rem 0; border-radius: 3px; }
  .mit { display: flex; gap: 0.4rem; align-items: center; font-size: 0.85rem; line-height: 1.15; margin-bottom: 0.3rem; }
  .akku { font-size: 0.88rem; line-height: 1.25; }
  .matt { color: #9a2a14; font-weight: 600; }
  .presse .an { background: var(--tinte); color: #fff; }
</style>
