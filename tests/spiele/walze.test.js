import { test, gleich, tief, wahr } from '../mini-test.js';
import * as L from '../../spiele/walze/logik.js';
import spiel from '../../spiele/walze/index.js';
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
    muenzen: kasse.fuer('walze'),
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

test('Walze: Erwartungswert über alle 8000 Fälle ist 96,3 %', () => {
  gleich(L.GESAMTGEWICHT, 20);
  let summe = 0;
  for (let a = 0; a < 20; a++) for (let b = 0; b < 20; b++) for (let c = 0; c < 20; c++) summe += L.faktor([a, b, c].map(L.symbolVon));
  gleich(summe, 7706);
  wahr(summe / 8000 >= 0.95 && summe / 8000 <= 1);
});

test('Walze: Auszahlungsregeln', () => {
  gleich(L.faktor([4, 4, 4]), 200);
  gleich(L.faktor([0, 1, 0]), 1);
  gleich(L.faktor([1, 1, 0]), 0);
  gleich(L.faktor([0, 0, 0]), 5);
});

test('Walze: eine Runde bucht genau einmal, Stand überlebt Neuladen', () => {
  const { kasse, el, i, log } = aufbau();
  el.querySelector('.wz-drehen').click();
  const stand = i.getStand();
  gleich(runden(kasse), 1);
  gleich(kasse.stand(), START - 10 + 10 * L.faktor(stand.letzte.walzen));
  gleich(log.aenderungen, 1);
  const zwei = aufbau(kopie(stand));
  tief(zwei.i.getStand(), stand);
  gleich(runden(zwei.kasse), 0, 'Laden bucht nichts');
});

test('Walze: während der Drehung keine zweite Runde; Neu bucht nicht doppelt', () => {
  const { kasse, el, i } = aufbau(null, { reduziert: false });
  const knopf = el.querySelector('.wz-drehen');
  knopf.click();
  knopf.click();
  gleich(runden(kasse), 1);
  i.neu();
  gleich(runden(kasse), 1);
  gleich(i.getStand().letzte, null);
  i.zerstoere();
});

test('Walze: kaputte Stände führen zu einem neuen Spiel', () => {
  const gut = aufbau().i.getStand();
  for (const k of [null, 5, 'x', {}, { ...gut, einsatz: 11 }, { ...gut, rng: [1, 2] }, { ...gut, letzte: { einsatz: 10, walzen: [0, 1, 9] } }]) {
    gleich(L.ausSpeicher(k), null);
    gleich(aufbau(k).i.getStand().letzte, null);
  }
});
