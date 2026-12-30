<script lang="ts">
  import { lager } from './lager.svelte';
  import { datum, mio, mrd } from './namen';
  import { druckWort, hebelText, standText, STATION } from './hebel';
  import { DRUCK } from '../regeln/jahr-daten';
  import { druckZaehlt } from './vorschau';
  import { ausgleichKostet, brauchtAusgleich } from '../regeln/jahr';
  import { blatt, posten, stationTag, zaehlt } from '../regeln/jahr-geld';
  import Quellen from './Quellen.svelte';
  import Regler from './Regler.svelte';
  const z = $derived(lager.jahr!);
  const reg = lager.reg;
  const b = $derived(blatt(z, reg));
  const h = reg.haushalt;
  const seit = $derived(h.stationen.filter((s) => s.tag <= z.tag));
  const ausgleich = $derived(brauchtAusgleich(z));
  const darf = $derived(z.jahr.bund === 'regierung' && ['planen', 'abend'].includes(z.phase));
  const strom = $derived(b.zeilen.filter((v) => zaehlt(v) && v.art === 'subvention' && posten(reg, v.id)?.art === 'umlage'));
  const zeilen = $derived([...b.zeilen].filter((v) => v.stand !== 'erledigt').sort((x, y) => Number(zaehlt(y)) - Number(zaehlt(x)) || Math.abs(y.bund2012) - Math.abs(x.bund2012)));
  /** Balken: 0 bis 60 Mrd. Euro */
  const stelle = (v: number) => `${Math.max(0, Math.min(100, v / 600))}%`;
  const schuldet = $derived(z.jahr.zusagen.filter((s) => s.stand === 'offen'));
  const druck = $derived(!druckZaehlt(z) ? [] : Object.entries(z.jahr.druck).filter(([, v]) => v).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])));
  const partner = (id: string) => lager.text(reg.partner.find((p) => p.id === id)!.name);
</script>

