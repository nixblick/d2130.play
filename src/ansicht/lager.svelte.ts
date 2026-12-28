import { AB_TAG, BAUSTEINE, NEU, type Baustein } from '../bausteine';
import { inhalte } from '../inhalte';
import { BUND_REGIERUNG, LAENDER, regierungEcht, WERTE, wertFarbe, type FilterId } from '../inhalte/laender';
import { AMT_GEBIET, anfang, angebot, LEVEL_START, MORATORIUM, nachrichten, neuesProtokoll, planMinuten, spiele, tagesThemen, terminGrund, TON_START, tue, WAHL_ST } from '../regeln/spiel';
import { register } from '../inhalte/fragen';
import type { Aktion, Amt, AtomAntwort, Gebiet, LevelId, Partei, Protokoll, Rolle, Tempo, Zustand } from '../regeln/typen';
import type { Karte } from '../karte/art';
import type { Blick, Stufe } from '../tisch/tisch';
import { FARBE_HEX, NAMEN, PARTEI_FARBE, type NameId } from './namen';
import { alleStaende, speichere, type Handystand, type Stand } from './speicher';
import { ton } from './ton';
import { Zeit } from './zeit.svelte';

export interface Einstellungen {
  /** `gewaehlt`: im Menü selbst eingestellt. Bis zum 28.12.2026 war „mittel“ die Vorgabe, die zählt nicht als Wahl */
  stufe: Stufe; gewaehlt: boolean; ton: boolean; wenigerMeldungen: boolean; wenigerBewegung: boolean; schrift: number; namen: Partial<Record<NameId, string>>;
  /** Partei, der man sich nah fühlt. Bleibt auf dem Rechner, steht weder im Spielstand noch auf dem Testzettel. */
  partei: Partei | null;
  /** Presse bei Terminen: die letzte Wahl gilt am nächsten Tag wieder */
  presse: boolean;
  /** Abweichungen von der Vorgabe in bausteine.ts */
  bausteine: Partial<Record<Baustein, boolean>>;
  /** Hat schon gespielt, braucht keinen Einstieg Schritt für Schritt */
  kennt: boolean;
}
const VORGABE: Einstellungen = {
  stufe: 'hoch', gewaehlt: false, ton: false, wenigerMeldungen: false, wenigerBewegung: matchMedia('(prefers-reduced-motion: reduce)').matches, schrift: 1, namen: {}, partei: null, presse: false, bausteine: {}, kennt: false,
};
const SCHLUESSEL = 'game-d2130-einstellungen';
function gemerkt(): Einstellungen {
  try {
    const alt = localStorage.getItem(SCHLUESSEL);
    // Wer schon Einstellungen aus einer früheren Fassung hat, kennt das Spiel
    const e: Einstellungen = { ...VORGABE, kennt: !!alt, ...(JSON.parse(alt ?? '{}') as Partial<Einstellungen>) };
    if (e.stufe === 'mittel' && !e.gewaehlt) e.stufe = VORGABE.stufe;
    return e;
  } catch {
    return { ...VORGABE };
  }
}

class Lager {
  einstellungen = $state<Einstellungen>(gemerkt());
  protokoll = $state.raw<Protokoll | null>(null);
  z = $state.raw<Zustand | null>(null);
  tisch = $state.raw<Karte | null>(null);
  /** Die Uhr, die man sieht (Baustein „landkarte“) */
  zeit = new Zeit();
  /** Planung des Tages, noch nicht bestätigt */
  plan = $state<string[]>([]);
  privat = $state<string | null>(null);
  /** Presse bei den Terminen. Umschalten nur über setzePresse */
  presse = $state(false);
  presseAbend = $state(false);
  /** Schalter am Abend, gilt bis zum Schlafengehen */
  handyAus = $state(false);
  morgen = $state(true);
  /** Die Sonntagssendung läuft vor dem nächsten Morgen */
  sendungAn = $state(false);
  zeigeEcht = $state(false);
  blick = $state<Blick>('tisch');
  /** Was die Karte zeigt, null heißt Landschaft */
  filter = $state<FilterId | null>(null);
  /** Land, dessen Werte offen liegen */
  land = $state<string | null>(null);
  ort = $state('Berlin');
  akte = $state<LevelId | 'klima-app' | 'ton' | null>(null);
  menue = $state(false);
  testzettel = $state(false);
  staende = $state.raw<Stand[]>([]);
  meldung = $state('');
  /** schon eingetrudelte Meldungen des Handys */
  da = $state<string[]>([]);
  /** angetippte Meldungen, bleiben auch nach dem Neuladen gelesen */
  gelesen = $state<string[]>([]);
  /** gelesen und nichts mehr zu tun: raus aus der Liste, nur noch unter „Gelesen“ */
  weg = $state<string[]>([]);
  ruhe = $state(false);

