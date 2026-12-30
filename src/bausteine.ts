/**
 * Teile des Spiels, die sich einzeln abschalten lassen. Was nicht gefällt, wird hier abgeschaltet, nicht gelöscht.
 * Warum es sie gibt und was ohne sie passiert, steht in docs/bausteine.md. Der Browserlauf prüft beide Seiten.
 * Sie ändern nur die Anzeige, nie die Regeln: Ein Spielstand gilt mit und ohne sie.
 */
export const BAUSTEINE = {
  landkarte: { an: true, name: 'Neue Landkarte mit Uhr und Tagesleiste' },
  danach: { an: true, name: 'Folgen fürs Land erst nach der Antwort zeigen' },
  nadeln: { an: true, name: 'Stecknadeln auf der Karte anklicken' },
  tischblick: { an: true, name: 'Nach der Antwort erst die Karte zeigen' },
  einstieg: { an: true, name: 'Beim ersten Spiel kommt nach und nach mehr dazu' },
  gerade: { an: true, name: 'Karte überall gleich groß, Norden wird nicht kleiner' },
  farbfahnen: { an: true, name: 'Fähnchen in den Farben der Regierung' },
  /** Schaltet nur den Einstieg auf der Startseite. Die Regeln (src/regeln/jahr*.ts) lesen den Schalter nie, ein begonnenes Jahr läuft weiter */
  jahr2011: { an: true, name: 'Das ganze Jahr 2011 mit Regierung und Haushalt' },
  leute: { an: true, name: 'Familie und Freunde stehen mit Namen an der Tagesleiste' },
  laden: { an: true, name: 'Der Akku lädt nachts sichtbar auf' },
  adenauerbus: { an: true, name: 'Der Adenauer-Bus fährt über die Karte' },
} as const;
export type Baustein = keyof typeof BAUSTEINE;

/** Baustein „einstieg“: ab welchem Spieltag was zu sehen ist, gezählt ab 0 */
export const AB_TAG = { gebiete: 1, filter: 1, handy: 1, echt: 2, rolle: 2 } as const;
export const NEU: Record<number, string> = {
  0: 'Links liegen Fragen. Leg bis zu drei davon in den Tagesplan, dann beginnt der Tag. Mehr brauchst du heute nicht.',
  1: 'Links kannst du jetzt nach Baden-Württemberg und Sachsen-Anhalt wechseln. Die Karte zeigt auf Wunsch echte Zahlen, und dein Handy kann mehr als Nachrichten.',
  2: 'Oben schaltest du zwischen deinem Versuch und der Wirklichkeit um. Und morgens kannst du die Rolle wechseln.',
};
/** Dasselbe für das ganze Jahr. Der Haushalt liegt von Anfang an offen */
export const NEU_JAHR: Record<number, string> = {
  0: 'Links liegen Fragen. Leg bis zu drei davon in den Tagesplan, dann beginnt der Tag. Oben liegt dein Geld: Dort legst du fest, wohin es jeden Monat geht. Daneben stehen Haushalt und Koalition.',
  1: 'Dein Handy kann jetzt mehr als Nachrichten, und die Karte zeigt auf Wunsch echte Zahlen oder den Ärger in den Ländern.',
  2: 'Oben schaltest du zwischen deinem Versuch und der Wirklichkeit um. Und morgens kannst du die Seite wechseln: regieren, Opposition oder kein Amt.',
};
