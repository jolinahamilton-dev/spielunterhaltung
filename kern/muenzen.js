// Spielmünzen für den Spieltisch: eine gemeinsame Kasse mit Bilanz. Reines Spielgeld – es gibt nichts
// zu kaufen und nichts auszuzahlen. Ohne DOM, Speicherung im Schlüssel „muenzen“.
//
// Ein Spiel bucht in zwei Schritten: setze() zieht den Einsatz ab, abrechnen() zahlt aus und schreibt
// die Runde in die Bilanz. Das Auffüllen zählt getrennt und nie als Gewinn.

export const START = 500;
export const AUFFUELL_GRENZE = 10;   // unter diesem Stand darf kostenlos aufgefüllt werden
const MAX_STAND = 1e12;
const MAX_TAGE = 31;
const MAX_VERLAUF = 200;
const SPIEL_ID = /^[a-z0-9-]{1,40}$/;
const TAG = /^\d{4}-\d{2}-\d{2}$/;

const ganz = (v, max = MAX_STAND) => Number.isSafeInteger(v) && v >= 0 && v <= max;
const objekt = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

const leer = () => ({ v: 1, stand: START, alles: {}, tage: {}, auffAlles: [0, 0], auffuell: {}, best: 0, schlecht: 0, verlauf: [] });

function tabelle(roh) {
  const aus = {};
  if (!objekt(roh)) return aus;
  for (const id of Object.keys(roh)) {
    const z = roh[id];
    if (SPIEL_ID.test(id) && Array.isArray(z) && z.length === 3 && z.every((n) => ganz(n))) aus[id] = z.slice();
  }
  return aus;
}

const paar = (roh) => (Array.isArray(roh) && roh.length === 2 && roh.every((n) => ganz(n)) ? roh.slice() : [0, 0]);

/** Gespeicherte (nicht vertrauenswürdige) Daten prüfen */
export function bereinige(roh) {
  const d = leer();
  if (!objekt(roh) || roh.v !== 1) return d;
  if (ganz(roh.stand)) d.stand = roh.stand;
  d.alles = tabelle(roh.alles);
  d.auffAlles = paar(roh.auffAlles);
  for (const feld of ['tage', 'auffuell']) {
    if (!objekt(roh[feld])) continue;
    for (const tag of Object.keys(roh[feld]).filter((t) => TAG.test(t)).sort().slice(-MAX_TAGE)) {
      d[feld][tag] = feld === 'tage' ? tabelle(roh[feld][tag]) : paar(roh[feld][tag]);
    }
  }
  if (ganz(roh.best)) d.best = roh.best;
  if (ganz(roh.schlecht)) d.schlecht = roh.schlecht;
  if (Array.isArray(roh.verlauf)) d.verlauf = roh.verlauf.slice(-MAX_VERLAUF).filter((n) => ganz(n));
  return d;
}

/** Kalendertag in Ortszeit */
export function tagVon(zeit) {
  const d = new Date(zeit);
  const zwei = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
}

export function erstelleMuenzen(speicher, { jetzt = () => Date.now() } = {}) {
  // Immer frisch lesen: eine eingespielte Sicherung gilt damit sofort
  const lies = () => bereinige(speicher.lies('muenzen', null));
  const sichere = (d) => speicher.schreibe('muenzen', d);

  const kasse = {
    stand: () => lies().stand,

    /** Einsatz abziehen → false, wenn er nicht gedeckt oder ungültig ist */
    setze(betrag) {
      const d = lies();
      if (!ganz(betrag) || betrag < 1 || betrag > d.stand) return false;
      d.stand -= betrag;
      sichere(d);
      return true;
    },

    /** Runde abschließen: auszahlung (0 = verloren) gutschreiben und in die Bilanz schreiben */
    abrechnen(spielId, { einsatz, auszahlung } = {}) {
      if (!SPIEL_ID.test(spielId) || !ganz(einsatz) || !ganz(auszahlung)) return false;
      const d = lies();
      d.stand = Math.min(MAX_STAND, d.stand + auszahlung);
      const heute = tagVon(jetzt());
      d.tage[heute] ||= {};
      for (const t of [d.alles, d.tage[heute]]) {
        const z = t[spielId] || [0, 0, 0];
        t[spielId] = [z[0] + 1, z[1] + einsatz, z[2] + auszahlung];
      }
      d.best = Math.max(d.best, auszahlung - einsatz);
      d.schlecht = Math.max(d.schlecht, einsatz - auszahlung);
      d.verlauf.push(d.stand);
      sichere(bereinige(d));
      return true;
    },

    kannAuffuellen: () => lies().stand < AUFFUELL_GRENZE,

    auffuellen() {
      const d = lies();
      if (d.stand >= AUFFUELL_GRENZE) return false;
      const summe = START - d.stand;
      d.stand = START;
      const heute = tagVon(jetzt());
      const t = d.auffuell[heute] || [0, 0];
      d.auffuell[heute] = [t[0] + 1, t[1] + summe];
      d.auffAlles = [d.auffAlles[0] + 1, d.auffAlles[1] + summe];
      sichere(bereinige(d));
      return true;
    },

    /** zeitraum: 'heute' | 'woche' (letzte 7 Kalendertage) | 'alles' */
    bilanz(zeitraum = 'alles') {
      const d = lies();
      let jeSpiel = d.alles;
      let auff = d.auffAlles;
      if (zeitraum !== 'alles') {
        const tage = new Set();
        const basis = new Date(jetzt());
        for (let i = 0; i < (zeitraum === 'woche' ? 7 : 1); i++) {
          tage.add(tagVon(new Date(basis.getFullYear(), basis.getMonth(), basis.getDate() - i, 12)));
        }
        jeSpiel = {};
        auff = [0, 0];
        for (const tag of tage) {
          for (const [id, z] of Object.entries(d.tage[tag] || {})) {
            const s = jeSpiel[id] || [0, 0, 0];
            jeSpiel[id] = [s[0] + z[0], s[1] + z[1], s[2] + z[2]];
          }
          const a = d.auffuell[tag];
          if (a) auff = [auff[0] + a[0], auff[1] + a[1]];
        }
      }
      const gesamt = { runden: 0, einsatz: 0, auszahlung: 0 };
      const spiele = Object.entries(jeSpiel).map(([id, [runden, einsatz, auszahlung]]) => {
        gesamt.runden += runden;
        gesamt.einsatz += einsatz;
        gesamt.auszahlung += auszahlung;
        return { id, runden, einsatz, auszahlung, ergebnis: auszahlung - einsatz };
      });
      return { spiele, gesamt: { ...gesamt, ergebnis: gesamt.auszahlung - gesamt.einsatz }, aufgefuellt: { anzahl: auff[0], summe: auff[1] } };
    },

    kennzahlen() { const d = lies(); return { groessterGewinn: d.best, groessterVerlust: d.schlecht }; },
    verlauf: () => lies().verlauf,

    /** Bilanz löschen – der Kontostand bleibt */
    zuruecksetzen() {
      sichere({ ...leer(), stand: lies().stand });
    },

    /** Sicht für ein einzelnes Spiel (ctx.muenzen) */
    fuer(spielId) {
      return Object.freeze({
        stand: kasse.stand,
        setze: kasse.setze,
        abrechnen: (runde) => kasse.abrechnen(spielId, runde),
        kannAuffuellen: kasse.kannAuffuellen,
        auffuellen: kasse.auffuellen,
      });
    },
  };
  return kasse;
}
