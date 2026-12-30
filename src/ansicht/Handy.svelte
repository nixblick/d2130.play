<script lang="ts">
  import { tick } from 'svelte';
  import { lager } from './lager.svelte';
  import { datum, PARTEI_FARBE } from './namen';
  import { gemischt, alsNachricht, erledigtFrage, HANDY_AKKU, GEBIETE, gespraech, gesperrtAlsNachricht, handyRest, HANDY_STUECK, istStill, LEVEL_START, nachholbar, pfeile, sichtbar, tagesBeitraege, verschiebung } from '../regeln/spiel';
  import { ECHT_BW, ECHT_ST, PARTEIEN, verschiebe } from '../regeln/wahl';
  import { handypost } from './handypost';
  import { probe } from './vorschau';
  import { anrufeHeute, gesperrtAlsNachrichtJahr, umfrageHeute } from '../regeln/jahr';
  import { aktiv, stationTag } from '../regeln/jahr-geld';
  import { hebelText, STATION } from './hebel';
  import type { Nachricht } from '../regeln/typen';
  import type { Blick } from '../tisch/tisch';
  import { nurDu } from './nurDu';
  import Wirkung from './Wirkung.svelte';
  import { brummt } from './ton';
  const inhalte = $derived(lager.inhalte);
  let { uhr }: { uhr: string } = $props();
  type App = 'geld' | 'nachrichten' | 'springen' | 'kalender' | 'schlagzeilen' | 'kurzvideos' | 'umfragen' | 'notizen' | 'klima';
  const APPS: [App, string, string, string][] = [
    ['nachrichten', 'Nachrichten', '#2f7d4f', 'M4 5h20v14H12l-5 5v-5H4z'],
    ['geld', 'Geld', '#7a5a35', 'M4 8h20v14H4zM4 12h20M17 17h4'],
    ['springen', 'Springen', '#b0402c', 'M14 25s8-8 8-14a8 8 0 1 0-16 0c0 6 8 14 8 14zM14 8v6M11 11h6'],
    ['kalender', 'Kalender', '#b36f0c', 'M4 7h20v17H4zM4 12h20M9 4v5M19 4v5'],
    ['schlagzeilen', 'Schlagzeilen', '#5a6470', 'M4 5h20v18H4zM8 10h12M8 14h12M8 18h7'],
    ['kurzvideos', 'Kurzvideos', '#7a4a86', 'M5 4h18v20H5zM11 9l7 5-7 5z'],
    ['umfragen', 'Umfragen', '#2b6ea6', 'M5 24V13M11 24V6M17 24V16M23 24V10'],
    ['notizen', 'Notizen', '#8a6d3b', 'M6 4h16v20H6zM10 9h8M10 13h8M10 17h5'],
    ['klima', 'Klima', '#1f6f7a', 'M11 16V6a3 3 0 0 1 6 0v10a5 5 0 1 1-6 0zM14 10v9'],
  ];
  const z = $derived(lager.z!);
  // Solange der Abend noch nachklingt, steht im Handy derselbe Tag wie oben
  const d = $derived(datum(lager.neueKarte ? lager.zeit.tag : z.tag));
  const still = $derived(istStill(z.tag));
  let app = $state<App | null>(null);
  let wackelt = $state(false);

  /** Am allerersten Tag gibt es nur Nachrichten, der Rest kommt mit den Apps */
  const erlaubt = (n: Nachricht) => n.app === 'nachrichten' || lager.zeigt('handy');
  const post = $derived(handypost(z, inhalte, lager.baustein('adenauerbus')));
  const da = $derived(post.filter((n) => lager.da.includes(n.id) && erlaubt(n)).sort((a, b) => lager.da.indexOf(b.id) - lager.da.indexOf(a.id)));
  const offen = $derived(post.filter((n) => !lager.da.includes(n.id) && erlaubt(n) && (lager.zeigt('handy') || z.phase !== 'planen')));
  /** Auf dem Startbildschirm steht nur, was noch niemand angetippt hat */
  const ungelesen = $derived(da.filter((n) => !lager.gelesen.includes(n.id)));
  const neu = (a: App) => ungelesen.filter((n) => n.app === a).length + (a === 'nachrichten' ? anrufe.length : 0);
  /** Spieljahr: Wen dein Beschluss trifft, der ruft am nächsten Morgen an */
  const anrufe = $derived(lager.jahr ? anrufeHeute(lager.jahr, inhalte) : []);
  const REDE = { erklaeren: ['Erklären, warum', 'Einverstanden ist man nicht. Aber man hat dir zugehört.'], nachbessern: ['Nachbessern', 'Der Schnitt ist jetzt kleiner. Die Ersparnis auch.'], auflegen: ['Auflegen', 'Aufgelegt. Das spricht sich herum.'] } as const;
  function sprich(x: (typeof anrufe)[number], wahl: keyof typeof REDE) {
    if (lager.tue({ a: 'anruf', posten: x.posten, wahl })) lager.gesprochen[x.posten] = [x.wer, REDE[wahl][1]];
  }
  /** Was im Haushalt als Nächstes ansteht */
  const naechste = $derived(lager.jahr ? lager.reg.haushalt.stationen.filter((s) => s.id !== 'start' && s.id !== 'abschluss' && stationTag(lager.reg, z.tempo, s) >= z.tag).slice(0, 5) : []);

  // Meldungen trudeln nacheinander ein. Es verfällt keine, wer langsam liest, verpasst nichts.
  $effect(() => {
    const naechste = offen[0];
    if (!naechste) return;
    const t = setTimeout(() => {
      lager.da = [...lager.da, naechste.id];
      const leise = lager.ruhe || still || (lager.einstellungen.wenigerMeldungen && !naechste.antworten);
      if (leise) return;
      brummt();
      wackelt = true;
      setTimeout(() => (wackelt = false), 500);
    }, still ? 2500 : lager.einstellungen.wenigerMeldungen ? 25_000 : 11_000);
    return () => clearTimeout(t);
  });
  let inhalt = $state<HTMLDivElement>();
  /** Gelesen ist nur, was auch zu sehen war. Was weiter unten steht, bleibt neu, bis man hinscrollt. */
  function sichte() {
    const r = inhalt?.getBoundingClientRect();
    if (!r) return;
    const frisch = ungelesen.filter((n) => {
      const e = n.app === app && document.getElementById(`m-${n.id}`)?.getBoundingClientRect();
      return e && e.top < r.bottom - 20 && e.bottom > r.top + 20;
    });
    if (frisch.length) lager.merkeGelesen(frisch.map((n) => n.id));
  }

  /** Gelesen und nichts mehr zu tun: Antippen oder „Zurück“ räumt die Nachricht weg. Was eine Antwort braucht, bleibt stehen. */
  const fertig = (n: Nachricht) => !n.antworten || z.handyFertig[n.id] !== undefined;
  const liste = $derived(da.filter((n) => n.app === app && !lager.weg.includes(n.id)));
  const alt = $derived(da.filter((n) => n.app === app && lager.weg.includes(n.id)));
  // Auch wenn etwas weggeräumt wird und anderes nachrückt oder das Handy wieder angeht
  $effect(() => {
    if (inhalt && app && liste.length && ungelesen.length) void tick().then(sichte);
  });
  async function oeffne(n: Nachricht) {
    app = n.app;
    await tick();
    document.getElementById(`m-${n.id}`)?.scrollIntoView({ block: 'nearest' });
  }
  function zurueck() {
    const l = liste.filter((n) => fertig(n) && lager.gelesen.includes(n.id));
    if (l.length) lager.raeumeWeg(l.map((n) => n.id));
    app = null;
  }
  /** Gibt es in der App nichts mehr zu entscheiden, ist jeder Klick daneben „Zurück“. So muss niemand den kleinen Knopf treffen. */
  function daneben(schirm: HTMLElement) {
    const klick = (e: MouseEvent) => {
      if (!app || (e.target as Element).closest('button, input, label, a, summary') || inhalt?.querySelector('.wahl button:not(:disabled), .faden, .ziel:not(.nebenbei)')) return;
      zurueck();
    };
    schirm.addEventListener('click', klick);
    return () => schirm.removeEventListener('click', klick);
  }
  const antworte = (n: Nachricht, i: number) => lager.tue({ a: 'handy', id: n.id, wahl: i, ...(erledigtFrage(z, inhalte, n, i) && { fertig: true as const }) });
  /** Liegt die Frage zu dieser Nachricht links, sagt jeder Knopf vorher, was aus ihr wird */
  const danach = (n: Nachricht, i: number) => (erledigtFrage(z, inhalte, n, i) ? `Erledigt die Frage links. Akku −${HANDY_AKKU}` : n.antworten![i]!.hin && lager.wartet(n.frage!) ? 'Dafür musst du hin: Die Frage liegt links' : '');
  const rest = $derived(handyRest(z));
  const liegt = $derived(nachholbar(z, inhalte));
  const beitraege = $derived(tagesBeitraege(z, inhalte));
  const postbar = $derived(beitraege.length > 0 && z.phase === 'abend' && !z.gepostet && rest >= HANDY_STUECK);
  const gepostet = $derived(inhalte.beitraege.find((b) => b.id === z.gepostet));
  let faden = $state<string | null>(null);
  const ZIELE: [Blick, string][] = [['tisch', 'Ganz Deutschland'], ['bund', 'Bund, Berlin'], ['bw', 'Baden-Württemberg'], ['st', 'Sachsen-Anhalt']];
  const umfragen = $derived([
    { g: 'bw' as const, w: z.wahlBw?.werte ?? verschiebe(ECHT_BW, z.bw), fertig: !!z.wahlBw },
    { g: 'st' as const, w: z.wahlSt?.werte ?? verschiebe(ECHT_ST, z.st), fertig: !!z.wahlSt },
  ]);
  const TERMINE = [['2011-03-11', '11. März', 'Freitag. Noch nichts eingetragen.'], ['2011-03-20', '20. März', 'Landtagswahl in Sachsen-Anhalt'], ['2011-03-27', '27. März', 'Landtagswahl in Baden-Württemberg']] as const;
  /** Zehnteltonnen je Kopf. Spielannahme: 10 Punkte Klima entsprechen einer halben Tonne. */
  const tonnen = $derived(100 - Math.round((lager.level('klima') - LEVEL_START.klima) / 20));
  const komma = (n: number) => (n / 10).toFixed(1).replace('.', ',');
