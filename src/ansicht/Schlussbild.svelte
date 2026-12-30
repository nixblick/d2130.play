<script lang="ts">
  import { lager } from './lager.svelte';
  import { AMT_NAME, datum, LAND_NAME, LEVEL_NAME, mio, mrd, PARTEI_FARBE } from './namen';
  import { hebelText, standWort } from './hebel';
  import { inhalteJahr } from '../inhalte';
  import { schlussbild } from '../regeln/jahr';
  import { hatMehrheit } from '../regeln/jahr-kern';
  import { letzteUmfrage } from '../regeln/jahr-wahl';
  import { LEVEL, LEVEL_START } from '../regeln/spiel';
  import { PARTEIEN } from '../regeln/wahl';
  import type { AusgangId, Vorhaben } from '../regeln/jahr-typen';
  import Bundeswahl from './Bundeswahl.svelte';
  import Halt from './Halt.svelte';
  import Quellen from './Quellen.svelte';
  import Quelltext from './Quelltext.svelte';
  import Volk from './Volk.svelte';
  import Zukunft from './Zukunft.svelte';
  /** Silvester 2011. Acht Ausgänge, jeder stellt etwas anderes nach vorn. Darunter steht immer dein Jahr neben dem echten */
  const z = $derived(lager.jahr!);
  const s = $derived(schlussbild(z, inhalteJahr));
  const reg = inhalteJahr.jahr!;
  /** Länder, in denen du etwas zu sagen hattest */
  const laender = $derived(s.laenderbilder.filter((l) => l.land.seit));
  const regierte = $derived(s.laenderbilder.filter((l) => l.land.regierte));
  /** Erst die großen Baustellen, dann alles andere, was du anders entschieden hast als in echt */
  const bleibt = (l: (typeof laender)[number]) => {
    const gross = l.baustellen.filter((b) => b.wer === 'du').map((b) => [b.name, b.text] as const);
    return [...gross, ...l.beschluesse.filter((f) => !f.echt && !gross.some(([, t]) => t === f.rueckblick)).slice(-7).map((f) => [f.titel, f.rueckblick] as const)].slice(0, 8);
  };
  const euro = (n: number, einheit: string) => `${n < 0 ? '−' : ''}${String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g, '.')} ${einheit}`;
  const name = (id: string) => lager.text(reg.partner.find((p) => p.id === id)?.name ?? id);
  const genau = $derived(!z.jahr.vorhaben.length && !Object.keys(z.jahr.geld.gegeben).length && !regierte.length && s.ausgang === 'schwarz_gelb' && LEVEL.every((k) => z.level[k] === LEVEL_START[k]));
  const LAGE: Record<AusgangId, string> = {
    schwarz_gelb: 'Die Koalition hat gehalten, wie in Wirklichkeit.', schwarz_rot: 'Der alte Partner ist gegangen, ein neuer sitzt am Tisch. Ohne Neuwahl.', schwarz_gruen: 'Zwei, die sich nie wollten, regieren zusammen. Ohne Neuwahl, und zum ersten Mal im Bund.', minderheit: 'Regiert wurde bis zuletzt ohne eigene Mehrheit. Jedes Gesetz musste sich seine Stimmen einzeln suchen.',
    rot_gruen_gelb: 'Der Bundestag hat mitten im Jahr eine andere Regierung gewählt.', neuwahl: 'Die Koalition ist zerbrochen, das Land hat neu gewählt.', wahlkampf: 'Die Koalition ist zerbrochen. Gewählt wird erst im neuen Jahr.',
    vorlaeufig: 'Es gibt keinen Haushalt für 2012. Ab Januar zahlt der Staat nur, wozu er schon verpflichtet ist.', opposition: 'Du hast nicht regiert.',
  };
  /** Wer nicht mitregiert hat, will wissen, was die Regierung von ihm übernommen hat. Das gilt auch ohne jedes Amt */
  const draussen = $derived(s.ausgang === 'opposition' || (s.ausgang === 'schwarz_gelb' && z.jahr.bund !== 'regierung'));
  /** Wer ein Land regiert hat, will zuerst das sehen. Nur wer zuletzt in Berlin saß, sieht erst den Bund */
  const imLand = $derived(regierte.length > 0 && !z.jahr.bund);
  let seite = $state<'ergebnis' | 'beschluesse' | 'land' | 'laender'>(!lager.jahr!.jahr.bund && (['st', 'bw'] as const).some((l) => lager.jahr!.jahr.land[l].regierte) ? 'laender' : 'ergebnis');
  const ohne = $derived(z.jahr.haushalt !== 'beschlossen');
  const geld = (l: Vorhaben[]) => l.filter((v) => v.stand !== 'erledigt');
  const umf = $derived(letzteUmfrage(reg, z.tag));
  const wuensche = $derived(s.partner.filter((p) => p.wuensche.length));
  const start = () => { lager.z = null; lager.protokoll = null; };