<div class="kasse">
  <div>
    <h3>Neue Schulden 2012</h3>
    <p class="klein">So viel leiht sich der Bund in einem Jahr zusätzlich.</p>
    {#if b.schulden2012 === null}
      <p class="gross">noch offen</p>
      <p>Die erste Zahl für 2012 kommt am 16. März mit den Eckwerten, der Obergrenze für jedes Ministerium. Deine Beschlüsse machen zusammen {b.ersparnis2012 ? mio(b.ersparnis2012, true) : 'noch nichts'} aus.</p>
    {:else}
      <p class={['gross', { rot: b.ueberGrenze }]}>{mrd(b.schulden2012)}</p>
      <div class="balken" aria-hidden="true"><i style:width={stelle(b.schulden2012)} class={{ rot: b.ueberGrenze }}></i><u style:left={stelle(b.echt2012!)}></u><s style:left={stelle(b.hoechstens2012)}></s></div>
      <p class="klein zeichen"><span><u></u>in echt {mrd(b.echt2012!)}</span><span><s></s>höchstens erlaubt {mrd(b.hoechstens2012)}</span></p>
      <p>{b.ersparnis2012 ? `Deine Beschlüsse: ${mio(b.ersparnis2012, true)} für die Kasse.` : 'Bisher genau wie in Wirklichkeit.'}{b.ueberGrenze ? ' Das ist mehr, als die Schuldenbremse erlaubt. Das Grundgesetz begrenzt damit neue Schulden, dagegen kann man klagen.' : ''}</p>
    {/if}
    <table>
      <thead><tr><th></th><th>2011, Plan</th><th>2011, heute</th><th>2012, in echt</th><th>2012, bei dir</th></tr></thead>
      <tbody>
        <tr><td>Ausgaben</td><td>{mrd(h.jahr2011.soll.ausgaben)}</td><td>–</td><td>{b.ausgaben2012 === null ? 'noch offen' : mrd(seit.filter((s) => s.ausgaben2012).at(-1)!.ausgaben2012!)}</td><td>{b.ausgaben2012 === null ? 'noch offen' : mrd(b.ausgaben2012)}</td></tr>
        <tr class="summe"><td>Neue Schulden</td><td>{mrd(h.jahr2011.soll.schulden)}</td><td>{mrd(b.schulden2011)}</td><td>{b.echt2012 === null ? 'noch offen' : mrd(b.echt2012)}</td><td>{b.schulden2012 === null ? 'noch offen' : mrd(b.schulden2012)}</td></tr>
        <tr><td>Höchstens erlaubt</td><td>{mrd(b.hoechstens2011)}</td><td>–</td><td>{mrd(b.hoechstens2012)}</td><td>{mrd(b.hoechstens2012)}</td></tr>
      </tbody>
    </table>
    <p class="klein">Echte Zahlen: <Quellen ids={[...h.jahr2011.quellen, ...seit.flatMap((s) => s.quellen), ...h.schuldenbremse.flatMap((x) => x.quellen)]} /></p>

    <h3 class="ab">Der ganze Haushalt des Bundes</h3>
    <p class="klein">{b.schulden2012 === null ? 'Die Waage zeigt den Plan 2011 mit deinen Änderungen, denn für 2012 gibt es noch keine Zahl.' : b.ausgaben2012 === null ? 'Neue Schulden für 2012, Ausgaben noch nach dem Plan 2011. Der Entwurf kommt im Juli.' : 'Die Waage zeigt das Jahr 2012 mit allem, was du geändert hast.'}</p>
    <Regler ebene="bund" />
    <h3 class="ab">Was auf dem Blatt steht</h3>
    {#if zeilen.length}
      <table class="zeilen">
        <thead><tr><th>Beschluss</th><th>2012</th><th>je Jahr, voll</th><th>Länder</th></tr></thead>
        <tbody>
          {#each zeilen as v (v.id + v.pfad)}
            <tr class={{ weg: !zaehlt(v) && v.stand !== 'spaeter' }}>
              <td><b>{lager.text(v.name)}</b><small>{hebelText(v)}. {standText(v, (p) => partner(p))}{v.von === 'regierung' ? ' Von der Regierung.' : ''}</small></td>
              <td>{v.bund2012 ? mio(v.bund2012, true) : '0'}</td><td>{v.voll ? mio(v.voll, true) : '0'}</td><td>{v.laender ? mio(v.laender, true) : '0'}</td>
            </tr>
          {/each}
        </tbody>
        <tfoot><tr><td>Zusammen, was zählt</td><td>{b.ersparnis2012 ? mio(b.ersparnis2012, true) : '0'}</td><td>{b.ersparnisVoll ? mio(b.ersparnisVoll, true) : '0'}</td><td>{b.laender ? mio(b.laender, true) : '0'}</td></tr></tfoot>
      </table>
      <p class="klein">Plus heißt: gut für die Kasse.</p>
    {:else}<p>Noch leer. Jeder Beschluss zu Reglern, Subventionen und Steuern landet hier.</p>{/if}
    {#if strom.length}<p class="kasten"><b>Zweite Kasse: die Stromrechnung.</b> {strom.map((v) => v.name).join(', ')}: Das zahlen oder sparen alle über den Strompreis, im Haushalt steht es nicht.</p>{/if}
    {#each ausgleich as v (v.id)}
      <div class="kasten"><b>{lager.text(v.name)}: Die Länder verlieren {mio(-v.laender)}.</b> Die Länderkammer, also die Vertretung der Landesregierungen, stimmt sonst dagegen. Ersetzt der Bund die Hälfte, kostet das 2012 {mio(ausgleichKostet(v))}.
        {#if darf}<button class="knopf" onclick={() => lager.tue({ a: 'ausgleich', posten: v.id })}>Den Ländern die Hälfte ersetzen</button>{/if}
      </div>
    {/each}
  </div>

  <div class="rechts">
    {#if schuldet.length}
      <h3>Du schuldest</h3>
      {#each schuldet as s (s.pfad)}<p class="schuld"><b>{partner(s.an)}</b> {lager.text(s.text)}<small>bis {datum(s.faellig).tag}</small></p>{/each}
    {/if}
    {#if druck.length}
      <h3 class={{ ab: schuldet.length }}>Dein Druck auf die Regierung</h3>
      {#each druck as [k, v] (k)}<p class="schuld">{druckWort(k, v)}</p>{/each}
      <p class="klein">Ab {DRUCK.ab} gibt die Regierung nach, beim Entwurf im Juli und bei der Bereinigung im November, jedes Mal höchstens in {DRUCK.jeStation} Punkten. Das Lauteste zuerst.</p>
    {/if}
    <h3 class={{ ab: schuldet.length || druck.length }}>Der Weg des Haushalts</h3>
    <ol>
      {#each h.stationen.filter((s) => s.id !== 'start') as s (s.id)}
        {const vorbei = $derived(z.tag > stationTag(reg, z.tempo, s))}
        <li class={{ vorbei, jetzt: stationTag(reg, z.tempo, s) === z.tag }}><time>{datum(s.tag).kurz}</time><span><b>{vorbei && s.id !== 'schluss' ? s.name : STATION[s.id]![0]}</b>{#if !vorbei}<small>{STATION[s.id]![1]}</small>{/if}</span></li>
      {/each}
    </ol>
  </div>
</div>

<style>
  .kasse { display: grid; grid-template-columns: minmax(0, 1fr) 19rem; gap: 2rem; }
  .kasse > div { min-width: 0; --bis-rechts: 0; }
  @container (max-width: 46rem) { .kasse { grid-template-columns: minmax(0, 1fr); } .kasse > div { --bis-rechts: 1; } }
  h3 { font-size: 1.25rem; line-height: 1.2; }
  .ab { margin-top: 1.4rem; }
  .gross { font-size: 2.5rem; font-weight: 700; line-height: 1.15; }
  .gross.rot { color: var(--rot); }
  .balken { position: relative; height: 1.1rem; background: var(--holz); margin: 0.35rem 0 0.4rem; }
  .balken i { display: block; height: 100%; background: var(--geld); transition: width 0.6s; }
  .balken i.rot { background: var(--rot); }
  .balken u, .balken s { position: absolute; top: -0.25rem; bottom: -0.25rem; width: 4px; margin-left: -2px; }
  u { background: var(--tinte); text-decoration: none; }
  s { background: #d8341c; text-decoration: none; }
  .zeichen { display: flex; gap: 1.4rem; margin-bottom: 0.4rem; }
  .zeichen span { display: flex; align-items: center; gap: 0.4rem; }
  .zeichen u, .zeichen s { width: 4px; height: 1rem; }
  p { line-height: 1.38; }
  table { width: 100%; border-collapse: collapse; margin: 0.8rem 0 0.3rem; }
  th { font-size: 0.88rem; color: var(--leise); font-weight: 600; }
  th, td { text-align: right; padding: 0.3rem 0.5rem 0.3rem 0; border-bottom: 2px solid var(--holz); vertical-align: top; white-space: nowrap; }
  th:first-child, td:first-child { text-align: left; white-space: normal; }
  td small { display: block; color: var(--leise); line-height: 1.25; font-weight: 500; }
  .summe td, tfoot td { font-weight: 700; }
  .weg td { color: var(--leise); }
  .weg b { text-decoration: line-through; }
  .kasten { background: var(--holz); padding: 0.7rem 0.9rem; margin-top: 0.8rem; border-radius: 3px; line-height: 1.38; }
  .kasten .knopf { display: block; margin-top: 0.6rem; }
  .schuld { border-left: 5px solid var(--gelb, #f2c30f); padding: 0.2rem 0 0.2rem 0.7rem; margin-top: 0.5rem; }
  .schuld small { display: block; font-weight: 600; }
  ol { list-style: none; padding: 0; margin: 0.5rem 0 0; }
  li { display: grid; grid-template-columns: 3.5rem 1fr; gap: 0.5rem; padding: 0.4rem 0.4rem; border-top: 2px solid var(--holz); line-height: 1.25; }
  li time { font-weight: 700; }
  li b { font-weight: 600; }
  li small { display: block; color: var(--leise); font-size: 0.9rem; }
  .vorbei { opacity: 0.6; }
  .jetzt { background: #fff0b3; }
</style>
