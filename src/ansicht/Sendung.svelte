<script lang="ts">
  import { falle } from './falle';
  import { lager } from './lager.svelte';
  import { datum, LEVEL_NAME, PARTEI_FARBE } from './namen';
  import { LEVEL, TON_VERGIFTET, tonName } from '../regeln/spiel';
  import { PARTEIEN } from '../regeln/wahl';
  import Figur from './Figur.svelte';
  const s = $derived(lager.z!.sendung!);
  const japan = $derived(s.ereignisse.includes('beben'));
  const wahl = $derived(s.sonntag === '2011-03-20' ? lager.z!.wahlSt : null);
  const taten = $derived([...s.folgen].reverse().sort((a, b) => Number(!!a.handy) - Number(!!b.handy)));
  const wirkung = $derived(LEVEL.map((k) => ({ k, d: s.nachher.level[k] - s.vorher.level[k] })).filter((x) => x.d));
  const regiert = (r: string[]) => (r.length ? r.map((p) => lager.partei(p as 'rot')).join(' und ') : 'noch niemand');
  const satz = $derived.by(() => {
    if (japan) return 'Guten Abend. Nach dem Beben in Japan ist die Lage im Kraftwerk Fukushima Daiichi weiter ernst.';
    if (wahl) return `Guten Abend. Sachsen-Anhalt hat gewählt. Es regieren: ${regiert(wahl.regierung)}.`;
    if (s.folgen.length && s.nachher.ton >= TON_VERGIFTET) return 'Guten Abend. Die Politik redet wieder. Leider nur übereinander.';
    if (!s.folgen.length) return 'Guten Abend. Deutschland hat diese Woche ohne Sie stattgefunden. Man hat es gemerkt.';
    if (s.liegen.length > 2) return 'Guten Abend. Es wurde viel geredet diese Woche. Und einiges liegen gelassen.';
    return 'Guten Abend. Das Land hat eine Woche hinter sich. Das Land hätte gern eine Pause.';
  });
  const umfragen = $derived([
    { n: 'Baden-Württemberg', a: s.vorher.bw, b: s.nachher.bw, art: 'wenn heute Wahl wäre' },
    { n: 'Sachsen-Anhalt', a: s.vorher.st, b: s.nachher.st, art: wahl ? 'Ergebnis der Wahl' : 'wenn heute Wahl wäre' },
  ]);
  const komma = (n: number) => (Math.abs(n) / 10).toFixed(1).replace('.', ',');
</script>

