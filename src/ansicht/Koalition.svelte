<script lang="ts">
  import { lager } from './lager.svelte';
  import { datum } from './namen';
  import { angebote } from '../regeln/jahr';
  import { AUSSCHUSS, HILFT_AB, KRACH } from '../regeln/jahr-daten';
  import { hatMehrheit, verprellt } from '../regeln/jahr-kern';
  import { mehrheit, sitzeVon } from '../regeln/jahr-wahl';
  import { probe } from './vorschau';
  import type { PartnerId } from '../regeln/jahr-typen';
  import { inhalteJahr } from '../inhalte';
  import { NETZ, treffenGrund } from '../regeln/netz';
  import Draht from './Draht.svelte';
  import Halt from './Halt.svelte';
  import Effekt from './Effekt.svelte';
  const reg = lager.reg;
  const z = $derived(lager.jahr!), j = $derived(z.jahr);
  const partner = (id: string) => reg.partner.find((p) => p.id === id)!;
  const name = (id: string) => lager.text(partner(id).name);
  const eigen = $derived(sitzeVon(j, z.tag, j.regiert)), noetig = $derived(mehrheit(j, z.tag));
  const an = $derived(angebote(z, inhalteJahr));
  function lage(p: PartnerId) {
    const v = lager.stand(p), k = j.krach[p];
    if (k?.rot) return 'Eine rote Linie ist überschritten. Fällt der Rückhalt jetzt unter 25, geht der Partner.';
    if (v < AUSSCHUSS) return 'Kurz vor dem Bruch. Unter 15 verlässt der Partner die Regierung.';
    if (v < KRACH || k) return 'Krach: Trägt nichts Neues mit, was ihn etwas kostet.';
    return v < KRACH + 10 ? 'Gereizt. Unter 30 gibt es Krach.' : 'Trägt mit.';
  }
  const TITEL = $derived(j.wahltag ? 'Wahlkampf' : { schwarz_gelb: 'Die Koalition regiert', minderheit: 'Regierung ohne eigene Mehrheit', geschaeftsfuehrend: 'Nur noch geschäftsführend im Amt' }[j.weichen.koalition2011 as 'minderheit'] ?? 'Eine neue Koalition regiert');
  const zusagen = $derived([...j.zusagen].sort((a, b) => Number(b.stand === 'offen') - Number(a.stand === 'offen')));
</script>

