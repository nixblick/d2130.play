import type { Hintergespraech, HinterKreis, HinterWirkung } from '../regeln/jahr-typen';

/**
 * Wer sich meldet, während die Wochen vergehen (docs/hinter-den-kulissen.md). Alle Gespräche und Wirkungen sind erfunden (SPIELANNAHME).
 * Die Haltung einer Partei folgt dem, was sie laut partner.yaml 2011 wollte. Keine echte Person, keine echte Zahl.
 * Jede Antwort bringt etwas und kostet etwas. Es gibt keine, die nur gut ist.
 */
type Roh = Omit<Hintergespraech, 'antworten' | 'fuer'> & { a: [id: string, t: string, f: string, w: HinterWirkung][] };
const fuer = (kreise: HinterKreis[], l: Roh[]): Hintergespraech[] => l.map(({ a, ...g }) => ({ ...g, fuer: kreise, antworten: a.map(([id, t, f, w]) => ({ id, t, f, w })) }));

const REGIERUNG = fuer(['regierung'], [
  // ---------- Wenn es kracht ----------
  { id: 'k1', partei: 'gelb', wie: 'Anruf', wo: '23:40 Uhr', wer: 'Der Fraktionsreferent, {gelb}', wenn: { lage: ['krach'], regiert: 'gelb' }, satz: '„Bei uns sagen sie offen, dass man auch gehen könnte. Gib mir etwas, womit ich sie beruhigen kann.“', a: [
    ['zuhoeren', 'Eine Stunde zuhören', 'Er redet sich leer. Du gehst um eins ins Bett.', { netz: { gelb: 1 }, partner: { gelb: 8 }, akku: -8 }],
    ['klartext', 'Sagen, dass er sich nicht so anstellen soll', '{schwarz} lacht, als du es erzählst. {gelb} nicht.', { partner: { schwarz: 4, gelb: -6 } }],
    ['andere', 'Nebenbei fragen, ob {rot} schon angerufen hat', 'Stille in der Leitung. Jetzt weiß er, dass du rechnest.', { netz: { rot: 1, gelb: -1 }, partner: { gelb: -4 } }] ] },
  { id: 'k2', partei: 'gruen', wie: 'Kaffee', wo: 'Ein Café, in das sonst niemand geht', wer: 'Eine Abgeordnete, {gruen}', wenn: { lage: ['krach'], draussen: 'gruen' }, satz: '„Man hört, bei euch fliegen Tassen. Nur mal angenommen, ihr sucht bald jemanden: Wir könnten rechnen.“', a: [
    ['rechnen', 'Einen Bierdeckel holen und rechnen', 'Zusammen fehlen euch ein paar Sitze. Der Deckel wandert in deine Tasche.', { netz: { gruen: 2 }, partner: { gelb: -4, schwarz_sued: -3 } }],
    ['treu', 'Sagen, dass du deine Partner nicht hintergehst', 'Sie nickt und zahlt. Am Abend weiß {gelb}, dass du anständig warst.', { partner: { gelb: 6 }, netz: { gruen: -1 } }],
    ['spaeter', 'Die Nummer einstecken und nichts versprechen', 'Eine Nummer mehr im Handy.', { netz: { gruen: 1 }, akku: -4 }] ] },
  { id: 'k3', partei: 'rot', wie: 'Flur', wo: 'Zwischen zwei Sitzungen', wer: 'Ein alter Hase, {rot}', wenn: { lage: ['krach'], draussen: 'rot' }, satz: '„Wir beide hätten zusammen eine klare Mehrheit. Ich sag ja nur. Aber umsonst gibt es uns nicht.“', a: [
    ['preis', 'Nach dem Preis fragen', '„Mindestlohn. Und nicht nur auf dem Papier.“ Du schreibst nichts auf, merkst es dir aber.', { netz: { rot: 2 }, partner: { gelb: -5 } }],
    ['ruhe', 'Um Ruhe bitten, bis der Krach vorbei ist', 'Er gibt dir zwei Wochen. Bei {rot} halten das manche für Schwäche.', { partner: { gelb: 4, rot: -4 } }],
    ['witz', 'Lachen und den Aufzug nehmen', 'Der Aufzug braucht ewig. Ihr redet über Fußball.', { netz: { rot: 1 }, akku: -4 }] ] },
  // ---------- Wenn die Koalition zerbrochen ist ----------
  { id: 'm1', partei: 'gruen', wie: 'Anruf', wo: 'Sonntag, 8 Uhr', wer: 'Eine Unterhändlerin, {gruen}', wenn: { lage: ['minderheit'], draussen: 'gruen' }, satz: '„Ihr und wir, das gab es im Bund noch nie. Es reicht nicht ganz, aber jemand muss ja anfangen. Redet ihr mit uns?“', a: [
    ['ja', 'Zusagen: Dienstag, ohne Kameras', 'Der Raum hat kein Fenster und keine Kekse. Trotzdem bleiben alle vier Stunden.', { netz: { gruen: 2 }, partner: { schwarz_sued: -8 } }],
    ['sued', 'Erst den Süden fragen', 'Der Süden ist überrascht, dass jemand fragt. {gruen} wartet nicht gern.', { partner: { schwarz_sued: 6, gruen: -4 }, netz: { gruen: 1 } }],
    ['nein', 'Danken und absagen', 'In deiner Fraktion atmen viele auf.', { partner: { schwarz: 6 }, netz: { gruen: -1 } }] ] },
  { id: 'm2', partei: 'rot', wie: 'Kaffee', wo: 'Hinterzimmer einer Pizzeria', wer: 'Die Unterhändlerin, {rot}', wenn: { lage: ['minderheit'], draussen: 'rot' }, satz: '„Eine Neuwahl will gerade keiner bezahlen. Wir machen mit, wenn unsere Leute etwas davon haben.“', a: [
    ['pizza', 'Noch eine Pizza bestellen und verhandeln', 'Um elf liegt eine Liste zwischen den Tellern. Sie hat Fettflecken und zwei Punkte.', { netz: { rot: 2 }, partner: { schwarz: -5 }, akku: -6 }],
    ['einzeln', 'Nur einzelne Gesetze anbieten', 'Sie faltet die Serviette. „Für den Anfang.“', { netz: { rot: 1 }, partner: { rot: 4 } }],
    ['hart', 'Sagen, dass du auch ohne sie zurechtkommst', 'Mutig. In der Fraktion gibt es Beifall, die Pizza zahlst du allein.', { partner: { schwarz: 5, rot: -6 } }] ] },
  { id: 'm3', partei: 'gelb', wie: 'Nachricht', wo: '2:14 Uhr', wer: 'Jemand, den du magst, {gelb}', wenn: { lage: ['minderheit'], draussen: 'gelb' }, satz: '„Bist du noch wach? Bei uns bereuen es die Ersten. Ruf nicht zurück, schreib nur.“', a: [
    ['schreiben', '„Die Tür ist offen“ zurückschreiben', 'Zwei blaue Haken. Dann lange nichts. Dann ein Daumen.', { netz: { gelb: 2 }, partner: { rot: -4, gruen: -4 } }],
    ['schlafen', 'Morgen antworten', 'Du schläfst gut. Am Morgen klingt alles nur noch halb so ernst.', { netz: { gelb: 1 }, akku: 5, partner: { gelb: -3 } }],
    ['weiterreichen', 'Die Nachricht {rot} zeigen, um den Preis zu drücken', 'Es wirkt. Aber es spricht sich herum, wie du so etwas machst.', { netz: { rot: 1, gelb: -2 }, ton: 4 }] ] },
  { id: 'm4', partei: null, wie: 'Zufall', wo: 'Beim Pförtner', wer: 'Der Pförtner des Bundestags', wenn: { lage: ['minderheit', 'wahlkampf'] }, satz: '„Ich hab schon viele Regierungen durch diese Tür gehen sehen. Raus geht schneller. Rein geht nur, wer vorher gegrüßt hat.“', a: [
    ['gruessen', 'Heute alle grüßen, auch die anderen', 'Elf Hände, drei Umarmungen, ein Kaugummi.', { netz: { rot: 1, gruen: 1 }, akku: -6 }],
    ['schnell', 'Schnell weiter, die Zeit drängt', 'Du bist pünktlich. Das hat heute sonst keiner geschafft.', { partner: { schwarz: 5 }, nah: -2 }] ] },
  { id: 'm5', partei: 'dunkelrot', wie: 'Flur', wo: 'Vor dem Kopierer', wer: 'Ein Abgeordneter, {dunkelrot}', wenn: { lage: ['minderheit'] }, satz: '„Uns fragt nie einer. Dabei haben wir auch Stimmen. Beim Mindestlohn sind wir sofort dabei.“', a: [
    ['reden', 'Fragen, was ihnen noch wichtig ist', 'Er redet zwanzig Minuten. Der Kopierer ist inzwischen warm.', { netz: { dunkelrot: 1 }, partner: { dunkelrot: 10, schwarz_sued: -5 } }],
    ['lassen', 'Freundlich sein, mehr nicht', 'Er hält dir die Tür auf. Beim Süden ist man zufrieden.', { partner: { schwarz_sued: 4, dunkelrot: -3 } }] ] },
  // ---------- Neuwahl angesetzt ----------
  { id: 'w1', partei: 'gruen', wie: 'Anruf', wo: 'Aus dem Zug, mit Tunneln', wer: 'Eine Unterhändlerin, {gruen}', wenn: { lage: ['wahlkampf'], draussen: 'gruen' }, satz: '„Noch ist der Bundestag nicht aufgelöst. Wenn wir uns einigen, muss niemand Plakate kleben. Überlegt es euch schnell.“', a: [
    ['schnell', 'Sofort in den Zug steigen', 'Ihr trefft euch auf Gleis 7. Es zieht, aber es geht voran.', { netz: { gruen: 2 }, akku: -10 }],
    ['wahl', 'Sagen, dass jetzt die Leute entscheiden sollen', 'Dafür bekommst du Applaus im Speisewagen.', { beliebt: 5, level: { demokratie: 2 }, netz: { gruen: -1 } }] ] },
  { id: 'w2', partei: 'rot', wie: 'Kaffee', wo: 'Kantine, Tisch neben der Tablettrückgabe', wer: 'Ein Kassenwart, {rot}', wenn: { lage: ['wahlkampf'], draussen: 'rot' }, satz: '„Unter uns: Unsere Wahlkampfkasse reicht für zwölf Plakate. Eine Einigung wäre günstiger.“', a: [
    ['einig', 'Einen Vorschlag auf die Serviette schreiben', 'Er steckt sie ein, als wäre sie Geld.', { netz: { rot: 2 }, partner: { schwarz_sued: -4 } }],
    ['spenden', 'Ihm den Nachtisch spendieren und ablehnen', 'Vanillepudding. Er sagt, das vergisst er nicht.', { netz: { rot: 1 }, beliebt: 2, akku: -3 }] ] },
  // ---------- Neue Koalition ----------
  { id: 'n1', partei: 'gruen', wie: 'Flur', wo: 'Umzugskartons im Ministerium', wer: 'Die neue Kollegin, {gruen}', wenn: { lage: ['neu'], regiert: 'gruen' }, satz: '„Bei euch stehen vierzig Dienstwagen im Hof. Wir haben neun Fahrräder mitgebracht. Wo parken wir?“', a: [
    ['wagen', 'Zehn Wagen abgeben', 'Die Fahrer sind sauer, bis sie merken, dass sie jetzt pünktlich Feierabend haben.', { partner: { gruen: 7, schwarz_sued: -6 }, level: { klima: 2 } }],
    ['beides', 'Einen Fahrradständer neben den Hof stellen', 'Er steht im Weg. Beide Seiten beschweren sich, also ist es gerecht.', { partner: { gruen: 3, schwarz: -2 } }],
    ['erst', 'Sagen, dass es Wichtigeres gibt', 'Stimmt. Trotzdem erzählt sie es weiter.', { partner: { gruen: -5, schwarz: 4 } }] ] },
  { id: 'n2', partei: 'rot', wie: 'Kaffee', wo: 'Erste gemeinsame Kabinettsrunde', wer: 'Der neue Kollege, {rot}', wenn: { lage: ['neu'], regiert: 'rot' }, satz: '„Wir haben jetzt eine Riesenmehrheit. Da schläft man leicht ein. Wer sagt uns eigentlich, wenn wir Unsinn machen?“', a: [
    ['opposition', 'Der Opposition mehr Redezeit geben', 'Sie nutzt sie sofort, gegen dich. Aber der Saal ist wieder voll.', { level: { demokratie: 3 }, partner: { schwarz: -4, gruen: 5 } }],
    ['schnell', 'Die Mehrheit nutzen, solange sie frisch ist', 'Drei Gesetze an einem Nachmittag. Eines davon hat jemand gelesen.', { level: { wohlstand: 3, demokratie: -3 }, partner: { rot: 4 } }] ] },
  { id: 'n3', partei: 'gelb', wie: 'Zufall', wo: 'Im Treppenhaus', wer: 'Der frühere Partner, {gelb}', wenn: { lage: ['neu'], draussen: 'gelb' }, satz: '„Ich räum gerade mein Büro. Der Drucker klemmt, das sag ich dir noch. Und: War es das wert?“', a: [
    ['danke', 'Beim Tragen helfen', 'Drei Kartons, vier Stockwerke. Am Ende lacht ihr wieder.', { netz: { gelb: 2 }, akku: -7 }],
    ['ja', 'Ja sagen und weitergehen', 'Oben klemmt der Drucker.', { partner: { gruen: 3, rot: 3, gelb: -8 } }] ] },
  // ---------- Was du gestrichen hast ----------
  { id: 'g1', partei: 'gelb', wie: 'Anruf', wo: 'Mitten im Essen', wer: 'Der Fachmann für Tourismus, {gelb}', wenn: { gestrichen: 'sub-hotels' }, satz: '„Der Hotelrabatt war unser Kind! Weißt du, wie viele Wirte heute bei mir angerufen haben? Alle!“', a: [
    ['treffen', 'Dich mit den Wirten an einen Tisch setzen', 'Es gibt fünf Gänge und elf Beschwerden.', { gruppen: { reise: 6 }, partner: { gelb: 4 }, akku: -8 }],
    ['bleiben', 'Dabei bleiben: Geschenke gibt es zu Weihnachten', 'Der Satz steht am nächsten Tag in der Zeitung.', { beliebt: 5, partner: { gelb: -6 } }] ] },
  { id: 'g2', partei: 'gruen', wie: 'Nachricht', wo: 'Mit drei Ausrufezeichen', wer: 'Der Verkehrsexperte, {gruen}', wenn: { gestrichen: 'sub-dienstwagen', draussen: 'gruen' }, satz: '„Der Dienstwagenrabatt?! Darauf warten wir seit Jahren!!! Dürfen wir euch dafür loben?“', a: [
    ['loben', 'Bitte, gern öffentlich', 'Sie loben dich so laut, dass der Süden es hört.', { netz: { gruen: 1 }, partner: { gruen: 6, schwarz_sued: -6 } }],
    ['leise', 'Lieber leise, sonst gibt es Ärger im Haus', 'Er schickt einen Blumenstrauß ohne Absender.', { netz: { gruen: 1 }, partner: { gruen: -2, schwarz_sued: 2 } }] ] },
  { id: 'g3', partei: 'rot', wie: 'Anruf', wo: 'Schichtwechsel, 5:50 Uhr', wer: 'Eine Abgeordnete vor einem Werkstor, {rot}', wenn: { gestrichen: 'sub-nachtschicht' }, satz: '„Hier stehen Leute, die arbeiten, wenn ihr schlaft. Denen nehmt ihr gerade den Zuschlag. Willst du selbst mit ihnen reden?“', a: [
    ['hin', 'Hinfahren, mit Kaffee', 'Der Kaffee reicht nicht für alle. Dein Mut schon.', { gruppen: { schicht: 8 }, akku: -10, netz: { rot: 1 } }],
    ['erklaeren', 'Am Telefon die Rechnung erklären', 'Sie stellt dich auf laut. Hinten ruft jemand eine andere Rechnung.', { gruppen: { schicht: -3, steuerzahler: 4 } }] ] },
  // ---------- Das Jahr über, der Reihe nach ----------
  { id: 'r1', bis: '2011-02-27', partei: 'rot', wie: 'Kaffee', wo: 'Kantine, 7 Uhr', wer: 'Eine Kollegin, {rot}', satz: '„Beim Streit um die Regelsätze stehen wir beide im Regen. Einer von uns muss sich zuerst bewegen.“', a: [
    ['du', 'Dich zuerst bewegen', 'Sie bewegt sich auch, nur etwas langsamer.', { netz: { rot: 1 }, level: { zusammenhalt: 2 }, partner: { gelb: -4 } }],
    ['sie', 'Warten, bis sie sich bewegt', 'Ihr wartet beide sehr geduldig.', { partner: { gelb: 4, rot: -3 } }] ] },
  { id: 'r2', bis: '2011-03-10', partei: 'gruen', wie: 'Zufall', wo: 'Im Nachtzug, dasselbe Abteil', wer: 'Ein Abgeordneter, {gruen}', satz: '„Oberes oder unteres Bett? Und wenn wir schon wach liegen: Warum fördert ihr eigentlich, was ihr verbieten wollt?“', a: [
    ['reden', 'Bis Fulda streiten', 'Ihr findet eine Subvention, die ihr beide seltsam findet. Müde seid ihr auch.', { netz: { gruen: 1 }, akku: -7 }],
    ['schlafen', 'Das obere Bett nehmen und schlafen', 'Du träumst von einem sehr langen Gesetz.', { akku: 6, partner: { gruen: -3 } }] ] },
  { id: 'r3', bis: '2011-02-27', partei: 'gelb', wie: 'Flur', wo: 'Auf dem Weg zur Sitzung', wer: 'Die Kollegin, {gelb}', wenn: { regiert: 'gelb' }, satz: '„In den Umfragen stehen wir unter fünf. Lass uns doch einmal etwas ankündigen, das allen gefällt.“', a: [
    ['helfen', 'Ihr eine Bühne überlassen', 'Sie strahlt in sechs Kameras. {schwarz} fragt, wer das erlaubt hat.', { partner: { gelb: 7, schwarz: -5 } }],
    ['ehrlich', 'Sagen, dass es so etwas nicht gibt', 'Sie seufzt. „Ich weiß. Fragen kostet nichts.“', { netz: { gelb: 1 }, partner: { gelb: -2 } }] ] },
  { id: 'r4', von: '2011-03-28', bis: '2011-05-31', partei: 'gruen', wie: 'Anruf', wo: 'Nach dem Wahlabend im Süden', wer: 'Eine Unterhändlerin, {gruen}', wenn: { draussen: 'gruen' }, satz: '„Ihr steigt jetzt doch aus der Atomkraft aus. Wir stimmen zu, wenn ihr es ernst meint. Dürfen wir mitschreiben?“', a: [
    ['mit', 'Einen Stuhl dazustellen', 'Sie bringen eigene Stifte mit. Grüne.', { netz: { gruen: 2 }, level: { demokratie: 1 }, partner: { gelb: -5 } }],
    ['lesen', 'Den Entwurf vorher schicken, mehr nicht', 'Zurück kommt er mit 74 Anmerkungen.', { netz: { gruen: 1 }, akku: -5 }],
    ['nein', 'Das schafft ihr allein', '{gelb} freut sich. {gruen} merkt es sich.', { partner: { gelb: 5, gruen: -6 } }] ] },
  { id: 'r5', von: '2011-04-01', bis: '2011-06-20', partei: 'schwarz_sued', wie: 'Anruf', wo: 'Mit Blasmusik im Hintergrund', wer: 'Der Mann aus dem Süden', satz: '„Schön, dass ihr mit allen redet. Mit uns auch mal wieder? Bei uns fragt jeder nach dem Betreuungsgeld.“', a: [
    ['besuch', 'Hinfahren, trotz Blasmusik', 'Zwei Maß, ein Händedruck, Kopfweh.', { partner: { schwarz_sued: 9 }, akku: -9 }],
    ['spaeter', 'Auf den Herbst vertrösten', 'Die Musik wird lauter.', { partner: { schwarz_sued: -5, gelb: 4 } }] ] },
  { id: 'r6', von: '2011-04-15', bis: '2011-06-30', partei: 'gelb', wie: 'Kaffee', wo: 'Neues Büro, alte Möbel', wer: 'Eine junge Wahlkreischefin, {gelb}', wenn: { regiert: 'gelb' }, satz: '„Ich soll bei uns alles neu machen, mit den alten Möbeln. Hilfst du mir, oder schaust du zu?“', a: [
    ['helfen', 'Ihr einen Erfolg gönnen', 'Sie bekommt die Schlagzeile. Du bekommst einen Verbündeten.', { netz: { gelb: 1 }, partner: { gelb: 6, schwarz_sued: -4 } }],
    ['zuschauen', 'Höflich zuschauen', 'Sie merkt es. {schwarz} auch, dort findet man es klug.', { partner: { schwarz: 4, gelb: -5 } }] ] },
  { id: 'r7', von: '2011-05-15', bis: '2011-08-31', partei: 'rot', wie: 'Zufall', wo: 'Am Badesee, beide in Badehose', wer: 'Ein Abgeordneter, {rot}', satz: '„Bitte keine Fotos. Aber wenn wir schon hier stehen: Beim Mindestlohn seid ihr doch auch schon halb überzeugt, oder?“', a: [
    ['halb', '„Halb“ sagen', 'Ein halbes Ja im Wasser ist mehr als ein Nein im Saal.', { netz: { rot: 1 }, partner: { rot: 5, gelb: -4 } }],
    ['schwimmen', 'Losschwimmen', 'Er schwimmt hinterher. Ihr redet über Rückenschmerzen.', { nah: 3, akku: 4, partner: { rot: -2 } }],
    ['nein', 'Klar Nein sagen', 'Klare Worte. Der Mittelstand hätte geklatscht.', { gruppen: { mittelstand: 5 }, partner: { rot: -5 } }] ] },
  { id: 'r8', von: '2011-06-15', bis: '2011-08-31', partei: null, wie: 'Anruf', wo: 'Sommerloch', wer: 'Eine Reporterin von {blatt}', satz: '„Es ist nichts los. Hast du etwas über die Koalition? Muss nicht nett sein.“', a: [
    ['nichts', '„Es läuft gut“ sagen', 'Sie gähnt hörbar. Gedruckt wird ein Krokodil im Baggersee.', { partner: { gelb: 3, schwarz: 3 }, beliebt: -3 }],
    ['plaudern', 'Ein kleines bisschen plaudern', 'Das kleine bisschen steht auf Seite eins.', { beliebt: 7, partner: { gelb: -6 }, ton: 5 }],
    ['eis', 'Sie auf ein Eis einladen und über Schulen reden', 'Zwei Kugeln, eine gute Geschichte auf Seite vierzehn.', { level: { zusammenhalt: 2 }, akku: -5 }] ] },
  { id: 'r9', von: '2011-07-07', bis: '2011-09-05', partei: 'gruen', wie: 'Zufall', wo: 'Wanderweg, kein Netz', wer: 'Ein Abgeordneter mit Rucksack, {gruen}', satz: '„Wer hätte gedacht, dass ihr so schnell aussteigt. Nun mal ehrlich: Warum regieren wir eigentlich nicht zusammen?“', a: [
    ['traeumen', 'Bis zum Gipfel mitträumen', 'Oben gibt es Buttermilch und eine lange Liste, was nicht passt. Und eine kurze, was doch.', { netz: { gruen: 2 }, akku: -8, partner: { schwarz_sued: -3 } }],
    ['sued', '„Frag mal den Süden“ sagen', 'Er lacht so laut, dass eine Kuh aufsteht.', { netz: { gruen: 1 }, partner: { schwarz_sued: 2, gelb: -3 } }] ] },
  { id: 'r10', von: '2011-07-07', bis: '2011-09-10', partei: 'schwarz', wie: 'Anruf', wo: 'Aus dem Urlaub', wer: 'Ein Abgeordneter aus dem Osten, {schwarz}', satz: '„Meine Leute verstehen das mit dem Euro nicht. Ich ehrlich gesagt auch nicht mehr. Im September stimme ich vielleicht mit Nein.“', a: [
    ['zeit', 'Ihm einen Abend lang alles erklären', 'Beim dritten Schaubild sagt er: „Ach so.“', { partner: { schwarz: 7 }, akku: -9 }],
    ['frei', 'Sagen, dass er frei entscheiden soll', 'So steht es im Grundgesetz. Deine Zählliste wird kürzer.', { level: { demokratie: 2 }, partner: { schwarz: -4 } }] ] },
  { id: 'r11', von: '2011-09-07', bis: '2011-10-15', partei: 'dunkelrot', wie: 'Flur', wo: 'Raucherecke, du rauchst nicht', wer: 'Eine Abgeordnete, {dunkelrot}', satz: '„Ihr rettet Banken, und bei mir im Wahlkreis schließt das Schwimmbad. Erklär mir das mal so, dass ich es weitersagen kann.“', a: [
    ['versuch', 'Es versuchen', 'Sie sagt es weiter. Etwas anders, als du es gemeint hast.', { netz: { dunkelrot: 1 }, partner: { dunkelrot: 6, gelb: -3 } }],
    ['bad', 'Fragen, was das Schwimmbad kostet', 'Weniger als eine Nachtsitzung. Du schreibst es dir auf.', { level: { zusammenhalt: 2 }, partner: { schwarz_sued: -4 } }],
    ['los', 'Husten und gehen', 'Frische Luft. Ein leeres Gefühl.', { akku: 4, partner: { dunkelrot: -5 } }] ] },
  { id: 'r12', von: '2011-09-07', bis: '2011-10-20', partei: 'rot', wie: 'Kaffee', wo: 'Abends, das Licht flackert', wer: 'Der Haushälter, {rot}', wenn: { draussen: 'rot' }, satz: '„Beim Rettungsschirm stimmen wir zu, weil es sein muss. Aber ein Dankeschön wäre mal was.“', a: [
    ['danke', 'Im Saal laut Danke sagen', 'Kurz ist es ganz still. Das gab es lange nicht.', { netz: { rot: 1 }, level: { demokratie: 2 }, partner: { gelb: -4 } }],
    ['leise', 'Ihm hier und jetzt danken', 'Er nickt. „Hätte ich gern vor Zeugen.“', { netz: { rot: 1 }, partner: { rot: -2 } }] ] },
  { id: 'r13', von: '2011-10-01', bis: '2011-11-05', partei: 'schwarz_sued', wie: 'Nachricht', wo: 'In Großbuchstaben', wer: 'Der Mann aus dem Süden', satz: '„WARUM LESE ICH EURE STEUERPLÄNE IN DER ZEITUNG?“', a: [
    ['anrufen', 'Anrufen und dich entschuldigen', 'Nach zehn Minuten schreibt er wieder klein.', { partner: { schwarz_sued: 7, gelb: -3 }, akku: -4 }],
    ['zurueck', '„WEIL SIE DORT GUT AUSSEHEN“ zurückschreiben', '{gelb} druckt es sich aus. Der Süden auch.', { partner: { gelb: 6, schwarz_sued: -7 } }] ] },
  { id: 'r14', von: '2011-10-22', bis: '2011-12-15', partei: 'gelb', wie: 'Kaffee', wo: 'Autobahnraststätte', wer: 'Ein einfaches Mitglied, {gelb}', satz: '„Wir stimmen gerade selbst ab, ob wir den Euro-Kurs noch mittragen. Ich hab den Zettel in der Jacke. Was würdest du ankreuzen?“', a: [
    ['ja', 'Für den Kurs werben', 'Er faltet den Zettel auf. „Gut. Aber nur, weil du bezahlst.“', { partner: { gelb: 6 }, akku: -5 }],
    ['selbst', 'Sagen, dass er das selbst wissen muss', 'Er kreuzt nichts an und isst dein Schnitzel.', { level: { demokratie: 2 }, partner: { gelb: -3 } }] ] },
  { id: 'r15', von: '2011-11-07', bis: '2011-12-20', partei: 'gruen', wie: 'Kaffee', wo: 'Weihnachtsmarkt, kalte Füße', wer: 'Eine Abgeordnete, {gruen}', satz: '„Noch zwei Jahre bis zur Wahl. Wetten, dass wir danach miteinander reden?“', a: [
    ['wette', 'Um einen Glühwein wetten', 'Ihr trinkt ihn vorsichtshalber gleich.', { netz: { gruen: 1 }, akku: -3, partner: { schwarz_sued: -2 } }],
    ['dagegen', 'Dagegen wetten', '{gelb} hört davon und lädt dich auf Bratwurst ein.', { partner: { gelb: 5, gruen: -4 } }] ] },
  { id: 'r16', von: '2011-11-07', bis: '2011-12-28', partei: 'rot', wie: 'Zufall', wo: 'Verspäteter Zug, Bordbistro', wer: 'Eine Beamtin aus einem Landesministerium, {rot}', satz: '„Eure Steuersenkung zahlen am Ende meine Städte. Im Bundesrat sehen wir uns wieder. Senf?“', a: [
    ['teilen', 'Den Senf und die Kosten teilen', 'Auf der Serviette steht jetzt eine Zahl für ihre Städte.', { netz: { rot: 1 }, level: { finanzen: -2, zusammenhalt: 2 } }],
    ['hart', 'Nur den Senf nehmen', 'Der Zug steht noch eine Stunde. Es wird eine lange Stunde.', { level: { finanzen: 2 }, partner: { rot: -5 }, akku: -3 }] ] },
]);