</script>

{#snippet liste(titel: string, l: Vorhaben[], leer: string)}
  <h3>{titel}</h3>
  {#each geld(l) as v (v.id + v.pfad)}<p class="v"><b>{lager.text(v.name)}</b><span>{hebelText(v)}</span><em>{v.voll ? `${mio(v.voll, true)} im Jahr` : ''}</em></p>{:else}<p>{leer}</p>{/each}
{/snippet}

<section class="ende blatt" aria-label="Jahresende">
  <p class="klein">Samstag, 31. Dezember 2011</p>
  <h1>{genau ? 'Genau wie in echt' : imLand ? `Du hast ${regierte.map((l) => LAND_NAME[l.id]).join(' und ')} regiert` : draussen ? 'Was hat die Regierung von dir übernommen?' : s.titel}</h1>
  <p class="lage">{draussen && imLand ? 'Dort hattest du die Regler in der Hand.' : draussen ? LAGE.opposition : LAGE[s.ausgang]}{draussen ? (s.uebernommen.length ? (imLand ? ' Und manches aus Berlin steht jetzt trotzdem so im Gesetz, wie du es wolltest.' : ' Aber manches steht jetzt trotzdem im Gesetz.') : imLand ? ' Berlin hat ohne dich weitergemacht.' : ' Und die Regierung hat ohne dich weitergemacht.') : ''}{z.jahr.wahl && !hatMehrheit(z.jahr) && s.wahl!.koalition !== 'geschaeftsfuehrend' ? ' Auch die neue Regierung hat ihre Mehrheit wieder verloren.' : ''}{ohne && s.ausgang !== 'vorlaeufig' ? ' Einen Haushalt für 2012 gibt es noch nicht.' : ''}</p>
  <div class="umschalter" role="group" aria-label="Was zeigen?">
    {#each [...(laender.length || s.geld.ziele.length ? [['laender', laender.length ? (s.geld.ziele.length ? 'Dein Amt und dein Geld' : 'Dein Amt') : 'Dein Geld'] as const] : []), ['ergebnis', 'Der Bund'], ['beschluesse', 'Deine Beschlüsse'], ['land', 'Dein Deutschland']] as const as [id, n] (id)}<button class={{ an: seite === id }} aria-pressed={seite === id} onclick={() => (seite = id)}>{n}</button>{/each}
  </div>
  {#if seite === 'ergebnis'}
    {#if s.ausgang === 'neuwahl' && s.wahl}<Bundeswahl wahl={s.wahl} />
    {:else if s.ausgang === 'wahlkampf' && s.ausblick}<Bundeswahl wahl={s.ausblick} blick />
    {:else if s.ausgang === 'vorlaeufig'}
      <div class="zwei"><div><h3>Läuft weiter</h3><p>Löhne, Renten, alles fest Zugesagte. Steuervorteile gelten, bis ein Gesetz sie ändert. Kredit gibt es höchstens bis zu einem Viertel des alten Haushalts: <Quellen ids={['gg_haushalt', 'wd_haushalt']} /></p>{#if s.laeuftWeiter.length}<p>Deine Schnitte gelten damit noch nicht: {s.laeuftWeiter.map((v) => v.name).join(', ')}.</p>{/if}</div>
        <div><h3>Startet nicht</h3><p>{s.startetNicht.length ? s.startetNicht.map((v) => `${v.name} (${hebelText(v).toLowerCase()})`).join(', ') + '.' : 'Alles, was neu gewesen wäre. Von dir war nichts dabei.'}</p></div></div>
    {:else if s.ausgang === 'schwarz_rot' || s.ausgang === 'schwarz_gruen' || s.ausgang === 'rot_gruen_gelb'}
      <div class="zwei">{#each s.partner.filter((p) => p.regiert) as p (p.id)}<div><Halt p={p.id} /><p>{p.wuensche.length ? `Hat bekommen: ${p.wuensche.map(lager.text).join(', ')}.` : 'Hat bisher nichts Eigenes durchgesetzt.'}</p></div>{/each}</div>
    {:else if s.ausgang === 'minderheit'}
      <div class="zwei"><div>{@render liste('Gerettet', s.beschlossen, 'Keins von deinen Vorhaben.')}</div><div>{@render liste('Geplatzt', s.geplatzt, 'Nichts. Was du wolltest, kam durch.')}</div></div>
    {:else if draussen}
      <div class="zwei"><div>{@render liste('Die Regierung hat von dir übernommen', s.uebernommen, 'Diesmal nichts. Die Regierung gibt nach, wenn dein Druck auf ein Thema vor Juli oder November groß genug ist. Wie es steht, zeigt das Haushaltsblatt.')}</div><div><h3>Rückhalt in der Regierung</h3>{#each s.partner.filter((p) => p.regiert) as p (p.id)}<Halt p={p.id} />{/each}</div></div>
    {/if}
    <table>
      <thead><tr><th>Bundeshaushalt</th><th>bei dir</th><th>in echt</th></tr></thead>
      <tbody>
        <tr><td>Neue Schulden 2011</td><td>{mrd(s.blatt.schulden2011)}</td><td>{mrd(s.echt.schulden2011)}</td></tr>
        <tr><td>Neue Schulden 2012, Plan</td><td>{ohne ? 'kein Haushalt' : mrd(s.blatt.schulden2012!)}</td><td>{mrd(s.echt.schulden2012)}</td></tr>
        <tr><td>Ausgaben 2012, Plan</td><td>{ohne ? 'kein Haushalt' : mrd(s.blatt.ausgaben2012!)}</td><td>{mrd(s.echt.ausgaben2012)}</td></tr>
      </tbody>
    </table>
    {#if s.bremse}<p class="warn">Das liegt über der Schuldenbremse. Eine Klage ist angekündigt.</p>{/if}
    <p class="klein">Echte Zahlen: <Quellen ids={[...reg.haushalt.jahr2011.quellen, ...reg.haushalt.jahr2012.quellen]} /></p>
    {#if z.jahr.bund === 'regierung' && !ohne}<Zukunft ebene="bund" ende />{/if}
    {#if s.gesetze.length}<h3>Abstimmungen</h3>{#each s.gesetze as a, i (i)}<p>{ { haushalt: 'Haushalt 2012', efsf: 'Rettungsschirm', vertrauen: 'Vertrauensfrage', misstrauen: 'Misstrauensvotum' }[a.id] }: <b>{a.ja} Ja{a.id === 'haushalt' || a.id === 'efsf' ? `, ${a.nein} Nein` : `, nötig ${a.nein}`}</b>, {a.angenommen ? 'angenommen' : 'durchgefallen'}{a.id === 'haushalt' ? '. In echt 307 zu 253' : a.id === 'efsf' ? '. In echt 523 zu 85' : ''}</p>{/each}{/if}
  {:else if seite === 'laender'}
    {#each laender as l (l.id)}
      <div class="zwei block">
        <div><h2>{LAND_NAME[l.id]}</h2>
          <p>{l.amt ? `${AMT_NAME[l.amt]}, seit dem ${datum(l.land.seit!).tag}.` : l.land.raus ? `Bis zum ${datum(l.land.raus).tag}, dann hat sich die Koalition von dir getrennt.` : 'Du hattest hier ein Amt und hast es abgegeben.'}{l.land.regierte && l.amt === 'regierung' ? ` Rückhalt am Ende: ${l.rueckhalt}.` : ''}</p>
          <p><b>Haushalt: {l.land.kasse - l.land.kredit ? `${mio(l.land.kasse - l.land.kredit, true)} gegenüber echt` : 'genau wie in echt'}.</b>{l.land.kredit > 0 ? ` Dazu ${mio(l.land.kredit)} Kredit aufgenommen.` : l.land.kredit < 0 ? ` ${mio(-l.land.kredit)} davon alte Schulden abbezahlt.` : ''}{l.land.kasse > 0 ? ` ${mio(l.land.kasse)} lagen Silvester noch in der Kasse, da greift gern jemand zu.` : ''}</p>
          {#each [...reg.etats[l.id].einnahmen, ...reg.etats[l.id].posten].filter((p) => l.land.etat[p.id]) as p (p.id)}<p class="v"><b>{p.name}</b><em>{standWort(p, l.land.etat[p.id]!)}</em></p>{/each}
          {#if l.volk}<h3 class="ab">Der Bahnhof</h3><Volk v={l.volk.stand} geplant={l.volk.geplant} vorbei={l.volk.vorbei} />{/if}
        </div>
        <div><h3>Was von dir bleibt</h3>
          {#each bleibt(l) as [n, text], i (i)}<p class="v"><b>{lager.text(n!)}</b><span>{lager.text(text!)}</span></p>{:else}<p>{Object.values(l.land.etat).some((v) => v) ? 'Den Haushalt hast du verändert. Alle anderen Entscheidungen waren wie in Wirklichkeit.' : 'Du hast entschieden wie in Wirklichkeit.'}</p>{/each}
        </div>
      </div>
      {#if l.land.regierte}<Zukunft ebene={l.id} ende />{/if}
    {/each}
    {#if s.geld.ziele.length}
      <h2>Was dein Geld ermöglicht hat</h2>
      <div class="zwei">{#each s.geld.ziele as g (g.id)}<p class={['gabe', { schlecht: g.schlecht }]}><b>{g.name}, {euro(g.gegeben, g.einheit)}</b><span>{g.text ? `${g.text}.` : 'Es war ein Anfang.'}</span></p>{/each}</div>
      <p class="klein">Übrig auf den Konten: {s.geld.konten.map((k) => `${k.name} ${euro(k.konto, k.einheit)}`).join(', ')}.</p>
    {/if}
  {:else if seite === 'beschluesse'}
    <div class="zwei">
      <div>{@render liste('Beschlossen', s.beschlossen, ohne ? 'Nichts, denn es gibt keinen Haushalt 2012.' : 'Nichts. Der Haushalt 2012 ist der echte.')}
        {#if geld(s.offen).length}<div class="ab">{@render liste(ohne ? 'Wartet auf einen Haushalt' : 'Kommt erst nach 2012', s.offen, '')}</div>{/if}</div>
      <div>{@render liste('Geplatzt oder gestrichen', s.geplatzt, 'Nichts.')}
        <h3 class="ab">Zusagen</h3>{#each s.zusagen as x (x.pfad)}<p>{name(x.an)}: {lager.text(x.text)}, <b>{x.stand}</b></p>{:else}<p>Du hast niemandem etwas versprochen.</p>{/each}
        {#if s.klagen.length}<h3 class="ab">Vor Gericht</h3>{#each s.klagen as k, i (i)}<p>{reg.subventionen.find((x) => x.id === k.posten)?.name}: {k.stand === 'erfolg' ? 'Die Klage hatte Erfolg' : k.stand === 'gescheitert' ? 'Die Klage ist gescheitert' : 'läuft noch'}</p>{/each}{/if}
        {#if wuensche.length}<h3 class="ab">Erfüllte Wünsche</h3>{#each wuensche as p (p.id)}<p>{name(p.id)}: {p.wuensche.map(lager.text).join(', ')}</p>{/each}{/if}
      </div>
    </div>
  {:else}
    <div class="zwei">
      <div class="lv"><h3>Gegenüber der Wirklichkeit</h3><p class="klein">Hier zählt auch, was liegen blieb.</p>
        {#each LEVEL as k (k)}{const d = $derived(z.level[k] - LEVEL_START[k])}{#if d}<span class={{ gut: d > 0 }}><i>{d > 0 ? '▲' : '▼'}</i> {LEVEL_NAME[k]} {(Math.abs(d) / 10).toFixed(1).replace('.', ',')}</span>{/if}{/each}
        {#if LEVEL.every((k) => z.level[k] === LEVEL_START[k])}<p>Kein Unterschied. Du hast entschieden wie in echt.</p>{/if}
        <h3 class="ab">Wer sich freut, wer sich ärgert</h3>
        {#each [...s.gruppen].sort((a, b) => a.wert - b.wert) as g (g.id)}<p>{g.name}: <b class={g.wert > 0 ? 'gut' : 'schlecht'}>{g.wert > 0 ? '+' : '−'}{Math.abs(g.wert)}</b></p>{:else}<p>Niemand ist dir noch böse, niemand dankbar.</p>{/each}
      </div>
      <div><h3>Wenn jetzt Bundestagswahl wäre</h3>
        {#each PARTEIEN.filter((p) => p !== 'andere' && s.umfrage[p] >= 10) as p (p)}<div class={['z', { mein: p === lager.einstellungen.partei }]}><span>{lager.partei(p)}</span><i><u style:width="{s.umfrage[p] / 4.5}%" style:background={PARTEI_FARBE[p]}></u></i><b>{Math.round(s.umfrage[p] / 10)} %</b><small>{p === 'braun' ? '' : `echt ${umf[p as 'rot']} %`}</small></div>{/each}
        <p class="klein">Echte Umfrage: <Quellen ids={[reg.sonntagsfrage.quelle]} /></p>
        {#if s.laender.length}<h3 class="ab">Großer Ärger in</h3><p>{s.laender.map((l) => reg.laender.find((x) => x.id === l)?.name).join(', ')}</p>{/if}
      </div>
    </div>
  {/if}
  <p class="klein schluss"><Quelltext text="Hier endet 2011. Folgen für Geld und Stimmung sind Spielannahmen, gerechnet aus echten Beträgen." /></p>
  <div class="knoepfe"><button class="knopf" onclick={start}>Noch einmal, anders</button><button class="knopf hell" onclick={() => (lager.blatt = 'haushalt')}>Haushalt aufschlagen</button><button class="knopf hell" onclick={() => (lager.testzettel = true)}>Sag uns, was nervt</button></div>
</section>

<style>
  .ende { position: fixed; left: 50%; top: calc(var(--oben) + 0.2rem); translate: -50%; width: 66rem; max-width: 95vw; max-height: calc(100vh - var(--oben) - 1.6rem); padding: 1.6rem 2.2rem; z-index: 20; }
  h1 { font-size: 2.6rem; line-height: 1.05; margin: 0.2rem 0 0.5rem; }
  h3 { font-size: 1.15rem; margin: 0.3rem 0 0.2rem; }
  .ab { margin-top: 1rem; }
  h2 { font-size: 1.5rem; line-height: 1.15; margin-bottom: 0.3rem; }
  .block { margin-bottom: 1.4rem; border-bottom: 2px solid var(--holz); padding-bottom: 1rem; }
  .gabe { border-left: 5px solid var(--gruen); padding: 0.1rem 0 0.1rem 0.7rem; }
  .gabe.schlecht { border-color: var(--rot); color: inherit; }
  .gabe b, .gabe span { display: block; }
  .lage { font-size: 1.25rem; line-height: 1.35; margin-bottom: 0.9rem; }
  p { line-height: 1.38; }
  .umschalter { display: flex; gap: 0.3rem; margin-bottom: 0.9rem; }
  .umschalter button { padding: 0.4rem 1rem; font-weight: 600; background: var(--holz); border-radius: 2px; }
  .umschalter .an { background: var(--tinte); color: #fff; }
  .zwei { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem 2.2rem; }
  table { border-collapse: collapse; margin: 0.9rem 0 0.4rem; width: 100%; }
  th, td { text-align: right; padding: 0.3rem 0 0.3rem 1.6rem; border-bottom: 2px solid var(--holz); }
  th:first-child, td:first-child { text-align: left; padding-left: 0; }
  td:nth-child(2) { font-weight: 700; }
  .v { display: grid; grid-template-columns: 1fr auto; border-bottom: 2px solid var(--holz); padding: 0.25rem 0; }
  .v span { grid-row: 2; color: var(--leise); }
  .v em { grid-row: 1 / 3; grid-column: 2; font-style: normal; font-weight: 600; align-self: center; }
  .z { display: grid; grid-template-columns: 9.6rem 1fr 2.8rem 4.4rem; gap: 0.5rem; align-items: center; padding: 0.12rem 0; }
  .z i { height: 0.9rem; background: var(--holz); }
  .z u { display: block; height: 100%; }
  .z b { text-align: right; }
  .mein { background: #f7e36a; box-shadow: 0 0 0 0.2rem #f7e36a; }
  .lv span { display: inline-block; margin-right: 1.1rem; font-weight: 600; color: #b02d17; }
  .lv .gut, .gut { color: #1f6b3e; }
  .schlecht { color: #b02d17; }
  .lv i { font-style: normal; font-size: 0.8rem; }
  .warn { background: #fbe3dc; border-left: 5px solid var(--rot); padding: 0.4rem 0.7rem; font-weight: 600; }
  .schluss { margin-top: 1rem; }
  .knoepfe { display: flex; gap: 0.7rem; margin-top: 0.7rem; }
</style>
