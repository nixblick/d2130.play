/** Liegen mehrere Fenster übereinander, gilt das zuletzt geöffnete */
const stapel: HTMLElement[] = [];

/** Hält den Fokus in einem Dialog und gibt ihn danach dahin zurück, wo er war. Benutzung: {@attach falle} */
export function falle(e: HTMLElement) {
  const vorher = document.activeElement as HTMLElement | null;
  const alle = () => [...e.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea, [tabindex="0"]')].filter((x) => !x.hasAttribute('disabled') && x.offsetParent);
  e.tabIndex = -1;
  if (!e.contains(document.activeElement)) e.focus();
  const taste = (t: KeyboardEvent) => {
    if (t.key !== 'Tab' || stapel.at(-1) !== e) return;
    const l = alle(), jetzt = document.activeElement, erstes = l[0], letztes = l.at(-1);
    if (!erstes || !letztes) t.preventDefault();
    // Nach einem Klick daneben ist der Fokus draußen, dann holt Tab ihn zurück
    else if (!e.contains(jetzt)) { t.preventDefault(); (t.shiftKey ? letztes : erstes).focus(); }
    else if (t.shiftKey && (jetzt === erstes || jetzt === e)) { t.preventDefault(); letztes.focus(); }
    else if (!t.shiftKey && jetzt === letztes) { t.preventDefault(); erstes.focus(); }
  };
  stapel.push(e);
  document.addEventListener('keydown', taste);
  return () => {
    stapel.splice(stapel.indexOf(e), 1);
    document.removeEventListener('keydown', taste);
    if (vorher?.isConnected) vorher.focus();
  };
}
