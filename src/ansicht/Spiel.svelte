<script lang="ts">
  import { lager } from './lager.svelte';
  import { AMT_NAME, datum, FARBE_NAME, JAHR_ROLLE_NAME, LAND_NAME, LEVEL_NAME, mio, mrd, PARTEI_FARBE, ROLLE_NAME } from './namen';
  import { blatt } from '../regeln/jahr-geld';
  import { hatMehrheit } from '../regeln/jahr-kern';
  import { KRACH } from '../regeln/jahr-daten';
  import type { JahrRolle, Platz } from '../regeln/jahr-typen';
  import { LEVEL, rolleIn, RUECKHALT_KNAPP, STAERKE, tonName } from '../regeln/spiel';
  import type { LevelId, Rolle } from '../regeln/typen';
  import Filter from './Filter.svelte';
  import Zettel from './Zettel.svelte';
  import Plan from './Plan.svelte';
  import Tag from './Tag.svelte';
  import Dialog from './Dialog.svelte';
  import Sendung from './Sendung.svelte';
  import Morgen from './Morgen.svelte';
  import Anruf from './Anruf.svelte';
  import Abend from './Abend.svelte';
  import Ende from './Ende.svelte';
  import Handy from './Handy.svelte';
  import Akte from './Akte.svelte';
  import Menue from './Menue.svelte';
  import Mehrheit from './Mehrheit.svelte';
  import EndeEinfach from './EndeEinfach.svelte';
  import KasseEinfach from './KasseEinfach.svelte';
  import Rundgang from './Rundgang.svelte';
  import Testzettel from './Testzettel.svelte';
  import Halt from './Halt.svelte';
  import Laden from './Laden.svelte';
  import Haushalt from './Haushalt.svelte';
  import Runde from './Runde.svelte';
  import Schlussbild from './Schlussbild.svelte';
  import Szene from './Szene.svelte';
  import Wochen from './Wochen.svelte';
  const inhalte = $derived(lager.inhalte);
  const z = $derived(lager.z!);
  const neu = $derived(lager.neueKarte);
  const d = $derived(datum(neu ? lager.zeit.tag : z.tag));
  const uhr = $derived.by(() => {
    if (neu) return lager.zeit.text;
    if (z.phase === 'ende') return '18:00';
    // Arbeit von 8 bis 17 Uhr, danach Feierabend
    const m = z.phase === 'planen' || z.phase === 'termin' ? 480 + 540 - z.rest : 1020 + (z.phase === 'abend' ? Math.max(0, 240 - z.abend) : 0);
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  });
  const ton = $derived(lager.ton);
  let rolleOffen = $state(false);
  const th = $derived(z.phase === 'termin' ? inhalte.themen.find((t) => t.id === z.plan[z.stelle]) : undefined);
  const wo = $derived(th?.ort ?? lager.ort);
  function rolle(r: Rolle) {
    if (r !== z.rolle) lager.tue({ a: 'rolle', rolle: r });
    rolleOffen = false;
  }
  /** Ganzes Jahr: Kasse und Partner stehen oben und führen auf ihr Blatt */
  const jahr = $derived(lager.jahr);
  const kasse = $derived(jahr ? blatt(jahr, lager.reg) : null);
  const PLATZ: [Platz, string, string][] = [['regierung', 'Regierungsteam', 'verhandeln und beschließen'], ['opposition', 'Opposition im Bund', 'Anträge und Druck'], ['keins', 'Kein Amt in Berlin', 'frei und ohne Akten']];
  const bald = $derived(!!jahr?.jahr.platzSeit && Date.parse(jahr.tag) - Date.parse(jahr.jahr.platzSeit) <= 30 * 864e5);
  let rolleFeld = $state<HTMLDivElement>();
  const komma = (v: number) => (v / 10).toFixed(1).replace('.', ',');
  /** Ändert sich ein Level, steht kurz daneben, um wie viel. Die ganze Zahl allein verschweigt kleine Schritte. */
  let blitz = $state<Partial<Record<LevelId, number>>>({});
  let vor: { level: typeof z.level; ladung: number } | null = null, blitzUhr = 0;
  $effect(() => {
    const neu = z.level, ladung = lager.ladung, alt = vor;
    vor = { level: neu, ladung };
    // Nur nach einer eigenen Handlung, nicht nach dem Laden
    if (!alt || ladung !== alt.ladung) {
      clearTimeout(blitzUhr);
      blitz = {};
      return;
    }
    const vorher = alt.level;
    const d = Object.fromEntries(LEVEL.filter((k) => neu[k] !== vorher[k]).map((k) => [k, neu[k] - vorher[k]]));
    if (!Object.keys(d).length) return;
    blitz = d;
    // Läuft bewusst über die nächste Handlung hinweg weiter, sonst bliebe die Zahl stehen
    clearTimeout(blitzUhr);
    blitzUhr = window.setTimeout(() => (blitz = {}), 4000);
  });
  // Liegt etwas Großes davor, muss der Tisch nicht weiterzeichnen.
  /** Bricht die Kopfleiste um, rutscht die Landeskarte darunter mit */
  let kopf = $state(0);
  $effect(() => document.documentElement.style.setProperty('--kopf', `${kopf}px`));
  const amtText = $derived(lager.amt ? AMT_NAME[lager.amt.amt] : null);
  /** Im Termin zählt, wo er stattfindet, sonst, wohin man schaut */
  const imAmt = $derived(th ? th.gebiet === lager.amt?.land : !!lager.amtHier || (!!lager.amt && lager.blick === 'tisch'));
  /** Einfach spielen: Oben steht nur, was gerade zählt. Familie und Koalition melden sich, wenn es eng wird */
  const einfach = $derived(lager.einfach);
  const eng = $derived(!!jahr && (jahr.jahr.weichen.krise2011 !== 'ruhe' || !!jahr.jahr.wahltag || lager.wege.length > 0 || !!lager.runde || (jahr.jahr.bund === 'regierung' && jahr.jahr.regiert.some((p) => lager.stand(p) < KRACH))));
  let genau = $state(false);
  $effect(() => { if (z.phase !== 'ende') genau = false; });
  const konto = $derived(jahr?.jahr.geld.toepfe.privat?.konto ?? 0);
  const landeskasse = $derived(jahr && lager.amt ? jahr.jahr.land[lager.amt.land].kasse : 0);
  const verdeckt = $derived(lager.menue || lager.testzettel || !!lager.akte || !!lager.blatt || (!!lager.szene && !lager.unterwegs) || z.phase === 'ende' || lager.verhandelt || (z.phase === 'planen' && lager.sendungAn));
  $effect(() => {
    lager.tisch?.halt(verdeckt && !lager.unterwegs);
    lager.zeit.pause = verdeckt;
  });
  // Hinter einem Gespräch genügen weniger Bilder
  $effect(() => lager.tisch?.bremse?.(!lager.schaut && (z.phase === 'termin' || z.phase === 'privat')));
  /** Wo die Karte frei liegt. Dort hinein kommt Deutschland so groß wie möglich, im Termin der Ort */
  function platz() {
    if (!lager.tisch?.setzeFrei) return;
    const r = (s: string) => document.querySelector(s)?.getBoundingClientRect(), rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    // Ein einzelnes Land soll auch neben Auswahl und Landeskarte frei liegen. Ganz Deutschland darf unter der Landeskarte liegen, sie geht wieder zu
    const nah = z.phase === 'planen' && lager.blick !== 'tisch';
    const links = Math.max(nah ? (r('.filter')?.right ?? 0) : 0, r('.zettel')?.right ?? 0, r('.abend')?.right ?? 0), gespraech = r('.dialog'), handy = r('.handy')?.left ?? innerWidth;
    const rechts = gespraech && !lager.schaut ? Math.min(handy, gespraech.left) : nah ? Math.min(handy, r('section.land')?.left ?? handy) : handy, unten = Math.min((r('.wochen') ?? r('.plan'))?.top ?? innerHeight, r('.leute')?.top ?? innerHeight, lager.schaut && gespraech ? gespraech.top : innerHeight);
    lager.tisch.setzeFrei({ l: links + 0.8 * rem, o: (r('header')?.bottom ?? 0) + 0.9 * rem, r: rechts - 0.8 * rem, u: unten - 0.7 * rem });
  }
  let fenster = $state([0, 0]);
  $effect(() => {
    void [fenster, kopf, z.phase, lager.schaut, lager.unterwegs, lager.zeit.sprung, lager.tisch, lager.einstellungen.schrift, lager.blick, lager.land];
    if (!neu) return;
    // Erst wenn die Leisten stehen
    const f = requestAnimationFrame(platz);
    return () => cancelAnimationFrame(f);
  });
  const ueberspringe = () => lager.unterwegs && lager.zeit.fertig();
  // Beginnt ein Termin, fährt die Kamera von selbst hin.
  $effect(() => {
    if (th && neu) lager.tisch!.fliege({ ort: th.ort });
    else if (th) lager.tisch?.fliege({ ort: th.ort, oben: lager.schaut });
  });
