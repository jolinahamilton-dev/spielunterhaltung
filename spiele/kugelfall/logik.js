// Kugelfall: Nagelbrett mit 8 Reihen und 9 Fächern. Ohne DOM, reines Spielgeld.
// Die Kugel rechnet in halben Fachbreiten (0 … 16); Fach = Endposition / 2.

export const REIHEN = 8;
export const FAECHER = Object.freeze([2.6, 0, 0.8, 1.8, 0, 1.8, 0.8, 0, 2.6]);
export const BREITE = (FAECHER.length - 1) * 2;

/** Positionen je Reihe (REIHEN + 1 Werte). wege: 0 = links, 1 = rechts; an der Wand geht es nach innen */
export function pfad(stelle, wege) {
  let x = stelle * 2;
  const p = [x];
  for (const w of wege) {
    if (x === 0) x = 1;
    else if (x === BREITE) x = BREITE - 1;
    else x += w ? 1 : -1;
    p.push(x);
  }
  return p;
}

export const fach = (stelle, wege) => pfad(stelle, wege)[REIHEN] / 2;
export const wuerfle = (rng) => Array.from({ length: REIHEN }, () => rng.ganz(0, 1));
export const auszahlung = (einsatz, f) => Math.round(einsatz * FAECHER[f]);

/** Exakte Chance je Fach für eine Abwurfstelle (alle Wege aufgezählt) */
export function verteilung(stelle) {
  const n = 2 ** REIHEN;
  const zaehler = FAECHER.map(() => 0);
  for (let m = 0; m < n; m++) {
    zaehler[fach(stelle, Array.from({ length: REIHEN }, (_, i) => (m >> i) & 1))]++;
  }
  return zaehler.map((c) => c / n);
}

export const erwartung = (stelle) => verteilung(stelle).reduce((s, p, i) => s + p * FAECHER[i], 0);

const EINSAETZE = [10, 25, 50, 100];
const index = (n, laenge) => Number.isInteger(n) && n >= 0 && n < laenge;

/** Gespeicherten (nicht vertrauenswürdigen) Stand prüfen → sauberer Stand oder null */
export function ausSpeicher(roh) {
  if (!roh || typeof roh !== 'object' || !EINSAETZE.includes(roh.einsatz) || !index(roh.stelle, FAECHER.length)) return null;
  if (typeof roh.seed !== 'string' || !roh.seed || roh.seed.length > 40) return null;
  if (!Array.isArray(roh.rng) || roh.rng.length !== 4 || !roh.rng.every((n) => Number.isInteger(n) && n >= 0 && n <= 0xffffffff)) return null;
  let letzte = null;
  if (roh.letzte !== null) {
    const l = roh.letzte;
    if (!l || !EINSAETZE.includes(l.einsatz) || !index(l.stelle, FAECHER.length)
      || !Array.isArray(l.wege) || l.wege.length !== REIHEN || !l.wege.every((w) => w === 0 || w === 1)) return null;
    letzte = { einsatz: l.einsatz, stelle: l.stelle, wege: [...l.wege] };
  }
  return { einsatz: roh.einsatz, stelle: roh.stelle, letzte, seed: roh.seed, rng: [...roh.rng] };
}
