// Walze: Einsatz wählen, drehen, drei Symbole. Reines Spielgeld – kein Autoplay, keine Beinahe-Treffer.
// Jede Runde ist vor der Animation vollständig gebucht.
import { h, s, ladeStil } from '../../kern/dom.js';
import { erstelleMuenzLeiste, erstelleEinsatzWahl } from '../../kern/muenzleiste.js';
import * as L from './logik.js';

const DAUER_MS = 500;
const TAKT_MS = 80;

// Eigene Zeichnungen (viewBox 0 0 48 48) mit Spielfarbe – jede Form ist auch ohne Farbe erkennbar
const BILDER = [
  ['M24 5C24 5 10 22 10 30a14 14 0 0 0 28 0C38 22 24 5 24 5z', 5],
  ['M8 40C8 18 22 8 41 7c0 21-11 33-27 31l-4 5-3-2z', 3],
  ['M31 6A19 19 0 1 0 42 33 15 15 0 0 1 31 6z', 6],
  ['M24 4l5.9 13 14.1 1.5-10.5 9.5 3 14L24 35l-12.5 7 3-14L4 18.5 18.1 17z', 2],
  ['M6 13l10 9 8-14 8 14 10-9-4 24H10zM10 40h28v4H10z', 1],
];

export default {
  id: 'walze',
  name: 'Walze',
  beschreibung: 'Drei Walzen drehen – mit Spielmünzen.',
  standVersion: 1,

  erstelle(container, ctx, gespeichert) {
    ladeStil('spiele/walze/stil.css');

    let z = L.ausSpeicher(gespeichert) || frisch(10);
    let rng = ctx.zufall(z.seed, z.rng);
    let laeuft = null;        // { takt, ende, fertig() } während der Drehung

    function frisch(einsatz) {
      const r = ctx.zufall(ctx.neuerSeed());
      return { einsatz, letzte: null, seed: r.seed, rng: r.zustand() };
    }

    const symbolEl = (i) => s('svg', { viewBox: '0 0 48 48', class: 'wz-bild', 'aria-hidden': 'true' },
      s('path', { d: BILDER[i][0], fill: `var(--spielfarbe-${BILDER[i][1]})`, stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linejoin': 'round' }));

    const leiste = erstelleMuenzLeiste(ctx, { beiAenderung: () => aktualisiere() });
    const wahl = erstelleEinsatzWahl(ctx, {
      aktuell: z.einsatz,
      aendern: (n) => { z.einsatz = n; aktualisiere(); ctx.meldeAenderung(); },
    });
    const walzen = [0, 1, 2].map(() => h('div', { class: 'wz-walze' }));
    const anzeige = h('div', { class: 'wz-walzen', role: 'img' }, walzen);
    const ergebnis = h('p', { class: 'wz-ergebnis', role: 'status', 'aria-live': 'polite' });
    const knopf = h('button', {
      type: 'button', class: 'knopf primaer wz-drehen',
      on: { click: () => dreh(), keydown: (e) => { if (e.repeat) e.preventDefault(); } },
    }, 'Drehen');
    const hinweisEl = h('p', { class: 'wz-knapp leise' });

    const zeile = (bilder, text, faktorText) => h('tr', {},
      h('td', {}, h('span', { class: 'wz-mini' }, bilder.map(symbolEl)), h('span', {}, text)),
      h('td', { class: 'wz-faktor' }, faktorText));
    const tabelle = h('table', { class: 'wz-tabelle' },
      h('caption', {}, 'Auszahlung (Vielfaches des Einsatzes)'),
      h('tbody', {},
        L.SYMBOLE.map((sym, i) => zeile([i, i, i], `3 × ${sym.name}`, `× ${sym.drei}`)).reverse(),
        zeile([L.PAAR.symbol, L.PAAR.symbol], `genau 2 × ${L.SYMBOLE[L.PAAR.symbol].name}`, `× ${L.PAAR.faktor}`)));
    const hilfe = h('details', { class: 'wz-hilfe' },
      h('summary', {}, 'Regeln und Chancen'),
      h('p', {}, 'Jede Walze zieht unabhängig. Chance je Walze: ',
        L.SYMBOLE.map((sym) => `${sym.name} ${Math.round((sym.gewicht / L.GESAMTGEWICHT) * 100)} %`).join(', '), '.'),
      h('p', {}, 'Im Schnitt kommen von 100 eingesetzten Münzen 96,3 zurück. Auf Dauer verliert man also. Reines Spielgeld, nichts zu kaufen oder auszuzahlen.'));

    container.append(h('div', { class: 'wz' }, leiste.element, anzeige, ergebnis, wahl.element, knopf, hinweisEl, tabelle, hilfe));

    function zeige(w) {
      walzen.forEach((el, i) => el.replaceChildren(w ? symbolEl(w[i]) : h('span', { class: 'wz-leer' }, '–')));
    }

    function zeigeLetzte() {
      const l = z.letzte;
      zeige(l?.walzen);
      if (!l) {
        anzeige.setAttribute('aria-label', 'Walzen: noch nicht gedreht');
        ergebnis.textContent = '';
        return;
      }
      const namen = l.walzen.map((i) => L.SYMBOLE[i].name).join(', ');
      const f = L.faktor(l.walzen);
      anzeige.setAttribute('aria-label', `Walzen: ${namen}`);
      ergebnis.textContent = f ? `${namen}: × ${f}, ${l.einsatz * f} Münzen` : `${namen}: keine Auszahlung`;
    }

    // Der Münzstand wird hier bewusst nicht angezeigt, nur die Knöpfe
    function aktualisiere() {
      wahl.sperre(Boolean(laeuft));
      const knapp = !laeuft && z.einsatz > ctx.muenzen.stand();
      knopf.setAttribute('aria-disabled', String(Boolean(laeuft)));
      knopf.disabled = knapp;
      hinweisEl.textContent = knapp ? 'Der Einsatz ist höher als dein Münzstand.' : '';
    }

    function dreh() {
      if (laeuft) return;
      const einsatz = z.einsatz;
      if (einsatz > ctx.muenzen.stand()) { aktualisiere(); return; }
      const w = L.drehe(rng);
      const auszahlung = einsatz * L.faktor(w);
      if (!ctx.muenzen.setze(einsatz)) return;
      ctx.muenzen.abrechnen({ einsatz, auszahlung });
      z = { ...z, letzte: { einsatz, walzen: w }, rng: rng.zustand() };
      ctx.meldeAenderung();

      const fertig = () => {
        if (!laeuft) return;
        clearInterval(laeuft.takt);
        clearTimeout(laeuft.ende);
        laeuft = null;
        zeigeLetzte();
        leiste.runde(einsatz, auszahlung);
        aktualisiere();
      };
      laeuft = { takt: 0, ende: 0, fertig };
      ergebnis.textContent = '';
      aktualisiere();
      if (ctx.bewegungReduziert()) { fertig(); return; }
      let t = 0;
      laeuft.takt = setInterval(() => { t++; zeige([0, 1, 2].map((i) => (t + i * 2) % L.SYMBOLE.length)); }, TAKT_MS);
      laeuft.ende = setTimeout(fertig, DAUER_MS);
    }

    function setze(neuerStand) {
      laeuft?.fertig();
      z = neuerStand;
      rng = ctx.zufall(z.seed, z.rng);
      zeigeLetzte();
      aktualisiere();
    }

    zeigeLetzte();
    aktualisiere();

    return {
      getStand: () => ({ einsatz: z.einsatz, letzte: z.letzte, seed: z.seed, rng: [...z.rng] }),
      zusammenfassung: () => `Einsatz ${z.einsatz}`,
      kannRueckgaengig: () => false,
      rueckgaengig: () => false,
      neustart() { setze({ ...z, letzte: null }); ctx.meldeAenderung(); },
      neu() { setze(frisch(z.einsatz)); },
      zerstoere() {
        if (laeuft) { clearInterval(laeuft.takt); clearTimeout(laeuft.ende); laeuft = null; }
        container.replaceChildren();
      },
    };
  },
};
