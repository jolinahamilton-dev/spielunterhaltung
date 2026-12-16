// „21“ mit Spielmünzen. Tasten: K Karte, S stehen, V verdoppeln, Enter geben.
import { h, ladeStil } from '../../kern/dom.js';
import { erstelleMuenzLeiste, erstelleEinsatzWahl } from '../../kern/muenzleiste.js';
import { karteEl } from '../hoeher-tiefer/karten.js';
import { erstelleTisch } from '../hoeher-tiefer/tisch.js';
import * as L from './logik.js';

const zahl = (n) => n.toLocaleString('de-DE');
const TEXT = {
  blatt: 'Blatt 21! Du bekommst 3 : 2.',
  gewonnen: 'Du gewinnst.',
  gleich: 'Gleichstand – dein Einsatz kommt zurück.',
  verloren: 'Der Geber gewinnt.',
  ueber: 'Über 21 – der Geber gewinnt.',
};

export default {
  id: 'einundzwanzig',
  name: '21',
  beschreibung: 'Karten ziehen und näher an 21 kommen als der Geber – nur mit Spielmünzen.',
  standVersion: 1,

  erstelle(container, ctx, gespeichert) {
    ladeStil('spiele/hoeher-tiefer/karten.css');
    ladeStil('spiele/einundzwanzig/stil.css');
    const tisch = erstelleTisch(ctx);
    let einsatz = L.EINSAETZE[0];
    let runde = null;
    let hinweisText = '';

    if (gespeichert && typeof gespeichert === 'object') {
      if (L.EINSAETZE.includes(gespeichert.einsatz)) einsatz = gespeichert.einsatz;
      runde = L.pruefeRunde(gespeichert.runde);
      if (runde && !L.lage(runde).fertig && !tisch.istOffen(runde.nr)) {
        runde = null;
        hinweisText = 'Diese Runde wurde bereits abgerechnet.';
      }
    }

    // ---------- DOM ----------
    const leiste = erstelleMuenzLeiste(ctx, { beiAenderung: () => zeichne() });
    const wahl = erstelleEinsatzWahl(ctx, { aktuell: einsatz, aendern: (n) => { einsatz = n; ctx.meldeAenderung(); zeichne(); } });
    const platz = (name) => {
      const titel = h('h2', { class: 'ez-titel' });
      const karten = h('div', { class: 'ez-karten' });
      return { titel, karten, element: h('section', { class: 'ez-platz', 'aria-label': name }, titel, karten) };
    };
    const geber = platz('Geber');
    const spieler = platz('Du');
    const status = h('p', { class: 'ez-status', role: 'status', 'aria-live': 'polite' });
    const knopf = (klasse, text, fn) => h('button', { type: 'button', class: `knopf ${klasse}`, on: { click: fn } }, text);
    const kKarte = knopf('ez-karte', 'Karte', () => aktion('k'));
    const kSteh = knopf('ez-stehen', 'Stehen', () => aktion('s'));
    const kDoppel = knopf('ez-doppeln', 'Verdoppeln', () => aktion('v'));
    const kStart = knopf('primaer ez-breit ez-start', '', () => starte());
    const aktionen = h('div', { class: 'ez-knoepfe' }, kKarte, kSteh, kDoppel);
    const wurzel = h('div', { class: 'ez' }, leiste.element, wahl.element, geber.element, spieler.element, status, aktionen, kStart,
      h('p', { class: 'ez-regeln leise' }, 'Der Geber zieht bis 16 und steht ab 17 (auch mit Ass + 6). '
        + 'Bube, Dame, König zählen 10, das Ass 1 oder 11. Sieg zahlt 1 : 1, Blatt 21 (zwei Karten) 3 : 2, abgerundet. '
        + 'Verdoppeln nur mit den ersten zwei Karten: doppelter Einsatz, genau eine Karte. '
        + 'Ein Blatt mit 52 Karten je Runde.'));
    container.append(wurzel);

    const laeuft = () => runde !== null && !L.lage(runde).fertig;

    // ---------- Ablauf ----------
    function buche() {
      const l = L.lage(runde);
      if (tisch.abrechnen(runde.nr, l.einsatz, l.auszahlung)) leiste.runde(l.einsatz, l.auszahlung);
    }

    function starte() {
      if (laeuft() || !ctx.muenzen.setze(einsatz)) return;
      runde = L.neueRunde(tisch.neueNummer(), einsatz, ctx.zufall(ctx.neuerSeed()));
      hinweisText = '';
      leiste.aktualisiere();
      if (L.lage(runde).fertig) buche();
      ctx.meldeAenderung();
      zeichne();
      (laeuft() ? kKarte : kStart).focus({ preventScroll: true });
    }

    function aktion(a) {
      if (!laeuft()) return;
      const neu = L.handle(runde, a);
      if (!neu) return;
      if (a === 'v' && !ctx.muenzen.setze(runde.einsatz)) return;
      runde = neu;
      leiste.aktualisiere();
      if (L.lage(runde).fertig) buche();
      ctx.meldeAenderung();
      zeichne();
    }

    function zeichne() {
      const hatteFokus = wurzel.contains(document.activeElement);
      const l = runde ? L.lage(runde) : null;
      const offen = !!l && !l.fertig;
      wahl.sperre(offen);

      if (l) {
        geber.karten.replaceChildren(...(offen ? [karteEl(l.geber[0]), karteEl(null)] : l.geber.map((k) => karteEl(k))));
        spieler.karten.replaceChildren(...l.spieler.map((k) => karteEl(k)));
        geber.titel.textContent = `Geber: ${L.handwert(offen ? [l.geber[0]] : l.geber).summe}${offen ? ' + verdeckte Karte' : ''}`;
        const w = L.handwert(l.spieler);
        spieler.titel.textContent = `Du: ${w.summe}${w.weich && w.summe < 21 ? ' (Ass als 11)' : ''} · Einsatz ${zahl(l.einsatz)}`;
      } else {
        geber.karten.replaceChildren(karteEl(null), karteEl(null));
        spieler.karten.replaceChildren(karteEl(null), karteEl(null));
        geber.titel.textContent = 'Geber';
        spieler.titel.textContent = 'Du';
      }
      status.textContent = !l ? hinweisText : offen ? 'Karte oder stehen?' : TEXT[l.ergebnis];

      aktionen.hidden = !offen;
      kDoppel.disabled = !offen || !L.kannVerdoppeln(l) || ctx.muenzen.stand() < runde.einsatz;
      kStart.hidden = offen;
      kStart.disabled = ctx.muenzen.stand() < einsatz;
      kStart.textContent = kStart.disabled ? 'Nicht genug Münzen' : `Geben (Einsatz ${einsatz})`;
      const f = document.activeElement;
      if (hatteFokus && (!wurzel.contains(f) || f.disabled || f.closest('[hidden]'))) {
        (offen ? kKarte : kStart).focus({ preventScroll: true });
      }
    }

    zeichne();

    return {
      getStand: () => ({ einsatz, runde }),
      kannRueckgaengig: () => false,
      rueckgaengig: () => false,
      neustart() {
        if (laeuft()) ctx.meldung('Eine laufende Runde lässt sich nicht neu starten.');
      },
      neu() {
        let text = '';
        if (laeuft()) {
          const summe = L.lage(runde).einsatz;
          if (tisch.abrechnen(runde.nr, summe, 0)) {
            leiste.runde(summe, 0);
            text = `Die offene Runde wurde aufgegeben – der Einsatz von ${zahl(summe)} ist verloren.`;
          }
        }
        runde = null;
        hinweisText = text;
        if (text) ctx.meldung(text);
        zeichne();
      },
      onTaste(e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return false;
        const t = e.key.toLowerCase();
        if (t === 'enter' && !laeuft() && !e.target?.closest?.('button, a')) { starte(); return true; }
        if (!laeuft() || !['k', 's', 'v'].includes(t)) return false;
        aktion(t);
        return true;
      },
      zusammenfassung: () => (laeuft() ? 'Runde läuft' : `Einsatz ${einsatz}`),
      zerstoere() { wurzel.remove(); },
    };
  },
};
