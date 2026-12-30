<script lang="ts">
  import { lager } from './lager.svelte';
  import { datum } from './namen';
  import { sitzeVon, mehrheit } from '../regeln/jahr-wahl';
  import type { Meldung } from '../regeln/jahr-typen';
  import Halt from './Halt.svelte';
  import Quellen from './Quellen.svelte';
  /** Krach, Rückzug, Vertrauensfrage, Neuwahl, neue Koalition: was geschehen ist und was jetzt geht */
  let { m, zu }: { m: Meldung[]; zu: () => void } = $props();
  const z = $derived(lager.jahr!), j = $derived(z.jahr);
  const art = $derived(m[0]!.art), regiert = $derived(j.bund === 'regierung');
  const eigen = $derived(sitzeVon(j, m[0]!.tag, j.regiert)), noetig = $derived(mehrheit(j, m[0]!.tag));
  const TITEL = $derived({ krach: 'Krach in der Koalition', rueckzug: 'Die Koalition zerbricht', vertrauen: 'Die Vertrauensfrage', neuwahl: 'Deutschland wählt neu', koalition: 'Eine neue Regierung' }[art as 'krach']);
  const TEXT = $derived<Record<string, string[]>>({
    krach: ['Ab jetzt gibt es dort kein Ja mehr zu etwas, das diese Partei etwas kostet. Dauert der Krach an, tagt der Koalitionsausschuss, die Runde der Parteispitzen.', regiert ? 'Hilft: einen Wunsch erfüllen, eine Zusage einlösen, das Ärgernis halbieren. Schlägst du „Koalition“ auf, siehst du, wie nah der Bruch ist.' : 'Von hier aus kannst du zusehen, nachlegen oder vermitteln.'],
    rueckzug: [`Die Regierung hat noch ${eigen} Sitze, ${noetig} wären die Mehrheit. Sie bleibt im Amt, aber jedes Gesetz braucht jetzt fremde Stimmen.`, regiert ? (j.wahl ? 'Noch einmal wählen will jetzt niemand. Du kannst morgens unter „Koalition“ anderen Parteien Wünsche erfüllen und mit ihren Stimmen weiterregieren.' : 'Du kannst morgens anderen Parteien Wünsche erfüllen und mit ihren Stimmen weiterregieren, mit einer anderen Partei eine neue Koalition verhandeln oder die Vertrauensfrage stellen. Die Fragen dazu liegen in den nächsten Tagen links.') : 'Jetzt suchen alle nach einer neuen Mehrheit. Auch du.'],
    vertrauen: ['So fragt eine Regierung den Bundestag, ob er noch hinter ihr steht. Zwischen Antrag und Abstimmung müssen 48 Stunden liegen, so steht es im Grundgesetz.', `Nötig sind ${noetig} Ja. ${eigen} Sitze hat die Regierung noch, und wer verärgert ist, bleibt vielleicht draußen. Geht es schief, wird neu gewählt.`],
    neuwahl: ['Der Bundestag wird aufgelöst, gewählt wird binnen 60 Tagen danach. Bis dahin arbeitet die alte Regierung weiter, und du bist im Wahlkampf.', j.wahltag && j.wahltag > '2011-12-31' ? 'Der Wahltag liegt im neuen Jahr. Am Schluss siehst du, wie es nach den Umfragen ausgehen könnte.' : 'Den Wahlabend erlebst du noch in diesem Jahr.'],
    koalition: ['Alle Partner fangen bei null an: kein alter Krach, neuer Rückhalt. Was der frühere Partner gestrichen hat, liegt wieder auf dem Blatt.'],
  });
</script>

<p class="klein">{datum(m[0]!.tag).wochentag}, {datum(m[0]!.tag).tag} 2011</p>
<h2>{TITEL}</h2>
{#each m as x, i (i)}<p class="satz">{lager.text(x.text)}.</p>{#if art === 'krach' && x.partner && j.regiert.includes(x.partner)}<div class="halt"><Halt p={x.partner} /></div>{/if}{/each}
{#each TEXT[art] ?? [] as t (t)}<p>{t}</p>{/each}
<p class="klein">In Wirklichkeit hielt die Koalition das ganze Jahr. {#if art !== 'krach'}Die Regeln dahinter sind echt: <Quellen ids={['gg_regierung']} />{/if}</p>
<button class="knopf" onclick={zu}>Weiter</button>

<style>
  h2 { font-size: 2.1rem; line-height: 1.1; margin: 0.2rem 0 0.6rem; }
  .satz { font-size: 1.35rem; font-weight: 600; line-height: 1.28; margin: 0.4rem 0; }
  p { line-height: 1.4; margin-top: 0.45rem; }
  .halt { margin: 0.5rem 0 0.8rem; }
  .knopf { margin-top: 1.1rem; }
</style>
