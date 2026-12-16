// Walze: drei unabhängige Walzen mit gewichteten Symbolen. Ohne DOM, reines Spielgeld.

export const SYMBOLE = Object.freeze([
  { name: 'Tropfen', gewicht: 7, drei: 5 },
  { name: 'Blatt', gewicht: 5, drei: 10 },
  { name: 'Mond', gewicht: 4, drei: 20 },
  { name: 'Stern', gewicht: 3, drei: 50 },
  { name: 'Krone', gewicht: 1, drei: 200 },
].map(Object.freeze));

export const GESAMTGEWICHT = SYMBOLE.reduce((n, s) => n + s.gewicht, 0);
export const PAAR = Object.freeze({ symbol: 0, faktor: 1 });   // genau zwei Tropfen: Einsatz zurück

/** Zahl 0 … GESAMTGEWICHT−1 → Symbolnummer */
export function symbolVon(k) {
  let rest = k;
  for (let i = 0; i < SYMBOLE.length; i++) {
    rest -= SYMBOLE[i].gewicht;
    if (rest < 0) return i;
  }
  return SYMBOLE.length - 1;
}

export const drehe = (rng) => [0, 1, 2].map(() => symbolVon(rng.ganz(0, GESAMTGEWICHT - 1)));

export function faktor([a, b, c]) {
  if (a === b && b === c) return SYMBOLE[a].drei;
  return [a, b, c].filter((x) => x === PAAR.symbol).length === 2 ? PAAR.faktor : 0;
}

const EINSAETZE = [10, 25, 50, 100];
const walzenGueltig = (w) => Array.isArray(w) && w.length === 3 && w.every((n) => Number.isInteger(n) && n >= 0 && n < SYMBOLE.length);

/** Gespeicherten (nicht vertrauenswürdigen) Stand prüfen → sauberer Stand oder null */
export function ausSpeicher(roh) {
  if (!roh || typeof roh !== 'object' || !EINSAETZE.includes(roh.einsatz)) return null;
  if (typeof roh.seed !== 'string' || !roh.seed || roh.seed.length > 40) return null;
  if (!Array.isArray(roh.rng) || roh.rng.length !== 4 || !roh.rng.every((n) => Number.isInteger(n) && n >= 0 && n <= 0xffffffff)) return null;
  let letzte = null;
  if (roh.letzte !== null) {
    const l = roh.letzte;
    if (!l || !EINSAETZE.includes(l.einsatz) || !walzenGueltig(l.walzen)) return null;
    letzte = { einsatz: l.einsatz, walzen: [...l.walzen] };
  }
  return { einsatz: roh.einsatz, letzte, seed: roh.seed, rng: [...roh.rng] };
}
