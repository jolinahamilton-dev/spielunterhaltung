// Kugelfall: Abwurfstelle wählen, Kugel fallen lassen. Reines Spielgeld – kein Autoplay;
// jede Runde ist vor dem Fall gebucht. Bedienung: Klick/Tippen oder Tab + Enter; Pfeiltasten wählen die Stelle.
import { h, s, ladeStil } from '../../kern/dom.js';
import { erstelleMuenzLeiste, erstelleEinsatzWahl } from '../../kern/muenzleiste.js';
import * as L from './logik.js';

const TAKT_MS = 70;
const N = L.FAECHER.length;
const zahl = (n) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const px = (x) => 20 + x * 20;           // halbe Fachbreite = 20 Einheiten
const py = (reihe) => 14 + reihe * 30;

export default {
  id: 'kugelfall',
  name: 'Kugelfall',
  beschreibung: 'Eine Kugel fällt durchs Nagelbrett in Fächer – mit Spielmünzen.',
  standVersion: 1,

  erstelle(container, ctx, gespeichert) {
    ladeStil('spiele/kugelfall/stil.css');

    let z = L.ausSpeicher(gespeichert) || frisch(10, 4);
    let rng = ctx.zufall(z.seed, z.rng);
    let laeuft = null;     // { takt, fertig() } während des Falls

    function frisch(einsatz, stelle) {
      const r = ctx.zufall(ctx.neuerSeed());
      return { einsatz, stelle, letzte: null, seed: r.seed, rng: r.zustand() };
    }

    const naegel = [];
    for (let r = 0; r < L.REIHEN; r++) {
      // Nagelraster abwechselnd versetzt
      for (let x = r % 2; x <= L.BREITE; x += 2) naegel.push(s('circle', { cx: px(x), cy: py(r) + 14, r: 3, class: 'kf-nagel' }));
    }
    const kugel = s('circle', { r: 9, class: 'kf-kugel' });
    // Breite 360 = 9 Fächer zu je 40, damit Knöpfe und Fächer genau darüber und darunter liegen
    const brett = s('svg', { viewBox: `0 0 360 ${py(L.REIHEN) + 14}`, class: 'kf-brett', role: 'img' }, naegel, kugel);

    const stellen = Array.from({ length: N }, (_, i) => h('button', {
      type: 'button', class: 'kf-stelle', 'aria-label': `Abwurfstelle ${i + 1} von ${N}`,
      on: { click: () => waehleStelle(i) },
    }, '▼'));
    const faecher = L.FAECHER.map((f) => h('div', { class: `kf-fach${f > 1 ? ' plus' : ''}`, role: 'listitem' },
      h('span', { class: 'kf-faktor' }, `×${zahl(f)}`), h('span', { class: 'kf-chance leise' })));

    const leiste = erstelleMuenzLeiste(ctx, { beiAenderung: () => aktualisiere() });
    const wahl = erstelleEinsatzWahl(ctx, {
      aktuell: z.einsatz,
      aendern: (n) => { z.einsatz = n; aktualisiere(); ctx.meldeAenderung(); },
    });
    const ergebnis = h('p', { class: 'kf-ergebnis', role: 'status', 'aria-live': 'polite' });
    const chanceText = h('p', { class: 'kf-erwartung leise' });
    const knopf = h('button', {
      type: 'button', class: 'knopf primaer kf-los',
      on: { click: () => wirf(), keydown: (e) => { if (e.repeat) e.preventDefault(); } },
    }, 'Fallen lassen');
    const hinweisEl = h('p', { class: 'kf-knapp leise' });
    const erwartungen = Array.from({ length: N }, (_, i) => L.erwartung(i) * 100);
    const hilfe = h('details', { class: 'kf-hilfe' },
      h('summary', {}, 'Regeln und Chancen'),
      h('p', {}, 'An jedem Nagel geht die Kugel mit gleicher Chance nach links oder rechts, an der Wand nach innen. Die Abwurfstelle ändert, welche Fächer wie wahrscheinlich sind; die Zahlen unter den Faktoren zeigen die Chance in Prozent (gerundet).'),
      h('p', {}, `Im Schnitt kommen je nach Stelle ${zahl(Math.min(...erwartungen))} bis ${zahl(Math.max(...erwartungen))} von 100 eingesetzten Münzen zurück. Auf Dauer verliert man also. Reines Spielgeld, nichts zu kaufen oder auszuzahlen.`));

    container.append(h('div', { class: 'kf' }, leiste.element,
      h('div', { class: 'kf-anlage' },
        h('div', { class: 'kf-reihe', role: 'group', 'aria-label': 'Abwurfstelle' }, stellen),
        brett,
        h('div', { class: 'kf-reihe', role: 'list', 'aria-label': 'Fächer' }, faecher)),
      chanceText, ergebnis, wahl.element, knopf, hinweisEl, hilfe));

    function setzeKugel(x, reihe) {
      kugel.setAttribute('cx', String(px(x)));
      kugel.setAttribute('cy', String(py(reihe)));
    }

    /** Ruhelage: letztes Ergebnis im Fach, sonst über der gewählten Stelle */
    function zeigeLetzte() {
      const l = z.letzte;
      faecher.forEach((el) => el.classList.remove('treffer'));
      if (l && l.stelle === z.stelle) {
        const f = L.fach(l.stelle, l.wege);
        setzeKugel(f * 2, L.REIHEN);
        faecher[f].classList.add('treffer');
      } else setzeKugel(z.stelle * 2, 0);
      if (!l) { ergebnis.textContent = ''; brett.setAttribute('aria-label', 'Nagelbrett'); return; }
      const f = L.fach(l.stelle, l.wege);
      const aus = L.auszahlung(l.einsatz, f);
      ergebnis.textContent = aus ? `Fach ${f + 1}: × ${zahl(L.FAECHER[f])}, ${aus} Münzen` : `Fach ${f + 1}: keine Auszahlung`;
      brett.setAttribute('aria-label', `Nagelbrett, letzte Kugel in Fach ${f + 1}`);
    }

    function aktualisiere() {
      wahl.sperre(Boolean(laeuft));
      stellen.forEach((k, i) => {
        k.classList.toggle('aktiv', i === z.stelle);
        k.setAttribute('aria-pressed', String(i === z.stelle));
        k.setAttribute('aria-disabled', String(Boolean(laeuft)));
      });
      L.verteilung(z.stelle).forEach((p, i) => {
        faecher[i].lastChild.textContent = p === 0 ? '0' : p < 0.01 ? '<1' : String(Math.round(p * 100));
      });
      chanceText.textContent = `Stelle ${z.stelle + 1}: Chance je Fach in %, im Schnitt ${zahl(erwartungen[z.stelle])} % zurück`;
      const knapp = !laeuft && z.einsatz > ctx.muenzen.stand();
      knopf.setAttribute('aria-disabled', String(Boolean(laeuft)));
      knopf.disabled = knapp;
      hinweisEl.textContent = knapp ? 'Der Einsatz ist höher als dein Münzstand.' : '';
    }

    function waehleStelle(i) {
      if (laeuft || i === z.stelle) return;
      z.stelle = i;
      zeigeLetzte();
      aktualisiere();
      ctx.meldeAenderung();
    }

    function wirf() {
      if (laeuft) return;
      const { einsatz, stelle } = z;
      if (einsatz > ctx.muenzen.stand()) { aktualisiere(); return; }
      const wege = L.wuerfle(rng);
      const aus = L.auszahlung(einsatz, L.fach(stelle, wege));
      if (!ctx.muenzen.setze(einsatz)) return;
      ctx.muenzen.abrechnen({ einsatz, auszahlung: aus });
      z = { ...z, letzte: { einsatz, stelle, wege }, rng: rng.zustand() };
      ctx.meldeAenderung();

      const fertig = () => {
        if (!laeuft) return;
        clearInterval(laeuft.takt);
        laeuft = null;
        zeigeLetzte();
        leiste.runde(einsatz, aus);
        aktualisiere();
      };
      laeuft = { takt: 0, fertig };
      ergebnis.textContent = '';
      faecher.forEach((el) => el.classList.remove('treffer'));
      aktualisiere();
      if (ctx.bewegungReduziert()) { fertig(); return; }
      const p = L.pfad(stelle, wege);
      let r = 0;
      setzeKugel(p[0], 0);
      laeuft.takt = setInterval(() => {
        r++;
        if (r > L.REIHEN) fertig();
        else setzeKugel(p[r], r);
      }, TAKT_MS);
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
      getStand: () => ({ einsatz: z.einsatz, stelle: z.stelle, letzte: z.letzte, seed: z.seed, rng: [...z.rng] }),
      zusammenfassung: () => `Einsatz ${z.einsatz} · Stelle ${z.stelle + 1}`,
      kannRueckgaengig: () => false,
      rueckgaengig: () => false,
      neustart() { setze({ ...z, letzte: null }); ctx.meldeAenderung(); },
      neu() { setze(frisch(z.einsatz, z.stelle)); },
      onTaste(e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return false;
        const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (!d) return false;
        const imFeld = stellen.includes(document.activeElement);
        waehleStelle(Math.min(N - 1, Math.max(0, z.stelle + d)));
        if (imFeld) stellen[z.stelle].focus();
        return true;
      },
      zerstoere() {
        if (laeuft) { clearInterval(laeuft.takt); laeuft = null; }
        container.replaceChildren();
      },
    };
  },
};
