// Spielt den Testmonat im echten Browser einmal durch und legt Bilder ab.
// Aufruf: node scripts/durchspielen.mjs [Bilderordner] [stufe]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const ordner = process.argv[2];
const stufe = process.argv[3] ?? 'sparsam';
// FENSTER=1366x768 PORT=5138: anderes Fenster, eigener Port, so laufen mehrere zugleich
const [breite, hoehe] = (process.env.FENSTER ?? '1600x1000').split('x').map(Number);
const port = Number(process.env.PORT ?? 5139);
// BAUSTEINE=aus: alles abgeschaltet, was in src/bausteine.ts steht. So bleibt auch der ungenutzte Code heil
const mit = process.env.BAUSTEINE !== 'aus';
const AUS = Object.fromEntries([...readFileSync('src/bausteine.ts', 'utf8').matchAll(/^  (\w+): \{ an:/gm)].map((m) => [m[1], false]));
if (ordner) mkdirSync(ordner, { recursive: true });
const server = await preview({ preview: { port, strictPort: true, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium-browser',
  args: ['--use-angle=gl-egl', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'],
});
/** Erfundene Adresse aus scripts/verify.sh. Der Test fängt sie ab, hinaus geht nichts */
const DIENST = 'https://zettel.invalid/probe/feedback';
const fehler = [];
/** Wortlaut einer Antwort aus dem festen Stand. So bricht der Test nicht, wenn eine Antwort nur anders formuliert ist */
const FRAGEN = JSON.parse(readFileSync('src/fragen/fragen.json', 'utf8')).fragen;
const wortlaut = (frage, antwort) => FRAGEN.find((f) => f.id === frage).antworten.find((a) => a.id === antwort).text;
let schritt = 'Start';
let sendungen = 0, wahr = 0, vorher = 0;
try {
  const seite = await browser.newPage({ viewport: { width: breite, height: hoehe } });
  seite.setDefaultTimeout(8000);
  seite.on('pageerror', (e) => fehler.push(`${schritt}: ${e.message}`));
  seite.on('console', (m) => m.type() === 'error' && fehler.push(`${schritt}: ${m.text()}`));
  seite.on('request', (r) => !r.url().startsWith(`http://127.0.0.1:${port}/`) && r.url() !== DIENST && !/^(data|blob):/.test(r.url()) && fehler.push(`fremde Adresse: ${r.url()}`));
  await seite.addInitScript(([s, b]) => localStorage.setItem('game-d2130-einstellungen', localStorage.getItem('game-d2130-einstellungen') ?? JSON.stringify({ ansicht: 'alles', stufe: s, wenigerBewegung: s === 'sparsam', namen: { schwarz: 'Schwarzer Peter' }, bausteine: b })), [stufe, mit ? {} : AUS]);
  /** Baustein „landkarte“: Zwischen den Terminen rafft die Zeit. Auf „sparsam“ springt sie, da ist nichts abzuwarten */
  const ruhe = () => seite.waitForFunction(() => !document.querySelector('.raffer'), null, { timeout: 15000 });
  const uhrzeit = async () => (await seite.locator('header .uhr time').innerText()).split(':').reduce((h, m) => h * 60 + Number(m), 0);
  // Was der Browser gespeichert hat, je Platz
  const gespeichert = (platz) => seite.evaluate((p) => new Promise((gut) => {
    const a = indexedDB.open('game-d2130');
    a.onsuccess = () => { const q = a.result.transaction('staende').objectStore('staende').get(p); q.onsuccess = () => { a.result.close(); gut(q.result ?? null); }; };
  }), platz);
  // Mit Zehnteln, damit auch kleine Unterschiede auffallen
  const werte = async () => (await seite.locator('.level button:not(.ton)').evaluateAll((l) => l.map((b) => b.title.split(' ')[0]))).join() + (await seite.locator('.level .ton').innerText());
  const bild = async (n) => {
    // Nichts darf aus dem Fenster ragen oder abgeschnitten sein.
    const raus = await seite.evaluate((schilder) => [...document.querySelectorAll('.zettel,.plan,.dialog,.handy,.level,.abend,.ende,.du,.geraet,header,.schalter,.voll,.filter,.legende' + schilder)].filter((e) => {
      const r = e.getBoundingClientRect();
      return r.width && (r.left < -12 || r.top < -12 || r.right > innerWidth + 12 || r.bottom > innerHeight + 12) && !e.closest('.inhalt');
    }).map((e) => e.className), mit ? ',.stadt:not([style*=hidden]),.ebene .land' : '');
    // Die Leisten oben dürfen sich nicht überdecken.
    const quer = await seite.evaluate(() => {
      const l = [...document.querySelectorAll('header > *,.level,.filter,section.land,.legende,.abend,.zettel,.plan,.dialog.seite')].map((e) => [e.className || 'header', e.getBoundingClientRect()]);
      return l.flatMap(([n, a], i) => l.slice(i + 1).filter(([, b]) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom).map(([m]) => `${n} / ${m}`));
    });
    // Der gelbe Zettel ist immer erreichbar und verdeckt keinen Knopf
    const zettel = await seite.evaluate(() => {
      const k = document.querySelector('.zettelknopf'), r = k?.getBoundingClientRect();
      if (!r || document.querySelector('.nicht-im-bild')) return '';
      if (document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) !== k) return document.querySelector('[aria-label="Akte"], .schleier.oben') ? '' : 'nicht anklickbar';
      const zu = [...document.querySelectorAll('button')].find((b) => { const a = b.getBoundingClientRect(); return b !== k && a.width && b.checkVisibility() && a.left < r.right && r.left < a.right && a.top < r.bottom && r.top < a.bottom && b.closest('.schleier, .dialog, .handy, .level'); });
      return zu ? `verdeckt „${zu.innerText.slice(0, 30)}“` : '';
    });
    // Auf der neuen Karte berührt kein Schild ein anderes oder die Leisten, und Deutschland liegt ganz frei
    if (mit) {
      const karte = await seite.evaluate(() => {
        const t = window.__tisch, r = (e) => e.getBoundingClientRect(), quer = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        const l = [...document.querySelectorAll('.ebene .land, .ebene .stadt')].filter((e) => getComputedStyle(e).visibility === 'visible'), leisten = [...document.querySelectorAll('header > *,.level,.zettel,.plan,.filter,.legende,.handy')], funde = [];
        l.forEach((a, i) => {
          for (const b of l.slice(i + 1)) if (quer(r(a), r(b))) funde.push(`Schild ${a.innerText} auf ${b.innerText}`);
          for (const b of leisten) if (quer(r(a), r(b))) funde.push(`Schild ${a.innerText} unter ${b.className || 'Kopf'}`);
        });
        // Nur wenn ganz Deutschland gezeigt wird und nichts davor liegt
        if (t.neu && t.zielt === 'tisch' && !t.flug && !document.querySelector('.raffer, .schleier, .start, .ende')) {
          const a = t.aufBild(-321, -443), b = t.aufBild(318, 426), d = { left: a.x, top: a.y, right: b.x, bottom: b.y };
          for (const e of document.querySelectorAll('header > *,.level,.zettel,.abend,.plan,.handy')) if (quer(d, r(e))) funde.push(`Deutschland unter ${e.className || 'Kopf'}`);
          const f = t.frei, voll = Math.max((d.right - d.left) / (f.r - f.l), (d.bottom - d.top) / (f.u - f.o));
          if (voll < 0.98) funde.push(`Deutschland füllt nur ${Math.round(voll * 100)} % des freien Platzes`);
        }
        return funde;
      });
      if (karte.length) fehler.push(`${schritt}, ${n}: ${karte.join(', ')}`);
    }
    const rand = await seite.evaluate(() => { const r = window.__rand; window.__rand = ''; return r; });
    if (rand) fehler.push(`${schritt}, bis ${n}: Die Karte zeigt über das gebackene Gelände hinaus: ${rand}`);
    if (zettel) fehler.push(`${schritt}, ${n}: gelber Zettel ${zettel}`);
    if (quer.length) fehler.push(`${schritt}: überdeckt sich: ${quer}`);
    if (raus.length) fehler.push(`${schritt}: ragt hinaus: ${raus}`);
    if (ordner) await seite.screenshot({ path: `${ordner}/${n}.jpg`, quality: 82, type: 'jpeg' });
  };
  // Jedes Bild der ganzen Partie: Keine Ecke darf außerhalb des gebackenen Geländes liegen, auch nicht im Flug
  await seite.addInitScript(() => {
    window.__rand = '';
    const sieh = () => {
      const t = window.__tisch;
      if (t?.neu && t.daten && t.leinwand.isConnected) {
        const [x, y, b, h] = t.gelaende, l = t.sicht.x - (t.km * t.leinwand.clientWidth) / 2, r = t.sicht.x + (t.km * t.leinwand.clientWidth) / 2, o = t.sicht.y - t.sicht.h / 2, u = t.sicht.y + t.sicht.h / 2;
        const d = [['links', x - l], ['oben', y - o], ['rechts', r - x - b], ['unten', u - y - h]].filter(([, v]) => v > 0);
        if (d.length) window.__rand = d.map(([n, v]) => `${n} ${Math.round(v)} km`).join(', ');
      }
      requestAnimationFrame(sieh);
    };
    sieh();
  });
  /** In jeder Zoomstufe in alle vier Richtungen bis an den Anschlag ziehen */
  const raender = async (wo) => {
    await klick('Landschaft');
    const frei = await seite.evaluate(() => { const t = window.__tisch.leinwand; for (let y = 0.3; y < 0.8; y += 0.05) for (let x = 0.3; x < 0.75; x += 0.03) if ([[0, 0], [-60, 0], [60, 0], [0, -60], [0, 60]].every(([a, b]) => document.elementFromPoint(innerWidth * x + a, innerHeight * y + b) === t)) return [innerWidth * x, innerHeight * y]; return null; });
    if (!frei) return void fehler.push(`${wo}: Keine freie Stelle auf der Karte zum Ziehen`);
    const lage = () => seite.evaluate(() => ({ ...window.__tisch.sicht })), [x, y] = frei;
    const bildchen = await seite.evaluate(async () => { const b = new Image(); b.src = 'karte2/weit-farbe.webp'; await b.decode(); const [, , w, h] = window.__tisch.gelaende; return b.width / b.height / (w / h); });
    if (Math.abs(bildchen - 1) > 0.01) fehler.push('public/karte2 ist veraltet: Das weite Kartenbild hat andere Maße als GELAENDE in src/karte/land.ts');
    const stufen = [];
    for (const rad of [3000, -350, -350, -400, -3000]) {
      await seite.mouse.move(x, y);
      await seite.mouse.wheel(0, rad);
      await seite.waitForTimeout(60);
      stufen.push(Math.round((await lage()).h));
      for (const [dx, dy] of [[0, -1], [-1, 0], [0, 1], [1, 0]]) {
        const vorher = await lage();
        for (let i = 0; i < 3; i++) {
          await seite.mouse.move(x, y);
          await seite.mouse.down();
          await seite.mouse.move(x + dx * 2500, y + dy * 2500, { steps: 3 });
          await seite.mouse.up();
        }
        await seite.waitForTimeout(40);
        const nachher = await lage();
        if (rad < 0 && Math.hypot(nachher.x - vorher.x, nachher.y - vorher.y) < 20) fehler.push(`${wo}: Ziehen nach ${[dx, dy]} bewegt die Karte nicht, Höhe ${Math.round(vorher.h)} km`);
      }
    }
    if (new Set(stufen).size !== stufen.length) fehler.push(`${wo}: Zoomstufen unterscheiden sich nicht: ${stufen}`);
    await seite.locator('.gebiete button').first().click();
    await seite.waitForTimeout(stufe === 'sparsam' ? 200 : 1800);
    await bild(`raender-${wo}`);
  };
  const klick = (n, o = {}) => seite.getByRole('button', { name: n, exact: true, ...o }).first().click();
  const menue = seite.locator('.schleier.oben');
  const imMenue = async (n) => { await klick('Menü'); await menue.getByRole('button', { name: n, exact: true }).click(); };
  const menueZu = async () => { await menue.getByRole('button', { name: 'Zurück', exact: true }).click(); await menue.getByRole('button', { name: 'Weiterspielen', exact: true }).click(); };
  /** Welcher Partei man sich nah fühlt, darf auf dem Bildschirmfoto nicht zu sehen sein: Mit jeder Partei ist es Punkt für Punkt dasselbe Bild */
  const parteiGeheim = async (wo) => {
    const wahl = seite.getByLabel(/Partei, der du dich nah fühlst/), bilder = [];
    // Liefe die Uhr weiter, wären schon deshalb keine zwei Bilder gleich
    const ruhig = await seite.evaluate(() => { const r = window.__tisch.ruhig; window.__zeit.haelt = window.__tisch.ruhig = true; return r; });
    // Ein Flug, der noch läuft, darf erst ankommen
    if (stufe !== 'sparsam') await seite.waitForTimeout(2000);
    await imMenue('Einstellungen');
    const eigene = await wahl.inputValue(), alle = await wahl.locator('option').evaluateAll((l) => l.map((o) => o.value));
    await seite.keyboard.press('Escape');
    await seite.keyboard.press('Escape');
    // Die eigene zuletzt, dann ist hinterher alles wie vorher
    for (const p of [...alle.slice(0, 4).filter((x) => x !== eigene), eigene]) {
      await imMenue('Einstellungen');
      await wahl.selectOption(p);
      await seite.keyboard.press('Escape');
    await seite.keyboard.press('Escape');
      await seite.getByRole('button', { name: /^(Das nervt \/ Das ist gut|Sag uns, was nervt)$/ }).first().click();
      const b = seite.locator('.foto img');
      await b.waitFor();
      bilder.push(await b.getAttribute('src'));
      await klick('Abbrechen');
    }
    if (ordner && new Set(bilder).size !== 1) bilder.forEach((b, i) => writeFileSync(`${ordner}/verrat-${wo}-${i}.jpg`, Buffer.from(b.split(',')[1], 'base64')));
    await seite.evaluate((r) => { window.__zeit.haelt = false; window.__tisch.ruhig = r; }, ruhig);
    if (new Set(bilder).size !== 1) fehler.push(`${wo}: Das Bildschirmfoto verrät, welcher Partei man sich nah fühlt`);
  };
  await seite.goto('http://127.0.0.1:' + port + '/');
  await seite.getByRole('button', { name: 'Neues Spiel' }).waitFor({ timeout: 40000 });
  await bild('01-start');
  // Baustein „jahr2011“: Ohne ihn sieht die Startseite aus wie vorher
  if ((await seite.getByRole('button', { name: 'Das Jahr beginnen' }).count()) !== (mit ? 1 : 0)) fehler.push(`Das ganze Jahr ${mit ? 'fehlt auf' : 'steht trotz Schalter auf'} der Startseite`);
  await klick('Neues Spiel');
  await bild('01-rolle');
  await seite.getByRole('button', { name: /^Mensch ohne Amt/ }).click();
  await bild('01-partei');
  if ((await seite.locator('.parteien button').count()) !== 6) fehler.push('Frage nach der Partei fehlt');
  await klick('Kompromisspartei');
  await bild('01-tempo');
  await klick('Los geht’s');
  await ruhe();
  await bild('02-morgen');
  for (let tag = 1; tag <= 9; tag++) {
    schritt = `Tag ${tag}`;
    const aus = seite.getByRole('button', { name: /^(Und jetzt der Krimi|Fernseher aus)$/ });
    if (await aus.count()) {
      sendungen++;
      await bild(`${tag}0-sendung`);
      await aus.click();
    }
    const an = seite.getByRole('button', { name: /^(An den Tisch|Auf geht’s|Weiter)$/ });
    if (await an.count()) {
      if (tag > 1) await bild(`${tag}0-ereignis`);
      await an.click();
    }
    // Am Morgen nach der Wahl in Sachsen-Anhalt klingelt das Telefon, und zwar nur dann
    const anruf = seite.getByRole('dialog', { name: 'Das Telefon klingelt' });
    if ((await anruf.count()) !== (tag === 7 ? 1 : 0)) fehler.push(`${schritt}: Anruf ${tag === 7 ? 'fehlt' : 'kommt zu früh oder noch einmal'}`);
    if (tag === 7) {
      await bild('70-anruf');
      // Wer anruft und was er sagt, hängt an der Partei
      if (await seite.locator('.anruf :is(.links, .lage, .satz, .wahl):not(.privat)').count()) fehler.push('Der Anruf ist auf dem Bildschirmfoto zu lesen');
      await seite.locator('.anruf .wahl', { hasText: 'Amt annehmen' }).click();
      await seite.waitForTimeout(stufe === 'sparsam' ? 200 : 1800);
      if (!(await seite.locator('.gebiete .an').innerText()).startsWith('Sachsen-Anhalt')) fehler.push('Nach der Zusage steht man nicht in Magdeburg');
      if (!(await seite.locator('header .rolle').innerText()).includes('Spitze der Landesregierung')) fehler.push('Das Amt steht nicht oben');
      if (!(await seite.locator('.du').innerText()).includes('Rückhalt')) fehler.push('Rückhalt fehlt oben');
      const imAmt = (await seite.locator('.zettel .z > b').allInnerTexts()).join();
      if (!imAmt.includes('Zwei Fassungen vom ersten Abend')) fehler.push('Fragen fürs Amt fehlen');
      await bild('71-amt');
      // Neu laden: Das Amt bleibt, das Telefon schweigt
      await seite.waitForTimeout(300);
      await seite.reload();
      await seite.getByRole('button', { name: /^Weiterspielen/ }).click({ timeout: 40000 });
      for (const n of [/^(Und jetzt der Krimi|Fernseher aus)$/, /^(An den Tisch|Auf geht’s|Weiter)$/]) {
        const k = seite.getByRole('button', { name: n });
        if (await k.count()) await k.click();
      }
      if (await anruf.count()) fehler.push('Nach dem Neuladen klingelt es noch einmal');
      // Zurücktreten und wieder zusagen
      await seite.locator('.gebiete button').nth(2).click();
      await seite.locator('.rolle > button').click();
      await bild('72-rollenwahl');
      await klick('Kein Amt');
      if ((await seite.locator('.zettel .z > b').allInnerTexts()).join() === imAmt) fehler.push('Nach dem Rücktritt stehen noch die Fragen des Amts da');
      await seite.locator('.rolle > button').click();
      await klick('Spitze der Landesregierung');
    }
    if (tag === 6) {
      // Rückt beim Wegtippen eine Meldung nach, die vorher nicht zu sehen war, gilt auch sie danach als gelesen
      let getippt = 0; // die meisten auf einmal in einer App
      await seite.waitForTimeout(300);
      await seite.reload();
      await seite.getByRole('button', { name: /^Weiterspielen/ }).click({ timeout: 40000 });
      for (const n of [/^(Und jetzt der Krimi|Fernseher aus)$/, /^(An den Tisch|Auf geht’s|Weiter)$/]) {
        const k = seite.getByRole('button', { name: n });
        if (await k.count()) await k.click();
      }
      // Winziges Handy, damit sicher etwas unter dem Rand liegt
      const eng = await seite.addStyleTag({ content: '.inhalt { flex: none !important; height: 5.5rem !important; }' });
      for (const nr of [0, 3, 4]) {
        await seite.locator('.apps button').nth(nr).click({ force: true });
        const karten = seite.locator('.inhalt > button.n.voll');
        const viele = await karten.count();
        getippt = Math.max(getippt, viele);
        for (let n = viele; n > 0; n--) await karten.first().evaluate((k) => k.click());
        await klick('Zurück');
      }
      await eng.evaluate((s) => s.remove());
      await seite.waitForTimeout(200);
      const handy = await gespeichert('auto'), geister = handy.weg.filter((x) => !handy.gelesen.includes(x));
      if (getippt < 2) fehler.push(`Nur ${getippt} Meldungen je App zum Wegtippen, die Probe sagt nichts`);
      if (geister.length) fehler.push(`Weggetippt, aber noch ungelesen: ${geister.join()}`);
      await seite.locator('.apps button', { hasText: 'Umfragen' }).click();
      await parteiGeheim('Umfragen am Handy');
      await klick('Zurück');
      // Gibt es in einer App nichts zu entscheiden, ist ein Klick daneben „Zurück“. Beim Springen gibt es etwas, da nicht
      const zurueck = seite.getByRole('button', { name: 'Zurück', exact: true });
      for (const [app, geht] of [['Klima', true], ['Kalender', true], ['Springen', false]]) {
        await seite.locator('.apps button', { hasText: app }).click();
        const k = await seite.locator('.schirm .kopf').boundingBox();
        await seite.mouse.click(k.x + k.width - 8, k.y + k.height / 2);
        await seite.waitForTimeout(100);
        if (!(await zurueck.count()) !== geht) fehler.push(`Klick daneben in „${app}“ ${geht ? 'geht nicht zurück' : 'schließt die App'}`);
        if (await zurueck.count()) await zurueck.click();
      }
    }
    // Links stehen nur Fragen aus dem Gebiet, das man gerade ansieht
    const zettel = seite.locator('.zettel .z'), titel = () => seite.locator('.zettel .z > b').allInnerTexts();
    const reiter = (n) => seite.locator('.gebiete button', { hasText: n });
    if ((await zettel.count()) < 3) fehler.push(`${schritt}: nur ${await zettel.count()} Fragen in dieser Ansicht`);
    if (Number(await seite.locator('.gebiete .an b').innerText()) !== (await zettel.count())) fehler.push(`${schritt}: Zahl am Reiter stimmt nicht`);
    if (tag === 1) {
      const bund = await titel();
      // Klick auf die Landeshauptstadt auf der Karte
      for (const [stadt, land] of [['Stuttgart', 'Baden-Württemberg'], ['Magdeburg', 'Sachsen-Anhalt']]) {
        await seite.locator('.haupt', { hasText: stadt }).click();
        await seite.waitForTimeout(stufe === 'sparsam' ? 200 : 1800);
        if (!(await seite.locator('.gebiete .an').innerText()).startsWith(land)) fehler.push(`Klick auf ${stadt} öffnet nicht ${land}`);
        if ((await titel()).some((t) => bund.includes(t))) fehler.push(`${land} zeigt Fragen aus Berlin`);
        await bild(`10-ansicht-${stadt}`);
        await reiter('Deutschland').click();
        await seite.waitForTimeout(stufe === 'sparsam' ? 200 : 1800);
      }
      if ((await titel()).join() !== bund.join()) fehler.push('Zurück in Berlin stehen andere Fragen da');
      // Karte überall gleich groß: Eine Strecke im Norden ist auf dem Bild so lang wie dieselbe im Süden
      const [nord, sued] = await seite.evaluate(() => {
        // Bildpunkte je echtem Kilometer, einmal nach Osten und einmal nach Süden
        const t = window.__tisch, p = (lo, la) => t.aufBild(...t.punkt(lo, la)), strecke = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
        const mass = (la) => Math.sqrt((strecke(p(9.7, la), p(11.2, la)) / (1.5 * 111.32 * Math.cos((la * Math.PI) / 180))) * (strecke(p(10.45, la - 0.4), p(10.45, la + 0.4)) / (0.8 * 111.2)));
        return [mass(54.2), mass(47.9)];
      });
      if (Math.abs(nord / sued - 1) < 0.01 !== mit) fehler.push(`Maßstab Nord zu Süd ist ${(nord / sued).toFixed(3)}`);
      // Der alte Tisch hat einen eigenen Baustein dafür, hier einmal von Hand
      if (!mit) {
        const gerade = await seite.evaluate(() => { const t = window.__tisch, weit = (y) => t.aufBild(500, y).x - t.aufBild(400, y).x; t.setzeGerade(true); return new Promise((r) => setTimeout(() => { const v = weit(300) / weit(1000); t.setzeGerade(false); r(v); }, 300)); });
        if (Math.abs(gerade - 1) > 0.005) fehler.push(`Baustein „gerade“: Maßstab Nord zu Süd ist ${gerade.toFixed(3)}`);
      }
      const wer = async (n) => (await seite.locator('.stadt', { hasText: n }).locator('.tuch').getAttribute('aria-label', { timeout: 1000 }).catch(() => ''))?.split(' und ').length;
      if (mit && ((await wer('Hamburg')) !== 1 || (await wer('Köln')) !== 2)) fehler.push('Fähnchen zeigen nicht die Regierung');
      if (!mit && (await seite.locator('.stadt .tuch').count())) fehler.push('Farbige Fähnchen, obwohl abgeschaltet');
      if (mit) {
        // Stecknadel: erst zeigen, was dort wartet, dann in den Plan und wieder heraus
        await seite.locator('.nadel').first().click();
        const karte = seite.locator('.nadelkarte');
        if ((await karte.locator('.t').count()) !== bund.length) fehler.push('An der Stecknadel fehlen Fragen');
        await bild('13-stecknadel');
        const quer = await seite.evaluate(() => {
          const a = document.querySelector('.nadelkarte').getBoundingClientRect();
          return [...document.querySelectorAll('.zettel,.plan,.level,.handy,header > *')].filter((e) => { const b = e.getBoundingClientRect(); return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; }).map((e) => e.className);
        });
        if (quer.length) fehler.push(`Karte an der Stecknadel liegt auf: ${quer}`);
        await karte.getByRole('button', { name: 'In den Plan' }).first().click();
        if ((await seite.locator('.plan .voll').count()) !== 1) fehler.push('Die Stecknadel legt nichts in den Plan');
        await karte.getByRole('button', { name: 'Herausnehmen' }).click();
        if (await seite.locator('.plan .voll').count()) fehler.push('Die Stecknadel nimmt nichts heraus');
        await seite.keyboard.press('Escape');
        if (await karte.count()) fehler.push('Karte an der Stecknadel geht mit Escape nicht zu');
        // Gebiet wechseln und zurück: Die Karte darf nicht von selbst wieder aufgehen
        await seite.locator('.nadel').first().click();
        await reiter('Baden').click();
        await reiter('Deutschland').click();
        await seite.waitForTimeout(200);
        if (await karte.count()) fehler.push('Karte an der Stecknadel geht von selbst wieder auf');
      } else if (await seite.locator('.nadel').count()) fehler.push('Baustein „nadeln“ ist aus und trotzdem da');
      // Angetippte Meldungen gelten als gelesen und verschwinden vom Startbildschirm, auch nach dem Neuladen
      const erste = seite.locator('.neue .n').first(), text = await erste.innerText();
      await erste.click();
      // Was eine Antwort braucht, bleibt in der App stehen, nach Antwort und Antippen ist es weg
      const offen = seite.locator('.inhalt > .n.voll').filter({ has: seite.locator('.wahl') }).first();
      if (!(await offen.count())) fehler.push('Offene Nachricht fehlt in der App');
      await offen.locator('.wahl button').first().click();
      const vorher = await seite.locator('.inhalt > button.n.voll').count();
      await seite.locator('.inhalt > button.n.voll').first().click();
      if ((await seite.locator('.inhalt > button.n.voll').count()) !== vorher - 1) fehler.push('Antippen räumt die gelesene Nachricht nicht weg');
      await klick('Zurück');
      await seite.locator('.apps button').nth(0).click();
      if (await seite.locator('.inhalt > button.n.voll').count()) fehler.push('Gelesene Nachrichten stehen nach „Zurück“ noch in der App');
      await klick('Zurück');
      if ((await seite.locator('.neue').innerText()).includes(text)) fehler.push('Gelesene Meldung steht noch auf dem Startbildschirm');
      await seite.waitForTimeout(200);
      if (!(await gespeichert('auto'))?.gelesen?.includes('n01')) fehler.push('Gelesen wird nicht gemerkt');
      // Auf Platz 5 sichern. Was später gelesen wird, darf diesen Stand nicht verändern
      await imMenue('Spiel speichern');
      await menue.locator('[data-stand="5"]').click();
      // Der Fokus bleibt im Fenster, auch nach vielen Tabs
      for (let i = 0; i < 25; i++) await seite.keyboard.press('Tab');
      if (!(await seite.evaluate(() => !!document.activeElement?.closest('[role=dialog]')))) fehler.push('Tab verlässt das offene Fenster');
      // Auch nach einem Klick daneben
      await seite.mouse.click(3, 3);
      await seite.keyboard.press('Shift+Tab');
      if (!(await seite.evaluate(() => !!document.activeElement?.closest('[role=dialog]')))) fehler.push('Nach einem Klick daneben verlässt Tab das offene Fenster');
      await menueZu();
      // einmal wirklich ziehen
      const v = await zettel.nth(2).boundingBox(), n = await seite.locator('[data-platz="0"]').boundingBox();
      await seite.mouse.move(v.x + 60, v.y + 15);
      await seite.mouse.down();
      await seite.mouse.move(v.x + 200, v.y + 200, { steps: 4 });
      await seite.mouse.move(n.x + 60, n.y + 50, { steps: 4 });
      await seite.mouse.up();
      if ((await seite.locator('.plan .voll').count()) !== 1) fehler.push('Ziehen legt keinen Zettel in den Plan');
    } else {
      // reihum durch die drei Ansichten, nach der Wahl vor allem im Amt
      await seite.locator('.gebiete button').nth(tag > 6 ? (tag === 8 ? 0 : 2) : tag % 3).click();
      await seite.waitForTimeout(stufe === 'sparsam' ? 200 : 1800);
    }
    // Die Presse-Wahl vom Vortag gilt weiter
    const jaAn = await seite.locator('.presse button').first().getAttribute('aria-pressed');
    if (tag > 1 && jaAn !== String((tag - 1) % 2 === 1)) fehler.push(`${schritt}: Presse-Wahl vom Vortag vergessen`);
    await klick(tag % 2 ? 'Ja' : 'Nein');
    // Mit Blick auf ganz Deutschland steht das Amt nur zusammen mit seinem Land da
    if (tag === 8 && /^(?!In Sachsen-Anhalt)[^]*Spitze der Landesregierung/i.test((await seite.locator('header .rolle').innerText()).trim())) fehler.push('Im Bund steht das Landesamt ohne sein Land da');
    // Was zur Presse-Wahl nicht passt, lässt sich nicht einplanen
    const zu = seite.locator('.zettel .z.zu:not(.drin)'), planVoll = seite.locator('.plan .voll');
    if (await zu.count()) {
      const vorher = await planVoll.count();
      await zu.first().click();
      if ((await planVoll.count()) !== vorher) fehler.push(`${schritt}: Termin trotz falscher Presse-Wahl geplant`);
    }
    const da = seite.locator('.zettel .z:not(.zu):not(.drin)');
    while ((await planVoll.count()) < 2 && (await da.count())) await da.nth(tag % (await da.count())).click();
    if (tag !== 3) await seite.locator('.privat button').first().click();
    if (tag === 1 || tag === 6) {
      // Was die Karte je Auswahl zeigt, steht in docs/design/karte-2/README.md
      const EBENEN = { Landschaft: 'verkehr', 'Wer regiert': '', Arbeitslosigkeit: 'pendler', Armutsrisiko: '', 'CO₂ je Kopf': 'kohle,solar,strom,wind', Solarstrom: 'solar,strom', Windkraft: 'strom,wind' };
      const ebenen = () => seite.evaluate(() => window.__tisch.ebenen.join());
      if (mit && (await ebenen()) !== EBENEN.Landschaft) fehler.push(`Landschaft zeigt ${await ebenen()}`);
      for (const f of tag === 1 ? (mit ? Object.keys(EBENEN).slice(1) : ['Arbeitslosigkeit', 'Solarstrom', 'Wer regiert']) : ['Wer regiert']) {
        await klick(f);
        await seite.waitForTimeout(150);
        await bild(`${tag}1-filter-${f.replaceAll(' ', '')}`);
        if (mit && (await ebenen()) !== EBENEN[f]) fehler.push(`${f} zeigt ${await ebenen()} statt ${EBENEN[f]}`);
        if (mit && !(await seite.locator('.legende a').count())) fehler.push(`${f}: Legende ohne Quelle`);
        if (mit && f === 'Wer regiert' && (await seite.locator('.land .fahne', { has: seite.locator('u:nth-child(2)') }).count()) < 10) fehler.push('Fahnen zeigen nicht alle Parteien der Regierung');
        if ((await seite.locator('.ebene .land:visible').count()) !== 16) fehler.push(`Filter ${f}: nicht alle 16 Länder beschriftet`);
      }
      if (mit && breite >= 1600) {
        // Das dritte Fenster gehört im Prüflauf dem alten Tisch. Die neue Karte muss auch dort passen, und beim Ziehen am Fensterrand
        await seite.setViewportSize({ width: 1280, height: 720 });
        for (const f of ['Landschaft', 'CO₂ je Kopf', 'Wer regiert']) {
          await klick(f);
          await seite.waitForTimeout(stufe === 'sparsam' ? 250 : 1300);
          await bild(`${tag}1-klein-${f.replaceAll(' ', '')}`);
        }
        if (tag === 1) await raender('1280x720');
        await seite.setViewportSize({ width: 1920, height: 1080 });
        await seite.waitForTimeout(stufe === 'sparsam' ? 250 : 1300);
        if (tag === 1) await raender('1920x1080');
        await seite.setViewportSize({ width: breite, height: hoehe });
        await seite.waitForTimeout(stufe === 'sparsam' ? 250 : 1300);
      }
      if (mit && tag === 1) {
        // Der Bus kommt erst am 14.04. Hier stellt die Prüfung das Datum der Anzeige von Hand, der Spielstand bleibt, wie er ist
        await klick('Landschaft');
        const busschild = seite.locator('.ebene .bus'), stell = async (d) => { await seite.evaluate((d) => { const u = window.__zeit; if (d) { window.__vorher ??= [u.haelt, u.tag]; u.haelt = true; u.tag = d; } else { [u.haelt, u.tag] = window.__vorher; delete window.__vorher; } }, d); await seite.waitForTimeout(stufe === 'sparsam' ? 200 : 4000); };
        const wo = () => seite.evaluate(() => window.__tisch.busOrt);
        if (await busschild.count() || (await wo())) fehler.push('Der Bus fährt schon im Testmonat');
        for (const [d, was] of [['2011-04-14', 'Steht mit einer Panne in Magdeburg'], ['2011-05-10', 'Fährt nach Hannover'], ['2011-06-08', 'Festgesetzt in Hannover'], ['2011-07-06', 'Steht in Berlin'], ['2011-08-10', 'Fährt nach Stuttgart'], ['2011-09-19', 'Steht in Stuttgart']]) {
          await stell(d);
          if (!(await wo()) || !(await busschild.isVisible())) { fehler.push(`Bus am ${d} nicht zu sehen`); continue; }
          await busschild.click();
          const steht = await busschild.innerText();
          if (!steht.includes(was) || !steht.includes('Spielannahme: In Wirklichkeit fährt er erst seit 2025.')) fehler.push(`Bus am ${d}: ${steht}`);
          await seite.waitForTimeout(150);
          // Weder das eigene Schild noch ein Ortsschild liegt auf dem Bus, und das offene Schild verdeckt keine Stadt
          const davor = await seite.evaluate(() => { const t = window.__tisch, o = t.busOrt, p = t.aufBild(o.x, o.y), r = document.querySelector('.ebene .bus').getBoundingClientRect(), da = [...document.querySelectorAll('.ebene .stadt, .ebene .bus, .ebene .punkt')].filter((e) => getComputedStyle(e).visibility === 'visible'); return [...da.filter((e) => { const q = e.getBoundingClientRect(); return q.left < p.x + 5 && q.right > p.x - 5 && q.top < p.y + 3 && q.bottom > p.y - 8; }).map((e) => `${e.innerText} auf dem Bus`), ...da.filter((e) => { const q = e.getBoundingClientRect(); return !e.classList.contains('bus') && q.left < r.right - 1 && q.right > r.left + 1 && q.top < r.bottom - 1 && q.bottom > r.top + 1; }).map((e) => `Schild des Busses auf ${e.innerText}`)]; });
          if (davor.length) fehler.push(`Bus am ${d}: ${davor}`);
          if ((await seite.locator('header .uhr').innerText()).includes('undefined')) fehler.push(`Die Uhr kennt den Monat von ${d} nicht`);
          await bild(`14-bus-${d}`);
          await busschild.click();
        }
        const ruhig = await seite.evaluate(() => { const t = window.__tisch, r = t.ruhig; t.ruhig = true; t.setzeBus({ von: 'Berlin', nach: 'Stuttgart', anteil: 0.2, zustand: 'faehrt' }); t.zeichne(0); const o = t.busOrt, z = t.punkt(9.18, 48.78); t.ruhig = r; return Math.hypot(o.x - z[0], o.y - z[1]); });
        if (ruhig > 45) fehler.push(`Bei „Weniger Bewegung“ steht der Bus ${Math.round(ruhig)} km neben dem Ziel`);
        await stell('2011-08-11');
        await klick('Wer regiert');
        await seite.waitForTimeout(150);
        if ((await busschild.count()) || (await wo())) fehler.push('Der Bus fährt auch auf anderen Karten');
        await klick('Landschaft');
        await imMenue('Einstellungen');
        await seite.getByLabel('Der Adenauer-Bus fährt über die Karte').click();
        await menueZu();
        if ((await busschild.count()) || (await wo())) fehler.push('Der Bus fährt, obwohl er abgeschaltet ist');
        await imMenue('Einstellungen');
        await seite.getByLabel('Der Adenauer-Bus fährt über die Karte').click();
        await menueZu();
        await stell('2011-10-26');
        if ((await busschild.count()) || (await wo())) fehler.push('Der Bus ist nach dem 25.10. noch da');
        await stell(null);
        await raender(`${breite}x${hoehe}`);
        await klick('Wer regiert');
        await seite.waitForTimeout(150);
      }
      const schild = seite.locator('.ebene .land', { hasText: 'Bayern' });
      const by = await schild.boundingBox();
      await schild.click();
      if (!(await seite.locator('section.land').innerText()).includes('3,8 %')) fehler.push('Landeskarte Bayern zeigt die Werte nicht');
      await klick('Landschaft');
      await seite.locator('.apps button').nth(1).click();
      await seite.getByRole('button', { name: /^Sachsen-Anhalt/ }).last().click();
      await seite.waitForTimeout(stufe === 'sparsam' ? 200 : 1800);
      await bild(`${tag}1-land`);
      if (!(await seite.locator('section.land').innerText()).includes('11,6 %')) fehler.push('Landeskarte Sachsen-Anhalt fehlt nach dem Springen');
      await seite.getByRole('button', { name: /^Ganz Deutschland/ }).click();
      await klick('Zurück');
      await seite.waitForTimeout(stufe === 'sparsam' ? 100 : 1700);
      // Ein Klick mitten in Bayern öffnet Bayern
      await seite.mouse.click(by.x + by.width / 2, by.y + by.height + 8);
      const land = await seite.locator('section.land h2').innerText().catch(() => 'nichts');
      if (land !== 'Bayern') fehler.push(`Klick auf Bayern öffnet: ${land}`);
      await klick('Landeskarte schließen');
    }
    await bild(`${tag}1-plan`);
    const morgens = mit ? await uhrzeit() : 0;
    if (mit && (morgens < 420 || morgens > 479)) fehler.push(`${schritt}: Der Tag beginnt um ${morgens} Minuten`);
    await klick('Tag beginnen');
    await ruhe();
    if (mit && (await uhrzeit()) < 480) fehler.push(`${schritt}: Der erste Termin beginnt vor acht`);
    if (tag === 3) {
      // Auch mitten am Tag darf ein Neuladen nichts kosten: erstes Gespräch führen, neu laden, weiterspielen
      await seite.locator('.dialog .antwort:not(:disabled)').first().click();
      await klick('Weiter');
      await ruhe();
      const vor = await seite.locator('.dialog').innerText(), stand = await werte();
      await seite.waitForTimeout(300);
      await seite.reload();
      await seite.getByRole('button', { name: /^Weiterspielen/ }).click({ timeout: 40000 });
      const nach = await seite.locator('.dialog').innerText();
      if (nach !== vor) fehler.push(`Neuladen am Tag verliert das Gespräch: „${vor}“ wird „${nach}“`);
      if ((await werte()) !== stand) fehler.push('Neuladen am Tag ändert den Punktestand');
    }
    if (tag === 5) {
      // Wer schnell weiterklickt, sieht die Änderung am Level trotzdem nur kurz
      await seite.locator('.dialog .antwort:not(:disabled)', { hasText: wortlaut('s07', 'freistellung') }).first().click();
      await seite.locator('.level .neu').first().waitFor({ timeout: 2000 }).catch(() => fehler.push('Änderung am Level blitzt nicht auf'));
      await klick('Weiter');
      await ruhe();
      await seite.waitForTimeout(4300);
      if (await seite.locator('.level .neu').count()) fehler.push('Änderung am Level bleibt stehen');
    }
    for (let i = 0; i < 12; i++) {
      const antwort = seite.locator('.dialog .antwort:not(:disabled)');
      if (await antwort.count()) {
        if (i < 2) await bild(`${tag}2-gespraech${i}`);
        // Vor der Antwort steht je nach Baustein nur, was sie dich selbst kostet, oder alles
        if (/Demokratie|Zusammenhalt|Finanzen|Wahl (Baden|Sachsen)/.test((await seite.locator('.dialog .antwort .w').allInnerTexts()).join())) vorher++;
        const lage = () => seite.evaluate(() => {
          const d = document.querySelector('.dialog'), rand = d.getBoundingClientRect().bottom + 4;
          return { oben: d.scrollTop, verdeckt: [...d.querySelectorAll('.antwort')].filter((a) => a.getBoundingClientRect().bottom > rand).length, hinweis: d.querySelector('.mehr')?.innerText ?? '' };
        });
        const jetzt = await lage();
        if (jetzt.oben) fehler.push(`${schritt}: Gespräch beginnt nicht oben`);
        if (!jetzt.verdeckt !== !jetzt.hinweis) fehler.push(`${schritt}: ${jetzt.verdeckt} Antworten unter dem Rand, Hinweis „${jetzt.hinweis}“`);
        if (tag === 1 && i === 0) {
          // Sehr flaches Gespräch: Der Hinweis nennt, was fehlt, und ein Klick darauf zeigt es
          const flach = await seite.addStyleTag({ content: '.dialog { min-height: 0 !important; max-height: 18rem !important; }' });
          // Unter Last braucht der Browser länger als sonst, bis er die neue Höhe meldet
          await seite.locator('.dialog .mehr').waitFor({ timeout: 3000 }).catch(() => {});
          const zu = await lage();
          if (!zu.verdeckt || !zu.hinweis) fehler.push('Flaches Gespräch ohne Hinweis auf weitere Antworten');
          else await seite.locator('.dialog .mehr').click();
          await seite.locator('.dialog .mehr').waitFor({ state: 'detached', timeout: 3000 }).catch(() => {});
          const auf = await lage();
          if (auf.verdeckt || auf.hinweis) fehler.push(`Nach dem Klick auf den Hinweis fehlen noch ${auf.verdeckt} Antworten`);
          await flach.evaluate((s) => s.remove());
        }
        const wahl = antwort.nth(i % (await antwort.count()));
        if (tag % 2) await wahl.click();
        else {
          // Mit der Zifferntaste. Gezählt wird, was da steht, auch Gesperrtes
          const satz = await seite.locator('.dialog .satz').innerText();
          await seite.keyboard.press(String(await wahl.evaluate((e) => [...document.querySelectorAll('.dialog .antwort')].indexOf(e) + 1)));
          if ((await seite.locator('.dialog .satz').innerText()) === satz) fehler.push(`${schritt}: Zifferntaste wählt keine Antwort`);
        }
      } else if (await seite.locator('.dialog').count()) {
        if (await seite.locator('.dialog .knopf').count() && await seite.locator('.dialog .art').count()) wahr += await seite.locator('.dialog .wahr').count();
        if (i < 3) await bild(`${tag}3-ergebnis${i}`);
        if ((await seite.locator('.dialog .art').count()) && mit) {
          const frei = await seite.evaluate(() => {
            const d = document.querySelector('.dialog').getBoundingClientRect(), k = document.querySelector('.dialog .knopf').getBoundingClientRect();
            return !document.querySelector('.dunkel:not(.handy *)') && d.top > innerHeight * 0.45 && k.bottom <= d.bottom && k.bottom <= innerHeight;
          });
          if (tag === 3) {
            // Der Tisch ist frei, aber der Blick bleibt am Ort, und die Wirklichkeit wartet bis nach dem Termin
            const kamera = () => seite.evaluate(() => { const k = window.__tisch, ziel = k.flug?.nach; return JSON.stringify(k.neu ? [k.zielt, ziel ?? k.sicht] : [k.ist, ziel ?? null], (_, v) => (typeof v === 'number' ? Math.round(v) : v)); });
            await seite.waitForTimeout(stufe === 'sparsam' ? 300 : 2000);
            const wo = await kamera();
            for (const [x, y] of [[0.2, 0.4], [0.35, 0.35], [0.5, 0.4], [0.45, 0.5]]) await seite.mouse.click(breite * x, hoehe * y);
            await seite.waitForTimeout(300);
            if ((await kamera()) !== wo) fehler.push('Klick auf die Karte reißt den Blick aus dem Termin');
            if (!(await seite.getByRole('button', { name: 'Wirklichkeit' }).isDisabled())) fehler.push('Wirklichkeit lässt sich mitten im Termin einschalten');
          }
          if (!frei) fehler.push(`${schritt}: Nach der Antwort ist der Tisch verstellt oder „Weiter“ nicht zu sehen`);
        }
        // Weiter geht es auch mit der Eingabetaste
        if (tag % 2) await seite.keyboard.press('Enter');
        else await klick('Weiter');
        await ruhe();
      } else break;
    }
    if (tag === 2) {
      await seite.locator('.apps button').nth(0).click();
      await seite.locator('.faden').first().click();
      await bild('24-abend-nachrichten');
      await seite.locator('.n:has(.faden) .wahl button:not(:disabled)').first().click();
      await klick('Zurück');
      await seite.locator('.apps button').nth(4).click();
      await seite.locator('.post .wahl button').first().click();
      await bild('25-abend-posten');
      await klick('Zurück');
    } else await seite.getByRole('switch').click();
    await seite.waitForTimeout(stufe === 'sparsam' ? 100 : 2600);
    // „Schlafen gehen“ bleibt ohne Scrollen sichtbar, auch nach einem langen Tag und ganz nach unten gescrollt
    for (const unten of [false, true]) {
      const da = await seite.evaluate((u) => {
        const p = document.querySelector('.abend');
        p.scrollTop = u ? p.scrollHeight : 0;
        const r = p.getBoundingClientRect(), k = p.querySelector('.oben .knopf').getBoundingClientRect();
        return k.top >= r.top && k.bottom <= r.bottom;
      }, unten);
      if (!da) fehler.push(`${schritt}: „Schlafen gehen“ ist nicht zu sehen`);
    }
    await seite.evaluate(() => (document.querySelector('.abend').scrollTop = 0));
    await bild(`${tag}5-abend`);
    if (mit && (await uhrzeit()) < 1140) fehler.push(`${schritt}: Am Abend ist es erst ${await uhrzeit()} Minuten nach Mitternacht`);
    const heute = mit ? await seite.locator('header .uhr span').innerText() : '';
    await klick('Schlafen gehen');
    await ruhe();
    if (mit && (await seite.locator('header .uhr span').innerText()) === heute) fehler.push(`${schritt}: Nach der Nacht steht noch das alte Datum da`);
    if (tag === 2) {
      // Neu laden und weiterspielen muss denselben Stand ergeben.
      const vor = await werte();
      await seite.waitForTimeout(300);
      await seite.reload();
      await seite.getByRole('button', { name: /^Weiterspielen/ }).click({ timeout: 40000 });
      if ((await werte()) !== vor) fehler.push('Nach dem Laden stehen andere Werte da');
      for (const n of ['springen', 'kalender', 'umfragen', 'notizen', 'klima']) {
        await seite.locator('.apps button').nth(['nachrichten', 'springen', 'kalender', 'schlagzeilen', 'kurzvideos', 'umfragen', 'notizen', 'klima'].indexOf(n)).click({ force: true });
        await seite.locator('.kopf h2').waitFor();
        await bild(`26-app-${n}`);
        await klick('Zurück');
      }
    }
    if (tag === 3) {
      // Grafik und Rolle mitten im Spiel wechseln, der Plan bleibt liegen
      const k = seite.getByRole('button', { name: /^(An den Tisch|Auf geht’s|Weiter)$/ });
      if (await k.count()) await k.click();
      await seite.locator('.zettel .z:not(.zu)').first().click();
      for (const s of stufe === 'sparsam' ? ['mittel', 'sparsam'] : ['mittel', stufe]) {
        await imMenue('Einstellungen');
        await seite.getByLabel('Grafik').selectOption(s);
        await seite.locator('.laedt').waitFor();
        await seite.locator('.laedt').waitFor({ state: 'detached', timeout: 20000 });
        await menueZu();
      }
      if ((await seite.locator('canvas').count()) !== 1 || (await seite.locator('.plan .voll').count()) !== 1) fehler.push('Grafikwechsel verliert Tisch oder Plan');
      const vorher = (await seite.locator('.zettel .z > b').allInnerTexts()).join();
      await seite.locator('.rolle > button').click();
      await seite.locator('.rolle .wahl button', { hasText: 'Gewerkschaft' }).click();
      if ((await seite.locator('.zettel .z > b').allInnerTexts()).join() === vorher) fehler.push('Andere Rolle, gleiche Fragen');
      // Was die neue Rolle nicht kann, fällt aus dem Plan
      if (await seite.locator('.plan .voll').count()) await seite.locator('.plan .voll').first().click();
    }
    if (tag === 4) {
      for (const n of [/^(Und jetzt der Krimi|Fernseher aus)$/, /^(An den Tisch|Auf geht’s|Weiter)$/]) {
        const k = seite.getByRole('button', { name: n });
        if (!(await k.count())) continue;
        if (n.source.includes('Krimi')) {
          sendungen++;
          await bild('45-sendung');
        }
        await k.click();
      }
      // Speichern und wieder laden, mit Handyarbeit und Beitrag im Spielstand
      const vor = await werte();
      await imMenue('Spiel speichern');
      await menue.locator('[data-stand="1"]').click();
      await menue.locator('[data-stand="1"]', { hasText: 'gespeichert am' }).waitFor();
      await bild('46-speichern');
      await menueZu();
      await imMenue('Spiel laden');
      await menue.locator('[data-stand="1"]').click();
      await menue.waitFor({ state: 'detached' });
      if ((await werte()) !== vor) fehler.push('Platz 1 lädt andere Werte');
      for (const n of [/^(Und jetzt der Krimi|Fernseher aus)$/, /^(An den Tisch|Auf geht’s|Weiter)$/]) {
        const k = seite.getByRole('button', { name: n });
        if (await k.count()) await k.click();
      }
      await imMenue('Einstellungen');
      await bild('46-einstellungen');
      await menueZu();
      await seite.locator('.level button').first().click();
      await bild('47-akte');
      await klick('Akte schließen');
      await klick('Wirklichkeit');
      await bild('48-wirklichkeit');
      await klick('Dein Versuch');
    }
  }
  if (sendungen !== 3) fehler.push(`${sendungen} statt 3 Sonntagssendungen`);
  if (mit ? vorher : !vorher) fehler.push(mit ? 'Folgen fürs Land stehen schon vor der Antwort da' : 'Baustein „danach“ ist aus, aber die Folgen fehlen vor der Antwort');
  if (!wahr) fehler.push('Nirgends steht, was wirklich geschah');
  schritt = 'Wahlabend';
  await seite.locator('.ende h1').waitFor();
  await bild('90-ende');
  if (!(await seite.locator('.ende .amt').innerText()).includes('Spitze der Landesregierung')) fehler.push('Am Wahlabend fehlt das Amt');
  await klick('Was hast du bewirkt?');
  await bild('91-gruende');
  if (!(await seite.locator('.ende .grund').count())) fehler.push('Keine Gründe am Wahlabend');
  await parteiGeheim('Wahlabend');
  // Zettel: ohne Konto abschicken, mit Bild vom ganzen Bildschirm. Ohne eingebauten Dienst bleibt die Datei
  await klick('Sag uns, was nervt');
  const foto = seite.locator('.foto img');
  await foto.waitFor();
  // Das Bild zeigt mehr als den Tisch: Wo auf dem Schirm das helle Blatt liegt, ist es auch im Bild hell
  const hell = await foto.evaluate(async (e) => {
    await e.decode();
    const c = document.createElement('canvas'); c.width = e.naturalWidth; c.height = e.naturalHeight;
    const s = c.getContext('2d'); s.drawImage(e, 0, 0);
    const r = document.querySelector('.ende').getBoundingClientRect(), m = e.naturalWidth / innerWidth;
    return [...s.getImageData((r.left + 12) * m, (r.top + 12) * m, 1, 1).data].slice(0, 3);
  });
  if (Math.min(...hell) < 200) fehler.push(`Auf dem Bildschirmfoto fehlt die Oberfläche: ${hell}`);
  await bild('94-zettel');
  const ab = seite.getByRole('button', { name: 'Abschicken' });
  if (await ab.count()) {
    const post = []; let antwort = 503;
    await seite.route(DIENST, (r) => {
      if (r.request().method() === 'POST') post.push(r.request().postDataJSON());
      return r.fulfill({ status: antwort, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type' }, contentType: 'application/json', body: JSON.stringify({ ok: antwort === 200 }) });
    });
    await klick('Das ist gut');
    await seite.locator('form textarea').fill('Probe & Lob: „Äpfel“\nzweite Zeile');
    await ab.click();
    await seite.locator('.panne').waitFor();
    if (!(await seite.locator('form textarea').inputValue()).includes('zweite Zeile')) fehler.push('Kommt der Zettel nicht an, ist der Text weg');
    await bild('95-zettel-panne');
    antwort = 200;
    await ab.click();
    await seite.locator('form textarea').waitFor({ state: 'detached' });
    const [, z] = post;
    if (post.length !== 2 || z.typ !== 'lob' || z.titel !== 'Probe & Lob: „Äpfel“' || !z.text.includes('zweite Zeile') || !z.zustand.includes('Rolle ')) fehler.push(`Zettel stimmt nicht: ${JSON.stringify(post).slice(0, 300)}`);
    if (!z.bild?.startsWith('data:image/jpeg;base64,') || z.bild.length < 20_000) fehler.push('Am Zettel hängt kein Bild');
    if (/partei|aktionen|Amt/i.test(z.zustand)) fehler.push('Der öffentliche Zettel verrät Partei, Amt oder Spielstand');
    await klick('Sag uns, was nervt');
    await seite.getByLabel(/Bildschirmfoto/).uncheck();
    if (!(await ab.isDisabled())) fehler.push('Ein ganz leerer Zettel lässt sich abschicken');
    await klick('Abbrechen');
    await klick('Sag uns, was nervt');
    // Aufmachen und lostippen, ohne vorher ins Feld zu klicken
    await seite.keyboard.type('Ohne Bild');
    await seite.getByLabel(/Bildschirmfoto/).uncheck();
    await ab.click();
    await seite.locator('form textarea').waitFor({ state: 'detached' });
    if (post[2]?.typ !== 'kritik' || post[2].text !== 'Ohne Bild' || 'bild' in post[2]) fehler.push(`Zettel ohne Bild stimmt nicht: ${JSON.stringify(post[2])?.slice(0, 200)}`);
    // Die Fehlschläge mit 503 meldet der Browser selbst in der Konsole, sie sind gewollt
    for (let i = fehler.length; i--;) if (/status of 503/.test(fehler[i])) fehler.splice(i, 1);
  } else await klick('Abbrechen');
  // Als Datei: nennt die Flächen auf dem Bildschirm, aber nicht, welcher Partei man sich nah fühlt
  await klick('Sag uns, was nervt');
  await foto.waitFor();
  await seite.locator('form textarea').fill('Probe');
  const [zettel] = await Promise.all([seite.waitForEvent('download'), seite.getByRole('button', { name: /^(Als Datei|Zettel) speichern$/ }).click()]);
  const inhalt = readFileSync(await zettel.path(), 'utf8');
  if (!/ende[^<]*: -?\d+,-?\d+ bis/.test(inhalt)) fehler.push('Testzettel ohne Aufbau des Bildschirms');
  if (/Kompromisspartei|partei/i.test(inhalt.replace(/base64,[^"]*/, ''))) fehler.push('Testzettel verrät die Partei');
  // Nimmt der Browser die Grafik weg, hilft ein Knopf
  await seite.evaluate(() => document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
  await seite.getByRole('button', { name: 'Noch einmal versuchen' }).click();
  await seite.locator('.ende h1').waitFor({ timeout: 40000 });
  if ((await seite.locator('canvas').count()) !== 1) fehler.push('Nach dem Verlust der Grafik steht nicht genau ein Tisch da');
  // Ein beendetes Spiel wird nicht mehr zum Weiterspielen angeboten
  await seite.reload();
  await seite.getByRole('button', { name: 'Neues Spiel' }).waitFor({ timeout: 40000 });
  await bild('92-start-danach');
  if (await seite.getByRole('button', { name: /^Weiterspielen/ }).count()) fehler.push('Weiterspielen wird nach dem Ende noch angeboten');
  await klick('Letztes Ergebnis ansehen');
  await seite.locator('.ende h1').waitFor();
  // Was am Handy gelesen ist, gehört zum Spielstand: Im neuen Spiel ist alles neu, in Platz 5 bleibt es gelesen
  schritt = 'Neues Spiel';
  await seite.reload();
  await seite.getByRole('button', { name: 'Neues Spiel' }).click({ timeout: 40000 });
  await seite.getByRole('button', { name: /^Mensch ohne Amt/ }).click();
  await klick('Kompromisspartei');
  await klick('Los geht’s');
  await ruhe();
  const neu = await seite.locator('.neue .n').first().innerText().catch(() => '');
  if (!neu) fehler.push('Im neuen Spiel fehlt die erste Nachricht');
  const heute = seite.getByRole('button', { name: /^(An den Tisch|Auf geht’s|Weiter)$/ });
  if (await heute.count()) await heute.click();
  await imMenue('Spiel laden');
  await menue.locator('[data-stand="5"]').click();
  await seite.waitForTimeout(200);
  const an5 = seite.getByRole('button', { name: /^(An den Tisch|Auf geht’s|Weiter)$/ });
  if (await an5.count()) await an5.click();
  await seite.locator('.apps button').nth(0).click();
  // Nicht auf eine bestimmte Nachricht warten: Je langsamer der Lauf, desto mehr war schon gelesen
  await seite.locator('.schirm .kopf h2').waitFor();
  if (await seite.locator('.inhalt > #m-n01').count()) fehler.push('Ein neues Spiel macht Gelesenes in anderen Spielständen wieder ungelesen');
  if (mit) {
    // Wer zum ersten Mal spielt, sieht am ersten Tag nur das Nötige, danach kommt mehr dazu
    schritt = 'Einstieg';
    await seite.reload();
    await seite.getByRole('button', { name: 'Neues Spiel' }).click({ timeout: 40000 });
    await seite.getByRole('button', { name: /^Mensch ohne Amt/ }).click();
    await klick('Kompromisspartei');
    await seite.getByLabel('Ich kenne das Spiel schon').uncheck();
    await klick('Los geht’s');
    await ruhe();
    await seite.locator('.neu', { hasText: 'Links liegen Fragen' }).waitFor();
    await klick('Auf geht’s');
    const da = async () => (await Promise.all(['.gebiete', '.filter', '.schalter', '.thermo', '.apps button'].map((s) => seite.locator(s).count()))).join();
    const rolleZu = () => seite.locator('.rolle > button').isDisabled();
    if ((await da()) !== '0,0,0,0,1' || !(await rolleZu())) fehler.push(`Erster Tag zeigt zu viel: ${await da()}`);
    await bild('96-erster-tag');
    // Einstieg aus, Filter an, Einstieg wieder an: Der Filter darf nicht ohne Schalter stehen bleiben
    const schalteEinstieg = async () => {
      await imMenue('Einstellungen');
      await seite.getByLabel('Beim ersten Spiel kommt nach und nach mehr dazu').click();
      await menueZu();
    };
    await schalteEinstieg();
    await klick('Wer regiert');
    await schalteEinstieg();
    if (!(await seite.locator('.nadel').count()) || (await da()) !== '0,0,0,0,1') fehler.push('Filter bleibt stehen, obwohl der Einstieg ihn ausblendet');
    // Nach dem Neuladen am ersten Tag weiter nur Nachrichten. Gelesenes sichert den Stand
    await seite.locator('.apps button').first().click();
    await seite.waitForTimeout(300);
    await klick('Zurück');
    await seite.waitForTimeout(200);
    await seite.reload();
    await seite.getByRole('button', { name: /^Weiterspielen/ }).click({ timeout: 40000 });
    await klick('Auf geht’s');
    if ((await seite.locator('.neue').innerText()).includes('Schlagzeilen')) fehler.push('Nach dem Neuladen zeigt der erste Tag Schlagzeilen');
    for (const [soll, zu] of [['1,1,0,1,8', true], ['1,1,1,1,8', false]]) {
      await klick('Heute nichts tun');
      await ruhe();
      await klick('Schlafen gehen');
      await ruhe();
      for (const n of [/^(Und jetzt der Krimi|Fernseher aus)$/, /^(An den Tisch|Auf geht’s|Weiter)$/]) {
        const k = seite.getByRole('button', { name: n });
        if (!(await k.count())) continue;
        if (n.source.includes('Tisch') && !(await seite.locator('.blatt .neu').count())) fehler.push('Morgenblatt sagt nicht, was neu ist');
        await k.click();
      }
      if ((await da()) !== soll || (await rolleZu()) !== zu) fehler.push(`Einstieg: ${await da()} statt ${soll}`);
    }
  }
  // Geht die Grafik schon beim Laden verloren, darf der alte Bau dem neuen nicht dazwischenkommen
  schritt = 'Verlust beim Laden';
  let frei, mal = 0;
  const warte = new Promise((r) => (frei = r));
  await seite.route(mit ? '**/karte2/netze.json' : '**/karte/hoehe.bin', async (r) => {
    if (!mal++) await warte;
    await r.continue();
  });
  await seite.reload();
  await seite.locator('canvas').waitFor();
  await seite.evaluate(() => document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
  const nochmal = seite.getByRole('button', { name: 'Noch einmal versuchen' });
  await nochmal.click();
  // Erst steht der neue Tisch, dann kommt der alte Bau zu spät an
  await seite.getByRole('button', { name: 'Neues Spiel' }).waitFor({ timeout: 40000 });
  frei();
  await seite.waitForTimeout(1500);
  if ((await seite.locator('canvas').count()) !== 1 || (await nochmal.count()) || mal !== 2 || !(await seite.evaluate(() => window.__tisch.leinwand.isConnected))) fehler.push(`Nach Verlust beim Laden: ${await seite.locator('canvas').count()} Tische, ${mal} Ladeversuche`);
  if (mit && breite >= 1600) {
    // „Hoch“ ist die Vorgabe. „Mittel“ aus einer alten Fassung war keine Wahl, eine eigene Wahl bleibt
    schritt = 'Vorgabe der Grafik';
    for (const [alt, soll] of [[{ stufe: 'mittel' }, 'hoch'], [{ stufe: 'mittel', gewaehlt: true }, 'mittel']]) {
      await seite.evaluate((a) => localStorage.setItem('game-d2130-einstellungen', JSON.stringify({ ansicht: 'alles', ...a })), alt);
      await seite.reload();
      await seite.getByRole('button', { name: 'Einstellungen' }).click({ timeout: 40000 });
      const da = await seite.getByLabel('Grafik').inputValue();
      if (da !== soll) fehler.push(`Gemerkt war ${JSON.stringify(alt)}, eingestellt ist ${da}`);
    }
  }
} catch (e) {
  fehler.push(`${schritt}: ${e.message.split('\n').slice(0, 4).join(' | ')}`);
} finally {
  await browser.close();
  await new Promise((r) => server.httpServer.close(r));
}
if (fehler.length) {
  console.error('ROT\n' + [...new Set(fehler)].slice(0, 25).join('\n'));
  process.exit(1);
}
console.log('GRÜN: neun Spieltage mit Amt im Browser durchgespielt');
process.exit(0);
