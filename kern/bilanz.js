// Seite „Münzbilanz“: gewonnen/verloren je Spiel und Zeitraum, Verlauf des Kontostands.
import { h, s, symbol, ladeStil } from './dom.js';
import { ICONS } from './symbole.js';
import { zeigeDialog } from './dialog.js';
import { findeSpiel } from '../spiele/registry.js';
import { mitVorzeichen } from './muenzleiste.js';

const ZEITRAEUME = [['heute', 'Heute'], ['woche', '7 Tage'], ['alles', 'Insgesamt']];
const zahl = (n) => n.toLocaleString('de-DE');

function kurve(werte) {
  if (werte.length < 2) return h('p', { class: 'leise', text: 'Der Verlauf erscheint nach zwei Runden.' });
  const min = Math.min(...werte);
  const spanne = Math.max(1, Math.max(...werte) - min);
  const punkte = werte.map((w, i) => `${(i / (werte.length - 1) * 300).toFixed(1)},${(94 - (w - min) / spanne * 88).toFixed(1)}`).join(' ');
  return s('svg', { class: 'mz-kurve', viewBox: '0 0 300 100', preserveAspectRatio: 'none', role: 'img', 'aria-label': `Verlauf des Kontostands über ${werte.length} Runden` },
    s('polyline', { points: punkte, fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'vector-effect': 'non-scaling-stroke' }));
}

export function zeigeBilanz(wurzel, app) {
  ladeStil('css/muenzen.css');
  const m = app.muenzen;
  let zeitraum = 'heute';
  const titel = h('h1', { class: 'spiel-titel', tabindex: '-1', text: 'Münzbilanz' });
  const main = h('main', { class: 'seite mz-zahlen' });
  document.title = 'Münzbilanz · Spielunterhaltung';

  function zeichne() {
    const b = m.bilanz(zeitraum);
    const k = m.kennzahlen();
    const zeile = (name, z) => h('tr', null,
      h('th', { scope: 'row', text: name }),
      h('td', { text: zahl(z.einsatz) }), h('td', { text: zahl(z.auszahlung) }), h('td', { text: mitVorzeichen(z.ergebnis) }));
    main.replaceChildren(
      h('p', null, h('strong', { class: 'mz-stand', text: `${zahl(m.stand())} Münzen` })),
      h('div', { class: 'mz-einsatz', role: 'group', 'aria-label': 'Zeitraum' }, ZEITRAEUME.map(([id, name]) => h('button', {
        type: 'button', class: `knopf klein${zeitraum === id ? ' aktiv' : ''}`, 'aria-pressed': String(zeitraum === id),
        on: { click: () => { zeitraum = id; zeichne(); } },
      }, name))),
      b.spiele.length ? h('div', { class: 'mz-tabelle-huelle' }, h('table', { class: 'tabelle' },
        h('thead', null, h('tr', null, ['Spiel', 'Gesetzt', 'Gewonnen', 'Ergebnis'].map((t) => h('th', { scope: 'col', text: t })))),
        h('tbody', null, b.spiele.map((z) => zeile(findeSpiel(z.id)?.name ?? z.id, z)), zeile('Gesamt', b.gesamt)),
      )) : h('p', { class: 'leise', text: 'In diesem Zeitraum wurde noch nicht gespielt.' }),
      h('p', { class: 'leise', text: `${zahl(b.gesamt.runden)} Runden · ${zahl(b.aufgefuellt.anzahl)}× aufgefüllt (${zahl(b.aufgefuellt.summe)} Münzen, zählt nicht als Gewinn)` }),
      h('p', { class: 'leise', text: `Größter Gewinn ${zahl(k.groessterGewinn)} · größter Verlust ${zahl(k.groessterVerlust)} (insgesamt)` }),
      kurve(m.verlauf()),
      h('button', {
        type: 'button', class: 'knopf',
        on: {
          click: async () => {
            const ja = await zeigeDialog({
              titel: 'Bilanz zurücksetzen?',
              inhalt: h('p', { text: 'Alle Auswertungen werden gelöscht. Der Kontostand bleibt.' }),
              knoepfe: [{ text: 'Zurücksetzen', wert: true, primaer: true }, { text: 'Abbrechen', wert: false }],
            });
            if (ja) { m.zuruecksetzen(); zeichne(); }
          },
        },
      }, 'Bilanz zurücksetzen'),
      h('p', { class: 'leise', text: 'Reine Spielmünzen: nichts zu kaufen, nichts auszuzahlen.' }),
    );
  }
  zeichne();
  wurzel.replaceChildren(
    h('header', { class: 'kopfleiste' },
      h('a', { class: 'knopf symbol-knopf', href: '#/', title: 'Zur Übersicht', 'aria-label': 'Zur Übersicht' }, symbol(ICONS.zurueck)),
      titel),
    main);
  return { fokus: titel, verlasse() {} };
}
