import { bitcoinWert } from './bitcoin';
import { blatt, ersparnis2012, rund, weniger2012, zaehlt } from './jahr-geld';
import type { JZ } from './jahr-kern';
import type { EtatEbene, JahrRegister, Regler } from './jahr-typen';
import { etatGeld, etatMenge, etatPosten, etatWirkung } from './land';

/**
 * Der Blick bis 2021: Was wird aus deinem Haushalt, wenn er jedes Jahr so weiterläuft? Reine Rechnung, sie ändert am Spiel nichts.
 * Verglichen wird mit einem Land, in dem du nichts angefasst hast. Alles darin ist SPIELANNAHME, mit Absicht zuversichtlich (docs/geld-lenken.md).
 */
export type Uebrig = 'tilgen' | 'halb' | 'sonne';
export const VON = 2012;
export const BIS = 2021;
/** So weit wird gesucht, wann alles abbezahlt ist */
export const ENDE = 2130;
/** Sonne und Wind bringen Prozent im Jahr auf alles, was gebaut ist. So lange hält eine Anlage, und mehr als dieser Anteil des Haushalts passt nicht aufs Dach */
export const SONNE = { prozent: 20, jahre: 20, hoechstens: 0.2, bis: 2016 };
/** Tausendstel des Haushalts, die ein ganzer Punkt Wohlstand aus Reglern an Steuern bringt oder kostet, höchstens so viele Punkte zählen */
const WOHLSTAND = { jePunkt: 2, hoechstens: 5, ab: 2 };
/** So viel Schaden spart jeder Euro, der bis zur Flut 2013 in Deichen steckt */
const FLUT = { jahr: 2013, mal: 2 };
/** Neue Bauprogramme des Bundes, die sich über die Jahre bezahlt machen, in Prozent */
const AUFBAU_BUND: Record<string, number> = { 'sub-sanierung': 12, 'neu-daemmbonus': 12, 'neu-speicher': 15, 'neu-breitband': 12 };
/** Neue Schulden des Bundes nach 2012, wenn du nichts tust: jedes Jahr weniger, ab 2015 keine */
const BUND_DANACH: Record<number, number> = { 2013: 0.8, 2014: 0.4 };

export interface ZukunftJahr {
  jahr: number;
  /** Mio. Euro in diesem Jahr gegenüber echt: Regler und Beschlüsse, was Investitionen bringen, gesparte Zinsen, zusammen */
  regler: number; ertrag: number; zinsen: number; netto: number;
  /** Schaden, den Deiche 2013 verhindern. Steckt schon im Ertrag */
  flut: number;
  /** was davon in Sonne und Wind geht */
  gebaut: number;
  schulden: number; echt: number;
  /** Zinsen, die in diesem Jahr fällig sind, bei dir und in echt */
  zinslast: number; zinslastEcht: number;
  /** Kaffeekasse in Euro */
  bitcoin: number;
}
export interface Zukunft { jahre: ZukunftJahr[]; /** Jahr, in dem alles abbezahlt ist */ frei: number | null }

