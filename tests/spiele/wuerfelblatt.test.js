import { test, gleich, tief, wahr } from '../mini-test.js';
import * as L from '../../spiele/wuerfelblatt/logik.js';
import spiel from '../../spiele/wuerfelblatt/index.js';
import { erstelleMuenzen, START } from '../../kern/muenzen.js';

const punkte = (id, w) => L.FELD[id].punkte(w);
const kopie = (x) => JSON.parse(JSON.stringify(x));

function umgebung() {
  const daten = new Map();
  const speicher = {
    lies: (k, std) => (daten.has(k) ? JSON.parse(daten.get(k)) : std),
    schreibe: (k, v) => daten.set(k, JSON.stringify(v)),
    entferne: (k) => daten.delete(k),
  };
  const kasse = erstelleMuenzen(speicher);
  const ctx = {
    speicher, muenzen: kasse.fuer(spiel.id), signal: new AbortController().signal,
    neuerSeed: () => 'test', meldung() {}, meldeAenderung() {},
  };
  return { ctx, kasse };
}

test('WB: Felder werten richtig', () => {
  gleich(punkte('klein', [1, 2, 3, 4, 5]), 6);
  gleich(punkte('gross', [1, 2, 3, 4, 5]), 9);
  gleich(punkte('paare', [2, 2, 5, 5, 1]), 20);
  gleich(punkte('paare', [2, 2, 2, 2, 1]), 0);
  gleich(punkte('trio', [4, 4, 4, 1, 2]), 15);
  gleich(punkte('quartett', [4, 4, 4, 4, 2]), 40);
  gleich(punkte('haus', [3, 3, 6, 6, 6]), 30);
  gleich(punkte('haus', [6, 6, 6, 6, 6]), 30);
  gleich(punkte('stufen', [3, 4, 5, 6, 6]), 25);
  gleich(punkte('leiter', [2, 3, 4, 5, 6]), 40);
  gleich(punkte('leiter', [1, 2, 3, 4, 6]), 0);
  gleich(punkte('parade', [2, 4, 4, 6, 2]), 30);
  gleich(punkte('fuenfer', [1, 1, 1, 1, 1]), 60);
  gleich(punkte('frei', [1, 2, 3, 4, 5]), 15);
  gleich(L.FELDER.reduce((s, f) => s + f.max, 0), 350);
});

test('WB: Auszahlungstabelle', () => {
  gleich(L.auszahlung(100, 174), 0);
  gleich(L.auszahlung(100, 175), 40);
  gleich(L.auszahlung(25, 220), 17);
  gleich(L.auszahlung(10, 325), 25);
  wahr(L.TABELLE.every((z, i) => i === 0 || (z.ab < L.TABELLE[i - 1].ab && z.faktor < L.TABELLE[i - 1].faktor)));
});

test('WB: Festhalten, drei Würfe, jedes Feld nur einmal', () => {
  let p = L.neuePartie(1, 10, 'abc');
  p = L.halte(p, 0);
  const erster = p.wuerfel[0];
  p = L.wuerfle(L.wuerfle(p));
  gleich(p.wurf, 3); gleich(p.wuerfel[0], erster);
  gleich(L.wuerfle(p), null); gleich(L.halte(p, 1), null);
  p = L.trageEin(p, 'frei');
  gleich(p.wurf, 1); tief(p.halten, [false, false, false, false, false]);
  gleich(L.trageEin(p, 'frei'), null);
  gleich(L.trageEin(p, 'toString'), null);
});

test('WB: gleicher Seed → gleiche Würfe, auch nach dem Speichern', () => {
  const p = L.neuePartie(1, 10, 'xyz');
  tief(L.wuerfle(L.pruefePartie(kopie(p))).wuerfel, L.wuerfle(L.neuePartie(1, 10, 'xyz')).wuerfel);
});

test('WB: gespeicherte Partie wird streng geprüft', () => {
  const gut = L.neuePartie(1, 10, 'g');
  tief(L.pruefePartie(gut), gut);
  for (const kaputt of [null, {}, { ...gut, einsatz: 3 }, { ...gut, nr: 0 }, { ...gut, wuerfel: [1, 2, 3, 4, 7] },
    { ...gut, rng: [1] }, { ...gut, wurf: 4 }, { ...gut, halten: [1, 0, 0, 0, 0] }, { ...gut, felder: { x: 1 } },
    { ...gut, felder: { frei: 99 } }, { ...gut, seed: 7 }]) {
    gleich(L.pruefePartie(kaputt), null);
  }
});

