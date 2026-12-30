<script lang="ts">
  import { lager } from './lager.svelte';
  import { LAND_NAME, mio, mrd } from './namen';
  import { druckWort, HEBEL_KNOPF, standWort } from './hebel';
  import { leer, probeBlatt, probeEtat, vergleiche } from './vorschau';
  import { ANTRAG, etatStand, VORLAGE_POSTEN } from '../regeln/etat';
  import { druckBlattGrund } from '../regeln/jahr';
  import { aktiv, blatt, posten as subvention, stecktSchon, steuer, zaehlt } from '../regeln/jahr-geld';
  import { etatMenge } from '../regeln/land';
  import { zukunft } from '../regeln/zukunft';
  import type { Einnahme, EtatEbene, EtatPosten, Regler, Zahlen } from '../regeln/jahr-typen';
  import Beschluss from './Beschluss.svelte';
  import Effekt from './Effekt.svelte';
  import Kaffeekasse from './Kaffeekasse.svelte';
  import Quellen from './Quellen.svelte';
  import Waage from './Waage.svelte';
  import Zukunft from './Zukunft.svelte';
  import { holz } from './ton';
  /** Der ganze Haushalt zum Drehen, im Bund und im Land: Einnahmen, Ausgaben, Kredit. Was du schiebst, gilt erst mit „Beschließen“ */
  let { ebene }: { ebene: EtatEbene } = $props();
  const reg = lager.reg;
  const z = $derived(lager.jahr!);
  const etat = $derived(reg.etats[ebene]);
  const land = $derived(ebene === 'bund' ? null : z.jahr.land[ebene]);
  let plan = $state<Zahlen>({});
  let kredit = $state<number | null>(null);
  const steht = (p: Regler) => plan[p.id] ?? etatStand(z, ebene, p.id);
  const neu = $derived(Object.fromEntries(Object.entries(plan).filter(([id, v]) => etatStand(z, ebene, id) !== v)));
  const neuerKredit = $derived(land && kredit !== null && kredit !== land.kredit ? kredit : undefined);
  const anzahl = $derived(Object.keys(neu).length + Number(neuerKredit !== undefined));
  const antrag = $derived(ebene !== 'bund' && lager.amt?.land === ebene && lager.amt.amt !== 'regierung' ? lager.amt.amt : null);
  /** Darf hier überhaupt jemand wie du drehen? Der Grund steht über den Reglern, nicht erst nach dem Schieben */
  const amt = $derived(ebene === 'bund' ? z.jahr.bund === 'regierung' : lager.amt?.land === ebene);
  const setze = (p: Regler, v: number) => { plan = { ...plan, [p.id]: v }; };

  // ---------- Bund: Steuern und Subventionen liegen in derselben Vorlage wie auf den anderen Reitern ----------
  const en = $derived(ebene === 'bund' ? lager.entwurf : {});
  const ausBlatt = $derived([
    ...(en.subvention ?? []).map((x) => `${subvention(reg, x.id)!.name}: ${HEBEL_KNOPF(x.hebel, x.um ?? 100)}`),
    ...(en.steuer ?? []).map((x) => `${steuer(reg, x.id)!.name}: ${steuer(reg, x.id)!.stufen.find((y) => y.stufe === x.stufe)!.satz}`),
    ...(en.weg ?? []).map((x) => `${(subvention(reg, x) ?? steuer(reg, x))!.name}: zurücknehmen`),
  ]);
  const steuerStand = (id: string) => (en.weg?.includes(id) ? 0 : (en.steuer?.find((x) => x.id === id)?.stufe ?? aktiv(z.jahr, id)?.stufe ?? 0));
  const steuerFest = (id: string) => aktiv(z.jahr, id)?.stand === 'beschlossen' || !!stecktSchon(z.jahr, id);
  function setzeSteuer(id: string, stufe: number) {
    const ist = aktiv(z.jahr, id)?.stufe ?? 0, l = { subvention: en.subvention ?? [], steuer: (en.steuer ?? []).filter((x) => x.id !== id), weg: (en.weg ?? []).filter((x) => x !== id) };
    if (stufe !== ist) {
      if (l.subvention.length + l.steuer.length + l.weg.length >= VORLAGE_POSTEN) return lager.sage(`In eine Vorlage passen ${VORLAGE_POSTEN} Steuern und Subventionen. Beschließ erst diese.`);
      if (stufe) l.steuer.push({ id, stufe });
      else l.weg.push(id);
    }
    lager.entwurf = l;
  }

  // ---------- Vorschau ----------
  const p1 = $derived(anzahl ? probeEtat(z, ebene, neu, neuerKredit) : null);
  const p2 = $derived(ausBlatt.length ? probeBlatt(p1?.danach ?? z, en) : null);
  /** Geht ein Teil gar nicht, gilt die ganze Vorlage nicht. Sonst zeigte die Vorschau etwas, das so nie kommt */
  const danach = $derived((p1 && !p1.danach) || (p2 && !p2.danach) ? null : (p2 ?? p1)?.danach ?? null);
  const grund = $derived(p1?.grund ?? p2?.grund ?? null);
  const e = $derived(danach ? vergleiche(z, danach) : null);
  const geld = $derived(ebene === 'bund' ? (e?.geld2012 ?? 0) : (p1?.geld ?? 0));
  const rueckhalt = $derived(danach ? danach.rueckhalt - z.rueckhalt : 0);
  const beliebt = $derived(danach ? danach.beliebt - z.beliebt : 0);
  const spaeter = $derived.by(() => {
    if (!danach) return 0;
    const weg = (y: typeof z) => { const l = zukunft(y, reg, ebene).jahre.at(-1)!; return l.echt - l.schulden; };
    return weg(danach) - weg(z);
  });
  const leeren = () => { plan = {}; kredit = null; if (ausBlatt.length) lager.entwurf = {}; };
  function beschliesse() {
    if (anzahl && !lager.tue({ a: 'etat', ebene, plan: neu, ...(neuerKredit !== undefined && { kredit: neuerKredit }) })) return;
    if (ausBlatt.length && !lager.tue({ a: 'blatt', ...Object.fromEntries(Object.entries(en).filter(([, l]) => l?.length)) })) { plan = {}; return; }
    holz();
    plan = {};
    kredit = null;
    lager.sage(antrag ? 'Dein Antrag ist durch.' : 'Beschlossen. Der Haushalt ist geändert.');
  }
  const wort = $derived.by(() => {
    if (!danach) return '';
    // Im Bund haben Partner und Gruppen eine Meinung, im Land die Koalition und die Leute
    const summe = (o: Zahlen = {}) => Object.values(o).reduce((s, v) => s + v, 0), r = rueckhalt + (ebene === 'bund' ? summe(e?.partner as Zahlen) : 0), b = beliebt + (ebene === 'bund' ? summe(e?.gruppen) : 0);
    if (e?.krach.length) return 'Das gibt Krach. Jemand hat schon den Mantel in der Hand.';
    if (neuerKredit !== undefined && !geld) return neuerKredit > land!.kredit ? 'Die Bank schickt Blumen. Das sollte dir zu denken geben.' : 'Die Bank bedauert. Das ist ein gutes Zeichen.';
    if (geld < 0) return r > 0 || b > 0 ? 'Alle nicken. Nur im Finanzressort ist es sehr still.' : 'Kostet Geld. Der Beifall kommt später, vielleicht.';
    if (geld > 0) return r < 0 || b < 0 ? 'Die Kasse freut sich, sonst eher niemand.' : 'Gespart, und keiner hat gerufen. Das ist selten.';
    return 'Geht genau auf. Irgendwer prüft es zweimal nach.';
  });
  const schulden = $derived(ebene === 'bund' ? [blatt(z, reg).schulden2012, danach ? blatt(danach, reg).schulden2012 : null] : null);
  const wieviel = (v: number) => `${v > 0 ? '+' : '−'}${Math.abs(v)}`;

  // ---------- Kredit und Tilgung ----------
  const bank = $derived(etat.schulden.kredit);
  const k = $derived(kredit ?? land?.kredit ?? 0);
  /** Was nach allen Reglern in der Kasse läge, wenn der Kredit bliebe, wie er ist */
  const kasse = $derived((land?.kasse ?? 0) + (p1?.geld ?? 0));
  const passend = $derived(!bank || !land ? 0 : Math.max(-bank.hoechstens, Math.min(bank.hoechstens, land.kredit + (kasse < 0 ? Math.ceil(-kasse / bank.schritt) : -Math.floor(kasse / bank.schritt)) * bank.schritt)));
  /** Plant das Land selbst neue Schulden, macht dein Geld erst einmal die kleiner */
  const wenigerNeu = $derived(etat.schulden.neu + k > 0);
  /** eigenes Geld, das noch keinen Zweck hat */
  const liegt = $derived(kasse - Math.max(0, land?.kredit ?? 0));
  const zins = (n: number) => { const v = (Math.abs(n) * etat.schulden.zins) / 1000; return `${v.toFixed(1).replace('.', ',')} Mio. Euro`; };

  // ---------- Was gezeigt wird ----------
  const BEREICH = $derived<[string, string][]>([['bildung', 'Schulen, Kitas, Forschung'], ['soziales', 'Soziales und Gesundheit'], ['sicherheit', ebene === 'bund' ? 'Sicherheit und die Welt' : 'Polizei und Gerichte'], ['verkehr', 'Straßen, Busse, Bahnen'], ['umwelt', 'Umwelt, Energie, Landwirtschaft'], ['land', 'Dörfer und Höfe'], ['wirtschaft', 'Wirtschaft'], ['wohnen', 'Wohnen und Bauen'], ['kultur', 'Kultur und Sport'], ['gemeinden', 'Städte und Gemeinden'], ['staat', 'Verwaltung und Pensionen'], ['schulden', 'Zinsen für alte Schulden']]);
  let sicht = $state<'alles' | 'zuschuss' | 'lohnt' | 'anders'>('alles');
  const wertVon = (p: Regler) => Math.round(p.betrag + etatMenge(p, steht(p)));
  const finanzhilfe = (id: string) => { const s = subvention(reg, id)!, v = aktiv(z.jahr, id); return Math.round((s.rechenwert ?? s.plan2011).bund ?? 0) - (v && zaehlt(v) ? v.bund2012 : 0); };
  const darin = (p: EtatPosten) => (p.darin ?? []).reduce((s, id) => s + finanzhilfe(id), 0);
  const gruppen = $derived(BEREICH.map(([id, name]) => {
    const l = etat.posten.filter((p) => p.bereich === id);
    return { id, name, l, summe: l.reduce((s, p) => s + wertVon(p) + darin(p), 0), anders: l.filter((p) => steht(p) !== 0).length, zuschuss: l.filter((p) => p.art === 'zuschuss').reduce((s, p) => s + wertVon(p), 0) + l.reduce((s, p) => s + darin(p), 0) };
  }).filter((g) => g.l.length).sort((a, b) => b.summe - a.summe));
  const groesste = $derived(Math.max(...gruppen.map((g) => g.summe)));
  const flach = $derived(etat.posten.filter((p) => (sicht === 'zuschuss' ? p.art === 'zuschuss' : sicht === 'lohnt' ? !!p.rendite : steht(p) !== 0)));
  const saetze = $derived(etat.einnahmen.filter((p) => p.art === 'satz'));
  const steuern = $derived(etat.einnahmen.filter((p) => p.art === 'steuer'));
  const festes = $derived(etat.einnahmen.filter((p) => p.art === 'fest'));
  const zuschuesse = $derived(etat.posten.filter((p) => p.art === 'zuschuss').reduce((s, p) => s + p.betrag, 0) + etat.posten.reduce((s, p) => s + darin(p), 0));
  function fordere(id: string, um: 1 | -1) {
    if (lager.tue({ a: 'druck', posten: id, um })) { holz(); lager.sage('Das hat man in Berlin gehört.'); }
  }