const OPPOSITION = fuer(['opposition'], [
  { id: 'o1', partei: 'gelb', wie: 'Zufall', wo: 'Garderobe', wer: 'Jemand sehr Leises, {gelb}', wenn: { regiert: 'gelb' }, satz: '„Ich darf dir das nicht sagen. Aber im Kabinett haben sie sich gestern angeschrien.“', a: [
    ['zuhoeren', 'Zuhören und den Mund halten', 'Er bringt dir jetzt öfter Mäntel, die nicht dir gehören.', { netz: { gelb: 1 }, akku: -3 }],
    ['weiter', 'Es {blatt} erzählen', 'Seite eins. Die Koalition sucht das Leck.', { partner: { gelb: -6, schwarz: -4 }, ton: 5, beliebt: 4, netz: { gelb: -1 } }] ] },
  { id: 'o2', partei: 'schwarz', wie: 'Kaffee', wo: 'Frühstück, beide zu früh', wer: 'Ein Abgeordneter, {schwarz}', satz: '„Die Hälfte eurer Anträge ist gut. Wir lehnen sie ab, weil ihr draufsteht. Ist das nicht albern?“', a: [
    ['ohne', 'Einen Antrag ohne euren Namen anbieten', 'Er geht durch. Niemand erfährt, dass er von dir ist.', { level: { zusammenhalt: 3 }, beliebt: -4 }],
    ['laut', 'Den Satz im Plenum zitieren', 'Gelächter links, rote Ohren rechts.', { beliebt: 6, ton: 4, partner: { schwarz: -4 } }] ] },
  { id: 'o3', partei: 'gruen', wie: 'Anruf', wo: 'Auf dem Fahrrad, mit Gegenwind', wer: 'Die Kollegin, {gruen}', satz: '„Stell dir vor, die zerlegen sich. Sind wir dann bereit? Ich meine: Hat jemand von uns einen Plan?“', a: [
    ['plan', 'Heute Abend einen Plan schreiben', 'Er hat vier Seiten. Drei davon sind Streit.', { netz: { gruen: 1, rot: 1 }, akku: -9 }],
    ['meer', 'Erst einmal die Regierung ärgern', 'Macht mehr Spaß. Einen Plan habt ihr immer noch nicht.', { beliebt: 4, partner: { gruen: -3 } }] ] },
  { id: 'o4', partei: 'rot', wie: 'Kaffee', wo: 'Betriebskantine', wer: 'Ein Betriebsrat, {rot}', satz: '„Ihr redet in Berlin immer davon, was nicht geht. Sagt doch mal, was ihr machen würdet.“', a: [
    ['ein', 'Einen einzigen Satz versprechen', 'Er schreibt ihn an die Tafel, unter das Tagesgericht.', { netz: { rot: 1 }, gruppen: { schicht: 5, mittelstand: -4 } }],
    ['ehrlich', 'Zugeben, dass ihr euch nicht einig seid', 'Er schiebt dir seinen Pudding rüber. „Immerhin.“', { level: { demokratie: 2 }, partner: { rot: -3 } }] ] },
  { id: 'o5', partei: 'dunkelrot', wie: 'Flur', wo: 'Letzte Reihe im Saal', wer: 'Ein Abgeordneter, {dunkelrot}', satz: '„Ohne uns habt ihr nie eine Mehrheit. Mit uns habt ihr Ärger. Such es dir aus.“', a: [
    ['reden', 'Dich neben ihn setzen', 'Ein Foto davon macht die Runde. Er grinst darauf.', { netz: { dunkelrot: 2 }, partner: { dunkelrot: 8 }, beliebt: -4 }],
    ['stehen', 'Stehen bleiben', 'Auch davon gibt es ein Foto.', { beliebt: 3, partner: { dunkelrot: -5 } }] ] },
  { id: 'o6', partei: 'rot', wie: 'Anruf', wo: 'Mitternacht', wer: 'Eine Unterhändlerin, {rot}', wenn: { lage: ['minderheit', 'krach', 'wahlkampf'] }, satz: '„{schwarz} hat angerufen. Sie brauchen jemanden. Gehen wir da rein, oder lassen wir sie zappeln?“', a: [
    ['rein', 'Reingehen, aber teuer', 'Sie notiert „teuer“ und unterstreicht es zweimal.', { netz: { rot: 2 }, partner: { dunkelrot: -6 } }],
    ['zappeln', 'Zappeln lassen', 'Die Umfragen mögen es. Das Land wartet.', { bund: { rot: 6 }, level: { wohlstand: -2 } }] ] },
  { id: 'o7', partei: 'gruen', wie: 'Anruf', wo: 'Aus dem Gemüsegarten', wer: 'Eine Unterhändlerin, {gruen}', wenn: { lage: ['minderheit', 'krach', 'wahlkampf'] }, satz: '„Mit {schwarz}? Meine Großmutter würde sich im Grab umdrehen. Andererseits: Wir könnten vieles gleich umsetzen.“', a: [
    ['ja', 'Ihr Mut machen', 'Sie erntet erst die Radieschen. Dann ruft sie an.', { netz: { gruen: 2 }, partner: { rot: -5, dunkelrot: -5 } }],
    ['nein', 'An die Großmutter erinnern', 'Die Basis dankt es dir.', { bund: { gruen: 5 }, netz: { gruen: -1 } }] ] },
  { id: 'o8', von: '2011-06-15', bis: '2011-09-10', partei: null, wie: 'Anruf', wo: 'Sommerloch', wer: 'Ein Reporter von {blatt}', satz: '„Ich brauche jemanden, der sich aufregt. Du hast doch bestimmt gerade Zeit?“', a: [
    ['aufregen', 'Dich aufregen', 'Zehn Minuten Wut, zwei Spalten Platz.', { beliebt: 6, ton: 6 }],
    ['ruhig', 'Ruhig einen Vorschlag erklären', 'Er schläft fast ein. Zwei Leser schreiben begeisterte Briefe.', { level: { demokratie: 2 }, akku: -4 }] ] },
  { id: 'o9', von: '2011-09-07', bis: '2011-10-10', partei: 'schwarz', wie: 'Flur', wo: 'Neben dem Aufzug', wer: 'Ein Zweifler, {schwarz}', satz: '„Beim Rettungsschirm stimme ich gegen meine eigenen Leute. Sag jetzt bloß nichts Nettes.“', a: [
    ['nett', 'Ihm trotzdem die Hand geben', 'Er wird rot. Jemand hat es gesehen.', { netz: { schwarz: 1 }, partner: { schwarz: -3 }, level: { demokratie: 1 } }],
    ['nutzen', 'Fragen, ob er noch Freunde mitbringt', 'Er bringt zwei. Du stehst als Fuchs da, er als Verräter.', { partner: { schwarz: -6 }, beliebt: 5, ton: 3 }] ] },
  { id: 'o11', von: '2011-11-07', bis: '2011-11-24', partei: 'schwarz_sued', wie: 'Kaffee', wo: 'Speisewagen Richtung München', wer: 'Ein Abgeordneter aus dem Süden', satz: '„Beim Betreuungsgeld seid ihr dagegen, klar. Aber was sagt ihr einer Mutter, die daheim bleiben will?“', a: [
    ['kita', 'Dass sie eine echte Wahl braucht, also erst einmal eine Kita', 'Er schweigt bis Erfurt. „Darüber kann man reden.“', { netz: { schwarz_sued: 1 }, level: { zusammenhalt: 1 }, akku: -5 }],
    ['nein', 'Dass du es trotzdem falsch findest', 'Er bestellt zwei Bier. „Wenigstens klar.“', { partner: { rot: 4, schwarz_sued: -4 }, nah: 1 }] ] },
  { id: 'o10', von: '2011-10-22', bis: '2011-12-28', partei: 'gelb', wie: 'Kaffee', wo: 'Weihnachtsfeier der falschen Fraktion', wer: 'Ein müder Kollege, {gelb}', satz: '„Früher waren wir euch zu mächtig. Jetzt haltet ihr uns die Tür auf. Was ist schlimmer?“', a: [
    ['wein', 'Ihm ein Glas einschenken', 'Er erzählt von früher. Ein paar Dinge davon sind nützlich.', { netz: { gelb: 2 }, akku: -5 }],
    ['spott', 'Einen Witz über fünf Prozent machen', 'Alle lachen, nur er nicht.', { beliebt: 4, partner: { gelb: -5 }, ton: 3 }] ] },
]);

