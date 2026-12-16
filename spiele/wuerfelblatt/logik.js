// „Würfelblatt“: reine Regeln ohne DOM. Fünf Würfel, bis zu drei Würfe je Runde, elf Felder.
import { erstelleZufall } from '../../kern/zufall.js';

export const EINSAETZE = Object.freeze([10, 25, 50, 100]);
export const WUERFE = 3;

const anzahlen = (w) => {
  const a = [0, 0, 0, 0, 0, 0, 0];
  for (const x of w) a[x]++;
  return a;
};
const summe = (w) => w.reduce((s, x) => s + x, 0);
const meiste = (w) => Math.max(...anzahlen(w));
/** Längste Folge aufeinanderfolgender Augen */
export function folge(w) {
  const a = anzahlen(w);
  let best = 0, lauf = 0;
  for (let v = 1; v <= 6; v++) {
    lauf = a[v] ? lauf + 1 : 0;
    best = Math.max(best, lauf);
  }
  return best;
}

/** max = höchste mögliche Punktzahl */
export const FELDER = Object.freeze([
  { id: 'klein', name: 'Kleine Augen', regel: 'Summe aller 1, 2 und 3', max: 15, punkte: (w) => summe(w.filter((x) => x <= 3)) },
  { id: 'gross', name: 'Große Augen', regel: 'Summe aller 4, 5 und 6', max: 30, punkte: (w) => summe(w.filter((x) => x >= 4)) },
  { id: 'paare', name: 'Zwei Paare', regel: 'zwei verschiedene Paare: 20', max: 20, punkte: (w) => (anzahlen(w).filter((n) => n >= 2).length === 2 ? 20 : 0) },
  { id: 'trio', name: 'Trio', regel: '3 gleiche: Summe aller Würfel', max: 30, punkte: (w) => (meiste(w) >= 3 ? summe(w) : 0) },
  { id: 'quartett', name: 'Quartett', regel: '4 gleiche: 40', max: 40, punkte: (w) => (meiste(w) >= 4 ? 40 : 0) },
  { id: 'haus', name: 'Volles Haus', regel: '3 + 2 gleiche (oder 5): 30', max: 30, punkte: (w) => { const a = anzahlen(w); return meiste(w) === 5 || (a.includes(3) && a.includes(2)) ? 30 : 0; } },
  { id: 'stufen', name: 'Stufen', regel: '4 Augen in Folge: 25', max: 25, punkte: (w) => (folge(w) >= 4 ? 25 : 0) },
  { id: 'leiter', name: 'Leiter', regel: '5 Augen in Folge: 40', max: 40, punkte: (w) => (folge(w) === 5 ? 40 : 0) },
  { id: 'parade', name: 'Parade', regel: 'alle gerade oder alle ungerade: 30', max: 30, punkte: (w) => (w.every((x) => x % 2 === w[0] % 2) ? 30 : 0) },
  { id: 'fuenfer', name: 'Fünferpack', regel: '5 gleiche: 60', max: 60, punkte: (w) => (meiste(w) === 5 ? 60 : 0) },
  { id: 'frei', name: 'Freistil', regel: 'Summe aller Würfel', max: 30, punkte: (w) => summe(w) },
]);
export const FELD = Object.freeze(Object.fromEntries(FELDER.map((f) => [f.id, f])));

/** Auszahlung nach Endpunktzahl: ab `ab` Punkten Einsatz × faktor (absteigend) */
export const TABELLE = Object.freeze([
  { ab: 325, faktor: 2.5 },
  { ab: 300, faktor: 1.6 },
  { ab: 275, faktor: 1.3 },
  { ab: 250, faktor: 0.9 },
  { ab: 220, faktor: 0.7 },
  { ab: 200, faktor: 0.5 },
  { ab: 175, faktor: 0.4 },
  { ab: 0, faktor: 0 },
]);
export const faktorFuer = (punkte) => TABELLE.find((z) => punkte >= z.ab).faktor;
export const auszahlung = (einsatz, punkte) => Math.floor(einsatz * faktorFuer(punkte));

export const gesamt = (p) => Object.values(p.felder).reduce((s, x) => s + x, 0);
export const istFertig = (p) => Object.keys(p.felder).length === FELDER.length;

const wirf = (zufall) => zufall.ganz(1, 6);

/** Neue Partie; der erste Wurf liegt schon */
export function neuePartie(nr, einsatz, seed) {
  const z = erstelleZufall(seed);
  const wuerfel = Array.from({ length: 5 }, () => wirf(z));
  return { nr, einsatz, seed: z.seed, rng: z.zustand(), wuerfel, halten: [false, false, false, false, false], wurf: 1, felder: {} };
}

export function halte(p, i) {
  if (istFertig(p) || p.wurf >= WUERFE || !(i >= 0 && i < 5)) return null;
  return { ...p, halten: p.halten.map((h, j) => (j === i ? !h : h)) };
}

/** Nicht festgehaltene Würfel neu werfen */
export function wuerfle(p) {
  if (istFertig(p) || p.wurf >= WUERFE || p.halten.every(Boolean)) return null;
  const z = erstelleZufall(p.seed, p.rng);
  const wuerfel = p.wuerfel.map((x, i) => (p.halten[i] ? x : wirf(z)));
  return { ...p, wuerfel, rng: z.zustand(), wurf: p.wurf + 1 };
}

/** Wurf in ein freies Feld eintragen; danach liegt der erste Wurf der nächsten Runde */
export function trageEin(p, id) {
  if (!Object.hasOwn(FELD, id) || Object.hasOwn(p.felder, id)) return null;
  const felder = { ...p.felder, [id]: FELD[id].punkte(p.wuerfel) };
  const neu = { ...p, felder, halten: [false, false, false, false, false] };
  if (istFertig(neu)) return neu;
  const z = erstelleZufall(p.seed, p.rng);
  neu.wuerfel = p.wuerfel.map(() => wirf(z));
  neu.rng = z.zustand();
  neu.wurf = 1;
  return neu;
}

const ganz = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

/** Gespeicherte Partie prüfen → Kopie oder null */
export function pruefePartie(p) {
  if (!p || typeof p !== 'object' || !Number.isSafeInteger(p.nr) || p.nr < 1 || !EINSAETZE.includes(p.einsatz)) return null;
  if (typeof p.seed !== 'string' || p.seed.length > 64) return null;
  if (!Array.isArray(p.rng) || p.rng.length !== 4 || !p.rng.every((n) => ganz(n, 0, 4294967295))) return null;
  if (!Array.isArray(p.wuerfel) || p.wuerfel.length !== 5 || !p.wuerfel.every((n) => ganz(n, 1, 6))) return null;
  if (!Array.isArray(p.halten) || p.halten.length !== 5 || !p.halten.every((b) => typeof b === 'boolean')) return null;
  if (!ganz(p.wurf, 1, WUERFE) || !p.felder || typeof p.felder !== 'object' || Array.isArray(p.felder)) return null;
  const felder = {};
  for (const [id, v] of Object.entries(p.felder)) {
    if (!Object.hasOwn(FELD, id) || !ganz(v, 0, FELD[id].max)) return null;
    felder[id] = v;
  }
  return { nr: p.nr, einsatz: p.einsatz, seed: p.seed, rng: p.rng.slice(), wuerfel: p.wuerfel.slice(), halten: p.halten.slice(), wurf: p.wurf, felder };
}
