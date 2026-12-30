# d2130 (Arbeitsname)

Ein politisches Aufbauspiel über Deutschland, gespielt auf einem Basteltisch. Wer entscheidet wie in echt, bekommt das echte Ergebnis. Wer anders entscheidet, sieht, was es gekostet hätte.

**Spielbar ist der Testmonat:** 28. Februar bis 27. März 2011, mit zwei Landtagswahlen. Alle Texte sind Probetexte. Den Link zum Spielen im Browser findest du oben rechts auf dieser Seite. Gemacht für den PC, nicht fürs Handy.

**Lob und Kritik:** im Spiel auf den gelben Zettel „Das nervt / Das ist gut“ klicken. Ein Satz reicht, ein Konto brauchst du nicht. Dein Text landet hier als [Eintrag](../../issues), ohne deinen Namen. Das Bildschirmfoto kannst du abwählen, es ist nicht öffentlich.

**Ab 12 Jahren** (Einstufung durch den Anbieter): politische Themen, echtes Reaktorunglück. Keine Käufe, keine Werbung, kein Chat.

## Selbst starten
Du brauchst [Node.js](https://nodejs.org) ab Version 22 und einen Browser mit WebGL.
```
npm install
npm run spielen
```
Dann http://127.0.0.1:5130 öffnen. Das Spiel lädt nichts aus dem Netz nach, Spielstände bleiben in deinem Browser. Verschickt wird nur ein Zettel, und nur, wenn du ihn abschickst. Wohin, sagt beim Bauen `VITE_ZETTEL`, ohne diese Angabe wird der Zettel eine Datei.

## Prüfen
`npm run typecheck` und `npm test`. Das Spiel im Browser durchspielen: `npm run build && npm run durchspielen` (braucht Chromium, Pfad in `CHROMIUM`).

## Aufbau
| Ordner | Inhalt |
|---|---|
| `src/regeln` | Rechenkern ohne Grafik. Ein Spielstand ist nur die Liste der Handlungen |
| `src/fragen` | alle Fragen mit Antworten, Wirkungen und Quellen, fertig gebaut |
| `src/inhalte` | übrige Texte und Zahlen |
| `src/tisch` | der Basteltisch mit three.js |
| `src/ansicht` | Oberfläche mit Svelte |
| `public/karte`, `public/karte2` | fertig gebaute Karten, alt und neu |

## Wirklichkeit und Erfindung
Echte Zahlen und Ereignisse haben im Spiel eine Quelle. Die Menschen, Gespräche und Anrufe sind erfunden, die Parteien heißen im Spiel anders und lassen sich umbenennen. Die Regeln stehen in [docs/testmonat-regeln.md](docs/testmonat-regeln.md).

## Lizenzen
Der Programmcode steht unter der [AGPL-3.0](LICENSE). **Nicht darunter fallen** der Name des Spiels, die Fragen und Texte in `src/fragen` und `src/inhalte` und die gezeichneten Figuren: Du darfst sie hier spielen und lesen, alle weiteren Rechte bleiben vorbehalten.

Karte, Schriften und Bibliotheken: [docs/lizenzen.md](docs/lizenzen.md). Die Karten in `public/karte` und `public/karte2` enthalten eine aus OpenStreetMap abgeleitete Datenbank und stehen dafür unter der [ODbL](https://opendatacommons.org/licenses/odbl/).

Entwickelt wird in einem anderen Repo. Hier erscheint jede Fassung als ein Commit.
