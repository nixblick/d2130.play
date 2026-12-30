<script lang="ts">
  import { inhalteJahr } from '../inhalte';
  let { ids }: { ids: string[] } = $props();
  const l = $derived([...new Set(ids)].flatMap((id) => inhalteJahr.quellen.find((x) => x.id === id) ?? []));
  /** Zwei Berichte vom selben Haus: Dann steht da, welcher */
  const name = (q: (typeof l)[number]) => (l.filter((x) => x.herausgeber === q.herausgeber).length > 1 ? q.titel.split(/[,:(]/)[0]!.trim() : q.herausgeber.split(';')[0]!);
</script>

{#each l as q, i (q.id)}{i ? ', ' : ''}<a href={q.link} target="_blank" rel="noopener noreferrer" title="{q.titel}, {q.datum}, abgerufen {q.abruf}">{name(q)}</a>{/each}