</script>

{#snippet regler(p: EtatPosten | Einnahme)}
  {const stufen = $derived(p.stufen ?? [])}
  {const v = $derived(steht(p))}
  <div class={['r', { neu: p.id in neu, anders: v !== 0 }]} data-regler={p.id}>
    <div class="n"><b>{p.name}</b><small>{'warum' in p ? p.warum : v > 0 ? p.dagegen : p.dafuer}</small>{#if p.rendite}<small class="spaeter">{p.art === 'satz' ? 'Später' : 'Zahlt sich später aus'}: {p.rendite.wie}</small>{/if}{#if p.eigen}<small class="spaeter">Bund und EU zahlen {100 - p.eigen} % davon. Streichst du, ist deren Geld auch weg</small>{/if}</div>
    {#if stufen.length}
      <div class="s">
        <input type="range" min="0" max={stufen.length - 1} step="1" value={stufen.indexOf(v)} disabled={!amt || (!!antrag && p.art === 'satz')} aria-label={p.name} aria-valuetext={standWort(p, v)} oninput={(ev) => setze(p, stufen[Number(ev.currentTarget.value)]!)} />
        <span class="striche" aria-hidden="true">{#each stufen as s (s)}<i class={{ null: s === 0 }}></i>{/each}</span>
      </div>
      <div class="w"><b>{mio(wertVon(p))}{p.herkunft ? '*' : ''}</b><small>{standWort(p, v)}</small></div>
      {#if p.art === 'zuschuss' && amt && !antrag && stufen.includes(-100)}<button class={['weg', { an: v === -100 }]} onclick={() => setze(p, v === -100 ? 0 : -100)}>{v === -100 ? 'Doch zahlen' : 'Weg damit'}</button>{:else}<span></span>{/if}
    {:else}<div class="s fest">fest</div><div class="w"><b>{mio(p.betrag)}{p.herkunft ? '*' : ''}</b></div><span></span>{/if}
  </div>
  {#if 'darin' in p && p.darin}<p class="darin">Dazu {mio(darin(p))} Subventionen aus diesem Haus, einzeln zu drehen: {p.darin.map((id) => subvention(reg, id)!.name).join(', ')}. <button class="link" onclick={() => (lager.blatt = 'subventionen')}>Zu den Subventionen</button></p>{/if}
{/snippet}

<Waage {ebene} {danach} />
{#if !amt}<p class="hinweis">{ebene === 'bund' ? 'Nur ansehen: Drehen darf hier das Regierungsteam. Von außen machst du Druck, unter „Subventionen“ und „Steuern“.' : `Nur ansehen: Drehen darf, wer in ${LAND_NAME[ebene]} ein Amt hat.`}</p>
{:else if antrag}<p class="hinweis">Du regierst nicht, aber du kannst einen Antrag stellen: einen Regler bei den Ausgaben, eine Stufe, einmal im Monat. Kostet {ANTRAG.akku} Akku, und du musst bei mindestens {ANTRAG.beliebt[antrag]} Beliebtheit stehen.</p>{/if}

<h3 class="ab">Woher das Geld kommt</h3>
<p class="klein">{ebene === 'bund' ? 'Der Anteil des Bundes an jeder Steuer. Die Regler ändern den Satz ab 2012.' : 'Oben, was das Land selbst bestimmt. Alles andere macht der Bund.'}</p>
<div class="regler">
  {#each steuern as p (p.id)}
    <div class="topf"><b>{p.name}</b><small>{p.warum}</small><em>{mio(p.betrag)}</em></div>
    {#each p.steuern ?? [] as id (id)}
      {const s = $derived(steuer(reg, id)!)}
      {const stufen = $derived([...s.stufen.map((x) => x.stufe), 0].sort((a, b) => a - b))}
      {const v = $derived(steuerStand(id))}
      <div class={['r unter', { neu: v !== (aktiv(z.jahr, id)?.stufe ?? 0), anders: v !== 0 }]} data-steuer={id}>
        <div class="n"><b>{s.name}</b></div>
        <div class="s">
          <input type="range" min="0" max={stufen.length - 1} step="1" value={stufen.indexOf(v)} disabled={!amt || steuerFest(id)} aria-label={s.name} aria-valuetext={v ? s.stufen.find((x) => x.stufe === v)!.satz : s.satz2011} oninput={(ev) => { const el = ev.currentTarget; setzeSteuer(id, stufen[Number(el.value)]!); el.value = String(stufen.indexOf(steuerStand(id))); }} />
          <span class="striche" aria-hidden="true">{#each stufen as x (x)}<i class={{ null: x === 0 }}></i>{/each}</span>
        </div>
        <div class="w breit"><small>{v ? s.stufen.find((x) => x.stufe === v)!.satz : s.satz2011}</small></div>
      </div>
    {/each}
  {/each}
  {#each saetze as p (p.id)}{@render regler(p)}{/each}
</div>
<details class="fach">
  <summary><b>{ebene === 'bund' ? 'Der Rest' : 'Bestimmt der Bund, das Land bekommt nur seinen Teil'}</b><em>{mio(festes.reduce((s, p) => s + p.betrag, 0))}</em></summary>
  {#each festes as p (p.id)}
    <div class="topf"><b>{p.name}</b><small>{p.warum}</small><em>{mio(p.betrag)}</em>
      {#if p.fordern && z.jahr.bund !== 'regierung' && amt}<span class="fordern">{#each p.fordern as id (id)}{const auf = $derived(druckBlattGrund(z, reg, id, 1))}{const runter = $derived(druckBlattGrund(z, reg, id, -1))}
        <span>Im Bundesrat fordern, {steuer(reg, id)!.name}: <button disabled={!!auf} title={auf ?? ''} onclick={() => fordere(id, 1)}>erhöhen</button> <button disabled={!!runter} title={runter ?? ''} onclick={() => fordere(id, -1)}>senken</button>{#if z.jahr.druck[id]} <small>{druckWort(id, z.jahr.druck[id])}</small>{/if}</span>{/each}</span>{/if}
    </div>
  {/each}
</details>

<h3 class="ab">Wofür es ausgegeben wird</h3>
<p class="klein">{ebene === 'bund' ? 'Beträge laut Plan 2011. Was du drehst, gilt für 2012. Steuervorteile stehen hier nicht: Das ist Geld, das gar nicht erst hereinkommt.' : `Alles zusammen ergibt den ganzen Haushalt ${etat.jahr}.`} Subventionen und Zuschüsse: {mio(zuschuesse)}.</p>
<div class="wahl" role="group" aria-label="Welche Ausgaben?">
  <button class={{ an: sicht === 'alles' }} aria-pressed={sicht === 'alles'} onclick={() => (sicht = 'alles')}>Alles nach Thema</button>
  <button class={{ an: sicht === 'zuschuss' }} aria-pressed={sicht === 'zuschuss'} onclick={() => (ebene === 'bund' ? (lager.blatt = 'subventionen') : (sicht = 'zuschuss'))}>Nur Subventionen</button>
  <button class={{ an: sicht === 'lohnt' }} aria-pressed={sicht === 'lohnt'} onclick={() => (sicht = 'lohnt')}>Zahlt sich später aus</button>
  <button class={{ an: sicht === 'anders' }} aria-pressed={sicht === 'anders'} onclick={() => (sicht = 'anders')}>Von dir gedreht</button>
</div>
<div class="regler">
  {#if sicht === 'alles'}
    {#each gruppen as g (g.id)}
      <details class="fach" data-bereich={g.id}>
        <summary><b>{g.name}</b><span class="saeule" aria-hidden="true"><i style:width="{(g.summe / groesste) * 100}%"><u style:width="{g.summe ? (g.zuschuss / g.summe) * 100 : 0}%"></u></i></span><em>{mio(g.summe)}{#if g.anders}<small>{g.anders === 1 ? 'einer' : g.anders} gedreht</small>{/if}</em></summary>
        {#each g.l as p (p.id)}{@render regler(p)}{/each}
      </details>
    {/each}
    <p class="klein"><span class="probe"></span>dunkler Teil: Subventionen und Zuschüsse, die können auch ganz weg</p>
  {:else}
    {#each flach as p (p.id)}{@render regler(p)}{:else}<p>Noch steht alles wie in echt.</p>{/each}
  {/if}
</div>

{#if bank && land}
  <h3 class="ab">Kredit oder Schulden abzahlen</h3>
  <div class="bank" data-kredit>
    <div class="s">
      <input type="range" min={-bank.hoechstens} max={bank.hoechstens} step={bank.schritt} value={k} disabled={!amt || !!antrag} aria-label="Kredit oder Abzahlen" aria-valuetext={k > 0 ? `${mio(k)} Kredit` : k < 0 ? `${mio(-k)} ${wenigerNeu ? 'weniger neue Schulden' : 'abbezahlt'}` : 'weder noch'} oninput={(ev) => (kredit = Number(ev.currentTarget.value))} />
      <p class="skala"><span>← abzahlen</span><span>weder noch</span><span>Kredit →</span></p>
    </div>
    <p class="gross">{k > 0 ? `${mio(k)} Kredit` : k < 0 ? `${mio(-k)} ${wenigerNeu ? 'weniger neue Schulden' : 'abbezahlt'}` : 'Nichts geliehen, nichts abbezahlt'}</p>
    <p>{k > 0 ? `Kostet jedes Jahr ${zins(k)} Zinsen und jetzt Rückhalt.` : k < 0 ? `Spart jedes Jahr ${zins(k)} Zinsen. Die Finanzen steigen extra.` : `Kredit füllt die Kasse und kostet Zinsen, ${String(etat.schulden.zins / 10).replace('.', ',')} % im Jahr. Abzahlen geht mit allem, was in der Kasse übrig ist.`}{liegt > 0 && k >= 0 ? ' Bleibt das Plus bis Silvester liegen, ist die Hälfte weg: Im Dezember findet jede Abteilung noch einen Wunsch.' : ''}</p>
    {#if amt && !antrag && passend !== k}<button class="knopf hell" onclick={() => (kredit = passend)}>{kasse < 0 ? 'Loch mit Kredit stopfen' : 'Alles Übrige abzahlen'}: {mio(Math.abs(passend - land.kredit))}</button>{/if}
  </div>
{/if}
<Zukunft {ebene} {danach} />
{#if amt && !antrag}<Kaffeekasse {ebene} />{/if}
<p class="klein fuss">{etat.name} {etat.jahr}, zusammen {mrd(etat.gesamt)}. Quellen: <Quellen ids={[...new Set([...etat.quellen, ...etat.schulden.quellen, ...[...etat.posten, ...etat.einnahmen].flatMap((p) => p.quellen)])]} />.{#if [...etat.posten, ...etat.einnahmen].some((p) => p.herkunft)} * Betrag geschätzt.{/if} Was ein Regler auslöst, ist Spielannahme.</p>
{#if anzahl || ausBlatt.length}
  <Beschluss titel={antrag ? 'Dein Antrag' : `Deine Vorlage: ${anzahl + ausBlatt.length === 1 ? 'eine Änderung' : `${anzahl + ausBlatt.length} Änderungen`}`} akku={(p1?.akku ?? 0) + (p2?.akku ?? 0)} {grund} knopf={antrag ? 'Antrag stellen' : 'Beschließen'} los={beschliesse} {leeren}>
    <p class="zahlen">
      {#if geld || neuerKredit === undefined}<span class={geld > 0 ? 'gut' : geld < 0 ? 'schlecht' : ''}>{ebene === 'bund' ? 'Kasse des Bundes' : 'Landeskasse'} {geld ? mio(geld, true) : '±0'}</span>{/if}
      {#if neuerKredit !== undefined && land}<span>{neuerKredit > land.kredit ? 'Kredit' : 'Abzahlen'} {mio(Math.abs(neuerKredit - land.kredit))}</span>{/if}
      {#if schulden?.[0] != null && schulden[1] != null}<span>Neue Schulden 2012: {mrd(schulden[0])} → <b>{mrd(schulden[1])}</b></span>{/if}
      {#if spaeter}<span class={spaeter > 0 ? 'gut' : 'schlecht'}>Schulden 2021: {Math.abs(spaeter) >= 1000 ? mrd(-spaeter, true) : mio(-spaeter, true)}</span>{/if}
      {#if rueckhalt}<span class={rueckhalt > 0 ? 'gut' : 'schlecht'}>Rückhalt {wieviel(rueckhalt)}</span>{/if}
      {#if beliebt}<span class={beliebt > 0 ? 'gut' : 'schlecht'}>Beliebtheit {wieviel(beliebt)}</span>{/if}
    </p>
    {#if ausBlatt.length}<p class="klein">{ausBlatt.join(' · ')}{anzahl ? '. Zählt als zwei Vorlagen: Ausgaben und Steuern' : ''}</p>{/if}
    {#if e && !(leer(e) && !Object.keys(e.level).length)}<Effekt e={{ ...e, geld2012: 0, voll: 0 }} zeile />{/if}
    <p class="wort">{wort}</p>
  </Beschluss>
{/if}

<style>
  h3 { font-size: 1.4rem; line-height: 1.15; }
  .ab { margin-top: 1.5rem; }
  .topf { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0 1rem; padding: 0.45rem 0.4rem 0.2rem; border-top: 2px solid var(--holz); line-height: 1.25; }
  .topf b { font-weight: 700; }
  .topf small { grid-row: 2; color: var(--leise); font-size: 0.88rem; }
  .topf em, summary em { font-style: normal; font-weight: 700; white-space: nowrap; text-align: right; }
  .fordern { grid-column: 1 / -1; display: grid; gap: 0.25rem; margin-top: 0.3rem; font-size: 0.95rem; }
  .fordern button { border: 2px solid var(--tinte); border-radius: 3px; background: #fff; padding: 0.05rem 0.5rem; font-weight: 600; }
  .fordern button:disabled { opacity: 0.4; }
  .fach { border-top: 2px solid var(--holz); }
  .fach[open] { background: #fbf6e6; padding-bottom: 0.5rem; }
  summary { display: grid; grid-template-columns: minmax(0, 15rem) minmax(0, 1fr) 9.5rem; gap: 0.9rem; align-items: center; padding: 0.5rem 0.4rem; cursor: pointer; line-height: 1.2; }
  summary:not(:has(.saeule)) { grid-template-columns: minmax(0, 1fr) auto; }
  summary:hover { background: #fff3c4; }
  summary b::before { content: '+'; display: inline-block; width: 1.1rem; font-weight: 700; }
  .fach[open] summary b::before { content: '−'; }
  summary small { display: block; color: var(--rot); font-weight: 600; }
  .saeule { height: 1.2rem; background: #f3ecd8; }
  .saeule i { display: block; height: 100%; background: #c9a978; transition: width 0.4s; }
  .saeule u { display: block; height: 100%; background: var(--geld); }
  .probe { display: inline-block; width: 0.9rem; height: 0.9rem; background: var(--geld); margin-right: 0.4rem; vertical-align: -0.1rem; }
  .wahl { display: flex; flex-wrap: wrap; gap: 0.35rem; margin: 0.5rem 0; }
  .wahl button { background: var(--holz); border-radius: 3px; padding: 0.3rem 0.7rem; font-weight: 600; }
  .wahl .an { background: var(--tinte); color: #fff; }
  .darin { padding: 0 0.4rem 0.4rem; font-size: 0.92rem; line-height: 1.35; }
  .link { text-decoration: underline; font-weight: 600; }
  .bank { background: var(--holz); padding: 0.8rem 1rem; border-radius: 3px; margin-top: 0.5rem; line-height: 1.38; }
  .bank .gross { font-size: 1.3rem; font-weight: 700; margin-top: 0.3rem; }
  .bank .knopf { margin-top: 0.6rem; }
  .skala { display: flex; justify-content: space-between; font-size: 0.9rem; font-weight: 600; color: var(--leise); }
  .hinweis { background: #dfe9f3; padding: 0.55rem 0.8rem; border-radius: 3px; line-height: 1.38; }
  .r { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(8rem, 1fr) 7.6rem 6.4rem; gap: 0.9rem; align-items: center; padding: 0.4rem 0.4rem; border-top: 2px solid var(--holz); }
  .n b { font-weight: 600; line-height: 1.2; }
  .n small, .w small { display: block; color: var(--leise); font-size: 0.88rem; line-height: 1.25; }
  .w { text-align: right; }
  .w b { white-space: nowrap; }
  .anders .w small { color: var(--tinte); font-weight: 600; }
  .neu { background: #fff3c4; }
  .s { position: relative; }
  .s.fest { color: var(--leise); font-size: 0.88rem; text-align: right; }
  .n .spaeter { color: #1f6b3e; }
  .unter { grid-template-columns: minmax(0, 1fr) minmax(8rem, 1fr) minmax(0, 1fr); border-top: 0; padding: 0.15rem 0.4rem 0.35rem 1.4rem; }
  .breit { text-align: left; }
  input { width: 100%; height: 1.6rem; accent-color: var(--rot); position: relative; z-index: 1; cursor: pointer; }
  input:disabled { cursor: not-allowed; opacity: 0.55; }
  .striche { position: absolute; left: 0.5rem; right: 0.5rem; bottom: -0.15rem; display: flex; justify-content: space-between; pointer-events: none; }
  .striche i { width: 2px; height: 0.35rem; margin: 0 -1px; background: #b9b29d; }
  .striche .null { height: 0.6rem; width: 3px; background: var(--tinte); }
  .weg { border: 2px solid var(--rot); color: var(--rot); font-weight: 600; font-size: 0.92rem; border-radius: 3px; padding: 0.25rem 0.4rem; text-align: center; background: #fff; }
  .weg:hover { background: var(--rot); color: #fff; }
  .weg.an { border-color: var(--tinte); color: var(--tinte); }
  .weg.an:hover { background: var(--tinte); color: #fff; }
  .fuss { margin-top: 0.9rem; line-height: 1.4; }
  .zahlen { display: flex; flex-wrap: wrap; gap: 0.1rem 1.1rem; font-weight: 600; line-height: 1.35; }
  .gut { color: #1f6b3e; }
  .schlecht { color: #b02d17; }
  .wort { font-style: italic; margin-top: 0.15rem; }
  @container (max-width: 46rem) {
    .r { grid-template-columns: minmax(0, 1fr) 7.6rem; gap: 0.3rem 0.8rem; }
    .s { grid-row: 2; }
    .weg { grid-row: 2; grid-column: 2; }
    summary { grid-template-columns: minmax(0, 1fr) auto; }
    .saeule { display: none; }
  }
</style>