  constructor() {
    this.zeit.male = (uhr, tag, lauf) => this.tisch?.setzeZeit?.(uhr, tag, lauf);
    ton.an = this.einstellungen.ton;
    void this.ladeStaende();
  }

  /** Ersetzt {schwarz} und so weiter durch die eingestellten Namen. */
  text = (t: string) => t.replace(/\{([a-z]+)\}/g, (_, k: string) => this.name(k as NameId));
  name = (k: NameId) => this.einstellungen.namen[k]?.trim() || NAMEN[k] || k;
  partei = (p: Partei) => (p === 'andere' ? 'Andere' : this.name(p));

  baustein = (b: Baustein) => this.einstellungen.bausteine[b] ?? BAUSTEINE[b].an;
  setzeBaustein(b: Baustein, an: boolean) {
    this.einstellungen.bausteine[b] = an;
    this.merkeEinstellungen();
    if (!this.z) return;
    // Was dadurch verschwindet, darf nicht eingeschaltet zurückbleiben
    if (!this.zeigt('filter') && this.filter) this.setzeFilter(null);
    if (!this.zeigt('echt') && this.zeigeEcht) this.schalteEcht(false);
    if (!this.zeigt('gebiete') && this.blick !== 'tisch' && this.z.phase === 'planen') this.springe('tisch');
  }
  /** Beim ersten Spiel kommt nach und nach mehr dazu. Im zügigen Tempo alles am zweiten Tag, der dritte ist ein stiller */
  zeigt(was: keyof typeof AB_TAG): boolean {
    return !this.lernt || this.z!.tagNr >= (this.z!.tempo === 'zuegig' ? 1 : AB_TAG[was]);
  }
  private get lernt() {
    return !!this.z && this.baustein('einstieg') && !this.einstellungen.kennt;
  }
  /** Was heute neu dazukommt, für das Morgenblatt */
  get neuHeute(): string[] {
    if (!this.lernt) return [];
    const { tagNr, tempo } = this.z!;
    return (tempo === 'zuegig' && tagNr === 1 ? [1, 2] : tempo === 'zuegig' && tagNr > 1 ? [] : [tagNr]).flatMap((i) => NEU[i] ?? []);
  }
  /** Direkt nach einer Antwort: Der Tisch wird frei und zeigt, was sie bewirkt */
  get schaut() {
    return this.baustein('tischblick') && this.z?.phase === 'termin' && !this.z.runde;
  }

  /** Baustein „landkarte“: die Karte ohne Tisch steht da, mit Uhr und Tagesleiste */
  get neueKarte() {
    return !!this.tisch?.neu;
  }
  /** Die Zeit läuft gerade im Raffer, die Oberfläche wartet so lange */
  get unterwegs() {
    return this.neueKarte && this.zeit.unterwegs;
  }

  /** Zählt mit, wie oft ein Stand geladen oder ein Spiel begonnen wurde */
  ladung = $state(0);

