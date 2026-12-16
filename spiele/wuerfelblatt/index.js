// „Würfelblatt“ mit Spielmünzen. Tasten: 1–5 Würfel festhalten, W würfeln, Enter neue Partie.
import { h, s, ladeStil } from '../../kern/dom.js';
import { erstelleMuenzLeiste, erstelleEinsatzWahl } from '../../kern/muenzleiste.js';
import { erstelleTisch } from '../hoeher-tiefer/tisch.js';
import * as L from './logik.js';

const zahl = (n) => n.toLocaleString('de-DE');
// Augen auf einem 3×3-Raster
const PUNKT = [[12, 12], [20, 12], [28, 12], [12, 20], [20, 20], [28, 20], [12, 28], [20, 28], [28, 28]];
const AUGEN = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];

const wuerfelSvg = (n) => s('svg', { viewBox: '0 0 40 40', 'aria-hidden': 'true' },
  s('rect', { x: 2, y: 2, width: 36, height: 36, rx: 7, class: 'wb-koerper' }),
  AUGEN[n].map((p) => s('circle', { cx: PUNKT[p][0], cy: PUNKT[p][1], r: 3.2, class: 'wb-auge' })));

export default {
  id: 'wuerfelblatt',
  name: 'Würfelblatt',
  beschreibung: 'Fünf Würfel, drei Würfe, elf Felder füllen – Auszahlung nach Punkten, nur mit Spielmünzen.',
  standVersion: 1,

  erstelle(container, ctx, gespeichert) {
    ladeStil('spiele/wuerfelblatt/stil.css');
    const tisch = erstelleTisch(ctx);
    let einsatz = L.EINSAETZE[0];
    let partie = null;
    let hinweisText = '';

    if (gespeichert && typeof gespeichert === 'object') {
      if (L.EINSAETZE.includes(gespeichert.einsatz)) einsatz = gespeichert.einsatz;
      partie = L.pruefePartie(gespeichert.partie);
      if (partie && !L.istFertig(partie) && !tisch.istOffen(partie.nr)) {
        partie = null;
        hinweisText = 'Diese Partie wurde bereits abgerechnet.';
      }
    }

    // ---------- DOM ----------
    const leiste = erstelleMuenzLeiste(ctx, { beiAenderung: () => zeichne() });
    const wahl = erstelleEinsatzWahl(ctx, { aktuell: einsatz, aendern: (n) => { einsatz = n; ctx.meldeAenderung(); zeichne(); } });
    const wuerfel = [0, 1, 2, 3, 4].map((i) => h('button', { type: 'button', class: 'wb-wuerfel', on: { click: () => halte(i) } }));
    const kWurf = h('button', { type: 'button', class: 'knopf primaer wb-breit wb-wurf', on: { click: () => wuerfle() } });
    const kStart = h('button', { type: 'button', class: 'knopf primaer wb-breit wb-start', on: { click: () => starte() } });
    const status = h('p', { class: 'wb-status', role: 'status', 'aria-live': 'polite' });
    const felder = L.FELDER.map((f) => {
      const punkte = h('span', { class: 'wb-punkte' });
      const element = h('button', { type: 'button', class: 'wb-feld', dataset: { feld: f.id }, on: { click: () => trageEin(f.id) } },
        h('span', { class: 'wb-name' }, h('strong', { text: f.name }), h('small', { class: 'leise', text: f.regel })), punkte);
      return { f, element, punkte };
    });
    const summe = h('p', { class: 'wb-summe' });
    const zeilen = L.TABELLE.map((z, i) => {
      const oben = L.TABELLE[i - 1];
      const bereich = !oben ? `ab ${z.ab}` : z.ab === 0 ? `unter ${oben.ab}` : `${z.ab} – ${oben.ab - 1}`;
      return h('tr', null, h('th', { scope: 'row', text: bereich }), h('td', { text: `× ${z.faktor.toLocaleString('de-DE')}` }));
    });
    const wurzel = h('div', { class: 'wb' }, leiste.element, wahl.element,
      h('div', { class: 'wb-reihe', role: 'group', 'aria-label': 'Würfel' }, wuerfel),
      status, kWurf, kStart,
      h('div', { class: 'wb-blatt', role: 'group', 'aria-label': 'Felder' }, felder.map((x) => x.element)),
      summe,
      h('table', { class: 'wb-tabelle' }, h('caption', { text: 'Auszahlung: Einsatz mal Faktor (abgerundet)' }),
        h('thead', null, h('tr', null, h('th', { scope: 'col', text: 'Punkte' }), h('th', { scope: 'col', text: 'Faktor' }))),
        h('tbody', null, zeilen)),
      h('p', { class: 'wb-regeln leise' }, 'Ein Einsatz gilt für eine Partie mit elf Runden. Je Runde bis zu drei Würfe; '
        + 'angetippte Würfel bleiben liegen. Danach ein freies Feld füllen – jedes nur einmal, auch mit 0 Punkten.'));
    container.append(wurzel);

    const laeuft = () => partie !== null && !L.istFertig(partie);

    // ---------- Ablauf ----------
    function weiter(neu) {
      if (!neu) return;
      partie = neu;
      hinweisText = '';
      if (L.istFertig(partie)) {
        const aus = L.auszahlung(partie.einsatz, L.gesamt(partie));
        if (tisch.abrechnen(partie.nr, partie.einsatz, aus)) leiste.runde(partie.einsatz, aus);
      }
      ctx.meldeAenderung();
      zeichne();
    }
    function starte() {
      if (laeuft() || !ctx.muenzen.setze(einsatz)) return;
      partie = L.neuePartie(tisch.neueNummer(), einsatz, ctx.neuerSeed());
      hinweisText = '';
      leiste.aktualisiere();
      ctx.meldeAenderung();
      zeichne();
      kWurf.focus({ preventScroll: true });
    }
    const halte = (i) => { if (laeuft()) weiter(L.halte(partie, i)); };
    const wuerfle = () => { if (laeuft()) weiter(L.wuerfle(partie)); };
    const trageEin = (id) => { if (laeuft()) weiter(L.trageEin(partie, id)); };

    function zeichne() {
      const hatteFokus = wurzel.contains(document.activeElement);
      const offen = laeuft();
      wahl.sperre(offen);
      wuerfel.forEach((k, i) => {
        const n = partie ? partie.wuerfel[i] : 0;
        const fest = offen && partie.halten[i];
        k.replaceChildren(wuerfelSvg(n), h('small', { text: fest ? 'fest' : '' }));
        k.classList.toggle('wb-fest', fest);
        k.disabled = !offen || partie.wurf >= L.WUERFE;
        k.setAttribute('aria-pressed', String(fest));
        k.setAttribute('aria-label', n ? `Würfel ${i + 1}: ${n}${fest ? ', festgehalten' : ''}` : `Würfel ${i + 1}`);
      });

      for (const { f, element, punkte } of felder) {
        const belegt = !!partie && Object.hasOwn(partie.felder, f.id);
        const wert = belegt ? partie.felder[f.id] : offen ? f.punkte(partie.wuerfel) : null;
        element.disabled = !offen || belegt;
        element.classList.toggle('wb-belegt', belegt);
        punkte.textContent = wert === null ? '–' : belegt ? `${wert} ✓` : `+${wert}`;
        element.setAttribute('aria-label', `${f.name}, ${f.regel}. ${belegt ? `Eingetragen: ${wert}` : wert === null ? 'frei' : `jetzt ${wert} Punkte`}`);
      }

      const p = partie ? L.gesamt(partie) : 0;
      summe.textContent = partie ? `Summe: ${p} Punkte` : '';
      const fertig = !!partie && L.istFertig(partie);
      zeilen.forEach((z, i) => z.classList.toggle('wb-treffer', fertig && L.TABELLE.findIndex((t) => p >= t.ab) === i));

      status.textContent = offen
        ? `Runde ${Object.keys(partie.felder).length + 1} von ${L.FELDER.length} · Wurf ${partie.wurf} von ${L.WUERFE}`
        : fertig ? `Partie beendet: ${p} Punkte, Auszahlung ${zahl(L.auszahlung(partie.einsatz, p))} Münzen.` : hinweisText;

      kWurf.hidden = !offen;
      if (offen) {
        const rest = L.WUERFE - partie.wurf;
        kWurf.disabled = rest === 0 || partie.halten.every(Boolean);
        kWurf.textContent = rest ? `Würfeln (noch ${rest})` : 'Jetzt ein Feld wählen';
      }
      kStart.hidden = offen;
      kStart.disabled = ctx.muenzen.stand() < einsatz;
      kStart.textContent = kStart.disabled ? 'Nicht genug Münzen' : `Partie beginnen (Einsatz ${einsatz})`;
      const a = document.activeElement;
      if (hatteFokus && (!wurzel.contains(a) || a.disabled || a.closest('[hidden]'))) {
        const ziel = !offen ? kStart : !kWurf.disabled ? kWurf : felder.find((x) => !x.element.disabled).element;
        ziel.focus({ preventScroll: true });
      }
    }

    zeichne();

    return {
      getStand: () => ({ einsatz, partie }),
      kannRueckgaengig: () => false,
      rueckgaengig: () => false,
      neustart() {
        if (laeuft()) ctx.meldung('Eine laufende Partie lässt sich nicht neu starten.');
      },
      neu() {
        let text = '';
        if (laeuft() && tisch.abrechnen(partie.nr, partie.einsatz, 0)) {
          leiste.runde(partie.einsatz, 0);
          text = `Die offene Partie wurde aufgegeben – der Einsatz von ${zahl(partie.einsatz)} ist verloren.`;
        }
        partie = null;
        hinweisText = text;
        if (text) ctx.meldung(text);
        zeichne();
      },
      onTaste(e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return false;
        const t = e.key.toLowerCase();
        if (t === 'enter' && !laeuft() && !e.target?.closest?.('button, a')) { starte(); return true; }
        if (!laeuft()) return false;
        if (t >= '1' && t <= '5' && t.length === 1) halte(Number(t) - 1);
        else if (t === 'w') wuerfle();
        else return false;
        return true;
      },
      zusammenfassung: () => (laeuft() ? `${L.gesamt(partie)} Punkte, Partie läuft` : `Einsatz ${einsatz}`),
      zerstoere() { wurzel.remove(); },
    };
  },
};
