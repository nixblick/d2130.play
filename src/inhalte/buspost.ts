import type { Nachricht, Tempo } from '../regeln/typen';

/**
 * Baustein „adenauerbus“: was die Busfahrerin im Spieljahr schreibt. Alles SPIELANNAHME, den Bus gibt es erst seit 2025.
 * Zu vier Nachrichten gibt es links auch eine Frage (`frage`). Eine Antwort mit `wie` erledigt sie gleich mit, eine mit `hin` kündigt den Besuch nur an. Die Zeiträume passen zum Fahrplan in bus.ts, damit Karte und Handy dasselbe sagen.
 * Der Abschied muss vor dem 04.11. gelesen sein, deshalb kommt er in den schnelleren Tempi schon am Abend des 21.10.
 */
const FAHRERIN = 'Fahrerin (Blauer Bus)';
const m = (id: string, ab: string, bis: string, teil: Nachricht['teil'], text: string, ...antworten: [string, string][]): Nachricht =>
  ({ id: 'bus-' + id, von: FAHRERIN, app: 'nachrichten', text, ab, bis, teil, antworten: antworten.map(([t, r]) => ({ t, r })) });
const abschied = (id: string, ab: string, bis: string, teil: Nachricht['teil'], tempo: Tempo[]): Nachricht => ({ ...m(id, ab, bis, teil,
  'Letzter Halt vorbei, Tank halb voll. Wir rollen zurück nach vorn. Kein Verbot heute. Aber gefragt haben wir laut.',
  ['Und hat es sich gelohnt, vierzehn Jahre zu früh zu kommen?', 'Vierzehn Jahre zu früh war immer noch zu spät. Passt auf den Laden auf.'],
  ['Bleibt am besten, wo ihr herkommt.', 'Keine Sorge. Irgendwann kommen wir ja von selbst wieder vorbei.'],
  ['Noch ein Tipp für die nächsten Jahre?', 'Zuhören, wenn jemand früh warnt. Nummer wird jetzt abgeschaltet.']), tempo });
