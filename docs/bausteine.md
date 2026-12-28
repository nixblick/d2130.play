# Bausteine: abschalten statt löschen

Stand 28.12.2026 · Vorgabe des Auftraggebers: Der Code bleibt in Bausteinen. Was nicht gefällt, wird abgeschaltet, nicht gelöscht, und hier steht, warum.

**So geht es**
- Für alle: in `src/bausteine.ts` `an` auf `false` setzen.
- Nur für dich: Menü, Einstellungen, „Zum Ausprobieren“.
- Bausteine ändern nur die Anzeige, nie die Regeln. Ein Spielstand gilt mit und ohne sie.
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
| `adenauerbus` | ja | Vom 14.04. bis 25.10.2011 fährt der Adenauer-Bus nach festem Fahrplan über die Landschaftskarte, im Dunkeln mit Scheinwerfern, festgesetzt mit Blaulicht. Antippen zeigt, wohin er will. Nur bei eingeschalteter `landkarte`, nicht in der „Wirklichkeit“ und nicht an stillen Tagen | Kein Bus auf der Karte | Wunsch des Auftraggebers, `adenauer-bus.md` | 28.12.2026 |

**Neuer Baustein:** Eintrag in `src/bausteine.ts`, im Code `lager.baustein('name')` abfragen, den alten Weg stehen lassen, Zeile hier ergänzen, Probe im Browserlauf für beide Seiten.

## Geparkt, noch nie gebaut
| Was | Warum | Liegt in |
|---|---|---|
| 2027 bis 2130, Rolle als KI, Teammodus | Erst einmal nur bis 2026 (Auftraggeber, 28.12.2026) | `konzept.md`, `rechenkern.md` |
