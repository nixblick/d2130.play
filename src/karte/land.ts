import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AtomAntwort, Partei } from '../regeln/typen';
import type { Blick, Faden, Stufe } from '../tisch/tisch';
import { register } from '../inhalte/fragen';
import { PARTEI_FARBE } from '../ansicht/namen';
import type { Frei, Karte } from './art';
import { FAHRPLAN, type Bus } from '../inhalte/bus';
import { landWert, LAENDER, WERTE, wertFarbe, type FilterId } from '../inhalte/laender';

/**
 * Die Karte ohne Tisch. 1 Einheit = 1 km, flächentreu, x nach Osten, z nach Süden, y nach oben.
 * Der Boden liegt genau in der Bildebene, jedes Land hat denselben Maßstab. Was in die Höhe ragt, wird schräg nach oben
 * gezeichnet (KIPP), wie auf einer gemalten Karte. So bleibt die Karte sauber, und Windräder sind trotzdem zu erkennen.
 */
const KIPP = 0.78;
export type Ebene = FilterId | null;
interface Daten { grenzen: number[][]; deutschland: number[][]; laender: { n: string; r: number[][] }[]; kw: [string, number, number, number, string][] }
interface Netze {
  bahnen: { last: number; p: number[] }[]; zuege: { n: number; von: string; nach: string; p: number[] }[];
  flughafen: Record<string, [number, number]>; fluege: [string, string, number][]; pendler: [string, string, number][];
}
export interface Sicht { x: number; y: number; h: number }
/** Anker der Pendlerströme, ungefähr dort, wo die meisten Menschen des Landes wohnen (SPIELANNAHME) */
const ANKER: Record<string, [number, number]> = {
  'Schleswig-Holstein': [-32, -315], Hamburg: [-30, -272], Niedersachsen: [-62, -150], Bremen: [-112, -222], 'Nordrhein-Westfalen': [-226, -48], Hessen: [-118, 92], 'Rheinland-Pfalz': [-196, 148],
  'Baden-Württemberg': [-92, 262], Bayern: [82, 268], Saarland: [-256, 196], Berlin: [200, -152], Brandenburg: [252, -92], 'Mecklenburg-Vorpommern': [118, -300], Sachsen: [182, 6], 'Sachsen-Anhalt': [84, -88], Thüringen: [48, 18],
};
/** Wo das Schild eines Landes steht. Von Hand gesetzt, damit sich keine zwei berühren */
const MITTE: Record<string, [number, number]> = {
  'Schleswig-Holstein': [-52, -352], Hamburg: [-24, -277], Niedersachsen: [-108, -172], Bremen: [-116, -228], 'Nordrhein-Westfalen': [-212, -40], Hessen: [-100, 70], 'Rheinland-Pfalz': [-222, 128],
  'Baden-Württemberg': [-104, 290], Bayern: [82, 268], Saarland: [-250, 196], Berlin: [200, -158], Brandenburg: [226, -96], 'Mecklenburg-Vorpommern': [130, -286], Sachsen: [196, 14], 'Sachsen-Anhalt': [84, -88], Thüringen: [34, 22],
};
const GRAD = Math.PI / 180, LO0 = 10.45 * GRAD, LA0 = 51.1 * GRAD, RADIUS = 6371.0072;
/** Grad in Kilometer auf der Karte: flächentreu (Lambert azimutal), Mitte 10,45 Ost 51,1 Nord */
export function projiziere(lo: number, la: number): [number, number] {
  const l = lo * GRAD - LO0, p = la * GRAD, k = Math.sqrt(2 / (1 + Math.sin(LA0) * Math.sin(p) + Math.cos(LA0) * Math.cos(p) * Math.cos(l)));
  return [RADIUS * k * Math.cos(p) * Math.sin(l), -RADIUS * k * (Math.cos(LA0) * Math.sin(p) - Math.sin(LA0) * Math.cos(p) * Math.cos(l))];
}
/** Deutschland, links, oben, rechts, unten */
export const DEUTSCHLAND = [-321, -443, 318, 426] as const;
/** Standorte, deren Reaktoren nach dem 14.03.2011 ganz oder zur Hälfte stillstanden, wie auf dem alten Tisch */
const GANZ = ['Biblis', 'Unterweser', 'Brunsbüttel', 'Krümmel'];
const HALB = ['Neckarwestheim', 'Philippsburg', 'Isar'];
/** Stehen in der Datenbank, liefen im März 2011 aber noch nicht */
const IM_BAU = ['Hamburg-Moorburg', 'BoA 2', 'Trianel Kohlekraftwerk Lünen'];
/** Was gebacken ist, in Kilometern: links, oben, Breite, Höhe (docs/design/karte-2/quelle/backe.py). Weiter hinaus zeigt die Karte nie */
export const GELAENDE = [-1200, -700, 2300, 1400] as const;
const STUFEN = {
  hoch: { pixel: 1.5, glatt: true, auto: 260, pause: 0 },
  mittel: { pixel: 1, glatt: true, auto: 150, pause: 32 },
  sparsam: { pixel: 1, glatt: true, auto: 90, pause: 0 },
} as const;
type Ding = { x: number; z: number; g: number; a: number; v: number };

const folge = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const sanft = (t: number) => t * t * (3 - 2 * t);

/** Sonnenstand als Vektor (Osten, oben, Süden). Dieselbe Rechnung steht im Shader für jeden Punkt der Karte */
export function sonne(uhr: number, tag: number, lon = 10.45, lat = 51.1) {
  const d = (-23.44 * Math.PI / 180) * Math.cos((2 * Math.PI * (tag + 10)) / 365), h = ((uhr - 1 - 12) * 15 + lon) * Math.PI / 180, p = lat * Math.PI / 180;
  return new THREE.Vector3(-Math.cos(d) * Math.sin(h), Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(h), Math.cos(d) * Math.cos(h) * Math.sin(p) - Math.sin(d) * Math.cos(p));
}
const LICHT = /* glsl */ `
uniform float uhr, tag, lauf, klar;
vec3 sonne(vec2 p){
  float lat=radians(51.1-p.y/111.2), lon=10.45+p.x/(111.3*cos(lat)), d=radians(-23.44)*cos(6.28318*(tag+10.)/365.), h=radians((uhr-13.)*15.+lon);
  return vec3(-cos(d)*sin(h), sin(lat)*sin(d)+cos(lat)*cos(d)*cos(h), cos(d)*cos(h)*sin(lat)-sin(d)*cos(lat));
}
float hell(vec3 s){ return smoothstep(-.13,.16,s.y); }
// Farbe des Tageslichts: nachts blau, bei tiefer Sonne warm, mittags neutral
vec3 tageslicht(vec3 s){
  vec3 nacht=vec3(.20,.25,.43), rand=vec3(1.0,.89,.87), warm=vec3(1.05,.98,.90), mittag=vec3(1.03,1.02,.98);
  vec3 c=mix(nacht,rand*.88,smoothstep(-.16,.0,s.y)); c=mix(c,warm,smoothstep(.0,.16,s.y)); c=mix(c,mittag,smoothstep(.16,.42,s.y));
  // Zeigt die Karte Werte, muss man die Farben auch nachts vergleichen können
  return mix(c,vec3(1.),klar*.72);
}
float zz(vec2 p){ vec3 q=fract(vec3(mod(p,vec2(289.)).xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float rausch(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(zz(i),zz(i+vec2(1,0)),f.x),mix(zz(i+vec2(0,1)),zz(i+vec2(1,1)),f.x),f.y); }
float wolke(vec2 p){ vec2 q=(p-vec2(lauf*46.,lauf*-15.))/150.; q+=vec2(rausch(q*1.7+9.),rausch(q*1.7+31.))*.55; float n=rausch(q)*.44+rausch(q*2.13+3.)*.27+rausch(q*4.4+7.)*.15+rausch(q*9.1+5.)*.09+rausch(q*18.7)*.05; return smoothstep(.55,.80,n); }
`;

