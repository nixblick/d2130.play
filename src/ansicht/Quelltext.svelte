<script lang="ts">
  import { inhalteJahr } from '../inhalte';
  import { lager } from './lager.svelte';
  /** Text aus den Registern: Kennungen in eckigen Klammern werden zu Links, Kürzel zu Wörtern, {farben} zu Parteinamen */
  let { text }: { text: string } = $props();
  const WORT: [RegExp, string][] = [
    [/ \(belegt\)/g, ''], [/\bUBA\b/g, 'Umweltbundesamt'], [/^FiFo (rot|gelb|grün)/, 'Gutachten von 2009, Ampel $1'], [/^Kiel:/, 'Institut für Weltwirtschaft in Kiel:'], [/\bKiel für 2011/, 'Kieler Institut für 2011'],
    [/\bDas DIW\b/g, 'Ein Berliner Wirtschaftsinstitut'], [/\bLaut DIW\b/g, 'Laut einem Berliner Wirtschaftsinstitut'], [/^gut\. /, 'Gut. '], [/\bCO2\b/g, 'CO₂'],
  ];
  const teile = $derived(WORT.reduce((t, [a, b]) => t.replace(a, b), lager.text(text)).replace(/^\p{Ll}/u, (b) => b.toUpperCase()).split(/(\s*\[[a-z0-9_, ]+\])/).map((t) => {
    const m = /^\s*\[([a-z0-9_, ]+)\]$/.exec(t);
    return m ? { q: m[1]!.split(', ').flatMap((id) => inhalteJahr.quellen.find((x) => x.id === id) ?? []) } : { t };
  }));
</script>

{#each teile as t, i (i)}{#if t.q}{#each t.q as q (q.id)}<sup><a href={q.link} target="_blank" rel="noopener noreferrer" title="{q.herausgeber}: {q.titel}, {q.datum}" aria-label="Quelle: {q.herausgeber}">Q</a></sup>{/each}{:else}{t.t}{/if}{/each}

<style>
  sup { font-size: 0.72em; margin-left: 0.12em; }
  a { font-weight: 700; }
</style>
