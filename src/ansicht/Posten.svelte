<script lang="ts">
  import { lager } from './lager.svelte';
  import { datum, mio } from './namen';
  import { HEBEL_KNOPF, HEBEL_WIE, hebelText, standText } from './hebel';
  import { heuteDran, probeBlatt, probeHebel, probeSteuer, wege, type Effekt as Wirkt } from './vorschau';
  import { DRUCK_AKKU, haushaltZu, VORLAGE_POSTEN } from '../regeln/etat';
  import { druckBlattGrund } from '../regeln/jahr';
  import Beschluss from './Beschluss.svelte';
  import { DRUCK } from '../regeln/jahr-daten';
  import { stecktSchon, aktiv, posten, steuer } from '../regeln/jahr-geld';
  import type { HebelId, PartnerId, Posten, Steuer } from '../regeln/jahr-typen';
  import Effekt from './Effekt.svelte';
  import Quellen from './Quellen.svelte';
  import Quelltext from './Quelltext.svelte';
  import { holz, papier } from './ton';
  let { art }: { art: 'subventionen' | 'steuern' } = $props();
  const reg = lager.reg;
  const z = $derived(lager.jahr!);
  const regiert = $derived(z.jahr.bund === 'regierung');
  let suche = $state('');
  let ordnung = $state<'betrag' | 'name' | 'aerger' | 'geaendert' | 'heute'>('betrag');
  const wert = (s: Posten) => (s.rechenwert ?? s.plan2011).bund ?? 0;
  const betrag = (s: Posten) => (s.spiel.hebel.length ? (s.art === 'umlage' ? 'über die Stromrechnung' : wert(s) ? mio(wert(s)) : 'keine Zahl') : 'keine Zahl für 2011');
  interface Zeile { id: string; name: string; zahl: number; text: string; aerger: number; such: string; neu: boolean }
  const zeilen = $derived<Zeile[]>(art === 'subventionen'
    ? reg.subventionen.map((s) => ({ id: s.id, name: s.name, zahl: s.art === 'neu' ? -1 : wert(s), text: s.art === 'neu' ? 'neu, erfunden' : betrag(s), aerger: Math.max(0, ...Object.values(s.spiel.gruppen).map((v) => -v)), neu: s.art === 'neu', such: [s.name, s.bekommt, s.dafuer, s.dagegen, ...Object.keys(s.spiel.gruppen).map((g) => reg.gruppen.find((x) => x.id === g)!.name)].join(' ') }))
    : reg.steuern.map((s) => ({ id: s.id, name: s.name, zahl: s.aufkommen2011 ?? 0, text: s.satz2011, aerger: Math.max(0, ...Object.values(s.gruppen).map((v) => -v)), neu: false, such: [s.name, s.satz2011, s.dafuer, s.dagegen].join(' ') })));
  const gefunden = $derived(zeilen.filter((x) => lager.text(x.such).toLowerCase().includes(suche.trim().toLowerCase())).sort((a, b) =>
    (ordnung === 'aerger' ? b.aerger - a.aerger : ordnung === 'geaendert' ? Number(!!aktiv(z.jahr, b.id)) - Number(!!aktiv(z.jahr, a.id)) : ordnung === 'heute' ? Number(heute(b.id)) - Number(heute(a.id)) : ordnung === 'betrag' ? b.zahl - a.zahl : 0) || a.name.localeCompare(b.name, 'de')));
  const dran = $derived(new Map(zeilen.map((x) => [x.id, wege(z, x.id).filter((w) => heuteDran(z, w.t.id)).length > 0])));
  const heute = (id: string) => !!dran.get(id);
  let wahl = $state<string | null>(null);
  const id = $derived(gefunden.some((x) => x.id === wahl) ? wahl! : gefunden[0]?.id);
  const s = $derived(id && art === 'subventionen' ? posten(reg, id)! : null);
  const st = $derived(id && art === 'steuern' ? steuer(reg, id)! : null);
  const v = $derived(id ? aktiv(z.jahr, id) : undefined);

  interface Knopf { k: string; name: string; hebel?: HebelId; um?: number; stufe?: number }
  const knoepfe = $derived<Knopf[]>(s ? s.spiel.hebel.flatMap((h) => reg.hebel.find((x) => x.id === h)!.um.map((um) => ({ k: h + um, name: HEBEL_KNOPF(h, um), hebel: h, um }))) : st ? st.stufen.map((x) => ({ k: 'st' + x.stufe, name: x.satz, stufe: x.stufe })) : []);
  let offen = $state('');
  const knopf = $derived(knoepfe.find((k) => k.k === offen) ?? knoepfe[0]);
  const e = $derived<Wirkt | string | null>(!knopf || !id ? null : knopf.hebel ? probeHebel(z, id, knopf.hebel, knopf.um!) : probeSteuer(z, id, knopf.stufe!));
  const rot = $derived<PartnerId[]>(!knopf ? [] : s ? (knopf.hebel === 'kuerzen' && knopf.um === 100 ? s.spiel.rote_linie : []) : knopf.stufe! >= 1 ? st!.rote_linie : []);
  const name = (p: PartnerId) => lager.text(reg.partner.find((x) => x.id === p)!.name);
  const w = $derived(id ? wege(z, id) : []);
  const noch = $derived(w.filter((x) => x.t.bis >= z.tag && !z.antworten[x.t.id]));
  const passt = (x: (typeof w)[number]) => x.hebel.some((h) => (knopf?.hebel ? h.hebel === knopf.hebel && h.um === knopf.um : knopf?.stufe !== undefined && h.stufe === knopf.stufe));
  const ART: Record<Posten['art'], string> = {
    finanzhilfe: 'Zuschuss: Geld aus der Kasse', steuer: 'Steuervorteil: Geld, das gar nicht erst hereinkommt', beides: 'Zuschuss und Steuervorteil zugleich', umlage: 'Läuft über die Stromrechnung, nicht über den Haushalt', neu: 'Gibt es 2011 nicht, erfunden fürs Spiel',
  };
  const herkunft = $derived(s ? (s.rechenwert?.herkunft ?? '') : ((st as Steuer | null)?.herkunft ?? ''));
  // ---------- Vorlage aus dem Regierungsteam ----------
  const en = $derived(lager.entwurf);
  const drin = $derived([
    ...(en.subvention ?? []).map((x) => ({ id: x.id, name: posten(reg, x.id)!.name, was: HEBEL_KNOPF(x.hebel, x.um ?? 100) })),
    ...(en.steuer ?? []).map((x) => ({ id: x.id, name: steuer(reg, x.id)!.name, was: steuer(reg, x.id)!.stufen.find((y) => y.stufe === x.stufe)!.satz })),
    ...(en.weg ?? []).map((x) => ({ id: x, name: (posten(reg, x) ?? steuer(reg, x))!.name, was: 'Zurücknehmen' })),
  ]);
  const vorlage = $derived(drin.length ? probeBlatt(z, en) : null);
  const ohne = (x: string) => ({ subvention: (en.subvention ?? []).filter((y) => y.id !== x), steuer: (en.steuer ?? []).filter((y) => y.id !== x), weg: (en.weg ?? []).filter((y) => y !== x) });
  function schreibe(x: string, wie: { hebel: HebelId; um: number } | { stufe: number } | 'weg') {
    const l = ohne(x);
    if (!drin.some((y) => y.id === x) && drin.length >= VORLAGE_POSTEN) return lager.sage(`In eine Vorlage passen ${VORLAGE_POSTEN} Posten. Beschließ erst diese.`);
    if (wie === 'weg') l.weg.push(x);
    else if ('hebel' in wie) l.subvention.push({ id: x, ...wie });
    else l.steuer.push({ id: x, ...wie });
    lager.entwurf = l;
    papier();
  }
  const nimmRaus = (x: string) => void (lager.entwurf = ohne(x));
  /** Genau so steht es schon auf dem Blatt */
  const gleich = $derived(!!v && !!knopf && (knopf.hebel ? v.hebel === knopf.hebel && v.um === knopf.um : v.stufe === knopf.stufe));
  const offenFuer2012 = $derived(regiert && !haushaltZu(z, reg));
  /** Geht „Weg damit“ mit einem Klick aus der Liste? */
  const ganz = (x: string) => art === 'subventionen' && offenFuer2012 && !!posten(reg, x)?.spiel.hebel.includes('kuerzen') && (aktiv(z.jahr, x)?.um !== 100 || aktiv(z.jahr, x)?.hebel !== 'kuerzen') && aktiv(z.jahr, x)?.stand !== 'beschlossen' && !stecktSchon(z.jahr, x);
  function beschliesse() {
    const n = drin.length;
    if (!lager.tue({ a: 'blatt', ...Object.fromEntries(Object.entries(en).filter(([, l]) => l?.length)) })) return;
    holz();
    lager.sage(n === 1 ? 'Beschlossen. Steht auf dem Blatt für 2012.' : `${n} Posten beschlossen. Stehen auf dem Blatt für 2012.`);
  }
  const druck = (um: 1 | -1) => (id ? druckBlattGrund(z, reg, id, um) : null);
  function druecke(um: 1 | -1) {
    if (id && lager.tue({ a: 'druck', posten: id, um })) { holz(); lager.sage('Das hat man in Berlin gehört.'); }
  }
  function lege(frage: string) {
    const g = lager.plan.includes(frage) ? null : lager.planeUm(frage);
    if (g) return lager.sage(g);
    papier();
    lager.sage('Steht im Tagesplan.');
  }
