// Gemeinsame Buchführung für Runden mit offenem Einsatz (auch von „21“ und „Würfelblatt“ genutzt).
// Jede Runde hat eine Nummer; in ctx.speicher steht, bis wohin schon abgerechnet ist. So wird auch
// ein wiederhergestellter oder veralteter Spielstand nie ein zweites Mal ausgezahlt.

export function erstelleTisch(ctx) {
  const zaehler = (k) => {
    const n = ctx.speicher.lies(k, 0);
    return Number.isSafeInteger(n) && n >= 0 ? n : 0;
  };
  const tisch = {
    /** Nummer für eine neue Runde */
    neueNummer() {
      const nr = Math.max(zaehler('runde'), zaehler('abgerechnet')) + 1;
      ctx.speicher.schreibe('runde', nr);
      return nr;
    },
    /** Ist diese Runde die laufende und noch nicht gebucht? */
    istOffen: (nr) => nr === zaehler('runde') && nr > zaehler('abgerechnet'),
    /** Genau einmal buchen → false, wenn die Runde schon gebucht ist */
    abrechnen(nr, einsatz, auszahlung) {
      if (!tisch.istOffen(nr)) return false;
      ctx.speicher.schreibe('abgerechnet', nr);
      ctx.muenzen.abrechnen({ einsatz, auszahlung });
      return true;
    },
  };
  return tisch;
}
