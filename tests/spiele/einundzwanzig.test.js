import { test, gleich, tief, wahr } from '../mini-test.js';
import * as L from '../../spiele/einundzwanzig/logik.js';
import spiel from '../../spiele/einundzwanzig/index.js';
import { erstelleMuenzen, START } from '../../kern/muenzen.js';
import { erstelleZufall } from '../../kern/zufall.js';

// Karten: Rang 0 = Zwei … 8 = Zehn, 12 = Ass
const K = (r, f = 0) => f * 13 + r - (r > 12 ? 13 : 0);
const ASS = 12, ZEHN = 8, KOENIG = 11;
/** Blatt mit den genannten ersten Karten: Spieler, Geber, Spieler, Geber, weitere */
const blatt = (...vorn) => [...vorn, ...Array.from({ length: 52 }, (_, i) => i).filter((k) => !vorn.includes(k))];
const runde = (deck, aktionen = [], einsatz = 100) => ({ nr: 1, einsatz, deck, aktionen });

function umgebung(seed = 'test') {
  const daten = new Map();
  const speicher = {
    lies: (k, std) => (daten.has(k) ? JSON.parse(daten.get(k)) : std),
    schreibe: (k, v) => daten.set(k, JSON.stringify(v)),
    entferne: (k) => daten.delete(k),
  };
  const kasse = erstelleMuenzen(speicher);
  let n = 0;
  const ctx = {
    speicher, muenzen: kasse.fuer(spiel.id), signal: new AbortController().signal,
    zufall: erstelleZufall, neuerSeed: () => `${seed}${n++}`, meldung() {}, meldeAenderung() {},
  };
  return { ctx, kasse };
}

test('21: Handwert mit Ass', () => {
  tief(L.handwert([ASS, K(4)]), { summe: 17, weich: true });
  tief(L.handwert([ASS, K(4), ZEHN]), { summe: 17, weich: false });
  tief(L.handwert([ASS, K(ASS, 1)]), { summe: 12, weich: true });
  tief(L.handwert([ZEHN, KOENIG, K(0)]), { summe: 22, weich: false });
});

test('21: Blatt 21 zahlt 3:2 abgerundet, Geber-21 beendet sofort', () => {
  const n = L.lage(runde(blatt(ASS, K(5), KOENIG, K(6)), [], 25));
  gleich(n.ergebnis, 'blatt'); gleich(n.auszahlung, 62); gleich(n.geber.length, 2);
  const g = L.lage(runde(blatt(K(5), K(ASS, 1), K(6), K(ZEHN, 1))));
  gleich(g.ergebnis, 'verloren');
  gleich(L.handle(runde(blatt(K(5), K(ASS, 1), K(6), K(ZEHN, 1))), 'v'), null);
});

test('21: Geber steht bei weicher 17 und zieht bei 16', () => {
  const s = L.lage(runde(blatt(ZEHN, K(ASS, 1), KOENIG, K(4, 1)), ['s']));
  gleich(s.geber.length, 2); gleich(s.ergebnis, 'gewonnen'); gleich(s.auszahlung, 200);
  const z = L.lage(runde(blatt(ZEHN, K(8, 1), KOENIG, K(4, 1), K(0, 2)), ['s']));
  gleich(z.geber.length, 3); gleich(z.ergebnis, 'gewonnen');
});

test('21: Verdoppeln, Überkaufen, Gleichstand', () => {
  const v = L.lage(runde(blatt(K(4), ZEHN, K(3), K(5), K(ZEHN, 1), K(ZEHN, 2)), ['v']));
  gleich(v.einsatz, 200); gleich(v.spieler.length, 3); gleich(v.fertig, true);
  gleich(v.auszahlung, 400, 'Geber überkauft');
  const u = L.lage(runde(blatt(ZEHN, K(5), K(4), K(6), KOENIG), ['k']));
  gleich(u.ergebnis, 'ueber'); gleich(u.geber.length, 2, 'Geber zieht nicht mehr');
  gleich(L.lage(runde(blatt(ZEHN, K(ZEHN, 1), K(6), K(6, 1)), ['s'])).auszahlung, 100);
  gleich(L.handle(runde(blatt(K(0), ZEHN, K(1), K(5)), ['k']), 'v'), null, 'nur mit zwei Karten');
});