// ---------- Einfache Strategie: immer das behalten, was nach einem weiteren Wurf am meisten verspricht ----------
function erstelleStrategie() {
  // Vergleichswert je Feld: so viele Punkte sind dort „normal“
  const RICHT = { klein: 8, gross: 21, paare: 17, trio: 17, quartett: 14, haus: 15, stufen: 17, leiter: 13, parade: 16, fuenfer: 7, frei: 22 };
  const mengen = [], halte = [];
  const sammle = (rest, ab, cur, aus) => {
    if (!rest) { aus.push(cur.slice()); return; }
    for (let v = ab; v <= 6; v++) { cur.push(v); sammle(rest - 1, v, cur, aus); cur.pop(); }
  };
  sammle(5, 1, [], mengen);
  for (let k = 0; k <= 5; k++) sammle(k, 1, [], halte);
  const nr = new Map(mengen.map((m, i) => [m.join(''), i]));
  const uebergang = new Map(halte.map((hl) => {
    const n = 5 - hl.length, anteile = new Map();
    for (let c = 0; c < 6 ** n; c++) {
      const w = hl.slice();
      for (let i = 0, x = c; i < n; i++, x = Math.floor(x / 6)) w.push(x % 6 + 1);
      const j = nr.get(w.sort().join(''));
      anteile.set(j, (anteile.get(j) || 0) + 1 / 6 ** n);
    }
    return [hl.join(''), [...anteile]];
  }));
  const bestes = (p, w) => {
    let id = null, wert = -Infinity;
    for (const f of L.FELDER) {
      if (Object.hasOwn(p.felder, f.id)) continue;
      const v = f.punkte(w) - RICHT[f.id];
      if (v > wert) { wert = v; id = f.id; }
    }
    return { id, wert };
  };
  const cache = new Map();
  function halten(p) {
    const schluessel = Object.keys(p.felder).sort().join();
    let c = cache.get(schluessel);
    if (!c) cache.set(schluessel, c = { ende: mengen.map((m) => bestes(p, m).wert), halt: new Map() });
    const sortiert = p.wuerfel.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
    let best = -Infinity, maske = 31;
    for (let b = 0; b < 32; b++) {
      const k = sortiert.filter((_, i) => b >> i & 1).map((x) => x[0]).join('');
      let e = c.halt.get(k);
      if (e === undefined) c.halt.set(k, e = uebergang.get(k).reduce((s, [j, q]) => s + q * c.ende[j], 0));
      if (e > best) { best = e; maske = b; }
    }
    const h = [false, false, false, false, false];
    sortiert.forEach(([, i], j) => { if (maske >> j & 1) h[i] = true; });
    return h;
  }
  return { halten, feld: (p) => bestes(p, p.wuerfel).id };
}

test('WB: Erwartungswert mit einfacher Strategie ungefähr 0,95', () => {
  const s = erstelleStrategie();
  const n = 5000;
  let aus = 0, punktSumme = 0;
  for (let i = 0; i < n; i++) {
    let p = L.neuePartie(1, 100, `ev${i}`);
    while (!L.istFertig(p)) {
      while (p.wurf < L.WUERFE) {
        const h = s.halten(p);
        if (h.every(Boolean)) break;
        p = L.wuerfle({ ...p, halten: h });
      }
      p = L.trageEin(p, s.feld(p));
    }
    aus += L.auszahlung(100, L.gesamt(p));
    punktSumme += L.gesamt(p);
  }
  const ev = aus / (n * 100);
  wahr(ev > 0.93 && ev < 1.0, `EV ${ev.toFixed(3)}, Punkte ${(punktSumme / n).toFixed(1)}`);
});

test('WB: Spiel – ganze Partie, Neuladen, genau eine Buchung', () => {
  const { ctx, kasse } = umgebung();
  const box = document.createElement('div');
  const a = spiel.erstelle(box, ctx, null);
  box.querySelector('.wb-start').click();
  gleich(ctx.muenzen.stand(), START - 10);
  for (let i = 0; i < 10; i++) box.querySelector('.wb-feld:not(:disabled)').click();
  const stand = kopie(a.getStand());
  a.zerstoere();
  const b = spiel.erstelle(box, ctx, stand);
  gleich(ctx.muenzen.stand(), START - 10, 'Neuladen bucht nichts');
  box.querySelector('.wb-feld:not(:disabled)').click();
  const g = kasse.bilanz().gesamt;
  gleich(g.runden, 1); gleich(g.einsatz, 10);
  const danach = ctx.muenzen.stand();
  gleich(danach, START - 10 + g.auszahlung);
  b.zerstoere();
  spiel.erstelle(box, ctx, stand);   // veralteter Stand kurz vor dem Ende
  gleich(box.querySelector('.wb-wurf').hidden, true);
  gleich(ctx.muenzen.stand(), danach);
});

test('WB: „Neu“ gibt die offene Partie genau einmal auf', () => {
  const { ctx, kasse } = umgebung();
  const box = document.createElement('div');
  const a = spiel.erstelle(box, ctx, null);
  box.querySelector('.wb-start').click();
  const vorher = kopie(a.getStand());
  a.neu(); a.neu();
  gleich(ctx.muenzen.stand(), START - 10);
  gleich(kasse.bilanz().gesamt.runden, 1);
  a.zerstoere();
  spiel.erstelle(box, ctx, vorher);
  gleich(box.querySelector('.wb-wurf').hidden, true);
  gleich(ctx.muenzen.stand(), START - 10);
});

test('WB: kaputte Spielstände', () => {
  for (const kaputt of [3, 'x', [], {}, { partie: { felder: null } }, { einsatz: -5, partie: 'y' }]) {
    const { ctx } = umgebung();
    const box = document.createElement('div');
    const a = spiel.erstelle(box, ctx, kaputt);
    wahr(box.querySelector('.wb-start') && a.getStand().partie === null);
    a.zerstoere();
  }
});
