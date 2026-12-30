import { AB_TAG, BAUSTEINE, NEU, NEU_JAHR, type Baustein } from '../bausteine';
import { inhalte, inhalteJahr } from '../inhalte';
import { aergerFarbe, BUND_REGIERUNG, LAENDER, regierungEcht, WERTE, wertFarbe, type FilterId } from '../inhalte/laender';
import { istStill, amtGebiet, anfang, angebot, LEVEL_START, MORATORIUM, neuesProtokoll, planMinuten, spiele, TAGE, tagesThemen, terminGrund, TON_START, tue, WAHL_BW, WAHL_ST } from '../regeln/spiel';
import { register } from '../inhalte/fragen';
import { anfangJahr, naechsterSpieltag, neuesJahr, spieleJahr, tueJahr } from '../regeln/jahr';
import { standVon, type JZ } from '../regeln/jahr-kern';
import type { JahrAktion, JahrProtokoll, JahrRolle, LandId, PartnerId, Platz, TopfId } from '../regeln/jahr-typen';
import { amtVon, angebotLand, LAENDER as LANDTAGE, regierungIn } from '../regeln/land';
import { abwendbarBis, wege } from '../regeln/netz';
import { meineToepfe } from '../regeln/toepfe';
import type { Aktion, Amt, AtomAntwort, Gebiet, LevelId, Partei, Protokoll, Ressort, Rolle, Tempo, Thema, Zustand } from '../regeln/typen';
import type { Karte } from '../karte/art';
import type { Blick, Stufe } from '../tisch/tisch';
import { FARBE_HEX, NAMEN, PARTEI_FARBE, type NameId } from './namen';
import { alleStaende, DAVOR, istJahrProtokoll, speichere, VON_SELBST, type Handystand, type Stand } from './speicher';
import { handypost } from './handypost';
import { busfrageOffen } from '../inhalte/buspost';
import { gespraeche, gleichDran, szenenAus, type Szene } from './szenen';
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
  /** „einfach“ räumt weg, was man für den Anfang nicht braucht. null: noch nie gewählt, dann führt die Startseite dorthin */
  ansicht: 'einfach' | 'alles' | null;
}
const VORGABE: Einstellungen = {
  stufe: 'hoch', gewaehlt: false, ton: false, wenigerMeldungen: false, wenigerBewegung: matchMedia('(prefers-reduced-motion: reduce)').matches, schrift: 1, namen: {}, partei: null, presse: false, bausteine: {}, kennt: false, ansicht: null,
};
/** Blätter im Spieljahr. „land“ ist der Landeshaushalt, „haushalt“ der des Bundes */
export type Blatt = 'einfach' | 'geld' | 'land' | 'haushalt' | 'subventionen' | 'steuern' | 'koalition';
/** Ein Posten auf der Vorlage, die du gerade schreibst */
export type Entwurf = Pick<Extract<JahrAktion, { a: 'blatt' }>, 'subvention' | 'steuer' | 'weg'>;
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

export type MenueSeite = 'menue' | 'speichern' | 'laden' | 'einstellungen';
export type Angebot = { land: LandId; wer: 'regierung' | 'opposition' | 'rat'; aemter: Amt[]; regierung: Partei[] };