</script>

<div class="zwei">
  <div class="liste">
    <input type="search" placeholder={art === 'subventionen' ? 'Suchen: Kohle, Pendler, Dach' : 'Suchen: Tabak, Benzin, Erbe'} aria-label="Suchen" bind:value={suche} />
    <label>Zuerst <select bind:value={ordnung} aria-label="Sortieren">
      <option value="betrag">{art === 'subventionen' ? 'das meiste Geld' : 'die größte Steuer'}</option><option value="aerger">der meiste Ärger</option><option value="heute">heute zu entscheiden</option><option value="geaendert">schon geändert</option><option value="name">von A bis Z</option>
    </select></label>
    <p class="klein">{gefunden.length} von {zeilen.length}{art === 'subventionen' ? ', Anteil des Bundes im Jahr' : ', Satz im Jahr 2011'}</p>
    <div class="rollt">
      {#each gefunden as x (x.id)}
        <div class={['zeile', { an: x.id === id }]}><button class={['p', { an: x.id === id }]} aria-pressed={x.id === id} onclick={() => { wahl = x.id; offen = ''; }}>
          <b>{x.name}</b><span>{x.text}</span>{#if aktiv(z.jahr, x.id)}<em>{hebelText(aktiv(z.jahr, x.id)!)}</em>{/if}{#if heute(x.id)}<em class="jetzt">heute zu entscheiden</em>{/if}
        </button>{#if drin.some((y) => y.id === x.id)}<button class="fort raus" onclick={() => nimmRaus(x.id)} aria-label="{x.name}: aus der Vorlage nehmen">In der Vorlage ✕</button>{:else if ganz(x.id)}<button class="fort" onclick={() => { wahl = x.id; offen = ''; schreibe(x.id, { hebel: 'kuerzen', um: 100 }); }} aria-label="{x.name}: ganz streichen">Weg damit</button>{/if}</div>
      {:else}<p>Nichts gefunden.</p>{/each}
    </div>
  </div>

  {#if id}
    <div class="einzeln">
      <h3>{s?.name ?? st?.name}</h3>
      {#if s}
        <p class="zahl">{#if s.art === 'umlage' || !s.spiel.hebel.length}{ART[s.art]}{:else}{mio(wert(s))} im Jahr vom Bund{(s.rechenwert ?? s.plan2011).gesamt && (s.rechenwert ?? s.plan2011).gesamt! > wert(s) ? `, ${mio((s.rechenwert ?? s.plan2011).gesamt!)} mit Ländern und Gemeinden` : ''}{/if}</p>
        {#if s.art !== 'umlage' && s.spiel.hebel.length}<p class="klein">{ART[s.art]}</p>{/if}
        <p><b>Wer es bekommt:</b> <Quelltext text={s.bekommt} /></p>
      {:else if st}
        <p class="zahl">{st.satz2011}</p>
        {#if st.aufkommen2011}<p class="klein">Brachte 2011 {mio(st.aufkommen2011)}{st.bund2011 !== undefined ? `, davon ${mio(st.bund2011)} für den Bund` : ''}.</p>{/if}
      {/if}
      <div class="seiten">
        <div class="da"><b>Dafür</b> <Quelltext text={(s ?? st)!.dafuer} /></div>
        <div class="ge"><b>Dagegen</b> <Quelltext text={(s ?? st)!.dagegen} /></div>
      </div>
      {#if s}<p><b>Urteil von außen:</b> {#if s.bewertung}<Quelltext text={s.bewertung} />{:else}Keins gefunden.{/if}</p>{/if}
      {#if s?.hinweis}<p class="klein"><Quelltext text={s.hinweis} /></p>{/if}
      <p class="klein">{#if herkunft}<Quelltext text={herkunft} />.{' '}{/if}Quellen: {#if (s ?? st)!.quellen.length}<Quellen ids={(s ?? st)!.quellen} />{:else}keine, Spielannahme{/if}</p>

      {#if v}<p class="stand"><b>Dein Stand:</b> {hebelText(v)}. {standText(v, name)}</p>{/if}
      {#if knopf}
        <h4>{regiert ? 'Was willst du damit machen?' : 'Was wäre, wenn die Regierung das täte?'}</h4>
        <div class="hebel" role="group" aria-label="Hebel">
          {#each knoepfe as k (k.k)}<button class={{ an: k.k === knopf.k }} aria-pressed={k.k === knopf.k} onclick={() => (offen = k.k)}>{k.name}</button>{/each}
        </div>
        {#if knopf.hebel}<p class="klein wie">{HEBEL_WIE[knopf.hebel]}</p>{/if}
        {#if typeof e === 'string'}<p>{e}</p>
        {:else if e}
          {#each rot as p (p)}<p class="linie">Rote Linie von {name(p)}: {z.jahr.regiert.includes(p) ? 'Das gibt sofort Krach in der Koalition.' : 'Diese Partei hilft dir danach zwei Monate nicht.'}</p>{/each}
          <Effekt {e} />
          {#if s?.spiel.gericht && knopf.hebel === 'kuerzen'}<p class="klein">{knopf.um === 100 ? 'Ohne Übergang ganz gestrichen, kann ein Gericht das wieder aufheben.' : 'Bei großem Ärger wird geklagt. Mit Übergang hat die Klage keinen Erfolg.'}</p>{/if}
          {#if s && knopf.hebel !== 'ausbauen'}<p class="klein">Melden wird sich: {s.spiel.meldet.wer}.</p>{/if}
        {/if}
        {#if regiert}
          <div class="tun">
            {#if drin.some((y) => y.id === id)}<p><b>Liegt in deiner Vorlage.</b> Unten beschließt du sie.</p>
            {:else if v?.stand === 'beschlossen'}<p>Das hat der Bundestag schon beschlossen.</p>
            {:else if !offenFuer2012}<p>Die letzte Runde ist vorbei, am Haushalt 2012 ändert niemand mehr etwas.</p>
            {:else if gleich}<p>So steht es schon in deinen Vorhaben.</p>
            {:else if typeof e !== 'string'}<button class="knopf rein" onclick={() => schreibe(id, knopf.hebel ? { hebel: knopf.hebel, um: knopf.um! } : { stufe: knopf.stufe! })}>In die Vorlage: {knopf.name}</button>{/if}
            {#if v && offenFuer2012 && ['vorhaben', 'entwurf'].includes(v.stand) && !drin.some((y) => y.id === id)}<button class="knopf hell" onclick={() => schreibe(id, 'weg')}>Zurücknehmen</button>{/if}
          </div>
        {:else}
          <div class="tun druck">
            <p><b>Du regierst nicht, aber du kannst laut werden.</b> Ab {DRUCK.ab} Punkten gibt die Regierung im Juli oder November nach. Stand: {Math.abs(z.jahr.druck[id] ?? 0)}{z.jahr.druck[id] ? (z.jahr.druck[id]! < 0 ? ' für weniger' : ' für mehr') : ''}.</p>
            {#each [[-1, st ? 'Senken fordern' : 'Weniger davon fordern'], [1, st ? 'Erhöhen fordern' : s?.art === 'neu' ? 'Einführen fordern' : 'Mehr davon fordern']] as const as [um, wort] (um)}<button class="knopf" disabled={!!druck(um)} onclick={() => druecke(um)}>{wort}<small>{DRUCK_AKKU} Akku, einmal am Tag</small></button>{/each}
            {#if druck(-1) && druck(1)}<p class="klein">{druck(-1)}.</p>{/if}
          </div>
        {/if}
        {#if noch.length}<div class="weg">
          {#each noch as x (x.t.id)}
            {const da = $derived(heuteDran(z, x.t.id))}
            <p>{#if da}<button class="knopf" onclick={() => lege(x.t.id)} disabled={lager.plan.includes(x.t.id)}>{lager.plan.includes(x.t.id) ? 'Steht im Plan' : 'Termin in den Plan'}</button>{/if}
              <span><b>{da ? `Heute in ${x.t.ort}` : x.t.von > z.tag ? `Ab ${datum(x.t.von).tag} in ${x.t.ort}` : `Bis ${datum(x.t.bis).tag} in ${x.t.ort}`}:</b> {lager.text(x.t.titel)}. {passt(x) ? 'Dort geht genau das.' : x.hebel.some((h) => h.druck) ? 'Dort kannst du Druck machen.' : 'Dort geht etwas anderes: ' + [...new Set(x.hebel.map((h) => (h.hebel ? HEBEL_KNOPF(h.hebel, h.um!) : (st?.stufen.find((y) => y.stufe === h.stufe)?.satz ?? ''))))].join(', ') + '.'}</span></p>
          {/each}
        </div>{/if}
        <p class="klein">Zahlen hinter Gruppen und Parteien: Zufriedenheit auf einer Skala bis 100. Alle Folgen sind Spielannahmen, gerechnet aus den Beträgen oben.</p>
      {:else}<p class="stand">Hier drehst du über die Steuer „7 statt 19 Prozent“. <button class="link" onclick={() => (lager.blatt = 'steuern')}>Zu den Steuern</button></p>{/if}
    </div>
  {/if}
</div>
{#if vorlage}
  <Beschluss titel={drin.length === 1 ? 'Deine Vorlage: ein Posten' : `Deine Vorlage: ${drin.length} Posten`} akku={vorlage.akku} grund={vorlage.grund} los={beschliesse} leeren={() => (lager.entwurf = {})}>
    <p class="drin">{#each drin as x (x.id)}<button onclick={() => nimmRaus(x.id)} aria-label="{x.name}: aus der Vorlage nehmen">{x.name}: <b>{x.was}</b> ✕</button>{/each}</p>
    {#if vorlage.e}<Effekt e={vorlage.e} zeile />{/if}
  </Beschluss>
{/if}

<style>
  .zwei { display: grid; grid-template-columns: 21rem minmax(0, 1fr); gap: 1.6rem; flex: 1; min-height: 0; }
  @container (max-width: 46rem) { .zwei { grid-template-columns: 14.5rem minmax(0, 1fr); gap: 1rem; } .seiten { grid-template-columns: 1fr !important; } }
  .liste { display: flex; flex-direction: column; min-height: 0; }
  input, select { background: #fff; border: 2px solid #cfc8b4; border-radius: 3px; padding: 0.4rem 0.6rem; }
  input { width: 100%; }
  label { display: flex; align-items: center; gap: 0.6rem; margin: 0.45rem 0 0.35rem; font-weight: 600; }
  select { flex: 1; }
  .rollt { flex: 1; min-height: 0; overflow: auto; scrollbar-width: thin; margin-top: 0.4rem; border-top: 2px solid var(--holz); padding: 3px 0.3rem 3px 3px; }
  .zeile { display: flex; align-items: center; gap: 0.4rem; border-bottom: 2px solid var(--holz); padding-right: 0.4rem; }
  .zeile.an { background: var(--tinte); }
  .fort { flex: none; border: 2px solid var(--rot); color: var(--rot); background: #fff; font-weight: 600; font-size: 0.85rem; border-radius: 3px; padding: 0.15rem 0.45rem; }
  .fort:hover { background: var(--rot); color: #fff; }
  .raus { background: #fff3c4; border-color: var(--tinte); color: var(--tinte); max-width: 6rem; line-height: 1.1; }
  .raus:hover { background: #ffe58a; color: var(--tinte); }
  .p { display: block; flex: 1; min-width: 0; padding: 0.4rem 0.6rem; line-height: 1.25; }
  .p b { display: block; font-weight: 600; }
  .p span { font-size: 0.9rem; color: var(--leise); }
  .p em { display: block; width: max-content; max-width: 100%; margin-top: 0.15rem; font-style: normal; font-weight: 600; font-size: 0.85rem; background: #dfe9f3; padding: 0.05rem 0.45rem; border-radius: 2px; color: var(--tinte); }
  .p .jetzt { background: #ffe58a; }
  .p:hover { background: #f7efdb; }
  .p.an { background: var(--tinte); color: #fff; }
  .p.an span { color: #d6dde4; }
  .einzeln { overflow: auto; scrollbar-width: thin; min-height: 0; padding-right: 0.6rem; }
  h3 { font-size: 1.8rem; line-height: 1.1; }
  h4 { font-size: 1.12rem; margin: 1rem 0 0.4rem; border-top: 2px solid var(--holz); padding-top: 0.8rem; }
  .zahl { font-size: 1.2rem; font-weight: 700; }
  p { line-height: 1.38; margin-top: 0.35rem; }
  .seiten { display: grid; grid-template-columns: 1fr 1fr; gap: 0.8rem; margin: 0.7rem 0; }
  .seiten div { padding: 0.55rem 0.8rem; line-height: 1.36; border-radius: 3px; }
  .seiten b { display: block; }
  .da { background: #e4f0e5; }
  .ge { background: #f9e6df; }
  .stand { background: #dfe9f3; padding: 0.5rem 0.8rem; border-radius: 3px; }
  .hebel { display: flex; flex-wrap: wrap; gap: 0.35rem; }
  .hebel button { border: 2px solid var(--tinte); border-radius: 3px; padding: 0.35rem 0.75rem; font-weight: 600; background: #fff; }
  .hebel button:hover { background: #fff6d6; }
  .hebel .an { background: var(--tinte) !important; color: #fff; }
  .wie { margin-bottom: 0.5rem; }
  .linie { margin: 0 0 0.5rem; padding: 0.4rem 0.7rem; background: var(--rot); color: #fff; font-weight: 600; border-radius: 3px; }
  .weg { margin-top: 0.8rem; background: var(--holz); border-radius: 3px; padding: 0.35rem 0.9rem 0.7rem; }
  .weg p { display: flex; gap: 0.8rem; align-items: center; }
  .weg .knopf { flex: none; padding: 0.4rem 0.8rem; }
  .link { text-decoration: underline; font-weight: 600; }
  .tun { display: flex; flex-wrap: wrap; gap: 0.6rem; align-items: center; margin-top: 0.9rem; }
  .tun p { margin: 0; flex: 1 1 100%; }
  .rein { background: var(--rot); }
  .rein:hover { background: #a52f1a !important; }
  .druck .knopf small { display: block; font-weight: 500; font-size: 0.82rem; }
  .drin { display: flex; flex-wrap: wrap; gap: 0.3rem; margin: 0 0 0.3rem; }
  .drin button { background: #fff; border: 2px solid #cfc8b4; border-radius: 3px; padding: 0.05rem 0.5rem; font-size: 0.92rem; }
  .drin button:hover { border-color: var(--rot); }
</style>