test('21: Erwartungswert mit Grundstrategie zwischen 0,95 und 1,01', () => {
  const z = erstelleZufall('ev21');
  const n = 120000;
  let ergebnis = 0;
  for (let i = 0; i < n; i++) {
    let r = L.neueRunde(1, 100, z);
    let l = L.lage(r);
    while (!l.fertig) {
      r = L.handle(r, L.grundstrategie(l));
      l = L.lage(r);
    }
    ergebnis += l.auszahlung - l.einsatz;
  }
  const ev = 1 + ergebnis / (n * 100);
  wahr(ev > 0.97 && ev < 1.01, `EV ${ev.toFixed(4)}`);
});

test('21: gespeicherte Runde wird streng geprüft', () => {
  const gut = runde(blatt(K(0), ZEHN, K(1), K(5)), ['k']);
  tief(L.pruefeRunde(gut), gut);
  for (const kaputt of [null, {}, { ...gut, einsatz: 11 }, { ...gut, nr: -1 }, { ...gut, deck: [] },
    { ...gut, aktionen: ['x'] }, { ...gut, aktionen: ['s', 'k'] }, { ...gut, aktionen: 'k' }]) {
    gleich(L.pruefeRunde(kaputt), null);
  }
});

/** Spiel so lange neu geben, bis eine offene Runde mit genügend Spielraum liegt */
function offenesSpiel() {
  for (let i = 0; i < 50; i++) {
    const u = umgebung(`s${i}-`);
    const box = document.createElement('div');
    const a = spiel.erstelle(box, u.ctx, null);
    box.querySelector('.ez-start').click();
    if (!box.querySelector('.ez-knoepfe').hidden) return { ...u, box, a };
    a.zerstoere();
  }
  throw new Error('keine offene Runde');
}
const kopie = (x) => JSON.parse(JSON.stringify(x));

test('21: Verdoppeln nach Neuladen bucht den Gesamteinsatz genau einmal', () => {
  const { ctx, kasse, box, a } = offenesSpiel();
  gleich(ctx.muenzen.stand(), START - 10);
  const stand = kopie(a.getStand());
  a.zerstoere();
  const b = spiel.erstelle(box, ctx, stand);
  gleich(ctx.muenzen.stand(), START - 10);
  box.querySelector('.ez-doppeln').click();
  const bilanz = kasse.bilanz().gesamt;
  gleich(bilanz.runden, 1); gleich(bilanz.einsatz, 20);
  const danach = ctx.muenzen.stand();
  gleich(danach, START - 20 + bilanz.auszahlung);
  b.zerstoere();
  spiel.erstelle(box, ctx, stand);   // veralteter Stand
  gleich(box.querySelector('.ez-knoepfe').hidden, true);
  gleich(ctx.muenzen.stand(), danach);
});

test('21: „Neu“ gibt die offene Runde genau einmal auf', () => {
  const { ctx, kasse, box, a } = offenesSpiel();
  const vorher = kopie(a.getStand());
  a.neu(); a.neu();
  gleich(ctx.muenzen.stand(), START - 10);
  gleich(kasse.bilanz().gesamt.runden, 1);
  a.zerstoere();
  spiel.erstelle(box, ctx, vorher);
  gleich(box.querySelector('.ez-knoepfe').hidden, true);
  gleich(ctx.muenzen.stand(), START - 10);
});

test('21: kaputte Spielstände', () => {
  for (const kaputt of [3, 'x', [], {}, { runde: { aktionen: [] } }, { einsatz: 1e9, runde: null }]) {
    const { ctx } = umgebung();
    const box = document.createElement('div');
    const a = spiel.erstelle(box, ctx, kaputt);
    wahr(box.querySelector('.ez-start') && a.getStand().runde === null);
    a.zerstoere();
  }
});
