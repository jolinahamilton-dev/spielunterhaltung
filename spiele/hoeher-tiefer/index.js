// „Höher oder tiefer“ mit Spielmünzen. Tasten: Pfeil hoch/runter tippen, S sichern, Enter neue Runde.
import { h, ladeStil } from '../../kern/dom.js';
import { erstelleMuenzLeiste, erstelleEinsatzWahl } from '../../kern/muenzleiste.js';
import { karteEl, kartenName } from './karten.js';
import { erstelleTisch } from './tisch.js';
import * as L from './logik.js';

const zahl = (n) => n.toLocaleString('de-DE');
const fTxt = (f) => `×${(f / 100).toLocaleString('de-DE', { minimumFractionDigits: 2 })}`;

export default {
  id: 'hoeher-tiefer',
  name: 'Höher oder tiefer',
  beschreibung: 'Die nächste Karte schätzen und den Topf rechtzeitig sichern – nur mit Spielmünzen.',
  standVersion: 1,

  erstelle(container, ctx, gespeichert) {
    ladeStil('spiele/hoeher-tiefer/karten.css');
    ladeStil('spiele/hoeher-tiefer/stil.css');
    const tisch = erstelleTisch(ctx);
    let einsatz = L.EINSAETZE[0];
    let runde = null;
    let hinweisText = '';

    // ---------- Stand laden ----------
    if (gespeichert && typeof gespeichert === 'object') {
      if (L.EINSAETZE.includes(gespeichert.einsatz)) einsatz = gespeichert.einsatz;
      runde = L.pruefeRunde(gespeichert.runde);
      // Offen gespeichert, aber längst gebucht (oder nie begonnen) → nicht weiterspielen
      if (runde && !L.lage(runde).zuEnde && !tisch.istOffen(runde.nr)) {
        runde = null;
        hinweisText = 'Diese Runde wurde bereits abgerechnet.';
      }
    }

    // ---------- DOM ----------
    const leiste = erstelleMuenzLeiste(ctx, { beiAenderung: () => zeichne() });
    const wahl = erstelleEinsatzWahl(ctx, { aktuell: einsatz, aendern: (n) => { einsatz = n; ctx.meldeAenderung(); zeichne(); } });
    const karten = h('div', { class: 'ht-buehne' });
    const verlauf = h('div', { class: 'ht-verlauf', 'aria-label': 'Bisherige Karten' });
    const topfEl = h('p', { class: 'ht-topf' });
    const status = h('p', { class: 'ht-status', role: 'status', 'aria-live': 'polite' });
    const knopf = (klasse, text, fn) => h('button', { type: 'button', class: `knopf ${klasse}`, on: { click: fn } }, text);
    const kHoch = knopf('ht-tipp ht-hoch', '', () => setzeTipp('h'));
    const kTief = knopf('ht-tipp ht-tief', '', () => setzeTipp('t'));
    const kSichern = knopf('primaer ht-breit ht-sichern', '', () => sichern());
    const kStart = knopf('primaer ht-breit ht-start', '', () => starte());
    const tipps = h('div', { class: 'ht-knoepfe' }, kTief, kHoch);
    const wurzel = h('div', { class: 'ht' }, leiste.element, wahl.element, karten, topfEl, status, tipps, kSichern, kStart, verlauf,
      h('p', { class: 'ht-regeln leise' }, '2 ist am niedrigsten, Ass am höchsten. Ein Blatt mit 52 Karten je Runde. '
        + 'Treffer: Topf mal Faktor – er richtet sich fair nach den Karten, die noch im Blatt sind. '
        + 'Gleicher Wert: Der Topf bleibt, es geht weiter. Daneben: Der Einsatz ist weg. „Sichern“ geht jederzeit.'));
    container.append(wurzel);

    const laeuft = () => runde !== null && !L.lage(runde).zuEnde;

    // ---------- Ablauf ----------
    function starte() {
      if (laeuft() || !ctx.muenzen.setze(einsatz)) return;
      runde = L.neueRunde(tisch.neueNummer(), einsatz, ctx.zufall(ctx.neuerSeed()));
      hinweisText = '';
      leiste.aktualisiere();
      ctx.meldeAenderung();
      zeichne();
      kSichern.focus({ preventScroll: true });
    }

    function buche() {
      const l = L.lage(runde);
      const aus = l.verloren ? 0 : l.topf;
      if (tisch.abrechnen(runde.nr, runde.einsatz, aus)) leiste.runde(runde.einsatz, aus);
    }

    function setzeTipp(t) {
      if (!laeuft()) return;
      const neu = L.tippe(runde, t);
      if (!neu) return;
      runde = neu;
      hinweisText = '';
      if (L.lage(runde).zuEnde) buche();
      ctx.meldeAenderung();
      zeichne();
    }

    function sichern() {
      if (!laeuft()) return;
      runde = { ...runde, gesichert: true };
      buche();
      ctx.meldeAenderung();
      zeichne();
    }

    function zeichne() {
      const hatteFokus = wurzel.contains(document.activeElement);
      const l = runde ? L.lage(runde) : null;
      const offen = !!l && !l.zuEnde;
      wahl.sperre(offen);
      karten.replaceChildren(karteEl(l ? l.karte : null));
      verlauf.replaceChildren(...(l ? l.gezogen.slice(0, -1).slice(-6).map((k) => karteEl(k, { klasse: 'ht-klein' })) : []));
      topfEl.textContent = offen ? `Topf: ${zahl(l.topf)} Münzen` : '';

      let text = hinweisText;
      if (l) {
        const art = { treffer: 'Treffer.', gleich: 'Gleicher Wert – der Topf bleibt.', daneben: 'Daneben.' }[l.letzter] ?? '';
        if (l.verloren) text = `${art} ${kartenName(l.karte)}. Der Einsatz von ${zahl(runde.einsatz)} ist verloren.`;
        else if (l.zuEnde) text = `${zahl(l.topf)} Münzen gesichert.`;
        else text = art ? `${art} Und die nächste Karte?` : 'Ist die nächste Karte höher oder tiefer?';
      }
      status.textContent = text;

      tipps.hidden = kSichern.hidden = !offen;
      if (offen) {
        for (const [k, t, pfeil, name] of [[kHoch, 'h', '▲', 'Höher'], [kTief, 't', '▼', 'Tiefer']]) {
          const f = L.faktor100(l.karte, l.rest, t);
          k.disabled = !f;
          k.replaceChildren(h('span', { text: `${pfeil} ${name}` }), h('small', { text: f ? fTxt(f) : 'unmöglich' }));
        }
        const g = L.zaehle(l.karte, l.rest);
        kSichern.textContent = `Münzen sichern (${zahl(l.topf)})`;
        kSichern.title = `Im Blatt: ${g.hoeher} höher, ${g.tiefer} tiefer, ${g.gleich} gleich`;
      }
      kStart.hidden = offen;
      kStart.disabled = ctx.muenzen.stand() < einsatz;
      kStart.textContent = kStart.disabled ? 'Nicht genug Münzen' : `Runde beginnen (Einsatz ${einsatz})`;
      const f = document.activeElement;
      if (hatteFokus && (!wurzel.contains(f) || f.disabled || f.closest('[hidden]'))) {
        (offen ? kSichern : kStart).focus({ preventScroll: true });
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
        if (laeuft() && tisch.abrechnen(runde.nr, runde.einsatz, 0)) {
          leiste.runde(runde.einsatz, 0);
          text = `Die offene Runde wurde aufgegeben – der Einsatz von ${zahl(runde.einsatz)} ist verloren.`;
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
        if (!laeuft()) return false;
        if (t === 'arrowup') setzeTipp('h');
        else if (t === 'arrowdown') setzeTipp('t');
        else if (t === 's') sichern();
        else return false;
        return true;
      },
      zusammenfassung: () => (laeuft() ? `Topf ${zahl(L.lage(runde).topf)}` : `Einsatz ${einsatz}`),
      zerstoere() { wurzel.remove(); },
    };
  },
};
