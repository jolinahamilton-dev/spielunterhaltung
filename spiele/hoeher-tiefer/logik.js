// „Höher oder tiefer“: reine Regeln ohne DOM. Alles lässt sich aus Blatt + Tipps nachrechnen.
import { rang, istBlatt, mischeBlatt } from './karten.js';

export const TOPF_GRENZE = 1_000_000;   // ab hier wird von selbst gesichert
export const EINSAETZE = Object.freeze([10, 25, 50, 100]);

export const neueRunde = (nr, einsatz, zufall) => ({ nr, einsatz, deck: mischeBlatt(zufall), tipps: [], gesichert: false });

/** Zählt im Restblatt, was zur offenen Karte höher, tiefer oder gleich ist */
export function zaehle(karte, rest) {
  const z = { hoeher: 0, tiefer: 0, gleich: 0 };
  for (const k of rest) {
    if (rang(k) > rang(karte)) z.hoeher++;
    else if (rang(k) < rang(karte)) z.tiefer++;
    else z.gleich++;
  }
  return z;
}

/** Fairer Faktor in Hundertsteln (abgerundet); 0 = dieser Tipp kann nicht gewinnen */
export function faktor100(karte, rest, tipp) {
  const z = zaehle(karte, rest);
  const passend = tipp === 'h' ? z.hoeher : z.tiefer;
  return passend ? Math.floor((z.hoeher + z.tiefer) * 100 / passend) : 0;
}

/** Zustand aus der Runde nachrechnen; null bei unmöglicher Tipp-Folge */
export function lage(r) {
  let topf = r.einsatz * 100;   // in Hundertsteln
  let verloren = false;
  let letzter = null;           // 'treffer' | 'gleich' | 'daneben'
  for (let i = 0; i < r.tipps.length; i++) {
    if (verloren || topf >= TOPF_GRENZE * 100 || i + 1 >= r.deck.length) return null;
    const karte = r.deck[i], neu = r.deck[i + 1], tipp = r.tipps[i];
    const f = faktor100(karte, r.deck.slice(i + 1), tipp);
    if (!f) return null;
    if (rang(neu) === rang(karte)) letzter = 'gleich';
    else if ((rang(neu) > rang(karte)) === (tipp === 'h')) { letzter = 'treffer'; topf = Math.floor(topf * f / 100); }
    else { letzter = 'daneben'; verloren = true; topf = 0; }
  }
  const stelle = r.tipps.length;
  const karte = r.deck[stelle];
  const rest = r.deck.slice(stelle + 1);
  const zuEnde = verloren || r.gesichert || rest.length === 0 || topf >= TOPF_GRENZE * 100;
  return { karte, rest, topf: Math.floor(topf / 100), verloren, zuEnde, letzter, gezogen: r.deck.slice(0, stelle + 1) };
}

/** Tippen → neue Runde oder null, wenn nicht erlaubt */
export function tippe(r, tipp) {
  const l = lage(r);
  if (l.zuEnde || (tipp !== 'h' && tipp !== 't') || !faktor100(l.karte, l.rest, tipp)) return null;
  return { ...r, tipps: [...r.tipps, tipp] };
}

/** Gespeicherte Runde prüfen → Kopie oder null */
export function pruefeRunde(r) {
  if (!r || typeof r !== 'object' || !Number.isSafeInteger(r.nr) || r.nr < 1 || !EINSAETZE.includes(r.einsatz)
    || !istBlatt(r.deck) || !Array.isArray(r.tipps) || r.tipps.length > 51 || typeof r.gesichert !== 'boolean'
    || !r.tipps.every((t) => t === 'h' || t === 't')) return null;
  const k = { nr: r.nr, einsatz: r.einsatz, deck: r.deck.slice(), tipps: r.tipps.slice(), gesichert: r.gesichert };
  return lage(k) ? k : null;
}
