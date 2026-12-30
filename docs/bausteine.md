# Bausteine: abschalten statt löschen

Stand 28.12.2026 · Vorgabe des Auftraggebers: Der Code bleibt in Bausteinen. Was nicht gefällt, wird abgeschaltet, nicht gelöscht, und hier steht, warum.

**So geht es**
- Für alle: in `src/bausteine.ts` `an` auf `false` setzen.
- Nur für dich: Menü, Einstellungen, „Zum Ausprobieren“.
- Bausteine ändern nur die Anzeige, nie die Regeln. Ein Spielstand gilt mit und ohne sie. `jahr2011` schaltet nur den Einstieg in ein zweites Spiel mit eigenen Spielständen.
- `npm run verify` spielt immer beide Seiten durch, also auch alles, was abgeschaltet ist. So geht ungenutzter Code nicht kaputt.

| Baustein | An | Mit | Ohne (bisher) | Vorbild | Seit |
|---|---|---|---|---|---|
| `landkarte` | ja | Karte ohne Tisch: flächentreu, mit Nachbarn und Meer, Deutschland so groß wie möglich. Eine Uhr läuft, beim Lesen langsam, zwischen den Terminen im Raffer, nachts wechselt das Datum. Plan und Tageslauf stehen in einer Leiste, das Gespräch rechts neben dem Ort. Mit „Weniger Bewegung“ oder „sparsam“ springt die Uhr | Basteltisch mit schräger oder gerader Kamera, Plan ohne Tageslauf, Uhr nur als Zahl. Nur hier wirken `gerade` und die drei Stofffahnen | Wunsch des Auftraggebers: den Tag erleben, kein Tisch, saubere Karte | 28.12.2026 |
| `danach` | ja | An der Antwort steht nur, was sie dich selbst kostet oder dir bringt. Was sie im Land bewirkt, siehst du danach | Alle Pfeile stehen schon an der Antwort | Democracy 4: Ergebnis eines Dilemmas nach der Wahl. Social Democracy: sichtbare Kosten | 28.12.2026 |
| `nadeln` | ja | Je Ort eine Stecknadel, bei mehreren Fragen mit Zahl. Ein Klick zeigt sie, ein zweiter legt eine in den Plan | Nadeln sind nur Zeichen | GTA, WoW: Zeichen auf der Karte sind anklickbar | 28.12.2026 |
| `tischblick` | ja | Nach der Antwort rückt der Dialog nach unten, Zettel und Plan treten zurück, am Ort stehen Figuren und Folge | Dialog bleibt in der Mitte, der Tisch ist abgedunkelt | SimCity (2013): Folgen auf der Stadt statt in Tabellen | 28.12.2026 |
| `einstieg` | ja | Beim ersten Spiel kommen Länder, Karte und Handy am zweiten Tag dazu, Wirklichkeit und Rollenwechsel am dritten (zügig: alles am zweiten) | Alles ist sofort da | Papers, Please: am ersten Tag eine Regel, dann jeden Tag mehr | 28.12.2026 |
| `gerade` | ja | Die Karte hat überall denselben Maßstab, der Blick auf ganz Deutschland ist etwas steiler | Schräge Kamera, der Norden wird nach hinten kleiner | Wunsch des Auftraggebers: Schleswig-Holstein soll nicht kleiner wirken als Bayern | 28.12.2026 |
| `farbfahnen` | ja | An jedem Fähnchen ein Streifen je Regierungspartei, in Berlin die des Bundes. Nach einer Wahl wechselt er | Schilder ohne Farbe, die drei Stofffahnen nur in der Farbe der ersten Partei | Wunsch des Auftraggebers | 28.12.2026 |
| `adenauerbus` | ja | Vom 14.04. bis 25.10.2011 fährt der Adenauer-Bus nach festem Fahrplan über die Landschaftskarte, im Dunkeln mit Scheinwerfern, festgesetzt mit Blaulicht. Antippen zeigt, wohin er will. Im Spieljahr schreibt die Fahrerin dazu neunmal ins Handy (`src/inhalte/buspost.ts`), ohne jede Wirkung. Nur bei eingeschalteter `landkarte`, nicht in der „Wirklichkeit“ und nicht an stillen Tagen | Kein Bus auf der Karte, keine Post von der Fahrerin und keine Fragen zum Bus | Wunsch des Auftraggebers, `adenauer-bus.md` | 28.12.2026 |
| `jahr2011` | ja | Auf der Startseite stehen zwei Spiele: „Das ganze Jahr 2011“ (im Bund mitregieren oder Opposition machen, Haushalt, Steuern, Subventionen, Koalition bis zum Bruch und zur Neuwahl) und der Testmonat. Jedes sichert auf seinen eigenen Platz | Startseite wie vorher, nur der Testmonat. Ein Spielstand des Jahres lässt sich trotzdem aus einer Datei laden | Wunsch des Auftraggebers, `jahr-2011-bau.md` | 28.12.2026 |
| `leute` | ja | Mama, Oma, Schatz, die Kleine und Freunde stehen mit Namen auf der Tagesleiste. Wer heute etwas mit dir vorhat, winkt und sagt es, ein Klick verabredet euch. Sie sehen dir an, wenn ihr euch zu selten trefft, und schlafen nachts. Umbenennen in den Einstellungen. Nur mit `landkarte` | Nach einer Antwort stehen neun namenlose Figuren im Kreis um den Ort | Wunsch des Auftraggebers | 30.12.2026 |
| `laden` | ja | Nachts füllt sich ein großer Akku langsam bis zum Wert am Morgen, auch oben und am Handy. Abends steht schon da, bis wohin | Der Akku springt am Morgen auf den neuen Wert | Rückmeldung eines Testers, d2130.play Nr. 5 | 30.12.2026 |

**Einfach oder alles** ist kein Baustein, sondern eine Einstellung des Spielers: `einfach-spielen.md`.

**Neuer Baustein:** Eintrag in `src/bausteine.ts`, im Code `lager.baustein('name')` abfragen, den alten Weg stehen lassen, Zeile hier ergänzen, Probe im Browserlauf für beide Seiten.

## Geparkt, noch nie gebaut
| Was | Warum | Liegt in |
|---|---|---|
| 2027 bis 2130, Rolle als KI, Teammodus | Erst einmal nur bis 2026 (Auftraggeber, 28.12.2026) | `konzept.md`, `rechenkern.md` |
