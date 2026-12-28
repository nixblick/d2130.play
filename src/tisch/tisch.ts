import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PARTEI_FARBE } from '../ansicht/namen';
import type { AtomAntwort, Gebiet } from '../regeln/typen';
import type { FilterId } from '../inhalte/laender';
import type { Karte as Spielkarte } from '../karte/art';
import { ort, punkt } from './orte';

export type Stufe = 'hoch' | 'mittel' | 'sparsam';
export type Blick = 'tisch' | Gebiet;
interface Karte {
  laender: { n: string; r: number[][] }[];
  kw: [string, number, number, number, string][];
  haus: number[][];
  wald: number[][];
  bahnen: { last: number; p: number[] }[];
}
interface Kamera { x: number; y: number; d: number; e: number; w: number }
export interface Faden { von: string; nach: [number, number]; gut: boolean }

/** Höhen alle zwei Einheiten, genau das feinste Netz des Bodens */
const RASTER = 451;
const DICKE = 26;
const STUFEN = {
  hoch: { baum: 1, haus: 1, netz: [450, 600], schatten: 4096, auto: 420, pixel: 1.25, glatt: true },
  mittel: { baum: 0.5, haus: 0.6, netz: [340, 450], schatten: 2048, auto: 240, pixel: 1, glatt: true },
  sparsam: { baum: 0.25, haus: 0.35, netz: [225, 300], schatten: 1024, auto: 120, pixel: 1, glatt: false },
} as const;
const [STX, STY] = ort('Stuttgart');
const [MDX, MDY] = ort('Magdeburg');
const [BEX, BEY] = ort('Berlin');
const KAMERAS: Record<Blick, Kamera> = {
  tisch: { x: 505, y: 745, d: 2480, e: 52, w: 0 },
  bund: { x: BEX - 20, y: BEY + 45, d: 780, e: 36, w: 0 },
  bw: { x: STX + 18, y: STY - 10, d: 690, e: 34, w: 0 },
  st: { x: MDX + 30, y: MDY + 60, d: 690, e: 35, w: 0 },
};
/** Baustein „gerade“: Blick auf ganz Deutschland, etwas steiler, damit der Norden auch nicht gestaucht wirkt */
const GERADE: Kamera = { x: 488, y: 706, d: 2960, e: 64, w: 0 };
const WINKEL = 22;
/** Sonnenstand und Licht am Morgen, Mittag, Nachmittag, Abend. */
const LICHT = [
  { von: [-700, 420, 260], farbe: 0xffe0b8, kraft: 3.1, himmel: 1.35 },
  { von: [-380, 760, 420], farbe: 0xfff1dc, kraft: 3.6, himmel: 1.5 },
  { von: [420, 560, 460], farbe: 0xffe3bd, kraft: 3.4, himmel: 1.4 },
  { von: [760, 260, 300], farbe: 0xffab6b, kraft: 2.5, himmel: 0.95 },
] as const;
/** Standorte, deren Reaktoren nach dem 14.03.2011 ganz oder zur Hälfte stillstanden. */
const GANZ = ['Biblis', 'Unterweser', 'Brunsbüttel', 'Krümmel'];
const HALB = ['Neckarwestheim', 'Philippsburg', 'Isar'];

/** Schilder, die sonst auf einem Nachbarn lägen */
const SCHILD: Record<string, [number, number]> = { Brandenburg: [30, 62], Niedersachsen: [20, 22], Bremen: [0, -6], Hamburg: [0, -4], Berlin: [0, -6], 'Nordrhein-Westfalen': [26, 14] };
const folge = (saat: number) => () => (saat = (saat * 16807) % 2147483647) / 2147483647;
const sanft = (t: number) => t * t * (3 - 2 * t);

export class Tisch implements Spielkarte {
  readonly neu = false;
  readonly rahmen = [120, 790, 150, 1080] as const;
  ort = ort;
  punkt = punkt;
  readonly leinwand: HTMLCanvasElement;
  /** Wird nach jedem Bild gerufen, damit Beschriftungen mitwandern. */
  beimBild: () => void = () => {};
  bilder = 0;
  /** Klick auf den Tisch ohne Ziehen: Name des Landes oder null */
  beimKlick: (land: string | null) => void = () => {};
  /** Der Browser hat dem Tisch die Grafik weggenommen, etwa nach dem Aufwachen des Rechners */
  beimVerlust: () => void = () => {};
  /** Länder mit einer Stelle für die Beschriftung */
  laender: { n: string; mitte: [number, number] }[] = [];
  private grenzen: Karte['laender'] = [];
  private folie: { netz: THREE.Mesh; c: CanvasRenderingContext2D; bild: THREE.CanvasTexture } | null = null;
  private zierde: THREE.Object3D[] = [];
  private re: THREE.WebGLRenderer;
  private szene = new THREE.Scene();
  private schraeg = new THREE.PerspectiveCamera(WINKEL, 1.6, 10, 6000);
  /** Ohne Fluchtpunkt: Schleswig-Holstein bleibt im selben Maßstab wie Bayern */
  private gleich = new THREE.OrthographicCamera(-1, 1, 1, -1, -3000, 6000);
  private istGerade = false;
  private get cam() {
    return this.istGerade ? this.gleich : this.schraeg;
  }
  private hoehe = new Uint16Array();
  private ist: Kamera = { ...KAMERAS.tisch };
  private flug: { von: Kamera; nach: Kamera; t: number; dauer: number } | null = null;
  private sonne = new THREE.DirectionalLight();
  private himmel = new THREE.HemisphereLight(0xeef3ff, 0x9a8468, 1.4);
  private lichtFlug: { von: number; nach: number; t: number } | null = null;
  private zeit = 0;
  private autos: { mesh: THREE.InstancedMesh; bahn: { p: number[]; s: number[] }[]; wagen: { b: number; s: number; v: number }[] } | null = null;
  private rauch: { mesh: THREE.InstancedMesh; quellen: { x: number; y: number; z: number; g: number; name: string; atom: boolean; an: number }[] } | null = null;
  private figuren!: THREE.InstancedMesh;
  private fahnen: Partial<Record<Gebiet, THREE.Mesh>> = {};
  private faeden: { netz: THREE.Mesh; t: number; laenge: number }[] = [];
  private katze = new THREE.Group();
  private katzeAb = 25;
  private katzeT = -1;
  private letzte = 0;
  private noetig = true;
  private laeuft = true;
  private uhr = 0;
  private beobachter = new ResizeObserver(() => this.groesse());

