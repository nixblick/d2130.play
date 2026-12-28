import type { Beitrag, Ereignis, Nachricht, Privat, Quelle } from '../regeln/typen';

export const privat: Privat[] = [
  { id: 'essen', titel: 'Abendessen zu zweit', std: 3, akku: 30, nah: 10, ohne: 'Kein Handy, zwei Teller, ein Lachanfall. Der Auflauf war gut.', mit: '„Verliebt wie am ersten Tag“, schreibt {blatt}. Zu Hause wird danach wenig gesprochen.' },
  { id: 'benefiz', titel: 'Benefizabend fürs Kinderhospiz', std: 2, akku: 10, nah: 0, ohne: 'Du hast gespendet, und niemand weiß es. Fühlt sich erstaunlich gut an.', mit: 'Schönes Foto. Die Spende war kleiner als der Scheck.', w: { presse: 2 } },
  { id: 'schlafen', titel: 'Einfach ausschlafen', std: 2, akku: 25, nah: 2, ohne: 'Zwei Stunden, in denen Deutschland ohne dich auskam. Es hat es überlebt.', mit: 'Das Foto von dir im Schlafanzug ist unscharf. Zum Glück.' },
  { id: 'zoo', titel: 'Zoo: Der Eisbär hat Geburtstag', std: 2, akku: 20, nah: 8, ohne: 'Der Eisbär hatte Kuchen aus Fisch. Du nicht.', mit: 'Du und der Eisbär auf Seite eins. Der Eisbär kommt sympathischer rüber.', w: { presse: 2 } },
  { id: 'fussball', titel: 'Fußball, Stehplatz', std: 3, akku: 25, nah: 4, ohne: 'Null zu null, Regen, Bratwurst. Ein perfekter Nachmittag.', mit: 'Falscher Schal. Halb Magdeburg grüßt nicht mehr.' },
  { id: 'eltern', titel: 'Elternabend, dritte Klasse', std: 2, akku: 10, nah: 8, ohne: 'Drei Stunden Wandertag, zwei Minuten Lehrermangel. Du hast dir die zwei Minuten gemerkt.', mit: 'Die Klassenlehrerin hat der Reporterin das Wort entzogen. Applaus.' },
  { id: 'wandern', titel: 'Wandern ohne Empfang', std: 3, akku: 30, nah: 5, ohne: 'Kein Netz. Nach einer Stunde hattest du eine Idee, nach zwei gute Laune.', mit: '„Untergetaucht?“, fragt {blatt}. Man sieht dich von hinten, mit Käsebrot.' },
  { id: 'mama', titel: 'Mama besuchen', std: 2, akku: 20, nah: 8, ohne: 'Sie hat dich im Fernsehen gesehen. Du bist zu dünn.', mit: 'Mama hat das Interview gegeben. Es war sehr ausführlich. Es gab Kinderfotos.', w: { presse: 3 } },
  { id: 'chor', titel: 'Chorprobe, zweiter Bass', std: 2, akku: 20, nah: 3, ohne: 'Zwei Stunden, in denen alle dasselbe wollten. Mehrstimmig.', mit: 'Der Chor klang gut. Bis auf den zweiten Bass, sagt das Video.' },
  { id: 'zuhause', still: true, titel: 'Zu Hause sein und anrufen, wer fehlt', std: 2, akku: 20, nah: 10, ohne: 'Der Fernseher lief ohne Ton. Ihr habt lange telefoniert.', mit: 'Vor der Tür stand eine Kamera. Ihr habt die Vorhänge zugezogen.' },
];

