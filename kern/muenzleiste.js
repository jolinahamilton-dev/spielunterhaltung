// Gemeinsame Anzeige der Spieltisch-Spiele: Kontostand, Ergebnis seit dem Öffnen, letzte Runde,
// Auffüllen und Einsatzwahl. Die Leiste ändert sich nur, wenn das Spiel es sagt – so verrät sie
// kein Ergebnis, während die Animation noch läuft.
import { h, ladeStil } from './dom.js';

export const EINSAETZE = Object.freeze([10, 25, 50, 100]);
const zahl = (n) => n.toLocaleString('de-DE');
export const mitVorzeichen = (n) => (n > 0 ? `+${zahl(n)}` : n < 0 ? `−${zahl(-n)}` : '±0');

/**
 * const leiste = erstelleMuenzLeiste(ctx, { beiAenderung });
 * leiste.element            – oben ins Spiel einhängen
 * leiste.runde(einsatz, auszahlung) – nach einer Runde: Stand + Meldung zeigen
 * leiste.aktualisiere()     – nach einem Einsatz: nur den Stand zeigen
 */
export function erstelleMuenzLeiste(ctx, { beiAenderung } = {}) {
  ladeStil('css/muenzen.css');
  let seitOeffnen = 0;
  const stand = h('strong', { class: 'mz-stand' });
  const bilanz = h('span', { class: 'mz-sitzung leise' });
  const meldung = h('p', { class: 'mz-meldung', role: 'status', 'aria-live': 'polite' });
  const auffuellen = h('button', {
    type: 'button', class: 'knopf klein', hidden: true,
    on: { click: () => { if (ctx.muenzen.auffuellen()) { aktualisiere(); beiAenderung?.(); } } },
  }, 'Münzen auffüllen');
  const element = h('div', { class: 'mz-leiste' },
    h('div', { class: 'mz-zeile' }, stand, bilanz, h('a', { class: 'mz-link', href: '#/bilanz' }, 'Bilanz')),
    meldung, auffuellen);

  function aktualisiere() {
    stand.textContent = `${zahl(ctx.muenzen.stand())} Münzen`;
    bilanz.textContent = `seit dem Öffnen ${mitVorzeichen(seitOeffnen)}`;
    auffuellen.hidden = !ctx.muenzen.kannAuffuellen();
  }
  function runde(einsatz, auszahlung) {
    const netto = auszahlung - einsatz;
    seitOeffnen += netto;
    meldung.textContent = netto > 0 ? `Gewonnen: ${mitVorzeichen(netto)} Münzen`
      : netto < 0 ? `Verloren: ${mitVorzeichen(netto)} Münzen` : 'Einsatz zurück';
    aktualisiere();
  }
  aktualisiere();
  return { element, aktualisiere, runde };
}

/** Einsatz wählen (Segment-Knöpfe). → { element, wert(), aktualisiere(), sperre(bool) } */
export function erstelleEinsatzWahl(ctx, { werte = EINSAETZE, aktuell, aendern } = {}) {
  ladeStil('css/muenzen.css');
  let wert = werte.includes(aktuell) ? aktuell : werte[0];
  let gesperrt = false;
  const knoepfe = werte.map((n) => h('button', {
    type: 'button', class: 'knopf klein',
    on: { click: () => { if (gesperrt) return; wert = n; aktualisiere(); aendern?.(n); } },
  }, String(n)));
  const element = h('div', { class: 'mz-einsatz', role: 'group', 'aria-label': 'Einsatz' },
    h('span', { class: 'leise' }, 'Einsatz'), knoepfe);
  function aktualisiere() {
    knoepfe.forEach((k, i) => {
      k.classList.toggle('aktiv', werte[i] === wert);
      k.setAttribute('aria-pressed', String(werte[i] === wert));
      k.disabled = gesperrt;
    });
  }
  aktualisiere();
  return { element, wert: () => wert, aktualisiere, sperre(b) { gesperrt = b; aktualisiere(); } };
}