  constructor(private halter: HTMLElement, readonly stufe: Stufe, public ruhig: boolean) {
    const s = STUFEN[stufe];
    this.re = new THREE.WebGLRenderer({ antialias: s.glatt, powerPreference: 'high-performance' });
    this.re.setPixelRatio(Math.min(devicePixelRatio, s.pixel));
    this.re.shadowMap.enabled = true;
    this.re.shadowMap.type = THREE.PCFShadowMap;
    this.re.shadowMap.autoUpdate = false;
    this.leinwand = this.re.domElement;
    this.leinwand.addEventListener('webglcontextlost', () => this.beimVerlust());
    halter.append(this.leinwand);
    this.szene.background = new THREE.Color(0x4a3a2c);
    this.beobachter.observe(halter);
    this.groesse();
    this.steuerung();
  }

  private mat(o: THREE.MeshStandardMaterialParameters) {
    if (this.stufe !== 'sparsam') return new THREE.MeshStandardMaterial(o);
    const { roughness: _r, metalness: _m, ...rest } = o;
    return new THREE.MeshLambertMaterial(rest as THREE.MeshLambertMaterialParameters);
  }

  private groesse() {
    const { clientWidth: b, clientHeight: h } = this.halter;
    if (!b || !h) return;
    this.re.setSize(b, h);
    this.schraeg.aspect = b / h;
    this.schraeg.updateProjectionMatrix();
    this.noetig = true;
  }

  private ziel(b: Blick): Kamera {
    return { ...(b === 'tisch' && this.istGerade ? GERADE : KAMERAS[b]) };
  }
  /** Baustein „gerade“ an oder aus */
  setzeGerade(an: boolean) {
    if (an === this.istGerade) return;
    const ganz = this.ist.d > 1500;
    this.istGerade = an;
    if (ganz) {
      this.flug = null;
      this.ist = this.ziel('tisch');
    }
    this.noetig = true;
  }

  /** Höhe der Oberfläche an einer Stelle des Tisches. */
  h(x: number, y: number) {
    const a = Math.max(0, Math.min(449.99, x / 2)), b = Math.max(0, Math.min(599.99, y / 2));
    const i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * RASTER + i, q = this.hoehe;
    return ((q[k]! * (1 - u) + q[k + 1]! * u) * (1 - v) + (q[k + RASTER]! * (1 - u) + q[k + RASTER + 1]! * u) * v) / 1000;
  }

  private abgebaut = false;
  /** Wird der Tisch währenddessen abgebaut, hört das Laden still auf. */
  async lade(fortschritt: (anteil: number) => void) {
    const hole = async (d: string) => {
      const r = await fetch('karte/' + d);
      if (!r.ok) throw new Error(`karte/${d}: ${r.status}`);
      return r;
    };
    const [karte, hoehe, boden] = await Promise.all([
      hole('karte.json').then((r) => r.json() as Promise<Karte>),
      hole('hoehe.bin').then((r) => r.arrayBuffer()),
      new THREE.TextureLoader().loadAsync('karte/boden.webp'),
    ]);
    if (this.abgebaut) return;
    fortschritt(0.5);
    this.hoehe = new Uint16Array(hoehe);
    if (this.hoehe.length !== RASTER * 601) throw new Error('karte/hoehe.bin passt nicht zu dieser Fassung');
    boden.colorSpace = THREE.SRGBColorSpace;
    boden.anisotropy = this.stufe === 'sparsam' ? 2 : 8;
    const pause = () => new Promise((r) => setTimeout(r));
    this.baueLicht();
    this.baueBoden(boden, karte);
    await pause();
    if (this.abgebaut) return;
    fortschritt(0.7);
    this.baueHaeuser(karte);
    await pause();
    if (this.abgebaut) return;
    this.baueKraftwerke(karte);
    this.baueAutos(karte);
    this.baueFiguren();
    this.baueKram();
    fortschritt(0.9);
    await this.re.compileAsync(this.szene, this.cam);
    if (this.abgebaut) return;
    this.re.shadowMap.needsUpdate = true;
    this.noetig = true;
    this.re.setAnimationLoop((t) => this.schritt(t));
    fortschritt(1);
  }

  private baueLicht() {
    const g = STUFEN[this.stufe].schatten;
    this.sonne.castShadow = true;
    Object.assign(this.sonne.shadow.camera, { left: -720, right: 720, top: 760, bottom: -760, near: 50, far: 2600 });
    this.sonne.shadow.mapSize.set(g, g);
    this.sonne.shadow.bias = -0.0008;
    this.sonne.shadow.normalBias = 0.6;
    this.sonne.target.position.set(480, 0, 640);
    this.szene.add(this.himmel, this.sonne, this.sonne.target);
    this.beleuchte(0);
  }