/** Welche Antwort der Frage links entspricht, je Antwort in derselben Reihenfolge. null: Dafür muss man hin */
const zu = (n: Nachricht, frage: string, ...wie: (string[] | null)[]): Nachricht => ({ ...n, frage, antworten: n.antworten!.map((a, i) => ({ ...a, ...(wie[i] ? { wie: wie[i]! } : { hin: true as const }) })) });
export const buspost: Nachricht[] = [
  { ...m('0', '03-03', '03-10', 1, 'Falsch abgebogen, vierzehn Jahre zu früh. Blauer Bus, gute Boxen, selbes Problem. Sehen uns im April. Bitte keine Fragen nach später.',
    ['Wer ist da? Verwählt?', 'Nicht verwählt. Nur falsch datiert. Bis Magdeburg.'],
    ['Vierzehn Jahre zu früh? Was passiert denn 2025?', 'Kein Netz. Merkwürdig.'],
    ['Nummer stummschalten und ignorieren.', '(Keine Antwort. Zwei Minuten später blinkt kurz „Zugestellt“, dann Ruhe.)']), von: 'Unbekannte Nummer' },
  zu(m('1', '04-14', '04-14', 1, 'Stehen vor der Halle in Magdeburg. Kühlerschlauch durch. Zufahrt ist dicht, Polizei freundlich, Abschlepper unterwegs. Kennst du wen?',
    ['Keinen Namen am Telefon. Ich schicke wen mit Werkzeug.', 'Klingt vernünftig. Wir stehen da, wo es blau blinkt.'],
    ['Ich komme offen vorbei. Sollen alle sehen.', 'Bring eine Jacke mit. Der Wind ist hier frostig.'],
    ['Zufahrten blockiert man nicht. Macht Platz.', 'Würden wir ja. Ohne Schlauch fährt er nur bergab.']), 'a01', ['werkstatt'], null, ['versammlungsrecht', 'vorbeigehen']),
  // Auf der Karte geht es von Magdeburg nach Hannover, also nach Westen
  m('2', '05-12', '06-05', 1, 'Übrigens: Wir waren am Ende trotzdem da. Die Boxen tragen bis auf den Parkplatz. Nächster Halt Richtung Westen. Keine Panik wegen neulich.',
    ['Hat es irgendetwas geändert?', 'Mindestens dreißig Leute haben zugehört. Und keiner konnte weghören.'],
    ['Bleibt bitte aus meinem Terminkalender raus.', 'Zu spät. Wir stehen schon bei deiner nächsten Fahrt am Straßenrand.'],
    ['Wie geht eigentlich die nächste Bundestagswahl aus?', 'Tut mir leid, fahre gerade durch einen Tunnel.']),
  zu(m('3', '06-06', '06-29', 1, 'Grüße vom Verwahrhof in Hannover. Sieben Punkte auf dem Zettel. Sechs gibt es am Bus gar nicht. Die siebte Schraube war wirklich lose.',
    ['Dann zieht die eine Schraube fest und wartet ab.', 'Schraube ist fest. Das Tor leider noch zu.'],
    ['Schick mir das Protokoll. Ich frage mal laut nach.', 'Kommt. Aber lass den Prüfer in Ruhe, der arbeitet sauber.'],
    ['Wer mit Sirene fährt, muss jede Prüfung aushalten.', 'Halten wir aus. Haben Thermoskannen für drei Tage.']), 'a02', ['verfahren'], null, ['strenge_regeln', 'verfahren']),
  m('4', '06-30', '07-05', 1, 'Frischer Stempel, alle vier Räder wieder auf Asphalt. Die sechs fehlenden Teile wurden auch heute nicht gefunden. Fahren nach Berlin.',
    ['Gut, dass der Rechtsweg funktioniert hat.', 'Tut er meistens. Dauert nur länger als ein Kühlerschlauch.'],
    ['Was wollt ihr im Sommer in Berlin?', 'Am Wasser parken. Die Akustik dort ist erstaunlich gut.'],
    ['Hoffentlich haltet ihr euch diesmal an die Auflagen.', 'Immer. Auf das Dezibel genau.']),
  zu(m('5', '07-06', '07-06', 1, 'Zwei Straßen vom Fluss. Soundcheck fertig, gleich redet {braun}. Weißt du, ab wie viel Dezibel es Ärger gibt?',
    ['Schau in deine Auflage. Ich gebe dir keine Tipps.', 'Schade. Dann messen wir selbst.'],
    ['Lasst das Interview laufen. Macht sie lieber inhaltlich klein.', 'Schöne Theorie. Sag Bescheid, wenn sie mal klappt.'],
    ['Bleibt genau unter der Grenze, dann kann euch niemand wegstellen.', 'Notiert. Du warst offiziell nie an diesem Telefon.']), 'a03', ['laufen_lassen'], ['pressefreiheit'], ['messgeraet']),
  m('6', '08-31', '09-18', 1, 'Alle reden über Lautstärke und Pressefreiheit. Wenigstens redet gerade niemand über unsichtbaren Protest. Fahren bald nach Südwesten.',
    ['Ihr habt der Pressefreiheit keinen Gefallen getan.', 'Das Argument nehme ich ernst. Die Ruhe davor aber auch.'],
    ['Der Clip lief überall. Mission erfüllt?', 'Mission wäre ein Verbotsantrag. Der liegt noch in keiner Schublade.'],
    ['Wann genau kommt eigentlich eure Zeit?', 'Störung in der Leitung. Melde mich aus Stuttgart.']),
  zu(m('7', '09-19', '10-25', 1, 'Eine Schüler-AG hat uns in Stuttgart auf den Hof gebeten. Sirene bleibt aus, Versprechen. Trotzdem schreiben schon zehn Eltern Briefe.',
    ['Parkt vor dem Tor. Auf dem Schulhof gehört ihr nicht hin.', 'Geht auch vor dem Tor. Die Pause finden die Schüler trotzdem.'],
    ['Macht eine echte Streitrunde draus, mit Gegenstimmen.', 'Gern. Zweites Mikrofon ist immer im Kofferraum.'],
    ['Haltet meinen Namen da raus.', 'Versprochen. Ob die Lokalzeitung sich daran hält, weiß ich nicht.']), 'a04', ['schulneutralitaet', 'hintertor'], null, ['schulautonomie']),
  abschied('8', '10-26', '11-03', 1, ['ausfuehrlich']),
  abschied('8b', '10-21', '10-25', 3, ['normal', 'zuegig']),
];

/**
 * Steht die Frage zum Bus noch links? Nicht mehr, wenn sie am Handy schon beantwortet ist (so war es in Ständen bis Fassung 8 gespeichert)
 * oder wenn er weitergefahren ist und schon das Nächste schreibt.
 */
export function busfrageOffen(id: string, z: { tag: string; tempo: Tempo; handyFertig: Record<string, number> }): boolean {
  const n = buspost.find((x) => x.frage === id);
  if (!n) return true;
  const wahl = z.handyFertig[n.id], heute = z.tag.slice(5);
  return !(wahl !== undefined && n.antworten![wahl]?.wie) && !buspost.some((x) => x.ab > n.ab && x.ab <= heute && (!x.tempo || x.tempo.includes(z.tempo)));
}
