import { test, gleich, tief, wahr } from '../mini-test.js';
import * as L from '../../spiele/gluecksrad/logik.js';
import spiel from '../../spiele/gluecksrad/index.js';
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
    muenzen: kasse.fuer('gluecksrad'),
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

test('Glücksrad: Segmente passen zu den Angaben, Erwartungswert je Farbe 96 %', () => {
  gleich(L.RAD.length, 25);
  L.FARBEN.forEach((f, w) => {
    gleich(L.RAD.filter((x) => x === w).length, f.anzahl);
    let summe = 0;
    for (let s = 0; s < L.RAD.length; s++) summe += L.faktor(w, s);
    gleich(summe, 24);
  });
});

test('Glücksrad: eine Runde bucht genau einmal, Stand überlebt Neuladen', () => {
  const { kasse, el, i } = aufbau();
  el.querySelectorAll('.gr-farbe')[2].click();
  el.querySelector('.gr-drehen').click();
  const stand = i.getStand();
  gleich(stand.farbe, 2);
  gleich(runden(kasse), 1);
  gleich(kasse.stand(), START - 10 + 10 * L.faktor(2, stand.letzte.segment));
  tief(aufbau(kopie(stand)).i.getStand(), stand);
});

test('Glücksrad: während der Drehung weder zweite Runde noch Farbwechsel', () => {
  const { kasse, el, i } = aufbau(null, { reduziert: false });
  el.querySelector('.gr-drehen').click();
  el.querySelector('.gr-drehen').click();
  el.querySelectorAll('.gr-farbe')[1].click();
  gleich(runden(kasse), 1);
  gleich(i.getStand().farbe, 0);
  i.zerstoere();
});

test('Glücksrad: kaputte Stände werden abgelehnt', () => {
  const gut = aufbau().i.getStand();
  for (const k of [null, [], {}, { ...gut, farbe: 4 }, { ...gut, seed: '' }, { ...gut, letzte: { einsatz: 10, farbe: 0, segment: 25 } }]) {
    gleich(L.ausSpeicher(k), null);
    gleich(aufbau(k).i.getStand().letzte, null);
  }
});