const LAND = fuer(['land'], [
  { id: 'l1', partei: 'gruen', wie: 'Kaffee', wo: 'Landtagskantine', wer: 'Ein Abgeordneter, {gruen}', satz: '„Jeder will Windräder, aber keiner will sie sehen. Hilfst du mir, es in drei Dörfern zu erklären?“', a: [
    ['mit', 'Mitfahren', 'Im dritten Dorf gibt es Kuchen. In den ersten beiden nicht.', { netz: { gruen: 1 }, level: { klima: 3 }, akku: -9 }],
    ['fern', 'Ihm viel Glück wünschen', 'Er fährt allein. Die Dörfer danken es dir, er nicht.', { rueckhalt: -3, beliebt: 4 }] ] },
  { id: 'l2', partei: 'rot', wie: 'Anruf', wo: 'Aus einem Klassenzimmer', wer: 'Eine Schulleiterin, {rot}', satz: '„Mir fehlen zwei Lehrkräfte und ein Dach. Was davon kommt zuerst?“', a: [
    ['dach', 'Das Dach', 'Es ist jetzt trocken und leer.', { rueckhalt: 3, level: { zusammenhalt: 1 }, akku: -3 }],
    ['lehrer', 'Die Lehrkräfte', 'Sie unterrichten mit Eimern zwischen den Bänken. Die Kinder finden es toll.', { level: { zusammenhalt: 3 }, rueckhalt: -3 }] ] },
  { id: 'l3', partei: 'schwarz', wie: 'Flur', wo: 'Vor dem Sitzungssaal', wer: 'Ein alter Hase im Landtag, {schwarz}', satz: '„Wir haben die meisten Bürgermeister. Wenn du willst, dass etwas passiert, frag uns vorher.“', a: [
    ['fragen', 'Künftig vorher fragen', 'Es dauert länger, aber es klappt.', { rueckhalt: 5, akku: -6 }],
    ['selbst', 'Direkt mit den Bürgermeistern reden', 'Vier kommen. Alle vier haben eine Straße dabei.', { beliebt: 5, rueckhalt: -4 }] ] },
  { id: 'l4', partei: 'gelb', wie: 'Zufall', wo: 'Eröffnung einer Halle, Schere stumpf', wer: 'Ein Unternehmer, {gelb}', satz: '„Ich könnte hier sofort dreißig Leute einstellen. Leider hat mein Antrag zweiundvierzig Seiten.“', a: [
    ['kuerzen', 'Den Antrag auf zwei Seiten kürzen', 'Er stellt ein. Beim Naturschutz fehlt jetzt eine Frage.', { level: { wohlstand: 3, klima: -2 } }],
    ['pruefen', 'Jemanden schicken, der beim Ausfüllen hilft', 'Seite 17 versteht auch der nicht. Sie wird gestrichen.', { level: { wohlstand: 1 }, akku: -6, beliebt: 3 }] ] },
  { id: 'l5', partei: null, wie: 'Zufall', wo: 'Beim Bäcker, vor dir sieben Leute', wer: 'Die Verkäuferin', satz: '„Mein Bus kommt nur noch zweimal am Tag. Sie sind doch da oben, oder? Machen Sie mal was.“', a: [
    ['bus', 'Am selben Tag im Ministerium nachfragen', 'Der Bus kommt jetzt dreimal. Du bekommst jeden Tag Rosinenbrötchen.', { level: { zusammenhalt: 2 }, akku: -6 }],
    ['ehrlich', 'Sagen, dass es dauern wird', '„Ehrlich sind Sie ja.“ Das Brötchen kostet trotzdem.', { beliebt: 3, level: { zusammenhalt: -1 } }] ] },
  { id: 'l6', von: '2011-06-01', bis: '2011-08-31', partei: null, wie: 'Anruf', wo: 'Sommerfest der Feuerwehr', wer: 'Der Brandmeister', satz: '„Wir haben einen Schlauch von 1983 und eine Tombola. Kommen Sie, oder schicken Sie Geld?“', a: [
    ['kommen', 'Hingehen und Lose kaufen', 'Du gewinnst einen Schinken. Der Schlauch bleibt von 1983.', { beliebt: 5, nah: -4 }],
    ['geld', 'Geld für den Schlauch suchen', 'Er kommt im Herbst. Niemand macht ein Foto davon.', { level: { zusammenhalt: 2, finanzen: -1 } }] ] },
  { id: 'l7', partei: 'dunkelrot', wie: 'Kaffee', wo: 'Mieterverein, Tee aus der Kanne', wer: 'Eine Beraterin, {dunkelrot}', satz: '„Am Monatsende sitzen hier mehr Leute als am Anfang. Komm mal am Achtundzwanzigsten.“', a: [
    ['kommen', 'Am Achtundzwanzigsten kommen', 'Du hörst vier Stunden zu. Danach sehen Zahlen anders aus.', { level: { zusammenhalt: 3 }, akku: -10 }],
    ['schicken', 'Jemanden aus dem Haus schicken', 'Der Bericht ist sauber und liegt auf einem Stapel.', { rueckhalt: 3, netz: { dunkelrot: -1 } }] ] },
  { id: 'l8', von: '2011-09-01', bis: '2011-12-28', partei: 'schwarz', wie: 'Anruf', wo: 'Aus Berlin', wer: 'Ein Staatssekretär, {schwarz}', satz: '„Wir bräuchten eure Stimme im Bundesrat. Was fehlt euch denn so?“', a: [
    ['strasse', 'Eine Umgehungsstraße', 'Kommt sofort. Der Auerhahn wurde nicht gefragt.', { level: { wohlstand: 3, klima: -3 }, rueckhalt: 3 }],
    ['schiene', 'Eine Bahnstrecke', '„Ach.“ Er schreibt es auf, mit Bleistift.', { level: { klima: 2 }, rueckhalt: -2 }],
    ['nichts', 'Nichts, ihr entscheidet nach der Sache', 'Lange Pause. „Das hatten wir noch nie.“', { level: { demokratie: 3 }, rueckhalt: -4 }] ] },
  { id: 'l9', von: '2011-07-01', bis: '2011-12-28', partei: 'gruen', wie: 'Nachricht', wo: 'Mit Foto von einem Radweg, der im Acker endet', wer: 'Ein Radfahrer, {gruen}', satz: '„Seit 2004 geht es hier nicht weiter. Mir macht das nichts, ich hab breite Reifen. Aber meine Tochter fragt.“', a: [
    ['bauen', 'Die fehlenden Meter bauen', 'Er schickt ein Foto von seiner Tochter. Freihändig.', { level: { luft: 2, finanzen: -1 }, beliebt: 2 }],
    ['auto', 'Erst die Schlaglöcher auf der Straße daneben', 'Glatter Asphalt. Der Acker bleibt Acker.', { rueckhalt: 4, level: { luft: -1 } }] ] },
  { id: 'l10', von: '2011-10-01', bis: '2011-12-28', partei: 'rot', wie: 'Kaffee', wo: 'Im Heizungskeller des Ministeriums', wer: 'Der Hausmeister, {rot}', satz: '„Die Heizung ist älter als ich. Neu wäre teuer. Alt ist auch teuer, man merkt es nur später.“', a: [
    ['neu', 'Eine neue Heizung bestellen', 'Drei Wochen Lärm. Dann ist es zum ersten Mal überall gleich warm.', { level: { klima: 2, finanzen: 1 }, rueckhalt: -4 }],
    ['pulli', 'Pullover empfehlen', 'Spart sofort. Der Personalrat trägt Schal und schweigt.', { level: { finanzen: 2 }, nah: -3 }] ] },
]);

