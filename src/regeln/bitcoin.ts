import type { JZ } from './jahr-kern';
import { melde } from './jahr-kern';
import type { EtatEbene, JahrAktion, JahrRegister } from './jahr-typen';
import { kopie } from './kopie';
import { regiertLand } from './land';
import { grenze, istStill } from './spiel';

/**
 * Der Scherz mit der Kaffeekasse: Wer regiert, darf sie einmal in Bitcoin stecken. Der Kurs ist echt, alles andere SPIELANNAHME.
 * Im Haushalt zählt nichts davon, denn dort steht alles in Millionen. Eine andere Kryptowährung gibt es im Spiel nicht.
 */
export const BITCOIN_KOSTET = { rueckhalt: 2, beliebt: 2 };
/** Euro-Cent je Bitcoin im Monat dieses Tages */
export const kurs = (reg: JahrRegister, tag: string) => reg.geld.bitcoin.monate[tag.slice(5, 7)]!;
/** Ganze Euro, die der Vorrat bei diesem Kurs wert ist */
export const bitcoinWert = (muenzen: number, cent: number) => Math.floor((muenzen * cent) / 1e5);
const regiert = (z: JZ, ebene: EtatEbene) => (ebene === 'bund' ? z.jahr.bund === 'regierung' : regiertLand(z) === ebene);

export function bitcoinGrund(z: JZ, reg: JahrRegister, a: Extract<JahrAktion, { a: 'bitcoin' }>): string | null {
  const b = z.jahr.bitcoin;
  if (!Object.hasOwn(reg.etats, a.ebene) || !['kaufen', 'verkaufen'].includes(a.tu)) return 'Diese Kaffeekasse gibt es nicht';
  if (!regiert(z, a.ebene)) return 'An die Kaffeekasse darf nur, wer hier regiert';
  if (!['planen', 'abend'].includes(z.phase)) return 'Das geht morgens oder abends, nicht zwischen zwei Terminen';
  if (istStill(z.tag)) return 'Heute ist ein stiller Tag';
  if (a.tu === 'kaufen') return b ? 'Einmal reicht, sagt der Rechnungshof' : null;
  return !b || b.verkauft || b.ebene !== a.ebene ? 'Hier gibt es nichts zu verkaufen' : null;
}
export function tauscheBitcoin(alt: JZ, reg: JahrRegister, a: Extract<JahrAktion, { a: 'bitcoin' }>): JZ {
  const grund = bitcoinGrund(alt, reg, a);
  if (grund) throw new Error('bitcoin: ' + grund);
  const z = kopie(alt), cent = kurs(reg, z.tag);
  if (a.tu === 'verkaufen') {
    const b = z.jahr.bitcoin!;
    b.verkauft = { tag: z.tag, euro: bitcoinWert(b.muenzen, cent) };
    return z;
  }
  const euro = reg.etats[a.ebene].kaffeekasse;
  z.jahr.bitcoin = { ebene: a.ebene, tag: z.tag, euro, muenzen: Math.ceil((euro * 1e5) / cent), verkauft: null };
  if (a.ebene === 'bund') z.beliebt = grenze(z.beliebt - BITCOIN_KOSTET.beliebt, 100);
  else z.rueckhalt = grenze(z.rueckhalt - BITCOIN_KOSTET.rueckhalt, 100);
  return z;
}
/** Am Monatsersten steht der Kurs im Flurfunk, wenn er sich mindestens halbiert oder verdoppelt hat. */
export function bitcoinMonat(z: JZ, reg: JahrRegister, tag: string) {
  const b = z.jahr.bitcoin;
  if (!b || b.verkauft || tag <= b.tag) return;
  const jetzt = kurs(reg, tag), vorher = reg.geld.bitcoin.monate[String(Number(tag.slice(5, 7)) - 1).padStart(2, '0')]!, wert = bitcoinWert(b.muenzen, jetzt), euro = String(wert).replace(/\B(?=(\d{3})+$)/g, '.');
  if (jetzt >= vorher * 1.7) melde(z, { art: 'bitcoin', text: `Die Kaffeekasse ist jetzt ${euro} Euro wert. Der Rechnungshof fragt nicht mehr, warum, sondern wie` }, tag);
  else if (jetzt <= vorher * 0.68) melde(z, { art: 'bitcoin', text: `Die Kaffeekasse ist nur noch ${euro} Euro wert. Auf dem Flur gibt es wieder Leitungswasser` }, tag);
}