export class Land implements Karte {
  readonly neu = true;
  readonly leinwand: HTMLCanvasElement;
  bilder = 0;
  sicht: Sicht = { x: 0, y: -8, h: 905 };
  /** Uhrzeit in Stunden, Tag im Jahr */
  uhr = 8;
  tag = 59;
  ebene: Ebene = null;
  /** Atomkraftwerke, die nicht mehr dampfen */
  aus = new Set<string>();
  /** Sekunden, die wirklich vergehen: für alles, was sich immer bewegt */
  takt = 0;
  private re: THREE.WebGLRenderer;
  private szene = new THREE.Scene();
  private cam = new THREE.Camera();
  private w = 1;
  private hoch = 1;
  private u = { uhr: { value: 8 }, klar: { value: 0 }, tag: { value: 59 }, lauf: { value: 0 }, takt: { value: 0 }, zoom: { value: 1 }, staerke: { value: 0 }, wolken: { value: 1 }, dunst: { value: 0 }, sonnig: { value: new THREE.Vector3(0, 1, 0) } };
  private sonnenlicht = new THREE.DirectionalLight(0xffffff, 2.4);
  private himmel = new THREE.HemisphereLight(0xffffff, 0x9aa58c, 1.6);
  private flaechen = new Map<string, THREE.ShaderMaterial>();
  private strich: LineMaterial[] = [];
  beimBild: () => void = () => {};
  beimKlick: (land: string | null) => void = () => {};
  beimVerlust: () => void = () => {};
  readonly laender = Object.entries(MITTE).map(([n, mitte]) => ({ n, mitte }));
  readonly gelaende = GELAENDE;
  readonly rahmen = [-330, 330, -430, 400] as const;
  punkt = projiziere;
  private beobachter = new ResizeObserver(() => this.groesse());
  private frei: Frei | null = null;
  /** Wohin zuletzt geflogen wurde. null, sobald jemand selbst zieht */
  private zielt: Blick | { ort: string } | null = 'tisch';
  private flug: { von: Sicht; nach: Sicht; t: number; dauer: number } | null = null;
  private faeden: { netz: THREE.Mesh; t: number; laenge: number }[] = [];
  private figuren: { netz: THREE.InstancedMesh; orte: Ding[] } | null = null;
  private letzte = 0;
  private noetig = true;
  private laeuft = true;
  private gebremst = false;
  private abgebaut = false;
  private wolkenlauf = 0;
  private gruppen: Record<string, THREE.Group> = {};
  private dinge: { art: 'mast' | 'rotor' | 'fest'; netze: THREE.InstancedMesh[]; orte: Ding[]; px: number; nabe?: THREE.Vector3; km?: number }[] = [];
  private dampf: { netz: THREE.InstancedMesh; namen: string[]; px: number }[] = [];
  private fahrt: { netz: THREE.InstancedMesh; bahn: { p: number[]; s: number[] }[]; wagen: { b: number; s: number; v: number; r: number }[]; art: 'auto' | 'zug' | 'flug'; teile: number }[] = [];
  private bus: { teile: THREE.Mesh[]; streife: THREE.Object3D[]; blau: THREE.ShaderMaterial; stand: Bus | null; bahn: { p: number[]; s: number[] } | null; s: number; ziel: number; neben: number; ort: [number, number]; platz: [number, number] } | null = null;
  daten!: Daten;
  netze!: Netze;

  constructor(private halter: HTMLElement, readonly stufe: Stufe = 'hoch', public ruhig = false) {
    this.re = new THREE.WebGLRenderer({ antialias: STUFEN[stufe].glatt, stencil: true, powerPreference: 'high-performance' });
    this.leinwand = this.re.domElement;
    halter.append(this.leinwand);
    this.cam.matrixAutoUpdate = false;
    this.szene.add(this.sonnenlicht, this.himmel);
    for (const n of ['strom', 'kohle', 'wind', 'solar', 'verkehr', 'pendler', 'bus']) this.szene.add((this.gruppen[n] = new THREE.Group()));
    this.leinwand.addEventListener('webglcontextlost', () => this.beimVerlust());
    this.beobachter.observe(halter);
    this.groesse();
    this.steuerung();
  }

  groesse() {
    if (!this.halter.clientWidth || !this.halter.clientHeight) return;
    this.w = this.halter.clientWidth;
    this.hoch = this.halter.clientHeight;
    this.re.setPixelRatio(Math.min(devicePixelRatio, STUFEN[this.stufe].pixel));
    this.re.setSize(this.w, this.hoch);
    for (const m of this.strich) m.resolution.set(this.w, this.hoch);
    this.passeAn();
    this.noetig = true;
  }
  /** Kilometer je Bildpunkt */
  get km() { return this.sicht.h / this.hoch; }
  aufBild(x: number, z: number, y = 0) { return { x: this.w / 2 + (x - this.sicht.x) / this.km, y: this.hoch / 2 + (z - this.sicht.y - y * KIPP) / this.km }; }

  /** Mit `fortschritt` zeichnet die Karte danach von selbst. Wird sie währenddessen abgebaut, hört das Laden still auf */
  async lade(fortschritt?: (anteil: number) => void) {
    let fertig = 0;
    const zaehle = <X>(p: Promise<X>) => p.then((x) => (this.abgebaut || fortschritt?.((++fertig / 13) * 0.9), x));
    const bild = (n: string) => zaehle(new THREE.TextureLoader().loadAsync(`karte2/${n}.webp`)), jetzt = <X>(n: string) => zaehle(fetch(`karte2/${n}.json`).then((r) => {
      if (!r.ok) throw new Error(`karte2/${n}.json: ${r.status}`);
      return r.json() as Promise<X>;
    }));
    // Auf alten Rechnern reicht das grobe Bild, das spart rund 190 MB Grafikspeicher
    const fein = this.stufe !== 'sparsam';
    const [d, n, weit, nah, modelle] = await Promise.all([
      jetzt<Daten>('karte'), jetzt<Netze>('netze'), Promise.all([bild('weit-farbe'), bild('weit-relief'), bild('weit-maske')]),
      fein ? Promise.all([bild('nah-farbe'), bild('nah-relief'), bild('nah-maske')]) : null,
      Promise.all((['windrad', 'akw', 'solar', 'kohle', 'bus'] as const).map((m) => zaehle(this.modell(m)))),
    ]);
    if (this.abgebaut) return;
    this.daten = d;
    this.netze = n;
    for (const x of [...weit, ...(nah ?? [])]) { x.colorSpace = THREE.NoColorSpace; x.anisotropy = 4; x.generateMipmaps = true; }
    this.boden(...weit, GELAENDE, -0.6, 0);
    if (nah) this.boden(...nah, [-340, -460, 680, 920], -0.4, 1);
    this.flaechenBau();
    this.linien();
    this.kraft(modelle);
    this.verkehr();
    this.pendler();
    this.busBau(modelle[4]!.bus!.g);
    this.wolken();
    this.menschen();
    this.zeige(null, null);
    if (!fortschritt) return;
    await this.re.compileAsync(this.szene, this.cam);
    if (this.abgebaut) return;
    this.noetig = true;
    this.re.setAnimationLoop((x) => this.schritt(x));
    fortschritt(1);
  }

  private boden(farbe: THREE.Texture, relief: THREE.Texture, maske: THREE.Texture, [x, y, b, h]: readonly [number, number, number, number], hoehe: number, nah: number) {
    const m = new THREE.ShaderMaterial({
      uniforms: { ...this.u, farbe: { value: farbe }, relief: { value: relief }, maske: { value: maske }, nah: { value: nah }, kasten: { value: new THREE.Vector4(x, y, b, h) } }, transparent: nah === 1, depthWrite: false,
      vertexShader: 'uniform vec4 kasten; varying vec2 v; varying vec2 k; void main(){ vec4 p=modelMatrix*vec4(position,1.); k=p.xz; v=vec2((k.x-kasten.x)/kasten.z,1.-(k.y-kasten.y)/kasten.w); gl_Position=projectionMatrix*p; }',
      fragmentShader: `${LICHT}
        uniform sampler2D farbe, relief, maske; uniform vec4 kasten; uniform float nah, takt, zoom, wolken, dunst; varying vec2 v; varying vec2 k;
        void main(){
          vec3 c=texture2D(farbe,v).rgb, r=texture2D(relief,v).rgb, m=texture2D(maske,v).rgb, s=sonne(k);
          vec2 g=(r.rg*255.-127.5)/160.; g=sign(g)*g*g;
          vec3 n=normalize(vec3(-g.x,1.,-g.y)*vec3(mix(2.1,4.6,clamp(zoom,0.,1.)),1.,mix(2.1,4.6,clamp(zoom,0.,1.)))), t=normalize(vec3(s.x,max(s.y,.42),s.z));
          float schraeg=dot(n,t)/t.y, tagt=hell(s);
          c*=mix(1.,clamp(schraeg,.55,1.32),(1.-m.r)*mix(.35,.9,tagt));
          float w=1.-m.r;
          // Wasser: kleine Wellen, die in der Sonne glitzern
          float welle=rausch(k*.55+vec2(takt*.35,takt*.2))*rausch(k*.9-vec2(takt*.25,0.));
          c+=m.r*smoothstep(.42,.75,welle)*.13*tagt;
          float sch=wolke(k+s.xz/max(s.y,.35)*14.)*wolken; c*=1.-sch*.26*tagt;
          // Nur auf sehr breiten Schirmen passt Deutschland sonst nicht zwischen die Leisten. Dort liegt am Ende des Bildes Dunst
          vec2 rn=min(k-kasten.xy,kasten.xy+kasten.zw-k); float fern=nah>.5?0.:dunst*(1.-smoothstep(0.,160.,rn.x)*smoothstep(0.,60.,rn.y)); c=mix(c,vec3(.80,.86,.86),fern);
          c*=tageslicht(s);
          // Lichter der Orte. Sie gehen nicht alle zugleich an
          float an=smoothstep(.03,-.10,s.y+(rausch(k*.35)-.5)*.10)*mix(1.,.42,smoothstep(0.,1.,step(uhr,5.)*(1.-smoothstep(4.,5.5,uhr))));
          float l=m.b*mix(.5,1.,m.g)*(.72+.56*rausch(k*1.4)); vec3 glanz=(1.-fern)*(1.-klar*.8)*an*(vec3(1.,.62,.24)*(1.-exp(-l*1.5))*.8+vec3(.55,.62,.55)*pow(l,3.)*.75);
          // Von nahem füllen die Lichter den ganzen Schirm, und in der Dämmerung ist der Boden selbst schon hell: beides dämpft sie
          glanz*=mix(.30,1.,smoothstep(.15,.85,zoom))*mix(1.,.5,tagt); c=c+glanz*(1.-.75*clamp(c,0.,1.));
          c+=(1.-klar)*vec3(.09,.035,.04)*exp(-pow((s.y-.02)/.075,2.));
          float a=1.;
          if(nah>.5){ vec2 q=min(v,1.-v); a=smoothstep(0.,.03,min(q.x,q.y)); }
          gl_FragColor=vec4(c,a);
        }`,
    });
    const netz = new THREE.Mesh(new THREE.PlaneGeometry(nah ? b : b * 4, nah ? h : h * 3).rotateX(-Math.PI / 2).translate(x + b / 2, hoehe, y + h / 2), m);
    netz.renderOrder = nah - 10;
    netz.frustumCulled = false;
    this.szene.add(netz);
  }