const FREI = fuer(['frei', 'land'], [
  { id: 'f1', partei: 'gruen', wie: 'Zufall', wo: 'Wochenmarkt', wer: 'Eine Frau vom Stand, {gruen}', satz: '„Wir haben Kresse und eine Meinung. Willst du beides oder nur die Kresse?“', a: [
    ['beides', 'Beides', 'Du bleibst eine Stunde. Die Kresse überlebt bis Donnerstag.', { netz: { gruen: 1 }, level: { klima: 1 }, akku: -4 }],
    ['kresse', 'Nur die Kresse', 'Schmeckt auch ohne Meinung.', { akku: 3, partner: { gruen: -2 } }] ] },
  { id: 'f2', partei: 'schwarz', wie: 'Zufall', wo: 'Schützenfest', wer: 'Ein Gemeinderat, {schwarz}', satz: '„Die in Berlin hören ja auf keinen. Auf mich auch nicht. Was soll ich denen denn mal ausrichten?“', a: [
    ['bahn', '„Der Zug soll wieder halten“', 'Er richtet es aus. Zweimal, weil es laut war.', { level: { luft: 2 }, gruppen: { autobau: -3 } }],
    ['steuer', '„Weniger Papierkram fürs Handwerk“', 'Er haut auf den Tisch. Die Gläser hüpfen.', { gruppen: { handwerk: 5 }, level: { wohlstand: 1, demokratie: -1 } }] ] },
  { id: 'f3', partei: 'rot', wie: 'Kaffee', wo: 'Vereinsheim, Filterkaffee', wer: 'Eine Ortsvorsitzende, {rot}', satz: '„Früher kamen achtzig zur Versammlung. Heute sind wir neun, mit Hund. Hast du eine Idee?“', a: [
    ['kommen', 'Selbst hingehen', 'Jetzt seid ihr zehn. Der Hund mag dich.', { netz: { rot: 1 }, level: { demokratie: 2 }, akku: -6 }],
    ['spaeter', 'Einen Aushang vorschlagen', 'Es kommen drei Neue. Zwei suchen das Yoga.', { level: { demokratie: 1 }, partner: { rot: -2 } }] ] },
  { id: 'f4', partei: 'gelb', wie: 'Zufall', wo: 'Waschstraße', wer: 'Ein Gründer, {gelb}', satz: '„Ich hab eine Firma, eine Idee und seit drei Monaten einen Brief vom Amt. Was würdest du tun?“', a: [
    ['helfen', 'Den Brief mit ihm durchlesen', 'Er wollte nur wissen, ob er existiert. Tut er.', { level: { wohlstand: 2 }, akku: -5 }],
    ['ignorieren', 'Einfach anfangen, sagst du', 'Er fängt an. Das Amt auch.', { level: { wohlstand: 2, demokratie: -2 } }] ] },
  { id: 'f5', partei: 'dunkelrot', wie: 'Flur', wo: 'Im Jobcenter, Wartenummer 114', wer: 'Ein Mann mit Flugblättern, {dunkelrot}', satz: '„Hier sitzt das halbe Viertel. Die andere Hälfte weiß nicht, dass es uns gibt. Schreibst du mit?“', a: [
    ['schreiben', 'Aufschreiben, was die Leute erzählen', 'Elf Seiten. Eine Zeitung druckt zwei davon.', { level: { zusammenhalt: 3 }, akku: -7, gruppen: { steuerzahler: -3 } }],
    ['nummer', 'Auf deine Nummer warten', '115 kommt vor dir dran. So ist das hier.', { akku: 2, level: { zusammenhalt: -1 } }] ] },
  { id: 'f6', von: '2011-05-01', bis: '2011-09-10', partei: null, wie: 'Zufall', wo: 'Freibad, Beckenrand', wer: 'Die Bademeisterin', satz: '„Nächstes Jahr machen die hier zu. Zu teuer, sagen sie. Unterschreibst du, oder springst du nur?“', a: [
    ['sammeln', 'Unterschreiben und eine Liste mitnehmen', 'Dreihundert Namen, einige noch nass.', { level: { zusammenhalt: 3, finanzen: -2 }, akku: -5 }],
    ['springen', 'Erst einmal springen', 'Herrlich. Die Liste liegt noch da, als du rauskommst.', { akku: 6, level: { zusammenhalt: -1 } }] ] },
  { id: 'f7', partei: null, wie: 'Anruf', wo: 'Sonntagabend', wer: 'Dein Onkel', satz: '„Alle Politiker sind gleich! Ich geh nicht mehr wählen.“', a: [
    ['streiten', 'Streiten, bis der Akku piept', 'Am Ende geht er doch. Aus Trotz.', { level: { demokratie: 3 }, akku: -6, nah: -3 }],
    ['lassen', 'Das Thema wechseln', 'Sein Knie ist besser. Wählen geht er nicht.', { nah: 5, level: { demokratie: -2 } }] ] },
  { id: 'f8', von: '2011-09-07', bis: '2011-12-28', partei: 'schwarz', wie: 'Kaffee', wo: 'Sparkasse, die Kekse sind gut', wer: 'Ein Berater, {schwarz}', satz: '„Alle fragen, ob ihr Geld noch sicher ist. Ich sage Ja. Fragen Sie mich nicht, ob ich nachts schlafe.“', a: [
    ['ruhig', 'Ruhig bleiben und das weitersagen', 'Vor dem Automaten wird die Schlange kürzer.', { level: { wohlstand: 2 }, gruppen: { sparer: 3 }, beliebt: -2 }],
    ['fragen', 'Laut fragen, wer das alles bezahlt', 'Eine gute Frage. Jetzt fragen es alle.', { level: { demokratie: 2, wohlstand: -2 }, ton: 3 }] ] },
  { id: 'f9', von: '2011-10-22', bis: '2011-12-28', partei: 'gelb', wie: 'Zufall', wo: 'Glühweinstand', wer: 'Ein früherer Wähler, {gelb}', satz: '„Die haben mir weniger Steuern versprochen. Bekommen hab ich einen Kugelschreiber. Wen soll ich jetzt wählen?“', a: [
    ['programm', 'Mit ihm Programme vergleichen', 'Beim dritten Glühwein seid ihr auf Seite zwei.', { level: { demokratie: 2 }, akku: -5 }],
    ['meinung', 'Ihm deine Meinung sagen', 'Er nickt, zu schnell. Der Kugelschreiber schreibt nicht.', { beliebt: 3, ton: 3, partner: { gelb: -3 } }] ] },
  { id: 'f10', von: '2011-04-01', bis: '2011-07-31', partei: 'gruen', wie: 'Anruf', wo: 'Aus dem Heizungskeller', wer: 'Dein Nachbar, neuerdings {gruen}', satz: '„Ich will Sonnenplatten aufs Dach. Mit dir zusammen wird es billiger. Deine Seite hat mehr Sonne.“', a: [
    ['ja', 'Mitmachen', 'Ihr schaut jetzt beide jeden Morgen auf den Zähler.', { level: { klima: 3, luft: 1 }, gruppen: { solar: 3, stromkunden: -3 } }],
    ['nein', 'Erst mal sehen, wie es bei ihm läuft', 'Es läuft gut. Er erzählt es dir täglich.', { nah: -2, akku: 3 }] ] },
  { id: 'f11', bis: '2011-03-10', partei: 'rot', wie: 'Zufall', wo: 'Haltestelle im Schneeregen', wer: 'Eine Pflegerin, {rot}', satz: '„Ich betreue heute Nacht achtundzwanzig Leute, allein. Und was machen Sie so?“', a: [
    ['zuhoeren', 'Den Bus fahren lassen und zuhören', 'Der nächste kommt in vierzig Minuten. Es lohnt sich.', { level: { zusammenhalt: 2 }, akku: -5, netz: { rot: 1 } }],
    ['einsteigen', 'Einsteigen und ihr den Sitzplatz lassen', 'Sie schläft sofort ein. Du weckst sie an der richtigen Haltestelle.', { nah: 3, akku: -2 }] ] },
  { id: 'f12', bis: '2011-03-10', partei: 'schwarz', wie: 'Kaffee', wo: 'Nach der Kirche', wer: 'Ein Landwirt, {schwarz}', satz: '„Alle wollen billige Milch und glückliche Kühe. Meine Kühe können nicht rechnen, aber ich.“', a: [
    ['mehr', 'Sagen, dass du mehr zahlen würdest', 'Er gibt dir seine Nummer und zwanzig Liter.', { gruppen: { bauern: 5 }, level: { wohlstand: -1, klima: 1 } }],
    ['stall', 'Fragen, ob du den Stall sehen darfst', 'Kuh Elfriede kaut an deiner Jacke. Du verstehst jetzt mehr.', { akku: -4, gruppen: { bauern: 3 }, nah: 1 }] ] },
  { id: 'f13', von: '2011-04-14', bis: '2011-06-30', partei: 'rot', wie: 'Kaffee', wo: 'Kleingarten, Parzelle 12', wer: 'Der Vorsitzende der Kleingärtner, {rot}', satz: '„Hecke höchstens 1,25 Meter. Das ist Demokratie im Kleinen. Kommst du zur Versammlung? Es geht um den Kompost.“', a: [
    ['kommen', 'Kommen und abstimmen', 'Vier Stunden. Der Kompost bleibt. Die Leute reden wieder miteinander.', { level: { zusammenhalt: 2, demokratie: 1 }, akku: -7 }],
    ['grill', 'Nur zum Grillen kommen', 'Die Wurst war gut. Über den Kompost weißt du nichts.', { akku: 3, nah: 3, partner: { rot: -2 } }] ] },
  { id: 'f14', von: '2011-05-13', bis: '2011-09-05', partei: 'schwarz', wie: 'Anruf', wo: 'Vom Mähdrescher', wer: 'Ein Bauer, {schwarz}', satz: '„Neben meinem Feld soll Mais für Strom wachsen, soweit du gucken kannst. Wie findest du das?“', a: [
    ['bunt', 'Einen Streifen Blumen dazwischen vorschlagen', 'Die Bienen stimmen zu. Der Nachbar rechnet noch.', { level: { klima: 2, wohlstand: -1 }, gruppen: { bauern: 2 } }],
    ['strom', 'Sagen, dass wir den Strom brauchen', 'Er fährt weiter. Der Mais steht hoch.', { level: { klima: 1, wohlstand: 1 }, gruppen: { bauern: -4 } }] ] },
  { id: 'f15', von: '2011-05-13', bis: '2011-09-05', partei: 'gelb', wie: 'Zufall', wo: 'Stau, alle stehen neben den Autos', wer: 'Ein Vertreter für Büromöbel, {gelb}', satz: '„Drei Stunden für vierzig Kilometer. Mehr Spuren, sag ich. Oder weniger Leute wie wir. Was meinst du?“', a: [
    ['bahn', 'Fürs Umsteigen werben', 'Er fährt einmal Bahn. Sie kommt pünktlich, er glaubt an Zufall.', { level: { luft: 2 }, gruppen: { autobau: -3 }, akku: -3 }],
    ['spur', 'Eine Spur mehr fordern', 'Alle hupen vor Freude. In zehn Jahren stehen sie dort auch.', { beliebt: 4, level: { luft: -2, wohlstand: 1 } }] ] },
  { id: 'f16', von: '2011-07-07', bis: '2011-09-28', partei: 'gruen', wie: 'Nachricht', wo: 'Aus der Hausgemeinschaft', wer: 'Die Nachbarin von oben, {gruen}', satz: '„Wer hat wieder den Hof zugeparkt? Ich hätte da gern einen Baum. Oder wenigstens Frieden.“', a: [
    ['baum', 'Den Baum pflanzen', 'Er ist so groß wie du. Zwei Parkplätze sind weg, einer war deiner.', { level: { luft: 2, klima: 1 }, nah: -3 }],
    ['frieden', 'Alle zum Kaffee im Hof einladen', 'Der Falschparker bringt Kuchen. Es war der vom Erdgeschoss.', { level: { zusammenhalt: 2 }, akku: -5 }] ] },
  { id: 'f17', von: '2011-09-07', bis: '2011-10-20', partei: 'dunkelrot', wie: 'Kaffee', wo: 'Waschsalon, Schleudergang', wer: 'Eine Kellnerin, {dunkelrot}', satz: '„Zwei Jobs, und am Zwanzigsten ist das Geld alle. Mein Chef sagt, ein Mindestlohn macht ihn kaputt. Stimmt das?“', a: [
    ['chef', 'Mit ihr zum Chef gehen', 'Er rechnet vor euch nach. Am Ende geht es doch, knapp.', { level: { zusammenhalt: 3, wohlstand: -1 }, akku: -7 }],
    ['ehrlich', 'Sagen, dass du es nicht weißt', '„Das ist die erste ehrliche Antwort heute.“ Die Wäsche ist fertig.', { beliebt: 2, nah: 1, level: { zusammenhalt: -1 } }] ] },
  { id: 'f18', von: '2011-09-30', bis: '2011-11-20', partei: 'rot', wie: 'Zufall', wo: 'Elternabend, viel zu kleine Stühle', wer: 'Ein Vater, {rot}', satz: '„Wer macht dieses Jahr Elternvertretung? Ich schaue niemanden an. Ich schaue nur dich an.“', a: [
    ['ja', 'Ja sagen', 'Der Applaus ist echt. Der Rücken tut dir bis Freitag weh.', { level: { zusammenhalt: 2, demokratie: 1 }, akku: -9 }],
    ['schuh', 'Deine Schuhe ansehen', 'Es sind gute Schuhe. Es macht jetzt der Vater.', { akku: 2, beliebt: -4 }] ] },
  { id: 'f19', von: '2011-09-30', bis: '2011-12-15', partei: null, wie: 'Anruf', wo: 'Umfrageinstitut, schlechte Leitung', wer: 'Eine freundliche Stimme', satz: '„Auf einer Skala von eins bis zehn: Wie zufrieden sind Sie mit der Demokratie?“', a: [
    ['zehn', 'Zehn, mit Begründung', 'Sie hört zu und sagt: „So was steht hier gar nicht drauf.“', { level: { demokratie: 2 }, akku: -3 }],
    ['frage', 'Zurückfragen, was sie denkt', 'Sechs, sagt sie. Dann redet ihr eine halbe Stunde. Der Bogen bleibt leer.', { beliebt: 3, nah: 1, level: { demokratie: -1 } }] ] },
  { id: 'f20', von: '2011-11-07', bis: '2011-12-28', partei: 'schwarz', wie: 'Zufall', wo: 'Blutspende, zwei Liegen weiter', wer: 'Ein Handwerksmeister, {schwarz}', satz: '„Ich würde sofort drei Lehrlinge nehmen. Es bewirbt sich nur keiner mehr. Kennst du wen?“', a: [
    ['schule', 'Ihn in eine Schule mitnehmen', 'Zwei melden sich. Eine davon repariert auf dem Weg hinaus die Tür.', { gruppen: { handwerk: 5 }, level: { wohlstand: 2 }, akku: -7 }],
    ['keks', 'Ihm deinen Keks geben', 'Mehr hattest du nicht. Er freut sich.', { nah: 2, akku: -2, gruppen: { handwerk: 1 } }] ] },
  { id: 'f21', von: '2011-11-26', bis: '2011-12-28', partei: 'dunkelrot', wie: 'Zufall', wo: 'Tafel, Ausgabe bis 18 Uhr', wer: 'Ein Helfer, {dunkelrot}', satz: '„Vor Weihnachten kommen die meisten, und die meisten entschuldigen sich dafür. Hast du eine Stunde?“', a: [
    ['stunde', 'Zwei Stunden bleiben', 'Du packst 61 Tüten. Niemand muss sich entschuldigen.', { level: { zusammenhalt: 3 }, akku: -9 }],
    ['spende', 'Etwas in die Kiste legen', 'Die Kiste ist voll. Es fehlen Hände.', { level: { zusammenhalt: 1 }, akku: -1 }] ] },
]);

