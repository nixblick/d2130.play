<script lang="ts">
  import { lager } from './lager.svelte';
  import { mio, mrd } from './namen';
  import { waage } from '../regeln/zukunft';
  import type { JZ } from '../regeln/jahr-kern';
  import type { EtatEbene } from '../regeln/jahr-typen';
  /** Rein, raus, fehlt: der ganze Haushalt in drei Zahlen. `danach` ist der Stand mit deiner Vorlage */
  let { ebene, danach = null }: { ebene: EtatEbene; danach?: JZ | null } = $props();
  const e = $derived(lager.reg.etats[ebene]);
  const w = $derived(waage(danach ?? lager.jahr!, lager.reg, ebene));
  const fehlt = $derived(w.raus - w.rein);
  const breit = (n: number) => `${(n / Math.max(w.rein, w.raus)) * 100}%`;
</script>

<div class={['waage', { probe: danach }]} aria-label="Einnahmen und Ausgaben">
  <div class="z"><span>Rein</span><i class="rein" style:width={breit(w.rein)}></i><b>{mrd(w.rein)}</b></div>
  <div class="z"><span>Raus</span><i class="raus" style:width={breit(w.raus)}></i><b>{mrd(w.raus)}</b></div>
  <div class="drei">
    <p><small>{fehlt > 0 ? 'Fehlt' : fehlt < 0 ? 'Bleibt übrig' : 'Geht auf'}</small><b class={fehlt > 0 ? 'schlecht' : fehlt < 0 ? 'gut' : ''}>{mio(Math.abs(fehlt))}</b></p>
    <p><small>{w.neu < 0 ? 'Schulden abbezahlt' : 'Neue Schulden'}</small><b class={w.neu < 0 ? 'gut' : ''}>{mio(Math.abs(w.neu))}</b></p>
    {#if w.offen}<p><small>{w.offen < 0 ? 'Noch nicht bezahlt' : 'Liegt in der Kasse'}</small><b class={w.offen < 0 ? 'schlecht' : w.offen > 0 ? 'gut' : ''}>{mio(Math.abs(w.offen))}</b></p>{/if}
    <p><small>Alte Schulden</small><b>{mrd(e.schulden.stand)}</b></p>
  </div>
</div>

<style>
  .waage { background: var(--holz); padding: 0.8rem 1rem 0.7rem; border-radius: 3px; margin-top: 0.5rem; }
  .probe { box-shadow: inset 0 0 0 3px #f2c30f; }
  .z { display: grid; grid-template-columns: 3rem minmax(0, 1fr) auto; gap: 0.7rem; align-items: center; margin-bottom: 0.3rem; font-weight: 600; }
  .z i { height: 1.3rem; transition: width 0.4s; }
  .z b { white-space: nowrap; }
  .rein { background: var(--gruen); }
  .raus { background: var(--geld); }
  .drei { display: grid; grid-template-columns: repeat(auto-fit, minmax(8rem, 1fr)); gap: 0.4rem 1rem; margin-top: 0.6rem; }
  .drei p { line-height: 1.2; margin: 0; }
  .drei small { display: block; color: var(--leise); font-weight: 600; }
  .drei b { font-size: 1.2rem; white-space: nowrap; }
  .gut { color: #1f6b3e; }
  .schlecht { color: #b02d17; }
</style>