/** Alle gedrehten Regler einer Ebene */
function gedreht(z: JZ, reg: JahrRegister, ebene: EtatEbene): [Regler, number][] {
  const l: [string, number][] = ebene === 'bund' ? z.jahr.vorhaben.filter((v) => v.id.startsWith('geld:etat.') && (zaehlt(v) || v.stand === 'spaeter')).map((v) => [v.id.slice(10), v.um ?? 0]) : Object.entries(z.jahr.land[ebene].etat);
  return l.map(([id, um]) => [etatPosten(reg, ebene, id)!, um]);
}
export function zukunft(z: JZ, reg: JahrRegister, ebene: EtatEbene, uebrig: Uebrig = 'tilgen'): Zukunft {
  const e = reg.etats[ebene], s = e.schulden, regler = gedreht(z, reg, ebene), b = blatt(z, reg), land = ebene === 'bund' ? null : z.jahr.land[ebene];
  const dauer = land ? regler.reduce((x, [p, um]) => x + ('einmal' in p && p.einmal ? 0 : etatGeld(p, um)), 0) : z.jahr.vorhaben.reduce((x, v) => x + (zaehlt(v) || v.stand === 'spaeter' ? v.voll : 0), 0);
  const platz = e.gesamt * SONNE.hoechstens;
  // Was Silvester unverplant in der Kasse liegt, ist zur Hälfte weg: Im Dezember findet jede Abteilung noch einen Wunsch
  const eigen = land ? Math.max(0, land.kasse - Math.max(0, land.kredit)) : 0, erstes = land ? land.kasse - land.kredit - rund(eigen / 2) : b.ersparnis2012;
  const laufend = regler.filter(([p]) => p.rendite?.art === 'laufend'), flut = regler.filter(([p]) => p.rendite?.art === 'flut').reduce((x, [p, um]) => x + etatMenge(p, um), 0);
  // Gebaut wird höchstens, was auf alle Dächer passt. Wer an der Heizung spart, verliert im Jahr nie mehr, als er spart
  const wert = (prozent: number, menge: number, jahre: number) => { const v = (menge * prozent * jahre) / 100; return menge > 0 ? Math.min(v, (platz * prozent) / 100) : Math.max(v, menge); };
  const aufbau: [prozent: number, menge: number, ab: number][] = [
    ...regler.filter(([p]) => p.rendite?.art === 'aufbau').map(([p, um]) => [p.rendite!.prozent, etatMenge(p, um), p.rendite!.ab] as [number, number, number]),
    ...(land ? [] : z.jahr.vorhaben.filter((v) => AUFBAU_BUND[v.id] && (zaehlt(v) || v.stand === 'spaeter')).map((v) => [AUFBAU_BUND[v.id]!, -v.voll, 1] as [number, number, number])),
  ];
  const punkte = regler.reduce((x, [p, um]) => x + (etatWirkung(p, um).level.wohlstand ?? 0), 0) / 10, wohlstand = (Math.max(-WOHLSTAND.hoechstens, Math.min(WOHLSTAND.hoechstens, punkte)) * WOHLSTAND.jePunkt * e.gesamt) / 1000;
  const start = s.stand + (land ? s.neu : b.echt2011), neu2012 = land ? 0 : (b.echt2012 ?? s.neu);
  const gebaut: number[] = [], jahre: ZukunftJahr[] = [], muenzen = z.jahr.bitcoin?.ebene === ebene && !z.jahr.bitcoin.verkauft ? z.jahr.bitcoin.muenzen : 0;
  let schulden = land ? start : start - b.echt2011 + b.schulden2011, echt = start, frei: number | null = null;
  for (let jahr = VON; jahr <= ENDE && (jahr <= BIS || frei === null); jahr++) {
    const n = jahr - VON, zinslast = rund((Math.max(0, schulden) * s.zins) / 1000), zinslastEcht = rund((echt * s.zins) / 1000);
    const gerettet = jahr === FLUT.jahr ? rund(flut * 2 * FLUT.mal) : 0;
    let ertrag = 0;
    if (n) {
      ertrag += laufend.reduce((x, [p, um]) => x + (n >= p.rendite!.ab ? (etatMenge(p, um) * p.rendite!.prozent * (p.art === 'satz' ? -1 : 1)) / 100 : 0), 0);
      ertrag += aufbau.reduce((x, [prozent, menge, ab]) => x + wert(prozent, menge, Math.max(0, Math.min(SONNE.jahre, n - ab + 1))), 0);
      ertrag += (gebaut.slice(-SONNE.jahre).reduce((x, g) => x + g, 0) * SONNE.prozent) / 100;
      if (n >= WOHLSTAND.ab) ertrag += wohlstand;
      ertrag += gerettet;
    }
    ertrag = rund(ertrag);
    const zinsen = n ? zinslastEcht - zinslast : 0, geld = n ? dauer : erstes, netto = geld + ertrag + zinsen;
    // Sind alle Dächer belegt, geht der Rest in die Schulden
    const luft = Math.max(0, platz - gebaut.slice(-SONNE.jahre).reduce((x, g) => x + g, 0));
    const bau = !n || netto <= 0 ? 0 : Math.min(luft, uebrig === 'halb' ? rund(netto / 2) : uebrig === 'sonne' && jahr <= SONNE.bis ? netto : 0);
    if (n) gebaut.push(rund(bau));
    const dazu = land ? 0 : jahr === VON ? neu2012 : rund(neu2012 * (BUND_DANACH[jahr] ?? 0));
    echt += dazu;
    schulden += dazu - netto + rund(bau);
    if (schulden <= 0) {
      schulden = 0;
      frei ??= jahr;
    }
    if (jahr <= BIS) jahre.push({ jahr, regler: geld, ertrag, zinsen, netto, flut: gerettet, gebaut: rund(bau), schulden, echt, zinslast, zinslastEcht, bitcoin: muenzen ? bitcoinWert(muenzen, reg.geld.bitcoin.jahre[jahr]!) : 0 });
  }
  return { jahre, frei };
}

/** Rein, raus und was fehlt, in Mio. Euro: ein ganzes Jahr mit allem, was du geändert hast */
export interface Waage { rein: number; raus: number; /** neue Schulden, minus heißt getilgt */ neu: number; /** steht noch in der Kasse oder ist noch nicht bezahlt */ offen: number; /** aus Entscheidungen in Gesprächen */ fragen: number }
export function waage(z: JZ, reg: JahrRegister, ebene: EtatEbene): Waage {
  const e = reg.etats[ebene];
  if (ebene === 'bund') {
    // Bis zu den Eckwerten im März gibt es für 2012 keine Zahl, dann rechnet der Plan 2011 mit deinen Änderungen
    const b = blatt(z, reg), raus = e.gesamt - weniger2012(z.jahr, reg), neu = e.schulden.neu - ersparnis2012(z.jahr);
    // Die neuen Schulden stehen ab März fest, die Ausgaben erst mit dem Entwurf im Juli
    const da = b.ausgaben2012 ?? raus, leiht = b.schulden2012 ?? neu;
    return { rein: da - leiht, raus: da, neu: leiht, offen: 0, fragen: 0 };
  }
  const l = z.jahr.land[ebene], regler = gedreht(z, reg, ebene), geld = regler.reduce((s, [p, um]) => s + etatGeld(p, um), 0), fragen = l.kasse - l.kredit - geld;
  // Streicht ein Land etwas, das Bund und EU mitbezahlen, fällt deren Anteil bei den Einnahmen weg
  const mehr = regler.reduce((s, [p, um]) => s + (p.art === 'satz' ? 0 : rund(etatMenge(p, um))), 0), raus = e.gesamt + mehr - fragen;
  return { rein: raus - (e.schulden.neu + l.kredit - l.kasse), raus, neu: e.schulden.neu + l.kredit, offen: l.kasse, fragen };
}
