/**
 * Was gerade auf dem Bildschirm liegt, als Text für den Testzettel: Das Foto zeigt nur den Tisch.
 * Nur Namen und Maße der Flächen, keine Inhalte. Sonst stünde darin, welcher Partei man sich nah fühlt.
 */
export function aufbau(): string {
  const flaechen = [...document.querySelectorAll<HTMLElement>('header > *, header ~ *, .laedt, .meldung')].flatMap((e) => {
    const r = e.getBoundingClientRect(), n = [...e.classList].filter((c) => !c.startsWith('svelte-')).join('.') || e.tagName.toLowerCase();
    if (!r.width || !r.height || n.startsWith('schleier.oben')) return [];
    return [{ n, l: Math.round(r.left), o: Math.round(r.top), r: Math.round(r.right), u: Math.round(r.bottom), lang: e.scrollHeight > e.clientHeight + 2 ? `, Inhalt ${e.scrollHeight} hoch` : '' }];
  });
  const zeilen = flaechen.map((f) => `${f.n}: ${f.l},${f.o} bis ${f.r},${f.u}${f.lang}${f.l < 0 || f.o < 0 || f.r > innerWidth || f.u > innerHeight ? ', ragt hinaus' : ''}`);
  const quer = flaechen.flatMap((a, i) => flaechen.slice(i + 1).filter((b) => a.l < b.r && b.l < a.r && a.o < b.u && b.o < a.u).map((b) => `${a.n} / ${b.n}`));
  return [...zeilen, `überdeckt sich: ${quer.join(', ') || 'nichts'}`].join('\n');
}