<div class="schleier tv">
  <div class="geraet" role="dialog" aria-label="Die Woche um acht" {@attach falle}>
    <div class={['bild', { ernst: japan }]}>
      <div class="studio">
        <div class="uhr">20:00</div>
        <div class="fig"><Figur name="Sprecherin um acht" farbe="#1d3f66" /></div>
        <div class="pult"><b>Die Woche um acht</b><span>Sonntag, {datum(s.sonntag).tag} 2011</span></div>
      </div>
      <div class="text">
        <h2>{satz}</h2>
        <div class="zwei">
          <section>
            <h3>Was passiert ist</h3>
            {#each taten.slice(0, 4) as f (f.thema + f.tag)}<p><b>{lager.text(f.titel)}.</b> {lager.text(f.rueckblick)}.</p>
            {:else}<p>Nichts, woran Sie beteiligt waren.</p>{/each}
            {#if taten.length > 4}<p class="leise">Dazu {taten.length - 4} weitere {taten.length === 5 ? 'Sache' : 'Sachen'}.</p>{/if}
          </section>
          {#if !lager.einfach}<section>
            <h3>Was liegen blieb</h3>
            {#each s.liegen.slice(0, 4) as l, i (i)}<p>{lager.text(l.t)}</p>
            {:else}<p>Nichts Dringendes. Der Rest lief weiter wie in echt.</p>{/each}
            {#if s.liegen.length > 4}<p class="leise">Und {s.liegen.length - 4}-mal ähnlich.</p>{/if}
          </section>{/if}
          <section>
            <h3>Was das bewirkt</h3>
            {#each wirkung as { k, d } (k)}<div class="w"><span>{LEVEL_NAME[k]}</span><b class={{ gut: d > 0 }}>{d > 0 ? '▲' : '▼'} {komma(d)}</b></div>
            {:else}<p>Alles wie in der Wirklichkeit, auf den Punkt.</p>{/each}
            {#if s.nachher.ton !== s.vorher.ton}<div class="w"><span>Umgangston: {tonName(s.nachher.ton)}</span><b class={{ gut: s.nachher.ton < s.vorher.ton }}>{s.nachher.ton < s.vorher.ton ? 'ruhiger' : 'rauer'}</b></div>{/if}
            <div class="w"><span>Deine Beliebtheit</span><b class={{ gut: s.nachher.beliebt > s.vorher.beliebt, gleich: s.nachher.beliebt === s.vorher.beliebt }}>{s.nachher.beliebt === s.vorher.beliebt ? 'gleich' : `${s.nachher.beliebt > s.vorher.beliebt ? '▲' : '▼'} ${Math.abs(s.nachher.beliebt - s.vorher.beliebt)}`}</b></div>
          </section>
          {#if !lager.einfach}<section>
            <h3>Stimmung im Land</h3>
            <div class="umfragen">
              {#each umfragen as u (u.n)}
                <div><b>{u.n}</b><small>{u.art}</small>
                  {#each PARTEIEN.filter((p) => p !== 'andere' && u.b[p] >= 10) as p (p)}
                    {const d = $derived(Math.round(u.b[p] / 10) - Math.round(u.a[p] / 10))}
                    <div class={['u', { mein: p === lager.einstellungen.partei }]}><i style:background={PARTEI_FARBE[p]}></i><span>{lager.partei(p)}</span><b>{Math.round(u.b[p] / 10)}</b><em class={{ gut: d > 0 }}>{d ? `${d > 0 ? '+' : '−'}${Math.abs(d)}` : ''}</em></div>
                  {/each}
                </div>
              {/each}
            </div>
          </section>{/if}
        </div>
        <button class="knopf" onclick={() => (lager.sendungAn = false)}>{japan ? 'Fernseher aus' : 'Und jetzt der Krimi'}</button>
      </div>
    </div>
  </div>
</div>

<style>
  .tv { position: fixed; z-index: 30; background: #0a0705cc; }
  .geraet { background: #1a1c1f; padding: 1rem 1rem 1.6rem; border-radius: 0.8rem; box-shadow: 0 1.4rem 4rem #000; width: 76rem; max-width: 97vw; }
  .bild { display: grid; grid-template-columns: 17rem 1fr; background: #f1f4f7; max-height: calc(100vh - 6rem); overflow: auto; }
  .studio { background: linear-gradient(#123a66, #1f6296 55%, #0f2d4e); color: #fff; display: flex; flex-direction: column; position: relative; }
  .ernst .studio { background: linear-gradient(#2a323a, #46525d 55%, #20272e); }
  .uhr { font-size: 2.2rem; font-weight: 700; padding: 1.1rem 1.4rem; }
  .fig { height: 19rem; margin-top: auto; }
  .pult { background: #0c2340; margin-top: -4.2rem; position: relative; padding: 1.2rem 1.4rem 1.5rem; min-height: 6.4rem; }
  .ernst .pult { background: #171d23; }
  .pult b { display: block; font-size: 1.35rem; }
  .text { padding: 1.6rem 1.9rem; }
  h2 { font-size: 1.75rem; line-height: 1.15; margin-bottom: 1.1rem; }
  h3 { font-size: 1.1rem; margin-bottom: 0.35rem; color: #123a66; }
  .zwei { display: grid; grid-template-columns: 1fr 1fr; gap: 1.2rem 2.2rem; }
  section { border-top: 3px solid #123a66; padding-top: 0.6rem; }
  p { line-height: 1.32; margin-bottom: 0.4rem; }
  .leise, small { color: var(--leise); font-size: 0.9rem; }
  .w { display: flex; justify-content: space-between; max-width: 17rem; padding: 0.1rem 0; }
  .w b, em { color: #b02d17; }
  .w .gut, em.gut { color: #1f6b3e; }
  .w .gleich { color: inherit; }
  .umfragen { display: grid; grid-template-columns: 1fr 1fr; gap: 1.2rem; }
  .umfragen small { display: block; margin-bottom: 0.25rem; }
  .u { display: grid; grid-template-columns: 0.7rem 1fr auto 1.5rem; gap: 0.4rem; align-items: center; font-size: 0.93rem; line-height: 1.3; }
  .mein { font-weight: 700; background: #f7e36a; color: #1d2a33; box-shadow: 0 0 0 0.15rem #f7e36a; }
  .u i { height: 0.7rem; }
  .u em { font-style: normal; font-weight: 700; }
  .knopf { margin-top: 1.3rem; }
</style>
