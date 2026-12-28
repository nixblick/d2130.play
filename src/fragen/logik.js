// Die Logik der Fragen: Wer sieht wann welche Frage, und welche Antwort ist gerade wählbar?
// Diese Datei wird unverändert ins Spiel übernommen. Sie braucht nichts außer den Daten und verändert nichts.

/** Alle Antworten einer Frage mit ihrem Pfad: „e07.aus“, in der zweiten Runde „e07.aus.kohle“. */
export function pfade(frage) {
  return frage.antworten.flatMap((a) => [
    { pfad: `${frage.id}.${a.id}`, antwort: a },
    ...(a.weiter ? a.weiter.antworten.map((b) => ({ pfad: `${frage.id}.${a.id}.${b.id}`, antwort: b })) : []),
  ]);
}

/**
 * Wurde diese Antwort gegeben? „e07“ heißt: irgendeine, „e07.aus“ schließt „e07.aus.kohle“ ein.
 * „weiche:atom.aus“ fragt nach dem Ausgang, den das Spiel in lage.weichen einträgt.
 * `ohneDich`: Wer nie geantwortet hat, für den gilt die echte Antwort.
 */
export function gegeben(fragen, lage, pfad, ohneDich = false) {
  if (pfad.startsWith('weiche:')) {
    const [weiche, stellung] = pfad.slice(7).split('.');
    return lage.weichen?.[weiche] === stellung;
  }
  const id = pfad.split('.')[0];
  const passt = (war) => war === pfad || war.startsWith(pfad + '.');
  const war = lage.antworten[id];
  if (war !== undefined) return passt(war);
  if (!ohneDich) return false;
  const frage = fragen.find((f) => f.id === id);
  // Das gilt erst, wenn die Vorfrage vorbei ist. Hat jede Rolle ihre eigene echte Antwort, sind alle geschehen
  return !!frage && frage.zeit.bis < lage.tag && pfade(frage).some((p) => p.antwort.echt && passt(p.pfad));
}

export const fuerRolle = (x, rolle) => !x.fuer || x.fuer.includes(rolle);

/** Beginn der stillen Zeit, in der dieser Tag liegt, sonst undefined. Gehört nach lage.still. */
export const stillSeit = (stilletage, tag) => stilletage.find((s) => s.von <= tag && tag <= s.bis)?.von;
/** Eine Frage aus der Zeit davor, an einem stillen Tag gestellt. */
const vonVorher = (frage, lage) => !!lage.still && frage.zeit.von < lage.still;

/** Liegt die Frage heute für diese Rolle bereit? Ob sie schon beantwortet ist, entscheidet das Spiel (Feld „wieder“). */
export function kommt(fragen, frage, lage) {
  const war = (p) => gegeben(fragen, lage, p, !!frage.auch_ohne_dich);
  return (
    frage.reife !== 'entwurf' && frage.zeit.von <= lage.tag && lage.tag <= frage.zeit.bis && fuerRolle(frage, lage.rolle) &&
    (!vonVorher(frage, lage) || !!frage.stille_tage) &&
    (!frage.folgt_auf || frage.folgt_auf.some(war)) && !(frage.nicht_nach ?? []).some(war)
  );
}

/** Die Worte, die zur Vorgeschichte passen. */
export function worte(fragen, frage, lage) {
  const v = (frage.varianten ?? []).find((x) => x.nach.some((p) => gegeben(fragen, lage, p, !!frage.auch_ohne_dich)));
  return { lage: v?.lage ?? frage.person.lage, satz: v?.satz ?? frage.satz, zwischenruf: vonVorher(frage, lage) ? undefined : v?.zwischenruf ?? frage.zwischenruf };
}

/** Warum eine Frage oder Antwort mit dieser Presse-Wahl nicht geht, sonst null. */
export function presseGrund(x, presse) {
  if (x.presse === 'nur_ohne' && presse) return 'Geht nur, wenn keine Presse dabei ist';
  if (x.presse === 'nur_mit' && !presse) return 'Geht nur, wenn die Presse dabei ist';
  return null;
}

/** Warum eine Antwort gerade nicht wählbar ist, sonst null. */
export function gesperrt(antwort, lage) {
  const p = presseGrund(antwort, lage.presse);
  if (p) return p;
  if (antwort.braucht && !lage.merkmale.includes(antwort.braucht.merkmal)) return antwort.braucht.sonst;
  return null;
}

/** Welche Antworten eine Rolle überhaupt sieht. */
export const antwortenFuer = (runde, rolle) => runde.antworten.filter((a) => fuerRolle(a, rolle));