const ALLE: HinterKreis[] = ['regierung', 'opposition'];
const BERLIN = fuer(ALLE, [
  { id: 'b1', partei: null, wie: 'Zufall', wo: 'Taxi, Stau am Tiergarten', wer: 'Der Taxifahrer', satz: '„Ich fahr euch alle. Hinten sind alle per Du. Vorn im Fernsehen brüllt ihr euch an. Warum eigentlich?“', a: [
    ['umgang', 'Dir vornehmen, eine Woche nicht zu brüllen', 'Du hältst fünf Tage durch. Rekord.', { ton: -8, beliebt: -3 }],
    ['trinkgeld', 'Trinkgeld geben', 'Er gibt es dir zurück. „Lieber eine Antwort.“', { akku: 2, level: { demokratie: -1 } }] ] },
  { id: 'b2', partei: null, wie: 'Nachricht', wo: 'Von zu Hause', wer: '{schatz}', satz: '„Du warst diese Woche in drei Zeitungen und null Mal beim Abendessen. Die Zeitungen haben wir schon.“', a: [
    ['heim', 'Den Abendtermin absagen', 'Es gibt Nudeln. Der Termin findet ohne dich statt und beschließt Quatsch.', { nah: 9, akku: 5, beliebt: -4 }],
    ['blumen', 'Blumen schicken', 'Sie sind schön. Sie sitzen jetzt auf deinem Platz.', { nah: -4, beliebt: 3 }] ] },
  { id: 'b3', von: '2011-04-01', partei: null, wie: 'Kaffee', wo: 'Büro eines Verbands, sehr weiche Sessel', wer: 'Ein Lobbyist von {auto}', satz: '„Ich hätte da einen fertigen Satz für Ihr Gesetz. Kostet nichts. Sie müssten ihn nur einfügen.“', a: [
    ['einfuegen', 'Den Satz mitnehmen', 'Er passt erstaunlich gut. Eine Reporterin findet das auch.', { gruppen: { autobau: 6 }, level: { demokratie: -3 } }],
    ['zeigen', 'Den Satz öffentlich machen', 'Die Sessel werden härter.', { level: { demokratie: 2 }, gruppen: { autobau: -6 }, beliebt: 4 }],
    ['kaffee', 'Nur den Kaffee nehmen', 'Der Kaffee war auch vom Verband.', { akku: 3, level: { demokratie: -1 } }] ] },
  { id: 'b4', von: '2011-08-01', partei: null, wie: 'Zufall', wo: 'Besuchergruppe im Bundestag', wer: 'Eine Schülerin, zehnte Klasse', satz: '„Wenn Sie hier alle gegeneinander sind, wer ist dann eigentlich für uns?“', a: [
    ['zeit', 'Die Sitzung schwänzen und antworten', 'Du brauchst eine Stunde. Danach fragt sie, wie man Abgeordnete wird.', { level: { demokratie: 3 }, akku: -6 }],
    ['karte', 'Ihr deine Karte geben', 'Sie schreibt dir. Einen sehr langen Brief.', { beliebt: 2, akku: -2 }] ] },
  { id: 'b5', von: '2011-04-14', bis: '2011-05-31', partei: 'rot', wie: 'Zufall', wo: 'Joggingrunde an der Spree', wer: 'Eine Abgeordnete, kaum außer Atem, {rot}', satz: '„Dein Tempo oder meins? Und wo wir schon laufen: Die Leiharbeit müsst ihr euch noch mal ansehen.“', a: [
    ['ihrs', 'Ihr Tempo laufen', 'Du verstehst jedes dritte Wort. Die waren gut.', { netz: { rot: 1 }, gruppen: { schicht: 4 }, akku: -7 }],
    ['deins', 'Dein Tempo laufen', 'Sie winkt von der nächsten Brücke.', { nah: 2, akku: 4, partner: { rot: -2 } }] ] },
  { id: 'b6', von: '2011-05-13', bis: '2011-07-05', partei: 'dunkelrot', wie: 'Kaffee', wo: 'Imbiss hinter dem Bundestag', wer: 'Eine Abgeordnete, {dunkelrot}', satz: '„Von eurem Ausstieg reden alle. Vom Strompreis für die Rentnerin im dritten Stock redet keiner. Du?“', a: [
    ['rentnerin', 'Nächstes Mal davon reden', 'Du tust es. Vier Leute klatschen, davon drei Rentnerinnen.', { netz: { dunkelrot: 1 }, gruppen: { stromkunden: 4, industrie: -4 } }],
    ['ausbau', 'Sagen, dass mehr Sonne und Wind den Preis senken', 'Sie glaubt es, wenn sie es auf der Rechnung sieht.', { level: { klima: 2 }, partner: { gruen: 3, dunkelrot: -3 } }] ] },
  { id: 'b7', von: '2011-05-13', bis: '2011-06-29', partei: null, wie: 'Nachricht', wo: 'Betreff: DRINGEND', wer: 'Dein Büro', satz: '„412 Mails, 9 Einladungen, 1 Torte. Bei der Torte müsstest du heute entscheiden.“', a: [
    ['mails', 'Zwanzig Mails selbst beantworten', 'Eine Frau aus Gera schreibt zurück, sie habe das für einen Scherz gehalten.', { beliebt: 5, akku: -6 }],
    ['torte', 'Die Torte mit allen teilen', 'Es war Schwarzwälder Kirsch. Es war dringend.', { akku: 6, nah: 1, beliebt: -2 }] ] },
  { id: 'b8', von: '2011-07-07', bis: '2011-09-05', partei: 'gelb', wie: 'Nachricht', wo: 'Mit Strandfoto', wer: 'Ein Kollege, {gelb}', satz: '„Am Nebenstrand liegt das halbe Parlament. Wir spielen gleich Volleyball, Kabinett gegen Rest. Dir fehlt noch eine Mannschaft.“', a: [
    ['kabinett', 'Fürs Kabinett aufschlagen', 'Ihr verliert. Aber gemeinsam, das ist neu.', { partner: { gelb: 5, schwarz: 3, rot: -3 } }],
    ['rest', 'Für den Rest aufschlagen', 'Ihr gewinnt mit der wildesten Mannschaft, die es je gab.', { netz: { rot: 1, gruen: 1 }, partner: { gelb: -4 }, akku: -4 }],
    ['schirm', 'Unter dem Schirm bleiben', 'Sand im Buch, Ruhe im Kopf.', { akku: 6, nah: 4 }] ] },
  { id: 'b9', von: '2011-08-10', bis: '2011-09-28', partei: null, wie: 'Kaffee', wo: 'Bundestag, Kellerflur', wer: 'Eine Frau vom Bundesrechnungshof', satz: '„Ich lese alles, was ihr ausgebt. Auch die Fußnoten. Wollen Sie die schönste hören?“', a: [
    ['hoeren', 'Ja, und die zweitschönste auch', 'Danach streichst du drei Dinge, von denen niemand wusste, dass es sie gibt.', { level: { finanzen: 3 }, akku: -7 }],
    ['schriftlich', 'Um einen Bericht bitten', '600 Seiten. Er stützt jetzt deinen Bildschirm.', { level: { finanzen: 1 }, beliebt: -2 }] ] },
  { id: 'b10', von: '2011-09-30', bis: '2011-10-20', partei: 'schwarz', wie: 'Kaffee', wo: 'Provinzbahnhof, Anschluss verpasst', wer: 'Ein Bürgermeister, {schwarz}', satz: '„Ihr rettet Länder, ich rette meine Turnhalle. Mir reicht schon ein Prozent davon.“', a: [
    ['halle', 'Dir die Halle ansehen', 'Es regnet hinein, genau auf den Elfmeterpunkt.', { level: { zusammenhalt: 2, finanzen: -1 }, partner: { schwarz: 3 }, akku: -4 }],
    ['zug', 'Den nächsten Zug nehmen', 'Er fällt aus. Ihr redet doch noch, aber jetzt nur über die Bahn.', { level: { luft: 1 }, partner: { schwarz: -2 } }] ] },
  { id: 'b11', von: '2011-09-30', bis: '2011-11-05', partei: 'gruen', wie: 'Flur', wo: 'Feueralarm, alle stehen im Hof', wer: 'Ein Abgeordneter, {gruen}', satz: '„Übung oder echt? Egal. Hier draußen reden endlich mal alle miteinander.“', a: [
    ['bleiben', 'Auch nach der Entwarnung stehen bleiben', 'Es ist kalt, aber es hilft. Zwei Streitpunkte sind weg.', { netz: { gruen: 1 }, ton: -5, akku: -5 }],
    ['rein', 'Als Erster wieder reingehen', 'Du hast den Kopierer für dich allein.', { partner: { schwarz: 2, gruen: -2 }, akku: 3 }] ] },
  { id: 'b12', von: '2011-10-22', bis: '2011-11-24', partei: 'dunkelrot', wie: 'Zufall', wo: 'Zeltlager vor der Bank', wer: 'Eine Studentin mit Schild, {dunkelrot}', satz: '„Wir schlafen hier seit einer Woche. Ihr habt in einer Nacht mehr Geld gefunden, als ich zählen kann.“', a: [
    ['sitzen', 'Dich eine Stunde dazusetzen', 'Es gibt Linsensuppe und harte Fragen.', { level: { demokratie: 2 }, netz: { dunkelrot: 1 }, partner: { gelb: -4 } }],
    ['boerse', 'Eine Steuer auf Börsengeschäfte versprechen', 'Sie malt es auf ihr Schild, mit deinem Namen.', { beliebt: 5, partner: { rot: 3, gelb: -7 } }],
    ['weiter', 'Eine Decke dalassen', 'Es ist eine gute Decke.', { nah: 1, level: { zusammenhalt: 1 }, akku: -2 }] ] },
  { id: 'b13', von: '2011-11-26', bis: '2011-12-28', partei: null, wie: 'Zufall', wo: 'Aufzug, er steckt fest', wer: 'Alle Parteien, je einer', satz: '„Der Monteur sagt: vierzig Minuten. Hat jemand Kekse?“', a: [
    ['frage', 'Fragen, was jeder nächstes Jahr am liebsten hätte', 'Fünf Parteien, vier gleiche Wünsche. Oben glaubt euch das keiner.', { netz: { rot: 1, gruen: 1, gelb: 1 }, akku: -8 }],
    ['kekse', 'Deine Kekse teilen und schweigen', 'Die schönsten vierzig Minuten seit Januar.', { ton: -6, akku: 4 }] ] },
  { id: 'b14', von: '2011-11-26', bis: '2011-12-28', partei: 'schwarz_sued', wie: 'Nachricht', wo: 'Mit Schneemann', wer: 'Der Mann aus dem Süden', satz: '„Bei uns liegt Schnee, bei euch nur Papier. Frieden bis Dreikönig?“', a: [
    ['frieden', 'Frieden', 'Er hält bis zum zweiten Weihnachtstag. Für uns ist das lang.', { partner: { schwarz_sued: 6, rot: -3 }, ton: -4 }],
    ['ball', 'Mit einem Schneeball-Bild antworten', 'Er lacht. {gelb} fragt, warum sie kein Bild bekommen haben.', { partner: { schwarz_sued: 3, gelb: -4 }, nah: 2 }] ] },
]);

