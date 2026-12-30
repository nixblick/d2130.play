<script lang="ts">
  import { falle } from './falle';
  import { lager } from './lager.svelte';
  import { LAND_NAME, mio, mrd } from './namen';
  import { passenderKredit, probeEtat, vergleiche } from './vorschau';
  import { etatStand } from '../regeln/etat';
  import type { Regler, Zahlen } from '../regeln/jahr-typen';
  import { holz } from './ton';
  /** Einfach spielen: drei Regler statt vierzig, je drei Knöpfe. Was übrig bleibt, zahlt Schulden ab, was fehlt, leiht die Bank */
  const z = $derived(lager.jahr!);
  const ebene = $derived(lager.amt?.land ?? 'bund');
  const etat = $derived(lager.reg.etats[ebene]);
  const WAS = $derived<[id: string, frage: string][]>(ebene === 'bund' ? [['bildung', 'Geld für Bildung und Forschung'], ['umwelt', 'Geld für die Umwelt'], ['boersen', 'Steuer auf Börsengeschäfte']] : [['schulen', 'Geld für Schulen'], ['sonnenwind', 'Geld für Sonne und Wind'], ['grunderwerb', 'Steuer beim Hauskauf']]);
  const zeilen = $derived(WAS.flatMap(([id, frage]) => { const p: Regler | undefined = [...etat.posten, ...etat.einnahmen].find((x) => x.id === id); return p?.stufen ? [{ p, frage }] : []; }));
  let plan = $state<Zahlen>({});
  /** Zwei Stufen nach unten oder oben, damit man etwas merkt */
  const knoepfe = (p: Regler) => {
    const s = p.stufen!, n = s.indexOf(0);
    return [...(n > 0 ? [['Weniger', s[Math.max(0, n - 2)]!] as const] : []), ['Wie in echt', 0] as const, ['Mehr', s[Math.min(s.length - 1, n + 2)]!] as const];
  };
  const steht = (p: Regler) => plan[p.id] ?? etatStand(z, ebene, p.id);
  const neu = $derived(Object.fromEntries(Object.entries(plan).filter(([id, v]) => etatStand(z, ebene, id) !== v)));
  const land = $derived(ebene === 'bund' ? null : z.jahr.land[ebene]), bank = $derived(etat.schulden.kredit);
  const geld = $derived(Object.keys(neu).length ? probeEtat(z, ebene, neu).geld : 0);
  const kredit = $derived(land && bank && geld ? passenderKredit(land.kasse + geld, land.kredit, bank) : undefined);
  const probe = $derived(geld ? probeEtat(z, ebene, neu, kredit === land?.kredit ? undefined : kredit) : null);
  const krach = $derived(probe?.danach ? vergleiche(z, probe.danach).krach : []);
  const tilgt = $derived(land && kredit !== undefined ? land.kredit - kredit : 0);
  const geldwort = (n: number) => (n >= 1000 ? mrd(n) : mio(n));
  const zu = () => (lager.blatt = null);
  function los() {
    if (!lager.tue({ a: 'etat', ebene, plan: neu, ...(kredit !== undefined && kredit !== land?.kredit && { kredit }) })) return;
    holz();
    zu();
    lager.sage('Beschlossen.');
  }
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && !lager.menue && !lager.testzettel && zu()} />
<div class="schleier hoch">
  <div class="blatt" role="dialog" aria-label="Das Geld" {@attach falle}>
    <h2>{ebene === 'bund' ? 'Das Geld des Bundes' : `Das Geld von ${LAND_NAME[ebene]}`}</h2>
    {#each zeilen as { p, frage } (p.id)}
      <div class="z" role="group" aria-label={frage} data-regler={p.id}><b>{frage}</b>
        <span>{#each knoepfe(p) as [name, v] (name)}<button class={{ an: steht(p) === v }} aria-pressed={steht(p) === v} onclick={() => (plan = { ...plan, [p.id]: v })}>{name}</button>{/each}</span></div>
    {/each}
    <p class="satz" role="status">{#if probe?.grund}{probe.grund}.{:else if geld > 0}Das bringt {geldwort(geld)}. {tilgt > 0 ? `Damit zahlst du ${geldwort(tilgt)} Schulden ab.` : 'So viel fehlt weniger.'}{:else if geld < 0}Das kostet {geldwort(-geld)}. {ebene === 'bund' ? 'So viel mehr Schulden macht der Bund.' : tilgt < 0 ? `Die Bank leiht dir ${geldwort(-tilgt)}.` : 'Das ist noch in der Kasse.'}{:else}Was möchtest du ändern?{/if}{#each krach as m, i (i)}<b>Vorsicht: {lager.text(m.text)}.</b>{/each}</p>
    <div class="unten">
      <button class="alles" onclick={() => (lager.blatt = ebene === 'bund' ? 'haushalt' : 'land')}>Alle Regler zeigen</button>
      <button class="knopf hell" onclick={zu}>Schließen</button>
      <button class="knopf" disabled={!probe?.danach} onclick={los}>So machen wir es</button>
    </div>
  </div>
</div>

<style>
  .hoch { position: fixed; z-index: 29; }
  .blatt { width: 44rem; padding: 1.8rem 2rem 1.6rem; }
  h2 { font-size: 2rem; line-height: 1.1; margin-bottom: 1rem; }
  .z { display: grid; grid-template-columns: 1fr auto; gap: 1rem; align-items: center; border-top: 2px solid var(--holz); padding: 0.8rem 0; }
  .z b { font-size: 1.15rem; }
  .z span { display: flex; gap: 0.35rem; }
  .z button { background: #fff; border: 2px solid #cfc8b4; border-radius: 4px; padding: 0.5rem 0.9rem; font-weight: 600; }
  .z button:hover { border-color: var(--tinte); }
  .z .an { background: var(--tinte) !important; border-color: var(--tinte); color: #fff; }
  .satz { background: var(--holz); border-radius: 3px; padding: 0.7rem 1rem; font-size: 1.15rem; margin-top: 0.4rem; min-height: 4.4rem; display: grid; align-items: center; }
  .satz b { color: #9a2a14; }
  .unten { display: flex; gap: 0.7rem; margin-top: 1.2rem; align-items: center; }
  .alles { margin-right: auto; text-decoration: underline; }
</style>
