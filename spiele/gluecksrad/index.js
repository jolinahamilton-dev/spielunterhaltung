// Glücksrad: Farbe wählen, drehen. Reines Spielgeld – kein Autoplay; jede Runde ist vor der Drehung gebucht.
// Bedienung: Klick/Tippen oder Tab + Enter; Pfeiltasten wechseln die Farbe.
import { h, s, ladeStil } from '../../kern/dom.js';
import { erstelleMuenzLeiste, erstelleEinsatzWahl } from '../../kern/muenzleiste.js';
import * as L from './logik.js';

const DAUER_MS = 700;
const SCHRITT = 360 / L.RAD.length;

export default {
  id: 'gluecksrad',
  name: 'Glücksrad',
  beschreibung: 'Auf eine Farbe setzen und das Rad drehen – mit Spielmünzen.',
  standVersion: 1,

  erstelle(container, ctx, gespeichert) {
    ladeStil('spiele/gluecksrad/stil.css');

    let z = L.ausSpeicher(gespeichert) || frisch(10, 0);
    let rng = ctx.zufall(z.seed, z.rng);
    let laeuft = null;     // { ende, fertig() } während der Drehung
    let winkel = 0;

    function frisch(einsatz, farbe) {
      const r = ctx.zufall(ctx.neuerSeed());
      return { einsatz, farbe, letzte: null, seed: r.seed, rng: r.zustand() };
    }

    const punkt = (grad, r) => {
      const w = ((grad - 90) * Math.PI) / 180;
      return `${(r * Math.cos(w)).toFixed(2)} ${(r * Math.sin(w)).toFixed(2)}`;
    };
    const symbolSvg = (f, attrs) => s('svg', { viewBox: '0 0 10 10', 'aria-hidden': 'true', ...attrs },
      s('path', { d: ctx.farben.symbolPfad(f), 'fill-rule': 'evenodd', class: 'gr-symbol' }));

    const scheibe = s('g', { class: 'gr-scheibe' });
    const rad = s('svg', { viewBox: '-104 -112 208 216', class: 'gr-rad', role: 'img' },
      scheibe,
      s('circle', { r: 18, class: 'gr-nabe' }),
      s('path', { d: 'M-9 -110H9L0 -90z', class: 'gr-zeiger' }));

    function baueScheibe() {
      scheibe.replaceChildren(...L.RAD.map((f, i) => {
        const farbe = L.FARBEN[f].farbe;
        return s('g', {},
          s('path', { d: `M0 0L${punkt(i * SCHRITT, 100)}A100 100 0 0 1 ${punkt((i + 1) * SCHRITT, 100)}z`, fill: ctx.farben.css(farbe), class: 'gr-segment' }),
          s('g', { transform: `rotate(${(i + 0.5) * SCHRITT})` },
            s('text', { x: 0, y: -81, class: 'gr-zahl' }, String(L.FARBEN[f].faktor)),
            ctx.farben.musterAn() ? symbolSvg(farbe, { x: -6, y: -73, width: 12, height: 12 }) : null));
      }));
    }

    const leiste = erstelleMuenzLeiste(ctx, { beiAenderung: () => aktualisiere() });
    const wahl = erstelleEinsatzWahl(ctx, {
      aktuell: z.einsatz,
      aendern: (n) => { z.einsatz = n; aktualisiere(); ctx.meldeAenderung(); },
    });
    const farbKnoepfe = L.FARBEN.map((f, i) => h('button', {
      type: 'button', class: 'knopf gr-farbe',
      on: { click: () => waehleFarbe(i) },
    }));
    function baueKnoepfe() {
      farbKnoepfe.forEach((k, i) => {
        const f = L.FARBEN[i];
        k.replaceChildren(
          h('span', { class: 'gr-punkt', style: { background: ctx.farben.css(f.farbe) } },
            ctx.farben.musterAn() ? symbolSvg(f.farbe, {}) : null),
          h('span', {}, f.name),
          h('span', { class: 'leise' }, `× ${f.faktor} · ${f.anzahl} von ${L.RAD.length}`));
      });
    }
    const farbWahl = h('div', { class: 'gr-farben', role: 'group', 'aria-label': 'Farbe wählen' }, farbKnoepfe);
    const ergebnis = h('p', { class: 'gr-ergebnis', role: 'status', 'aria-live': 'polite' });
    const knopf = h('button', {
      type: 'button', class: 'knopf primaer gr-drehen',
      on: { click: () => dreh(), keydown: (e) => { if (e.repeat) e.preventDefault(); } },
    }, 'Drehen');
    const hinweisEl = h('p', { class: 'gr-knapp leise' });
    const hilfe = h('details', { class: 'gr-hilfe' },
      h('summary', {}, 'Regeln und Chancen'),
      h('p', {}, `Das Rad hat ${L.RAD.length} gleich große Felder; jedes ist gleich wahrscheinlich. Landet der Zeiger auf deiner Farbe, kommt der Einsatz mal Faktor zurück.`),
      h('p', {}, 'Jede Farbe gibt im Schnitt 96 von 100 eingesetzten Münzen zurück. Auf Dauer verliert man also. Reines Spielgeld, nichts zu kaufen oder auszuzahlen.'));

    container.append(h('div', { class: 'gr' }, leiste.element, rad, ergebnis, farbWahl, wahl.element, knopf, hinweisEl, hilfe));

    function dreheZu(segment, umlaeufe) {
      const ziel = (360 - (segment + 0.5) * SCHRITT) % 360;
      winkel += umlaeufe * 360 + ((ziel - (winkel % 360) + 360) % 360);
      scheibe.style.transform = `rotate(${winkel}deg)`;
    }

    function zeigeLetzte() {
      const l = z.letzte;
      if (!l) { ergebnis.textContent = ''; rad.setAttribute('aria-label', 'Glücksrad, noch nicht gedreht'); return; }
      const f = L.FARBEN[L.RAD[l.segment]];
      const fk = L.faktor(l.farbe, l.segment);
      ergebnis.textContent = fk ? `${f.name}: × ${fk}, ${l.einsatz * fk} Münzen` : `${f.name}: keine Auszahlung`;
      rad.setAttribute('aria-label', `Glücksrad, Zeiger auf ${f.name}`);
    }

    function aktualisiere() {
      wahl.sperre(Boolean(laeuft));
      farbKnoepfe.forEach((k, i) => {
        k.classList.toggle('aktiv', i === z.farbe);
        k.setAttribute('aria-pressed', String(i === z.farbe));
        k.setAttribute('aria-disabled', String(Boolean(laeuft)));
      });
      const knapp = !laeuft && z.einsatz > ctx.muenzen.stand();
      knopf.setAttribute('aria-disabled', String(Boolean(laeuft)));
      knopf.disabled = knapp;
      hinweisEl.textContent = knapp ? 'Der Einsatz ist höher als dein Münzstand.' : '';
    }

    function waehleFarbe(i) {
      if (laeuft || i === z.farbe) return;
      z.farbe = i;
      aktualisiere();
      ctx.meldeAenderung();
    }

    function dreh() {
      if (laeuft) return;
      const { einsatz, farbe } = z;
      if (einsatz > ctx.muenzen.stand()) { aktualisiere(); return; }
      const segment = L.drehe(rng);
      const auszahlung = einsatz * L.faktor(farbe, segment);
      if (!ctx.muenzen.setze(einsatz)) return;
      ctx.muenzen.abrechnen({ einsatz, auszahlung });
      z = { ...z, letzte: { einsatz, farbe, segment }, rng: rng.zustand() };
      ctx.meldeAenderung();

      const fertig = () => {
        if (!laeuft) return;
        clearTimeout(laeuft.ende);
        laeuft = null;
        zeigeLetzte();
        leiste.runde(einsatz, auszahlung);
        aktualisiere();
      };
      laeuft = { ende: 0, fertig };
      ergebnis.textContent = '';
      aktualisiere();
      const ruhig = ctx.bewegungReduziert();
      scheibe.style.transition = ruhig ? 'none' : `transform ${DAUER_MS}ms cubic-bezier(.3, .6, .4, 1)`;
      dreheZu(segment, ruhig ? 0 : 2);
      if (ruhig) fertig();
      else laeuft.ende = setTimeout(fertig, DAUER_MS);
    }

    /** Rad ohne Animation auf das letzte Ergebnis stellen */
    function stelle() {
      scheibe.style.transition = 'none';
      if (z.letzte) dreheZu(z.letzte.segment, 0);
      zeigeLetzte();
      aktualisiere();
    }

    function setze(neuerStand) {
      laeuft?.fertig();
      z = neuerStand;
      rng = ctx.zufall(z.seed, z.rng);
      stelle();
    }

    const abmelden = ctx.farben.beobachte(() => { baueScheibe(); baueKnoepfe(); });
    baueScheibe();
    baueKnoepfe();
    stelle();

    return {
      getStand: () => ({ einsatz: z.einsatz, farbe: z.farbe, letzte: z.letzte, seed: z.seed, rng: [...z.rng] }),
      zusammenfassung: () => `Einsatz ${z.einsatz} auf ${L.FARBEN[z.farbe].name}`,
      kannRueckgaengig: () => false,
      rueckgaengig: () => false,
      neustart() { setze({ ...z, letzte: null }); ctx.meldeAenderung(); },
      neu() { setze(frisch(z.einsatz, z.farbe)); },
      onTaste(e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return false;
        const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (!d) return false;
        const imFeld = farbKnoepfe.includes(document.activeElement);
        waehleFarbe((z.farbe + d + L.FARBEN.length) % L.FARBEN.length);
        if (imFeld) farbKnoepfe[z.farbe].focus();
        return true;
      },
      zerstoere() {
        if (laeuft) { clearTimeout(laeuft.ende); laeuft = null; }
        abmelden();
        container.replaceChildren();
      },
    };
  },
};