/** Seit der normale Mensch das ganze Jahr spielt, braucht er mehr Leute, die ihm begegnen. `seit`: Nur in neuen Spielen, sonst meldete sich in alten Ständen jemand anderes */
const FREI_NEU = fuer(['frei', 'land'], ([
  { id: 'f22', bis: '2011-02-27', partei: null, wie: 'Zufall', wo: 'Gehweg, spiegelglatt', wer: 'Die alte Dame aus Nummer 7', satz: '„Der eine streut Salz, der andere streut Asche, und ich liege dazwischen. Haben Sie eine Schaufel?“', a: [
    ['schaufel', 'Jeden Morgen mitstreuen', 'Bis Februar kennst du alle Hunde der Straße. Und ihren Tee.', { level: { zusammenhalt: 3 }, akku: -7 }],
    ['amt', 'Beim Ordnungsamt anrufen', 'Am nächsten Tag liegt Salz. Und ein Brief beim Nachbarn.', { level: { wohlstand: 1, zusammenhalt: -2 }, akku: -1 }] ] },
  { id: 'f23', bis: '2011-02-27', partei: 'dunkelrot', wie: 'Kaffee', wo: 'Volkssolidarität, Kaffee 80 Cent', wer: 'Eine Rentnerin, {dunkelrot}', satz: '„Meine Heizung kostet mehr als mein Essen. Soll ich jetzt frieren oder abnehmen?“', a: [
    ['antrag', 'Mit ihr den Antrag auf Hilfe ausfüllen', 'Elf Seiten. Auf Seite neun lacht ihr beide.', { level: { zusammenhalt: 2 }, akku: -6, netz: { dunkelrot: 1 } }],
    ['fenster', 'Ihr die Fenster abdichten', 'Es zieht nicht mehr. Die Rechnung kommt trotzdem.', { level: { klima: 2 }, akku: -5, nah: 1 }] ] },
  { id: 'f24', bis: '2011-02-27', partei: 'gelb', wie: 'Anruf', wo: 'Mittagspause', wer: 'Dein alter Schulfreund, {gelb}', satz: '„Ich mache mich selbstständig, mit Hundekuchen. Leihst du mir fünfhundert Euro oder sagst du mir die Wahrheit?“', a: [
    ['geld', 'Das Geld leihen', 'Es gibt jetzt Hundekuchen in Knochenform. Dein Konto hat eine Lücke in Knochenform.', { nah: 5, level: { wohlstand: 1 }, akku: -4 }],
    ['wahrheit', 'Die Wahrheit sagen', 'Er schweigt lange. Im Mai bedankt er sich, etwas knapp.', { nah: -4, level: { demokratie: 1 }, beliebt: 1 }] ] },
  { id: 'f25', von: '2011-03-26', bis: '2011-05-11', partei: 'gruen', wie: 'Zufall', wo: 'Radweg, plötzlich zu Ende', wer: 'Ein Radler mit Anhänger, {gruen}', satz: '„Hier hört der Weg auf, einfach so. Wie bei einem schlechten Witz. Machst du mit? Wir malen heute Nacht weiter.“', a: [
    ['malen', 'Mitmalen', 'Der Strich ist krumm und zwei Tage lang da. Alle fahren drauf.', { level: { luft: 3, demokratie: -2 }, netz: { gruen: 1 }, akku: -5 }],
    ['antrag', 'Einen Antrag vorschlagen', 'Er seufzt, du schreibst. In zwei Jahren ist hier ein gerader Strich.', { level: { luft: 1, demokratie: 1 }, partner: { gruen: -2 } }] ] },
  { id: 'f26', von: '2011-03-26', bis: '2011-06-29', partei: 'schwarz', wie: 'Zufall', wo: 'Baumarkt, Gang 14', wer: 'Ein Hausbesitzer, {schwarz}', satz: '„Erst soll ich dämmen, dann lüften, dann tauschen. Ich wollte eigentlich nur eine Dichtung. Was machen Sie denn?“', a: [
    ['daemmen', 'Zum Dämmen raten', 'Er dämmt. Drei Jahre lang erzählt er dir, was es kostet.', { level: { klima: 3, wohlstand: -1 }, beliebt: -2 }],
    ['dichtung', 'Ihm die Dichtung suchen', 'Gang 15, unten links. Er ist gerührt.', { nah: 1, beliebt: 3 }] ] },
  { id: 'f27', von: '2011-05-13', bis: '2011-06-29', partei: null, wie: 'Nachricht', wo: 'Aus der Familiengruppe', wer: 'Deine Schwester', satz: '„Kannst du Samstag die Kinder nehmen? Alle drei. Und den Hasen. Der Hase beißt.“', a: [
    ['ja', 'Ja, auch den Hasen', 'Der Hase beißt. Es war trotzdem der schönste Samstag im Mai.', { nah: 7, akku: -8 }],
    ['halb', 'Die Kinder ja, der Hase nein', 'Der Hase kommt zu Oma. Oma beißt nicht zurück, erzählt es aber allen.', { nah: 3, akku: -4 }],
    ['nein', 'Absagen und ausschlafen', 'Du schläfst bis zehn. Um elf kommt ein Foto vom Hasen.', { akku: 6, nah: -5 }] ] },
  { id: 'f28', von: '2011-05-13', bis: '2011-09-05', partei: 'dunkelrot', wie: 'Zufall', wo: 'Baustelle, zwölf Uhr, 34 Grad', wer: 'Ein Leiharbeiter, {dunkelrot}', satz: '„Der neben mir macht dasselbe und verdient ein Drittel mehr. Soll ich was sagen? Dann bin ich morgen woanders.“', a: [
    ['rat', 'Ihm den Betriebsrat zeigen', 'Er geht hin. Der Betriebsrat hatte keine Ahnung, dass es ihn gibt.', { level: { zusammenhalt: 2, demokratie: 1 }, akku: -5 }],
    ['wasser', 'Ihm Wasser holen und zuhören', 'Er redet zehn Minuten. Der neben ihm hört auch zu.', { nah: 2, level: { zusammenhalt: 1 }, akku: -1 }] ] },
  { id: 'f29', von: '2011-07-07', bis: '2011-09-05', partei: 'rot', wie: 'Zufall', wo: 'Raststätte, Hinfahrt', wer: 'Eine Lkw-Fahrerin, {rot}', satz: '„Ich schlafe hier, weil es keinen Parkplatz gibt, und zahle fürs Klo. Fahren Sie in den Urlaub? Grüßen Sie ihn.“', a: [
    ['kaffee', 'Sie zum Frühstück einladen', 'Sie erklärt dir ganz Europa anhand von Rasthöfen. Ihr kommt spät an.', { netz: { rot: 1 }, level: { zusammenhalt: 1 }, nah: -2 }],
    ['schreiben', 'Dem Verkehrsamt wegen der Parkplätze schreiben', 'Man dankt für den Hinweis. Im Herbst werden zwölf Plätze gemalt.', { level: { wohlstand: 2, klima: -1 }, akku: -4 }] ] },
  { id: 'f30', von: '2011-09-07', bis: '2011-11-05', partei: 'gruen', wie: 'Kaffee', wo: 'Reparaturtreff im Gemeindehaus', wer: 'Eine Ingenieurin, {gruen}', satz: '„Der Toaster hat eine Schraube, die es nicht gibt. Jemand wollte, dass man ihn wegwirft. Hältst du mal fest?“', a: [
    ['festhalten', 'Festhalten, den ganzen Abend', 'Der Toaster lebt. Ihr riecht beide nach Toast.', { level: { klima: 2, wohlstand: 1 }, akku: -6 }],
    ['neu', 'Einen neuen kaufen und ihr den alten schenken', 'Sie baut daraus eine Lampe. Du hast einen Toaster, der piept.', { level: { klima: -1 }, akku: 2, beliebt: 1 }] ] },
  { id: 'f31', von: '2011-09-07', bis: '2011-11-24', partei: null, wie: 'Zufall', wo: 'Fundbüro', wer: 'Der Mann hinter dem Schalter', satz: '„Vierzig Schirme, elf Gebisse und ein Umschlag mit zweitausend Euro. Den hat ein Junge gebracht. Was sagt man dem?“', a: [
    ['zeitung', 'Dass er in die Zeitung gehört', 'Er steht drin, mit Zahnlücke. Am nächsten Tag kommen drei Leute, denen das Geld gehört.', { level: { zusammenhalt: 3, demokratie: -1 }, akku: -3 }],
    ['danke', 'Danke, und zwar persönlich', 'Er wird rot. Seine Oma auch.', { nah: 2, level: { zusammenhalt: 1 } }] ] },
  { id: 'f32', von: '2011-10-22', bis: '2011-12-15', partei: 'gelb', wie: 'Zufall', wo: 'Warteschlange bei der Post', wer: 'Eine Ladenbesitzerin, {gelb}', satz: '„Die Leute probieren bei mir die Schuhe an und bestellen sie dann im Netz. Ich bin jetzt ein Museum.“', a: [
    ['kaufen', 'Bei ihr kaufen, sofort', 'Die Schuhe drücken ein bisschen. Das Gewissen nicht.', { level: { wohlstand: 2 }, akku: -2, beliebt: 1 }],
    ['netz', 'Ihr beim eigenen Netzladen helfen', 'Nach vier Abenden kommt die erste Bestellung. Aus ihrer eigenen Straße.', { level: { wohlstand: 3 }, akku: -8 }] ] },
  { id: 'f33', von: '2011-11-26', bis: '2011-12-30', partei: 'rot', wie: 'Anruf', wo: 'Am dritten Advent', wer: 'Eine Kassiererin, {rot}', satz: '„Ich soll Heiligabend bis achtzehn Uhr kassieren. Wer kauft denn da noch was? Sagen Sie mir das!“', a: [
    ['vorher', 'Alle bitten, vorher einzukaufen', 'Am 23. ist die Hölle los. Am 24. liest sie an der Kasse ein Buch.', { level: { zusammenhalt: 2, wohlstand: -1 }, akku: -3 }],
    ['besuch', 'Ihr um fünf Kekse an die Kasse bringen', 'Hinter dir steht einer mit Batterien. Ihr singt zu dritt.', { nah: 2, level: { zusammenhalt: 1 }, akku: -2 }] ] },
  { id: 'f34', von: '2011-09-30', bis: '2011-12-28', partei: 'gruen', wie: 'Zufall', wo: 'Bahnsteig, Gleisänderung', wer: 'Ein Schaffner nach Feierabend, {gruen}', satz: '„Heute hat mich nur einer angeschrien. Das war ein guter Tag. Warum fahren Sie eigentlich noch mit uns?“', a: [
    ['loben', 'Ein Lob an die Bahn schreiben, mit seinem Zugnamen', 'Es hängt jetzt im Pausenraum. Es ist das einzige.', { level: { zusammenhalt: 2 }, akku: -3, beliebt: 1 }],
    ['ehrlich', 'Sagen, was besser werden muss', 'Er schreibt mit. Auf seiner Liste steht schon alles, seit Jahren.', { level: { luft: 2 }, nah: -1, akku: -2 }] ] },
] as Roh[]).map((g) => ({ ...g, seit: 13 })));

export const hinterzimmer: Hintergespraech[] = [...REGIERUNG, ...OPPOSITION, ...LAND, ...FREI, ...FREI_NEU, ...BERLIN];
