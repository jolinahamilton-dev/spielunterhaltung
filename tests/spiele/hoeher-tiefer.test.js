import { test, gleich, tief, wahr } from '../mini-test.js';
import * as L from '../../spiele/hoeher-tiefer/logik.js';
import { kartenName, istBlatt } from '../../spiele/hoeher-tiefer/karten.js';
import { erstelleTisch } from '../../spiele/hoeher-tiefer/tisch.js';
import spiel from '../../spiele/hoeher-tiefer/index.js';
import { erstelleMuenzen, START } from '../../kern/muenzen.js';
import { erstelleZufall } from '../../kern/zufall.js';

/** Blatt, das mit den genannten Karten beginnt */
const blatt = (...vorn) => [...vorn, ...Array.from({ length: 52 }, (_, i) => i).filter((k) => !vorn.includes(k))];
const runde = (deck, tipps = [], extra = {}) => ({ nr: 1, einsatz: 100, deck, tipps, gesichert: false, ...extra });

function umgebung() {
  const daten = new Map();
  const speicher = {
    lies: (k, std) => (daten.has(k) ? JSON.parse(daten.get(k)) : std),
    schreibe: (k, v) => daten.set(k, JSON.stringify(v)),
    entferne: (k) => daten.delete(k),
  };
  const muenzen = erstelleMuenzen(speicher);
  const ac = new AbortController();
  const ctx = {
    speicher, muenzen: muenzen.fuer(spiel.id), signal: ac.signal,
    zufall: erstelleZufall, neuerSeed: () => 'test', meldung() {}, meldeAenderung() {},
  };
  return { ctx, kasse: muenzen };
}

test('HT: Blatt und Kartennamen', () => {
  wahr(istBlatt(blatt()));
  wahr(!istBlatt(blatt().slice(1)));
  wahr(!istBlatt([...blatt().slice(1), 1]));
  gleich(kartenName(0), 'Herz Zwei');
  gleich(kartenName(51), 'Kreuz Ass');
});

test('HT: fairer Faktor, Treffer, Gleichstand, daneben', () => {
  // offene Karte Herz Zwei (0): im Rest 48 höher, 0 tiefer, 3 gleich
  const rest = blatt().slice(1);
  gleich(L.faktor100(0, rest, 'h'), 100);
  gleich(L.faktor100(0, rest, 't'), 0, 'kann nicht gewinnen');
  gleich(L.tippe(runde(blatt()), 't'), null);
  // Gleichstand: Karo Zwei (13) folgt auf Herz Zwei
  const g = L.lage(runde(blatt(0, 13), ['h']));
  gleich(g.letzter, 'gleich'); gleich(g.topf, 100); gleich(g.zuEnde, false);
  // Herz Acht (6), dann Herz Ass (12): höher trifft
  const r = blatt(6, 12);
  const f = L.faktor100(6, r.slice(1), 'h');
  gleich(f, Math.floor(48 * 100 / 24));
  gleich(L.lage(runde(r, ['h'])).topf, Math.floor(100 * f / 100));
  const d = L.lage(runde(r, ['t']));
  wahr(d.verloren && d.zuEnde && d.topf === 0);
  gleich(L.tippe(runde(r, ['t']), 'h'), null, 'nach dem Verlust ist Schluss');
});

test('HT: Erwartungswert jedes Tipps liegt zwischen 0,99 und 1,00', () => {
  const z = erstelleZufall('ev');
  for (let n = 0; n < 2000; n++) {
    const d = z.mische(blatt());
    const i = z.ganz(0, 45);
    const rest = d.slice(i + 1);
    const c = L.zaehle(d[i], rest);
    for (const [t, treffer] of [['h', c.hoeher], ['t', c.tiefer]]) {
      if (!treffer) continue;
      const ev = (treffer * L.faktor100(d[i], rest, t) / 100 + c.gleich) / rest.length;
      wahr(ev > 0.99 && ev <= 1 + 1e-9, `EV ${ev}`);
    }
  }
});