class Lager {
  einstellungen = $state<Einstellungen>(gemerkt());
  protokoll = $state.raw<Protokoll | JahrProtokoll | null>(null);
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
  menueSeite = $state<MenueSeite>('menue');
  /** Offenes Blatt im Spieljahr: Geld, Haushalte und Subventionen mit ihren Reitern oder die Koalition */
  blatt = $state<Blatt | null>(null);
  /** Welcher Topf und welches Land auf dem Blatt liegen */
  topf = $state<TopfId>('privat');
  blattLand = $state<LandId>('st');
  /** Posten für die nächste Vorlage aus dem Regierungsteam, je Posten einer. Gilt erst mit „Beschließen“ */
  entwurf = $state.raw<Entwurf>({});
  /** Wer im Menü „Rolle wechseln“ an die Spitze eines Landes will, wird noch nach der Chefsache gefragt */
  chefsache = $state<LandId | null>(null);
  /** Was im Spieljahr der Reihe nach zu erleben ist, bevor der Morgen beginnt: Abstimmung, Sprung, Bruch, Wahlabend */
  szenen = $state.raw<Szene[]>([]);
  /** Beschluss am Morgen: die Runde der Partner oder eine Drohung, die man weggelegt hat */
  vertagt = $state(false);
  /** Wer könnte jetzt mit wem regieren? Kommt von selbst, bis man es weglegt */
  wegeVertagt = $state(false);
  /** Gerade auf „Alles“ umgeschaltet: Dann steht da, wie man zurückkommt */
  neuAlles = $state(false);
  /** Beantwortete Anrufe von heute, damit man die Reaktion noch lesen kann */
  gesprochen = $state<Record<string, [string, string]>>({});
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

  /** Der Zustand, wenn das ganze Jahr gespielt wird, sonst null */
  get jahr(): JZ | null {
    return this.z?.jahr ? (this.z as JZ) : null;
  }
  get inhalte() {
    return this.z?.jahr ? inhalteJahr : inhalte;
  }
  get reg() {
    return inhalteJahr.jahr!;
  }
  /** Der nächste Spieltag. An ihm hängt, welche Frist heute abläuft */
  naechster = $derived.by(() => {
    const z = this.z;
    if (!z) return WAHL_BW;
    if (!z.jahr) return TAGE[z.tempo][z.tagNr + 1] ?? WAHL_BW;
    const n = naechsterSpieltag(z as JZ, inhalteJahr);
    return z.tag < WAHL_BW && n > WAHL_BW ? WAHL_BW : n;
  });
  /** Liegt ein Fenster vor dem Spiel? Dann gehören ihm auch die Tasten */
  get davor() {
    return this.menue || this.testzettel || !!this.akte || !!this.blatt || this.verhandelt;
  }
  /** Mögliche neue Mehrheiten heute Morgen, leer, solange es nichts zu verhandeln gibt */
  wege = $derived.by(() => (this.jahr ? wege(this.jahr, this.reg) : []));
  stand = (p: PartnerId) => standVon(this.jahr!, this.reg, p);
  /** Wer im Bund regiert, als Farben. Die beiden Schwesterparteien teilen sich eine */
  get bundRegierung(): Partei[] {
    if (!this.jahr || this.zeigeEcht) return BUND_REGIERUNG;
    return [...new Set(this.jahr.jahr.regiert.map((p) => (p === 'schwarz_sued' ? 'schwarz' : p) as Partei))];
  }

  /** Liegt die Frage nach einer neuen Mehrheit auf dem Bild? */
  get verhandelt() {
    return this.wege.length > 0 && !this.wegeVertagt && !this.szene && !this.unterwegs && !this.sendungAn;
  }

  /** Akku, wie man ihn gerade sieht: Über Nacht lädt er sichtbar bis zum Wert des neuen Tages */
  get akku() {
    const z = this.z!, von = this.akkuVon;
    if (von === null || !this.baustein('laden')) return z.akku;
    if (this.nachtAb) return von;
    return this.unterwegs ? Math.round(von + (z.akku - von) * this.zeit.anteil) : z.akku;
  }
  /** Lädt der Akku gerade? Dann steht er groß in der Mitte */
  get laedt() {
    return this.baustein('laden') && this.akkuVon !== null && !this.nachtAb && this.unterwegs && this.z!.akku > this.akkuVon && this.z!.phase !== 'ende';
  }
  private akkuVon = $state<number | null>(null);

