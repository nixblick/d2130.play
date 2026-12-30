<script lang="ts">
  import { falle } from './falle';
  import { lager } from './lager.svelte';
  import { inhalteJahr } from '../inhalte';
  import { aktiv, posten } from '../regeln/jahr-geld';
  import type { JahrAktion, PartnerId, WunschAntwort } from '../regeln/jahr-typen';
  import { hebelText } from './hebel';
  import { probe } from './vorschau';
  import Halt from './Halt.svelte';
  import Effekt from './Effekt.svelte';
  import { holz } from './ton';
  /** Morgens im Regierungsteam: Die Partner wollen etwas, und wer Ärger hat, droht. Eins nach dem anderen */
  const reg = inhalteJahr.jahr!;
  const z = $derived(lager.jahr!), j = $derived(z.jahr);
  const w = $derived(j.ausschuss?.wuensche.find((x) => !x.antwort));
  const d = $derived(w ? undefined : j.drohungen[0]);
  const p = $derived(d ? posten(reg, d.posten)! : null), v = $derived(d ? aktiv(j, d.posten) : undefined);
  const name = (id: PartnerId) => lager.text(reg.partner.find((x) => x.id === id)!.name);
  const zahl = $derived(j.ausschuss ? j.ausschuss.wuensche.filter((x) => x.antwort).length + 1 : 0);
  interface Wahl { t: string; f: string; a: JahrAktion }
  const wahl = $derived<Wahl[]>(w ? ([['erfuellen', 'Erfüllen', 'Der Wunsch kommt aufs Blatt.'], ['verschieben', 'Verschieben', 'Nicht jetzt. Ein bisschen Ärger.'], ['ablehnen', 'Ablehnen', j.krach[w.partner]?.rot && w.partner !== j.regiert[0] ? 'Nach der roten Linie auch noch ein Nein: Dann geht der Partner sofort.' : 'Klare Kante, klarer Ärger.']] as [WunschAntwort, string, string][]).map(([antwort, t, f]) => ({ t, f, a: { a: 'wunsch', partner: w.partner, antwort } }))
    : d ? ([['nachgeben', 'Nachgeben', 'Der Schnitt wird nur halb so groß.'], ['bedingung', 'Bedingung stellen', 'Geld ja, aber nur gegen eine Gegenleistung.'], ['hart', 'Hart bleiben', 'Du nimmst es darauf an.']] as ['nachgeben' | 'bedingung' | 'hart', string, string][]).map(([x, t, f]) => ({ t, f, a: { a: 'drohung', posten: d.posten, wahl: x } })) : []);
  function tu(a: JahrAktion) {
    holz();
    lager.tue(a);
  }
  function taste(e: KeyboardEvent) {
    if (e.repeat || lager.davor) return;
    const x = wahl[Number(e.key) - 1];
    if (x) tu(x.a);
  }
</script>

<svelte:window onkeydown={taste} />
<div class="schleier fest">
  <div class="blatt" role="dialog" aria-label={w ? 'Koalitionsausschuss' : 'Eine Drohung'} {@attach falle}>
    {#if w}
      <p class="klein">Wunsch {zahl} von {j.ausschuss!.wuensche.length}</p>
      <h2>Koalitionsausschuss</h2>
      <p>Die Spitzen der Partner sitzen am Tisch. Jeder hat einen Wunsch.</p>
      <div class="halt"><Halt p={w.partner} /></div>
      <p class="satz">{name(w.partner)}: „{lager.text(w.text)}.“</p>
    {:else if d && p}
      <h2>Dann eben woanders</h2>
      <p class="satz">Bleibt es dabei, geht die Arbeit in ein anderes Land.</p>
      <p>Es meldet sich: {p.spiel.meldet.wer}. Es geht um: {p.name}{v ? `, ${hebelText(v).toLowerCase()}` : ''}. {lager.text(p.dafuer)}</p>
    {/if}
    {#key w ?? d}{#each wahl as x, i (x.t)}
      {const e = $derived(probe(z, x.a))}
      <button class="antwort" data-id={(x.a as { antwort?: string; wahl?: string }).antwort ?? (x.a as { wahl?: string }).wahl} onclick={() => tu(x.a)}><b>{i + 1}. {x.t}</b><small>{x.f}</small>{#if e}<Effekt {e} zeile />{/if}</button>
    {/each}{/key}
    <button class="spaeter" onclick={() => (lager.vertagt = true)}>Erst die Lage ansehen</button>
    <p class="klein">Beginnst du den Tag ohne Antwort, heißt das {w ? '„verschieben“' : '„hart bleiben“'}. Bis dahin findest du die Forderungen oben unter „Koalition“.</p>
  </div>
</div>

<style>
  .fest { position: fixed; }
  .blatt { width: 44rem; max-width: calc(100vw - 25rem); padding: 1.5rem 1.8rem; max-height: calc(100vh - 3rem); }
  h2 { font-size: 1.9rem; line-height: 1.1; margin-bottom: 0.4rem; }
  p { line-height: 1.38; }
  .halt { margin: 0.8rem 0; }
  .satz { font-size: 1.35rem; font-weight: 600; line-height: 1.28; margin: 0.6rem 0; }
  .antwort { display: grid; gap: 0.2rem; width: 100%; border: 2px solid var(--tinte); border-radius: 4px; background: #fff; padding: 0.6rem 0.9rem; margin-top: 0.55rem; }
  .antwort:hover { background: #fff6d6; }
  .antwort b { font-size: 1.1rem; }
  .antwort small { color: var(--leise); font-size: 0.96rem; }
  .spaeter { text-decoration: underline; font-weight: 600; margin: 0.9rem 0 0.4rem; }
</style>