  merkeEinstellungen() {
    ton.an = this.einstellungen.ton;
    try {
      localStorage.setItem(SCHLUESSEL, JSON.stringify(this.einstellungen));
    } catch {
      this.sage('Die Einstellungen konnten nicht gemerkt werden.');
    }
  }
  merkeGelesen(ids: string[]) {
    this.gelesen = [...new Set([...this.gelesen, ...ids])];
    void this.speichere('auto');
  }
  raeumeWeg(ids: string[]) {
    // Was man wegräumt, hat man auch gesehen
    this.gelesen = [...new Set([...this.gelesen, ...ids])];
    this.weg = [...new Set([...this.weg, ...ids])];
    void this.speichere('auto');
  }
  sage(t: string) {
    this.meldung = t;
    setTimeout(() => this.meldung === t && (this.meldung = ''), 4000);
  }

  async ladeStaende() {
    try {
      this.staende = await alleStaende();
    } catch {
      this.staende = [];
      this.sage('Dieser Browser kann hier nicht speichern. Nimm „Als Datei“.');
    }
  }
  async speichere(platz: string) {
    if (!this.protokoll || !this.z) return;
    try {
      await speichere({ platz, zeit: Date.now(), tag: this.z.tag, protokoll: this.protokoll, gelesen: [...this.gelesen], weg: [...this.weg] });
      await this.ladeStaende();
      if (platz !== 'auto') this.sage('Gespeichert.');
    } catch {
      this.sage('Speichern hat nicht geklappt. Nimm „Als Datei“.');
    }
  }

  neu(rolle: Rolle, tempo: Tempo) {
    this.setze(neuesProtokoll(rolle, tempo, inhalte), {}, true);
    this.blick = 'tisch';
  }
  /** Ein Stand aus einer Datei bringt nichts Gelesenes mit, dann ist am Handy alles wieder neu. */
  setze(p: Protokoll, handy: Partial<Handystand> = {}, frisch = false) {
    this.ladung++;
    this.gelesen = [...new Set([...(handy.gelesen ?? []), ...(handy.weg ?? [])])];
    this.weg = [...(handy.weg ?? [])];
    this.protokoll = p;
    this.z = p.aktionen.length ? spiele(p, inhalte) : anfang(p, inhalte);
    this.leerePlan();
    this.morgen = frisch || this.z.phase === 'planen';
    this.sendungAn = !!this.z.sendung && this.z.phase === 'planen';
    this.zeigeEcht = this.menue = false;
    this.filter = this.land = null;
    this.da = nachrichten(this.z, inhalte).map((n) => n.id).slice(0, frisch ? 1 : undefined);
    this.zeigeTisch(undefined, frisch);
  }
  private leerePlan() {
    this.plan = [];
    this.privat = null;
    this.presse = this.einstellungen.presse;
    this.presseAbend = this.handyAus = false;
  }

  tue(a: Aktion) {
    if (!this.z || !this.protokoll) return;
    const vorher = this.z;
    this.z = tue(vorher, a, inhalte);
    this.protokoll = { ...this.protokoll, aktionen: [...this.protokoll.aktionen, a] };
    // Was die neue Rolle nichts angeht, fällt aus dem Plan
    if (a.a === 'rolle' || a.a === 'amt') this.plan = this.plan.filter((id) => tagesThemen(this.z!, inhalte).some((t) => t.id === id));
    if (this.z.tagNr > 2 && !this.einstellungen.kennt) {
      this.einstellungen.kennt = true;
      this.merkeEinstellungen();
    }
    if (a.a === 'schlafen') {
      this.leerePlan();
      this.morgen = true;
      this.sendungAn = !!this.z.sendung;
      this.zeigeEcht = false;
    }
    if (a.a === 'beginne') this.zeigeEcht = false;
    // Nach jeder Handlung, damit ein Neustart nichts kostet
    void this.speichere('auto');
    this.zeigeTisch(vorher);
  }