  private beleuchte(t: number) {
    const i = Math.min(2, Math.floor(t)), f = t - i, a = LICHT[i]!, b = LICHT[i + 1]!;
    const m = (x: number, y: number) => x + (y - x) * f;
    this.sonne.position.set(480 + m(a.von[0], b.von[0]), m(a.von[1], b.von[1]), 640 + m(a.von[2], b.von[2]));
    this.sonne.color.set(a.farbe).lerp(new THREE.Color(b.farbe), f);
    this.sonne.intensity = m(a.kraft, b.kraft);
    this.himmel.intensity = m(a.himmel, b.himmel);
    this.zeit = t;
  }

  private baueBoden(karte: THREE.Texture, k: Karte) {
    const [nx, ny] = STUFEN[this.stufe].netz;
    const g = new THREE.PlaneGeometry(900, 1200, nx, ny).rotateX(-Math.PI / 2).translate(450, 0, 600);
    const p = g.attributes.position!;
    for (let i = 0; i < p.count; i++) p.setY(i, this.h(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const boden = new THREE.Mesh(g, this.mat({ map: karte, roughness: 1, alphaTest: 0.5 }));
    boden.receiveShadow = true;
    this.szene.add(boden);
    this.baueFolie(g, k);

    // Schnittkante mit Erdschichten
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 64;
    const w = c.getContext('2d')!;
    for (const [f, y, h] of [['#5f7a3c', 0, 5], ['#4b3624', 5, 14], ['#7a5637', 19, 13], ['#a37b4e', 32, 12], ['#8a8378', 44, 20]] as const) {
      w.fillStyle = f;
      w.fillRect(0, y, 512, h);
    }
    const z = folge(7);
    for (let i = 0; i < 900; i++) {
      w.fillStyle = z() < 0.5 ? '#0002' : '#fff2';
      w.fillRect(z() * 512, 6 + z() * 58, 1 + z() * 5, 1 + z() * 2);
    }
    const erde = new THREE.CanvasTexture(c);
    erde.wrapS = THREE.RepeatWrapping;
    erde.colorSpace = THREE.SRGBColorSpace;
    const pos: number[] = [], uv: number[] = [], ix: number[] = [];
    for (const l of k.laender)
      for (const a of l.r) {
        let s = 0;
        for (let i = 0; i < a.length - 2; i += 2) {
          const [x, y, X, Y] = a.slice(i, i + 4) as [number, number, number, number];
          const e = Math.hypot(X - x, Y - y), n = pos.length / 3;
          pos.push(x, this.h(x, y) - 0.25, y, X, this.h(X, Y) - 0.25, Y, x, -DICKE, y, X, -DICKE, Y);
          uv.push(s / 90, 1, (s + e) / 90, 1, s / 90, 0, (s + e) / 90, 0);
          ix.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
          s += e;
        }
      }
    const wand = new THREE.BufferGeometry();
    wand.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    wand.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    wand.setIndex(ix);
    wand.computeVertexNormals();
    const rand = new THREE.Mesh(wand, this.mat({ map: erde, roughness: 1, side: THREE.DoubleSide }));
    rand.castShadow = rand.receiveShadow = true;
    this.szene.add(rand);
  }

  /** Durchscheinende Folie über dem Gelände, auf der die Filter die Länder einfärben. */
  private baueFolie(g: THREE.BufferGeometry, k: Karte) {
    this.grenzen = k.laender;
    this.laender = k.laender.map(({ n, r }) => {
      const flaeche = (a: number[]) => {
        let f = 0, x = 0, y = 0;
        for (let i = 0; i < a.length - 2; i += 2) {
          const [p, q, P, Q] = a.slice(i, i + 4) as [number, number, number, number], c = p * Q - P * q;
          f += c;
          x += (p + P) * c;
          y += (q + Q) * c;
        }
        return { f: Math.abs(f), x: x / (3 * f), y: y / (3 * f) };
      };
      const m = r.map(flaeche).sort((a, b) => b.f - a.f)[0]!, [dx, dy] = SCHILD[n] ?? [0, 0];
      return { n, mitte: [m.x + dx, m.y + dy] };
    });
    const c = document.createElement('canvas');
    c.width = 1350;
    c.height = 1800;
    const bild = new THREE.CanvasTexture(c);
    bild.colorSpace = THREE.SRGBColorSpace;
    bild.anisotropy = 4;
    const netz = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: bild, transparent: true, opacity: 0.86, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    netz.position.y = 0.5;
    netz.visible = false;
    this.szene.add(netz);
    this.folie = { netz, c: c.getContext('2d')!, bild };
  }

  /** Färbt die Länder ein, null zeigt wieder die Landschaft. Bäume, Häuser und Kraftwerke treten solange zurück. */
  faerbe(farben: Record<string, string> | null) {
    if (!this.folie) return;
    const { netz, c, bild } = this.folie;
    netz.visible = !!farben;
    for (const o of this.zierde) o.visible = !farben;
    if (farben) {
      c.setTransform(1.5, 0, 0, 1.5, 0, 0);
      c.clearRect(0, 0, 900, 1200);
      c.lineJoin = 'round';
      const zeichne = (r: number[][]) => {
        c.beginPath();
        for (const a of r) for (let i = 0; i < a.length; i += 2) c[i ? 'lineTo' : 'moveTo'](a[i]!, a[i + 1]!);
      };
      // Stadtstaaten zuletzt, sonst deckt das Umland sie zu
      const klein = ['Berlin', 'Hamburg', 'Bremen'];
      for (const l of [...this.grenzen].sort((a, b) => Number(klein.includes(a.n)) - Number(klein.includes(b.n)))) {
        zeichne(l.r);
        c.fillStyle = farben[l.n] ?? '#9aa3aa';
        c.fill('evenodd');
        c.strokeStyle = '#fffdf4';
        c.lineWidth = 2.2;
        c.stroke();
      }
      bild.needsUpdate = true;
    }
    this.re.shadowMap.needsUpdate = this.noetig = true;
  }

  /** Der alte Tisch kennt je Land nur eine Farbe: die der Partei, die führt */
  zeige(_filter: FilterId | null, farben: Record<string, string[]> | null) {
    this.faerbe(farben && Object.fromEntries(Object.entries(farben).map(([n, f]) => [n, f[0] ?? PARTEI_FARBE.andere])));
  }

  private landBei(px: number, py: number): string | null {
    const strahl = new THREE.Raycaster(), p = new THREE.Vector3();
    strahl.setFromCamera(new THREE.Vector2((px / this.halter.clientWidth) * 2 - 1, 1 - (py / this.halter.clientHeight) * 2), this.cam);
    if (!strahl.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -4), p)) return null;
    const drin = (a: number[]) => {
      let ja = false;
      for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2)
        if (a[i + 1]! > p.z !== a[j + 1]! > p.z && p.x < ((a[j]! - a[i]!) * (p.z - a[i + 1]!)) / (a[j + 1]! - a[i + 1]!) + a[i]!) ja = !ja;
      return ja;
    };
    const treffer = this.grenzen.filter((l) => l.r.some(drin)).map((l) => l.n);
    return treffer.find((n) => n === 'Berlin' || n === 'Bremen' || n === 'Hamburg') ?? treffer[0] ?? null;
  }

  private viele<X>(liste: X[], g: THREE.BufferGeometry, rauheit: number, setze: (x: X, m: THREE.Matrix4, c: THREE.Color, i: number) => void) {
    const n = new THREE.InstancedMesh(g, this.mat({ roughness: rauheit }), liste.length);
    const m = new THREE.Matrix4(), c = new THREE.Color();
    liste.forEach((x, i) => {
      setze(x, m, c, i);
      n.setMatrixAt(i, m);
      n.setColorAt(i, c);
    });
    n.castShadow = n.receiveShadow = true;
    n.frustumCulled = false;
    this.zierde.push(n);
    this.szene.add(n);
    return n;
  }

  private baueHaeuser(k: Karte) {
    const s = STUFEN[this.stufe], v = new THREE.Vector3(), gr = new THREE.Vector3(), q = new THREE.Quaternion(), hoch = new THREE.Vector3(0, 1, 0);
    const jede = (l: number[][], anteil: number) => l.filter((_, i) => (i * 0.618034) % 1 < anteil);
    const haus = jede(k.haus, s.haus), kasten = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const wand = ['#e6e9ea', '#cdd5da', '#b9c4cc'], dach = ['#b4452f', '#9c3a2a', '#c2583a', '#6a6f75'];
    this.viele(haus, kasten, 0.7, ([x, y, , b, h, w], m, c, i) => {
      m.compose(v.set(x!, this.h(x!, y!) - 0.2, y!), q.setFromAxisAngle(hoch, w!), gr.set(b!, h!, b! * 0.8));
      c.set(wand[i % 3]!);
    });
    this.viele(haus.filter((h) => h[4]! < 5), new THREE.ConeGeometry(0.76, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0), 0.8, ([x, y, , b, h, w], m, c, i) => {
      m.compose(v.set(x!, this.h(x!, y!) - 0.2 + h!, y!), q.setFromAxisAngle(hoch, w!), gr.set(b! * 1.15, b! * 0.6, b! * 0.95));
      c.set(dach[i % 4]!);
    });
    const gruen = ['#2f5a34', '#3b6b3a', '#27502f', '#4a7a40'];
    this.viele(jede(k.wald, s.baum), new THREE.ConeGeometry(1, 1, this.stufe === 'sparsam' ? 4 : 6).translate(0, 0.5, 0), 1, ([x, y, z], m, c) => {
      const d = 1.5 + z! * 0.6 + (this.stufe === 'sparsam' ? 0.7 : 0);
      m.compose(v.set(x!, this.h(x!, y!) - 0.3, y!), q.identity(), gr.set(d, 4 + z! * 2.6, d));
      c.set(gruen[(z! * 4) | 0]!);
    });
  }

  private baueKraftwerke(k: Karte) {
    const teile = new Map<string, THREE.BufferGeometry[]>();
    const quellen: NonNullable<typeof this.rauch>['quellen'] = [];
    const turm = new THREE.LatheGeometry([[2.1, 0], [1.65, 1.6], [1.32, 3.2], [1.25, 4.1], [1.4, 5]].map(([a, b]) => new THREE.Vector2(a, b)), 20);
    for (const [art, mw, x, y, name] of k.kw) {
      const s = 2 + mw / 2600, basis = new THREE.Matrix4().compose(
        new THREE.Vector3(x, this.h(x, y) - 0.15, y), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -0.35), new THREE.Vector3(s, s, s));
      const dazu = (farbe: string, g: THREE.BufferGeometry, a = 0, b = 0, c = 0) => {
        const n = (g.index ? g.toNonIndexed() : g.clone()).translate(a, b, c).applyMatrix4(basis);
        (teile.get(farbe) ?? teile.set(farbe, []).get(farbe)!).push(n);
      };
      if (art === 'Nuclear') {
        dazu('#d9dcda', turm);
        dazu('#e9e6dc', new THREE.CylinderGeometry(1.35, 1.35, 1.6, 18), 4, 0.8, 0.6);
        dazu('#e9e6dc', new THREE.SphereGeometry(1.35, 18, 10, 0, 7, 0, 1.6), 4, 1.6, 0.6);
        dazu('#8c979e', new THREE.BoxGeometry(3, 1.5, 1.6), 3.8, 0.75, 2.6);
      } else if (art === 'Coal') {
        dazu('#d9dcda', turm);
        dazu('#5d6a72', new THREE.BoxGeometry(2.4, 3.2, 2.2), 3.8, 1.6, 0);
        dazu('#8c979e', new THREE.BoxGeometry(4.4, 1.3, 1.8), 4, 0.65, 2.1);
        dazu('#d9dcda', new THREE.CylinderGeometry(0.28, 0.4, 7, 10), 6.1, 3.5, 0);
        dazu('#b33a2e', new THREE.CylinderGeometry(0.31, 0.33, 0.8, 10), 6.1, 6.2, 0);
      } else {
        dazu('#8c979e', new THREE.BoxGeometry(3.6, 1.6, 2), 0, 0.8, 0);
        dazu('#d9dcda', new THREE.CylinderGeometry(0.26, 0.32, 4, 10), 1.1, 2, 1.4);
        dazu('#d9dcda', new THREE.CylinderGeometry(0.26, 0.32, 4, 10), -0.6, 2, 1.4);
      }
      if (art !== 'Gas') quellen.push({ x, y: this.h(x, y) + 5.6 * s, z: y, g: s, name, atom: art === 'Nuclear', an: 1 });
    }
    for (const [farbe, g] of teile) {
      const n = new THREE.Mesh(mergeGeometries(g), this.mat({ color: farbe, roughness: 0.8 }));
      n.castShadow = true;
      this.zierde.push(n);
      this.szene.add(n);
    }
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), this.mat({ color: '#fff', transparent: true, opacity: 0.36, roughness: 1, depthWrite: false }), quellen.length * 6);
    mesh.frustumCulled = false;
    this.zierde.push(mesh);
    this.szene.add(mesh);
    this.rauch = { mesh, quellen };
    this.bewegeRauch();
  }

  private bewegeRauch() {
    if (!this.rauch) return;
    const m = new THREE.Matrix4(), t = this.uhr * 0.22;
    this.rauch.quellen.forEach((q, i) => {
      for (let j = 0; j < 6; j++) {
        const a = (j / 6 + t + i * 0.13) % 1, w = a * 6, g = q.an * q.g * (0.7 + w * 0.32) * (a > 0.85 ? (1 - a) / 0.15 : 1) * Math.min(1, a * 8);
        m.makeScale(g, g, g).setPosition(q.x + w * 0.62 * q.g, q.y + w * q.g, q.z - w * 0.2 * q.g);
        this.rauch!.mesh.setMatrixAt(i * 6 + j, m);
      }
    });
    this.rauch.mesh.instanceMatrix.needsUpdate = true;
  }

  private baueAutos(k: Karte) {
    const z = folge(5), bahn = k.bahnen.map(({ p }) => {
      const s = [0];
      for (let i = 2; i < p.length; i += 2) s.push(s.at(-1)! + Math.hypot(p[i]! - p[i - 2]!, p[i + 1]! - p[i - 1]!));
      return { p, s };
    });
    const gewicht = k.bahnen.map((b, i) => bahn[i]!.s.at(-1)! * (0.25 + b.last * b.last)), summe = gewicht.reduce((a, b) => a + b, 0);
    const wagen = Array.from({ length: STUFEN[this.stufe].auto }, () => {
      let r = z() * summe, b = 0;
      while (b < bahn.length - 1 && (r -= gewicht[b]!) > 0) b++;
      return { b, s: z() * bahn[b]!.s.at(-1)!, v: (5 + z() * 3) * (1.15 - k.bahnen[b]!.last * 0.8) };
    });
    const farbe = ['#f4f5f5', '#d6322a', '#1457A8', '#22282d', '#f2b90f'];
    const mesh = this.viele(wagen, new THREE.BoxGeometry(3.4, 1.3, 1.6).translate(0, 0.65, 0), 0.3, (_w, m, c, i) => {
      m.identity();
      c.set(farbe[i % 5]!);
    });
    mesh.castShadow = false;
    this.autos = { mesh, bahn, wagen };
    this.fahre(0);
  }

  private fahre(dt: number) {
    if (!this.autos) return;
    const { mesh, bahn, wagen } = this.autos, m = new THREE.Matrix4();
    wagen.forEach((w, i) => {
      const { p, s } = bahn[w.b]!;
      w.s = (w.s + w.v * dt) % s.at(-1)!;
      let a = 0, b = s.length - 1;
      while (b - a > 1) {
        const mitte = (a + b) >> 1;
        if (s[mitte]! <= w.s) a = mitte;
        else b = mitte;
      }
      const f = (w.s - s[a]!) / (s[b]! - s[a]! || 1), x0 = p[a * 2]!, y0 = p[a * 2 + 1]!, x1 = p[b * 2]!, y1 = p[b * 2 + 1]!;
      const x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f;
      m.makeRotationY(Math.atan2(-(y1 - y0), x1 - x0)).setPosition(x, this.h(x, y) + 0.1, y);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }

  private baueFiguren() {
    const g = mergeGeometries([new THREE.CylinderGeometry(0.5, 1.15, 2.6, 12).translate(0, 1.3, 0), new THREE.SphereGeometry(0.85, 12, 9).translate(0, 3.2, 0)]);
    this.figuren = new THREE.InstancedMesh(g, this.mat({ roughness: 0.55 }), 240);
    this.figuren.count = 0;
    this.figuren.castShadow = true;
    this.figuren.frustumCulled = false;
    this.szene.add(this.figuren);
  }

  /** Stellt Holzfiguren an einen Ort. Sie bleiben stehen, bis `raeumeFiguren` kommt. */
  stelleFiguren(name: string, anzahl: number, farbe: string) {
    const [x, y] = ort(name), z = folge(Math.round(x * 91 + y * 7) + 1), m = new THREE.Matrix4(), c = new THREE.Color(farbe);
    for (let i = 0; i < anzahl && this.figuren.count < 240; i++) {
      const a = z() * 6.3, r = 5 + Math.sqrt(z()) * 11, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r, s = 1.25 + z() * 0.4;
      m.makeScale(s, s, s).setPosition(X, this.h(X, Y), Y);
      this.figuren.setMatrixAt(this.figuren.count, m);
      this.figuren.setColorAt(this.figuren.count++, c);
    }
    this.figuren.instanceMatrix.needsUpdate = true;
    if (this.figuren.instanceColor) this.figuren.instanceColor.needsUpdate = true;
    this.re.shadowMap.needsUpdate = this.noetig = true;
  }
  raeumeFiguren() {
    this.figuren.count = 0;
    this.re.shadowMap.needsUpdate = this.noetig = true;
  }

  private baueKram() {
    const c = document.createElement('canvas');
    c.width = c.height = this.stufe === 'sparsam' ? 1024 : 2048;
    const w = c.getContext('2d')!, z = folge(11);
    w.scale(c.width / 2048, c.width / 2048);
    for (let b = 0; b < 9; b++) {
      const y = b * 228;
      w.fillStyle = ['#b98d5e', '#b08455', '#c0956a', '#ab7f52'][b % 4]!;
      w.fillRect(0, y, 2048, 228);
      for (let i = 0; i < 70; i++) {
        w.strokeStyle = z() < 0.5 ? '#6b472322' : '#e8c79a22';
        w.lineWidth = 1 + z() * 3;
        w.beginPath();
        const q = y + z() * 226;
        w.moveTo(0, q);
        w.bezierCurveTo(600, q + z() * 16 - 8, 1400, q + z() * 16 - 8, 2048, q + z() * 8 - 4);
        w.stroke();
      }
      w.fillStyle = '#3d2814';
      w.fillRect(0, y, 2048, 3);
    }
    const holz = new THREE.CanvasTexture(c);
    holz.colorSpace = THREE.SRGBColorSpace;
    holz.anisotropy = 8;
    const tisch = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), this.mat({ map: holz, roughness: 0.75 }));
    tisch.position.set(480, -DICKE, 640);
    tisch.receiveShadow = true;
    this.szene.add(tisch);
    const dazu = (g: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, zz = 0) => {
      const o = new THREE.Mesh(geo, m);
      o.position.set(x, y, zz);
      o.castShadow = true;
      g.add(o);
      return o;
    };
    const blech = this.mat({ color: '#cfd3d6', roughness: 0.35, metalness: 0.5 });
    ['#1b1d20', '#d6322a', '#3f9a3a', '#f2c30f', '#8d1f4f', '#1f86c8'].forEach((f, i) => {
      const g = new THREE.Group();
      dazu(g, new THREE.CylinderGeometry(19, 19, 30, 36), blech, 0, 15);
      dazu(g, new THREE.CylinderGeometry(19.15, 19.15, 15, 36), this.mat({ color: f, roughness: 0.6 }), 0, 14);
      dazu(g, new THREE.TorusGeometry(18.6, 1.3, 8, 36).rotateX(Math.PI / 2), blech, 0, 30);
      dazu(g, new THREE.CylinderGeometry(17.4, 17.4, 1, 36), this.mat({ color: f, roughness: 0.12 }), 0, 30.2);
      g.position.set(862 + (i % 2) * 46 + (i >> 1) * 6, -DICKE, 250 + (i >> 1) * 50);
      this.szene.add(g);
    });
    const stift = new THREE.Group();
    dazu(stift, new THREE.CylinderGeometry(4, 4, 210, 6).rotateZ(Math.PI / 2), this.mat({ color: '#e7b321', roughness: 0.5 }), 0, 4);
    dazu(stift, new THREE.ConeGeometry(4, 16, 6).rotateZ(-Math.PI / 2), this.mat({ color: '#e3c49a' }), 113, 4);
    dazu(stift, new THREE.ConeGeometry(1.4, 5.5, 6).rotateZ(-Math.PI / 2), this.mat({ color: '#222' }), 119, 4);
    stift.position.set(150, -DICKE, 900);
    stift.rotation.y = 1;
    this.szene.add(stift);
    // Regierungsfahnen
    for (const [g, name] of [['bw', 'Stuttgart'], ['st', 'Magdeburg'], ['bund', 'Berlin']] as const) {
      const [x, y] = ort(name), f = new THREE.Group();
      dazu(f, new THREE.CylinderGeometry(0.45, 0.45, 30, 8), this.mat({ color: '#efe6d2' }), 0, 15);
      const tuch = new THREE.PlaneGeometry(15, 9, 10, 1).translate(7.5, 25, 0), p = tuch.attributes.position!;
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 0.6) * 0.9);
      tuch.computeVertexNormals();
      this.fahnen[g] = dazu(f, tuch, this.mat({ color: '#1b1d20', side: THREE.DoubleSide, roughness: 0.9 }));
      f.position.set(x + 9, this.h(x + 9, y - 6), y - 6);
      this.szene.add(f);
    }
    // Die Katze gehört niemandem und kommt, wann sie will.
    const fell = this.mat({ color: '#6b625a', roughness: 1 });
    dazu(this.katze, new THREE.CapsuleGeometry(13, 34, 6, 14).rotateZ(Math.PI / 2), fell, 0, 30);
    dazu(this.katze, new THREE.SphereGeometry(12, 16, 12), fell, 34, 42);
    for (const s of [-1, 1]) dazu(this.katze, new THREE.ConeGeometry(4.5, 10, 4), fell, 34, 55, s * 6.5);
    for (const [x, s] of [[-18, -1], [-18, 1], [18, -1], [18, 1]] as const) dazu(this.katze, new THREE.CylinderGeometry(3, 3.4, 22, 8), fell, x, 11, s * 6.5);
    dazu(this.katze, new THREE.CapsuleGeometry(2.6, 34, 4, 8).rotateZ(-0.7), fell, -40, 48);
    this.katze.visible = false;
    this.szene.add(this.katze);
  }

  /** Eine Farbe je Partei, als Streifen von oben nach unten */
  setzeFahne(g: Gebiet, farben: string[]) {
    const stoff = this.fahnen[g]?.material as THREE.MeshLambertMaterial | undefined;
    if (!stoff) return;
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 60;
    const w = c.getContext('2d')!;
    farben.forEach((f, i) => {
      w.fillStyle = f;
      w.fillRect(0, (i * 60) / farben.length, 4, 60 / farben.length);
    });
    stoff.map?.dispose();
    stoff.map = new THREE.CanvasTexture(c);
    stoff.map.colorSpace = THREE.SRGBColorSpace;
    stoff.color.set('#fff');
    stoff.needsUpdate = true;
    this.noetig = true;
  }

  /** Abgeschaltete Kraftwerke dampfen nicht mehr. */
  setzeAtom(a: AtomAntwort | null) {
    if (!this.rauch) return;
    for (const q of this.rauch.quellen) if (q.atom) q.an = !a || a === 'pruefen' ? 1 : GANZ.includes(q.name) ? 0 : HALB.includes(q.name) ? 0.55 : 1;
    this.bewegeRauch();
    this.noetig = true;
  }

  setzeTageszeit(t: number) {
    if (Math.abs(t - this.zeit) < 0.01) return;
    if (this.ruhig) {
      this.beleuchte(t);
      this.re.shadowMap.needsUpdate = this.noetig = true;
    } else this.lichtFlug = { von: this.zeit, nach: t, t: 0 };
  }

  spanneFaeden(liste: Faden[]) {
    for (const f of this.faeden) {
      f.netz.geometry.dispose();
      (f.netz.material as THREE.Material).dispose();
      this.szene.remove(f.netz);
    }
    this.faeden = liste.map(({ von, nach, gut }, i) => {
      const [x, y] = ort(von), [X, Y] = nach, weit = Math.hypot(X - x, Y - y);
      const kurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(x, this.h(x, y) + 2, y), new THREE.Vector3((x + X) / 2, 18 + weit * 0.5, (y + Y) / 2), new THREE.Vector3(X, this.h(X, Y) + 2, Y));
      const netz = new THREE.Mesh(new THREE.TubeGeometry(kurve, 40, 2.6, 8), this.mat({ color: gut ? '#2fa75f' : '#e0452b', roughness: 0.6, emissive: gut ? '#0c3a1e' : '#4a0f06' }));
      const laenge = netz.geometry.index!.count;
      netz.geometry.setDrawRange(0, this.ruhig ? laenge : 0);
      this.szene.add(netz);
      return { netz, t: this.ruhig ? 1 : -i * 0.35, laenge };
    });
    this.noetig = true;
  }

  /** oben: Der Ort liegt in der oberen Bildhälfte, weil unten etwas davor steht */
  fliege(ziel: Blick | { ort: string; oben?: boolean }, sofort = false) {
    let nach: Kamera;
    if (typeof ziel === 'string') nach = this.ziel(ziel);
    else {
      const [x, y] = ort(ziel.ort);
      nach = { x: x + 14, y: y + (ziel.oben ? 85 : 6), d: 520, e: 33, w: 0 };
    }
    if (sofort || this.ruhig) {
      this.ist = nach;
      this.flug = null;
    } else this.flug = { von: { ...this.ist }, nach, t: 0, dauer: 1.5 };
    this.noetig = true;
  }

  private steuerung() {
    let zieht: { x: number; y: number } | null = null, weit = 0;
    const l = this.leinwand;
    l.addEventListener('pointerdown', (e) => {
      zieht = { x: e.clientX, y: e.clientY };
      weit = 0;
      l.setPointerCapture(e.pointerId);
    });
    l.addEventListener('pointermove', (e) => {
      if (!zieht) return;
      this.flug = null;
      const dx = e.clientX - zieht.x, dy = e.clientY - zieht.y;
      weit += Math.abs(dx) + Math.abs(dy);
      zieht = { x: e.clientX, y: e.clientY };
      if (e.shiftKey || e.buttons === 2) {
        this.ist.w = Math.max(-0.9, Math.min(0.9, this.ist.w - dx * 0.004));
        this.ist.e = Math.max(22, Math.min(80, this.ist.e + dy * 0.15));
      } else {
        const s = this.ist.d * 0.00042, c = Math.cos(this.ist.w), n = Math.sin(this.ist.w);
        this.ist.x = Math.max(60, Math.min(860, this.ist.x - (dx * c + dy * n * 1.4) * s));
        this.ist.y = Math.max(60, Math.min(1160, this.ist.y - (dy * c * 1.4 - dx * n) * s));
      }
      this.noetig = true;
    });
    l.addEventListener('pointerup', (e) => {
      if (zieht && weit < 5 && e.button === 0) this.beimKlick(this.landBei(e.clientX, e.clientY));
    });
    for (const n of ['pointerup', 'pointercancel']) l.addEventListener(n, () => (zieht = null));
    l.addEventListener('contextmenu', (e) => e.preventDefault());
    l.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.flug = null;
      this.ist.d = Math.max(260, Math.min(2600, this.ist.d * Math.exp(e.deltaY * 0.001)));
      this.noetig = true;
    }, { passive: false });
  }

  /** Bildschirmposition einer Stelle auf dem Tisch, null wenn sie hinter der Kamera liegt. */
  aufBild(x: number, y: number, hoch = 0): { x: number; y: number } | null {
    const v = new THREE.Vector3(x, this.h(x, y) + hoch, y).project(this.cam);
    if (v.z > 1) return null;
    return { x: ((v.x + 1) * this.halter.clientWidth) / 2, y: ((1 - v.y) * this.halter.clientHeight) / 2 };
  }
  get weit() {
    return this.ist.d > 1500;
  }

  /** Bild des Tisches für den Testzettel. */
  foto() {
    this.re.render(this.szene, this.cam);
    return this.leinwand.toDataURL('image/jpeg', 0.7);
  }

  halt(an: boolean) {
    this.laeuft = !an;
    this.noetig = true;
  }

  weg() {
    if (this.abgebaut) return;
    this.abgebaut = true;
    this.beimVerlust = () => {};
    this.re.setAnimationLoop(null);
    this.beobachter.disconnect();
    this.szene.traverse((o) => {
      const { geometry, material } = o as THREE.Mesh;
      geometry?.dispose();
      for (const m of [material].flat() as THREE.MeshStandardMaterial[]) {
        m?.map?.dispose();
        m?.dispose();
      }
    });
    this.re.dispose();
    // Der Browser erlaubt nur wenige Grafikkontexte, deshalb sofort freigeben
    this.re.forceContextLoss();
    this.leinwand.remove();
  }

  private schritt(t: number) {
    const dt = Math.min(0.1, (t - this.letzte) / 1000);
    this.letzte = t;
    if (document.hidden) return;
    if (this.flug) {
      const f = this.flug;
      f.t = Math.min(1, f.t + dt / f.dauer);
      const s = sanft(f.t);
      for (const k of ['x', 'y', 'e', 'w'] as const) this.ist[k] = f.von[k] + (f.nach[k] - f.von[k]) * s;
      // unterwegs etwas Abstand nehmen, damit man sieht, wohin es geht
      this.ist.d = f.von.d + (f.nach.d - f.von.d) * s + Math.sin(f.t * Math.PI) * Math.min(500, Math.hypot(f.nach.x - f.von.x, f.nach.y - f.von.y));
      if (f.t === 1) this.flug = null;
      this.noetig = true;
    }
    if (this.lichtFlug) {
      const f = this.lichtFlug;
      f.t = Math.min(1, f.t + dt / 1.6);
      this.beleuchte(f.von + (f.nach - f.von) * sanft(f.t));
      if (f.t === 1) {
        this.lichtFlug = null;
        this.re.shadowMap.needsUpdate = true;
      }
      this.noetig = true;
    }
    for (const f of this.faeden)
      if (f.t < 1) {
        f.t = Math.min(1, f.t + dt / 0.9);
        f.netz.geometry.setDrawRange(0, Math.floor((Math.max(0, f.t) * f.laenge) / 6) * 6);
        this.noetig = true;
      }
    const lebt = this.stufe === 'hoch' && !this.ruhig && this.laeuft;
    if (lebt) {
      this.uhr += dt;
      this.fahre(dt);
      this.bewegeRauch();
      this.laufeKatze(dt);
    }
    if (!lebt && !this.noetig) return;
    this.noetig = false;
    const { x, y, d, e, w } = this.ist, r = (e * Math.PI) / 180;
    this.cam.position.set(x + Math.sin(w) * Math.cos(r) * d, Math.sin(r) * d, y + Math.cos(w) * Math.cos(r) * d);
    this.cam.lookAt(x, 0, y);
    if (this.istGerade) {
      // So viel, wie die schräge Kamera in der Bildmitte zeigt. Abstände, Flüge und Mausrad bleiben dadurch gleich
      const o = this.gleich, halb = d * Math.tan((WINKEL * Math.PI) / 360), b = halb * this.schraeg.aspect;
      Object.assign(o, { left: -b, right: b, top: halb, bottom: -halb });
      o.updateProjectionMatrix();
    }
    this.cam.updateMatrixWorld();
    this.re.render(this.szene, this.cam);
    this.bilder++;
    this.beimBild();
  }

  private laufeKatze(dt: number) {
    if (this.katzeT < 0) {
      if ((this.katzeAb -= dt) < 0) this.katzeT = 0;
      return;
    }
    this.katzeT += dt / 16;
    this.katze.visible = this.katzeT < 1;
    this.katze.position.set(-250 + this.katzeT * 1500, -DICKE + Math.abs(Math.sin(this.katzeT * 60)) * 2, 1230);
    this.katze.rotation.z = Math.sin(this.katzeT * 60) * 0.03;
    if (this.katzeT >= 1) {
      this.katzeT = -1;
      this.katzeAb = 80;
    }
  }
}