</script>

<svelte:window onresize={() => (fenster = [innerWidth, innerHeight])} onkeydowncapture={(e) => {
  if (lager.unterwegs && !e.repeat && !['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) {
    // Die Taste überspringt nur den Raffer und wählt nicht gleich eine Antwort
    ueberspringe();
    e.preventDefault();
    e.stopImmediatePropagation();
  } else if (e.key === 'Escape') rolleOffen = false;
}} onpointerdown={(e) => rolleOffen && !rolleFeld?.contains(e.target as Node) && (rolleOffen = false)} />
<header class={{ eng: neu, redet: neu && (z.phase === 'termin' || z.phase === 'privat') && !lager.schaut }} bind:offsetHeight={kopf}>
  {#if neu}<div class="karte uhr"><time>{uhr}</time><span><b>{d.wochentag}</b>{d.tag} 2011</span></div>
  {:else}<div class="karte"><span class="klein">{d.wochentag}, {uhr} Uhr</span><b>{d.tag} 2011</b></div>{/if}
  {#if jahr && kasse}
    {#if !einfach}<button class="karte geld" onclick={() => lager.oeffneGeld('privat')}><span class="klein">Dein Geld</span><b>{konto.toLocaleString('de-DE')} €</b></button>{/if}
    {#if lager.amt}<button class="karte kasse" onclick={() => lager.oeffneGeld()}><span class="klein">Landeskasse</span><b class={{ zuviel: landeskasse < 0 }}>{landeskasse ? mio(landeskasse, true) : 'wie geplant'}</b></button>
    {:else if !einfach || jahr.jahr.bund === 'regierung'}<button class="karte kasse" onclick={() => (lager.blatt = einfach ? 'einfach' : 'haushalt')}><span class="klein">{einfach ? 'Neue Schulden' : 'Haushalt: neue Schulden'} {kasse.schulden2012 === null ? '2011' : '2012'}</span>{#if jahr.jahr.haushalt === 'gescheitert'}<b class="zuviel">kein Haushalt</b>{:else}<b class={{ zuviel: kasse.ueberGrenze }}>{mrd(kasse.schulden2012 ?? kasse.schulden2011)}</b>{/if}</button>{/if}
    {#if !einfach || eng}<button class={['karte', { krach: jahr.jahr.weichen.krise2011 !== 'ruhe' || (lager.runde && lager.vertagt) }]} onclick={() => (einfach && lager.wege.length ? (lager.wegeVertagt = false) : (lager.blatt = 'koalition'))}><span class="klein">{jahr.jahr.wahltag ? 'Wahlkampf' : jahr.jahr.weichen.krise2011 !== 'ruhe' ? 'Koalition: Krach' : lager.runde && lager.vertagt ? 'Koalition: wartet auf dich' : hatMehrheit(jahr.jahr) ? 'Koalition' : 'Ohne eigene Mehrheit'}</span><span class="halte">{#each jahr.jahr.regiert as p (p)}<Halt {p} klein />{/each}</span></button>{/if}
  {:else if !einfach}<div class="karte"><span class="klein">Du bist in</span><b>{wo}</b></div>{/if}
  {#if !einfach}<div class="karte rolle" bind:this={rolleFeld}>
    <button onclick={() => (rolleOffen = !rolleOffen)} aria-expanded={rolleOffen} disabled={z.phase !== 'planen' || !lager.zeigt('rolle')} title={z.phase === 'planen' ? '' : 'Die Rolle wechselt man morgens'}><span class="klein">{imAmt ? `In ${LAND_NAME[lager.amt!.land]} bist du` : amtText ? 'Hier bist du' : z.phase === 'planen' && lager.zeigt('rolle') ? 'Rolle wechseln' : 'Heute bist du'}</span><b>{imAmt ? amtText : JAHR_ROLLE_NAME[rolleIn(z, th?.gebiet ?? lager.gebiet) as JahrRolle]}{#if lager.einstellungen.partei}<i class="punkt privat" style:background={PARTEI_FARBE[lager.einstellungen.partei]} title="Du fühlst dich nah: {lager.partei(lager.einstellungen.partei)}"></i>{/if}</b></button>
    {#if rolleOffen && z.phase === 'planen'}
      <div class="wahl karte">
        {#if jahr}
          {#each PLATZ as [p, name, f] (p)}<button class={{ an: p === (jahr.jahr.bund ?? 'keins') }} onclick={() => { lager.setzePlatz(p); rolleOffen = false; }}>{name}<small>{f}</small></button>{/each}
          <p class="klein">{bald ? 'Schon wieder wechseln kostet 10 Beliebtheit.' : 'Zweimal wechseln in 30 Tagen kostet 10 Beliebtheit.'}{z.amt && z.amt !== 'frei' ? ' Ein Amt in Berlin beendet dein Amt im Land.' : ''}</p>
          <p class="klein">{jahr.jahr.bund ? 'In den Ländern bist du' : 'Und du bist'}</p>
        {/if}
        {#each ['mensch', 'gewerkschaft', 'umwelt'] as const as r (r)}<button class={{ an: r === z.rolle }} onclick={() => rolle(r)}>{ROLLE_NAME[r]}<small>{FARBE_NAME[STAERKE[r]]} wirkt stärker</small></button>{/each}
        {#each lager.landtage as l (l.land)}
          {const da = $derived(lager.amt?.land === l.land ? lager.amt.amt : 'frei')}
          <p class="klein">In {LAND_NAME[l.land]}</p>
          {#each l.aemter as a (a)}<button class={{ an: a === da }} onclick={() => { if (a !== da && a === 'regierung' && jahr) lager.chefsache = l.land; else if (a !== da) lager.nimm(a, l.land); rolleOffen = false; }}>{AMT_NAME[a]}</button>{/each}
        {/each}
      </div>
    {/if}
  </div>{/if}
  <button class="karte menue" onclick={() => { lager.menueSeite = 'menue'; lager.menue = true; }}>Menü</button>
  {#if !einfach}<button class="karte wieder" onclick={() => lager.setzeAnsicht('einfach')} title="Zeigt nur noch das Nötige. Zurück geht es im Menü.">Einfache Ansicht</button>{/if}
{#if lager.zeigt('echt')}<div class="schalter karte" role="group" aria-label="Welche Welt zeigt die Karte?">
  <button class={{ an: !lager.zeigeEcht }} aria-pressed={!lager.zeigeEcht} onclick={() => lager.schalteEcht(false)}>Dein Versuch</button>
  <button class={{ an: lager.zeigeEcht }} aria-pressed={lager.zeigeEcht} disabled={lager.schaut} onclick={() => lager.schalteEcht(true)}>Wirklichkeit</button>
</div>{/if}
{#if z.phase !== 'ende'}
  <div class="du karte" aria-label="Du">
    {#each [['Akku', lager.akku], ...(!einfach || z.nah < 40 ? [['Familie und Freunde', z.nah] as const] : []), ...(!einfach ? [['Beliebtheit', z.beliebt] as const] : []), ...(z.amt === 'regierung' ? [['Rückhalt', z.rueckhalt] as const] : [])] as const as [n, v] (n)}
      <div><span>{n}</span><b>{v}</b><i><u style:width="{v}%" class={{ knapp: v < (n === 'Rückhalt' ? RUECKHALT_KNAPP : 25) }}></u></i></div>
    {/each}
  </div>
{/if}
</header>


{#if z.phase !== 'ende'}<div class="level karte">
  {#each LEVEL as k (k)}
    {const v = $derived(lager.level(k))}
    <button onclick={() => (lager.akte = k)} title="{komma(v)} von 100. Woher kommt das?"><span>{LEVEL_NAME[k]}</span><i><u style:width="{v / 10}%"></u></i>{#if blitz[k] && !lager.zeigeEcht}<b class={['neu', { gut: blitz[k]! > 0 }]}>{blitz[k]! > 0 ? '+' : '−'}{komma(Math.abs(blitz[k]!))}</b>{:else}<b>{Math.round(v / 10)}</b>{/if}</button>
  {/each}
  {#if !einfach}<button class="ton" onclick={() => (lager.akte = 'ton')} title="Was heißt das?"><span>Umgangston</span><i><u style:left="{ton}%"></u></i><b>{tonName(ton)}</b></button>{/if}
</div>{/if}

{#if lager.unterwegs}
  <!-- Die Zeit läuft: nur Karte, Uhr und Leiste -->
  <button class="raffer" aria-label="Weiter" onclick={ueberspringe}></button>
  {#if lager.zeit.sprung}<Wochen von={lager.zeit.sprung.von} bis={lager.zeit.sprung.bis} />{/if}
  {#if lager.laedt}<Laden />{/if}
  {#if lager.zeit.gross}<div class="gross" style:opacity={lager.zeit.gross}>{d.wochentag}<small>{d.tag} 2011</small></div>{/if}
{:else if lager.szene}
  <Szene />
{:else if z.phase === 'ende' && einfach && !genau}<EndeEinfach genau={() => (genau = true)} />
{:else if z.phase === 'ende'}
  {#if jahr && !jahr.jahr.zwischenbild}<Schlussbild />{:else}<Ende />{/if}
{:else}
  {#if z.phase === 'abend'}<Abend />{:else if neu ? z.phase === 'planen' && (!einfach || lager.alleFragen) : !lager.schaut}<Zettel />{/if}
  {#if !neu && z.phase !== 'abend' && !lager.schaut}<Plan />{/if}
  {#if z.phase === 'termin' || z.phase === 'privat'}<Dialog />{/if}
  {#if (z.phase === 'planen' || z.phase === 'abend') && lager.zeigt('filter')}<Filter />{/if}
  {#if z.phase === 'planen' && lager.sendungAn}<Sendung />{:else if z.phase === 'planen' && lager.chefsache && lager.angebot}<Anruf />{:else if lager.verhandelt}<Mehrheit />{:else if z.phase === 'planen' && lager.morgen && lager.morgenblatt}<Morgen />{:else if lager.runde && !lager.vertagt}<Runde />{:else if lager.klingelt}<Anruf />{/if}
{/if}
{#if z.phase !== 'ende'}
  {#if neu && !lager.zeit.sprung && !(lager.szene && !lager.unterwegs) && (!lager.schaut || lager.unterwegs)}<Tag />{/if}
  <Handy {uhr} />
{/if}
{#if lager.zeigeEcht}<div class="echt">So war es wirklich</div>{/if}
{#if z.phase !== 'ende'}<button class="zettelknopf" onclick={() => (lager.testzettel = true)}>Das nervt / Das ist gut</button>{/if}
{#if lager.blatt === 'einfach'}<KasseEinfach />{:else if lager.blatt}<Haushalt />{/if}
{#if lager.akte}<Akte />{/if}
{#if lager.rundgang !== null && z.phase === 'planen' && !lager.unterwegs && !lager.szene && !lager.davor}<Rundgang />{/if}
{#if lager.menue}<Menue zu={() => (lager.menue = false)} />
{:else if lager.neuAlles && !lager.davor && !lager.unterwegs}<div class="umgeschaltet karte" role="status"><span><b>Jetzt siehst du alles.</b> Zurück geht es immer oben mit „Einfache Ansicht“.</span><button class="knopf" onclick={() => lager.setzeAnsicht('einfach')}>Zurück zu einfach</button><button class="knopf hell" onclick={() => (lager.neuAlles = false)}>So lassen</button></div>{/if}
{#if lager.testzettel}<Testzettel />{/if}

<style>
  /* Wird es eng, rutschen Akku und Beliebtheit in die zweite Zeile. */
  header { position: fixed; left: 1rem; right: 18.4rem; top: 0.9rem; display: flex; flex-wrap: wrap; gap: 0.6rem; z-index: 5; pointer-events: none; }
  header > * { padding: 0.45rem 0.85rem; pointer-events: auto; }
  /* Im Gespräch ist der Rest gesperrt, ins Menü kommt man immer */
  .redet { z-index: 7; }
  .redet > :not(.menue) { pointer-events: none; }
  .uhr { display: flex; align-items: center; gap: 0.75rem; }
  .uhr time { font-size: 2.45rem; line-height: 1; font-weight: 700; font-variant-numeric: tabular-nums; min-width: 5.6rem; }
  .uhr span { font-size: 0.95rem; line-height: 1.2; min-width: 6.6rem; }
  .raffer { position: fixed; inset: 0; z-index: 25; cursor: default; }
  .gross { position: fixed; left: 50%; top: 40%; transform: translate(-50%, -50%); font-weight: 700; font-size: 4.6rem; line-height: 1.05; color: #fff; text-align: center; text-shadow: 0 3px 26px #041028b0; white-space: nowrap; pointer-events: none; z-index: 5; }
  .gross small { display: block; font-size: 1.9rem; font-weight: 600; }
  header b { display: block; font-size: 1.18rem; line-height: 1.2; }
  .halte { display: flex; gap: 0.7rem; padding-top: 0.15rem; font-weight: 600; }
  .krach { background: #ffd9c9; box-shadow: 0 2px 0 #0004, inset 0 0 0 2px var(--rot); }
  .zuviel { color: var(--rot); }
  button.karte:hover { background: #fff; }
  .rolle { position: relative; }
  /* Braucht keinen Platz: Sonst bricht die Leiste um, und das Bildschirmfoto verrät, ob es eine Partei gibt */
  .punkt { position: absolute; right: 0.35rem; top: 0.35rem; width: 0.7rem; height: 0.7rem; border-radius: 50%; }
  .wahl { position: absolute; left: 0; top: calc(100% + 0.4rem); display: grid; min-width: 15rem; max-height: calc(100vh - 9rem); overflow: auto; scrollbar-width: thin; padding: 0.3rem; z-index: 30; }
  .wahl button { padding: 0.55rem 0.7rem; font-weight: 600; border-radius: 2px; }
  .wahl small { display: block; font-weight: 500; font-size: 0.85rem; opacity: 0.8; }
  .wahl p { border-top: 2px solid var(--holz); margin-top: 0.3rem; padding: 0.45rem 0.7rem 0.1rem; }
  .wahl button:hover { background: var(--holz); }
  .wahl .an, .schalter .an { background: var(--tinte) !important; color: #fff; }
  .menue, .wieder { font-weight: 600; }
  .wieder { width: min-content; line-height: 1.15; }
  .umgeschaltet { position: fixed; left: 50%; top: 38%; translate: -50% 0; z-index: 32; display: flex; align-items: center; gap: 0.7rem; width: max-content; max-width: calc(100vw - 2rem); padding: 0.9rem 1.1rem; box-shadow: 0 6px 30px #0007; }
  .umgeschaltet span { max-width: 22rem; line-height: 1.35; }
  .umgeschaltet .knopf { flex: none; }
  .du { margin-left: auto; align-self: flex-start; display: flex; gap: 1rem; padding: 0.45rem 0.85rem 0.55rem; }
  .du div { display: grid; grid-template-columns: 1fr auto; gap: 0 0.7rem; font-size: 0.9rem; min-width: 5.6rem; }
  .du b { font-size: 1rem; }
  .du i { grid-column: 1/3; height: 0.35rem; background: #d3d0c4; margin-top: 0.25rem; }
  .du u { display: block; height: 100%; background: var(--privat); transition: width 0.6s; }
  .du .knapp { background: var(--rot); }
  .schalter { display: flex; padding: 0.25rem; margin: 0 auto; align-self: flex-start; }
  .schalter button { padding: 0.55rem 1.2rem; font-weight: 600; border-radius: 2px; }
  .level { position: fixed; right: 1rem; top: 0.9rem; width: 16.4rem; padding: 0.45rem 0.5rem; z-index: 5; }
  .level button { display: grid; grid-template-columns: 7.6rem 1fr 1.6rem; align-items: center; gap: 0.5rem; width: 100%; padding: 0.14rem 0.4rem; font-size: 0.95rem; border-radius: 2px; }
  .level button:hover { background: var(--holz); }
  .level i { height: 0.45rem; background: #d3d0c4; }
  .level u { display: block; height: 100%; background: var(--tinte); transition: width 0.8s; }
  .level b { text-align: right; }
  .level .neu { color: #9a2a14; margin-left: -1rem; white-space: nowrap; }
  .level .neu.gut { color: #1f6b3d; }
  .level .ton { grid-template-columns: 6.3rem 1fr 4.6rem; border-top: 2px solid var(--holz); border-radius: 0; margin-top: 0.2rem; padding-top: 0.3rem; }
  .ton i { position: relative; background: linear-gradient(90deg, #2fa75f, #e8c55a 55%, #c23a22 80%, #6d1410); }
  .level .ton u { position: absolute; top: -0.25rem; bottom: -0.25rem; height: auto; width: 4px; margin-left: -2px; background: var(--tinte); outline: 1px solid #fff; transition: left 0.8s; }
  /* Mit der großen Uhr rückt der Rest zusammen, damit eine Zeile reicht */
  .eng { gap: 0.45rem; }
  .eng > * { padding-left: 0.65rem; padding-right: 0.65rem; }
  .eng .schalter { padding: 0.25rem; }
  .eng .schalter button { padding: 0.55rem 0.7rem; }
  .eng .du { gap: 0.7rem; }
  .eng .du div { min-width: 4.6rem; gap: 0 0.4rem; font-size: 0.86rem; }
  .echt { position: fixed; inset: 0; border: 0.6rem solid #f4f1e8; pointer-events: none; z-index: 4; display: flex; align-items: flex-start; justify-content: center; padding-top: 4.4rem; color: #fff; font-weight: 700; font-size: 1.4rem; text-shadow: 0 1px 6px #000, 0 0 12px #000; }
  /* Über allem, was das Spiel zeigt: Kritik fällt einem mitten im Gespräch ein */
  .zettelknopf { position: fixed; right: 1rem; top: 14.1rem; background: #f7e36a; padding: 0.4rem 0.8rem; font-weight: 600; font-size: 0.9rem; transform: rotate(-1.2deg); box-shadow: 1px 3px 5px #0005; z-index: 31; }
</style>
