/** Kleine Geräusche, im Browser erzeugt. Es wird keine Tondatei geladen. */
let ctx: AudioContext | null = null;
export const ton = { an: false };
function klang(f: number, dauer: number, laut: number, art: OscillatorType = 'sine', nach = 0, bis = f) {
  if (!ton.an) return;
  ctx ??= new AudioContext();
  const t = ctx.currentTime + nach, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = art;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(laut, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dauer + 0.02);
}
export const papier = () => { klang(900, 0.05, 0.03, 'triangle', 0, 300); klang(1500, 0.04, 0.02, 'triangle', 0.03, 500); };
export const holz = () => klang(220, 0.09, 0.09, 'triangle', 0, 140);
export const brummt = () => { klang(95, 0.16, 0.05, 'square'); klang(95, 0.16, 0.05, 'square', 0.22); };
export const glocke = () => { klang(660, 0.5, 0.05); klang(990, 0.6, 0.03, 'sine', 0.08); };
