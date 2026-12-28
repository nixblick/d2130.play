/**
 * Bild von allem, was gerade zu sehen ist: erst der Tisch, darüber die Oberfläche, die der Browser aus einer Kopie der Seite
 * malt. Ohne Bibliothek und ohne Nachfrage des Browsers. Klappt die Oberfläche nicht, bleibt das Bild vom Tisch.
 */
const lade = (src: string) => new Promise<HTMLImageElement>((gut, schlecht) => {
  const b = new Image();
  b.onload = () => gut(b);
  b.onerror = schlecht;
  b.src = src;
});
const alsDaten = (b: Blob) => new Promise<string>((gut, schlecht) => {
  const l = new FileReader();
  l.onload = () => gut(l.result as string);
  l.onerror = schlecht;
  l.readAsDataURL(b);
});

/** Alle Regeln der Seite, die Schriften gleich mit darin: Ein Bild darf nichts nachladen */
async function stil(): Promise<string> {
  const teile = [...document.styleSheets].flatMap((s) => [...s.cssRules].map((r) => ({ r, basis: s.href ?? document.baseURI })));
  return (await Promise.all(teile.map(async ({ r, basis }) => {
    const datei = r instanceof CSSFontFaceRule && /url\("?([^")]+)"?\)/.exec(r.cssText)?.[1];
    return datei ? r.cssText.replace(datei, await alsDaten(await (await fetch(new URL(datei, basis))).blob())) : r.cssText;
  }))).join('\n');
}

function kopie(): HTMLElement {
  const k = document.body.cloneNode(true) as HTMLElement;
  const echt = [...document.body.querySelectorAll<HTMLElement>('*')];
  [...k.querySelectorAll<HTMLElement>('*')].forEach((e, i) => {
    const o = echt[i]!;
    // Beides steht nur im laufenden Dokument, nicht in der Kopie
    if (o instanceof HTMLInputElement && o.checked) e.setAttribute('checked', '');
    if (o.scrollTop && e.firstElementChild) (e.firstElementChild as HTMLElement).style.marginTop = `-${o.scrollTop}px`;
    // Welcher Partei man sich nah fühlt, geht niemanden etwas an. Was sie sonst verrät, trägt die Klasse „privat“
    e.classList.remove('mein');
  });
  k.querySelectorAll('canvas, script, .nicht-im-bild').forEach((e) => e.remove());
  return k;
}

export async function bildschirmfoto(tisch: string | undefined): Promise<string | null> {
  const b = innerWidth, h = innerHeight, mass = Math.min(1, 1600 / b);
  const flaeche = Object.assign(document.createElement('canvas'), { width: Math.round(b * mass), height: Math.round(h * mass) });
  const s = flaeche.getContext('2d')!;
  s.scale(mass, mass);
  const oben = kopie();
  const wurzel = document.documentElement;
  try {
    s.fillStyle = '#4a3a2c';
    s.fillRect(0, 0, b, h);
    if (tisch) s.drawImage(await lade(tisch), 0, 0, b, h);
    const regeln = document.createElement('style');
    regeln.textContent = `${await stil()}\nbody { background: none !important; width: ${b}px; height: ${h}px; }\n.privat { display: none !important; }\n*, *::before, *::after { animation: none !important; transition: none !important; }`;
    oben.prepend(regeln);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${b}" height="${h}" style="${wurzel.style.cssText.replace(/"/g, "'")};font-size:${getComputedStyle(wurzel).fontSize}"><foreignObject width="100%" height="100%">${new XMLSerializer().serializeToString(oben)}</foreignObject></svg>`;
    s.drawImage(await lade(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`), 0, 0, b, h);
    return flaeche.toDataURL('image/jpeg', 0.75);
  } catch {
    return tisch ?? null;
  }
}
