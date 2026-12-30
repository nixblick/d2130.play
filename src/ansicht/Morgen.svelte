<script lang="ts">
  import { falle } from './falle';
  import { lager } from './lager.svelte';
  import { datum, satz } from './namen';
  import { hatBild } from './szenen';
  import { istStill } from '../regeln/spiel';
  import { stationTag } from '../regeln/jahr-geld';
  import Quellen from './Quellen.svelte';
  const inhalte = $derived(lager.inhalte);
  const z = $derived(lager.z!);
  const ereignisse = $derived(inhalte.ereignisse.filter((e) => z.ereignisse.includes(e.id)));
  /** Im Spieljahr: was über Nacht in Politik und Straße geschah. Was ein eigenes Bild bekam, steht hier nicht noch einmal */
  const meldungen = $derived((istStill(z.tag) ? [] : (lager.jahr?.jahr.meldungen ?? [])).filter((m) => !hatBild(m) && m.art !== 'ausschuss' && m.art !== 'drohung'));
  const station = $derived(lager.jahr ? lager.reg.haushalt.stationen.find((s) => s.id !== 'start' && stationTag(lager.reg, z.tempo, s) === z.tag) : undefined);
  const jahrStill = $derived(!!lager.jahr && istStill(z.tag));
  const still = $derived(jahrStill || ereignisse.some((e) => e.still));
  const ATOM = {
    moratorium: 'Drei Monate Pause: Die sieben ältesten Reaktoren und Krümmel gehen vom Netz, danach wird geprüft. So kam es auch in Wirklichkeit.',
    aus: 'Die alten Reaktoren gehen vom Netz, und zwar für immer. Dein Einfluss hat gereicht. In Wirklichkeit war es zuerst nur eine Pause von drei Monaten.',
    pruefen: 'Es wird geprüft, abgeschaltet wird nichts. Vor den Kraftwerken stehen Tausende. In Wirklichkeit gingen acht Reaktoren für drei Monate vom Netz.',
  };
  const kurz = $derived(lager.einfach);
  const text = (id: string, t: string) => {
    if (id === 'moratorium') return ATOM[z.atomAntwort ?? 'moratorium'];
    if (id === 'wahlst' && z.wahlSt) {
      const r = z.wahlSt.regierung.map((p) => lager.partei(p)).join(' und ');
      const echt = z.wahlSt.regierung.join() === 'schwarz,rot';
      return `Es regieren: ${r || 'noch niemand, es wird verhandelt'}. ${echt ? 'So kam es auch in Wirklichkeit.' : `In Wirklichkeit regierten ${lager.partei('schwarz')} und ${lager.partei('rot')}.`}${z.wahlSt.werte.braun >= 50 ? ` Und: ${lager.name('braun')} sitzt im Landtag. In Wirklichkeit scheiterte die Partei knapp.` : ''}`;
    }
    return t;
  };
</script>

{#if lager.morgenblatt}
  <div class={['schleier', { still }]}>
    <div class="blatt" role="dialog" aria-label="Der Morgen" {@attach falle}>
      <p class="klein">{datum(z.tag).wochentag}, {datum(z.tag).tag}</p>
      {#each kurz ? ereignisse.slice(0, 1) : ereignisse as e (e.id)}
        {const q = $derived(inhalte.quellen.find((x) => x.id === e.quelle))}
        <h2>{e.titel}</h2>
        <p class="t">{text(e.id, e.text)}{#if q}<a href={q.link} target="_blank" rel="noopener noreferrer" title="{q.herausgeber}: {q.titel}, {q.datum}, abgerufen {q.abruf}">Quelle</a>{/if}</p>
      {/each}
      {#if lager.jahr && !ereignisse.length}
        {const t = $derived(lager.reg.spieljahr.tage.find((x) => x.tag === z.tag))}
        {const teile = $derived(t && !t.was.startsWith('Testmonat') ? lager.text(t.was).replace('Du wählst deinen Platz. ', '').split(/\. (.+)/) : null)}
        {#if teile && lager.anders}<p class="klein">In Wirklichkeit an diesem Tag, mit der alten Regierung:</p>{/if}
        <h2>{teile ? teile[0] : jahrStill ? 'Ein stiller Tag' : meldungen.length ? 'Über Nacht' : 'Guten Morgen'}</h2>
        {#if teile?.[1]}<p class="t">{teile[1]}.</p>{/if}
        {#if t?.quellen.length && !t.was.startsWith('Testmonat')}<p class="klein">Quelle: <Quellen ids={t.quellen} /></p>{/if}
      {/if}
      {#if station && !jahrStill && !kurz}<p class="neu"><b>Haushalt heute: {satz(station.id === 'schluss' ? 'Schlussabstimmung' : station.name)}</b> {station.was_du_tust}.</p>{/if}
      {#each kurz ? meldungen.slice(0, 1) : meldungen as m, i (i)}<p class="m">{#if m.art === 'demo'}<b>{lager.reg.gruppen.find((g) => g.id === m.gruppe)?.name}:</b>{' '}{/if}{lager.text(m.text)}.</p>{/each}
      {#if z.liegen.length && !kurz}
        <h3>Liegen geblieben</h3>
        <ul>{#each z.liegen.slice(0, 6) as l (l.thema)}<li>{lager.text(l.t)}</li>{/each}</ul>
        {#if z.liegen.length > 6}<p class="klein">und {z.liegen.length - 6} weitere Dinge</p>{/if}
      {/if}
      {#each lager.neuHeute as t (t)}<p class="neu">{t}</p>{/each}
      <button class="knopf" onclick={() => (lager.morgen = false)}>{still ? 'Weiter' : lager.baustein('landkarte') ? 'Auf geht’s' : 'An den Tisch'}</button>
    </div>
  </div>
{/if}

<style>
  .blatt { padding: 2rem 2.3rem; width: 40rem; }
  h2 { font-size: 2rem; line-height: 1.1; margin: 0.3rem 0 0.6rem; }
  h3 { margin-top: 1.1rem; color: var(--rot); }
  .t { font-size: 1.2rem; line-height: 1.4; }
  .t a { margin-left: 0.5rem; font-size: 0.95rem; }
  ul { margin: 0.4rem 0; padding-left: 1.2rem; font-size: 1.08rem; line-height: 1.45; }
  .neu { margin-top: 1rem; padding: 0.6rem 0.9rem; background: var(--holz); line-height: 1.4; }
  .m { margin-top: 0.6rem; padding-left: 0.7rem; border-left: 5px solid var(--rot); font-size: 1.08rem; line-height: 1.38; }
  .knopf { margin-top: 1.4rem; }
  .still { background: #0b1117d9; }
  .still .blatt { background: #e9edf0; }
</style>