  /** Stellt den Tisch so ein, wie es gerade ist. */
  zeigeTisch(vorher?: Zustand, frisch = false) {
    const { tisch, z } = this;
    if (!tisch || !z) return;
    tisch.setzeAtom(this.atom);
    tisch.setzeTageszeit({ planen: 0, termin: Math.min(3, z.stelle * 0.8 + 0.4), privat: 2.8, abend: 3, ende: 3 }[z.phase]);
    if (tisch.neu) this.zeit.folge(z, inhalte, vorher, frisch);
    this.zeigeFahnen();
    this.zeigeFilter();
    // Nach dem Laden oder einem Wechsel der Grafik stehen die Figuren des Tages wieder da
    if (!vorher) {
      tisch.raeumeFiguren();
      for (const f of z.folgen.filter((x) => x.tag === z.tag && !x.handy)) tisch.stelleFiguren(f.ort, 9, FARBE_HEX[inhalte.themen.find((t) => t.id === f.thema)!.farbe]);
    }
    if (tisch.neu && (z.phase === 'abend' || z.phase === 'ende') && z.phase !== vorher?.phase) {
      this.land = null;
      tisch.fliege('tisch');
    }
    if (z.phase === 'planen' && vorher?.phase !== 'planen') {
      tisch.raeumeFiguren();
      tisch.spanneFaeden([]);
      this.springe('tisch');
    }
  }
  /** Regierende Partei je Gebiet, je nachdem ob die eigene Welt oder die Wirklichkeit gezeigt wird */
  fuehrt(g: Blick): Partei {
    const z = this.z;
    if (g === 'bw' && z?.wahlBw) return this.zeigeEcht ? 'gruen' : (z.wahlBw.regierung[0] ?? 'schwarz');
    if (g === 'st' && z?.wahlSt && !this.zeigeEcht) return z.wahlSt.regierung[0] ?? 'schwarz';
    return 'schwarz';
  }
  zeigeFahnen() {
    this.fahnenFarben((['bund', 'bw', 'st'] as const).map((g) => [g, this.baustein('farbfahnen') ? this.fahne({ bund: 'Berlin', bw: 'Baden-Württemberg', st: 'Sachsen-Anhalt' }[g]) : [this.fuehrt(g)]]));
  }
  fahnenFarben: (l: ['bund' | 'bw' | 'st', Partei[]][]) => void = () => {};
  /** Wer an einem Fähnchen steht: die Regierung des Landes. In Berlin ist es die des Bundes, denn dort liegen im Spiel die Fragen des Bundes */
  fahne(land: string): Partei[] {
    return land === 'Berlin' ? BUND_REGIERUNG : this.regierung(land);
  }

  get atom(): AtomAntwort | null {
    if (!this.z?.atomAntwort) return null;
    return this.zeigeEcht ? 'moratorium' : this.z.atomAntwort;
  }
  get ton() {
    return this.zeigeEcht ? TON_START : (this.z?.ton ?? TON_START);
  }
  level(k: LevelId) {
    return this.zeigeEcht ? LEVEL_START[k] : (this.z?.level[k] ?? LEVEL_START[k]);
  }
  schalteEcht(an: boolean) {
    this.zeigeEcht = an;
    this.tisch?.setzeAtom(this.atom);
    this.zeigeFahnen();
    this.zeigeFilter();
  }

  /** Wer regiert ein Land gerade, in deiner Welt oder in echt? */
  regierung(land: string): Partei[] {
    const z = this.z!;
    if (land === 'Sachsen-Anhalt' && z.wahlSt && !this.zeigeEcht) return z.wahlSt.regierung;
    if (land === 'Baden-Württemberg' && z.wahlBw) return this.zeigeEcht ? ['gruen', 'rot'] : z.wahlBw.regierung;
    return regierungEcht(land, z.tag);
  }
  setzeFilter(f: FilterId | null) {
    this.filter = f;
    this.zeigeFilter();
  }
  private zeigeFilter() {
    const w = WERTE.find((x) => x.id === this.filter);
    this.tisch?.zeige(this.filter, !this.filter || !this.z ? null : Object.fromEntries(LAENDER.map((l) => [l, w ? [wertFarbe(w, l)] : this.regierung(l).map((p) => PARTEI_FARBE[p])])));
  }

