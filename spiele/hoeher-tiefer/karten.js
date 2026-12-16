// Selbst gezeichnete Spielkarten (auch von „21“ genutzt). Karte = 0…51: Farbe = ⌊k/13⌋, Rang = k % 13
// (0 = Zwei … 8 = Zehn, 9 = Bube, 10 = Dame, 11 = König, 12 = Ass).
import { h, s } from '../../kern/dom.js';

export const FARB_NAMEN = Object.freeze(['Herz', 'Karo', 'Pik', 'Kreuz']);
export const RANG_KURZ = Object.freeze(['2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'D', 'K', 'A']);
const RANG_NAMEN = ['Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun', 'Zehn', 'Bube', 'Dame', 'König', 'Ass'];

// viewBox 0 0 10 10: Herz, Karo, Pik, Kreuz – die Form unterscheidet die Farben, nicht nur die Tönung
const FORMEN = [
  'M5 9.3C1.6 6.6.6 5 .6 3.4A2.5 2.5 0 0 1 5 2.2 2.5 2.5 0 0 1 9.4 3.4C9.4 5 8.4 6.6 5 9.3Z',
  'M5 .5 8.7 5 5 9.5 1.3 5Z',
  'M5 .6C8.6 3.3 9.4 4.6 9.4 5.9A2.1 2.1 0 0 1 5.6 7.1C5.7 8.2 6.1 8.8 7 9.4H3C3.9 8.8 4.3 8.2 4.4 7.1A2.1 2.1 0 0 1 .6 5.9C.6 4.6 1.4 3.3 5 .6Z',
  'M5 .7a2 2 0 0 1 1.3 3.5A2.1 2.1 0 1 1 7.5 8 2 2 0 0 1 5.7 7C5.8 8.2 6.2 8.9 7 9.4H3C3.8 8.9 4.2 8.2 4.3 7A2 2 0 0 1 2.5 8 2.1 2.1 0 1 1 3.7 4.2 2 2 0 0 1 5 .7Z',
];

export const rang = (k) => k % 13;
export const farbe = (k) => Math.floor(k / 13);
export const kartenName = (k) => `${FARB_NAMEN[farbe(k)]} ${RANG_NAMEN[rang(k)]}`;

/** Frisch gemischtes Blatt aus 52 Karten */
export const mischeBlatt = (zufall) => zufall.mische(Array.from({ length: 52 }, (_, i) => i));

/** Genau die 52 Karten, jede einmal? (Prüfung gespeicherter Stände) */
export const istBlatt = (d) => Array.isArray(d) && d.length === 52
  && d.every((k) => Number.isInteger(k) && k >= 0 && k < 52) && new Set(d).size === 52;

const zeichen = (f, klasse) => s('svg', { viewBox: '0 0 10 10', class: klasse, 'aria-hidden': 'true' }, s('path', { d: FORMEN[f] }));

/** Karte als Element; k = null → verdeckt */
export function karteEl(k, { klasse = '' } = {}) {
  if (k === null) return h('div', { class: `ht-karte ht-verdeckt ${klasse}`.trim(), role: 'img', 'aria-label': 'Verdeckte Karte' });
  const f = farbe(k);
  return h('div', { class: `ht-karte ${f < 2 ? 'ht-rot' : 'ht-schwarz'} ${klasse}`.trim(), role: 'img', 'aria-label': kartenName(k) },
    h('span', { class: 'ht-ecke' }, h('span', { text: RANG_KURZ[rang(k)] }), zeichen(f, 'ht-sym')),
    zeichen(f, 'ht-gross'));
}