export const beitraege: Beitrag[] = [
  { id: 'kochen', t: 'Ich koche. Es raucht.', r: '9.000 Herzen und ein Anruf der Feuerwehr.', beliebt: 6, nah: 0 },
  { id: 'esstisch', t: 'Alle am Esstisch, Kamera läuft', r: 'Die Leute finden dich nahbar. Zu Hause findet dich gerade niemand nahbar.', beliebt: 10, nah: -8 },
  { id: 'zitat', t: 'Zitat über Verantwortung, schwarz-weiß', r: '14 Herzen. Elf davon arbeiten für dich.', beliebt: 1, nah: 0 },
  { id: 'patzer', t: 'Mein größter Patzer der Woche', r: 'Endlich gibt es mal jemand zu. Der Patzer hat jetzt einen Fanclub.', beliebt: 8, nah: -2 },
  { id: 'hund', t: 'Der Hund der Nachbarn', r: 'Alle wollen den Hund wählen. Du kommst auf Platz zwei.', beliebt: 5, nah: 0 },
  { id: 'aktentasche', t: 'Blick in meine Aktentasche', r: 'Darin lag ein Käsebrot von letzter Woche. Das Internet hat ihm einen Namen gegeben.', beliebt: 6, nah: 0 },
];

export const nachrichten: Nachricht[] = [
  { id: 'n01', von: 'Zu Hause', app: 'nachrichten', ab: '02-28', bis: '03-02', teil: 0, text: 'Du hast deine Brote vergessen. Und mich nicht geküsst. Reihenfolge egal.', antworten: [{ t: 'Beides holen wir nach.', r: 'Ich nehme dich beim Wort.', w: { nah: 4 } }, { t: 'Bin im Termin.', r: 'Um sieben Uhr morgens?' }] },
  { id: 'n02', von: 'Mama', app: 'nachrichten', ab: '02-28', bis: '03-06', teil: 0, text: 'Du warst im Fernsehen. Iss mal was.' },
  { id: 'n03', von: '{auto}', app: 'nachrichten', ab: '03-03', bis: '03-10', teil: 0, text: 'Bringen Sie gern Hunger mit. Kameras eher nicht.' },
  { id: 'n04', von: 'Gruppe „Demo 12.3.“', app: 'nachrichten', ab: '03-03', bis: '03-10', teil: 1, text: 'Wer bringt Kaffee mit? Bitte nur eine Person antworten.', antworten: [{ t: 'Ich.', r: '47 Leute haben mit Daumen reagiert.', w: { beliebt: 2 } }, { t: 'Gruppe verlassen', r: 'Du wurdest wieder hinzugefügt.' }] },
  { id: 'n05', von: 'Schlagzeilen', app: 'schlagzeilen', ab: '02-28', bis: '03-06', teil: 0, text: 'Umfrage: Mehrheit findet Umfragen überflüssig.' },
  { id: 'n06', von: 'Kurzvideos', app: 'kurzvideos', ab: '02-28', bis: '03-10', teil: 1, text: 'Hund sieht aus wie Finanzminister. 2,1 Millionen Aufrufe.' },
  { id: 'n07', von: 'Unbekannte Nummer', app: 'nachrichten', ab: '02-28', bis: '03-06', teil: 2, text: 'Hallo, hier ist die Gebührenstelle. Sie müssen gar nichts zahlen. Das wollten wir auch mal sagen.' },
  { id: 'n08', von: 'Zu Hause', app: 'nachrichten', ab: '02-28', bis: '03-10', teil: 3, text: 'Auflauf ist im Kühlschrank. Ich im Bett.' },
  { id: 'n09', von: 'Betriebsrätin', app: 'nachrichten', ab: '03-03', bis: '03-25', teil: 1, wenn: 'solar', text: 'Zweite Schicht läuft noch. Dein Foto von neulich hängt am Schwarzen Brett.', antworten: [{ t: 'Ich habe euch nicht vergessen.', r: 'Das Brett dich auch nicht.', w: { level: { wohlstand: 1 } } }, { t: 'Wer hat das fotografiert?', r: 'Alle.' }] },
  { id: 'n10', von: 'Praktikant', app: 'nachrichten', ab: '03-07', bis: '03-10', teil: 0, text: 'Ich habe die Rede ausgedruckt. In Größe 72. Es sind jetzt 340 Seiten.', antworten: [{ t: 'Perfekt für die letzte Reihe.', r: 'Drucke Teil zwei!', w: { akku: 3 } }, { t: 'Bitte aufhören.', r: 'Der Drucker kann nicht aufhören.' }] },
  { id: 'n11', von: 'Schlagzeilen', app: 'schlagzeilen', ab: '03-07', bis: '03-10', teil: 1, text: 'Experten warnen vor zu vielen Experten.' },
  { id: 'n12', von: 'Kurzvideos', app: 'kurzvideos', ab: '03-07', bis: '03-10', teil: 2, text: 'Du beim Gähnen im Ausschuss, mit Klaviermusik. 40.000 Aufrufe.' },
  { id: 'n13', von: '{blatt}', app: 'nachrichten', ab: '03-07', bis: '03-10', teil: 1, text: 'Kurze Frage: Sind Sie für oder gegen? Antwort bis 14 Uhr.', antworten: [{ t: 'Für.', r: 'Danke! Wofür, klären wir noch.', w: { presse: 2 } }, { t: 'Gegen.', r: 'Danke! Steht schon drin.', w: { presse: 2 } }, { t: 'Worum geht es?', r: 'Zu lang. Schade.', w: { presse: -1 } }] },
  { id: 'n14', von: 'Zu Hause', app: 'nachrichten', ab: '03-07', bis: '03-10', teil: 0, text: 'Heute Elternabend. Ich sage es nur. Ich sage es zum vierten Mal.' },

  { id: 'n20', von: 'Eilmeldung', app: 'schlagzeilen', ab: '03-11', bis: '03-11', teil: 0, text: 'Schweres Erdbeben vor Japan. Tsunami an der Ostküste.' },
  { id: 'n21', von: 'Zu Hause', app: 'nachrichten', ab: '03-11', bis: '03-12', teil: 1, text: 'Hast du die Bilder gesehen? Ruf an, wenn du kannst.', antworten: [{ t: 'Ich rufe jetzt an.', r: 'Danke. Das hat gutgetan.', w: { nah: 6 } }, { t: 'Später.', r: 'Ist gut.' }] },
  { id: 'n22', von: 'Eilmeldung', app: 'schlagzeilen', ab: '03-12', bis: '03-12', teil: 0, text: 'Explosion im Kraftwerk Fukushima Daiichi.' },
  { id: 'n23', von: 'Mama', app: 'nachrichten', ab: '03-12', bis: '03-14', teil: 2, text: 'Ich habe 1986 die Milch weggeschüttet. Muss ich das wieder?', antworten: [{ t: 'Nein. Aber ruf ruhig an.', r: 'Mache ich. Jetzt gleich.', w: { nah: 4 } }, { t: 'Ich frage jemanden, der es weiß.', r: 'Das ist lieb.', w: { nah: 2 } }] },

  { id: 'n30', von: 'Schlagzeilen', app: 'schlagzeilen', ab: '03-14', bis: '03-18', teil: 0, text: 'Regierung überrascht sich selbst.' },
  { id: 'n31', von: 'Praktikant', app: 'nachrichten', ab: '03-14', bis: '03-18', teil: 1, text: 'Alle wollen jetzt schon immer dagegen gewesen sein. Ich habe eine Liste gemacht. Wohin damit?', antworten: [{ t: 'Aufheben.', r: 'Im Tresor. Den Schlüssel habe ich irgendwo.' }, { t: 'An {blatt}.', r: 'Seite drei!', w: { presse: 3 } }] },
  { id: 'n32', von: 'Kurzvideos', app: 'kurzvideos', ab: '03-14', bis: '03-25', teil: 1, text: 'Politiker isst Bio-Apfel. Experten streiten, ob es sein erster ist.' },
  { id: 'n33', von: 'Zu Hause', app: 'nachrichten', ab: '03-14', bis: '03-25', teil: 2, text: 'Die Kinder haben ein Bild von dir gemalt. Aus dem Gedächtnis.', antworten: [{ t: 'Ich komme heute früher.', r: 'Wir decken für vier.', w: { nah: 6 } }, { t: 'Bin ich gut getroffen?', r: 'Du hast ein Handy als Kopf.' }] },
  { id: 'n34', von: 'Der Mann vom Konzern', app: 'nachrichten', ab: '03-14', bis: '03-25', teil: 1, wenn: 'konzern', text: 'Wir hatten doch so nett gegessen. Rufen Sie mal zurück?', antworten: [{ t: 'Nein.', r: 'Schade. Das Dessert war teuer.', w: { level: { demokratie: 2 } } }, { t: 'Morgen.', r: 'Wir warten. Wir haben Zeit.' }] },
  { id: 'n35', von: 'Der Stiftungsrat', app: 'nachrichten', ab: '03-14', bis: '03-25', teil: 1, wenn: 'spende', text: 'Zur Erinnerung: Freiheit bedeutet auch, unsere Broschüre zu verteilen.', antworten: [{ t: 'Geld zurücküberweisen', r: 'Das ist noch nie passiert. Wir haben dafür kein Formular.', w: { level: { demokratie: 6 }, akku: -8 } }, { t: 'Broschüre verteilen', r: 'Sehr freiheitlich von Ihnen.', w: { level: { demokratie: -4 } } }] },
  { id: 'n36', von: 'Unbekannte Nummer', app: 'nachrichten', ab: '03-14', bis: '03-25', teil: 3, wenn: 'spur', text: 'Hören Sie auf zu graben. Oder graben Sie weiter links.' },
  { id: 'n37', von: '{auto}', app: 'nachrichten', ab: '03-14', bis: '03-25', teil: 1, wenn: 'schuld', text: 'Der Bus fährt ja jetzt. Dürfen wir an unsere Straße erinnern?' },
  { id: 'n38', von: 'Schlagzeilen', app: 'schlagzeilen', ab: '03-18', bis: '03-20', teil: 0, text: 'Sachsen-Anhalt wählt am Sonntag. Rest des Landes sucht es auf der Karte.' },
  { id: 'n39', von: 'Mama', app: 'nachrichten', ab: '03-18', bis: '03-25', teil: 0, text: 'Ich habe gewählt. Ich sage nicht, was. Es war das Richtige.' },
  { id: 'n40', von: 'Kurzvideos', app: 'kurzvideos', ab: '03-18', bis: '03-25', teil: 2, text: 'Wahlplakat fällt auf Wahlplakat. Beide unverletzt.' },
  { id: 'n43', von: 'Mama', app: 'nachrichten', ab: '03-21', bis: '03-23', teil: 1, amt: ['regierung'], text: 'Frau Lehmann von nebenan sagt, du bist jetzt in der Regierung. Kannst du etwas wegen der Mülltonnen machen?', antworten: [{ t: 'Das ist Sache der Stadt, Mama.', r: 'Das habe ich ihr gesagt. Sie hat gelacht.' }, { t: 'Ich kümmere mich.', r: 'Sie erzählt es schon im ganzen Haus.', w: { beliebt: 2, akku: -2 } }] },
  { id: 'n44', von: 'Fahrdienst', app: 'nachrichten', ab: '03-21', bis: '03-25', teil: 2, amt: ['regierung'], text: 'Ihr Dienstwagen steht bereit. Es ist ein Fahrrad. Der Haushalt ist noch vorläufig.' },
  { id: 'n45', von: 'Fraktion', app: 'nachrichten', ab: '03-21', bis: '03-25', teil: 1, amt: ['opposition'], text: 'Wir sind jetzt offiziell dagegen. Wogegen, besprechen wir um 16 Uhr.', antworten: [{ t: 'Ich bringe Kuchen mit.', r: 'Dagegen ist niemand.', w: { beliebt: 2 } }, { t: 'Vielleicht erst lesen, dann dagegen sein?', r: 'Neuer Mensch, neue Ideen.' }] },
  { id: 'n46', von: 'Buchhaltung', app: 'nachrichten', ab: '03-21', bis: '03-25', teil: 2, amt: ['beratung'], text: 'Für Ihre Rechnung brauchen wir Formular 7b. Formular 7b gibt es nur gegen Rechnung.' },
  { id: 'n47', von: 'Praktikant', app: 'nachrichten', ab: '03-23', bis: '03-25', teil: 0, amt: ['regierung', 'opposition', 'beratung'], text: 'Ich habe dein Türschild bestellt. Es ist aus Versehen eine Gedenktafel geworden.', antworten: [{ t: 'Aufhängen. Man weiß ja nie.', r: 'Hängt! Das Datum habe ich offen gelassen.', w: { akku: 3 } }, { t: 'Bitte umtauschen.', r: 'Der Steinmetz sagt, das hat noch nie jemand gewollt.' }] },
  { id: 'n41', von: 'Praktikant', app: 'nachrichten', ab: '03-25', bis: '03-25', teil: 0, text: 'Ich habe für Sonntag zwei Reden geschrieben: „Wir haben gewonnen“ und „Wir haben auch gewonnen“.' },
  { id: 'n42', von: 'Zu Hause', app: 'nachrichten', ab: '03-25', bis: '03-25', teil: 3, text: 'Sonntag Wahlabend. Ich mache Schnittchen. Du machst das Handy aus. Deal?', antworten: [{ t: 'Deal.', r: 'Ich habe das jetzt schriftlich.', w: { nah: 8 } }, { t: 'Halb aus?', r: 'Es gibt halbe Schnittchen.' }] },
];