</script>

{#snippet meldung(n: Nachricht, kurz: boolean)}
  <b>{lager.text(n.von)}</b><span class={{ kurz }}>{lager.text(n.text)}</span>{#if n.id.startsWith('bus-') && !kurz}<em>Spielannahme: Den Bus gibt es erst seit 2025.</em>{/if}
{/snippet}

<aside class={['handy', { wackelt: wackelt && !lager.einstellungen.wenigerBewegung }]} aria-label="Handy">
  <div class="schirm" {@attach daneben}>
    {#if z.phase === 'abend' && lager.handyAus}<div class="dunkel">{still ? 'Aus.' : 'Aus. Die Welt dreht sich weiter, man hat es überprüft.'}</div>{:else}
    <div class="stand"><span>{uhr}</span><span>Akku {lager.akku} %</span></div>
    {#if !app}
      <div class="uhr">{uhr}</div>
      <div class="dat">{d.wochentag}, {d.tag}</div>
      <div class="neue" aria-live="polite">
        {#each anrufe.slice(0, 1) as x (x.posten)}<button class="n" onclick={() => (app = 'nachrichten')}><b>Verpasster Anruf</b><span>{x.wer}</span></button>{/each}
        {#each ungelesen.slice(0, 2) as n (n.id)}
          <button class="n" onclick={() => oeffne(n)}>{@render meldung(n, true)}</button>
        {/each}
      </div>
      <div class="unten">
        {#if lager.zeigt('handy')}<button class="thermo" onclick={() => (app = 'klima')}><span>Erderwärmung</span><b>+0,9 °C</b><i><u style:left="30%"></u></i></button>{/if}
        <div class="apps">
          {#each APPS.filter(([id]) => (id === 'geld' ? !!lager.jahr && !still && !lager.einfach : id === 'nachrichten' || lager.zeigt('handy'))) as [id, name, farbe, pfad] (id)}
            {const k = $derived(neu(id))}
            <button onclick={() => (id === 'geld' ? lager.oeffneGeld('privat') : (app = id))} aria-label={k ? `${name}, ${k} neu` : name}>
              <i style:background={farbe}><svg viewBox="0 0 28 28" aria-hidden="true"><path d={pfad} /></svg>{#if k}<u>{k}</u>{/if}</i>{name}
            </button>
          {/each}
        </div>
      </div>
    {:else}
      <div class="kopf"><button onclick={zurueck}>Zurück</button><h2>{APPS.find((x) => x[0] === app)![1]}</h2></div>
      <div class="inhalt" bind:this={inhalt} onscroll={sichte}>
        {#if app === 'nachrichten' || app === 'schlagzeilen' || app === 'kurzvideos'}
          {#if app === 'nachrichten' && !lager.einfach}
            <p class="hinweis">Antworten kostet keine Arbeitszeit. Gelesenes verschwindet beim Antippen.</p>
            <label class="ruhe"><input type="checkbox" bind:checked={lager.ruhe} /> Nicht stören</label>
          {/if}
          {#if app === 'nachrichten'}
            {#each Object.entries(lager.gesprochen) as [id, [wer, wie]] (id)}<div class="n voll"><b>{wer}</b><span>{wie}</span></div>{/each}
            {#each anrufe as x (x.posten)}
              {const v = $derived(aktiv(lager.jahr!.jahr, x.posten))}
              <div class="n voll anruf"><b>{x.wer}</b><span>ruft an wegen: {v ? `${lager.text(v.name)}, ${hebelText(v).toLowerCase()}` : 'deinem Beschluss'}. „Haben Sie das zu Ende gedacht?“</span>
                <div class="wahl">{#each Object.entries(REDE) as [w, [t]] (w)}{#if w !== 'nachbessern' || probe(lager.jahr!, { a: 'anruf', posten: x.posten, wahl: 'nachbessern' })}<button onclick={() => sprich(x, w as 'erklaeren')}>{t}{#if w === 'erklaeren'}<small>Akku −3</small>{/if}</button>{/if}{/each}</div>
              </div>
            {/each}
          {/if}
          {#if app === 'kurzvideos'}
            <div class="n voll post"><b>Selbst etwas posten</b>
              {#if gepostet}<p class="ich">{gepostet.t}</p><p>{gepostet.r}</p>
              {:else if postbar}
                {#if !z.amHandy}<p>Damit ist der Bonus fürs Ausschalten weg: Akku +10, Familie und Freunde +6.</p>{/if}
                <div class="wahl">{#each beitraege as b (b.id)}<button onclick={() => lager.tue({ a: 'post', id: b.id })}>{b.t}<small>Beliebtheit steigt{b.nah < 0 ? ', Familie und Freunde sinkt' : ''}</small></button>{/each}</div>
              {:else}<span>{still ? 'Heute nicht.' : z.phase === 'abend' ? 'Heute nicht mehr.' : 'Abends, wenn die Termine durch sind.'}</span>{/if}
            </div>
          {/if}
          {#each liste as n (n.id)}
            {const w = $derived(z.handyFertig[n.id])}
            {#if fertig(n)}
              <button id="m-{n.id}" class={['n voll', { film: app === 'kurzvideos' }]} onclick={() => lager.raeumeWeg([n.id])}>
                {@render meldung(n, false)}
                {#if n.id.startsWith('geld-')}<em>Verteilen: App „Geld“</em>{/if}
                {#if n.antworten && w !== undefined}<span class="ich">{lager.text(n.antworten[w]!.t)}</span><span>{lager.text(n.antworten[w]!.r)}</span>{/if}
              </button>
            {:else}
              <div id="m-{n.id}" class="n voll">
                {@render meldung(n, false)}
                <div class="wahl">{#each n.antworten! as a, i (a.t)}<button onclick={() => antworte(n, i)}>{lager.text(a.t)}{#if danach(n, i)}<small>{danach(n, i)}</small>{/if}</button>{/each}</div>
              </div>
            {/if}
          {:else}{#if app !== 'nachrichten' || !(anrufe.length + Object.keys(lager.gesprochen).length)}<p class="hinweis">{alt.length ? 'Alles gelesen.' : 'Noch nichts da. Das bleibt nicht so.'}</p>{/if}{/each}
          {#if app === 'nachrichten' && liegt.length}
            <h3 class="liegt">Liegen geblieben, noch {rest} Min am Handy</h3>
            {#if rest >= HANDY_STUECK}
              {#if !z.amHandy}<p class="hinweis"><b>Ab der ersten Antwort ist der Bonus fürs Ausschalten weg:</b> Akku +10, Familie und Freunde +6.</p>{/if}
              <p class="hinweis">Je Antwort 30 Min Feierabend. Wirkt ein Drittel so stark wie ein Besuch, dafür ist die Frage erledigt und liegt morgen nicht mehr da.</p>
              {#each liegt as t (t.id)}
                <div class="n voll">
                  <button class="faden" aria-expanded={faden === t.id} onclick={() => (faden = faden === t.id ? null : t.id)}><b>{lager.text(t.titel)}</b><span>{lager.text(t.figur)}{t.frist ? ', mit Frist' : ''}</span></button>
                  {#if faden === t.id}
                    {#if t.worum}<p class="worum">{lager.text(t.worum)}</p>{/if}
                    <p>{lager.text(gespraech(z, inhalte, t.id).satz)}</p>
                    <div class="wahl">{#each gemischt(t.id, sichtbar(z, t)) as a (a.id)}
                      {const zu = $derived(lager.jahr ? gesperrtAlsNachrichtJahr(z, a, inhalte) : gesperrtAlsNachricht(z, a))}{const w = $derived(alsNachricht(z, a.w, t.farbe, t.id))}
                      <button disabled={!!zu} onclick={() => lager.tue({ a: 'nachholen', id: t.id, wahl: a.id, fertig: true })}>{lager.text(a.t)}{#if zu}<small>{lager.text(zu)}</small>{:else}<Wirkung {...lager.baustein('danach') ? nurDu(verschiebung(z, w)) : { ...pfeile(w), mehr: verschiebung(z, w) }} />{/if}</button>
                    {/each}</div>
                  {/if}
                </div>
              {/each}
            {/if}
          {/if}
          {#if alt.length}<details class="alt"><summary>Gelesen, {alt.length}</summary>{#each alt as n (n.id)}<div class="n voll">{@render meldung(n, false)}</div>{/each}</details>{/if}
        {:else if app === 'springen'}
          <p class="hinweis">Springen kostet nichts. Links liegen dann die Fragen von dort, rechts oben stehen die Werte. Ein Klick auf die Hauptstadt in der Karte geht auch.</p>
          {#each ZIELE as [b, name] (b)}<button class={['n ziel', { an: lager.blick === b }]} onclick={() => lager.springe(b)}><b>{name}</b>{#if b !== 'tisch'}<span>es regiert: {lager.partei(lager.fuehrt(b))}</span>{/if}</button>{/each}
        {:else if app === 'kalender'}
          {#each z.plan as id, i (id)}{const t = $derived(inhalte.themen.find((x) => x.id === id)!)}<div class="n voll"><b>Heute, {['Vormittag', 'Mittag', 'Nachmittag'][i]}</b><span>{lager.text(t.titel)}, {t.ort}</span></div>{/each}
          {#each naechste as s (s.id)}<div class="n voll"><b>{datum(s.tag).tag}</b><span>{STATION[s.id]![0]}</span></div>{/each}
          {#each TERMINE.filter((t) => t[0] >= z.tag && !(lager.jahr && t[0] === '2011-03-11')) as t (t[0])}<div class="n voll"><b>{t[1]}</b><span>{t[2]}</span></div>{/each}
        {:else if app === 'umfragen'}
          {#if lager.jahr}
            {const u = $derived(umfrageHeute(lager.jahr, inhalte))}
            <div class="n voll"><b>Bundestag</b><span>wenn jetzt Wahl wäre, mit deinem Einfluss</span>
              {#each PARTEIEN.filter((p) => u[p] > 0 && p !== 'andere') as p (p)}<div class={['balken', { mein: p === lager.einstellungen.partei }]}><span>{lager.partei(p)}</span><i><u style:width="{u[p] / 4.5}%" style:background={PARTEI_FARBE[p]}></u></i><b>{Math.round(u[p] / 10)}</b></div>{/each}</div>
          {/if}
          {#each umfragen as u (u.g)}
            <div class="n voll"><b>{GEBIETE[u.g]}</b><span>{u.fertig ? 'Ergebnis der Wahl' : 'Umfrage, auf ganze Prozent gerundet'}</span>
              {#each PARTEIEN.filter((p) => u.w[p] > 0 && p !== 'andere') as p (p)}
                <div class={['balken', { mein: p === lager.einstellungen.partei }]}><span>{lager.partei(p)}</span><i><u style:width="{u.w[p] / 4.5}%" style:background={PARTEI_FARBE[p]}></u></i><b>{Math.round(u.w[p] / 10)}</b></div>
              {/each}</div>
          {/each}
        {:else if app === 'notizen'}
          {#each [...z.folgen].reverse() as f (f.thema + f.tag)}<div class="n voll"><b>{datum(f.tag).kurz} {lager.text(f.titel)}</b><span>{lager.text(f.rueckblick)}</span></div>
          {:else}<p class="hinweis">Hier steht, was du getan hast. Bis jetzt: nichts.</p>{/each}
        {:else}
          <div class="n voll"><b>Welt-Thermometer</b><span class="gross">+0,9 °C</span><span>gegenüber 1850 bis 1900. {lager.jahr ? 'Ein Jahr ändert' : 'Vier Wochen ändern'} daran nichts.</span></div>
          <div class="n voll"><b>CO₂ je Kopf in Deutschland</b><span class="gross">{komma(tonnen)} t</span><span>In echt 10,0 Tonnen, weltweit 4,9.</span></div>
          <div class="n voll"><b>Nachahmer</b><span class="gross">{z.nachahmer}</span><span>Was bei dir klappt, machen andere Länder nach. Erst das bewegt das Thermometer.</span></div>
          <button class="n ziel nebenbei" onclick={() => (lager.akte = 'klima-app')}><b>Woher kommen die Zahlen?</b></button>
        {/if}
      </div>
    {/if}{/if}
  </div>
</aside>

<style>
  .handy { position: fixed; right: 1.4rem; bottom: 1rem; width: 21rem; height: min(39rem, calc(100vh - 17.4rem)); background: #0c1116; border-radius: 2.7rem; padding: 0.75rem; box-shadow: 0 1.1rem 2.5rem #0009; transform: rotate(1.2deg); z-index: 7; }
  .wackelt { animation: brumm 0.12s linear 4; }
  @keyframes brumm { 25% { transform: rotate(1.8deg) translateX(3px); } 75% { transform: rotate(0.6deg) translateX(-3px); } }
  .schirm { height: 100%; border-radius: 2rem; background: linear-gradient(170deg, #24505a, #16303f 60%, #0f2230); color: #fff; padding: 0.8rem 0.95rem; overflow: hidden; display: flex; flex-direction: column; }
  .stand { display: flex; justify-content: space-between; font-weight: 600; font-size: 0.93rem; padding: 0 0.4rem; }
  .uhr { text-align: center; font-size: 3.5rem; font-weight: 600; line-height: 1; margin-top: 0.4rem; }
  .dat { text-align: center; margin-bottom: 0.6rem; }
  .neue { flex: 1; min-height: 0; overflow: hidden auto; scrollbar-width: thin; scrollbar-color: #fff5 #0000; }
  .n { display: block; width: 100%; background: #fffffff2; color: var(--tinte); border-radius: 0.75rem; padding: 0.5rem 0.7rem; margin-bottom: 0.45rem; font-size: 0.95rem; line-height: 1.25; }
  .n b, .n > span { display: block; }
  .n b { font-weight: 600; }
  .n em { display: block; font-style: normal; font-size: 0.82rem; color: var(--leise); margin-top: 0.2rem; }
  .anruf { border-left: 0.4rem solid #d08a1d; }
  .n .kurz { display: -webkit-box; line-clamp: 3; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
  .thermo { display: grid; grid-template-columns: 1fr auto; width: 100%; background: #0007; border-radius: 0.75rem; padding: 0.4rem 0.7rem 0.6rem; font-size: 0.93rem; margin-bottom: 0.7rem; }
  .thermo i { grid-column: 1/3; height: 0.5rem; border-radius: 4px; margin-top: 0.3rem; position: relative; background: linear-gradient(90deg, #4f9fc4, #e8c55a 45%, #d8541c 75%, #7d1010); }
  .thermo u { position: absolute; top: -4px; width: 4px; bottom: -4px; background: #fff; border-radius: 2px; }
  .apps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.55rem 0.2rem; font-size: 0.8rem; }
  .apps button { text-align: center; }
  .apps i { display: block; width: 3rem; height: 3rem; border-radius: 0.8rem; margin: 0 auto 0.15rem; position: relative; }
  .apps svg { width: 100%; height: 100%; padding: 0.65rem; stroke: #fff; fill: none; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
  .apps u { position: absolute; right: -0.35rem; top: -0.35rem; background: #d8341c; border-radius: 0.7rem; min-width: 1.25rem; height: 1.25rem; font-size: 0.82rem; font-weight: 700; font-style: normal; text-decoration: none; display: grid; place-items: center; }
  .kopf { display: flex; align-items: center; gap: 0.8rem; margin: 0.6rem 0; }
  .kopf button { background: #fff2; padding: 0.35rem 0.8rem; border-radius: 1rem; font-weight: 600; }
  .kopf h2 { font-size: 1.2rem; }
  .inhalt { flex: 1; overflow-y: auto; min-height: 0; margin-right: -0.4rem; padding-right: 0.4rem; scrollbar-width: thin; scrollbar-color: #fff5 #0000; }
  .hinweis { font-size: 0.9rem; margin-bottom: 0.5rem; }
  .ruhe { display: flex; gap: 0.4rem; font-size: 0.9rem; margin-bottom: 0.6rem; }
  .film { background: #2a1b33; color: #fff; padding-top: 4.5rem; }
  .wahl { display: grid; gap: 0.3rem; margin-top: 0.45rem; }
  .wahl button { border: 2px solid var(--gruen); border-radius: 1rem; padding: 0.3rem 0.8rem; font-weight: 600; }
  .wahl button:hover { background: #dff0e4; }
  .ich { background: #cfe9d7; border-radius: 0.7rem 0.7rem 0 0.7rem; padding: 0.25rem 0.6rem; margin: 0.4rem 0 0.4rem 2rem; }
  .alt { margin-top: 0.5rem; }
  .alt summary { cursor: pointer; font-size: 0.9rem; margin-bottom: 0.45rem; }
  .worum { background: #e6eef6; border-radius: 0.4rem; padding: 0.3rem 0.5rem; margin: 0.3rem 0; }
  .liegt { font-size: 1rem; margin: 0.3rem 0 0.4rem; }
  .wahl small { display: block; font-weight: 500; }
  .wahl button:disabled { border-style: dashed; border-color: #aaa292; color: #6a6558; }
  .post { background: #f3e9f6; color: var(--tinte); }
  .post button { border-color: var(--privat); }
  .dunkel { flex: 1; display: grid; place-items: center; text-align: center; color: #8fa0aa; background: #05080a; margin: -0.8rem -0.95rem; padding: 2rem; }
  .ziel:hover { background: #fff; }
  .an { outline: 3px solid #e8c55a; outline-offset: -3px; }
  .balken { display: grid; grid-template-columns: 8.4rem 1fr 1.5rem; gap: 0.4rem; align-items: center; font-size: 0.85rem; margin-top: 0.15rem; }
  .mein { font-weight: 700; background: #f7e36a; box-shadow: 0 0 0 0.2rem #f7e36a; }
  .balken i { height: 0.6rem; }
  .balken u { display: block; height: 100%; }
  .balken b { text-align: right; }
  .gross { font-size: 1.7rem; font-weight: 700; }
</style>