  private flaechenBau() {
    /** Wo die Fahne im Land geteilt wird: nach 45, 58 und 75 Prozent der Fläche, von Norden gezählt */
    const teil = (rr: number[][]) => {
      const zeilen: number[] = [], ys = rr.flatMap((r) => r.filter((_, i) => i % 2)), y0 = Math.min(...ys), y1 = Math.max(...ys), N = 120;
      for (let i = 0; i < N; i++) {
        const y = y0 + ((i + 0.5) / N) * (y1 - y0), s: number[] = [];
        for (const r of rr) for (let j = 0, k = r.length - 2; j < r.length; k = j, j += 2) if (r[j + 1]! > y !== r[k + 1]! > y) s.push(r[j]! + ((y - r[j + 1]!) / (r[k + 1]! - r[j + 1]!)) * (r[k]! - r[j]!));
        s.sort((a, b) => a - b);
        let b = 0;
        for (let j = 0; j + 1 < s.length; j += 2) b += s[j + 1]! - s[j]!;
        zeilen.push((zeilen.at(-1) ?? 0) + b);
      }
      const bei = (a: number) => y0 + ((zeilen.findIndex((z) => z >= a * zeilen.at(-1)!) + 1) / N) * (y1 - y0);
      return new THREE.Vector3(bei(0.45), bei(0.58), bei(0.75));
    };
    for (const l of this.daten.laender) {
      const formen = l.r.filter((r) => r.length > 12).map((r) => { const f = new THREE.Shape(); for (let i = 0; i < r.length; i += 2) f[i ? 'lineTo' : 'moveTo'](r[i]!, -r[i + 1]!); return f; });
      const m = new THREE.ShaderMaterial({
        uniforms: { ...this.u, f: { value: [new THREE.Color(), new THREE.Color(), new THREE.Color()] }, anzahl: { value: 1 }, teil: { value: teil(l.r) } }, transparent: true, depthWrite: false,
        vertexShader: 'varying vec2 k; void main(){ vec4 p=modelMatrix*vec4(position,1.); k=p.xz; gl_Position=projectionMatrix*p; }',
        fragmentShader: `${LICHT} uniform vec3 f[3]; uniform int anzahl; uniform float staerke, zoom; uniform vec3 teil; varying vec2 k;
          void main(){ vec3 c=f[0]; float b=k.y, r=.7*zoom;
            if(anzahl==2) c=mix(f[0],f[1],smoothstep(teil.y-r,teil.y+r,b));
            if(anzahl==3) c=mix(mix(f[0],f[1],smoothstep(teil.x-r,teil.x+r,b)),f[2],smoothstep(teil.z-r,teil.z+r,b));
            gl_FragColor=vec4(c*mix(vec3(1.),tageslicht(sonne(k)),.72),staerke); }`,
      });
      m.uniforms.staerke = this.u.staerke;
      this.flaechen.set(l.n, m);
      const netz = new THREE.Mesh(new THREE.ShapeGeometry(formen).rotateX(-Math.PI / 2), m);
      netz.position.y = -0.2;
      netz.renderOrder = ['Berlin', 'Bremen', 'Hamburg'].includes(l.n) ? -7 : -8;
      netz.frustumCulled = false;
      this.szene.add(netz);
    }
  }

  private linie(p: number[], farbe: string, breite: number, alpha: number, ordnung: number, ziel: THREE.Object3D = this.szene, strichel = false) {
    const g = new LineGeometry(), q: number[] = [];
    for (let i = 0; i < p.length; i += 2) q.push(p[i]!, 0, p[i + 1]!);
    g.setPositions(q);
    const m = new LineMaterial({ color: farbe, linewidth: breite, transparent: true, opacity: alpha, depthWrite: false, depthTest: false, dashed: strichel, dashSize: 7, gapSize: 6 });
    m.resolution.set(this.w, this.hoch);
    this.strich.push(m);
    const l = new Line2(g, m);
    if (strichel) l.computeLineDistances();
    l.renderOrder = ordnung;
    l.frustumCulled = false;
    ziel.add(l);
    return m;
  }
  private linien() {
    for (const r of this.daten.grenzen) this.linie(r, '#ffffff', 1.1, 0.5, -6);
    for (const l of this.daten.laender) for (const r of l.r) if (r.length > 12) this.linie([...r, r[0]!, r[1]!], '#ffffff', 1.5, 0.8, -5);
    for (const r of this.daten.deutschland) this.linie([...r, r[0]!, r[1]!], '#24303a', 3.4, 0.32, -4);
    for (const r of this.daten.deutschland) this.linie([...r, r[0]!, r[1]!], '#ffffff', 1.9, 0.95, -3);
  }