test('HT: Erwartungswert einer Strategie (zwei Tipps, dann sichern) rund 0,95 bis 1', () => {
  const z = erstelleZufall('strategie');
  let aus = 0;
  const n = 20000;
  for (let i = 0; i < n; i++) {
    let r = L.neueRunde(1, 100, z);
    for (let t = 0; t < 2 && !L.lage(r).zuEnde; t++) {
      const l = L.lage(r);
      const c = L.zaehle(l.karte, l.rest);
      r = L.tippe(r, c.hoeher >= c.tiefer ? 'h' : 't');
    }
    aus += L.lage(r).topf;
  }
  const ev = aus / (n * 100);
  wahr(ev > 0.95 && ev < 1.02, `EV ${ev}`);
});

test('HT: gespeicherte Runde wird streng geprüft', () => {
  const gut = runde(blatt(6, 12), ['h']);
  tief(L.pruefeRunde(gut), gut);
  for (const kaputt of [null, 5, {}, { ...gut, einsatz: 7 }, { ...gut, nr: 0 }, { ...gut, deck: [1, 2] },
    { ...gut, tipps: ['x'] }, { ...gut, tipps: ['t', 'h'] }, { ...gut, gesichert: 1 }]) {
    gleich(L.pruefeRunde(kaputt), null, JSON.stringify(kaputt)?.slice(0, 60));
  }
});

test('HT: Buchung genau einmal je Runde', () => {
  const { ctx, kasse } = umgebung();
  const tisch = erstelleTisch(ctx);
  const nr = tisch.neueNummer();
  ctx.muenzen.setze(100);
  gleich(tisch.abrechnen(nr, 100, 150), true);
  gleich(tisch.abrechnen(nr, 100, 150), false);
  gleich(ctx.muenzen.stand(), START + 50);
  gleich(kasse.bilanz().gesamt.runden, 1);
});

test('HT: Spiel – setzen, neu laden, sichern, kein zweites Auszahlen', () => {
  const { ctx, kasse } = umgebung();
  const box = document.createElement('div');
  const a = spiel.erstelle(box, ctx, null);
  box.querySelector('.ht-start').click();
  gleich(ctx.muenzen.stand(), START - 10);
  const stand = JSON.parse(JSON.stringify(a.getStand()));
  a.zerstoere();
  const b = spiel.erstelle(box, ctx, stand);
  gleich(ctx.muenzen.stand(), START - 10, 'Neuladen bucht nichts');
  box.querySelector('.ht-sichern').click();
  gleich(ctx.muenzen.stand(), START);
  b.zerstoere();
  // veralteter Stand mit offener Runde
  spiel.erstelle(box, ctx, stand);
  gleich(box.querySelector('.ht-sichern').hidden, true);
  gleich(ctx.muenzen.stand(), START);
  gleich(kasse.bilanz().gesamt.runden, 1);
});

test('HT: „Neu“ gibt die offene Runde auf und bleibt danach gebucht', () => {
  const { ctx, kasse } = umgebung();
  const box = document.createElement('div');
  const a = spiel.erstelle(box, ctx, null);
  box.querySelector('.ht-start').click();
  const vorher = JSON.parse(JSON.stringify(a.getStand()));
  a.neu();
  wahr(box.querySelector('.ht-status').textContent.includes('aufgegeben'), 'Hinweistext');
  a.neu();
  gleich(ctx.muenzen.stand(), START - 10);
  gleich(kasse.bilanz().gesamt.runden, 1);
  a.zerstoere();
  spiel.erstelle(box, ctx, vorher);   // „Vorheriges fortsetzen“
  gleich(box.querySelector('.ht-sichern').hidden, true);
  gleich(ctx.muenzen.stand(), START - 10);
});

test('HT: kaputte Spielstände', () => {
  for (const kaputt of [7, 'x', [], {}, { einsatz: -1, runde: 'y' }, { runde: { deck: [] } }]) {
    const { ctx } = umgebung();
    const box = document.createElement('div');
    const a = spiel.erstelle(box, ctx, kaputt);
    wahr(box.querySelector('.ht-start') && a.getStand().runde === null);
    a.zerstoere();
  }
});