export const ereignisse: Ereignis[] = [
  { id: 'start', tag: '02-28', titel: 'Noch vier Wochen', text: 'Am 20. März wählt Sachsen-Anhalt, am 27. März Baden-Württemberg. Du hast kein Amt, aber ein Handy, Beine und eine Meinung. Mal sehen, wie weit man damit kommt.' },
  { id: 'beben', tag: '03-11', titel: 'Japan', text: 'Vor der Ostküste Japans hat die Erde gebebt. Eine Flutwelle hat ganze Städte getroffen. Im Kraftwerk Fukushima Daiichi fällt die Kühlung aus.', still: true, quelle: 'bt' },
  { id: 'moratorium', tag: '03-14', titel: 'Die Antwort aus Berlin', text: '', quelle: 'wiki' },
  { id: 'wahlst', tag: '03-21', titel: 'Sachsen-Anhalt hat gewählt', text: '', quelle: 'wahlst' },
];

export const quellen: Quelle[] = [
  { id: 'l-arbeit', herausgeber: 'Statistisches Landesamt Sachsen-Anhalt', titel: 'Arbeitsmarkt 2011, Tabelle 2: Arbeitslosenquoten nach Bundesländern', datum: 'Jahr 2011', link: 'https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/STHeft_derivate_00000173/6A605_2011.pdf', abruf: '27.12.2026' },
  { id: 'l-armut', herausgeber: 'bpb, Daten des Statistischen Bundesamtes', titel: 'Armutsgefährdungsquoten nach Bundesländern, Bundesmedian', datum: 'Jahr 2011', link: 'https://www.bpb.de/system/files/dokument_pdf/05%20Armut%20nach%20Bundeslaendern.pdf', abruf: '27.12.2026' },
  { id: 'l-co2', herausgeber: 'Statistikportal der Länder', titel: 'Energiebedingte CO₂-Emissionen pro Person nach Bundesländern', datum: 'Jahr 2010', link: 'https://www.statistikportal.de/de/ugrdl/ergebnisse/gase/co2', abruf: '27.12.2026' },
  { id: 'l-eeg', herausgeber: 'Bundesnetzagentur', titel: 'EEG-Statistikbericht 2010, Tabelle 1: installierte Leistung', datum: '31.12.2010', link: 'https://epflicht.ulb.uni-bonn.de/download/pdf/137998', abruf: '27.12.2026' },
  { id: 'l-regierung', herausgeber: 'Wikipedia, je Landtagswahl', titel: 'Regierungsbildung nach der letzten Wahl vor März 2011', datum: 'laufend', link: 'https://de.wikipedia.org/wiki/Landtagswahl', abruf: '27.12.2026' },
  { id: 'k-fluege', herausgeber: 'Statistisches Bundesamt (Destatis)', titel: 'Wirtschaft und Statistik, Mai 2011: Gewerblicher Luftverkehr 2010, Tabelle 5', datum: 'Jahr 2010', link: 'https://www.destatis.de/DE/Methoden/WISTA-Wirtschaft-und-Statistik/2011/05/gewerb-luftverkehr-2010-052011.pdf?__blob=publicationFile', abruf: '28.12.2026' },
  { id: 'k-zuege', herausgeber: 'Eisenbahn-Kurier', titel: 'Vorschau auf den Fernfahrplan 2011', datum: '2011', link: 'https://www.eisenbahn-kurier.de/images/stories/aktuell-heft-bilder/hefte-ek/2011-01/fernfahrplan2011langfassung.pdf', abruf: '28.12.2026' },
  { id: 'k-pendler', herausgeber: '© Statistik der Bundesagentur für Arbeit', titel: 'Pendlerverflechtungen der Bundesländer, 30.06.2013', datum: '30.06.2013', link: 'https://statistik.arbeitsagentur.de/', abruf: '28.12.2026' },
  { id: 'k-kraftwerke', herausgeber: 'Global Power Plant Database (WRI)', titel: 'Kraftwerke mit Standort und Leistung', datum: 'laufend', link: 'https://github.com/wri/global-power-plant-database', abruf: '28.12.2026' },
  { id: 'bt', herausgeber: 'Deutscher Bundestag', titel: 'Kalenderblatt zum Atomausstieg', datum: '2012', link: 'https://www.bundestag.de/dokumente/textarchiv/2012/38640342_kw16_kalender_atomaustieg-208324', abruf: '27.12.2026' },
  { id: 'wiki', herausgeber: 'Wikipedia', titel: 'Atomausstieg', datum: 'laufend', link: 'https://de.wikipedia.org/wiki/Atomausstieg', abruf: '27.12.2026' },
  { id: 'wahlst', herausgeber: 'Wahlrecht.de', titel: 'Umfragen und Ergebnis Sachsen-Anhalt', datum: '2011', link: 'https://www.wahlrecht.de/umfragen/landtage/sachsen-anhalt.htm', abruf: '27.12.2026' },
  { id: 'wahlbw', herausgeber: 'Wahlrecht.de', titel: 'Umfragen und Ergebnis Baden-Württemberg', datum: '2011', link: 'https://www.wahlrecht.de/umfragen/landtage/baden-wuerttemberg.htm', abruf: '27.12.2026' },
  { id: 'demokratie', herausgeber: 'Our World in Data, Daten von V-Dem', titel: 'Liberal democracy index', datum: 'laufend', link: 'https://ourworldindata.org/grapher/liberal-democracy-index', abruf: '27.12.2026' },
  { id: 'luft', herausgeber: 'Umweltbundesamt', titel: 'Jahresbilanzen Stickstoffdioxid, dazu Indikator Feinstaub', datum: 'laufend', link: 'https://www.umweltbundesamt.de/node/47333', abruf: '27.12.2026' },
  { id: 'klima', herausgeber: 'Umweltbundesamt', titel: 'Treibhausgas-Emissionen in Deutschland', datum: 'laufend', link: 'https://www.umweltbundesamt.de/daten/klima/treibhausgas-emissionen-in-deutschland', abruf: '27.12.2026' },
  { id: 'wohlstand', herausgeber: 'UNDP', titel: 'Human Development Report, HDI Trends', datum: '2026', link: 'https://hdr.undp.org/sites/default/files/2026_HDR/HDR26_Statistical_Annex_HDI_Trends_Table.pdf', abruf: '27.12.2026' },
  { id: 'finanzen', herausgeber: 'Bundesministerium der Finanzen', titel: 'Entwicklung des Bundeshaushalts', datum: 'Januar 2017', link: 'https://www.bundesfinanzministerium.de/Monatsberichte/2017/01/Inhalte/Kapitel-6-Statistiken/6-1-08-gesamtuebersicht-entwicklung-bundeshaushalt.html', abruf: '27.12.2026' },
  { id: 'waerme', herausgeber: 'Met Office', titel: 'HadCRUT5, Mittel über zehn Jahre, selbst gerechnet', datum: 'laufend', link: 'https://www.metoffice.gov.uk/hadobs/hadcrut5/', abruf: '27.12.2026' },
  { id: 'kopf', herausgeber: 'Our World in Data', titel: 'CO₂ emissions per capita', datum: 'laufend', link: 'https://ourworldindata.org/grapher/co-emissions-per-capita', abruf: '27.12.2026' },
];
