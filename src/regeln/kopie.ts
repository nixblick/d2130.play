/**
 * Kopiert einen Spielstand. Er besteht nur aus Zahlen, Texten, Listen und einfachen Objekten, dafür ist structuredClone unnötig langsam:
 * Es kostete beim Nachspielen zwei Drittel der ganzen Zeit.
 */
export function kopie<X>(x: X): X {
  if (Array.isArray(x)) return x.map(kopie) as X;
  if (!x || typeof x !== 'object') return x;
  const y: Record<string, unknown> = {};
  for (const k in x) y[k] = kopie(x[k]);
  return y as X;
}
