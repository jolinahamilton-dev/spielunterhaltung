import { test, gleich, tief, wahr } from '../mini-test.js';
import * as L from '../../spiele/kugelfall/logik.js';
import spiel from '../../spiele/kugelfall/index.js';
import { erstelleMuenzen, START } from '../../kern/muenzen.js';
import { erstelleSpeicher } from '../../kern/speicher.js';
import { erstelleZufall } from '../../kern/zufall.js';
import { erstelleFarben } from '../../kern/farben.js';
import { falscherSpeicher } from '../kern/hilfen.js';

/** Spiel mit Test-Kontext; reduziert = ohne Animation */
function aufbau(stand = null, { reduziert = true } = {}) {
  const kasse = erstelleMuenzen(erstelleSpeicher({ backend: falscherSpeicher() }));
  const log = { aenderungen: 0 };
  const ctx = {
    muenzen: kasse.fuer('kugelfall'),
    zufall: erstelleZufall,
    neuerSeed: () => 'test',
    farben: { ...erstelleFarben({ wert: () => false, beobachte: () => () => {} }), musterAn: () => false, beobachte: () => () => {} },
    bewegungReduziert: () => reduziert,
    meldeAenderung: () => { log.aenderungen++; },
  };
  const el = document.createElement('div');
  return { kasse, el, log, i: spiel.erstelle(el, ctx, stand) };
}
const runden = (k) => k.bilanz().gesamt.runden;
const kopie = (x) => JSON.parse(JSON.stringify(x));

test('Kugelfall: Erwartungswert jeder Abwurfstelle liegt zwischen 0,95 und 1,0', () => {
  for (let s = 0; s < L.FAECHER.length; s++) {
    let summe = 0;
    for (let m = 0; m < 256; m++) summe += L.FAECHER[L.fach(s, Array.from({ length: 8 }, (_, i) => (m >> i) & 1))];
    const ew = summe / 256;
    wahr(ew >= 0.95 && ew <= 1, `Stelle ${s}: ${ew}`);
    wahr(Math.abs(ew - L.erwartung(s)) < 1e-9);
  }
});

test('Kugelfall: die Abwurfstelle ändert die Verteilung, Wände halten die Kugel drin', () => {
  wahr(L.verteilung(0)[0] > 0.2 && L.verteilung(4)[0] < 0.01);
  wahr(L.pfad(0, [0, 0, 0, 0, 0, 0, 0, 0]).every((x) => x >= 0 && x <= L.BREITE));
  gleich(L.fach(8, [1, 1, 1, 1, 1, 1, 1, 1]), 8);
  for (const e of [10, 25, 50, 100]) L.FAECHER.forEach((f, i) => wahr(Math.abs(L.auszahlung(e, i) - e * f) < 1e-9));
});

test('Kugelfall: eine Runde bucht genau einmal, Stand überlebt Neuladen', () => {
  const { kasse, el, i } = aufbau();
  el.querySelectorAll('.kf-stelle')[0].click();
  el.querySelector('.kf-los').click();
  const stand = i.getStand();
  gleich(stand.stelle, 0);
  gleich(runden(kasse), 1);
  gleich(kasse.stand(), START - 10 + L.auszahlung(10, L.fach(0, stand.letzte.wege)));
  tief(aufbau(kopie(stand)).i.getStand(), stand);
});

test('Kugelfall: während des Falls keine zweite Runde', () => {
  const { kasse, el, i } = aufbau(null, { reduziert: false });
  el.querySelector('.kf-los').click();
  el.querySelector('.kf-los').click();
  gleich(runden(kasse), 1);
  i.neu();
  gleich(runden(kasse), 1);
  i.zerstoere();
});

test('Kugelfall: kaputte Stände werden abgelehnt', () => {
  const gut = aufbau().i.getStand();
  for (const k of [null, 'x', {}, { ...gut, stelle: -1 }, { ...gut, rng: null }, { ...gut, letzte: { einsatz: 10, stelle: 0, wege: [0, 1] } }]) {
    gleich(L.ausSpeicher(k), null);
    gleich(aufbau(k).i.getStand().letzte, null);
  }
});