  /** Gleiche Form noch einmal, flach auf den Boden gelegt: der Schatten folgt der Uhr */
  private schatten(n: THREE.InstancedMesh, ziel: THREE.Object3D) {
    const m = new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, depthTest: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
      vertexShader: `uniform vec3 sonnig; void main(){ vec4 p=modelMatrix*instanceMatrix*vec4(position,1.); p.xz-=sonnig.xz/max(sonnig.y,.3)*p.y*.5; p.y=0.; gl_Position=projectionMatrix*p; }`,
      fragmentShader: `uniform vec3 sonnig; void main(){ float a=smoothstep(-.02,.2,sonnig.y)*.30; if(a<.01) discard; gl_FragColor=vec4(.05,.09,.12,a); }`,
    });
    const s = new THREE.InstancedMesh(n.geometry, m, n.count);
    s.instanceMatrix = n.instanceMatrix;
    s.frustumCulled = false;
    s.renderOrder = -1;
    ziel.add(s);
  }

  private async modell(n: string) {
    const { scene } = await new GLTFLoader().loadAsync(`modelle/${n}.glb`), raus: Record<string, { g: THREE.BufferGeometry; ort: THREE.Vector3 }> = {};
    for (const o of [...scene.children]) {
      const l: THREE.BufferGeometry[] = [];
      o.traverse((x) => {
        if (!(x instanceof THREE.Mesh)) return;
        const g = (x.geometry as THREE.BufferGeometry).clone(), f = (x.material as THREE.MeshStandardMaterial).color, z = g.attributes.position!.count;
        g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: z }, () => [f.r, f.g, f.b]).flat(), 3));
        for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(a)) g.deleteAttribute(a);
        l.push(g);
      });
      if (l.length) raus[o.name] = { g: mergeGeometries(l), ort: o.position.clone() };
    }
    return raus;
  }

  /** Kohlestandorte ab 500 MW, die im März 2011 liefen. Was enger als 24 km beieinander liegt, steht als ein Kraftwerk da */
  kohle(): { x: number; z: number; mw: number }[] {
    const l: { x: number; z: number; mw: number; namen: string[] }[] = [];
    for (const [, mw, x, z, name] of this.daten.kw.filter((k) => k[0] === 'Coal' && k[1] >= 500 && !IM_BAU.includes(k[4])).sort((a, b) => b[1] - a[1])) {
      const da = l.find((o) => Math.hypot(o.x - x, o.z - z) < 24);
      if (!da) l.push({ x, z, mw, namen: [name] });
      // Lippendorf steht zweimal in der Datenbank
      else if (Math.hypot(da.x - x, da.z - z) > 0.1) da.mw += mw;
    }
    return l;
  }

  private kraft([wind, akw, solar, kohle]: Record<string, { g: THREE.BufferGeometry; ort: THREE.Vector3 }>[]) {
    const setze = (gruppe: THREE.Group, g: THREE.BufferGeometry, orte: Ding[], px: number, art: 'mast' | 'rotor' | 'fest', nabe?: THREE.Vector3) => {
      const n = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true }), orte.length);
      n.frustumCulled = false;
      n.renderOrder = 1;
      this.schatten(n, gruppe);
      gruppe.add(n);
      this.dinge.push({ art, netze: [n], orte, px, nabe });
      return n;
    };
    const atom = this.daten.kw.filter((k) => k[0] === 'Nuclear');
    setze(this.gruppen.strom!, akw!.akw!.g, atom.map(([, , x, z]) => ({ x, z, g: 1, a: 0, v: 0 })), 8.4, 'fest');
    const schlote: Ding[] = this.kohle().map(({ x, z, mw }) => ({ x, z, g: 0.72 + 0.42 * Math.sqrt(Math.min(mw, 7000) / 7000), a: 0, v: 0 })).sort((p, q) => p.z - q.z);
    setze(this.gruppen.kohle!, kohle!.kohle!.g, schlote, 8.4, 'fest');
    const w = folge(23), drin = (a: number[], x: number, y: number) => {
      let ja = false;
      for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) if (a[i + 1]! > y !== a[j + 1]! > y && x < ((a[j]! - a[i]!) * (y - a[i + 1]!)) / (a[j + 1]! - a[i + 1]!) + a[i]!) ja = !ja;
      return ja;
    };
    /** Zahl je Land nach der echten Leistung Ende 2010. Der genaue Platz ist ausgedacht (SPIELANNAHME) */
    const streue = (wert: 'wind' | 'solar', je: number, abstand: number, versatz: number) => {
      const l: Ding[] = [], voll = [...atom.map(([, , x, z]) => [x, z, 24]), ...schlote.map((o) => [o.x, o.z, 20])];
      for (const n of LAENDER) {
        const a = this.daten.laender.find((q) => q.n === n)!.r.reduce((x, y) => (y.length > x.length ? y : x)), xs = a.filter((_, i) => !(i % 2)), ys = a.filter((_, i) => i % 2);
        const x0 = Math.min(...xs), y0 = Math.min(...ys), b = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
        for (let k = Math.round(landWert(n, wert) / je), v = 0; k > 0 && v < 5000; v++) {
          const x = x0 + w() * b, y = y0 + w() * h + versatz;
          if (![[0, 0], [9, 0], [-9, 0], [0, 7], [0, -12]].every(([p, q]) => drin(a, x + p!, y + q!)) || voll.some(([p, q, d]) => Math.hypot(p! - x, q! - y) < d!)) continue;
          voll.push([x, y, abstand]);
          l.push({ x, z: y, g: 0.9 + w() * 0.2, a: w() * 6.28, v: 1.5 + w() * 0.8 });
          k--;
        }
      }
      // Jedes dritte zuerst: Auf der CO₂-Karte stehen nur diese, sonst verschwindet die Kohle dahinter
      l.sort((p, q) => p.z - q.z);
      return [...l.filter((_, i) => i % 3 === 0), ...l.filter((_, i) => i % 3)];
    };
    const raeder = streue('wind', 240, 15, 0);
    setze(this.gruppen.wind!, wind!.mast!.g, raeder, 9.6, 'mast');
    setze(this.gruppen.wind!, wind!.rotor!.g, raeder, 9.6, 'rotor', wind!.rotor!.ort);
    const felder = streue('solar', 170, 16, 0), sg = solar!.solar!.g;
    // Glitzern: jedes Feld blitzt kurz auf, wenn die Sonne passend steht
    const sn = new THREE.InstancedMesh(sg, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true }), felder.length), saat = new Float32Array(felder.map((f) => f.a / 6.28));
    sg.setAttribute('saat', new THREE.InstancedBufferAttribute(saat, 1));
    (sn.material as THREE.MeshLambertMaterial).onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { blink: this.u.takt, hoch: this.u.sonnig });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float saat; varying float vs; varying vec3 vo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvs=saat; vo=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float blink; uniform vec3 hoch; varying float vs; varying vec3 vo;')
        .replace('#include <opaque_fragment>', 'float z=fract(blink*.16+vs)*3.2-1.6; float strich=smoothstep(.42,0.,abs(vo.x+vo.z*.5-z)); outgoingLight+=vec3(1.,.95,.78)*strich*1.15*smoothstep(.02,.25,hoch.y);\n#include <opaque_fragment>');
    };
    sn.frustumCulled = false;
    sn.renderOrder = 1;
    this.schatten(sn, this.gruppen.solar!);
    this.gruppen.solar!.add(sn);
    this.dinge.push({ art: 'fest', netze: [sn], orte: felder, px: 10, nabe: undefined });

    // Dampf: weiche Scheiben, die aufsteigen und verwehen. Alles rechnet die Grafikkarte
    this.dampfe(this.gruppen.strom!, atom.flatMap(([, , x, z, name]) => [[-1.2, 0], [-2.6, -1.7]].map(([dx, dz]) => ({ x, z, dx: dx!, dz: dz!, g: 1, name }))), 8.4, '1.,1.,1.', 0.42);
    // Kohle hat einen Turm, und sein Dampf ist grauer. Er hängt nicht am Schalter für die Atomkraft
    this.dampfe(this.gruppen.kohle!, schlote.map(({ x, z, g }) => ({ x, z, dx: -1.2, dz: 0, g, name: '' })), 8.4, '.60,.58,.56', 0.5);
  }

  private dampfe(gruppe: THREE.Group, quelle: { x: number; z: number; dx: number; dz: number; g: number; name: string }[], px: number, farbe: string, dicht: number) {
    const JE = 26, w = folge(41);
    const pg = new THREE.PlaneGeometry(2, 2), a0 = new Float32Array(quelle.length * JE * 4), a1 = new Float32Array(quelle.length * JE * 3);
    quelle.forEach((q, i) => { for (let j = 0; j < JE; j++) { a0.set([q.x, q.z, q.dx, q.dz], (i * JE + j) * 4); a1.set([j / JE + w() * 0.02, w(), q.g], (i * JE + j) * 3); } });
    pg.setAttribute('ort', new THREE.InstancedBufferAttribute(a0, 4));
    pg.setAttribute('teil', new THREE.InstancedBufferAttribute(a1, 3));
    pg.setAttribute('an', new THREE.InstancedBufferAttribute(new Float32Array(quelle.length * JE).fill(1), 1));
    const dm = new THREE.ShaderMaterial({
      uniforms: { ...this.u, groesse: { value: 1 } }, transparent: true, depthWrite: false, depthTest: false,
      vertexShader: `uniform float takt, groesse; attribute vec4 ort; attribute vec3 teil; attribute float an; varying vec2 v; varying float al; varying vec2 k;
        void main(){ float t=fract(teil.x+takt*.085), g=groesse*teil.z; v=uv*2.-1.; vec3 p=vec3(ort.x+ort.z*g,2.62*g,ort.y+ort.w*g); k=p.xz;
          float r=(.42+t*1.25)*g*(.8+teil.y*.45); p.y+=t*4.6*g; p.x+=(t*t*4.2+sin(teil.y*30.+t*5.)*.22*t)*g; p.x+=position.x*r; p.y+=position.y*r/${KIPP.toFixed(2)};
          al=an*smoothstep(0.,.07,t)*pow(1.-t,1.35)*${dicht.toFixed(2)}; gl_Position=projectionMatrix*vec4(p,1.); }`,
      fragmentShader: `${LICHT} varying vec2 v; varying float al; varying vec2 k; void main(){ float d=dot(v,v); if(d>1.) discard; vec3 s=sonne(k); float schatt=mix(.86,1.04,smoothstep(-.8,.7,v.y-v.x*.4)); gl_FragColor=vec4(vec3(${farbe})*mix(vec3(1.),tageslicht(s),.8)*schatt,al*pow(1.-d,1.4)); }`,
    });
    const dn = new THREE.InstancedMesh(pg, dm, quelle.length * JE);
    dn.frustumCulled = false;
    dn.renderOrder = 6;
    gruppe.add(dn);
    this.dampf.push({ netz: dn, namen: quelle.flatMap((q) => Array<string>(JE).fill(q.name)), px });
  }

  /** Abgeschaltete Atomkraftwerke dampfen nicht mehr, halb abgeschaltete nur noch halb */
  setzeAtom(a: AtomAntwort | null) {
    const d = this.dampf[0];
    if (!d) return;
    const an = d.netz.geometry.attributes.an as THREE.InstancedBufferAttribute;
    this.aus = new Set(!a || a === 'pruefen' ? [] : GANZ);
    d.namen.forEach((n, i) => an.setX(i, this.aus.has(n) ? 0 : this.aus.size && HALB.includes(n) ? 0.55 : 1));
    an.needsUpdate = true;
    this.noetig = true;
  }

  private verkehr() {
    const g = this.gruppen.verkehr!, z = folge(5), weg = (p: number[]) => { const s = [0]; for (let i = 2; i < p.length; i += 2) s.push(s.at(-1)! + Math.hypot(p[i]! - p[i - 2]!, p[i + 1]! - p[i - 1]!)); return { p, s }; };
    const dazu = (art: 'auto' | 'zug' | 'flug', geo: THREE.BufferGeometry, bahn: { p: number[]; s: number[] }[], wagen: { b: number; s: number; v: number; r: number }[], teile: number, faerbe: (i: number) => string, schatten = true) => {
      const n = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ transparent: true }), wagen.length * teile), c = new THREE.Color();
      for (let i = 0; i < wagen.length * teile; i++) n.setColorAt(i, c.set(faerbe(i)));
      n.frustumCulled = false;
      if (schatten) this.schatten(n, g);
      n.renderOrder = art === 'flug' ? 8 : 1;
      g.add(n);
      this.fahrt.push({ netz: n, bahn, wagen, art, teile });
    };
    // Autos wie bisher auf den Autobahnen
    const ab = this.netze.bahnen.map((b) => weg(b.p)), gew = this.netze.bahnen.map((b, i) => ab[i]!.s.at(-1)! * (0.25 + b.last * b.last)), sum = gew.reduce((a, b) => a + b, 0), wagen: { b: number; s: number; v: number; r: number }[] = [];
    for (let i = 0; i < STUFEN[this.stufe].auto; i++) { let q = z() * sum, b = 0; while ((q -= gew[b]!) > 0 && b < gew.length - 1) b++; wagen.push({ b, s: z() * ab[b]!.s.at(-1)!, v: 5 + z() * 3, r: 1 }); }
    dazu('auto', new THREE.BoxGeometry(1, 0.42, 0.5).translate(0, 0.21, 0), ab, wagen, 1, (i) => ['#f4f5f5', '#d6322a', '#1f5fae', '#2a3036', '#f2b90f'][i % 5]!, false);
    // Züge auf den großen Linien, in beide Richtungen
    for (const l of this.netze.zuege) { this.linie(l.p, '#4a4038', 2.4, 0.5, -2.6, g); this.linie(l.p, '#fff6e4', 0.9, 0.7, -2.5, g); }
    const zb = this.netze.zuege.map((l) => weg(l.p)), zw = this.netze.zuege.flatMap((l, b) => Array.from({ length: l.n * 2 }, (_, i) => ({ b, s: ((i / (l.n * 2)) + z() * 0.1) * zb[b]!.s.at(-1)!, v: 15, r: i % 2 ? 1 : -1 })));
    dazu('zug', new THREE.BoxGeometry(1, 0.55, 0.52).translate(0, 0.28, 0), zb, zw, 6, (i) => (i % 6 === 0 || i % 6 === 5 ? '#d6322a' : '#ffffff'));
    // Flüge: die zehn häufigsten Strecken 2010, ein Flugzeug je 330.000 Fluggäste
    const f = new THREE.Shape(); ([[1, 0], [0.8, 0.1], [0.28, 0.12], [-0.12, 0.92], [-0.34, 0.92], [-0.12, 0.12], [-0.62, 0.09], [-0.84, 0.38], [-1, 0.38], [-0.88, 0]] as const).forEach(([x, y], i) => f[i ? 'lineTo' : 'moveTo'](x, y));
    ([[-1, -0.38], [-0.84, -0.38], [-0.62, -0.09], [-0.12, -0.12], [-0.34, -0.92], [-0.12, -0.92], [0.28, -0.12], [0.8, -0.1]] as const).forEach(([x, y]) => f.lineTo(x, y));
    const fg = new THREE.ShapeGeometry(f).rotateX(-Math.PI / 2), H = this.netze.flughafen, fb: { p: number[]; s: number[] }[] = [], fw: { b: number; s: number; v: number; r: number }[] = [];
    this.netze.fluege.forEach(([a, b, tausend], i) => {
      const [x, y] = H[a]!, [X, Y] = H[b]!, nx = (Y - y) * 0.11 * (i % 2 ? 1 : -1), ny = -(X - x) * 0.11 * (i % 2 ? 1 : -1), p: number[] = [];
      for (let j = 0; j <= 40; j++) { const t = j / 40, q = 4 * t * (1 - t) * 0.5; p.push(x + (X - x) * t + nx * q * 2, y + (Y - y) * t + ny * q * 2); }
      this.linie(p, '#ffffff', 1.3, 0.55, 5, g, true);
      fb.push(weg(p));
      const n = Math.round(tausend / 330);
      for (let j = 0; j < n; j++) fw.push({ b: i, s: ((j + z() * 0.9) / n) * fb[i]!.s.at(-1)!, v: 26, r: j % 2 ? 1 : -1 });
    });
    dazu('flug', fg, fb, fw, 1, () => '#ffffff');
  }

  private pendler() {
    const g = this.gruppen.pendler!, max = this.netze.pendler[0]![2];
    for (const [von, nach, zahl] of this.netze.pendler) {
      if (zahl < 20000) continue;
      const [x, y] = ANKER[von]!, [X, Y] = ANKER[nach]!, l = Math.hypot(X - x, Y - y), nx = -(Y - y) / l, ny = (X - x) / l, b = 1.5 + 14 * (zahl / max) ** 0.75, p: number[] = [], u: number[] = [], ix: number[] = [], N = 36, bogen = Math.min(46, 12 + l * 0.16);
      for (let j = 0; j <= N; j++) {
        const t = 0.06 + (j / N) * 0.88, q = 4 * t * (1 - t) * bogen, dq = 4 * (1 - 2 * t) * bogen / l, cx = x + (X - x) * t + nx * q, cy = y + (Y - y) * t + ny * q, tx = (X - x) / l + nx * dq, ty = (Y - y) / l + ny * dq, e = Math.hypot(tx, ty), s = b * (0.55 + 0.45 * (j / N));
        for (const v of [-1, 1]) { p.push(cx - (ty / e) * s * v * 0.5, 0, cy + (tx / e) * s * v * 0.5); u.push((j / N) * l, v); }
        if (j) ix.push(j * 2 - 2, j * 2 - 1, j * 2, j * 2 - 1, j * 2 + 1, j * 2);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      geo.setIndex(ix);
      const m = new THREE.ShaderMaterial({
        uniforms: { ...this.u, l: { value: l }, br: { value: b } }, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelMatrix*vec4(position,1.); }',
        // morgens hin, abends zurück
        fragmentShader: `uniform float takt, uhr, l, br; varying vec2 v; void main(){ float r=uhr<13.?1.:-1., d=fract((v.x-takt*r*13.)/11.), rand=1.-smoothstep(.72,1.,abs(v.y)), ende=smoothstep(0.,l*.12,v.x)*smoothstep(l,l*.9,v.x);
          float punkt=smoothstep(1.,.72,length(vec2((d-.5)*11./(br*.42+1.2),v.y*1.25))); gl_FragColor=vec4(mix(vec3(.09,.17,.27),vec3(1.),punkt),rand*ende*mix(.66,1.,punkt)); }`,
      });
      const n = new THREE.Mesh(geo, m);
      n.renderOrder = 3 + zahl / max;
      n.frustumCulled = false;
      g.add(n);
    }
  }

  /** Der Adenauer-Bus: ein Modell, zwei Lichtkegel auf der Straße und, wenn er festsitzt, ein Streifenwagen mit Blaulicht daneben */
  private busBau(form: THREE.BufferGeometry) {
    const g = this.gruppen.bus!, stelle = <X extends THREE.Mesh>(n: X, ordnung: number) => { n.frustumCulled = false; n.renderOrder = ordnung; g.add(n); return n; };
    const farbig = (q: THREE.BufferGeometry, farbe: string) => { const f = new THREE.Color(farbe), o = q.toNonIndexed(); o.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: o.attributes.position!.count }, () => [f.r, f.g, f.b]).flat(), 3)); return o; };
    const wagen = mergeGeometries([farbig(new THREE.BoxGeometry(1.25, 0.34, 0.6).translate(0, 0.3, 0), '#e9edf0'), farbig(new THREE.BoxGeometry(1.27, 0.12, 0.62).translate(0, 0.3, 0), '#1f5fae'), farbig(new THREE.BoxGeometry(0.68, 0.28, 0.54).translate(-0.05, 0.6, 0), '#2a3036'), farbig(new THREE.BoxGeometry(0.14, 0.1, 0.46).translate(-0.05, 0.79, 0), '#2f7bff')]);
    const fest = (q: THREE.BufferGeometry) => { const n = new THREE.InstancedMesh(q, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true }), 1); this.schatten(n, g); return stelle(n, 3); };
    const bus = fest(form), vorher = g.children.length, streife = fest(wagen);
    // Von der Stoßstange nach vorn, im Dunkeln hell, am Tag aus
    const p: number[] = [], uv: number[] = [];
    for (const z of [-0.24, 0.24]) for (const [x, q] of [[0, -1], [0, 1], [1, 1], [0, -1], [1, 1], [1, -1]] as const) { p.push(1.25 + x * 5.2, 0, z + q * (0.1 + x * 0.95)); uv.push(x, q); }
    const kg = new THREE.BufferGeometry();
    kg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    kg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const kegel = stelle(new THREE.InstancedMesh(kg, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform vec3 sonnig; varying vec2 v; void main(){ float a=(1.-smoothstep(-.10,.12,sonnig.y))*pow(1.-v.x,1.3)*(1.-smoothstep(.35,1.,abs(v.y)))*.85; gl_FragColor=vec4(vec3(1.,.93,.72)*a,1.); }',
    }), 1), 2);
    // Zwei Lichter, die sich gut einmal in der Sekunde abwechseln, langsam genug für empfindliche Augen
    const bg = new THREE.PlaneGeometry(2, 2);
    bg.setAttribute('seite', new THREE.InstancedBufferAttribute(new Float32Array([-1, 1]), 1));
    const blau = new THREE.ShaderMaterial({
      uniforms: { takt: this.u.takt, still: { value: 0 }, ort: { value: new THREE.Vector4() } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      vertexShader: `uniform vec4 ort; attribute float seite; varying vec2 v; varying float s; void main(){ v=uv*2.-1.; s=seite; vec3 p=vec3(ort.x+seite*.3*ort.w+position.x*1.5*ort.w,(.85+position.y*1.5/${KIPP.toFixed(2)})*ort.w,ort.z); gl_Position=projectionMatrix*vec4(p,1.); }`,
      fragmentShader: 'uniform float takt, still; varying vec2 v; varying float s; void main(){ float d=dot(v,v), an=mix(smoothstep(-.2,.7,sin(takt*7.)*s),.7,still); if(d>1.) discard; gl_FragColor=vec4((vec3(.10,.32,1.)*pow(1.-d,2.)*1.1+vec3(.7,.85,1.)*smoothstep(.06,0.,d))*an,1.); }',
    });
    stelle(new THREE.InstancedMesh(bg, blau, 2), 7);
    this.bus = { teile: [bus, kegel, streife], streife: [...g.children.slice(vorher, vorher + 2), g.children.at(-1)!], blau, stand: null, bahn: null, s: 0, ziel: 0, neben: 0, ort: [0, 0], platz: [16, 8] };
  }
  /** Der kürzeste Weg über die Autobahnen der Karte. Wo sich zwei Bahnen auf 4 km nähern, darf er wechseln */
  private strasse(von: string, nach: string): { p: number[]; s: number[] } {
    const P: [number, number][] = [], K: [number, number][][] = [], kante = (a: number, b: number, mal = 1) => { const d = Math.hypot(P[a]![0] - P[b]![0], P[a]![1] - P[b]![1]) * mal; K[a]!.push([b, d]); K[b]!.push([a, d]); };
    for (const { p } of this.netze.bahnen) for (let i = 0; i < p.length; i += 2) { P.push([p[i]!, p[i + 1]!]); K.push([]); if (i) kante(P.length - 2, P.length - 1); }
    const G = new Map<string, number[]>();
    P.forEach(([x, y], i) => {
      const a = Math.floor(x / 4), b = Math.floor(y / 4);
      for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) for (const j of G.get(`${a + p},${b + q}`) ?? []) if (j < i - 1 && Math.hypot(P[j]![0] - x, P[j]![1] - y) < 4) kante(i, j, 2);
      G.set(`${a},${b}`, [...(G.get(`${a},${b}`) ?? []), i]);
    });
    const nah = (n: string) => { const [x, y] = projiziere(...FAHRPLAN.find((h) => h.ort === n)!.grad); let k = 0, best = Infinity; P.forEach(([a, b], i) => { const d = Math.hypot(a - x, b - y); if (d < best) { best = d; k = i; } }); return k; };
    const start = nah(von), ende = nah(nach), D = new Float64Array(P.length).fill(Infinity), V = new Int32Array(P.length).fill(-1), offen = new Set([start]);
    D[start] = 0;
    // Klein genug, um ohne Warteschlange auszukommen: Offen sind immer nur ein paar Dutzend Punkte
    while (offen.size) {
      let i = -1;
      for (const k of offen) if (i < 0 || D[k]! < D[i]!) i = k;
      offen.delete(i);
      if (i === ende) break;
      for (const [j, d] of K[i]!) if (D[i]! + d < D[j]!) { D[j] = D[i]! + d; V[j] = i; offen.add(j); }
    }
    const l: [number, number][] = [];
    for (let i = ende; i >= 0; i = V[i]!) l.unshift(P[i]!);
    const s = [0];
    for (let i = 1; i < l.length; i++) s.push(s[i - 1]! + Math.hypot(l[i]![0] - l[i - 1]![0], l[i]![1] - l[i - 1]![1]));
    return { p: l.flat(), s };
  }
  setzeBus(b: Bus | null) {
    const u = this.bus;
    if (!u) return;
    const war = u.stand;
    if (!war) u.neben = b && b.zustand !== 'faehrt' ? 1 : 0;
    u.stand = b;
    this.gruppen.bus!.visible = this.ebene === null && !!b;
    this.noetig = true;
    if (!b) return;
    const faehrt = b.zustand === 'faehrt';
    // Kommt er an, rollt er die letzte Strecke noch zu Ende
    if (faehrt ? !war || war.von !== b.von || war.nach !== b.nach : war?.nach !== b.nach) {
      u.bahn = this.strasse(b.von, b.nach);
      u.s = faehrt && war?.nach === b.von && war.zustand !== 'faehrt' ? 0 : b.anteil * u.bahn.s.at(-1)!;
    }
    u.ziel = b.anteil * u.bahn!.s.at(-1)!;
    for (const n of u.streife) n.visible = b.zustand === 'festgesetzt';
  }
  get busOrt() {
    const u = this.bus;
    return u?.stand && this.gruppen.bus!.visible ? { x: u.ort[0], y: u.ort[1], b: u.platz[0], h: u.platz[1] } : null;
  }
  private bewegeBus(dt: number, nah: number) {
    const u = this.bus;
    if (!u?.stand || !u.bahn || !this.gruppen.bus!.visible) return;
    // Er holt auf, was seit dem letzten Tag dazukam, und rollt dabei sichtbar über die Straße
    // Bei „Weniger Bewegung“ steht er schon am Ziel
    if (this.ruhig) u.s = u.bahn.s.at(-1)!;
    else if (this.stufe === 'sparsam') u.s = u.ziel;
    else u.s += (u.ziel - u.s) * (1 - Math.exp(-dt * 0.9));
    // Wo er hält, stehen oft Stecknadel und Ortsschild. Er parkt ein Stück südlich davon am Rand
    const parkt = u.stand.zustand === 'faehrt' ? 0 : 1;
    u.neben = this.ruhig || this.stufe === 'sparsam' ? parkt : u.neben + (parkt - u.neben) * (1 - Math.exp(-dt * 1.5));
    const { p, s } = u.bahn, km = this.km, g = 12.5 * km * nah, m = new THREE.Matrix4(), hoch = new THREE.Vector3(0, 1, 0);
    const bei = (o: number): [number, number] => {
      let a = 0, b = s.length - 1;
      if (!b) return [p[0]!, p[1]!];
      while (b - a > 1) { const c = (a + b) >> 1; if (s[c]! <= o) a = c; else b = c; }
      const e = Math.max(0, Math.min(1, (o - s[a]!) / (s[b]! - s[a]! || 1)));
      return [p[a * 2]! + (p[b * 2]! - p[a * 2]!) * e, p[a * 2 + 1]! + (p[b * 2 + 1]! - p[a * 2 + 1]!) * e];
    };
    // Gerichtet nach der Straße unter dem ganzen Wagen, sonst zappelt er in jeder kleinen Kurve
    const mitte = bei(u.s), [x, y] = (u.ort = [mitte[0], mitte[1] + u.neben * 26 * km]), v = bei(u.s + g * 1.3), h = bei(u.s - g * 1.3), wi = Math.hypot(v[0] - h[0], v[1] - h[1]) < 1e-6 ? 0 : Math.atan2(-(v[1] - h[1]), v[0] - h[0]);
    // Mit Streifenwagen daneben braucht er mehr Platz, im Dunkeln auch vorn für die Scheinwerfer
    const px = g / km, fest = u.stand.zustand === 'festgesetzt', lang = this.u.sonnig.value.y < 0.05 ? 3.2 : 1.4;
    u.platz = [px * (fest ? 3.2 : 0.6 + lang * Math.abs(Math.cos(wi))), px * (fest ? 1.7 : 0.6 + lang * Math.abs(Math.sin(wi)))];
    const q = new THREE.Quaternion().setFromAxisAngle(hoch, wi), mass = new THREE.Vector3().setScalar(g), [bus, kegel, streife] = u.teile as THREE.InstancedMesh[];
    m.compose(new THREE.Vector3(x, 0.1, y), q, mass);
    for (const n of [bus!, kegel!]) { n.setMatrixAt(0, m); n.instanceMatrix.needsUpdate = true; }
    const ab = [x - g * 2.2, y + g * 0.9] as const;
    streife!.setMatrixAt(0, m.compose(new THREE.Vector3(ab[0], 0.1, ab[1]), q.setFromAxisAngle(hoch, 0.35), mass));
    streife!.instanceMatrix.needsUpdate = true;
    (u.blau.uniforms.ort!.value as THREE.Vector4).set(ab[0], 0, ab[1], g);
    u.blau.uniforms.still!.value = this.ruhig || this.stufe === 'sparsam' ? 1 : 0;
  }

  private wolken() {
    const m = new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, depthTest: false,
      vertexShader: 'varying vec2 k; void main(){ vec4 p=vec4(position,1.); k=p.xz; gl_Position=projectionMatrix*p; }',
      fragmentShader: `${LICHT} uniform float wolken, zoom; varying vec2 k; void main(){ vec3 s=sonne(k); float w=wolke(k); gl_FragColor=vec4(mix(vec3(1.),tageslicht(s),.9)*(.93+.07*wolke(k+vec2(6.,-6.))),w*.62*wolken*mix(.35,1.,hell(s))); }`,
    });
    const n = new THREE.Mesh(new THREE.PlaneGeometry(2400, 1500).rotateX(-Math.PI / 2), m);
    n.renderOrder = 9;
    n.frustumCulled = false;
    this.szene.add(n);
  }

  /** Was die Karte zeigt, genau nach der Vorgabe vom 28.12.2026 (docs/design/karte-2). Bei mehreren Farben teilen sie sich das Land wie eine Fahne */
  zeige(e: Ebene, farben: Record<string, string[]> | null) {
    this.ebene = e;
    const G = this.gruppen;
    G.verkehr!.visible = e === null;
    G.wind!.visible = e === 'wind' || e === 'co2';
    G.solar!.visible = e === 'solar' || e === 'co2';
    G.strom!.visible = e === 'wind' || e === 'solar' || e === 'co2';
    G.kohle!.visible = e === 'co2';
    G.pendler!.visible = e === 'arbeit';
    G.bus!.visible = e === null && !!this.bus?.stand;
    // Auf der CO₂-Karte steht jedes Zeichen für dreimal so viel Leistung
    for (const g of [G.wind!, G.solar!]) for (const n of g.children as THREE.InstancedMesh[]) n.count = e === 'co2' ? Math.ceil(n.instanceMatrix.count / 3) : n.instanceMatrix.count;
    this.u.staerke.value = e === null ? 0 : e === 'regierung' ? 0.8 : 0.74;
    this.u.wolken.value = e === null ? 1 : 0;
    this.u.klar.value = e === null ? 0 : 1;
    for (const [n, m] of this.flaechen) {
      const f = farben?.[n]?.length ? farben[n]! : ['#9aa3aa'];
      m.uniforms.anzahl!.value = Math.min(3, f.length);
      f.slice(0, 3).forEach((c, i) => (m.uniforms.f!.value as THREE.Color[])[i]!.set(c).convertLinearToSRGB());
    }
    this.noetig = true;
  }
  /** Für die Musterseite: Farben gleich mit ausrechnen */
  setzeEbene(e: Ebene, regierung: (land: string) => Partei[]) {
    const w = WERTE.find((x) => x.id === e);
    this.zeige(e, e && Object.fromEntries(LAENDER.map((n) => [n, w ? [wertFarbe(w, n)] : regierung(n).map((p) => PARTEI_FARBE[p])])));
  }
  /** Welche Ebenen gerade zu sehen sind, für den Browserlauf */
  get ebenen() {
    return Object.keys(this.gruppen).filter((n) => this.gruppen[n]!.visible).sort();
  }

  private bewege(dt: number) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), hoch = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), mass = new THREE.Vector3(), km = this.km, nah = Math.pow(0.905 / km, 0.42);
    for (const f of this.fahrt) {
      if (!this.gruppen.verkehr!.visible) break;
      const l = (f.art === 'auto' ? 2.6 : f.art === 'zug' ? 4.6 : 8.5) * km * nah;
      let i = 0;
      for (const w of f.wagen) {
        const { p, s } = f.bahn[w.b]!, ganz = s.at(-1)!;
        w.s = (((w.s + dt * w.v * w.r * km / 0.905) % ganz) + ganz) % ganz;
        for (let t = 0; t < f.teile; t++, i++) {
          const o = Math.max(0, Math.min(ganz, w.s - t * w.r * l * 1.06));
          let a = 0, b = s.length - 1;
          while (b - a > 1) { const c = (a + b) >> 1; if (s[c]! <= o) a = c; else b = c; }
          const e = (o - s[a]!) / (s[b]! - s[a]! || 1), x = p[a * 2]! + (p[b * 2]! - p[a * 2]!) * e, y = p[a * 2 + 1]! + (p[b * 2 + 1]! - p[a * 2 + 1]!) * e;
          const wi = Math.atan2(-(p[b * 2 + 1]! - p[a * 2 + 1]!) * w.r, (p[b * 2]! - p[a * 2]!) * w.r), t0 = w.s / ganz, flug = f.art === 'flug' ? Math.min(1, Math.min(t0, 1 - t0) * 9) : 1, ver = f.art === 'flug' ? 0 : l * 0.32;
          m.compose(v.set(x + Math.sin(wi) * ver, f.art === 'flug' ? 9 * km * flug : 0.1, y + Math.cos(wi) * ver), q.setFromAxisAngle(hoch, wi), mass.setScalar(l * (f.art === 'flug' ? 0.35 + 0.65 * flug : 1)));
          f.netz.setMatrixAt(i, m);
        }
      }
      f.netz.instanceMatrix.needsUpdate = true;
    }
    this.bewegeBus(dt, nah);
    const dreh = new THREE.Quaternion(), qx = new THREE.Vector3(1, 0, 0), blick = new THREE.Quaternion().setFromAxisAngle(hoch, -1.15);
    for (const d of this.dinge) {
      if (!d.netze[0]!.parent!.visible) continue;
      // Was steht, rechnet nur neu, wenn sich der Maßstab ändert
      if (d.art !== 'rotor' && d.km === km) continue;
      d.km = km;
      const g0 = d.px * km * nah;
      d.orte.forEach((o, i) => {
        const g = g0 * o.g;
        if (d.art === 'fest') m.compose(v.set(o.x, 0, o.z), q.identity(), mass.setScalar(g));
        else if (d.art === 'mast') m.compose(v.set(o.x, 0, o.z), blick, mass.setScalar(g));
        else m.compose(v.copy(d.nabe!).multiplyScalar(g).applyQuaternion(blick).add(new THREE.Vector3(o.x, 0, o.z)), q.copy(blick).multiply(dreh.setFromAxisAngle(qx, o.a + this.takt * o.v)), mass.setScalar(g));
        d.netze[0]!.setMatrixAt(i, m);
      });
      d.netze[0]!.instanceMatrix.needsUpdate = true;
    }
    for (const d of this.dampf) (d.netz.material as THREE.ShaderMaterial).uniforms.groesse!.value = d.px * km * nah;
  }

  zeichne(dt: number) {
    this.takt += dt;
    const u = this.u, { x, y, h } = this.sicht, b = (h * this.w) / this.hoch, s = sonne(this.uhr, this.tag);
    u.uhr.value = this.uhr;
    u.tag.value = this.tag;
    // Wolken ziehen mit der Uhr im Spiel, dazu ganz wenig von selbst
    u.lauf.value = (this.wolkenlauf + 60 + this.takt * 0.05) % 5000;
    u.takt.value = this.takt;
    u.zoom.value = h / 905;
    u.dunst.value = b > GELAENDE[2] || h > GELAENDE[3] ? 1 : 0;
    u.sonnig.value.copy(s);
    const hell = Math.max(u.klar.value * 0.85, THREE.MathUtils.smoothstep(s.y, -0.13, 0.16));
    this.sonnenlicht.position.set(s.x, Math.max(0.35, s.y), s.z);
    this.sonnenlicht.color.set('#ffb27a').lerp(new THREE.Color('#fff6e8'), Math.max(u.klar.value, THREE.MathUtils.smoothstep(s.y, 0.02, 0.3)));
    this.sonnenlicht.intensity = 2.5 * hell;
    this.himmel.color.set('#5d78b8').lerp(new THREE.Color('#ffffff'), hell);
    this.himmel.intensity = 0.95 + 0.95 * hell;
    this.bewege(dt);
    if (this.figuren?.orte.length) this.ordne();
    // Boden genau in der Bildebene, Höhe schräg nach oben, Tiefe nach Höhe
    this.cam.projectionMatrix.set(2 / b, 0, 0, (-2 * x) / b, 0, (2 * KIPP) / h, -2 / h, (2 * y) / h, 0, -1 / 400, 0, 0, 0, 0, 0, 1);
    this.cam.projectionMatrixInverse.copy(this.cam.projectionMatrix).invert();
    this.re.render(this.szene, this.cam);
    this.bilder++;
  }

  // Ab hier: was das Spiel von der Karte braucht (src/karte/art.ts)

  ort(name: string): [number, number] {
    const g = (register.orte as unknown as Record<string, [number, number]>)[name];
    if (!g) throw new Error('Ort ohne Koordinaten: ' + name);
    return projiziere(...g);
  }
  get weit() {
    return this.sicht.h > 620;
  }
  /** Die Uhr stellt das Spiel, nicht die Karte */
  setzeZeit(uhr: number, tag: number, lauf: number) {
    this.uhr = uhr;
    this.tag = tag;
    this.wolkenlauf = lauf;
    this.noetig = true;
  }
  setzeTageszeit() {}
  setzeFahne() {}
  setzeGerade() {}

  private menschen() {
    const g = mergeGeometries([new THREE.CylinderGeometry(0.2, 0.44, 1.05, 12).translate(0, 0.52, 0), new THREE.SphereGeometry(0.33, 12, 9).translate(0, 1.3, 0)]);
    const n = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ transparent: true }), 120);
    n.setColorAt(0, new THREE.Color('#fff'));
    n.count = 0;
    n.frustumCulled = false;
    n.renderOrder = 2;
    this.szene.add(n);
    this.figuren = { netz: n, orte: [] };
  }
  /** Stellt Figuren an einen Ort. Sie bleiben stehen, bis `raeumeFiguren` kommt */
  stelleFiguren(name: string, anzahl: number, farbe: string) {
    const f = this.figuren!, [x, y] = this.ort(name), z = folge(Math.round(x * 91 + y * 7) + 90001), c = new THREE.Color(farbe);
    for (let i = 0; i < anzahl && f.orte.length < 120; i++) {
      const a = (i / anzahl) * 6.28 + z() * 0.5, r = 0.95 + Math.floor(f.orte.length / anzahl) * 0.55 + z() * 0.3;
      f.netz.setColorAt(f.orte.length, c);
      f.orte.push({ x, z: y, g: 0.9 + z() * 0.25, a, v: r });
    }
    f.netz.count = f.orte.length;
    if (f.netz.instanceColor) f.netz.instanceColor.needsUpdate = true;
    this.noetig = true;
  }
  raeumeFiguren() {
    if (!this.figuren) return;
    this.figuren.orte = [];
    this.figuren.netz.count = 0;
    this.noetig = true;
  }
  /** Die Figuren stehen im Kreis um den Ort, auf dem Bildschirm immer gleich weit */
  private ordne() {
    const f = this.figuren!, m = new THREE.Matrix4(), km = this.km, g = 12 * km * Math.pow(0.905 / km, 0.42);
    f.orte.forEach((o, i) => f.netz.setMatrixAt(i, m.makeScale(g * o.g, g * o.g, g * o.g).setPosition(o.x + Math.cos(o.a) * o.v * g * 2, 0, o.z + Math.sin(o.a) * o.v * g * 1.5)));
    f.netz.instanceMatrix.needsUpdate = true;
  }

  spanneFaeden(liste: Faden[]) {
    for (const f of this.faeden) {
      f.netz.geometry.dispose();
      (f.netz.material as THREE.Material).dispose();
      this.szene.remove(f.netz);
    }
    this.faeden = liste.map(({ von, nach, gut }, i) => {
      const [x, y] = this.ort(von), [X, Y] = nach, weit = Math.hypot(X - x, Y - y);
      const kurve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, 1, y), new THREE.Vector3((x + X) / 2, 14 + weit * 0.42, (y + Y) / 2), new THREE.Vector3(X, 1, Y));
      const netz = new THREE.Mesh(new THREE.TubeGeometry(kurve, 40, 1.9, 8), new THREE.MeshBasicMaterial({ color: gut ? '#2fa75f' : '#e0452b', transparent: true, depthTest: false, depthWrite: false })), laenge = netz.geometry.index!.count;
      netz.renderOrder = 10;
      netz.frustumCulled = false;
      netz.geometry.setDrawRange(0, this.ruhig ? laenge : 0);
      this.szene.add(netz);
      return { netz, t: this.ruhig ? 1 : -i * 0.35, laenge };
    });
    this.noetig = true;
  }

  setzeFrei(f: Frei) {
    const a = this.frei;
    if (a && Math.max(Math.abs(a.l - f.l), Math.abs(a.o - f.o), Math.abs(a.r - f.r), Math.abs(a.u - f.u)) < 2) return;
    this.frei = f;
    if (a && this.zielt && !this.ruhig) {
      if (this.flug) this.flug.nach = this.ziel(this.zielt);
      else this.flug = { von: { ...this.sicht }, nach: this.ziel(this.zielt), t: 0, dauer: 0.9 };
      this.noetig = true;
    } else this.passeAn();
  }
  /** Fenster oder Leisten haben sich geändert: Dasselbe bleibt im Bild */
  private passeAn() {
    if (!this.zielt || !this.daten) return;
    if (this.flug) this.flug.nach = this.ziel(this.zielt);
    else Object.assign(this.sicht, this.ziel(this.zielt));
    this.noetig = true;
  }
  /** Einen Kasten auf der Karte so groß wie möglich in den freien Platz legen. `wo` 0 links, 1 rechts */
  private fuelle([x0, y0, x1, y1]: readonly [number, number, number, number], wo = 0.5): Sicht {
    const f = this.frei ?? { l: 0, o: 0, r: this.w, u: this.hoch }, b = Math.max(120, f.r - f.l), h = Math.max(120, f.u - f.o), s = Math.min(b / (x1 - x0), h / (y1 - y0));
    const mx = f.l + (b - (x1 - x0) * s) * wo + ((x1 - x0) * s) / 2;
    return this.halte({ x: (x0 + x1) / 2 - (mx - this.w / 2) / s, y: (y0 + y1) / 2 - ((f.o + f.u) / 2 - this.hoch / 2) / s, h: this.hoch / s });
  }
  /** Hält den Ausschnitt im gebackenen Gelände. Nur auf Schirmen, die mehr als doppelt so breit wie hoch sind, darf er größer sein, sonst passt Deutschland nicht zwischen die Leisten */
  private halte(s: Sicht): Sicht {
    const [x0, y0, b, l] = GELAENDE, a = this.w / this.hoch, f = this.frei ?? { l: 0, o: 0, r: this.w, u: this.hoch };
    const passt = Math.min(l, b / a) - 4, noetig = a < 2 ? 0 : Math.max((DEUTSCHLAND[2] - DEUTSCHLAND[0]) / Math.max(120, f.r - f.l), (DEUTSCHLAND[3] - DEUTSCHLAND[1]) / Math.max(120, f.u - f.o)) * this.hoch;
    const h = Math.max(130, Math.min(Math.max(passt, noetig), s.h));
    const klemme = (v: number, p: number, q: number) => Math.max(Math.min(p, q), Math.min(Math.max(p, q), v));
    return { x: klemme(s.x, x0 + (h * a) / 2 + 2, x0 + b - (h * a) / 2 - 2), y: klemme(s.y, y0 + h / 2 + 2, y0 + l - h / 2 - 2), h };
  }
  private ziel(b: Blick | { ort: string }): Sicht {
    if (typeof b === 'object') { const [x, y] = this.ort(b.ort); return this.fuelle([x - 95, y - 95, x + 95, y + 95]); }
    // Rechts steht mehr Platz frei, links liegt die Auswahl der Karte
    if (b === 'tisch') return this.fuelle(DEUTSCHLAND, 0.85);
    if (b === 'bund') return this.fuelle([85, -260, 300, -40]);
    const r = this.daten.laender.find((l) => l.n === (b === 'bw' ? 'Baden-Württemberg' : 'Sachsen-Anhalt'))!.r.flat(), xs = r.filter((_, i) => !(i % 2)), ys = r.filter((_, i) => i % 2);
    return this.fuelle([Math.min(...xs) - 12, Math.min(...ys) - 16, Math.max(...xs) + 12, Math.max(...ys) + 12]);
  }
  fliege(ziel: Blick | { ort: string; oben?: boolean }, sofort = false) {
    this.zielt = ziel;
    const nach = this.ziel(ziel);
    if (sofort || this.ruhig) {
      this.flug = null;
      Object.assign(this.sicht, nach);
    } else this.flug = { von: { ...this.sicht }, nach, t: 0, dauer: 1.4 };
    this.noetig = true;
  }

  private landBei(px: number, py: number): string | null {
    const x = this.sicht.x + (px - this.w / 2) * this.km, y = this.sicht.y + (py - this.hoch / 2) * this.km;
    const drin = (a: number[]) => {
      let ja = false;
      for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) if (a[i + 1]! > y !== a[j + 1]! > y && x < ((a[j]! - a[i]!) * (y - a[i + 1]!)) / (a[j + 1]! - a[i + 1]!) + a[i]!) ja = !ja;
      return ja;
    };
    const treffer = this.daten.laender.filter((l) => l.r.some(drin)).map((l) => l.n);
    return treffer.find((n) => n === 'Berlin' || n === 'Bremen' || n === 'Hamburg') ?? treffer[0] ?? null;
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
      const dx = e.clientX - zieht.x, dy = e.clientY - zieht.y;
      weit += Math.abs(dx) + Math.abs(dy);
      zieht = { x: e.clientX, y: e.clientY };
      if (weit < 5) return;
      this.flug = null;
      this.zielt = null;
      Object.assign(this.sicht, this.halte({ ...this.sicht, x: this.sicht.x - dx * this.km, y: this.sicht.y - dy * this.km }));
      this.noetig = true;
    });
    l.addEventListener('pointerup', (e) => {
      if (zieht && weit < 5 && e.button === 0 && this.daten) this.beimKlick(this.landBei(e.clientX, e.clientY));
    });
    for (const n of ['pointerup', 'pointercancel']) l.addEventListener(n, () => (zieht = null));
    l.addEventListener('contextmenu', (e) => e.preventDefault());
    l.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.flug = null;
      this.zielt = null;
      // Was unter dem Zeiger liegt, bleibt dort
      const s = this.sicht, px = e.clientX - this.w / 2, py = e.clientY - this.hoch / 2, h = this.halte({ ...s, h: s.h * Math.exp(e.deltaY * 0.001) }).h, d = (s.h - h) / this.hoch;
      Object.assign(s, this.halte({ x: s.x + px * d, y: s.y + py * d, h }));
      this.noetig = true;
    }, { passive: false });
  }

  /** Bild der Karte für den Zettel */
  foto() {
    this.zeichne(0);
    return this.leinwand.toDataURL('image/jpeg', 0.7);
  }
  halt(an: boolean) {
    this.laeuft = !an;
    this.noetig = true;
  }
  bremse(an: boolean) {
    this.gebremst = an;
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
      for (const m of [material].flat() as THREE.ShaderMaterial[]) {
        for (const u of Object.values(m?.uniforms ?? {})) if (u?.value instanceof THREE.Texture) u.value.dispose();
        m?.dispose();
      }
    });
    this.re.dispose();
    // Der Browser erlaubt nur wenige Grafikkontexte, deshalb sofort freigeben
    this.re.forceContextLoss();
    this.leinwand.remove();
  }

  private schritt(t: number) {
    if (document.hidden) return void (this.letzte = t);
    const lebt = this.stufe !== 'sparsam' && !this.ruhig && this.laeuft, eilig = this.noetig || !!this.flug || this.faeden.some((f) => f.t < 1);
    if (!eilig && !lebt) return void (this.letzte = t);
    // Hinter einem Gespräch reichen 20 Bilder in der Sekunde. Fliegt die Karte oder läuft die Uhr, sind es immer alle
    if (!eilig && t - this.letzte < (this.gebremst ? 48 : STUFEN[this.stufe].pause)) return;
    const dt = Math.min(0.1, (t - this.letzte) / 1000);
    this.letzte = t;
    this.noetig = false;
    if (this.flug) {
      const f = this.flug, s = sanft((f.t = Math.min(1, f.t + dt / f.dauer)));
      for (const k of ['x', 'y'] as const) this.sicht[k] = f.von[k] + (f.nach[k] - f.von[k]) * s;
      // unterwegs etwas Abstand nehmen, damit man sieht, wohin es geht
      this.sicht.h = f.von.h + (f.nach.h - f.von.h) * s + Math.sin(f.t * Math.PI) * Math.min(260, Math.hypot(f.nach.x - f.von.x, f.nach.y - f.von.y) * 0.6);
      Object.assign(this.sicht, this.halte(this.sicht));
      if (f.t === 1) this.flug = null;
    }
    for (const f of this.faeden)
      if (f.t < 1) {
        f.t = Math.min(1, f.t + dt / 0.9);
        f.netz.geometry.setDrawRange(0, Math.floor((Math.max(0, f.t) * f.laenge) / 6) * 6);
      }
    this.zeichne(lebt ? dt : 0);
    this.beimBild();
  }
}
