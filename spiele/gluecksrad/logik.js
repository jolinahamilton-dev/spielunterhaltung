// Glücksrad: 25 gleich große Segmente, vier Farben. Ohne DOM, reines Spielgeld.

/** farbe = Nummer der Spielfarbe, faktor = Vielfaches des Einsatzes (Einsatz eingeschlossen) */
export const FARBEN = Object.freeze([
  { name: 'Blau', farbe: 5, anzahl: 12, faktor: 2 },
  { name: 'Orange', farbe: 1, anzahl: 8, faktor: 3 },
  { name: 'Grün', farbe: 3, anzahl: 4, faktor: 6 },
  { name: 'Violett', farbe: 6, anzahl: 1, faktor: 24 },
].map(Object.freeze));

// Reihenfolge im Uhrzeigersinn (Index in FARBEN); Blau liegt auf jeder zweiten Stelle
export const RAD = Object.freeze([1, 0, 2, 0, 1, 0, 1, 0, 2, 0, 1, 0, 3, 0, 1, 0, 2, 0, 1, 0, 1, 0, 2, 0, 1]);

export const drehe = (rng) => rng.ganz(0, RAD.length - 1);
export const faktor = (wahl, segment) => (RAD[segment] === wahl ? FARBEN[wahl].faktor : 0);

const EINSAETZE = [10, 25, 50, 100];
const index = (n, laenge) => Number.isInteger(n) && n >= 0 && n < laenge;

/** Gespeicherten (nicht vertrauenswürdigen) Stand prüfen → sauberer Stand oder null */
export function ausSpeicher(roh) {
  if (!roh || typeof roh !== 'object' || !EINSAETZE.includes(roh.einsatz) || !index(roh.farbe, FARBEN.length)) return null;
  if (typeof roh.seed !== 'string' || !roh.seed || roh.seed.length > 40) return null;
  if (!Array.isArray(roh.rng) || roh.rng.length !== 4 || !roh.rng.every((n) => Number.isInteger(n) && n >= 0 && n <= 0xffffffff)) return null;
  let letzte = null;
  if (roh.letzte !== null) {
    const l = roh.letzte;
    if (!l || !EINSAETZE.includes(l.einsatz) || !index(l.farbe, FARBEN.length) || !index(l.segment, RAD.length)) return null;
    letzte = { einsatz: l.einsatz, farbe: l.farbe, segment: l.segment };
  }
  return { einsatz: roh.einsatz, farbe: roh.farbe, letzte, seed: roh.seed, rng: [...roh.rng] };
}