<div class="zwei">
  <div>
    <h3>{TITEL}</h3>
    <p>{eigen} Sitze im Bundestag, {noetig} braucht die eigene Mehrheit.{j.wahltag ? ` Gewählt wird am ${datum(j.wahltag).tag} ${j.wahltag.slice(0, 4)}.` : ''}</p>
    {#if lager.wege.length}<button class="knopf runde" onclick={() => { lager.blatt = null; lager.wegeVertagt = false; }}>Mit wem könnte man jetzt regieren?</button>{/if}
    {#if lager.runde && lager.vertagt}<button class="knopf runde" onclick={() => { lager.vertagt = false; lager.blatt = null; }}>Zurück zu den offenen Forderungen von heute</button>{/if}
    {#each j.regiert as p (p)}
      <div class="p">
        <Halt {p} />
        <p class="lage">{lage(p)}</p>
        <p class="klein"><b>Will:</b> {partner(p).will.map((w, i) => lager.text(w) + (j.erfuellt[p]?.includes(i) ? ' (erfüllt)' : '')).join('. ')}.</p>
        <p class="klein"><b>Rote Linien:</b> {partner(p).rote_linien.map(lager.text).join('. ')}.</p>
      </div>
    {/each}
    <p class="klein erkl">Rückhalt von 0 bis 100. Die Striche stehen bei 30 (Krach), 25 (die Spitzen der Partner treffen sich, das heißt Koalitionsausschuss) und 15 (der Partner geht). Eine rote Linie ist etwas, das eine Partei auf keinen Fall mitmacht. Alle Werte sind Spielannahmen.</p>
  </div>
  <div>
    <h3>Zusagen</h3>
    {#each zusagen as s (s.pfad)}
      <p class={['zusage', s.stand]}><b>{name(s.an)}:</b> {lager.text(s.text)}<small>{s.stand === 'offen' ? `offen, bis ${datum(s.faellig).tag}` : s.stand}</small></p>
    {:else}<p>Du schuldest gerade niemandem etwas. Eine Zusage bringt sofort 10 Rückhalt. Brichst du sie, kostet das 15, und zwei Monate glaubt dir der Partner nichts.</p>{/each}
    <h3 class="ab">Parteien außerhalb der Regierung</h3>
    {#each reg.partner.filter((p) => !j.regiert.includes(p.id)) as { id: p } (p)}
      {const x = $derived(an.find((y) => y.an === p))}
      <div class="p">
        <Halt {p} />
        <p class="klein">{#if verprellt(z, p)}Hilft dir bis {datum(j.gesperrtBis[p]!).tag} nicht mehr.{:else}{sitzeVon(j, z.tag, [p])} Sitze.{#if z.tag > '2011-04-01' || !partner(p).lage.includes('Fukushima')}{' '}{lager.text(partner(p).lage).replace(/^\p{Ll}/u, (b) => b.toUpperCase())}.{/if}{/if}</p>
        {#if !p.startsWith('schwarz')}
          {const treff = $derived(treffenGrund(z, p))}
          <p class="draht"><span>Dein Draht</span><Draht {p} />{#if j.bund}<button class="knopf hell" disabled={!!treff} title={treff ?? 'Unter vier Augen, ohne Protokoll'} onclick={() => lager.tue({ a: 'treffen', an: p })}>Treffen, Akku −{NETZ.treffenAkku}</button>{/if}</p>
        {/if}
        {#if x}
          {const e = $derived(probe(z, { a: 'angebot', an: p }))}
          <div class="angebot"><b>Wünscht sich: {lager.text(x.text)}</b>{#if e}<Effekt {e} zeile />{/if}
            <button class="knopf" onclick={() => lager.tue({ a: 'angebot', an: p })}>{j.bund === 'regierung' ? 'Wunsch erfüllen' : 'Wunsch versprechen, Akku −5'}</button></div>
        {/if}
      </div>
    {/each}
    <p class="klein erkl">{hatMehrheit(j) ? `Noch braucht die Regierung diese Stimmen nicht. Ab ${HILFT_AB} würden sie einem Gesetz helfen, wenn du ihnen vorher einen Wunsch erfüllt hast. Ab Draht ${NETZ.redet} reden sie über eine gemeinsame Regierung, falls die Koalition zerbricht.` : `Jedes Gesetz braucht jetzt fremde Stimmen. Eine Partei hilft ab ${HILFT_AB}, und jede Hilfe kostet einen erfüllten Wunsch. Ein Angebot am Morgen, höchstens eins am Tag.`}</p>
  </div>
</div>

<style>
  .zwei { display: grid; grid-template-columns: 1fr 1fr; gap: 2.2rem; }
  h3 { font-size: 1.35rem; line-height: 1.2; margin-bottom: 0.2rem; }
  .ab { margin-top: 1.4rem; }
  p { line-height: 1.38; }
  .p { padding: 0.7rem 0; border-top: 2px solid var(--holz); margin-top: 0.5rem; }
  .lage { font-weight: 600; margin: 0.3rem 0 0.2rem; }
  .erkl { border-top: 2px solid var(--holz); padding-top: 0.6rem; margin-top: 0.6rem; }
  .zusage { border-left: 5px solid #d08a1d; padding: 0.2rem 0 0.2rem 0.7rem; margin-top: 0.5rem; }
  .zusage.gehalten { border-color: #2f7d4f; }
  .zusage.gebrochen { border-color: var(--rot); }
  .zusage small { display: block; font-weight: 600; }
  .angebot { background: var(--holz); border-radius: 3px; padding: 0.6rem 0.8rem; margin-top: 0.4rem; }
  .angebot .knopf { margin-top: 0.5rem; padding: 0.4rem 0.8rem; }
  .draht { display: flex; align-items: center; gap: 0.7rem; margin-top: 0.4rem; }
  .draht .knopf { padding: 0.3rem 0.7rem; font-size: 0.93rem; margin-left: auto; }
  .runde { margin: 0.6rem 0; }
</style>