  /** Regiert eine andere Mehrheit als 2011, sind die Schlagzeilen des echten Jahres nur noch die Wirklichkeit nebenan */
  get anders() {
    const w = this.jahr?.jahr;
    return !!w && (w.weichen.koalition2011 !== 'schwarz_gelb' || !!w.wahltag || !!w.wahl);
  }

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
    if (this.einfach) return false;
    // Vor dem Testmonat liegen im Jahr nur Fragen aus Berlin bereit, danach auch wieder
    if (was === 'gebiete' && this.jahr && !this.nochLaender && !this.amt) return false;
    return !this.lernt || this.z!.tagNr >= (this.z!.tempo === 'zuegig' ? 1 : AB_TAG[was]);
  }
  private nochLaender = $derived.by(() => !!this.z && tagesThemen(this.z, this.inhalte).some((t) => t.gebiet !== 'bund'));
  private get lernt() {
    return !!this.z && !this.einfach && !this.jahr?.jahr.direkt && this.baustein('einstieg') && !this.einstellungen.kennt;
  }
  /** Was heute neu dazukommt, für das Morgenblatt */
  get neuHeute(): string[] {
    if (!this.lernt) return [];
    const { tagNr, tempo } = this.z!;
    return (tempo === 'zuegig' && tagNr === 1 ? [1, 2] : tempo === 'zuegig' && tagNr > 1 ? [] : [tagNr]).flatMap((i) => (this.jahr ? NEU_JAHR : NEU)[i] ?? []);
  }
  /** Direkt nach einer Antwort: Der Tisch wird frei und zeigt, was sie bewirkt */
  get schaut() {
    return this.baustein('tischblick') && this.z?.phase === 'termin' && !this.z.runde;
  }

  /** Baustein „leute“: Deine Familie und Freunde stehen an der Tagesleiste. Ohne ihn stehen wie früher namenlose Figuren im Kreis um den Ort */
  get leute() {
    return this.neueKarte && this.baustein('leute');
  }
  /** Baustein „landkarte“: die Karte ohne Tisch steht da, mit Uhr und Tagesleiste */
  get neueKarte() {
    return !!this.tisch?.neu;
  }
  /** Die Zeit läuft gerade im Raffer, die Oberfläche wartet so lange */
  get unterwegs() {
    return this.neueKarte && this.zeit.unterwegs;
  }

  // ---------- Einfach spielen: dieselben Regeln, aber nur das Nötige auf dem Bild (docs/einfach-spielen.md) ----------
  get einfach() {
    return this.einstellungen.ansicht === 'einfach';
  }
  /** Schritt im Rundgang, null: läuft nicht */
  rundgang = $state<number | null>(null);
  /** Einfach steht der Tag schon unten in der Leiste. Links liegen Fragen erst, wenn man eine tauschen will */
  alleFragen = $state(false);
  tausche(id?: string) {
    if (id) this.plan = this.plan.filter((x) => x !== id);
    else this.plan = this.dreiFragen.map((t) => t.id);
    this.alleFragen = !!id;
  }
  setzeAnsicht(a: 'einfach' | 'alles') {
    const vorher = this.einstellungen.ansicht;
    this.einstellungen.ansicht = a;
    this.merkeEinstellungen();
    if (!this.z) return;
    this.neuAlles = a === 'alles' && vorher === 'einfach';
    // Beim Umschalten springt nichts dazwischen: Der Weg zurück liegt offen da
    if (this.neuAlles) this.morgen = false;
    this.rundgang = null;
    if (a === 'alles') return;
    // Was dadurch verschwindet, darf nicht eingeschaltet zurückbleiben
    if (this.filter) this.setzeFilter(null);
    if (this.zeigeEcht) this.schalteEcht(false);
    if (this.blick !== 'tisch' && this.z.phase === 'planen') this.springe('tisch');
    this.presse = false;
    if (!this.plan.length) this.leerePlan();
  }
  /** Zurück zum Startbildschirm. Gespeichert ist nach jeder Handlung */
  verlasse() {
    this.neuAlles = false;
    this.z = null;
    this.protokoll = null;
    this.rundgang = null;
    void this.ladeStaende();
  }
  /** Ein Spiel für den Anfang: kurze Fassung, mit Rundgang. Wer ein Land regiert, sitzt gleich im Amt */
  neuEinfach(was: 'mensch' | 'bund' | LandId) {
    this.setzeAnsicht('einfach');
    if (was === 'mensch') this.neuJahr('mensch', 'zuegig');
    else if (was === 'bund') this.neuJahr('bundesregierung', 'zuegig');
    else {
      const p = neuesJahr('mensch', 'zuegig', inhalteJahr, was);
      this.setze({ ...p, aktionen: [{ a: 'amt', amt: 'regierung', ressort: 'soziales', ...(was === 'bw' && { gebiet: 'bw' as const }) }] }, {}, true);
      this.blattLand = was;
      this.blick = 'tisch';
    }
    this.morgen = this.sendungAn = false;
    this.rundgang = 0;
  }
  /** Erst das eigene Land, dann was bald abläuft, zuletzt, was immer wiederkommt */
  private rang = (t: Thema) => (this.amt && t.gebiet !== this.amt.land ? 4 : 0) + (t.bis < this.naechster ? 0 : 1) + (t.wieder === undefined ? 0 : 2);
  private get moeglich(): Thema[] {
    return tagesThemen(this.z!, this.inhalte).filter((t) => this.sieht(t) && !terminGrund(t, false)).sort((a, b) => this.rang(a) - this.rang(b));
  }
  /** Der ganz normale Mensch hört zuerst die Leute von nebenan. Eine Frage am Tag kommt aus Berlin, sonst merkt man nicht, was 2011 los war */
  private nebenan = (t: Thema) => t.gebiet !== 'bund';
  /** Drei Fragen für heute, möglichst zu verschiedenen Themen */
  private get dreiFragen(): Thema[] {
    const { rang } = this;
    let rest = this.moeglich, frei = this.z!.rest;
    const l: Thema[] = [];
    while (l.length < 3) {
      let passt = rest.filter((t) => t.std * 60 <= frei);
      if (this.jahr && !this.jahr.jahr.bund && !this.amt) {
        const wunsch = passt.filter((t) => this.nebenan(t) === l.length < 2);
        if (wunsch.length) passt = wunsch;
      }
      const t = passt.find((x) => rang(x) === rang(passt[0]!) && !l.some((y) => y.farbe === x.farbe)) ?? passt[0];
      if (!t) break;
      l.push(t);
      frei -= t.std * 60;
      rest = rest.filter((x) => x !== t);
    }
    return l;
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
    if (platz === 'auto') platz = VON_SELBST[this.jahr ? 'jahr' : 'testmonat'];
    try {
      await speichere({ platz, zeit: Date.now(), tag: this.z.tag, protokoll: this.protokoll, gelesen: [...this.gelesen], weg: [...this.weg] });
      await this.ladeStaende();
      if (!platz.endsWith('auto')) this.sage('Gespeichert.');
    } catch {
      this.sage('Speichern hat nicht geklappt. Nimm „Als Datei“.');
    }
  }

  neu(rolle: Rolle, tempo: Tempo) {
    this.setze(neuesProtokoll(rolle, tempo, inhalte), {}, true);
    this.blick = 'tisch';
  }
  /** `land`: gleich nach der Wahl in diesem Land beginnen, mit dem echten Ergebnis */
  neuJahr(rolle: JahrRolle, tempo: Tempo, land?: LandId) {
    this.setze(neuesJahr(rolle, tempo, inhalteJahr, land), {}, true);
    this.blick = 'tisch';
  }
  /** Ein Stand aus einer Datei bringt nichts Gelesenes mit, dann ist am Handy alles wieder neu. */
  setze(p: Protokoll | JahrProtokoll, handy: Partial<Handystand> = {}, frisch = false) {
    this.hebeAuf(p);
    this.ladung++;
    this.gelesen = [...new Set([...(handy.gelesen ?? []), ...(handy.weg ?? [])])];
    this.weg = [...(handy.weg ?? [])];
    this.protokoll = p;
    if (istJahrProtokoll(p)) this.z = p.aktionen.length ? spieleJahr(p as JahrProtokoll, inhalteJahr) : anfangJahr(p as JahrProtokoll, inhalteJahr);
    else this.z = p.aktionen.length ? spiele(p as Protokoll, inhalte) : anfang(p as Protokoll, inhalte);
    this.szenen = this.jahr ? gespraeche(this.jahr) : [];
    this.wegeVertagt = this.neuAlles = false;
    this.nachtAb = this.vorher = null;
    this.blatt = this.chefsache = this.akkuVon = null;
    this.topf = 'privat';
    this.entwurf = {};
    this.vertagt = false;
    this.gesprochen = {};
    this.leerePlan();
    this.morgen = frisch || this.z.phase === 'planen';
    this.sendungAn = !!this.z.sendung && this.z.phase === 'planen' && !this.z.jahr?.sprung;
    this.zeigeEcht = this.menue = false;
    this.filter = this.land = null;
    this.da = handypost(this.z, this.inhalte, this.baustein('adenauerbus')).map((n) => n.id).slice(0, frisch ? 1 : undefined);
    this.zeigeTisch(undefined, frisch);
  }
  /** Was ein neues oder geladenes Spiel ablöst, liegt danach unter „Das Spiel davor“ */
  private hebeAuf(p: Protokoll | JahrProtokoll) {
    const alt = this.staende.find((s) => s.platz === VON_SELBST[istJahrProtokoll(this.protokoll ?? p) ? 'jahr' : 'testmonat']);
    if (!alt?.protokoll.aktionen.length || JSON.stringify(alt.protokoll) === JSON.stringify(p)) return;
    void speichere({ ...alt, platz: DAVOR }).then(() => this.ladeStaende(), () => {});
  }
  private leerePlan() {
    this.plan = [];
    this.privat = null;
    this.presse = !this.einfach && this.einstellungen.presse;
    this.presseAbend = this.handyAus = this.alleFragen = false;
    // Einfach heißt: Der Tag ist schon geplant, man kann nur etwas weglassen
    if (this.einfach && this.z?.phase === 'planen') this.plan = this.dreiFragen.map((t) => t.id);
  }

  /** Gibt false zurück, wenn die Regeln es nicht erlauben. Im Testmonat kommt das nicht vor */
  tue(a: JahrAktion): boolean {
    if (!this.z || !this.protokoll) return false;
    const vorher = this.z;
    if (this.jahr) {
      try {
        this.z = tueJahr(this.jahr, a, inhalteJahr);
      } catch (e) {
        this.sage((e as Error).message.replace(/^\w+: /, '') + '.');
        return false;
      }
    } else this.z = tue(vorher, a as Aktion, inhalte);
    this.protokoll = { ...this.protokoll, aktionen: [...this.protokoll.aktionen, a] } as Protokoll | JahrProtokoll;
    // Was die neue Rolle nichts angeht oder am Handy erledigt ist, fällt aus dem Plan
    if (['rolle', 'amt', 'platz', 'handy'].includes(a.a)) this.plan = this.plan.filter((id) => tagesThemen(this.z!, this.inhalte).some((t) => t.id === id));
    if (this.z.tagNr > 2 && !this.einstellungen.kennt && !this.einfach) {
      this.einstellungen.kennt = true;
      this.merkeEinstellungen();
    }
    // Im Spieljahr führt auch das Zwischenbild nach der Wahl in Baden-Württemberg in einen neuen Tag
    const nacht = a.a === 'schlafen' || (a.a === 'weiter' && !!vorher.jahr?.zwischenbild);
    this.akkuVon = nacht ? vorher.akku : null;
    if (nacht) {
      this.leerePlan();
      this.morgen = true;
      this.vertagt = false;
      this.merkeWege(vorher as JZ);
      this.gesprochen = {};
      this.sendungAn = !!this.z.sendung && !this.z.jahr?.sprung;
      this.zeigeEcht = false;
    }
    if (this.jahr) {
      this.blatt = a.a === 'beginne' || nacht ? null : this.blatt;
      if (nacht || a.a === 'blatt' || a.a === 'platz' || a.a === 'amt') this.entwurf = {};
      if (!meineToepfe(this.jahr, this.reg).some((t) => t.id === this.topf)) this.topf = 'privat';
      const neu = szenenAus(vorher as JZ, this.jahr, nacht);
      this.szenen = [...this.szenen, ...neu];
    }
    // Trifft eine Antwort Länder, leuchten sie auf, solange man die Folge liest
    if (this.jahr && a.a === 'antwort' && this.schaut && Object.values(this.jahr.jahr.letzte?.laender ?? {}).some((v) => v > 0)) {
      this.vorher = [this.filter];
      this.filter = 'aerger';
    } else if (this.vorher && a.a === 'weiter') {
      this.filter = this.vorher[0];
      this.vorher = null;
    }
    if (a.a === 'beginne') this.zeigeEcht = false;
    // Nach jeder Handlung, damit ein Neustart nichts kostet
    void this.speichere('auto');
    // Was am Abend noch geschah, sieht man, bevor die Nacht beginnt
    if (nacht && this.szenen.length) {
      this.nachtAb = vorher;
      this.pruefeNacht();
    } else this.zeigeTisch(vorher);
    return true;
  }
  private lage = '';
  /** Die Frage kommt wieder, wenn sich etwas bewegt hat: neue Lage, ein Treffen gestern oder eine Frist, die läuft */
  private merkeWege(vorher: JZ) {
    const z = this.jahr;
    if (!z) return;
    const lage = [z.jahr.weichen.koalition2011, z.jahr.wahltag, ...this.wege.filter((w) => !w.grund).map((w) => w.id)].join();
    this.wegeVertagt = lage === this.lage && z.jahr.treffenTag !== vorher.tag && !abwendbarBis(z);
    this.lage = lage;
  }
  private vorher: [FilterId | null] | null = null;
  /** Der Stand vom Abend, solange die Uhr noch nicht weitergelaufen ist */
  private nachtAb = $state.raw<Zustand | null>(null);
  private pruefeNacht() {
    if (!this.nachtAb || (this.szenen[0] && gleichDran(this.szenen[0]))) return;
    const v = this.nachtAb;
    this.nachtAb = null;
    this.zeigeTisch(v);
  }
  get szene(): Szene | null {
    const s = this.szenen[0] ?? null;
    // Mitten im Gespräch unterbricht nichts, der Bruch wartet bis zum Feierabend
    return s && this.z?.phase !== 'termin' ? s : null;
  }
  naechsteSzene() {
    this.szenen = this.szenen.slice(1);
    this.pruefeNacht();
  }
  setzePlatz(platz: Platz) {
    if (this.jahr && platz !== (this.jahr.jahr.bund ?? 'keins')) this.tue({ a: 'platz', platz });
  }

  /** Stellt den Tisch so ein, wie es gerade ist. */
  zeigeTisch(vorher?: Zustand, frisch = false) {
    const { tisch, z } = this;
    if (!tisch || !z) return;
    tisch.setzeAtom(this.atom);
    tisch.setzeTageszeit({ planen: 0, termin: Math.min(3, z.stelle * 0.8 + 0.4), privat: 2.8, abend: 3, ende: 3 }[z.phase]);
    if (tisch.neu) this.zeit.folge(z, this.inhalte, vorher, frisch);
    this.zeigeFahnen();
    this.zeigeFilter();
    // Nach dem Laden oder einem Wechsel der Grafik stehen die Figuren des Tages wieder da
    if (!vorher && !this.leute) {
      tisch.raeumeFiguren();
      for (const f of z.folgen.filter((x) => x.tag === z.tag && !x.handy)) tisch.stelleFiguren(f.ort, 9, FARBE_HEX[this.inhalte.themen.find((t) => t.id === f.thema)!.farbe]);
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
    if (g === 'bund') return this.bundRegierung[0] ?? 'schwarz';
    return 'schwarz';
  }
  zeigeFahnen() {
    this.fahnenFarben((['bund', 'bw', 'st'] as const).map((g) => [g, this.baustein('farbfahnen') ? this.fahne({ bund: 'Berlin', bw: 'Baden-Württemberg', st: 'Sachsen-Anhalt' }[g]) : [this.fuehrt(g)]]));
  }
  fahnenFarben: (l: ['bund' | 'bw' | 'st', Partei[]][]) => void = () => {};
  /** Wer an einem Fähnchen steht: die Regierung des Landes. In Berlin ist es die des Bundes, denn dort liegen im Spiel die Fragen des Bundes */
  fahne(land: string): Partei[] {
    return land === 'Berlin' ? this.bundRegierung : this.regierung(land);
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
    if (land === 'Sachsen-Anhalt' && z.wahlSt && !this.zeigeEcht) return this.jahr ? regierungIn(z, 'st') : z.wahlSt.regierung;
    if (land === 'Baden-Württemberg' && z.wahlBw) return this.zeigeEcht ? ['gruen', 'rot'] : this.jahr ? regierungIn(z, 'bw') : z.wahlBw.regierung;
    return regierungEcht(land, z.tag);
  }
  setzeFilter(f: FilterId | null) {
    this.filter = f;
    this.zeigeFilter();
  }
  private zeigeFilter() {
    if (this.filter === 'aerger' && this.jahr) {
      const { laender } = this.jahr.jahr;
      return void this.tisch?.zeige('aerger', Object.fromEntries(this.reg.laender.map((l) => [l.name, [aergerFarbe(this.zeigeEcht ? 0 : (laender[l.id] ?? 0))]])));
    }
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
  /** Ohne den Baustein „adenauerbus“ stehen auch seine Fragen nicht da */
  private sieht = (t: Thema) => !this.schonGeschrieben(t) && (!/^a\d/.test(t.id) || (this.baustein('adenauerbus') && busfrageOffen(t.id, this.z!)));
  /** Bis Fassung 8 lag links wieder, was abends am Handy schon beantwortet war. In alten Ständen steht das noch so */
  private schonGeschrieben = (t: Thema) => t.wieder === undefined && this.z!.geschrieben[t.id] !== undefined;
  get themen() {
    if (this.einfach && this.z?.phase === 'planen') return this.alleFragen ? [...new Set([...this.dreiFragen, ...this.moeglich])].slice(0, 7) : this.dreiFragen;
    return this.z ? tagesThemen(this.z, this.inhalte, this.gebiet).filter(this.sieht) : [];
  }
  /** Liegt diese Frage gerade links, egal in welchem Gebiet? */
  wartet = (id: string) => !!this.z && tagesThemen(this.z, this.inhalte).some((t) => t.id === id && this.sieht(t));
  get gebiete() {
    const alle = this.z ? tagesThemen(this.z, this.inhalte).filter(this.sieht) : [];
    return register.gebiete.map((g) => ({ id: g.id as Gebiet, name: g.name, hauptstadt: g.hauptstadt, zahl: alle.filter((t) => t.gebiet === g.id).length }));
  }
  /** Der Anruf nach einer Landtagswahl. null, solange es nichts anzubieten gibt. Im Spieljahr rufen beide Landeshauptstädte an, eine nach der anderen */
  get angebot(): Angebot | null {
    if (!this.z) return null;
    if (!this.jahr) {
      const a = angebot(this.z, this.einstellungen.partei);
      return a && { ...a, land: 'st' };
    }
    const land = this.chefsache ?? LANDTAGE.find((l) => l === (this.jahr!.jahr.direkt ?? l) && !this.jahr!.jahr.land[l].gefragt && this.angebotIn(l));
    return land ? this.angebotIn(land) : null;
  }
  /** Wer heute hier ein Amt abgab, kann erst morgen wieder eins nehmen. Dann steht auch kein Knopf da */
  heuteWeg = (land: LandId) => !!this.jahr && this.jahr.jahr.land[land].ab === this.jahr.tag && this.amt?.land !== land;
  angebotIn = (land: LandId): Angebot | null => (this.heuteWeg(land) ? null : this.jahr ? angebotLand(this.jahr, land, this.einstellungen.partei) : land === 'st' ? this.angebot : null);
  /** Länder, in denen man heute ein Amt annehmen oder abgeben kann, für „Rolle wechseln“ */
  get landtage(): Angebot[] {
    return this.jahr ? LANDTAGE.flatMap((l) => this.angebotIn(l) ?? []) : this.angebot ? [this.angebot] : [];
  }
  /** Gibt es heute Morgen überhaupt etwas zu lesen? */
  get morgenblatt() {
    if (this.einfach) return !!this.z && (this.z.ereignisse.length > 0 || istStill(this.z.tag));
    return !!this.z && (!!this.jahr || this.z.ereignisse.length > 0 || this.z.liegen.length > 0 || this.neuHeute.length > 0);
  }
  /** Offene Wünsche und Drohungen, die heute Morgen auf eine Antwort warten */
  get runde() {
    const j = this.jahr?.jahr;
    return !!j && j.bund === 'regierung' && this.z!.phase === 'planen' && (j.drohungen.length > 0 || !!j.ausschuss?.wuensche.some((w) => !w.antwort));
  }
  /** Klingelt das Telefon jetzt? Erst nach Sendung und Morgenblatt, und nur einmal */
  get klingelt() {
    return !this.einfach && !!this.angebot && (!!this.jahr || this.z!.amt === null) && this.z!.phase === 'planen' && !this.sendungAn && !this.szene && !(this.morgen && this.morgenblatt) && !(this.runde && !this.vertagt) && !this.verhandelt;
  }
  /** Das Amt, in dem du in dem Gebiet sprichst, das du gerade ansiehst */
  get amtHier(): Amt | null {
    const a = this.z?.amt;
    return a && a !== 'frei' && this.gebiet === amtGebiet(this.z!) ? a : null;
  }
  /** Dein Amt in einem Land, egal wohin du gerade schaust */
  get amt() {
    return this.z ? amtVon(this.z) : null;
  }
  nimm(amt: Amt, land: LandId = 'st', ressort?: Ressort) {
    const gut = this.tue({ a: 'amt', amt, ...(land === 'bw' && { gebiet: 'bw' as const }), ...(ressort && { ressort }) });
    this.chefsache = null;
    if (!gut || amt === 'frei') return;
    this.blattLand = land;
    this.springe(land);
  }
  /** Schlägt das Geldblatt dort auf, wo du etwas zu sagen hast */
  oeffneGeld(topf?: TopfId) {
    if (this.einfach) return void (this.blatt = 'einfach');
    if (topf) this.topf = topf;
    if (this.amt) this.blattLand = this.amt.land;
    this.blatt = topf || !this.amt ? 'geld' : 'land';
  }
  folgt = (id: string) => !!this.inhalte.fragen.find((f) => f.id === id)?.folgt_auf;
  setzePresse(an: boolean) {
    this.presse = this.einstellungen.presse = an;
    this.merkeEinstellungen();
    const raus = this.plan.filter((id) => terminGrund(this.inhalte.themen.find((t) => t.id === id)!, an));
    if (!raus.length) return;
    this.plan = this.plan.filter((id) => !raus.includes(id));
    this.sage(`${this.text(this.inhalte.themen.find((t) => t.id === raus[0])!.titel)}: ${an ? 'kommt nur ohne Presse' : 'findet nur mit Presse statt'}. Der Termin ist wieder frei.`);
  }
  get planMin() {
    return planMinuten(this.inhalte, this.plan);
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
    const grund = terminGrund(this.inhalte.themen.find((t) => t.id === id)!, this.presse);
    if (grund) return grund + '.';
    const neu = this.plan.filter((x) => x !== id);
    if (stelle !== undefined && stelle < neu.length) neu.splice(stelle, neu.length >= 3 ? 1 : 0, id);
    else if (neu.length < 3) neu.push(id);
    else return 'Drei Termine sind genug für einen Menschen.';
    if (planMinuten(this.inhalte, neu) > (this.z?.rest ?? 0)) return 'So viele Stunden hat der Tag nicht.';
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
