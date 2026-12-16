// „21“: reine Regeln ohne DOM. Aus Blatt + Aktionen ergibt sich der ganze Tisch.
import { rang, istBlatt, mischeBlatt } from '../hoeher-tiefer/karten.js';

export const EINSAETZE = Object.freeze([10, 25, 50, 100]);

export const neueRunde = (nr, einsatz, zufall) => ({ nr, einsatz, deck: mischeBlatt(zufall), aktionen: [] });

export const kartenWert = (k) => (rang(k) === 12 ? 11 : Math.min(10, rang(k) + 2));

/** → { summe, weich } (weich = ein Ass zählt als 11) */
export function handwert(hand) {
  let summe = 0, asse = 0;
  for (const k of hand) {
    summe += kartenWert(k);
    if (rang(k) === 12) asse++;
  }
  while (summe > 21 && asse) { summe -= 10; asse--; }
  return { summe, weich: asse > 0 };
}

const istBlatt21 = (hand) => hand.length === 2 && handwert(hand).summe === 21;

/** Tisch nachrechnen; null bei unmöglicher Aktionsfolge */
export function lage(r) {
  const spieler = [r.deck[0], r.deck[2]];
  const geber = [r.deck[1], r.deck[3]];
  let naechste = 4;
  let verdoppelt = false;
  // Blatt 21 auf einer Seite: sofort Schluss, niemand setzt nach
  let fertig = istBlatt21(spieler) || istBlatt21(geber);
  for (const a of r.aktionen) {
    if (fertig) return null;
    if (a === 's') fertig = true;
    else if (a === 'k' || a === 'v') {
      if (a === 'v') {
        if (spieler.length !== 2) return null;
        verdoppelt = true;
      }
      spieler.push(r.deck[naechste++]);
      if (a === 'v' || handwert(spieler).summe >= 21) fertig = true;
    } else return null;
  }
  const einsatz = verdoppelt ? r.einsatz * 2 : r.einsatz;
  const tisch = { spieler, geber, einsatz, verdoppelt, fertig, ergebnis: null, auszahlung: 0 };
  if (!fertig) return tisch;

  const s = handwert(spieler).summe;
  const natur = istBlatt21(spieler), geberNatur = istBlatt21(geber);
  if (s <= 21 && !natur && !geberNatur) {
    while (handwert(geber).summe < 17) geber.push(r.deck[naechste++]);
  }
  const g = handwert(geber).summe;
  let ergebnis;
  if (natur && geberNatur) ergebnis = 'gleich';
  else if (natur) ergebnis = 'blatt';
  else if (geberNatur) ergebnis = 'verloren';
  else if (s > 21) ergebnis = 'ueber';
  else if (g > 21 || s > g) ergebnis = 'gewonnen';
  else if (s === g) ergebnis = 'gleich';
  else ergebnis = 'verloren';
  const faktor = { blatt: 2.5, gewonnen: 2, gleich: 1, verloren: 0, ueber: 0 }[ergebnis];
  tisch.ergebnis = ergebnis;
  tisch.auszahlung = Math.floor(einsatz * faktor);
  return tisch;
}

export const kannVerdoppeln = (l) => !l.fertig && l.spieler.length === 2;

/** Aktion 'k' | 's' | 'v' → neue Runde oder null */
export function handle(r, aktion) {
  const k = { ...r, aktionen: [...r.aktionen, aktion] };
  return lage(k) ? k : null;
}

/** Gespeicherte Runde prüfen → Kopie oder null */
export function pruefeRunde(r) {
  if (!r || typeof r !== 'object' || !Number.isSafeInteger(r.nr) || r.nr < 1 || !EINSAETZE.includes(r.einsatz)
    || !istBlatt(r.deck) || !Array.isArray(r.aktionen) || r.aktionen.length > 20) return null;
  const k = { nr: r.nr, einsatz: r.einsatz, deck: r.deck.slice(), aktionen: r.aktionen.slice() };
  return lage(k) ? k : null;
}

/** Grundstrategie ohne Teilen (für den Erwartungswert-Test) → 'k' | 's' | 'v' */
export function grundstrategie(l) {
  const { summe, weich } = handwert(l.spieler);
  const g = kartenWert(l.geber[0]);
  const darf = kannVerdoppeln(l);
  if (weich) {
    if (summe >= 19) return 's';
    if (summe === 18) {
      if (darf && g >= 3 && g <= 6) return 'v';
      return g >= 9 ? 'k' : 's';
    }
    const ab = summe === 17 ? 3 : summe >= 15 ? 4 : 5;
    return darf && g >= ab && g <= 6 ? 'v' : 'k';
  }
  if (summe >= 17) return 's';
  if (summe >= 13) return g <= 6 ? 's' : 'k';
  if (summe === 12) return g >= 4 && g <= 6 ? 's' : 'k';
  if (darf && (summe === 11 || (summe === 10 && g <= 9) || (summe === 9 && g >= 3 && g <= 6))) return 'v';
  return 'k';
}
