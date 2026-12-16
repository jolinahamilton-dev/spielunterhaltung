// Spielmünzen und Bilanz
import { test, wahr, gleich } from '../mini-test.js';
import { erstelleMuenzen, bereinige, START } from '../../kern/muenzen.js';
import { erstelleSpeicher } from '../../kern/speicher.js';
import { falscherSpeicher } from './hilfen.js';

function neu(zeit = { t: new Date(2026, 11, 16, 12).getTime() }) {
  const speicher = erstelleSpeicher({ backend: falscherSpeicher() });
  return { m: erstelleMuenzen(speicher, { jetzt: () => zeit.t }), zeit };
}

test('Münzen: Einsatz, Auszahlung und Bilanz', () => {
  const { m } = neu();
  gleich(m.stand(), START);
  wahr(m.setze(100));
  gleich(m.stand(), START - 100);
  wahr(m.abrechnen('walze', { einsatz: 100, auszahlung: 250 }));
  gleich(m.stand(), START + 150);
  gleich(m.bilanz('heute').gesamt.ergebnis, 150);
  gleich(m.kennzahlen().groessterGewinn, 150);
});

test('Münzen: nicht gedeckte und ungültige Einsätze werden abgelehnt', () => {
  const { m } = neu();
  for (const n of [0, -5, 1.5, START + 1, NaN, '10']) wahr(!m.setze(n), String(n));
  wahr(!m.abrechnen('__proto__', { einsatz: 1, auszahlung: 1 }));
  gleich(m.stand(), START);
});

test('Münzen: Auffüllen nur bei leerer Kasse und nie als Gewinn', () => {
  const { m } = neu();
  wahr(!m.auffuellen());
  m.setze(START);
  m.abrechnen('walze', { einsatz: START, auszahlung: 0 });
  wahr(m.auffuellen());
  gleich(m.stand(), START);
  gleich(m.bilanz().gesamt.ergebnis, -START);
  gleich(m.bilanz().aufgefuellt.summe, START);
});

test('Münzen: Zeiträume', () => {
  const { m, zeit } = neu();
  const tag = 24 * 3600 * 1000;
  const jetzt = zeit.t;
  for (const alter of [10, 3, 0]) { zeit.t = jetzt - alter * tag; m.setze(10); m.abrechnen('rad', { einsatz: 10, auszahlung: 0 }); }
  zeit.t = jetzt;
  gleich(m.bilanz('heute').gesamt.runden, 1);
  gleich(m.bilanz('woche').gesamt.runden, 2);
  gleich(m.bilanz('alles').gesamt.runden, 3);
  m.zuruecksetzen();
  gleich(m.bilanz().gesamt.runden, 0);
  gleich(m.stand(), START - 30);
});

test('Münzen: kaputte Daten', () => {
  for (const roh of [null, 'x', [], { v: 1, stand: -1, alles: { '<b>': [1, 1, 1], rad: [1, 'x', 1] }, verlauf: 'nein' }]) {
    const d = bereinige(roh);
    gleich(d.stand, START);
    gleich(Object.keys(d.alles).length, 0);
  }
});