  springe(ziel: Blick) {
    this.land = { tisch: null, bund: 'Berlin', bw: 'Baden-Württemberg', st: 'Sachsen-Anhalt' }[ziel];
    this.blick = ziel;
    if (ziel !== 'tisch') this.ort = { bund: 'Berlin', bw: 'Stuttgart', st: 'Magdeburg' }[ziel];
    this.tisch?.fliege(ziel);
  }

  /** Welche Fragen links liegen: ganz Deutschland zeigt die des Bundes. */
  get gebiet(): Gebiet {
    return this.blick === 'tisch' ? 'bund' : this.blick;
  }
  get themen() {
    return this.z ? tagesThemen(this.z, inhalte, this.gebiet) : [];
  }
  get gebiete() {
    const alle = this.z ? tagesThemen(this.z, inhalte) : [];
    return register.gebiete.map((g) => ({ id: g.id as Gebiet, name: g.name, hauptstadt: g.hauptstadt, zahl: alle.filter((t) => t.gebiet === g.id).length }));
  }
  /** Der Anruf nach der Wahl. null, solange es nichts anzubieten gibt */
  get angebot() {
    return this.z ? angebot(this.z, this.einstellungen.partei) : null;
  }
  /** Gibt es heute Morgen überhaupt etwas zu lesen? */
  get morgenblatt() {
    return !!this.z && (this.z.ereignisse.length > 0 || this.z.liegen.length > 0 || this.neuHeute.length > 0);
  }
  /** Klingelt das Telefon jetzt? Erst nach Sendung und Morgenblatt, und nur einmal */
  get klingelt() {
    return !!this.angebot && this.z!.amt === null && this.z!.phase === 'planen' && !this.sendungAn && !(this.morgen && this.morgenblatt);
  }
  /** Das Amt, in dem du in dem Gebiet sprichst, das du gerade ansiehst */
  get amtHier(): Amt | null {
    const a = this.z?.amt;
    return a && a !== 'frei' && this.gebiet === AMT_GEBIET ? a : null;
  }
  nimm(amt: Amt) {
    this.tue({ a: 'amt', amt });
    if (amt !== 'frei') this.springe(AMT_GEBIET);
  }
  folgt = (id: string) => !!inhalte.fragen.find((f) => f.id === id)?.folgt_auf;
  setzePresse(an: boolean) {
    this.presse = this.einstellungen.presse = an;
    this.merkeEinstellungen();
    const raus = this.plan.filter((id) => terminGrund(inhalte.themen.find((t) => t.id === id)!, an));
    if (!raus.length) return;
    this.plan = this.plan.filter((id) => !raus.includes(id));
    this.sage(`${this.text(inhalte.themen.find((t) => t.id === raus[0])!.titel)}: ${an ? 'kommt nur ohne Presse' : 'findet nur mit Presse statt'}. Der Termin ist wieder frei.`);
  }
  get planMin() {
    return planMinuten(inhalte, this.plan);
  }
  get frei() {
    return (this.z?.rest ?? 0) - this.planMin;
  }
  /** Legt ein Thema in den Plan oder nimmt es heraus. Gibt den Grund zurück, wenn es nicht passt. */
  planeUm(id: string, stelle?: number): string | null {
    if (this.plan.includes(id) && stelle === undefined) {
      this.plan = this.plan.filter((x) => x !== id);
      return null;
    }
    const grund = terminGrund(inhalte.themen.find((t) => t.id === id)!, this.presse);
    if (grund) return grund + '.';
    const neu = this.plan.filter((x) => x !== id);
    if (stelle !== undefined && stelle < neu.length) neu.splice(stelle, neu.length >= 3 ? 1 : 0, id);
    else if (neu.length < 3) neu.push(id);
    else return 'Drei Termine sind genug für einen Menschen.';
    if (planMinuten(inhalte, neu) > (this.z?.rest ?? 0)) return 'So viele Stunden hat der Tag nicht.';
    this.plan = neu;
    return null;
  }
  get wahlStVorbei() {
    return (this.z?.tag ?? '') > WAHL_ST;
  }
  get nachMoratorium() {
    return (this.z?.tag ?? '') >= MORATORIUM;
  }
}
export const lager = new Lager();
export { inhalte };
